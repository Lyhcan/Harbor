use crate::ai_subtitles::audio::{
    extract_whole_audio, plan_audio_chunks, select_start_chunk_index,
    stream_missing_chunks_sequentially, validate_audio_source_duration, ActiveMpvAudioSource,
    PreparedAudioUpload, TempDirGuard,
};
use crate::ai_subtitles::config::{
    redact, validate_transcription_request, AiSubtitlesConfig, AudioFormat, AudioMode,
    DeliveryMode, ProviderKind,
};
use crate::ai_subtitles::providers::{transcribe_audio_bytes_cancellable, TranscribeError};
use crate::ai_subtitles::storage::{
    build_cache_descriptor, compute_cache_key, delete_partial_records, delete_regen_partial,
    now_unix_ms, read_complete_record, read_partial_record, resolve_paths, write_complete_record,
    write_partial_record, CacheEntryMeta, CompleteCacheRecord, MediaIdentityInput,
    PartialCacheRecord, PartialChunkEntry,
};
use crate::ai_subtitles::transcript::{
    merge_chunks, ChunkTranscriptPart, MergedTranscript, NormalizedTranscript,
};
use crate::mpv::MpvState;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::future::Future;
use std::sync::{Arc, Mutex as StdMutex};
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tokio::sync::{mpsc, watch, Mutex, Notify};

pub const AI_SUBTITLES_PROGRESS_EVENT: &str = "ai-subtitles://progress";
pub const AI_SUBTITLES_PARTIAL_EVENT: &str = "ai-subtitles://partial-ready";
pub const MAX_RATE_LIMIT_WAIT_SECS: u64 = 300;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum JobStage {
    Extracting,
    Transcribing,
    RateLimited,
    Formatting,
    Ready,
    Cancelled,
    Error,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct JobProgressEvent {
    pub job_id: String,
    pub scope_key: String,
    pub cache_key: String,
    pub stage: JobStage,
    pub completed_chunks: usize,
    pub total_chunks: usize,
    pub resumed_chunks: usize,
    pub resuming_from_partial: bool,
    pub percent: u8,
    pub audio_format: Option<AudioFormat>,
    pub message: String,
    pub error: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub retry_wait_seconds: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub retry_part: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub retry_attempt: Option<u8>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub retry_max_attempts: Option<u8>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartJobRequest {
    pub job_id: String,
    pub scope_key: String,
    pub config: AiSubtitlesConfig,
    pub identity: MediaIdentityInput,
    #[serde(default)]
    pub headers: Option<HashMap<String, String>>,
    #[serde(default)]
    pub ignore_cache: bool,
    #[serde(default)]
    pub start_position_sec: Option<f64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GenerateJobResult {
    pub cache_key: String,
    pub from_cache: bool,
    pub resumed_chunks: usize,
    pub total_chunks: usize,
    pub language: Option<String>,
    pub model: String,
    pub provider: ProviderKind,
    pub audio_track_key: String,
    pub audio_track_label: String,
    pub audio_track_lang: Option<String>,
    pub audio_ordinal: u32,
    pub has_multiple_audio_tracks: bool,
    pub media_title: String,
    pub season: Option<u32>,
    pub episode: Option<u32>,
    pub transcript: MergedTranscript,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct JobPartialEvent {
    pub job_id: String,
    pub scope_key: String,
    pub cache_key: String,
    pub contiguous_chunks: usize,
    pub completed_chunks: usize,
    pub total_chunks: usize,
    pub percent: u8,
    pub covered_ranges: Vec<(f64, f64)>,
    pub language: Option<String>,
    pub model: String,
    pub provider: ProviderKind,
    pub audio_track_key: String,
    pub audio_track_label: String,
    pub audio_track_lang: Option<String>,
    pub audio_ordinal: u32,
    pub has_multiple_audio_tracks: bool,
    pub media_title: String,
    pub season: Option<u32>,
    pub episode: Option<u32>,
    pub transcript: MergedTranscript,
}

struct ActiveJobEntry {
    job_id: String,
    scope_key: String,
    cancel_tx: watch::Sender<bool>,
}

pub struct AiSubtitlesManager {
    active: Mutex<Option<ActiveJobEntry>>,
}

impl AiSubtitlesManager {
    pub fn new() -> Self {
        Self {
            active: Mutex::new(None),
        }
    }

    pub async fn register_job(
        &self,
        job_id: String,
        scope_key: String,
    ) -> (watch::Sender<bool>, watch::Receiver<bool>) {
        let (cancel_tx, cancel_rx) = watch::channel(false);
        let mut guard = self.active.lock().await;
        if let Some(prev) = guard.take() {
            let _ = prev.cancel_tx.send(true);
        }
        *guard = Some(ActiveJobEntry {
            job_id,
            scope_key,
            cancel_tx: cancel_tx.clone(),
        });
        (cancel_tx, cancel_rx)
    }

    pub async fn cancel_for_scope(&self, scope_key: Option<&str>) {
        let mut guard = self.active.lock().await;
        if let Some(entry) = guard.as_ref() {
            if scope_key.is_none() || scope_key == Some(entry.scope_key.as_str()) {
                let _ = entry.cancel_tx.send(true);
                guard.take();
            }
        }
    }

    pub fn cancel_all(&self) {
        if let Ok(mut guard) = self.active.try_lock() {
            if let Some(entry) = guard.take() {
                let _ = entry.cancel_tx.send(true);
            }
        }
    }

    pub async fn trigger_cancel(&self, job_id: &str) {
        let guard = self.active.lock().await;
        if let Some(entry) = guard.as_ref() {
            if entry.job_id == job_id {
                let _ = entry.cancel_tx.send(true);
            }
        }
    }

    pub async fn clear_if_matches(&self, job_id: &str) {
        let mut guard = self.active.lock().await;
        if guard.as_ref().is_some_and(|e| e.job_id == job_id) {
            guard.take();
        }
    }
}

fn emit_progress(app: &AppHandle, event: &JobProgressEvent) {
    let _ = app.emit(AI_SUBTITLES_PROGRESS_EVENT, event);
}

#[cfg(test)]
pub fn contiguous_prefix_len(
    completed_parts: &BTreeMap<usize, PartialChunkEntry>,
    total_chunks: usize,
) -> usize {
    let mut prefix = 0usize;
    while prefix < total_chunks && completed_parts.contains_key(&prefix) {
        prefix += 1;
    }
    prefix
}

#[cfg(test)]
pub fn merge_contiguous_prefix(
    completed_parts: &BTreeMap<usize, PartialChunkEntry>,
    prefix_len: usize,
) -> Result<Option<MergedTranscript>, String> {
    if prefix_len == 0 {
        return Ok(None);
    }
    let indices: Vec<usize> = (0..prefix_len)
        .take_while(|idx| completed_parts.contains_key(idx))
        .collect();
    merge_chunk_indices(completed_parts, &indices)
}

pub fn collect_progressive_indices(
    completed_parts: &BTreeMap<usize, PartialChunkEntry>,
    total_chunks: usize,
    start_chunk_index: usize,
) -> Vec<usize> {
    if total_chunks == 0 {
        return Vec::new();
    }
    let mut picked = std::collections::BTreeSet::new();
    let mut idx = 0usize;
    while idx < total_chunks && completed_parts.contains_key(&idx) {
        picked.insert(idx);
        idx += 1;
    }
    let mut fwd = start_chunk_index.min(total_chunks);
    while fwd < total_chunks && completed_parts.contains_key(&fwd) {
        picked.insert(fwd);
        fwd += 1;
    }
    picked.into_iter().collect()
}

pub fn merge_covered_ranges(
    completed_parts: &BTreeMap<usize, PartialChunkEntry>,
    indices: &[usize],
) -> Vec<(f64, f64)> {
    let mut intervals: Vec<(f64, f64)> = indices
        .iter()
        .filter_map(|idx| {
            let entry = completed_parts.get(idx)?;
            let start = entry.offset.max(0.0);
            let end = (entry.offset + entry.duration).max(start);
            if end > start {
                Some((start, end))
            } else {
                None
            }
        })
        .collect();
    if intervals.is_empty() {
        return Vec::new();
    }
    intervals.sort_by(|a, b| a.0.total_cmp(&b.0));
    let mut merged: Vec<(f64, f64)> = Vec::with_capacity(intervals.len());
    for (start, end) in intervals {
        if let Some(last) = merged.last_mut() {
            if start <= last.1 + 0.05 {
                if end > last.1 {
                    last.1 = end;
                }
                continue;
            }
        }
        merged.push((start, end));
    }
    merged
}

pub fn merge_chunk_indices(
    completed_parts: &BTreeMap<usize, PartialChunkEntry>,
    indices: &[usize],
) -> Result<Option<MergedTranscript>, String> {
    if indices.is_empty() {
        return Ok(None);
    }
    let mut parts = Vec::with_capacity(indices.len());
    for idx in indices {
        if let Some(entry) = completed_parts.get(idx) {
            parts.push(ChunkTranscriptPart {
                offset: entry.offset,
                duration: entry.duration,
                transcript: entry.transcript.clone(),
            });
        }
    }
    if parts.is_empty() {
        return Ok(None);
    }
    merge_chunks(&parts).map(Some)
}

#[allow(clippy::too_many_arguments)]
fn maybe_emit_progressive_partial(
    app: &AppHandle,
    partial_arc: &Arc<StdMutex<PartialCacheRecord>>,
    last_emitted_indices: &mut Vec<usize>,
    start_chunk_index: usize,
    total_chunks: usize,
    job_id: &str,
    scope_key: &str,
    cache_key: &str,
    provider: ProviderKind,
    model: &str,
) {
    let snapshot = {
        let guard = partial_arc.lock().unwrap_or_else(|e| e.into_inner());
        let indices = collect_progressive_indices(
            &guard.completed_parts,
            total_chunks,
            start_chunk_index,
        );
        if indices.is_empty() || indices.len() >= total_chunks || indices == *last_emitted_indices {
            return;
        }
        let completed_chunks = guard.completed_parts.len();
        let meta = guard.meta.clone();
        let covered_ranges = merge_covered_ranges(&guard.completed_parts, &indices);
        let merged = merge_chunk_indices(&guard.completed_parts, &indices);
        (indices, completed_chunks, meta, covered_ranges, merged)
    };
    let (indices, completed_chunks, meta, covered_ranges, merged_res) = snapshot;
    let Ok(Some(transcript)) = merged_res else {
        return;
    };
    let contiguous_chunks = indices.len();
    *last_emitted_indices = indices;
    let language = transcript
        .language
        .clone()
        .or_else(|| meta.detected_language.clone())
        .or_else(|| {
            let s = meta.source_language.as_str();
            if s.is_empty() || s == "auto" {
                None
            } else {
                Some(s.to_string())
            }
        });
    let percent = percent_for(completed_chunks, total_chunks).min(99);
    let _ = app.emit(
        AI_SUBTITLES_PARTIAL_EVENT,
        &JobPartialEvent {
            job_id: job_id.to_string(),
            scope_key: scope_key.to_string(),
            cache_key: cache_key.to_string(),
            contiguous_chunks,
            completed_chunks,
            total_chunks,
            percent,
            covered_ranges,
            language,
            model: model.to_string(),
            provider,
            audio_track_key: meta.audio_track_key,
            audio_track_label: meta.audio_track_label,
            audio_track_lang: meta.audio_track_lang,
            audio_ordinal: meta.audio_ordinal,
            has_multiple_audio_tracks: meta.has_multiple_audio_tracks,
            media_title: meta.media_title,
            season: meta.season,
            episode: meta.episode,
            transcript,
        },
    );
}

fn percent_for(completed: usize, total: usize) -> u8 {
    if total == 0 {
        return 0;
    }
    ((completed as f64 / total as f64) * 100.0)
        .round()
        .clamp(0.0, 100.0) as u8
}

fn merge_headers(source: &mut ActiveMpvAudioSource, extra: Option<&HashMap<String, String>>) {
    let Some(extra) = extra else {
        return;
    };
    for (k, v) in extra {
        if !k.trim().is_empty() {
            source.headers.insert(k.clone(), v.clone());
        }
    }
}

fn plans_compatible(
    existing: &PartialCacheRecord,
    audio_mode: AudioMode,
    duration_sec: f64,
) -> bool {
    existing.audio_mode == audio_mode
        && (existing.duration_sec - duration_sec).abs() <= 5.0
        && !existing.plan.is_empty()
}

pub fn merge_sub_parts_relative(
    plan_offset: f64,
    mut parts: Vec<(usize, ChunkTranscriptPart)>,
) -> Result<NormalizedTranscript, String> {
    parts.sort_by_key(|(idx, _)| *idx);
    let relative_parts: Vec<ChunkTranscriptPart> = parts
        .into_iter()
        .map(|(_, mut p)| {
            p.offset = (p.offset - plan_offset).max(0.0);
            p
        })
        .collect();
    let merged = merge_chunks(&relative_parts)?;
    Ok(NormalizedTranscript {
        text: merged.text,
        language: merged.language,
        segments: merged.segments,
        words: merged.words,
        warnings: merged.warnings,
    })
}

pub fn select_job_failure(
    workers_err: Option<String>,
    extractor_err: Option<String>,
) -> Option<(bool, String)> {
    let real_err = [workers_err.as_ref(), extractor_err.as_ref()]
        .into_iter()
        .flatten()
        .find(|msg| msg.as_str() != "Cancelled")
        .cloned();
    if let Some(msg) = real_err {
        return Some((false, msg));
    }
    if workers_err.is_some() || extractor_err.is_some() {
        return Some((true, "Cancelled".to_string()));
    }
    None
}

fn verify_plan_completeness(
    plan: &[crate::ai_subtitles::storage::ChunkSpec],
    completed_parts: &BTreeMap<usize, PartialChunkEntry>,
    duration_sec: f64,
) -> Result<(), String> {
    if completed_parts.is_empty() {
        return Err("No audio transcription chunks succeeded.".to_string());
    }
    let total_chunks = plan.len();
    let missing: Vec<&crate::ai_subtitles::storage::ChunkSpec> = plan
        .iter()
        .filter(|spec| !completed_parts.contains_key(&spec.index))
        .collect();
    if missing.is_empty() {
        return Ok(());
    }
    let only_trailing_eos = completed_parts.len() >= total_chunks.saturating_sub(1)
        && missing
            .iter()
            .all(|spec| spec.offset >= duration_sec - 10.0);
    if only_trailing_eos {
        return Ok(());
    }
    Err(
        "Audio transcription finished with missing parts; completed parts were saved in resumable cache."
            .to_string(),
    )
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum RateLimitDecision {
    RetryAfter(u64),
    Stop(String),
}

pub fn decide_rate_limit_action(
    auto_retry: bool,
    retry_delay_secs: u64,
    max_retries: u8,
    attempts_used: u8,
    server_wait_secs: Option<u64>,
    raw_message: &str,
) -> RateLimitDecision {
    if !auto_retry {
        return RateLimitDecision::Stop(raw_message.to_string());
    }
    let wait_secs = server_wait_secs
        .unwrap_or(retry_delay_secs)
        .max(1);
    if wait_secs > MAX_RATE_LIMIT_WAIT_SECS {
        return RateLimitDecision::Stop(format!(
            "Provider rate limit requested a {wait_secs}s wait (over the 5-minute limit, likely an hourly or daily quota). Stopped immediately; completed parts were saved in resumable cache."
        ));
    }
    if attempts_used >= max_retries {
        return RateLimitDecision::Stop(format!(
            "Rate limit (HTTP 429) persisted after {max_retries} automatic retries. Stopped and saved completed parts in resumable cache. ({raw_message})"
        ));
    }
    RateLimitDecision::RetryAfter(wait_secs)
}

/// Shared queue-wide pause gate so parallel workers stop firing immediately whenever any worker hits HTTP 429.
pub struct RateLimitGate {
    deadline: StdMutex<Option<tokio::time::Instant>>,
    notify: Notify,
}

impl RateLimitGate {
    pub fn new() -> Self {
        Self {
            deadline: StdMutex::new(None),
            notify: Notify::new(),
        }
    }

    pub fn extend_pause(&self, duration: Duration) -> tokio::time::Instant {
        let candidate = tokio::time::Instant::now() + duration;
        let mut guard = self.deadline.lock().unwrap_or_else(|e| e.into_inner());
        let next = match *guard {
            Some(existing) if existing >= candidate => existing,
            _ => {
                *guard = Some(candidate);
                candidate
            }
        };
        drop(guard);
        self.notify.notify_waiters();
        next
    }

    pub async fn wait_until_clear_cancellable(
        &self,
        cancel_rx: &mut watch::Receiver<bool>,
    ) -> Result<(), String> {
        loop {
            if *cancel_rx.borrow() {
                return Err("Cancelled".to_string());
            }
            let maybe_deadline = *self.deadline.lock().unwrap_or_else(|e| e.into_inner());
            let Some(deadline) = maybe_deadline else {
                return Ok(());
            };
            let now = tokio::time::Instant::now();
            if now >= deadline {
                return Ok(());
            }
            let notified = self.notify.notified();
            tokio::select! {
                _ = tokio::time::sleep_until(deadline) => return Ok(()),
                _ = notified => continue,
                _ = async {
                    while !*cancel_rx.borrow() {
                        if cancel_rx.changed().await.is_err() {
                            std::future::pending::<()>().await;
                        }
                    }
                } => return Err("Cancelled".to_string()),
            }
        }
    }
}

async fn sleep_tick_cancellable(
    duration: Duration,
    cancel_rx: &mut watch::Receiver<bool>,
) -> Result<(), String> {
    if *cancel_rx.borrow() {
        return Err("Cancelled".to_string());
    }
    tokio::select! {
        _ = tokio::time::sleep(duration) => Ok(()),
        _ = async {
            while !*cancel_rx.borrow() {
                if cancel_rx.changed().await.is_err() {
                    std::future::pending::<()>().await;
                }
            }
        } => Err("Cancelled".to_string()),
    }
}

#[allow(clippy::too_many_arguments)]
pub async fn execute_with_rate_limit_retry<F, Fut, OnWait, OnResume>(
    gate: &RateLimitGate,
    auto_retry: bool,
    retry_delay_secs: u64,
    max_retries: u8,
    tick_unit: Duration,
    mut cancel_rx: watch::Receiver<bool>,
    mut attempt_fn: F,
    mut on_wait: OnWait,
    mut on_resume: OnResume,
) -> Result<NormalizedTranscript, String>
where
    F: FnMut(watch::Receiver<bool>) -> Fut,
    Fut: Future<Output = Result<NormalizedTranscript, TranscribeError>>,
    OnWait: FnMut(u64, u8),
    OnResume: FnMut(u8),
{
    let mut attempts_used: u8 = 0;
    loop {
        gate.wait_until_clear_cancellable(&mut cancel_rx).await?;
        match attempt_fn(cancel_rx.clone()).await {
            Ok(transcript) => return Ok(transcript),
            Err(TranscribeError::Cancelled) => return Err("Cancelled".to_string()),
            Err(TranscribeError::Fatal(msg)) => return Err(msg),
            Err(TranscribeError::RateLimited {
                retry_after_secs,
                message,
            }) => {
                match decide_rate_limit_action(
                    auto_retry,
                    retry_delay_secs,
                    max_retries,
                    attempts_used,
                    retry_after_secs,
                    &message,
                ) {
                    RateLimitDecision::Stop(msg) => return Err(msg),
                    RateLimitDecision::RetryAfter(wait_secs) => {
                        attempts_used = attempts_used.saturating_add(1);
                        gate.extend_pause(tick_unit.saturating_mul(wait_secs.min(u32::MAX as u64) as u32));
                        for remaining in (1..=wait_secs).rev() {
                            on_wait(remaining, attempts_used);
                            sleep_tick_cancellable(tick_unit, &mut cancel_rx).await?;
                        }
                        gate.wait_until_clear_cancellable(&mut cancel_rx).await?;
                        on_resume(attempts_used);
                    }
                }
            }
        }
    }
}

/// Bounded worker pool with zero automatic retries and immediate cancellation on first error.
pub async fn run_bounded_workers<W, F, Fut, OnDone>(
    rx: mpsc::Receiver<W>,
    concurrency: usize,
    cancel_rx: watch::Receiver<bool>,
    on_cancel: Arc<dyn Fn() + Send + Sync>,
    process_item: F,
    mut on_done: OnDone,
) -> Result<(), String>
where
    W: Send + 'static,
    F: Fn(W, watch::Receiver<bool>) -> Fut + Send + Sync + 'static,
    Fut: Future<Output = Result<(usize, usize, usize, f64, f64, NormalizedTranscript), String>> + Send,
    OnDone: FnMut(usize, usize, usize, f64, f64, NormalizedTranscript) -> Result<(), String>,
{
    let shared_rx = Arc::new(Mutex::new(rx));
    let process = Arc::new(process_item);
    let worker_count = concurrency.clamp(1, 3);
    let (res_tx, mut res_rx) = mpsc::channel::<
        Result<(usize, usize, usize, f64, f64, NormalizedTranscript), String>,
    >(worker_count * 2);

    let mut handles = Vec::with_capacity(worker_count);
    for _ in 0..worker_count {
        let rx_clone = shared_rx.clone();
        let proc_clone = process.clone();
        let mut cancel_clone = cancel_rx.clone();
        let res_tx_clone = res_tx.clone();
        let cancel_trigger = on_cancel.clone();
        handles.push(tokio::spawn(async move {
            loop {
                if *cancel_clone.borrow() {
                    break;
                }
                let next_item = {
                    let mut guard = rx_clone.lock().await;
                    tokio::select! {
                        item = guard.recv() => item,
                        _ = async {
                            while !*cancel_clone.borrow() {
                                if cancel_clone.changed().await.is_err() {
                                    std::future::pending::<()>().await;
                                }
                            }
                        } => None,
                    }
                };
                let Some(item) = next_item else {
                    break;
                };
                let res = proc_clone(item, cancel_clone.clone()).await;
                let failed = res.is_err();
                if failed {
                    cancel_trigger();
                }
                let _ = res_tx_clone.send(res).await;
                if failed {
                    break;
                }
            }
        }));
    }
    drop(res_tx);

    let mut first_error: Option<String> = None;
    while let Some(res) = res_rx.recv().await {
        match res {
            Ok((plan_idx, sub_idx, sub_total, offset, duration, transcript)) => {
                if first_error.is_none() {
                    if let Err(err) =
                        on_done(plan_idx, sub_idx, sub_total, offset, duration, transcript)
                    {
                        first_error = Some(err);
                        on_cancel();
                    }
                }
            }
            Err(err) => {
                if first_error.is_none() {
                    first_error = Some(err);
                    on_cancel();
                }
            }
        }
    }

    for h in handles {
        let _ = h.await;
    }

    if let Some(err) = first_error {
        return Err(err);
    }
    if *cancel_rx.borrow() {
        return Err("Cancelled".to_string());
    }
    Ok(())
}

pub async fn execute_generation_job(
    app: &AppHandle,
    mpv_state: &MpvState,
    manager: &AiSubtitlesManager,
    req: StartJobRequest,
    api_key: Option<String>,
    secrets: &[String],
) -> Result<GenerateJobResult, String> {
    let validated = validate_transcription_request(&req.config, api_key)
        .map_err(|e| redact(&e, secrets))?;
    let paths = resolve_paths(app, &req.config).map_err(|e| redact(&e, secrets))?;
    let descriptor = build_cache_descriptor(&validated, &req.identity);
    let cache_key = compute_cache_key(&descriptor).map_err(|e| redact(&e, secrets))?;

    // Check complete cache before touching mpv/ffmpeg/network.
    if req.config.cache_enabled && !req.ignore_cache {
        if let Ok(Some(record)) = read_complete_record(&paths.effective_cache, &cache_key) {
            emit_progress(
                app,
                &JobProgressEvent {
                    job_id: req.job_id.clone(),
                    scope_key: req.scope_key.clone(),
                    cache_key: cache_key.clone(),
                    stage: JobStage::Ready,
                    completed_chunks: record.total_chunks,
                    total_chunks: record.total_chunks,
                    resumed_chunks: record.total_chunks,
                    resuming_from_partial: false,
                    percent: 100,
                    audio_format: Some(validated.audio_format),
                    message: "Loaded from cache.".to_string(),
                    error: None,
                    retry_wait_seconds: None,
                    retry_part: None,
                    retry_attempt: None,
                    retry_max_attempts: None,
                },
            );
            return Ok(GenerateJobResult {
                cache_key,
                from_cache: true,
                resumed_chunks: record.total_chunks,
                total_chunks: record.total_chunks,
                language: record
                    .transcript
                    .language
                    .clone()
                    .or(record.meta.detected_language.clone()),
                model: record.meta.model,
                provider: record.meta.provider,
                audio_track_key: record.meta.audio_track_key,
                audio_track_label: record.meta.audio_track_label,
                audio_track_lang: record.meta.audio_track_lang,
                audio_ordinal: record.meta.audio_ordinal,
                has_multiple_audio_tracks: record.meta.has_multiple_audio_tracks,
                media_title: record.meta.media_title,
                season: record.meta.season,
                episode: record.meta.episode,
                transcript: record.transcript,
            });
        }
    }

    let mut source = mpv_state
        .active_audio_source()
        .await
        .map_err(|e| redact(&e, secrets))?;
    merge_headers(&mut source, req.headers.as_ref());
    let duration_sec = validate_audio_source_duration(source.is_live, source.duration_sec)?;

    let mut existing_partial = if req.config.cache_enabled && !req.ignore_cache {
        read_partial_record(&paths.effective_cache, &cache_key, false)
            .ok()
            .flatten()
    } else {
        None
    };

    let (plan, completed_parts, resumed_chunks, resuming_from_partial) =
        if let Some(partial) = existing_partial.take() {
            if plans_compatible(&partial, validated.audio_mode, duration_sec) {
                let count = partial.completed_parts.len();
                (partial.plan, partial.completed_parts, count, count > 0)
            } else {
                let fresh_plan = plan_audio_chunks(
                    duration_sec,
                    validated.audio_mode,
                    validated.audio_format,
                    validated.chunk_seconds,
                    validated.max_upload_mb,
                )?;
                (fresh_plan, BTreeMap::new(), 0, false)
            }
        } else {
            let fresh_plan = plan_audio_chunks(
                duration_sec,
                validated.audio_mode,
                validated.audio_format,
                validated.chunk_seconds,
                validated.max_upload_mb,
            )?;
            (fresh_plan, BTreeMap::new(), 0, false)
        };

    let total_chunks = plan.len();
    if total_chunks == 0 {
        return Err("No audio chunks were planned for this media.".to_string());
    }

    let now_ms = now_unix_ms();
    let entry_meta = CacheEntryMeta {
        episode_key: req.identity.episode_key.clone(),
        imdb_episode_key: req.identity.imdb_episode_key.clone(),
        release_fingerprint: req.identity.release_fingerprint.clone(),
        audio_track_key: req.identity.audio_track_key.clone(),
        audio_track_label: req.identity.audio_track_label.clone(),
        audio_track_lang: req.identity.audio_track_lang.clone(),
        audio_ordinal: req.identity.audio_ordinal,
        has_multiple_audio_tracks: req.identity.has_multiple_audio_tracks,
        media_title: req.identity.media_title.clone(),
        season: req.identity.season,
        episode: req.identity.episode,
        provider: validated.provider,
        model: validated.model.clone(),
        detected_language: None,
        source_language: descriptor.source_language.clone(),
        translate: validated.translate,
        created_at: now_ms,
        updated_at: now_ms,
    };

    let partial_record = Arc::new(StdMutex::new(PartialCacheRecord {
        key: cache_key.clone(),
        descriptor: descriptor.clone(),
        meta: entry_meta.clone(),
        duration_sec,
        audio_mode: validated.audio_mode,
        plan: plan.clone(),
        completed_parts: completed_parts.clone(),
        updated_at: now_ms,
    }));

    let completed_indices: HashSet<usize> = completed_parts.keys().copied().collect();
    let (cancel_tx, cancel_rx) = manager
        .register_job(req.job_id.clone(), req.scope_key.clone())
        .await;

    emit_progress(
        app,
        &JobProgressEvent {
            job_id: req.job_id.clone(),
            scope_key: req.scope_key.clone(),
            cache_key: cache_key.clone(),
            stage: JobStage::Extracting,
            completed_chunks: resumed_chunks,
            total_chunks,
            resumed_chunks,
            resuming_from_partial,
            percent: percent_for(resumed_chunks, total_chunks),
            audio_format: Some(validated.audio_format),
            message: if resuming_from_partial {
                format!("Resuming ({resumed_chunks}/{total_chunks})…")
            } else {
                "Extracting audio…".to_string()
            },
            error: None,
            retry_wait_seconds: None,
            retry_part: None,
            retry_attempt: None,
            retry_max_attempts: None,
        },
    );

    let temp_guard = TempDirGuard::new(&req.job_id)?;
    let missing_count = total_chunks.saturating_sub(resumed_chunks);
    let progressive_enabled =
        validated.delivery_mode == DeliveryMode::Progressive && validated.audio_mode == AudioMode::Chunks;
    let start_chunk_index = if validated.audio_mode == AudioMode::Chunks {
        select_start_chunk_index(
            &plan,
            req.start_position_sec,
            validated.prioritize_current_position,
        )
    } else {
        0
    };
    let mut last_emitted_indices: Vec<usize> = Vec::new();

    if progressive_enabled && resuming_from_partial && missing_count > 0 {
        maybe_emit_progressive_partial(
            app,
            &partial_record,
            &mut last_emitted_indices,
            start_chunk_index,
            total_chunks,
            &req.job_id,
            &req.scope_key,
            &cache_key,
            validated.provider,
            &validated.model,
        );
    }

    if missing_count > 0 {
        let (tx, rx) = mpsc::channel::<PreparedAudioUpload>(
            (validated.parallel_requests as usize).saturating_mul(2).max(2),
        );

        let extractor_temp = temp_guard.path.clone();
        let extractor_plan = plan.clone();
        let extractor_completed = completed_indices.clone();
        let extractor_source = source.clone();
        let extractor_mode = validated.audio_mode;
        let extractor_format = validated.audio_format;
        let extractor_start_pos = req.start_position_sec;
        let extractor_prioritize = validated.prioritize_current_position;
        let max_upload_bytes = (validated.max_upload_mb as usize) * 1_000_000;
        let mut extractor_cancel = cancel_rx.clone();

        let extractor_handle = tokio::spawn(async move {
            match extractor_mode {
                AudioMode::Whole => {
                    if !extractor_completed.contains(&0) {
                        let upload = extract_whole_audio(
                            &extractor_source,
                            &extractor_temp,
                            extractor_format,
                            max_upload_bytes,
                            duration_sec,
                            &mut extractor_cancel,
                        )
                        .await?;
                        tx.send(upload)
                            .await
                            .map_err(|_| "Cancelled".to_string())?;
                    }
                    Ok::<(), String>(())
                }
                AudioMode::Chunks => {
                    stream_missing_chunks_sequentially(
                        &extractor_source,
                        &extractor_temp,
                        &extractor_plan,
                        &extractor_completed,
                        extractor_start_pos,
                        extractor_prioritize,
                        extractor_format,
                        max_upload_bytes,
                        tx,
                        &mut extractor_cancel,
                    )
                    .await
                }
            }
        });

        let validated_arc = Arc::new(validated.clone());
        let app_clone = app.clone();
        let on_cancel: Arc<dyn Fn() + Send + Sync> = {
            let tx = cancel_tx.clone();
            Arc::new(move || {
                let _ = tx.send(true);
            })
        };

        let mut sub_groups: HashMap<usize, Vec<(usize, ChunkTranscriptPart)>> = HashMap::new();
        let mut completed_count = resumed_chunks;
        let cache_enabled = req.config.cache_enabled;
        let ignore_cache = req.ignore_cache;
        let cache_dir = paths.effective_cache.clone();
        let partial_arc = partial_record.clone();
        let rate_gate = Arc::new(RateLimitGate::new());
        let app_workers = app.clone();
        let partial_workers = partial_record.clone();
        let job_id_workers = req.job_id.clone();
        let scope_key_workers = req.scope_key.clone();
        let cache_key_workers = cache_key.clone();

        let workers_res = run_bounded_workers(
            rx,
            validated.parallel_requests as usize,
            cancel_rx.clone(),
            on_cancel,
            move |upload, item_cancel| {
                let req_cfg = validated_arc.clone();
                let gate = rate_gate.clone();
                let app_ev = app_workers.clone();
                let partial_ev = partial_workers.clone();
                let jid = job_id_workers.clone();
                let skey = scope_key_workers.clone();
                let ckey = cache_key_workers.clone();
                async move {
                    let part_num = upload.plan_index + 1;
                    let transcript = execute_with_rate_limit_retry(
                        &gate,
                        req_cfg.rate_limit_auto_retry,
                        req_cfg.rate_limit_retry_delay_seconds,
                        req_cfg.rate_limit_max_retries,
                        Duration::from_secs(1),
                        item_cancel,
                        |attempt_cancel| {
                            transcribe_audio_bytes_cancellable(
                                &req_cfg,
                                &upload.bytes,
                                upload.ext,
                                upload.mime,
                                attempt_cancel,
                            )
                        },
                        |remaining, attempt| {
                            let done_now = partial_ev
                                .lock()
                                .unwrap_or_else(|e| e.into_inner())
                                .completed_parts
                                .len();
                            emit_progress(
                                &app_ev,
                                &JobProgressEvent {
                                    job_id: jid.clone(),
                                    scope_key: skey.clone(),
                                    cache_key: ckey.clone(),
                                    stage: JobStage::RateLimited,
                                    completed_chunks: done_now,
                                    total_chunks,
                                    resumed_chunks,
                                    resuming_from_partial,
                                    percent: percent_for(done_now, total_chunks),
                                    audio_format: Some(req_cfg.audio_format),
                                    message: format!(
                                        "Rate limited — retrying part {part_num}/{total_chunks} in {remaining}s…"
                                    ),
                                    error: None,
                                    retry_wait_seconds: Some(remaining),
                                    retry_part: Some(part_num),
                                    retry_attempt: Some(attempt),
                                    retry_max_attempts: Some(req_cfg.rate_limit_max_retries),
                                },
                            );
                        },
                        |attempt| {
                            let done_now = partial_ev
                                .lock()
                                .unwrap_or_else(|e| e.into_inner())
                                .completed_parts
                                .len();
                            emit_progress(
                                &app_ev,
                                &JobProgressEvent {
                                    job_id: jid.clone(),
                                    scope_key: skey.clone(),
                                    cache_key: ckey.clone(),
                                    stage: JobStage::Transcribing,
                                    completed_chunks: done_now,
                                    total_chunks,
                                    resumed_chunks,
                                    resuming_from_partial,
                                    percent: percent_for(done_now, total_chunks),
                                    audio_format: Some(req_cfg.audio_format),
                                    message: format!(
                                        "Retrying part {part_num}/{total_chunks} (attempt {attempt}/{})…",
                                        req_cfg.rate_limit_max_retries
                                    ),
                                    error: None,
                                    retry_wait_seconds: None,
                                    retry_part: Some(part_num),
                                    retry_attempt: Some(attempt),
                                    retry_max_attempts: Some(req_cfg.rate_limit_max_retries),
                                },
                            );
                        },
                    )
                    .await?;
                    Ok((
                        upload.plan_index,
                        upload.sub_index,
                        upload.sub_total,
                        upload.offset,
                        upload.duration,
                        transcript,
                    ))
                }
            },
            |plan_idx, sub_idx, sub_total, offset, duration, transcript| {
                let finalized_entry = if sub_total <= 1 {
                    Some(PartialChunkEntry {
                        index: plan_idx,
                        offset,
                        duration,
                        transcript,
                    })
                } else {
                    let group = sub_groups.entry(plan_idx).or_default();
                    group.push((
                        sub_idx,
                        ChunkTranscriptPart {
                            offset,
                            duration,
                            transcript,
                        },
                    ));
                    if group.len() == sub_total {
                        let parts = sub_groups.remove(&plan_idx).unwrap_or_default();
                        let plan_spec = &plan[plan_idx];
                        let normalized = merge_sub_parts_relative(plan_spec.offset, parts)?;
                        Some(PartialChunkEntry {
                            index: plan_idx,
                            offset: plan_spec.offset,
                            duration: plan_spec.duration,
                            transcript: normalized,
                        })
                    } else {
                        None
                    }
                };

                if let Some(entry) = finalized_entry {
                    {
                        let mut guard = partial_arc.lock().unwrap_or_else(|e| e.into_inner());
                        guard.completed_parts.insert(plan_idx, entry);
                        guard.updated_at = now_unix_ms();
                        completed_count = guard.completed_parts.len();
                        if cache_enabled {
                            write_partial_record(&cache_dir, &guard, ignore_cache)?;
                        }
                    }
                    emit_progress(
                        &app_clone,
                        &JobProgressEvent {
                            job_id: req.job_id.clone(),
                            scope_key: req.scope_key.clone(),
                            cache_key: cache_key.clone(),
                            stage: JobStage::Transcribing,
                            completed_chunks: completed_count,
                            total_chunks,
                            resumed_chunks,
                            resuming_from_partial,
                            percent: percent_for(completed_count, total_chunks),
                            audio_format: Some(validated.audio_format),
                            message: format!(
                                "Transcribing part {completed_count}/{total_chunks} ({}%)…",
                                percent_for(completed_count, total_chunks)
                            ),
                            error: None,
                            retry_wait_seconds: None,
                            retry_part: None,
                            retry_attempt: None,
                            retry_max_attempts: None,
                        },
                    );
                    if progressive_enabled {
                        maybe_emit_progressive_partial(
                            &app_clone,
                            &partial_arc,
                            &mut last_emitted_indices,
                            start_chunk_index,
                            total_chunks,
                            &req.job_id,
                            &req.scope_key,
                            &cache_key,
                            validated.provider,
                            &validated.model,
                        );
                    }
                }
                Ok(())
            },
        )
        .await;

        if workers_res.is_err() {
            manager.trigger_cancel(&req.job_id).await;
        }
        let extractor_res = extractor_handle
            .await
            .map_err(|e| format!("Audio extraction task panicked: {e}"))
            .and_then(|r| r);

        manager.clear_if_matches(&req.job_id).await;
        drop(temp_guard);

        if let Some((is_cancelled, raw_err)) =
            select_job_failure(workers_res.err(), extractor_res.err())
        {
            if req.ignore_cache {
                delete_regen_partial(&paths.effective_cache, &cache_key);
            }
            let scrubbed = redact(&raw_err, secrets);
            let done_now = partial_record
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .completed_parts
                .len();
            emit_progress(
                app,
                &JobProgressEvent {
                    job_id: req.job_id.clone(),
                    scope_key: req.scope_key.clone(),
                    cache_key: cache_key.clone(),
                    stage: if is_cancelled {
                        JobStage::Cancelled
                    } else {
                        JobStage::Error
                    },
                    completed_chunks: done_now,
                    total_chunks,
                    resumed_chunks,
                    resuming_from_partial,
                    percent: percent_for(done_now, total_chunks),
                    audio_format: Some(validated.audio_format),
                    message: if is_cancelled {
                        "Generation cancelled.".to_string()
                    } else {
                        scrubbed.clone()
                    },
                    error: if is_cancelled { None } else { Some(scrubbed.clone()) },
                    retry_wait_seconds: None,
                    retry_part: None,
                    retry_attempt: None,
                    retry_max_attempts: None,
                },
            );
            return Err(if is_cancelled {
                "Cancelled".to_string()
            } else {
                scrubbed
            });
        }
    } else {
        manager.clear_if_matches(&req.job_id).await;
        drop(temp_guard);
    }

    let guard = partial_record.lock().unwrap_or_else(|e| e.into_inner());
    if let Err(err) = verify_plan_completeness(&guard.plan, &guard.completed_parts, duration_sec) {
        if req.ignore_cache {
            delete_regen_partial(&paths.effective_cache, &cache_key);
        }
        let scrubbed = redact(&err, secrets);
        let done_now = guard.completed_parts.len();
        emit_progress(
            app,
            &JobProgressEvent {
                job_id: req.job_id,
                scope_key: req.scope_key,
                cache_key,
                stage: JobStage::Error,
                completed_chunks: done_now,
                total_chunks,
                resumed_chunks,
                resuming_from_partial,
                percent: percent_for(done_now, total_chunks),
                audio_format: Some(validated.audio_format),
                message: scrubbed.clone(),
                error: Some(scrubbed.clone()),
                retry_wait_seconds: None,
                retry_part: None,
                retry_attempt: None,
                retry_max_attempts: None,
            },
        );
        return Err(scrubbed);
    }

    emit_progress(
        app,
        &JobProgressEvent {
            job_id: req.job_id.clone(),
            scope_key: req.scope_key.clone(),
            cache_key: cache_key.clone(),
            stage: JobStage::Formatting,
            completed_chunks: guard.completed_parts.len(),
            total_chunks: guard.completed_parts.len(),
            resumed_chunks,
            resuming_from_partial,
            percent: 100,
            audio_format: Some(validated.audio_format),
            message: "Formatting subtitles…".to_string(),
            error: None,
            retry_wait_seconds: None,
            retry_part: None,
            retry_attempt: None,
            retry_max_attempts: None,
        },
    );

    let parts: Vec<ChunkTranscriptPart> = guard
        .completed_parts
        .values()
        .map(|entry| ChunkTranscriptPart {
            offset: entry.offset,
            duration: entry.duration,
            transcript: entry.transcript.clone(),
        })
        .collect();
    let merged = merge_chunks(&parts).map_err(|e| redact(&e, secrets))?;

    let mut final_meta = guard.meta.clone();
    final_meta.detected_language = merged.language.clone();
    final_meta.updated_at = now_unix_ms();

    if req.config.cache_enabled {
        let complete_record = CompleteCacheRecord {
            key: cache_key.clone(),
            descriptor,
            meta: final_meta.clone(),
            total_chunks: guard.completed_parts.len(),
            transcript: merged.clone(),
        };
        write_complete_record(&paths.effective_cache, &complete_record)
            .map_err(|e| redact(&e, secrets))?;
        delete_partial_records(&paths.effective_cache, &cache_key);
    }

    emit_progress(
        app,
        &JobProgressEvent {
            job_id: req.job_id,
            scope_key: req.scope_key,
            cache_key: cache_key.clone(),
            stage: JobStage::Ready,
            completed_chunks: guard.completed_parts.len(),
            total_chunks: guard.completed_parts.len(),
            resumed_chunks,
            resuming_from_partial,
            percent: 100,
            audio_format: Some(validated.audio_format),
            message: "AI subtitles ready.".to_string(),
            error: None,
            retry_wait_seconds: None,
            retry_part: None,
            retry_attempt: None,
            retry_max_attempts: None,
        },
    );

    Ok(GenerateJobResult {
        cache_key,
        from_cache: false,
        resumed_chunks,
        total_chunks: guard.completed_parts.len(),
        language: merged.language.clone().or(final_meta.detected_language),
        model: final_meta.model,
        provider: final_meta.provider,
        audio_track_key: final_meta.audio_track_key,
        audio_track_label: final_meta.audio_track_label,
        audio_track_lang: final_meta.audio_track_lang,
        audio_ordinal: final_meta.audio_ordinal,
        has_multiple_audio_tracks: final_meta.has_multiple_audio_tracks,
        media_title: final_meta.media_title,
        season: final_meta.season,
        episode: final_meta.episode,
        transcript: merged,
    })
}
