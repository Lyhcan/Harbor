use crate::ai_subtitles::config::{
    validate_save_folder, AiSubtitlesConfig, AudioMode, ExportFormat, ProviderKind,
    ValidatedTranscription,
};
use crate::ai_subtitles::transcript::{
    merge_chunks, ChunkTranscriptPart, MergedTranscript, NormalizedTranscript,
};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, HashSet};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::Manager;
use uuid::Uuid;

const DEFAULT_SUBFOLDER: &str = "ai-subtitles";
const INTERNAL_CACHE_SUBFOLDER: &str = "cache";
const PORTABLE_CACHE_SUBFOLDER: &str = "harbor-ai-subtitles-cache";
const COMPLETE_DIR: &str = "complete";
const PARTIAL_DIR: &str = "partial";
const RENDERED_DIR: &str = "rendered";

/// Target maximum full path length (in UTF-16 code units) kept comfortably under
/// Windows MAX_PATH (260) for Windows Explorer, Google Drive Desktop, and OneDrive.
pub const SAFE_MAX_FULL_PATH_CHARS: usize = 230;
/// Length of compact atomic temp filenames (`.tmp.` + 12 hex chars).
pub const TEMP_FILE_NAME_LEN: usize = 17;
const COMPACT_CACHE_KEY_LEN: usize = 24;
const FULL_CACHE_MAX_SUFFIX_LEN: usize = 84; // "/partial/" (9) + 64-char key + ".regen.json" (11)
const COMPACT_CACHE_MAX_SUFFIX_LEN: usize = 44; // "/partial/" (9) + 24-char key + ".regen.json" (11)

pub fn str_utf16_len(s: &str) -> usize {
    s.encode_utf16().count()
}

pub fn path_utf16_len(path: &Path) -> usize {
    str_utf16_len(&path.to_string_lossy())
}

fn short_sha256_hex(input: &str, len: usize) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    let digest = hasher.finalize();
    let hex: String = digest.iter().map(|b| format!("{b:02x}")).collect();
    hex.chars().take(len).collect()
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageInfo {
    pub default_save_folder: String,
    pub effective_save_folder: String,
    pub using_custom_save_folder: bool,
    pub effective_cache_folder: String,
    pub cache_in_save_folder: bool,
    pub save_folder_exists: bool,
    pub cache_folder_exists: bool,
    pub cache_entry_count: usize,
    pub complete_count: usize,
    pub partial_count: usize,
    pub cache_size_bytes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaIdentityInput {
    pub episode_key: String,
    #[serde(default)]
    pub imdb_episode_key: Option<String>,
    pub release_fingerprint: String,
    pub audio_track_key: String,
    pub audio_track_label: String,
    #[serde(default)]
    pub audio_track_lang: Option<String>,
    #[serde(default)]
    pub audio_ordinal: u32,
    #[serde(default)]
    pub has_multiple_audio_tracks: bool,
    pub media_title: String,
    #[serde(default)]
    pub season: Option<u32>,
    #[serde(default)]
    pub episode: Option<u32>,
}

/// Deterministic descriptor hashed into SHA-256 cache key.
/// Intentionally excludes temporary Debrid/TorBox URLs, audio format (mp3/flac),
/// chunking sizes, and subtitle layout options.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CacheDescriptor {
    pub version: u32,
    pub episode_key: String,
    pub release_fingerprint: String,
    pub audio_track_key: String,
    pub source_language: String,
    pub translate: bool,
    pub provider: ProviderKind,
    pub endpoint_mode: String,
    pub model: String,
    pub pin: String,
    pub strict_no_fallback: bool,
    pub word_timestamps: bool,
    pub response_format: String,
    pub prompt: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CacheEntryMeta {
    pub episode_key: String,
    #[serde(default)]
    pub imdb_episode_key: Option<String>,
    pub release_fingerprint: String,
    pub audio_track_key: String,
    pub audio_track_label: String,
    #[serde(default)]
    pub audio_track_lang: Option<String>,
    #[serde(default)]
    pub audio_ordinal: u32,
    #[serde(default)]
    pub has_multiple_audio_tracks: bool,
    pub media_title: String,
    #[serde(default)]
    pub season: Option<u32>,
    #[serde(default)]
    pub episode: Option<u32>,
    pub provider: ProviderKind,
    pub model: String,
    #[serde(default)]
    pub detected_language: Option<String>,
    pub source_language: String,
    pub translate: bool,
    pub created_at: u64,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChunkSpec {
    pub index: usize,
    pub offset: f64,
    pub duration: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CompleteCacheRecord {
    pub key: String,
    pub descriptor: CacheDescriptor,
    pub meta: CacheEntryMeta,
    pub total_chunks: usize,
    pub transcript: MergedTranscript,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PartialChunkEntry {
    pub index: usize,
    pub offset: f64,
    pub duration: f64,
    pub transcript: NormalizedTranscript,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PartialCacheRecord {
    pub key: String,
    pub descriptor: CacheDescriptor,
    pub meta: CacheEntryMeta,
    pub duration_sec: f64,
    pub audio_mode: AudioMode,
    pub plan: Vec<ChunkSpec>,
    pub completed_parts: BTreeMap<usize, PartialChunkEntry>,
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CachedTrackSummary {
    pub key: String,
    pub is_partial: bool,
    pub exact_release: bool,
    pub matches_active_audio: bool,
    pub matches_active_key: bool,
    pub completed_chunks: usize,
    pub total_chunks: usize,
    pub percent: u8,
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
    pub updated_at: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaCacheListing {
    pub active_cache_key: Option<String>,
    pub tracks: Vec<CachedTrackSummary>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LoadedCachedTranscript {
    pub key: String,
    pub is_partial: bool,
    pub completed_chunks: usize,
    pub total_chunks: usize,
    pub percent: u8,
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

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WriteFormattedSubtitleRequest {
    pub config: AiSubtitlesConfig,
    pub cache_key: String,
    pub is_partial: bool,
    #[serde(default)]
    pub format: Option<ExportFormat>,
    pub content: String,
    pub media_title: String,
    #[serde(default)]
    pub season: Option<u32>,
    #[serde(default)]
    pub episode: Option<u32>,
    #[serde(default)]
    pub language: Option<String>,
    pub model: String,
    pub audio_track_label: String,
    #[serde(default)]
    pub audio_ordinal: u32,
    #[serde(default)]
    pub has_multiple_audio_tracks: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WriteFormattedSubtitleResult {
    pub rendered_path: String,
    pub saved_path: Option<String>,
}

#[derive(Debug, Clone)]
pub struct StoragePaths {
    pub default_save: PathBuf,
    pub effective_save: PathBuf,
    pub using_custom_save: bool,
    pub effective_cache: PathBuf,
}

pub fn now_unix_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub fn resolve_paths(
    app: &tauri::AppHandle,
    config: &AiSubtitlesConfig,
) -> Result<StoragePaths, String> {
    let app_data = app
        .path()
        .app_data_dir()
        .map_err(|err| format!("Could not resolve Harbor data folder: {err}"))?;
    resolve_paths_from_app_data(&app_data, config)
}

pub fn resolve_paths_from_app_data(
    app_data: &Path,
    config: &AiSubtitlesConfig,
) -> Result<StoragePaths, String> {
    let default_save = app_data.join(DEFAULT_SUBFOLDER);
    let custom_save = validate_save_folder(&config.save_folder)?;
    let (effective_save, using_custom_save) = match custom_save {
        Some(custom) => (PathBuf::from(custom), true),
        None => (default_save.clone(), false),
    };
    let effective_cache = if config.store_cache_in_save_folder {
        let portable = effective_save.join(PORTABLE_CACHE_SUBFOLDER);
        if path_utf16_len(&portable) + COMPACT_CACHE_MAX_SUFFIX_LEN <= SAFE_MAX_FULL_PATH_CHARS {
            portable
        } else {
            default_save.join(INTERNAL_CACHE_SUBFOLDER)
        }
    } else {
        default_save.join(INTERNAL_CACHE_SUBFOLDER)
    };
    Ok(StoragePaths {
        default_save,
        effective_save,
        using_custom_save,
        effective_cache,
    })
}

fn count_json_files(dir: &Path) -> (usize, u64) {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return (0, 0);
    };
    let mut count = 0usize;
    let mut bytes = 0u64;
    for entry in entries.flatten() {
        let path = entry.path();
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if !meta.is_file() {
            continue;
        }
        let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
        if name.ends_with(".json") && !name.ends_with(".regen.json") && !name.contains(".tmp.") {
            count += 1;
        }
        bytes += meta.len();
    }
    (count, bytes)
}

fn dir_bytes_only(path: &Path) -> u64 {
    let Ok(entries) = std::fs::read_dir(path) else {
        return 0;
    };
    let mut bytes = 0u64;
    for entry in entries.flatten() {
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        if meta.is_dir() {
            bytes += dir_bytes_only(&entry.path());
        } else if meta.is_file() {
            bytes += meta.len();
        }
    }
    bytes
}

pub fn storage_info_from_paths(paths: &StoragePaths) -> StorageInfo {
    let save_folder_exists = paths.effective_save.is_dir();
    let cache_folder_exists = paths.effective_cache.is_dir();
    let (complete_count, complete_bytes) = count_json_files(&paths.effective_cache.join(COMPLETE_DIR));
    let (partial_count, partial_bytes) = count_json_files(&paths.effective_cache.join(PARTIAL_DIR));
    let rendered_bytes = dir_bytes_only(&paths.effective_cache.join(RENDERED_DIR));
    StorageInfo {
        default_save_folder: paths.default_save.to_string_lossy().into_owned(),
        effective_save_folder: paths.effective_save.to_string_lossy().into_owned(),
        using_custom_save_folder: paths.using_custom_save,
        effective_cache_folder: paths.effective_cache.to_string_lossy().into_owned(),
        cache_in_save_folder: paths.effective_cache != paths.default_save.join(INTERNAL_CACHE_SUBFOLDER),
        save_folder_exists,
        cache_folder_exists,
        cache_entry_count: complete_count + partial_count,
        complete_count,
        partial_count,
        cache_size_bytes: complete_bytes + partial_bytes + rendered_bytes,
    }
}

pub fn resolve_storage_info(
    app: &tauri::AppHandle,
    config: &AiSubtitlesConfig,
) -> Result<StorageInfo, String> {
    let paths = resolve_paths(app, config)?;
    Ok(storage_info_from_paths(&paths))
}

pub fn clear_cache_in_paths(paths: &StoragePaths) -> Result<StorageInfo, String> {
    for sub in [COMPLETE_DIR, PARTIAL_DIR, RENDERED_DIR] {
        let target = paths.effective_cache.join(sub);
        if target.exists() {
            // Never remove outside effective_cache; exported .srt/.vtt files live in effective_save.
            if target.starts_with(&paths.effective_cache) {
                std::fs::remove_dir_all(&target)
                    .map_err(|e| format!("Could not clear AI subtitle cache folder: {e}"))?;
            }
        }
    }
    Ok(storage_info_from_paths(paths))
}

pub fn clear_cache(
    app: &tauri::AppHandle,
    config: &AiSubtitlesConfig,
) -> Result<StorageInfo, String> {
    let paths = resolve_paths(app, config)?;
    clear_cache_in_paths(&paths)
}

pub fn build_cache_descriptor(
    req: &ValidatedTranscription,
    identity: &MediaIdentityInput,
) -> CacheDescriptor {
    CacheDescriptor {
        version: 1,
        episode_key: identity.episode_key.clone(),
        release_fingerprint: identity.release_fingerprint.clone(),
        audio_track_key: identity.audio_track_key.clone(),
        source_language: req
            .language
            .clone()
            .unwrap_or_else(|| "auto".to_string()),
        translate: req.translate,
        provider: req.provider,
        endpoint_mode: format!("{}|{}", req.endpoint_mode, req.endpoint_url),
        model: req.model.clone(),
        pin: req.pin.clone().unwrap_or_default(),
        strict_no_fallback: req.strict_no_fallback,
        word_timestamps: req.word_timestamps,
        response_format: req.response_format.as_str().to_string(),
        prompt: req.prompt.clone().unwrap_or_default(),
    }
}

pub fn compute_cache_key(descriptor: &CacheDescriptor) -> Result<String, String> {
    let json = serde_json::to_vec(descriptor)
        .map_err(|e| format!("Failed to serialize cache descriptor: {e}"))?;
    let mut hasher = Sha256::new();
    hasher.update(&json);
    let digest = hasher.finalize();
    Ok(digest.iter().map(|b| format!("{b:02x}")).collect())
}

pub fn is_valid_sha256_hex(key: &str) -> bool {
    key.len() == 64 && key.bytes().all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
}

pub fn temp_path_for(dest: &Path) -> Result<PathBuf, String> {
    let parent = dest
        .parent()
        .ok_or_else(|| "Target path has no parent directory.".to_string())?;
    let id = Uuid::new_v4().simple().to_string();
    Ok(parent.join(format!(".tmp.{}", &id[..12])))
}

pub fn atomic_write_bytes(dest: &Path, bytes: &[u8]) -> Result<(), String> {
    let parent = dest
        .parent()
        .ok_or_else(|| "Target path has no parent directory.".to_string())?;
    std::fs::create_dir_all(parent)
        .map_err(|e| format!("Could not create directory {}: {e}", parent.display()))?;
    let tmp_path = temp_path_for(dest)?;

    let write_res = (|| -> Result<(), String> {
        let mut file = std::fs::File::create(&tmp_path)
            .map_err(|e| format!("Could not create temporary file: {e}"))?;
        file.write_all(bytes)
            .map_err(|e| format!("Could not write file data: {e}"))?;
        file.sync_all()
            .map_err(|e| format!("Could not flush file data to disk: {e}"))?;
        Ok(())
    })();
    if let Err(err) = write_res {
        let _ = std::fs::remove_file(&tmp_path);
        return Err(err);
    }

    #[cfg(windows)]
    {
        use windows::core::HSTRING;
        use windows::Win32::Storage::FileSystem::{
            MoveFileExW, MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH,
        };
        let src_h = HSTRING::from(tmp_path.as_os_str());
        let dst_h = HSTRING::from(dest.as_os_str());
        let res = unsafe {
            MoveFileExW(
                &src_h,
                &dst_h,
                MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
            )
        };
        if let Err(err) = res {
            let _ = std::fs::remove_file(&tmp_path);
            return Err(format!("Could not finalize file {}: {err}", dest.display()));
        }
        Ok(())
    }

    #[cfg(not(windows))]
    {
        if let Err(err) = std::fs::rename(&tmp_path, dest) {
            let _ = std::fs::remove_file(&tmp_path);
            return Err(format!("Could not finalize file {}: {err}", dest.display()));
        }
        Ok(())
    }
}

fn use_compact_cache_names(cache_dir: &Path) -> bool {
    path_utf16_len(cache_dir) + FULL_CACHE_MAX_SUFFIX_LEN > SAFE_MAX_FULL_PATH_CHARS
}

fn cache_key_stem<'a>(key: &'a str, compact: bool) -> &'a str {
    if compact && key.len() > COMPACT_CACHE_KEY_LEN {
        &key[..COMPACT_CACHE_KEY_LEN]
    } else {
        key
    }
}

fn complete_path(cache_dir: &Path, key: &str) -> PathBuf {
    let stem = cache_key_stem(key, use_compact_cache_names(cache_dir));
    cache_dir.join(COMPLETE_DIR).join(format!("{stem}.json"))
}

fn complete_path_candidates(cache_dir: &Path, key: &str) -> [PathBuf; 2] {
    let full = cache_dir.join(COMPLETE_DIR).join(format!("{key}.json"));
    let compact = cache_dir
        .join(COMPLETE_DIR)
        .join(format!("{}.json", cache_key_stem(key, true)));
    if use_compact_cache_names(cache_dir) {
        [compact, full]
    } else {
        [full, compact]
    }
}

fn partial_path(cache_dir: &Path, key: &str, regen: bool) -> PathBuf {
    let suffix = if regen { ".regen.json" } else { ".json" };
    let stem = cache_key_stem(key, use_compact_cache_names(cache_dir));
    cache_dir.join(PARTIAL_DIR).join(format!("{stem}{suffix}"))
}

fn partial_path_candidates(cache_dir: &Path, key: &str, regen: bool) -> [PathBuf; 2] {
    let suffix = if regen { ".regen.json" } else { ".json" };
    let full = cache_dir.join(PARTIAL_DIR).join(format!("{key}{suffix}"));
    let compact = cache_dir
        .join(PARTIAL_DIR)
        .join(format!("{}{suffix}", cache_key_stem(key, true)));
    if use_compact_cache_names(cache_dir) {
        [compact, full]
    } else {
        [full, compact]
    }
}

pub fn read_complete_record(
    cache_dir: &Path,
    key: &str,
) -> Result<Option<CompleteCacheRecord>, String> {
    if !is_valid_sha256_hex(key) {
        return Err("Invalid cache key.".to_string());
    }
    let candidates = complete_path_candidates(cache_dir, key);
    let Some(path) = candidates.into_iter().find(|p| p.is_file()) else {
        return Ok(None);
    };
    let bytes = std::fs::read(&path)
        .map_err(|e| format!("Could not read cached subtitle: {e}"))?;
    let record: CompleteCacheRecord = serde_json::from_slice(&bytes)
        .map_err(|e| format!("Cached subtitle is corrupted: {e}"))?;
    Ok(Some(record))
}

pub fn write_complete_record(cache_dir: &Path, record: &CompleteCacheRecord) -> Result<(), String> {
    let json = serde_json::to_vec(record)
        .map_err(|e| format!("Could not serialize complete subtitle cache: {e}"))?;
    atomic_write_bytes(&complete_path(cache_dir, &record.key), &json)
}

pub fn read_partial_record(
    cache_dir: &Path,
    key: &str,
    regen: bool,
) -> Result<Option<PartialCacheRecord>, String> {
    if !is_valid_sha256_hex(key) {
        return Err("Invalid cache key.".to_string());
    }
    let candidates = partial_path_candidates(cache_dir, key, regen);
    let Some(path) = candidates.into_iter().find(|p| p.is_file()) else {
        return Ok(None);
    };
    let bytes = std::fs::read(&path)
        .map_err(|e| format!("Could not read partial subtitle cache: {e}"))?;
    let record: PartialCacheRecord = serde_json::from_slice(&bytes)
        .map_err(|e| format!("Partial subtitle cache is corrupted: {e}"))?;
    Ok(Some(record))
}

pub fn write_partial_record(
    cache_dir: &Path,
    record: &PartialCacheRecord,
    regen: bool,
) -> Result<(), String> {
    let json = serde_json::to_vec(record)
        .map_err(|e| format!("Could not serialize partial subtitle cache: {e}"))?;
    atomic_write_bytes(&partial_path(cache_dir, &record.key, regen), &json)
}

pub fn delete_partial_records(cache_dir: &Path, key: &str) {
    for path in partial_path_candidates(cache_dir, key, false) {
        let _ = std::fs::remove_file(path);
    }
    for path in partial_path_candidates(cache_dir, key, true) {
        let _ = std::fs::remove_file(path);
    }
}

pub fn delete_regen_partial(cache_dir: &Path, key: &str) {
    for path in partial_path_candidates(cache_dir, key, true) {
        let _ = std::fs::remove_file(path);
    }
}

fn partial_percent(completed: usize, total: usize) -> u8 {
    if total == 0 || completed == 0 {
        return 0;
    }
    if completed >= total {
        return 99;
    }
    let pct = ((completed as f64 / total as f64) * 100.0).floor() as u8;
    pct.clamp(1, 99)
}

fn strip_dur_suffix(value: &str) -> (&str, Option<u64>) {
    if let Some((base, dur_str)) = value.rsplit_once("|dur:") {
        if let Ok(dur) = dur_str.parse::<u64>() {
            return (base, Some(dur));
        }
    }
    (value, None)
}

pub fn release_fingerprints_match(stored: &str, current: &str) -> bool {
    if stored == current {
        return true;
    }
    let is_file_pair = stored.starts_with("file:") && current.starts_with("file:");
    let is_media_pair = stored.starts_with("media:") && current.starts_with("media:");
    if is_file_pair || is_media_pair {
        if let (Some((prefix_a, dur_a_str)), Some((prefix_b, dur_b_str))) =
            (stored.rsplit_once("|dur:"), current.rsplit_once("|dur:"))
        {
            if prefix_a == prefix_b {
                if let (Ok(d1), Ok(d2)) = (dur_a_str.parse::<u64>(), dur_b_str.parse::<u64>()) {
                    return d1 > 0 && d2 > 0 && d1.abs_diff(d2) <= 4;
                }
            }
        }
        return false;
    }

    let (base_a, dur_a) = strip_dur_suffix(stored);
    let (base_b, dur_b) = strip_dur_suffix(current);
    match (dur_a, dur_b) {
        (Some(d1), Some(d2)) => {
            if d1 == 0 || d2 == 0 || d1.abs_diff(d2) > 4 {
                return false;
            }
        }
        (None, None) => {}
        _ => return false,
    }
    if let (Some(rest_a), Some(rest_b)) = (
        base_a.strip_prefix("release:"),
        base_b.strip_prefix("release:"),
    ) {
        if let (Some((_, sig_a)), Some((_, sig_b))) =
            (rest_a.split_once('|'), rest_b.split_once('|'))
        {
            return sig_a == sig_b && sig_a.split('|').any(|part| !part.is_empty());
        }
    }
    false
}

pub fn audio_track_keys_match(stored: &str, current: &str) -> bool {
    if stored == current {
        return true;
    }
    if stored.starts_with("idx:") && current.starts_with("idx:") {
        if let (Some((head_a, codec_a)), Some((head_b, codec_b))) =
            (stored.split_once("|codec:"), current.split_once("|codec:"))
        {
            return head_a == head_b
                && (codec_a.is_empty() || codec_b.is_empty() || codec_a == codec_b);
        }
    }
    false
}

fn episode_matches(meta: &CacheEntryMeta, identity: &MediaIdentityInput) -> bool {
    let mut keys = Vec::with_capacity(2);
    if !identity.episode_key.is_empty() {
        keys.push(identity.episode_key.as_str());
    }
    if let Some(imdb) = identity.imdb_episode_key.as_deref().filter(|s| !s.is_empty()) {
        keys.push(imdb);
    }
    keys.iter().any(|k| {
        meta.episode_key == *k || meta.imdb_episode_key.as_deref() == Some(*k)
    })
}

pub fn list_cached_for_media_in_dir(
    cache_dir: &Path,
    active_cache_key: Option<&str>,
    identity: &MediaIdentityInput,
) -> MediaCacheListing {
    let mut complete_keys = HashSet::new();
    let mut tracks = Vec::new();

    if let Ok(entries) = std::fs::read_dir(cache_dir.join(COMPLETE_DIR)) {
        for entry in entries.flatten() {
            let path = entry.path();
            let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
            if !name.ends_with(".json") || name.contains(".tmp.") {
                continue;
            }
            let Ok(bytes) = std::fs::read(&path) else {
                continue;
            };
            let Ok(record) = serde_json::from_slice::<CompleteCacheRecord>(&bytes) else {
                continue;
            };
            complete_keys.insert(record.key.clone());
            if !episode_matches(&record.meta, identity) {
                continue;
            }
            let exact_release =
                release_fingerprints_match(&record.meta.release_fingerprint, &identity.release_fingerprint);
            let matches_active_audio =
                audio_track_keys_match(&record.meta.audio_track_key, &identity.audio_track_key);
            let matches_active_key = active_cache_key == Some(record.key.as_str());
            let language = record
                .transcript
                .language
                .clone()
                .or_else(|| record.meta.detected_language.clone())
                .or_else(|| {
                    let s = record.meta.source_language.as_str();
                    if s.is_empty() || s == "auto" {
                        None
                    } else {
                        Some(s.to_string())
                    }
                });
            tracks.push(CachedTrackSummary {
                key: record.key,
                is_partial: false,
                exact_release,
                matches_active_audio,
                matches_active_key,
                completed_chunks: record.total_chunks,
                total_chunks: record.total_chunks,
                percent: 100,
                language,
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
                updated_at: record.meta.updated_at,
            });
        }
    }

    if let Ok(entries) = std::fs::read_dir(cache_dir.join(PARTIAL_DIR)) {
        for entry in entries.flatten() {
            let path = entry.path();
            let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
            if !name.ends_with(".json") || name.ends_with(".regen.json") || name.contains(".tmp.") {
                continue;
            }
            let Ok(bytes) = std::fs::read(&path) else {
                continue;
            };
            let Ok(record) = serde_json::from_slice::<PartialCacheRecord>(&bytes) else {
                continue;
            };
            if complete_keys.contains(&record.key) || record.completed_parts.is_empty() {
                continue;
            }
            if !episode_matches(&record.meta, identity) {
                continue;
            }
            let exact_release =
                release_fingerprints_match(&record.meta.release_fingerprint, &identity.release_fingerprint);
            let matches_active_audio =
                audio_track_keys_match(&record.meta.audio_track_key, &identity.audio_track_key);
            let matches_active_key = active_cache_key == Some(record.key.as_str());
            let completed_chunks = record.completed_parts.len();
            let total_chunks = record.plan.len().max(completed_chunks);
            let detected = record
                .completed_parts
                .values()
                .find_map(|p| p.transcript.language.clone());
            let language = detected
                .or_else(|| record.meta.detected_language.clone())
                .or_else(|| {
                    let s = record.meta.source_language.as_str();
                    if s.is_empty() || s == "auto" {
                        None
                    } else {
                        Some(s.to_string())
                    }
                });
            tracks.push(CachedTrackSummary {
                key: record.key,
                is_partial: true,
                exact_release,
                matches_active_audio,
                matches_active_key,
                completed_chunks,
                total_chunks,
                percent: partial_percent(completed_chunks, total_chunks),
                language,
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
                updated_at: record.updated_at,
            });
        }
    }

    tracks.sort_by(|a, b| {
        b.exact_release
            .cmp(&a.exact_release)
            .then_with(|| a.is_partial.cmp(&b.is_partial))
            .then_with(|| b.matches_active_key.cmp(&a.matches_active_key))
            .then_with(|| b.matches_active_audio.cmp(&a.matches_active_audio))
            .then_with(|| b.updated_at.cmp(&a.updated_at))
    });

    MediaCacheListing {
        active_cache_key: active_cache_key.map(str::to_string),
        tracks,
    }
}

pub fn load_cached_transcript_from_dir(
    cache_dir: &Path,
    key: &str,
    is_partial: bool,
) -> Result<LoadedCachedTranscript, String> {
    if !is_valid_sha256_hex(key) {
        return Err("Invalid cache key.".to_string());
    }
    if !is_partial {
        let record = read_complete_record(cache_dir, key)?
            .ok_or_else(|| "Cached subtitle was not found.".to_string())?;
        let language = record
            .transcript
            .language
            .clone()
            .or(record.meta.detected_language.clone());
        return Ok(LoadedCachedTranscript {
            key: record.key,
            is_partial: false,
            completed_chunks: record.total_chunks,
            total_chunks: record.total_chunks,
            percent: 100,
            language,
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

    let record = read_partial_record(cache_dir, key, false)?
        .ok_or_else(|| "Resumable partial subtitle was not found.".to_string())?;
    if record.completed_parts.is_empty() {
        return Err("Resumable partial subtitle has no completed audio parts yet.".to_string());
    }
    let parts: Vec<ChunkTranscriptPart> = record
        .completed_parts
        .values()
        .map(|entry| ChunkTranscriptPart {
            offset: entry.offset,
            duration: entry.duration,
            transcript: entry.transcript.clone(),
        })
        .collect();
    let transcript = merge_chunks(&parts)?;
    let completed_chunks = record.completed_parts.len();
    let total_chunks = record.plan.len().max(completed_chunks);
    let language = transcript
        .language
        .clone()
        .or(record.meta.detected_language.clone());
    Ok(LoadedCachedTranscript {
        key: record.key,
        is_partial: true,
        completed_chunks,
        total_chunks,
        percent: partial_percent(completed_chunks, total_chunks),
        language,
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
        transcript,
    })
}

fn is_windows_reserved_stem(upper_stem: &str) -> bool {
    matches!(
        upper_stem,
        "CON"
            | "PRN"
            | "AUX"
            | "NUL"
            | "COM1"
            | "COM2"
            | "COM3"
            | "COM4"
            | "COM5"
            | "COM6"
            | "COM7"
            | "COM8"
            | "COM9"
            | "LPT1"
            | "LPT2"
            | "LPT3"
            | "LPT4"
            | "LPT5"
            | "LPT6"
            | "LPT7"
            | "LPT8"
            | "LPT9"
    )
}

fn neutralize_windows_reserved(name: String) -> String {
    let trimmed = name.trim_matches(|c: char| c == ' ' || c == '.');
    let stem = trimmed.split('.').next().unwrap_or("").trim_end_matches(' ');
    if is_windows_reserved_stem(&stem.to_ascii_uppercase()) {
        if let Some(dot_idx) = trimmed.find('.') {
            let suffix = trimmed[dot_idx..].trim_end_matches(|c: char| c == ' ' || c == '.');
            if suffix.len() > 1 {
                format!("{stem}_{suffix}")
            } else {
                format!("{stem}_")
            }
        } else {
            format!("{stem}_")
        }
    } else {
        trimmed.to_string()
    }
}

fn truncate_utf16_prefix(s: &str, max_utf16: usize) -> String {
    let mut used = 0usize;
    let mut end_byte = 0usize;
    let mut last_boundary: Option<(usize, usize)> = None;
    for (idx, ch) in s.char_indices() {
        let w = ch.len_utf16();
        if used + w > max_utf16 {
            break;
        }
        used += w;
        end_byte = idx + ch.len_utf8();
        if matches!(ch, ' ' | '-' | '_') {
            last_boundary = Some((end_byte, used));
        }
    }
    let slice = if let Some((b_idx, b_utf16)) = last_boundary {
        if b_utf16 >= max_utf16 / 2 {
            &s[..b_idx]
        } else {
            &s[..end_byte]
        }
    } else {
        &s[..end_byte]
    };
    slice
        .trim_end_matches(|c: char| c == ' ' || c == '.' || c == '-' || c == '_')
        .to_string()
}

fn truncate_with_hash(clean: &str, raw_for_hash: &str, max_utf16: usize) -> String {
    if max_utf16 == 0 {
        return String::new();
    }
    if str_utf16_len(clean) <= max_utf16 {
        return clean.to_string();
    }
    let hash = short_sha256_hex(raw_for_hash, 6);
    if max_utf16 <= 7 {
        return hash.chars().take(max_utf16).collect();
    }
    let prefix_budget = max_utf16 - 7;
    let prefix = truncate_utf16_prefix(clean, prefix_budget);
    if prefix.is_empty() {
        hash.chars().take(max_utf16).collect()
    } else {
        format!("{prefix}-{hash}")
    }
}

pub fn sanitize_filename_segment(raw: &str, fallback: &str, max_chars: usize) -> String {
    let mut cleaned = String::with_capacity(raw.len());
    for ch in raw.chars() {
        if ch.is_control() || matches!(ch, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') {
            cleaned.push(' ');
        } else {
            cleaned.push(ch);
        }
    }
    let collapsed = cleaned.split_whitespace().collect::<Vec<_>>().join(" ");
    let trimmed = collapsed
        .trim_matches(|c: char| c == ' ' || c == '.')
        .to_string();
    let base = if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed
    };
    let bounded = truncate_with_hash(&base, raw, max_chars);
    let safe = neutralize_windows_reserved(bounded);
    if safe.is_empty() {
        fallback.to_string()
    } else {
        safe
    }
}

fn sanitize_lang_tag(language: Option<&str>, max_chars: usize) -> String {
    language
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| sanitize_filename_segment(s, "auto", max_chars))
        .unwrap_or_else(|| "auto".to_string())
}

fn short_model_label(model: &str, max_chars: usize) -> String {
    let base = model.split('/').next_back().unwrap_or(model);
    let base = base.split(':').next().unwrap_or(base);
    sanitize_filename_segment(base, "ai", max_chars)
}

fn fits_safe_path_budget(candidate: &Path) -> bool {
    let Some(parent) = candidate.parent() else {
        return false;
    };
    let dest_ok = path_utf16_len(candidate) <= SAFE_MAX_FULL_PATH_CHARS;
    let tmp_ok = path_utf16_len(parent) + 1 + TEMP_FILE_NAME_LEN <= SAFE_MAX_FULL_PATH_CHARS;
    dest_ok && tmp_ok
}

fn format_subtitle_filename(
    title_seg: &str,
    season: Option<u32>,
    episode: Option<u32>,
    lang_tag: &str,
    model_tag: &str,
    audio_suffix: &str,
    ext: &str,
) -> String {
    let raw = if let (Some(s), Some(e)) = (season, episode) {
        format!("{title_seg} - S{s:02}E{e:02} [{lang_tag} - {model_tag}]{audio_suffix}.{ext}")
    } else {
        format!("{title_seg} [{lang_tag} - {model_tag}]{audio_suffix}.{ext}")
    };
    neutralize_windows_reserved(raw)
}

fn build_nested_candidate(
    save_folder: &Path,
    media_title: &str,
    season: Option<u32>,
    episode: Option<u32>,
    lang_tag: &str,
    model_tag: &str,
    audio_suffix: &str,
    ext: &str,
    dir_title_cap: usize,
    file_title_cap: usize,
) -> PathBuf {
    let dir_title = sanitize_filename_segment(media_title, "Untitled", dir_title_cap);
    let file_title = sanitize_filename_segment(media_title, "Untitled", file_title_cap);
    let file_name = format_subtitle_filename(
        &file_title,
        season,
        episode,
        lang_tag,
        model_tag,
        audio_suffix,
        ext,
    );
    if let (Some(s), Some(_)) = (season, episode) {
        save_folder
            .join(dir_title)
            .join(format!("Season {s:02}"))
            .join(file_name)
    } else {
        save_folder.join(dir_title).join(file_name)
    }
}

pub fn build_auto_save_path(
    save_folder: &Path,
    media_title: &str,
    season: Option<u32>,
    episode: Option<u32>,
    language: Option<&str>,
    model: &str,
    _audio_track_label: &str,
    audio_ordinal: u32,
    _has_multiple_audio_tracks: bool,
    format: ExportFormat,
) -> PathBuf {
    let ext = match format {
        ExportFormat::Srt => "srt",
        ExportFormat::Vtt => "vtt",
    };
    let audio_suffix = if audio_ordinal > 0 {
        format!(" - a{}", audio_ordinal + 1)
    } else {
        String::new()
    };

    // 1. Default clean layout with bounded folder/file title caps.
    let lang_default = sanitize_lang_tag(language, 16);
    let model_default = short_model_label(model, 32);
    let cand1 = build_nested_candidate(
        save_folder,
        media_title,
        season,
        episode,
        &lang_default,
        &model_default,
        &audio_suffix,
        ext,
        56,
        56,
    );
    if fits_safe_path_budget(&cand1) {
        return cand1;
    }

    // 2. Dynamically shrink folder/file title segments while preserving full readability.
    let empty_nested = build_nested_candidate(
        save_folder,
        "",
        season,
        episode,
        &lang_default,
        &model_default,
        &audio_suffix,
        ext,
        0,
        0,
    );
    let overhead1 = path_utf16_len(&empty_nested);
    let budget1 = SAFE_MAX_FULL_PATH_CHARS.saturating_sub(overhead1);
    let dir_cap1 = (budget1 * 45 / 100).clamp(0, 56);
    let file_cap1 = budget1.saturating_sub(dir_cap1).clamp(0, 56);
    if dir_cap1 >= 12 && file_cap1 >= 12 {
        let cand2 = build_nested_candidate(
            save_folder,
            media_title,
            season,
            episode,
            &lang_default,
            &model_default,
            &audio_suffix,
            ext,
            dir_cap1,
            file_cap1,
        );
        if fits_safe_path_budget(&cand2) {
            return cand2;
        }
    }

    // 3. Tighten language & model tags before sacrificing folder structure.
    let lang_short = sanitize_lang_tag(language, 8);
    let model_short = short_model_label(model, 14);
    let empty_nested_short = build_nested_candidate(
        save_folder,
        "",
        season,
        episode,
        &lang_short,
        &model_short,
        &audio_suffix,
        ext,
        0,
        0,
    );
    let overhead2 = path_utf16_len(&empty_nested_short);
    let budget2 = SAFE_MAX_FULL_PATH_CHARS.saturating_sub(overhead2);
    let dir_cap2 = (budget2 * 45 / 100).clamp(0, 48);
    let file_cap2 = budget2.saturating_sub(dir_cap2).clamp(0, 48);
    if dir_cap2 >= 8 && file_cap2 >= 10 {
        let cand3 = build_nested_candidate(
            save_folder,
            media_title,
            season,
            episode,
            &lang_short,
            &model_short,
            &audio_suffix,
            ext,
            dir_cap2,
            file_cap2,
        );
        if fits_safe_path_budget(&cand3) {
            return cand3;
        }
    }

    // 4. Deep save folder (e.g. nested Google Drive/OneDrive path): flatten into save_folder.
    let empty_flat_name = format_subtitle_filename(
        "",
        season,
        episode,
        &lang_short,
        &model_short,
        &audio_suffix,
        ext,
    );
    let base_len = path_utf16_len(save_folder);
    let flat_overhead = base_len + 1 + str_utf16_len(&empty_flat_name);
    let flat_budget = SAFE_MAX_FULL_PATH_CHARS.saturating_sub(flat_overhead).min(56);
    if flat_budget >= 10 {
        let file_title = sanitize_filename_segment(media_title, "Untitled", flat_budget);
        let cand4 = save_folder.join(format_subtitle_filename(
            &file_title,
            season,
            episode,
            &lang_short,
            &model_short,
            &audio_suffix,
            ext,
        ));
        if fits_safe_path_budget(&cand4) {
            return cand4;
        }
    }

    // 5. Ultra-deep folder fallback: compact title + deterministic metadata hash.
    let meta_hash = short_sha256_hex(
        &format!("{media_title}|{season:?}|{episode:?}|{lang_default}|{model}|{audio_ordinal}"),
        6,
    );
    let audio_compact = if audio_ordinal > 0 {
        format!(".a{}", audio_ordinal + 1)
    } else {
        String::new()
    };
    let ep_tag = match (season, episode) {
        (Some(s), Some(e)) => format!("-S{s:02}E{e:02}"),
        _ => String::new(),
    };
    let fixed_compact_len =
        base_len + 1 + str_utf16_len(&ep_tag) + 1 + 6 + str_utf16_len(&audio_compact) + 1 + ext.len();
    let compact_title_budget = SAFE_MAX_FULL_PATH_CHARS.saturating_sub(fixed_compact_len).min(40);
    if compact_title_budget >= 8 {
        let short_title = sanitize_filename_segment(media_title, "sub", compact_title_budget);
        let cand5 = save_folder.join(neutralize_windows_reserved(format!(
            "{short_title}{ep_tag}-{meta_hash}{audio_compact}.{ext}"
        )));
        if fits_safe_path_budget(&cand5) {
            return cand5;
        }
    }

    let hash_only = short_sha256_hex(
        &format!("{media_title}|{season:?}|{episode:?}|{lang_default}|{model}|{audio_ordinal}"),
        12,
    );
    let cand6 = save_folder.join(format!("{hash_only}{audio_compact}.{ext}"));
    if fits_safe_path_budget(&cand6) {
        return cand6;
    }

    let min_hash = &hash_only[..8];
    save_folder.join(format!("{min_hash}{audio_compact}.{ext}"))
}

pub fn write_formatted_subtitle_in_paths(
    paths: &StoragePaths,
    req: &WriteFormattedSubtitleRequest,
) -> Result<WriteFormattedSubtitleResult, String> {
    if !is_valid_sha256_hex(&req.cache_key) {
        return Err("Invalid cache key.".to_string());
    }
    let format = req.format.unwrap_or(req.config.export_format);
    let ext = match format {
        ExportFormat::Srt => "srt",
        ExportFormat::Vtt => "vtt",
    };
    let rendered_stem = cache_key_stem(&req.cache_key, true);
    let rendered_name = if req.is_partial {
        format!("{rendered_stem}.p.{ext}")
    } else {
        format!("{rendered_stem}.{ext}")
    };
    let rendered_path = paths.effective_cache.join(RENDERED_DIR).join(rendered_name);
    atomic_write_bytes(&rendered_path, req.content.as_bytes())?;

    let saved_path = if !req.is_partial && req.config.auto_save_file {
        let dest = build_auto_save_path(
            &paths.effective_save,
            &req.media_title,
            req.season,
            req.episode,
            req.language.as_deref(),
            &req.model,
            &req.audio_track_label,
            req.audio_ordinal,
            req.has_multiple_audio_tracks,
            format,
        );
        atomic_write_bytes(&dest, req.content.as_bytes())?;
        Some(dest.to_string_lossy().into_owned())
    } else {
        None
    };

    Ok(WriteFormattedSubtitleResult {
        rendered_path: rendered_path.to_string_lossy().into_owned(),
        saved_path,
    })
}
