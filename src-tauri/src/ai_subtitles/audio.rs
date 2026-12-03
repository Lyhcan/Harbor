use crate::ai_subtitles::config::{AudioFormat, AudioMode};
use crate::ai_subtitles::storage::ChunkSpec;
use crate::subsync::url_guard::{safe_header_blob, user_agent};
use crate::transcode::locate_ffmpeg;
use std::collections::{HashMap, HashSet, VecDeque};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::process::Command;
use tokio::sync::{mpsc, watch};
use uuid::Uuid;

pub const SAMPLE_RATE: u32 = 16_000;
pub const BYTES_PER_SECOND: usize = 32_000; // 16 kHz * 1 channel * 16-bit s16le
pub const OVERLAP_SECONDS: f64 = 1.5;
pub const MAX_MEDIA_DURATION_SECS: f64 = 172_800.0; // 48 hours

#[derive(Debug, Clone)]
pub struct ActiveMpvAudioSource {
    pub ffmpeg_input: String,
    pub ffmpeg_is_local: bool,
    pub ffmpeg_map_spec: String,
    pub headers: HashMap<String, String>,
    pub is_live: bool,
    pub duration_sec: Option<f64>,
    pub is_local_file: bool,
    pub local_file_size: Option<u64>,
    pub audio_track_key: String,
    pub audio_track_label: String,
    pub audio_track_lang: Option<String>,
    pub audio_ordinal: u32,
    pub has_multiple_audio_tracks: bool,
}

#[derive(Debug, Clone)]
pub struct PreparedAudioUpload {
    pub plan_index: usize,
    pub sub_index: usize,
    pub sub_total: usize,
    pub offset: f64,
    pub duration: f64,
    pub bytes: Vec<u8>,
    pub ext: &'static str,
    pub mime: &'static str,
}

pub struct TempDirGuard {
    pub path: PathBuf,
}

impl TempDirGuard {
    pub fn new(job_id: &str) -> Result<Self, String> {
        let dir = std::env::temp_dir().join(format!("harbor-ai-sub-{job_id}"));
        std::fs::create_dir_all(&dir)
            .map_err(|e| format!("Could not create temporary audio folder: {e}"))?;
        Ok(Self { path: dir })
    }
}

impl Drop for TempDirGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.path);
    }
}

pub fn sanitize_map_spec(spec: &str) -> String {
    let trimmed = spec.trim();
    if let Some(rest) = trimmed.strip_prefix("0:a:") {
        if !rest.is_empty() && rest.bytes().all(|b| b.is_ascii_digit()) {
            return trimmed.to_string();
        }
    } else if let Some(rest) = trimmed.strip_prefix("0:") {
        if !rest.is_empty() && rest.bytes().all(|b| b.is_ascii_digit()) {
            return trimmed.to_string();
        }
    }
    "0:a:0".to_string()
}

pub fn validate_audio_source_duration(is_live: bool, duration_sec: Option<f64>) -> Result<f64, String> {
    if is_live {
        return Err(
            "Live streams and IPTV channels are not supported for AI subtitle generation."
                .to_string(),
        );
    }
    let Some(dur) = duration_sec else {
        return Err(
            "Cannot generate AI subtitles because this stream has no known duration (or is a live broadcast)."
                .to_string(),
        );
    };
    if !dur.is_finite() || dur <= 0.0 || dur > MAX_MEDIA_DURATION_SECS {
        return Err(
            "Cannot generate AI subtitles: video duration is invalid or exceeds 48 hours."
                .to_string(),
        );
    }
    Ok(dur)
}

pub fn plan_audio_chunks(
    duration_sec: f64,
    audio_mode: AudioMode,
    audio_format: AudioFormat,
    chunk_seconds: u64,
    max_upload_mb: u64,
) -> Result<Vec<ChunkSpec>, String> {
    if !duration_sec.is_finite() || duration_sec <= 0.0 {
        return Err("Invalid audio duration.".to_string());
    }
    let max_upload_bytes = max_upload_mb.clamp(1, 100) * 1_000_000;
    match audio_mode {
        AudioMode::Whole => {
            if audio_format == AudioFormat::Mp3
                && (duration_sec * 8000.0) > (max_upload_bytes as f64 * 0.9)
            {
                return Err(
                    "The whole audio exceeds the selected upload limit. Choose Chunks or increase the upload limit within your API limits. No audio was sent."
                        .to_string(),
                );
            }
            Ok(vec![ChunkSpec {
                index: 0,
                offset: 0.0,
                duration: duration_sec,
            }])
        }
        AudioMode::Chunks => {
            let bytes_per_second = match audio_format {
                AudioFormat::Flac => 32_000.0,
                AudioFormat::Mp3 => 8_000.0,
            };
            let max_secs_for_upload =
                ((max_upload_bytes as f64 * 0.9) / bytes_per_second).floor().max(5.0) as u64;
            let effective_secs = chunk_seconds.clamp(5, 1200).min(max_secs_for_upload).max(5);
            let step = effective_secs as f64 - OVERLAP_SECONDS;
            if step <= 0.0 {
                return Err("Invalid chunk duration.".to_string());
            }
            let mut result = Vec::new();
            let mut offset = 0.0f64;
            while offset < duration_sec {
                let remaining = duration_sec - offset;
                let length = (effective_secs as f64).min(remaining);
                if length <= 0.001 {
                    break;
                }
                result.push(ChunkSpec {
                    index: result.len(),
                    offset,
                    duration: length,
                });
                if offset + length >= duration_sec - 0.001 {
                    break;
                }
                offset += step;
            }
            Ok(result)
        }
    }
}

fn configure_silent_command(cmd: &mut Command) {
    cmd.kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(0x0800_0000); // CREATE_NO_WINDOW
}

fn apply_http_input_args(cmd: &mut Command, is_local: bool, headers: &HashMap<String, String>) {
    if is_local {
        return;
    }
    cmd.arg("-reconnect")
        .arg("1")
        .arg("-reconnect_streamed")
        .arg("1")
        .arg("-reconnect_delay_max")
        .arg("5");
    let ua = user_agent(headers).unwrap_or_else(|| "VLC/3.0.20 LibVLC/3.0.20".to_string());
    cmd.arg("-user_agent").arg(ua);
    let blob = safe_header_blob(headers);
    if !blob.is_empty() {
        cmd.arg("-headers").arg(blob);
    }
}

fn spawn_stderr_drain(
    stderr: Option<tokio::process::ChildStderr>,
) -> tokio::task::JoinHandle<String> {
    tokio::spawn(async move {
        const MAX_TAIL_BYTES: usize = 2048;
        let Some(mut pipe) = stderr else {
            return String::new();
        };
        let mut tail: Vec<u8> = Vec::new();
        let mut buf = [0u8; 4096];
        loop {
            match pipe.read(&mut buf).await {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    let slice = &buf[..n];
                    if slice.len() >= MAX_TAIL_BYTES {
                        tail.clear();
                        tail.extend_from_slice(&slice[slice.len() - MAX_TAIL_BYTES..]);
                    } else {
                        let overflow = (tail.len() + slice.len()).saturating_sub(MAX_TAIL_BYTES);
                        if overflow > 0 {
                            tail.drain(..overflow);
                        }
                        tail.extend_from_slice(slice);
                    }
                }
            }
        }
        String::from_utf8_lossy(&tail).trim().to_string()
    })
}

async fn finish_stderr_drain(handle: tokio::task::JoinHandle<String>) -> String {
    match handle.await {
        Ok(s) => s,
        Err(_) => String::new(),
    }
}

fn format_ffmpeg_tail(base: String, stderr_tail: &str) -> String {
    let trimmed = stderr_tail.trim();
    if trimmed.is_empty() {
        return base;
    }
    let excerpt: String = trimmed.chars().take(240).collect();
    format!("{base} ({excerpt})")
}

async fn wait_child_cancellable(
    child: &mut tokio::process::Child,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<std::process::ExitStatus, String> {
    if *cancel_rx.borrow() {
        let _ = child.kill().await;
        return Err("Cancelled".to_string());
    }
    tokio::select! {
        status_res = child.wait() => {
            status_res.map_err(|e| format!("ffmpeg wait failed: {e}"))
        }
        _ = async {
            while !*cancel_rx.borrow() {
                if cancel_rx.changed().await.is_err() {
                    std::future::pending::<()>().await;
                }
            }
        } => {
            let _ = child.kill().await;
            Err("Cancelled".to_string())
        }
    }
}

async fn encode_pcm_slice(
    ffmpeg: &Path,
    temp_dir: &Path,
    pcm: &[u8],
    format: AudioFormat,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<Vec<u8>, String> {
    if *cancel_rx.borrow() {
        return Err("Cancelled".to_string());
    }
    let ext = format.as_str();
    let out_path = temp_dir.join(format!("enc-{}.{}", Uuid::new_v4(), ext));
    let mut cmd = Command::new(ffmpeg);
    cmd.arg("-nostdin")
        .arg("-hide_banner")
        .arg("-loglevel")
        .arg("error")
        .arg("-y")
        .arg("-f")
        .arg("s16le")
        .arg("-ar")
        .arg(SAMPLE_RATE.to_string())
        .arg("-ac")
        .arg("1")
        .arg("-i")
        .arg("pipe:0");
    match format {
        AudioFormat::Flac => {
            cmd.arg("-c:a").arg("flac").arg("-sample_fmt").arg("s16");
        }
        AudioFormat::Mp3 => {
            cmd.arg("-c:a").arg("libmp3lame").arg("-b:a").arg("64k");
        }
    }
    cmd.arg(&out_path)
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());
    configure_silent_command(&mut cmd);

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to start ffmpeg encoder: {e}"))?;
    let stderr_handle = spawn_stderr_drain(child.stderr.take());
    let mut stdin = child
        .stdin
        .take()
        .ok_or_else(|| {
            stderr_handle.abort();
            "Failed to open ffmpeg encoder stdin.".to_string()
        })?;

    let mut write_cancel = cancel_rx.clone();
    let write_res = tokio::select! {
        res = async {
            stdin.write_all(pcm).await?;
            stdin.shutdown().await
        } => res.map_err(|e| format!("Failed writing PCM to ffmpeg encoder: {e}")),
        _ = async {
            while !*write_cancel.borrow() {
                if write_cancel.changed().await.is_err() {
                    std::future::pending::<()>().await;
                }
            }
        } => Err("Cancelled".to_string()),
    };
    drop(stdin);
    if let Err(err) = write_res {
        let _ = child.kill().await;
        stderr_handle.abort();
        let _ = std::fs::remove_file(&out_path);
        return Err(err);
    }

    let status = match wait_child_cancellable(&mut child, cancel_rx).await {
        Ok(s) => s,
        Err(err) => {
            stderr_handle.abort();
            let _ = std::fs::remove_file(&out_path);
            return Err(err);
        }
    };
    let stderr_tail = finish_stderr_drain(stderr_handle).await;
    if !status.success() {
        let _ = std::fs::remove_file(&out_path);
        return Err(format_ffmpeg_tail(
            format!("Local audio encoding failed (exit {status})."),
            &stderr_tail,
        ));
    }
    let bytes = std::fs::read(&out_path)
        .map_err(|e| format!("Could not read encoded audio chunk: {e}"))?;
    let _ = std::fs::remove_file(&out_path);
    if bytes.is_empty() {
        return Err("Encoded audio chunk is empty.".to_string());
    }
    Ok(bytes)
}

#[allow(clippy::too_many_arguments)]
pub async fn split_and_encode_pcm(
    ffmpeg: &Path,
    temp_dir: &Path,
    plan_index: usize,
    offset: f64,
    duration: f64,
    pcm: &[u8],
    audio_mode: AudioMode,
    audio_format: AudioFormat,
    max_upload_bytes: usize,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<Vec<PreparedAudioUpload>, String> {
    let encoded = encode_pcm_slice(ffmpeg, temp_dir, pcm, audio_format, cancel_rx).await?;
    if encoded.len() <= max_upload_bytes {
        return Ok(vec![PreparedAudioUpload {
            plan_index,
            sub_index: 0,
            sub_total: 1,
            offset,
            duration,
            bytes: encoded,
            ext: audio_format.as_str(),
            mime: audio_format.mime_type(),
        }]);
    }

    if audio_format == AudioFormat::Flac && audio_mode == AudioMode::Chunks {
        if duration <= 5.05 {
            return Err(
                "A five-second FLAC part exceeds the upload limit. Increase the limit within your API allowance or choose MP3; no audio was sent."
                    .to_string(),
            );
        }
        let sub_secs = (duration / 2.0).max(5.0);
        let step_secs = sub_secs - OVERLAP_SECONDS;
        let mut out = Vec::new();
        let mut rel = 0.0f64;
        while rel < duration {
            let len = sub_secs.min(duration - rel);
            if len <= 0.1 {
                break;
            }
            let start_byte = ((rel * BYTES_PER_SECOND as f64).round() as usize) & !1;
            let end_byte = ((((rel + len) * BYTES_PER_SECOND as f64).round() as usize) & !1)
                .min(pcm.len());
            if end_byte > start_byte + 2 {
                let slice = &pcm[start_byte..end_byte];
                let mut sub_parts = Box::pin(split_and_encode_pcm(
                    ffmpeg,
                    temp_dir,
                    plan_index,
                    offset + rel,
                    len,
                    slice,
                    audio_mode,
                    audio_format,
                    max_upload_bytes,
                    cancel_rx,
                ))
                .await?;
                out.append(&mut sub_parts);
            }
            if rel + len >= duration - 0.001 {
                break;
            }
            rel += step_secs;
        }
        let total = out.len();
        for (idx, part) in out.iter_mut().enumerate() {
            part.sub_index = idx;
            part.sub_total = total;
        }
        return Ok(out);
    }

    Err(
        "Converted audio exceeds the selected upload limit. Choose Chunks or reduce chunk duration; no audio was sent."
            .to_string(),
    )
}

#[allow(clippy::too_many_arguments)]
pub async fn extract_whole_audio(
    source: &ActiveMpvAudioSource,
    temp_dir: &Path,
    audio_format: AudioFormat,
    max_upload_bytes: usize,
    duration_sec: f64,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<PreparedAudioUpload, String> {
    let ffmpeg = locate_ffmpeg().ok_or_else(|| "ffmpeg not found.".to_string())?;
    let map_spec = sanitize_map_spec(&source.ffmpeg_map_spec);
    let out_path = temp_dir.join(format!("whole.{}", audio_format.as_str()));

    let mut cmd = Command::new(&ffmpeg);
    cmd.arg("-nostdin")
        .arg("-hide_banner")
        .arg("-nostats")
        .arg("-loglevel")
        .arg("error")
        .arg("-y");
    apply_http_input_args(&mut cmd, source.ffmpeg_is_local, &source.headers);
    cmd.arg("-i")
        .arg(&source.ffmpeg_input)
        .arg("-vn")
        .arg("-sn")
        .arg("-dn")
        .arg("-map")
        .arg(&map_spec)
        .arg("-ac")
        .arg("1")
        .arg("-ar")
        .arg(SAMPLE_RATE.to_string());
    match audio_format {
        AudioFormat::Flac => {
            cmd.arg("-c:a").arg("flac").arg("-sample_fmt").arg("s16");
        }
        AudioFormat::Mp3 => {
            cmd.arg("-c:a").arg("libmp3lame").arg("-b:a").arg("64k");
        }
    }
    cmd.arg(&out_path)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::piped());
    configure_silent_command(&mut cmd);

    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Failed to start ffmpeg audio extraction: {e}"))?;
    let stderr_handle = spawn_stderr_drain(child.stderr.take());
    let status = match wait_child_cancellable(&mut child, cancel_rx).await {
        Ok(s) => s,
        Err(err) => {
            stderr_handle.abort();
            let _ = std::fs::remove_file(&out_path);
            return Err(err);
        }
    };
    let stderr_tail = finish_stderr_drain(stderr_handle).await;
    if !status.success() {
        let _ = std::fs::remove_file(&out_path);
        return Err(format_ffmpeg_tail(
            format!("Failed to extract audio from this stream (ffmpeg exit {status})."),
            &stderr_tail,
        ));
    }
    let meta = std::fs::metadata(&out_path)
        .map_err(|e| format!("Could not read extracted audio file: {e}"))?;
    if meta.len() == 0 {
        let _ = std::fs::remove_file(&out_path);
        return Err("Extracted audio was empty.".to_string());
    }
    if meta.len() as usize > max_upload_bytes {
        let _ = std::fs::remove_file(&out_path);
        return Err(
            "Converted audio exceeds the selected upload limit. Choose Chunks or reduce chunk duration; no audio was sent."
                .to_string(),
        );
    }
    let bytes = std::fs::read(&out_path)
        .map_err(|e| format!("Could not read extracted audio bytes: {e}"))?;
    let _ = std::fs::remove_file(&out_path);
    Ok(PreparedAudioUpload {
        plan_index: 0,
        sub_index: 0,
        sub_total: 1,
        offset: 0.0,
        duration: duration_sec,
        bytes,
        ext: audio_format.as_str(),
        mime: audio_format.mime_type(),
    })
}

/// Selects the starting chunk index for priority playback-position extraction.
pub(crate) fn select_start_chunk_index(
    plan: &[ChunkSpec],
    start_position_sec: Option<f64>,
    prioritize_current_position: bool,
) -> usize {
    if !prioritize_current_position || plan.len() <= 1 {
        return 0;
    }
    let Some(pos) = start_position_sec else {
        return 0;
    };
    if !pos.is_finite() || pos < 30.0 {
        return 0;
    }
    plan.iter().rposition(|c| c.offset <= pos).unwrap_or(0)
}

/// Splits missing chunks into Phase 1 (`>= start_chunk_index`, priority from current position)
/// and Phase 2 (`< start_chunk_index`, automatic backfill), never repeating completed parts.
pub(crate) fn partition_missing_passes(
    plan: &[ChunkSpec],
    completed_indices: &HashSet<usize>,
    start_chunk_index: usize,
) -> (Vec<ChunkSpec>, Vec<ChunkSpec>) {
    let mut phase1 = Vec::new();
    let mut phase2 = Vec::new();
    for spec in plan {
        if completed_indices.contains(&spec.index) {
            continue;
        }
        if spec.index >= start_chunk_index {
            phase1.push(spec.clone());
        } else {
            phase2.push(spec.clone());
        }
    }
    (phase1, phase2)
}

/// Computes `(pre_seek_sec, fine_trim_sec)` for two-stage accurate ffmpeg seeking:
/// fast container jump to 15s before target (`-accurate_seek -ss pre_seek -i`) followed by
/// decoded output trim (`-ss fine_trim`) to eliminate keyframe/codec priming drift.
pub(crate) fn compute_two_stage_seek(target_sec: f64) -> (f64, f64) {
    if !target_sec.is_finite() || target_sec <= 0.0 {
        return (0.0, 0.0);
    }
    let pre_seek = (target_sec - 15.0).max(0.0);
    let fine_trim = (target_sec - pre_seek).max(0.0);
    (pre_seek, fine_trim)
}

/// Streams PCM cleanly from `source`, prioritizing chunks from the user's current playback position
/// when enabled (`Phase 1`: current position to end) and automatically backfilling earlier missing
/// chunks afterwards (`Phase 2`: earliest missing chunk up to `start_chunk_index - 1`, stopping
/// immediately when backfill completes). Falls back safely to a single sequential read from `0.0`
/// if seeking before output is unsupported by the stream.
#[allow(clippy::too_many_arguments)]
pub async fn stream_missing_chunks_sequentially(
    source: &ActiveMpvAudioSource,
    temp_dir: &Path,
    plan: &[ChunkSpec],
    completed_indices: &HashSet<usize>,
    start_position_sec: Option<f64>,
    prioritize_current_position: bool,
    audio_format: AudioFormat,
    max_upload_bytes: usize,
    tx: mpsc::Sender<PreparedAudioUpload>,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<(), String> {
    let start_chunk_index =
        select_start_chunk_index(plan, start_position_sec, prioritize_current_position);
    let (phase1, phase2) = partition_missing_passes(plan, completed_indices, start_chunk_index);
    if phase1.is_empty() && phase2.is_empty() {
        return Ok(());
    }

    fn map_seek_err(err: SeekAttemptError, cancelled: bool) -> String {
        match err {
            SeekAttemptError::Cancelled => "Cancelled".to_string(),
            SeekAttemptError::SeekUnsupportedBeforeOutput | SeekAttemptError::Fatal(_)
                if cancelled =>
            {
                "Cancelled".to_string()
            }
            SeekAttemptError::SeekUnsupportedBeforeOutput => {
                "Could not read audio stream from the source.".to_string()
            }
            SeekAttemptError::Fatal(msg) => msg,
        }
    }

    if !phase1.is_empty() {
        let p1_offset = phase1[0].offset;
        let p1_seek = if p1_offset >= 30.0 {
            Some(p1_offset)
        } else {
            None
        };
        if p1_seek.is_some() {
            match run_single_pcm_pass(
                source,
                temp_dir,
                &phase1,
                audio_format,
                max_upload_bytes,
                p1_seek,
                !phase2.is_empty() || phase1.last().map(|c| c.index + 1 < plan.len()).unwrap_or(false),
                tx.clone(),
                cancel_rx,
            )
            .await
            {
                Ok(()) => {}
                Err(SeekAttemptError::SeekUnsupportedBeforeOutput) if !*cancel_rx.borrow() => {
                    // Stream rejected mid-stream range seek: fall back to ONE sequential pass from 0.0
                    // covering all remaining missing chunks (Phase 2 + Phase 1) without double download.
                    let all_missing: Vec<ChunkSpec> = plan
                        .iter()
                        .filter(|c| !completed_indices.contains(&c.index))
                        .cloned()
                        .collect();
                    return run_single_pcm_pass(
                        source,
                        temp_dir,
                        &all_missing,
                        audio_format,
                        max_upload_bytes,
                        None,
                        false,
                        tx,
                        cancel_rx,
                    )
                    .await
                    .map_err(|err| map_seek_err(err, *cancel_rx.borrow()));
                }
                Err(err) => return Err(map_seek_err(err, *cancel_rx.borrow())),
            }
        } else {
            run_single_pcm_pass(
                source,
                temp_dir,
                &phase1,
                audio_format,
                max_upload_bytes,
                None,
                false,
                tx.clone(),
                cancel_rx,
            )
            .await
            .map_err(|err| map_seek_err(err, *cancel_rx.borrow()))?;
        }
    }

    if !phase2.is_empty() {
        let p2_offset = phase2[0].offset;
        let p2_seek = if p2_offset >= 30.0 {
            Some(p2_offset)
        } else {
            None
        };
        if p2_seek.is_some() {
            match run_single_pcm_pass(
                source,
                temp_dir,
                &phase2,
                audio_format,
                max_upload_bytes,
                p2_seek,
                true,
                tx.clone(),
                cancel_rx,
            )
            .await
            {
                Ok(()) => return Ok(()),
                Err(SeekAttemptError::SeekUnsupportedBeforeOutput) if !*cancel_rx.borrow() => {}
                Err(err) => return Err(map_seek_err(err, *cancel_rx.borrow())),
            }
        }
        run_single_pcm_pass(
            source,
            temp_dir,
            &phase2,
            audio_format,
            max_upload_bytes,
            None,
            true,
            tx,
            cancel_rx,
        )
        .await
        .map_err(|err| map_seek_err(err, *cancel_rx.borrow()))?;
    }

    Ok(())
}

#[derive(Debug)]
pub(crate) enum SeekAttemptError {
    Cancelled,
    SeekUnsupportedBeforeOutput,
    Fatal(String),
}

#[allow(clippy::too_many_arguments)]
pub(crate) async fn run_single_pcm_pass(
    source: &ActiveMpvAudioSource,
    temp_dir: &Path,
    pass_chunks: &[ChunkSpec],
    audio_format: AudioFormat,
    max_upload_bytes: usize,
    resume_seek_sec: Option<f64>,
    stop_when_complete: bool,
    tx: mpsc::Sender<PreparedAudioUpload>,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<(), SeekAttemptError> {
    if pass_chunks.is_empty() {
        return Ok(());
    }
    let ffmpeg = locate_ffmpeg().ok_or_else(|| SeekAttemptError::Fatal("ffmpeg not found.".to_string()))?;
    let map_spec = sanitize_map_spec(&source.ffmpeg_map_spec);

    let mut cmd = Command::new(&ffmpeg);
    cmd.arg("-nostdin")
        .arg("-hide_banner")
        .arg("-nostats")
        .arg("-loglevel")
        .arg("error");
    apply_http_input_args(&mut cmd, source.ffmpeg_is_local, &source.headers);
    let (stream_origin_sec, fine_trim_sec) = if let Some(seek_sec) = resume_seek_sec.filter(|s| s.is_finite() && *s > 0.0) {
        let (pre_seek, fine_trim) = compute_two_stage_seek(seek_sec);
        cmd.arg("-accurate_seek");
        if pre_seek > 0.0 {
            cmd.arg("-ss").arg(format!("{pre_seek:.3}"));
        }
        (pre_seek + fine_trim, Some(fine_trim).filter(|f| *f > 0.0))
    } else {
        (0.0, None)
    };
    cmd.arg("-i").arg(&source.ffmpeg_input);
    if let Some(fine_trim) = fine_trim_sec {
        cmd.arg("-ss").arg(format!("{fine_trim:.3}"));
    }
    cmd.arg("-vn")
        .arg("-sn")
        .arg("-dn")
        .arg("-map")
        .arg(&map_spec)
        .arg("-ac")
        .arg("1")
        .arg("-ar")
        .arg(SAMPLE_RATE.to_string())
        .arg("-f")
        .arg("s16le")
        .arg("-acodec")
        .arg("pcm_s16le")
        .arg("pipe:1");
    cmd.stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    configure_silent_command(&mut cmd);

    let mut child = cmd
        .spawn()
        .map_err(|e| SeekAttemptError::Fatal(format!("Failed to start ffmpeg reader: {e}")))?;
    let stderr_handle = spawn_stderr_drain(child.stderr.take());
    let mut stdout = child
        .stdout
        .take()
        .ok_or_else(|| {
            stderr_handle.abort();
            SeekAttemptError::Fatal("Failed to open ffmpeg stdout.".to_string())
        })?;

    struct OpenChunk {
        spec: ChunkSpec,
        start_byte: usize,
        end_byte: usize,
        pcm: Vec<u8>,
    }

    let mut queue: VecDeque<OpenChunk> = pass_chunks
        .iter()
        .filter(|c| (c.offset + c.duration) > stream_origin_sec)
        .map(|c| {
            let rel_start = (c.offset - stream_origin_sec).max(0.0);
            let rel_end = (c.offset + c.duration - stream_origin_sec).max(rel_start);
            let start_byte = ((rel_start * BYTES_PER_SECOND as f64).round() as usize) & !1;
            let end_byte = ((rel_end * BYTES_PER_SECOND as f64).round() as usize) & !1;
            OpenChunk {
                spec: c.clone(),
                start_byte,
                end_byte,
                pcm: Vec::with_capacity(end_byte.saturating_sub(start_byte)),
            }
        })
        .collect();

    let mut stream_byte_pos: usize = 0;
    let mut emitted_any_pcm = false;
    let mut read_buf = vec![0u8; 64 * 1024];
    let mut active_open: Vec<OpenChunk> = Vec::new();
    let mut stopped_early = false;

    loop {
        if *cancel_rx.borrow() {
            let _ = child.kill().await;
            stderr_handle.abort();
            return Err(SeekAttemptError::Cancelled);
        }
        let n = tokio::select! {
            res = stdout.read(&mut read_buf) => {
                match res {
                    Ok(n) => n,
                    Err(e) => {
                        stderr_handle.abort();
                        return Err(SeekAttemptError::Fatal(format!("Audio stream read failed: {e}")));
                    }
                }
            }
            _ = async {
                while !*cancel_rx.borrow() {
                    if cancel_rx.changed().await.is_err() {
                        std::future::pending::<()>().await;
                    }
                }
            } => {
                let _ = child.kill().await;
                stderr_handle.abort();
                return Err(SeekAttemptError::Cancelled);
            }
        };
        if n == 0 {
            break;
        }
        emitted_any_pcm = true;
        let chunk_slice = &read_buf[..n];
        let slice_start = stream_byte_pos;
        let slice_end = stream_byte_pos + n;
        stream_byte_pos = slice_end;

        while let Some(front) = queue.front() {
            if front.start_byte < slice_end {
                if let Some(item) = queue.pop_front() {
                    active_open.push(item);
                }
            } else {
                break;
            }
        }

        let mut i = 0;
        while i < active_open.len() {
            let overlap_start = slice_start.max(active_open[i].start_byte);
            let overlap_end = slice_end.min(active_open[i].end_byte);
            if overlap_end > overlap_start {
                let local_start = overlap_start - slice_start;
                let local_end = overlap_end - slice_start;
                active_open[i]
                    .pcm
                    .extend_from_slice(&chunk_slice[local_start..local_end]);
            }
            if slice_end >= active_open[i].end_byte {
                let finished = active_open.remove(i);
                let uploads = split_and_encode_pcm(
                    &ffmpeg,
                    temp_dir,
                    finished.spec.index,
                    finished.spec.offset,
                    finished.spec.duration,
                    &finished.pcm,
                    AudioMode::Chunks,
                    audio_format,
                    max_upload_bytes,
                    cancel_rx,
                )
                .await
                .map_err(|e| {
                    stderr_handle.abort();
                    if e == "Cancelled" {
                        SeekAttemptError::Cancelled
                    } else {
                        SeekAttemptError::Fatal(e)
                    }
                })?;
                for upload in uploads {
                    if tx.send(upload).await.is_err() {
                        let _ = child.kill().await;
                        stderr_handle.abort();
                        return Err(SeekAttemptError::Cancelled);
                    }
                }
            } else {
                i += 1;
            }
        }

        if stop_when_complete && queue.is_empty() && active_open.is_empty() {
            stopped_early = true;
            break;
        }
    }

    drop(stdout);
    if stopped_early {
        let _ = child.kill().await;
        let _ = child.wait().await;
        let _ = finish_stderr_drain(stderr_handle).await;
        return Ok(());
    }

    let status = wait_child_cancellable(&mut child, cancel_rx)
        .await
        .map_err(|e| {
            stderr_handle.abort();
            if e == "Cancelled" {
                SeekAttemptError::Cancelled
            } else {
                SeekAttemptError::Fatal(e)
            }
        })?;
    let stderr_tail = finish_stderr_drain(stderr_handle).await;

    if resume_seek_sec.is_some() && !emitted_any_pcm {
        return Err(SeekAttemptError::SeekUnsupportedBeforeOutput);
    }
    if !status.success() {
        return Err(SeekAttemptError::Fatal(format_ffmpeg_tail(
            format!("Audio stream extraction stopped unexpectedly (ffmpeg exit {status})."),
            &stderr_tail,
        )));
    }

    // Flush trailing partial chunk at EOF if meaningful audio arrived (>= 50 ms).
    for finished in active_open {
        if finished.pcm.len() >= 1600 {
            let actual_dur = finished.pcm.len() as f64 / BYTES_PER_SECOND as f64;
            let uploads = split_and_encode_pcm(
                &ffmpeg,
                temp_dir,
                finished.spec.index,
                finished.spec.offset,
                actual_dur.min(finished.spec.duration),
                &finished.pcm,
                AudioMode::Chunks,
                audio_format,
                max_upload_bytes,
                cancel_rx,
            )
            .await
            .map_err(|e| {
                if e == "Cancelled" {
                    SeekAttemptError::Cancelled
                } else {
                    SeekAttemptError::Fatal(e)
                }
            })?;
            for upload in uploads {
                if tx.send(upload).await.is_err() {
                    return Err(SeekAttemptError::Cancelled);
                }
            }
        }
    }

    Ok(())
}
