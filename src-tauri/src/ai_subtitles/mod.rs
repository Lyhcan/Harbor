pub mod audio;
pub mod config;
pub mod jobs;
pub mod providers;
pub mod storage;
pub mod transcript;

use crate::mpv::MpvState;
use crate::settings_store;
use config::{redact, validate_transcription_request, AiSubtitlesConfig, ALL_SECRET_KEYS};
use jobs::{AiSubtitlesManager, GenerateJobResult, StartJobRequest};
use providers::{AudioTestResult, ModelDiscoveryResult};
use serde::Serialize;
use storage::{
    build_cache_descriptor, clear_cache, compute_cache_key, list_cached_for_media_in_dir,
    load_cached_transcript_from_dir, resolve_paths, write_formatted_subtitle_in_paths,
    LoadedCachedTranscript, MediaCacheListing, MediaIdentityInput, StorageInfo,
    WriteFormattedSubtitleRequest, WriteFormattedSubtitleResult,
};

fn collect_secrets_for_redaction(
    app: &tauri::AppHandle,
    config: &AiSubtitlesConfig,
) -> Vec<String> {
    let mut secrets = Vec::new();
    for key_name in ALL_SECRET_KEYS {
        if let Ok(Some(val)) = settings_store::secret_value(app, key_name) {
            if !val.trim().is_empty() {
                secrets.push(val);
            }
        }
    }
    for value in config.extra_headers.values() {
        if !value.trim().is_empty() {
            secrets.push(value.clone());
        }
    }
    secrets
}

#[tauri::command]
pub async fn ai_subtitles_discover_models(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
) -> Result<ModelDiscoveryResult, String> {
    let secrets = collect_secrets_for_redaction(&app, &config);
    let api_key = settings_store::secret_value(&app, config.provider.secret_key())
        .map_err(|e| redact(&e, &secrets))?;
    providers::discover_models(&config, api_key, &secrets).await
}

#[tauri::command]
pub async fn ai_subtitles_test_audio(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
    audio_path: String,
) -> Result<AudioTestResult, String> {
    let secrets = collect_secrets_for_redaction(&app, &config);
    let api_key = settings_store::secret_value(&app, config.provider.secret_key())
        .map_err(|e| redact(&e, &secrets))?;
    providers::test_audio_file(&config, api_key, &audio_path, &secrets).await
}

#[tauri::command]
pub fn ai_subtitles_storage_info(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
) -> Result<StorageInfo, String> {
    storage::resolve_storage_info(&app, &config)
}

#[tauri::command]
pub fn ai_subtitles_clear_cache(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
) -> Result<StorageInfo, String> {
    clear_cache(&app, &config)
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActiveMpvMediaInfo {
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

#[tauri::command]
pub async fn ai_subtitles_active_media_info(
    mpv: tauri::State<'_, MpvState>,
) -> Result<ActiveMpvMediaInfo, String> {
    let source = mpv.active_audio_source().await?;
    Ok(ActiveMpvMediaInfo {
        is_live: source.is_live,
        duration_sec: source.duration_sec,
        is_local_file: source.is_local_file,
        local_file_size: source.local_file_size,
        audio_track_key: source.audio_track_key,
        audio_track_label: source.audio_track_label,
        audio_track_lang: source.audio_track_lang,
        audio_ordinal: source.audio_ordinal,
        has_multiple_audio_tracks: source.has_multiple_audio_tracks,
    })
}

#[tauri::command]
pub fn ai_subtitles_list_for_media(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
    identity: MediaIdentityInput,
) -> Result<MediaCacheListing, String> {
    let paths = resolve_paths(&app, &config)?;
    let active_cache_key =
        validate_transcription_request(&config, Some("cache-lookup-placeholder".to_string()))
            .ok()
            .and_then(|req| compute_cache_key(&build_cache_descriptor(&req, &identity)).ok());
    Ok(list_cached_for_media_in_dir(
        &paths.effective_cache,
        active_cache_key.as_deref(),
        &identity,
    ))
}

#[tauri::command]
pub fn ai_subtitles_get_transcript(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
    cache_key: String,
    is_partial: bool,
) -> Result<LoadedCachedTranscript, String> {
    let paths = resolve_paths(&app, &config)?;
    load_cached_transcript_from_dir(&paths.effective_cache, &cache_key, is_partial)
}

#[tauri::command]
pub fn ai_subtitles_write_formatted_subtitle(
    app: tauri::AppHandle,
    req: WriteFormattedSubtitleRequest,
) -> Result<WriteFormattedSubtitleResult, String> {
    let paths = resolve_paths(&app, &req.config)?;
    write_formatted_subtitle_in_paths(&paths, &req)
}

#[tauri::command]
pub async fn ai_subtitles_start_job(
    app: tauri::AppHandle,
    mpv: tauri::State<'_, MpvState>,
    manager: tauri::State<'_, AiSubtitlesManager>,
    req: StartJobRequest,
) -> Result<GenerateJobResult, String> {
    let secrets = collect_secrets_for_redaction(&app, &req.config);
    let api_key = settings_store::secret_value(&app, req.config.provider.secret_key())
        .map_err(|e| redact(&e, &secrets))?;
    jobs::execute_generation_job(&app, &mpv, &manager, req, api_key, &secrets).await
}

#[tauri::command]
pub async fn ai_subtitles_cancel_job(
    manager: tauri::State<'_, AiSubtitlesManager>,
    scope_key: Option<String>,
) -> Result<(), String> {
    manager.cancel_for_scope(scope_key.as_deref()).await;
    Ok(())
}

#[tauri::command]
pub fn ai_subtitles_open_save_folder(
    app: tauri::AppHandle,
    config: AiSubtitlesConfig,
) -> Result<(), String> {
    let paths = resolve_paths(&app, &config)?;
    std::fs::create_dir_all(&paths.effective_save)
        .map_err(|e| format!("Could not prepare save folder: {e}"))?;
    tauri_plugin_opener::open_path(&paths.effective_save, None::<&str>)
        .map_err(|e| format!("Could not open save folder: {e}"))
}

#[cfg(test)]
mod tests {
    use super::audio::{self, *};
    use super::config::*;
    use super::jobs;
    use super::providers;
    use super::storage::*;
    use super::transcript::*;
    use serde_json::json;
    use std::collections::{BTreeMap, HashMap, HashSet};

    fn sample_config() -> AiSubtitlesConfig {
        AiSubtitlesConfig {
            provider: ProviderKind::Openrouter,
            openrouter_mode: ApiMode::Transcriptions,
            openrouter_provider: String::new(),
            openrouter_no_fallback: false,
            custom_mode: ApiMode::Transcriptions,
            custom_provider: String::new(),
            base_url: OPENROUTER_BASE_URL.to_string(),
            model: "openai/whisper-large-v3".to_string(),
            deepinfra_model: "openai/whisper-large-v3-turbo".to_string(),
            groq_model: "whisper-large-v3-turbo".to_string(),
            response_format: ResponseFormat::VerboseJson,
            word_timestamps: true,
            supports_translation: false,
            translate: false,
            language: String::new(),
            prompt: String::new(),
            extra_headers: BTreeMap::new(),
            timeout_seconds: 150,
            rate_limit_auto_retry: true,
            rate_limit_retry_delay_seconds: 20,
            rate_limit_max_retries: 3,
            save_folder: String::new(),
            store_cache_in_save_folder: false,
            audio_mode: AudioMode::Chunks,
            delivery_mode: DeliveryMode::Progressive,
            prioritize_current_position: true,
            audio_format_profiles: BTreeMap::new(),
            audio_format: None,
            parallel_requests: 1,
            chunk_seconds: 120,
            max_upload_mb: 24,
            cache_enabled: true,
            export_format: ExportFormat::Srt,
            auto_save_file: true,
        }
    }

    #[test]
    fn rejects_missing_api_key_before_http() {
        let cfg = sample_config();
        let err = validate_transcription_request(&cfg, None).unwrap_err();
        assert!(err.contains("OpenRouter"));
    }

    #[test]
    fn blocks_whisper_on_openrouter_chat() {
        let mut cfg = sample_config();
        cfg.openrouter_mode = ApiMode::Chat;
        cfg.model = "openai/whisper-large-v3".to_string();
        let err = validate_transcription_request(&cfg, Some("sk-or-test123456".into())).unwrap_err();
        assert!(err.contains("Whisper"));
    }

    #[test]
    fn openrouter_no_fallback_requires_chat_and_pin_and_accepts_shorthand() {
        let mut cfg = sample_config();
        cfg.openrouter_no_fallback = true;
        assert!(validate_transcription_request(&cfg, Some("sk-or-test123456".into())).is_err());

        cfg.openrouter_mode = ApiMode::Chat;
        cfg.model = "google/gemini-2.5-flash".to_string();
        assert!(validate_transcription_request(&cfg, Some("sk-or-test123456".into())).is_err());

        cfg.model = "google/gemini-2.5-flash:google-vertex".to_string();
        let ok = validate_transcription_request(&cfg, Some("sk-or-test123456".into())).unwrap();
        assert_eq!(ok.model, "google/gemini-2.5-flash");
        assert_eq!(ok.pin.as_deref(), Some("google-vertex"));

        // Preserves documented OpenRouter model variants like :free instead of treating as provider pin
        cfg.model = "google/gemini-2.5-flash:free".to_string();
        assert!(validate_transcription_request(&cfg, Some("sk-or-test123456".into())).is_err());
    }

    #[test]
    fn groq_and_deepinfra_enforce_model_and_base_language() {
        let mut groq = sample_config();
        groq.provider = ProviderKind::Groq;
        groq.groq_model = "openai/whisper-large-v3".to_string();
        assert!(validate_transcription_request(&groq, Some("gsk_12345678".into())).is_err());

        groq.groq_model = "whisper-large-v3-turbo".to_string();
        groq.language = "pt-BR".to_string();
        assert!(validate_transcription_request(&groq, Some("gsk_12345678".into())).is_err());

        groq.language = "pt".to_string();
        let ok = validate_transcription_request(&groq, Some("gsk_12345678".into())).unwrap();
        assert_eq!(ok.endpoint_url, "https://api.groq.com/openai/v1/audio/transcriptions");

        let mut di = sample_config();
        di.provider = ProviderKind::Deepinfra;
        di.deepinfra_model = "whisper-large-v3-turbo".to_string();
        assert!(validate_transcription_request(&di, Some("di_secret_123".into())).is_err());

        di.deepinfra_model = "openai/whisper-large-v3-turbo".to_string();
        di.language = "en-US".to_string();
        assert!(validate_transcription_request(&di, Some("di_secret_123".into())).is_err());

        di.language = "en".to_string();
        let ok_di = validate_transcription_request(&di, Some("di_secret_123".into())).unwrap();
        assert_eq!(
            ok_di.endpoint_url,
            "https://api.deepinfra.com/v1/inference/openai/whisper-large-v3-turbo"
        );
    }

    #[test]
    fn custom_api_validates_url_headers_and_translation() {
        let mut cfg = sample_config();
        cfg.provider = ProviderKind::Custom;
        cfg.base_url = "http://example.com/v1".to_string();
        assert!(validate_transcription_request(&cfg, Some("secret".into())).is_err());

        cfg.base_url = "http://localhost:8000/v1".to_string();
        let ok_local = validate_transcription_request(&cfg, None).unwrap();
        assert_eq!(ok_local.endpoint_url, "http://localhost:8000/v1/audio/transcriptions");

        cfg.translate = true;
        assert!(validate_transcription_request(&cfg, None).is_err());
        cfg.supports_translation = true;
        let ok_tr = validate_transcription_request(&cfg, None).unwrap();
        assert_eq!(ok_tr.endpoint_url, "http://localhost:8000/v1/audio/translations");

        cfg.extra_headers
            .insert("Authorization".to_string(), "Bearer evil".to_string());
        assert!(validate_transcription_request(&cfg, None).is_err());

        cfg.extra_headers.clear();
        cfg.extra_headers
            .insert("X-Custom-Tag".to_string(), "harbor".to_string());
        assert!(validate_transcription_request(&cfg, None).is_ok());
    }

    #[test]
    fn rejects_plain_text_without_timestamps_and_parses_valid_transcript() {
        let text_only = json!({ "text": "Hello world" });
        assert!(normalize_transcript(&text_only).is_err());

        // With 10 words and 1 trailing zero-length word (10% threshold), repair_words fixes the last word.
        let ten_words = json!({
            "text": "One two three four five six seven eight nine ten",
            "language": "en",
            "segments": [{ "start": 0.0, "end": 5.0, "text": "One two three four five six seven eight nine ten" }],
            "words": [
                { "start": 0.0, "end": 0.4, "word": "One" },
                { "start": 0.4, "end": 0.8, "word": "two" },
                { "start": 0.8, "end": 1.2, "word": "three" },
                { "start": 1.2, "end": 1.6, "word": "four" },
                { "start": 1.6, "end": 2.0, "word": "five" },
                { "start": 2.0, "end": 2.4, "word": "six" },
                { "start": 2.4, "end": 2.8, "word": "seven" },
                { "start": 2.8, "end": 3.2, "word": "eight" },
                { "start": 3.2, "end": 3.6, "word": "nine" },
                { "start": 3.6, "end": 3.6, "word": "ten" }
            ]
        });
        let norm = normalize_transcript(&ten_words).unwrap();
        assert_eq!(norm.segments.len(), 1);
        assert_eq!(norm.words.len(), 10);
        assert!(norm.words[9].end > norm.words[9].start);

        // When >10% of words lack valid end times (1 of 2 = 50%), reject words and fall back to segments.
        let broken_words = json!({
            "text": "Hello world",
            "language": "en",
            "segments": [{ "start": 0.0, "end": 1.25, "text": "Hello world" }],
            "words": [
                { "start": 0.0, "end": 0.5, "word": "Hello" },
                { "start": 0.5, "end": 0.5, "word": "world" }
            ]
        });
        let fallback = normalize_transcript(&broken_words).unwrap();
        assert_eq!(fallback.segments.len(), 1);
        assert_eq!(fallback.words.len(), 0);
        assert!(!fallback.warnings.is_empty());
    }

    #[test]
    fn redacts_keys_and_bearer_tokens_in_errors() {
        let raw = "OpenRouter HTTP 401: invalid Authorization: Bearer sk-or-v1-supersecret999 for key my-custom-secret";
        let scrubbed = redact(raw, &["my-custom-secret".to_string()]);
        assert!(!scrubbed.contains("sk-or-v1-supersecret999"));
        assert!(!scrubbed.contains("my-custom-secret"));
        assert!(scrubbed.contains("[redacted]"));
    }

    #[test]
    fn merge_chunks_handles_overlap_midpoint_dedup_and_fallbacks() {
        let part1 = ChunkTranscriptPart {
            offset: 0.0,
            duration: 10.0,
            transcript: NormalizedTranscript {
                text: "Hello world".to_string(),
                language: Some("en".to_string()),
                segments: vec![
                    TimedEntry {
                        start: 0.0,
                        end: 5.0,
                        text: "Hello".to_string(),
                    },
                    TimedEntry {
                        start: 8.8,
                        end: 9.8,
                        text: "world".to_string(),
                    },
                ],
                words: vec![
                    TimedEntry {
                        start: 0.2,
                        end: 0.8,
                        text: "Hello".to_string(),
                    },
                    TimedEntry {
                        start: 8.8,
                        end: 9.8,
                        text: "world".to_string(),
                    },
                ],
                warnings: vec![],
            },
        };
        // Next chunk starts at 8.5 (1.5s overlap). Midpoint between 10.0 and 8.5 is 9.25.
        // "world" (8.8..9.8) has midpoint 9.3 >= 9.25, so chunk 2 owns it; dedup prevents duplicate.
        let part2 = ChunkTranscriptPart {
            offset: 8.5,
            duration: 10.0,
            transcript: NormalizedTranscript {
                text: "world again".to_string(),
                language: Some("en".to_string()),
                segments: vec![
                    TimedEntry {
                        start: 0.3,
                        end: 1.3,
                        text: "World".to_string(),
                    },
                    TimedEntry {
                        start: 2.0,
                        end: 3.0,
                        text: "again".to_string(),
                    },
                ],
                words: vec![], // Simulate word-level fallback on chunk 2
                warnings: vec!["Invalid word timestamps".to_string()],
            },
        };
        let merged = merge_chunks(&[part2, part1]).unwrap();
        assert_eq!(merged.language.as_deref(), Some("en"));
        assert_eq!(merged.words.len(), 1);
        assert_eq!(merged.words[0].text, "Hello");
        assert_eq!(merged.segments.len(), 3);
        assert_eq!(merged.segments[1].text, "World");
        assert_eq!(merged.segments[2].text, "again");
        let fallbacks = merged.word_fallbacks.unwrap();
        assert_eq!(fallbacks.len(), 2);
        assert_eq!(fallbacks[0].text, "World");
        assert_eq!(merged.warnings.len(), 1);
    }

    #[test]
    fn cache_key_ignores_audio_format_and_layout_but_tracks_identity_and_route() {
        let cfg1 = sample_config();
        let req1 = validate_transcription_request(&cfg1, Some("sk-or-test123456".into())).unwrap();

        let mut cfg2 = sample_config();
        cfg2.audio_format = Some(AudioFormat::Flac);
        cfg2.chunk_seconds = 60;
        cfg2.export_format = ExportFormat::Vtt;
        cfg2.auto_save_file = false;
        let req2 = validate_transcription_request(&cfg2, Some("sk-or-test123456".into())).unwrap();

        let identity = MediaIdentityInput {
            episode_key: "tt0903747|1|1".to_string(),
            imdb_episode_key: None,
            release_fingerprint: "torrent:abcdef123456:0".to_string(),
            audio_track_key: "idx:0|lang:ja|title:|codec:aac".to_string(),
            audio_track_label: "JA · AAC".to_string(),
            audio_track_lang: Some("ja".to_string()),
            audio_ordinal: 0,
            has_multiple_audio_tracks: true,
            media_title: "Breaking Bad".to_string(),
            season: Some(1),
            episode: Some(1),
        };

        let key1 = compute_cache_key(&build_cache_descriptor(&req1, &identity)).unwrap();
        let key2 = compute_cache_key(&build_cache_descriptor(&req2, &identity)).unwrap();
        assert_eq!(key1, key2);
        assert!(is_valid_sha256_hex(&key1));

        let mut identity_diff_audio = identity.clone();
        identity_diff_audio.audio_track_key = "idx:1|lang:en|title:dub|codec:aac".to_string();
        let key_audio =
            compute_cache_key(&build_cache_descriptor(&req1, &identity_diff_audio)).unwrap();
        assert_ne!(key1, key_audio);

        let mut identity_diff_release = identity.clone();
        identity_diff_release.release_fingerprint = "torrent:999999:0".to_string();
        let key_release =
            compute_cache_key(&build_cache_descriptor(&req1, &identity_diff_release)).unwrap();
        assert_ne!(key1, key_release);
    }

    #[test]
    fn partial_cache_resumes_stitches_promotes_and_clear_preserves_exports() {
        let base = std::env::temp_dir().join(format!("harbor-ai-test-{}", uuid::Uuid::new_v4()));
        let app_data = base.join("app_data");
        let save_dir = base.join("exports");
        let mut cfg = sample_config();
        cfg.save_folder = save_dir.to_string_lossy().into_owned();
        cfg.store_cache_in_save_folder = false;

        let paths = resolve_paths_from_app_data(&app_data, &cfg).unwrap();
        let req = validate_transcription_request(&cfg, Some("sk-or-test123456".into())).unwrap();
        let identity = MediaIdentityInput {
            episode_key: "tt12345|1|2".to_string(),
            imdb_episode_key: None,
            release_fingerprint: "torrent:deadbeef:0".to_string(),
            audio_track_key: "idx:0|lang:ja|title:|codec:aac".to_string(),
            audio_track_label: "JA · AAC".to_string(),
            audio_track_lang: Some("ja".to_string()),
            audio_ordinal: 0,
            has_multiple_audio_tracks: true,
            media_title: "Demo: Show?".to_string(),
            season: Some(1),
            episode: Some(2),
        };
        let descriptor = build_cache_descriptor(&req, &identity);
        let key = compute_cache_key(&descriptor).unwrap();
        let meta = CacheEntryMeta {
            episode_key: identity.episode_key.clone(),
            imdb_episode_key: None,
            release_fingerprint: identity.release_fingerprint.clone(),
            audio_track_key: identity.audio_track_key.clone(),
            audio_track_label: identity.audio_track_label.clone(),
            audio_track_lang: identity.audio_track_lang.clone(),
            audio_ordinal: 0,
            has_multiple_audio_tracks: true,
            media_title: identity.media_title.clone(),
            season: Some(1),
            episode: Some(2),
            provider: ProviderKind::Openrouter,
            model: "openai/whisper-large-v3".to_string(),
            detected_language: Some("ja".to_string()),
            source_language: "auto".to_string(),
            translate: false,
            created_at: 1000,
            updated_at: 1000,
        };

        let mut completed_parts = BTreeMap::new();
        completed_parts.insert(
            0usize,
            PartialChunkEntry {
                index: 0,
                offset: 0.0,
                duration: 120.0,
                transcript: NormalizedTranscript {
                    text: "こんにちは".to_string(),
                    language: Some("ja".to_string()),
                    segments: vec![TimedEntry {
                        start: 1.0,
                        end: 2.5,
                        text: "こんにちは".to_string(),
                    }],
                    words: vec![],
                    warnings: vec![],
                },
            },
        );
        let partial = PartialCacheRecord {
            key: key.clone(),
            descriptor: descriptor.clone(),
            meta: meta.clone(),
            duration_sec: 240.0,
            audio_mode: AudioMode::Chunks,
            plan: vec![
                ChunkSpec {
                    index: 0,
                    offset: 0.0,
                    duration: 120.0,
                },
                ChunkSpec {
                    index: 1,
                    offset: 118.5,
                    duration: 121.5,
                },
            ],
            completed_parts,
            updated_at: 1000,
        };
        write_partial_record(&paths.effective_cache, &partial, false).unwrap();

        let listed = list_cached_for_media_in_dir(&paths.effective_cache, Some(&key), &identity);
        assert_eq!(listed.tracks.len(), 1);
        assert!(listed.tracks[0].is_partial);
        assert_eq!(listed.tracks[0].percent, 50);

        let loaded_partial =
            load_cached_transcript_from_dir(&paths.effective_cache, &key, true).unwrap();
        assert!(loaded_partial.is_partial);
        assert_eq!(loaded_partial.transcript.segments.len(), 1);

        // Export an .srt to save_dir and verify clear_cache preserves it while removing cache.
        let write_res = write_formatted_subtitle_in_paths(
            &paths,
            &WriteFormattedSubtitleRequest {
                config: cfg.clone(),
                cache_key: key.clone(),
                is_partial: false,
                format: Some(ExportFormat::Srt),
                content: "1\n00:00:01,000 --> 00:00:02,500\nこんにちは\n".to_string(),
                media_title: "Demo: Show?".to_string(),
                season: Some(1),
                episode: Some(2),
                language: Some("ja".to_string()),
                model: "openai/whisper-large-v3".to_string(),
                audio_track_label: "JA · AAC".to_string(),
                audio_ordinal: 0,
                has_multiple_audio_tracks: true,
            },
        )
        .unwrap();
        let saved_path = std::path::PathBuf::from(write_res.saved_path.unwrap());
        assert!(saved_path.is_file());
        assert!(!saved_path.to_string_lossy().contains('?'));

        let info_before = storage_info_from_paths(&paths);
        assert_eq!(info_before.partial_count, 1);
        assert_eq!(info_before.complete_count, 0);

        let info_after = clear_cache_in_paths(&paths).unwrap();
        assert_eq!(info_after.cache_entry_count, 0);
        assert!(saved_path.is_file());

        // Windows reserved filename check
        assert_eq!(sanitize_filename_segment("CON", "Untitled", 50), "CON_");

        let _ = std::fs::remove_dir_all(&base);
    }

    #[test]
    fn audio_planner_blocks_live_and_enforces_whole_and_chunk_limits() {
        assert!(validate_audio_source_duration(true, Some(120.0)).is_err());
        assert!(validate_audio_source_duration(false, None).is_err());
        assert!(validate_audio_source_duration(false, Some(0.0)).is_err());
        assert!(validate_audio_source_duration(false, Some(180_000.0)).is_err());
        assert_eq!(
            validate_audio_source_duration(false, Some(600.0)).unwrap(),
            600.0
        );

        // Whole MP3 exceeding 90% of 1 MB (900 KB / 8000 B/s = 112.5s) is rejected pre-upload
        assert!(plan_audio_chunks(300.0, AudioMode::Whole, AudioFormat::Mp3, 120, 1).is_err());

        // Chunks overlap by 1.5s
        let plan = plan_audio_chunks(240.0, AudioMode::Chunks, AudioFormat::Mp3, 120, 24).unwrap();
        assert_eq!(plan.len(), 3);
        assert!((plan[1].offset - 118.5).abs() < 1e-6);
        assert_eq!(sanitize_map_spec("0:2"), "0:2");
        assert_eq!(sanitize_map_spec("0:a:1"), "0:a:1");
        assert_eq!(sanitize_map_spec("0:v:0;evil"), "0:a:0");
    }

    #[test]
    fn bounded_workers_stop_immediately_without_retries_on_failure() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();
        rt.block_on(async {
            let (tx, rx) = tokio::sync::mpsc::channel::<usize>(8);
            for i in 0..5 {
                tx.send(i).await.unwrap();
            }
            drop(tx);

            let (cancel_tx, cancel_rx) = tokio::sync::watch::channel(false);
            let on_cancel: std::sync::Arc<dyn Fn() + Send + Sync> = std::sync::Arc::new(move || {
                let _ = cancel_tx.send(true);
            });
            let calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let calls_clone = calls.clone();
            let mut completed = Vec::new();

            let res = jobs::run_bounded_workers(
                rx,
                1,
                cancel_rx,
                on_cancel,
                move |idx, _cancel| {
                    let c = calls_clone.clone();
                    async move {
                        c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        if idx == 1 {
                            return Err("HTTP 429 rate limited".to_string());
                        }
                        Ok((
                            idx,
                            0,
                            1,
                            idx as f64 * 10.0,
                            10.0,
                            NormalizedTranscript {
                                text: format!("chunk {idx}"),
                                language: Some("en".to_string()),
                                segments: vec![TimedEntry {
                                    start: 0.0,
                                    end: 1.0,
                                    text: format!("chunk {idx}"),
                                }],
                                words: vec![],
                                warnings: vec![],
                            },
                        ))
                    }
                },
                |plan_idx, _, _, _, _, _| {
                    completed.push(plan_idx);
                    Ok(())
                },
            )
            .await;

            assert!(res.is_err());
            // Chunk 0 succeeded, chunk 1 failed, chunks 2..4 were NEVER sent (zero retries!).
            assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 2);
            assert_eq!(completed, vec![0]);
        });
    }

    #[test]
    fn flac_sub_parts_merge_without_double_offset() {
        let sub0 = ChunkTranscriptPart {
            offset: 300.0,
            duration: 10.0,
            transcript: NormalizedTranscript {
                text: "First line".to_string(),
                language: Some("en".to_string()),
                segments: vec![TimedEntry {
                    start: 1.0,
                    end: 2.0,
                    text: "First line".to_string(),
                }],
                words: vec![],
                warnings: vec![],
            },
        };
        let sub1 = ChunkTranscriptPart {
            offset: 308.5,
            duration: 10.0,
            transcript: NormalizedTranscript {
                text: "Second line".to_string(),
                language: Some("en".to_string()),
                segments: vec![TimedEntry {
                    start: 2.0,
                    end: 3.0,
                    text: "Second line".to_string(),
                }],
                words: vec![],
                warnings: vec![],
            },
        };

        let chunk_local = jobs::merge_sub_parts_relative(300.0, vec![(1, sub1), (0, sub0)]).unwrap();
        let outer = merge_chunks(&[ChunkTranscriptPart {
            offset: 300.0,
            duration: 18.5,
            transcript: chunk_local,
        }])
        .unwrap();

        assert_eq!(outer.segments.len(), 2);
        assert!((outer.segments[0].start - 301.0).abs() < 1e-6);
        assert!((outer.segments[0].end - 302.0).abs() < 1e-6);
        assert!((outer.segments[1].start - 310.5).abs() < 1e-6);
        assert!((outer.segments[1].end - 311.5).abs() < 1e-6);
    }

    #[test]
    fn job_failure_prefers_real_error_over_triggered_cancellation() {
        assert_eq!(
            jobs::select_job_failure(
                Some("HTTP 429 rate limited".to_string()),
                Some("Cancelled".to_string()),
            ),
            Some((false, "HTTP 429 rate limited".to_string()))
        );
        assert_eq!(
            jobs::select_job_failure(
                Some("Cancelled".to_string()),
                Some("ffmpeg failed".to_string()),
            ),
            Some((false, "ffmpeg failed".to_string()))
        );
        assert_eq!(
            jobs::select_job_failure(
                Some("Cancelled".to_string()),
                Some("Cancelled".to_string()),
            ),
            Some((true, "Cancelled".to_string()))
        );
        assert_eq!(jobs::select_job_failure(None, None), None);
    }

    #[test]
    fn release_fingerprints_match_handles_continue_watching_redacted_addon_and_dur_jitter() {
        // Exact match
        assert!(release_fingerprints_match(
            "torrent:abcdef:0",
            "torrent:abcdef:0"
        ));
        assert!(!release_fingerprints_match(
            "torrent:abcdef:0",
            "torrent:999999:0"
        ));

        // Continue Watching redacts addonId to playback-private:<hash> while keeping release signature identical
        assert!(release_fingerprints_match(
            "release:aiostreams|framestor|breaking bad|webdl|1080p|2400000000|dur:2840",
            "release:playback-private:deadbeef1234|framestor|breaking bad|webdl|1080p|2400000000|dur:2842",
        ));
        // Different releaseGroup or resolution must NOT match as exact release
        assert!(!release_fingerprints_match(
            "release:aiostreams|framestor|breaking bad|webdl|1080p|2400000000|dur:2840",
            "release:playback-private:deadbeef1234|flux|breaking bad|webdl|1080p|2400000000|dur:2840",
        ));
        assert!(!release_fingerprints_match(
            "release:aiostreams||||||dur:2840",
            "release:playback-private:deadbeef||||||dur:2840",
        ));

        // file: and media: tolerate small duration rounding jitter (<= 4s) but reject zero or large diffs
        assert!(release_fingerprints_match(
            "media:episode.01.mkv|dur:1440",
            "media:episode.01.mkv|dur:1444",
        ));
        assert!(!release_fingerprints_match(
            "media:episode.01.mkv|dur:0",
            "media:episode.01.mkv|dur:1440",
        ));
        assert!(!release_fingerprints_match(
            "media:episode.01.mkv|dur:1440",
            "media:episode.01.mkv|dur:1455",
        ));

        // Audio track matching tolerates missing codec while preserving distinct tracks
        assert!(audio_track_keys_match(
            "idx:0|lang:ja|title:original|codec:",
            "idx:0|lang:ja|title:original|codec:aac",
        ));
        assert!(!audio_track_keys_match(
            "idx:0|lang:ja|title:original|codec:aac",
            "idx:1|lang:en|title:dub|codec:aac",
        ));
    }

    fn sample_transcript(text: &str) -> NormalizedTranscript {
        NormalizedTranscript {
            text: text.to_string(),
            language: Some("en".to_string()),
            segments: vec![TimedEntry {
                start: 0.0,
                end: 1.5,
                text: text.to_string(),
            }],
            words: vec![],
            warnings: vec![],
        }
    }

    #[test]
    fn parse_rate_limit_wait_parses_retry_after_and_groq_messages() {
        assert_eq!(providers::parse_rate_limit_wait_secs(Some("17"), ""), Some(17));
        assert_eq!(providers::parse_rate_limit_wait_secs(Some("4.2"), ""), Some(5));

        let future_http_date =
            httpdate::fmt_http_date(std::time::SystemTime::now() + std::time::Duration::from_secs(22));
        let parsed_date = providers::parse_rate_limit_wait_secs(Some(&future_http_date), "").unwrap();
        assert!((18..=25).contains(&parsed_date));

        assert_eq!(
            providers::parse_rate_limit_wait_secs(
                None,
                "Rate limit reached on audio seconds per minute (ASPM). Please try again in 42.5s."
            ),
            Some(43)
        );
        assert_eq!(
            providers::parse_rate_limit_wait_secs(None, "Please try again in 1m15.2s."),
            Some(76)
        );
        assert_eq!(
            providers::parse_rate_limit_wait_secs(None, "Please try again in 1h5m10s."),
            Some(3910)
        );
        assert_eq!(
            providers::parse_rate_limit_wait_secs(None, "Please try again in 500ms."),
            Some(1)
        );
        assert_eq!(
            providers::parse_rate_limit_wait_secs(None, "Retry after 25 seconds."),
            Some(25)
        );
        assert_eq!(
            providers::parse_rate_limit_wait_secs(None, "Too many requests"),
            None
        );
    }

    #[test]
    fn rate_limit_retry_succeeds_on_429_respects_retry_after_and_configured_fallback() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();
        rt.block_on(async {
            let gate = jobs::RateLimitGate::new();
            let (_cancel_tx, cancel_rx) = tokio::sync::watch::channel(false);
            let calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let mut waits = Vec::new();
            let mut resumes = Vec::new();

            let calls_clone = calls.clone();
            let res = jobs::execute_with_rate_limit_retry(
                &gate,
                true,
                20,
                3,
                std::time::Duration::from_millis(5),
                cancel_rx.clone(),
                move |_| {
                    let c = calls_clone.clone();
                    async move {
                        let n = c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        if n < 2 {
                            return Err(providers::TranscribeError::RateLimited {
                                retry_after_secs: Some(3),
                                message: "Groq HTTP 429: Please try again in 3s".to_string(),
                            });
                        }
                        Ok(sample_transcript("retried ok"))
                    }
                },
                |remaining, _attempt| waits.push(remaining),
                |attempt| resumes.push(attempt),
            )
            .await
            .unwrap();

            assert_eq!(res.text, "retried ok");
            assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 3);
            assert_eq!(waits, vec![3, 2, 1, 3, 2, 1]);
            assert_eq!(resumes, vec![1, 2]);

            // When server does not supply Retry-After, fall back to configured retry delay.
            let calls2 = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let mut waits2 = Vec::new();
            let gate2 = jobs::RateLimitGate::new();
            let calls2_clone = calls2.clone();
            let res2 = jobs::execute_with_rate_limit_retry(
                &gate2,
                true,
                2,
                3,
                std::time::Duration::from_millis(5),
                cancel_rx,
                move |_| {
                    let c = calls2_clone.clone();
                    async move {
                        let n = c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        if n == 0 {
                            return Err(providers::TranscribeError::RateLimited {
                                retry_after_secs: None,
                                message: "Groq HTTP 429: Too many requests".to_string(),
                            });
                        }
                        Ok(sample_transcript("fallback delay ok"))
                    }
                },
                |remaining, _| waits2.push(remaining),
                |_| {},
            )
            .await
            .unwrap();

            assert_eq!(res2.text, "fallback delay ok");
            assert_eq!(calls2.load(std::sync::atomic::Ordering::SeqCst), 2);
            assert_eq!(waits2, vec![2, 1]);
        });
    }

    #[test]
    fn rate_limit_stops_immediately_on_long_wait_daily_quota_and_never_retries_fatal_errors() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();
        rt.block_on(async {
            let gate = jobs::RateLimitGate::new();
            let (_cancel_tx, cancel_rx) = tokio::sync::watch::channel(false);

            // Long wait (> 300s daily/hourly limit): stop immediately without retrying.
            let long_calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let long_calls_c = long_calls.clone();
            let long_err = jobs::execute_with_rate_limit_retry(
                &gate,
                true,
                20,
                3,
                std::time::Duration::from_millis(5),
                cancel_rx.clone(),
                move |_| {
                    let c = long_calls_c.clone();
                    async move {
                        c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        Err(providers::TranscribeError::RateLimited {
                            retry_after_secs: Some(3600),
                            message: "Groq HTTP 429: Daily limit reached, try again in 1h".to_string(),
                        })
                    }
                },
                |_, _| panic!("must not sleep on wait > 5 min"),
                |_| {},
            )
            .await
            .unwrap_err();
            assert_eq!(long_calls.load(std::sync::atomic::Ordering::SeqCst), 1);
            assert!(long_err.contains("resumable cache"));

            // Fatal errors (401 auth, 500 server, timeout): strictly ZERO automatic retries.
            for msg in [
                "OpenRouter HTTP 401: Unauthorized",
                "Groq HTTP 500: Internal Server Error",
                "Transcription request failed: request timed out",
            ] {
                let fatal_calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
                let fatal_calls_c = fatal_calls.clone();
                let owned = msg.to_string();
                let err = jobs::execute_with_rate_limit_retry(
                    &gate,
                    true,
                    20,
                    3,
                    std::time::Duration::from_millis(5),
                    cancel_rx.clone(),
                    move |_| {
                        let c = fatal_calls_c.clone();
                        let err_msg = owned.clone();
                        async move {
                            c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                            Err(providers::TranscribeError::Fatal(err_msg))
                        }
                    },
                    |_, _| panic!("must never retry fatal errors"),
                    |_| {},
                )
                .await
                .unwrap_err();
                assert_eq!(fatal_calls.load(std::sync::atomic::Ordering::SeqCst), 1);
                assert_eq!(err, msg);
            }

            // Auto-retry disabled: HTTP 429 stops immediately without sleeping.
            let disabled_calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let disabled_calls_c = disabled_calls.clone();
            let err_off = jobs::execute_with_rate_limit_retry(
                &gate,
                false,
                20,
                3,
                std::time::Duration::from_millis(5),
                cancel_rx.clone(),
                move |_| {
                    let c = disabled_calls_c.clone();
                    async move {
                        c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        Err(providers::TranscribeError::RateLimited {
                            retry_after_secs: Some(5),
                            message: "Groq HTTP 429: rate limit".to_string(),
                        })
                    }
                },
                |_, _| panic!("must not wait when auto_retry is false"),
                |_| {},
            )
            .await
            .unwrap_err();
            assert_eq!(disabled_calls.load(std::sync::atomic::Ordering::SeqCst), 1);
            assert!(err_off.contains("429"));

            // Max retries exhausted (initial + 2 retries = 3 attempts).
            let max_calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let max_calls_c = max_calls.clone();
            let err_max = jobs::execute_with_rate_limit_retry(
                &gate,
                true,
                1,
                2,
                std::time::Duration::from_millis(5),
                cancel_rx,
                move |_| {
                    let c = max_calls_c.clone();
                    async move {
                        c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        Err(providers::TranscribeError::RateLimited {
                            retry_after_secs: Some(1),
                            message: "Groq HTTP 429".to_string(),
                        })
                    }
                },
                |_, _| {},
                |_| {},
            )
            .await
            .unwrap_err();
            assert_eq!(max_calls.load(std::sync::atomic::Ordering::SeqCst), 3);
            assert!(err_max.contains("resumable cache"));
        });
    }

    #[test]
    fn rate_limit_countdown_cancels_immediately_and_pauses_parallel_workers() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();
        rt.block_on(async {
            let gate = jobs::RateLimitGate::new();
            let (cancel_tx, cancel_rx) = tokio::sync::watch::channel(false);
            let calls = std::sync::Arc::new(std::sync::atomic::AtomicUsize::new(0));
            let calls_c = calls.clone();
            let started = std::time::Instant::now();

            let res = jobs::execute_with_rate_limit_retry(
                &gate,
                true,
                60,
                3,
                std::time::Duration::from_secs(1),
                cancel_rx,
                move |_| {
                    let c = calls_c.clone();
                    async move {
                        c.fetch_add(1, std::sync::atomic::Ordering::SeqCst);
                        Err(providers::TranscribeError::RateLimited {
                            retry_after_secs: Some(60),
                            message: "Groq HTTP 429: please try again in 60s".to_string(),
                        })
                    }
                },
                |remaining, _| {
                    assert_eq!(remaining, 60);
                    let _ = cancel_tx.send(true);
                },
                |_| panic!("cancelled job must not resume retry"),
            )
            .await
            .unwrap_err();

            assert_eq!(res, "Cancelled");
            assert_eq!(calls.load(std::sync::atomic::Ordering::SeqCst), 1);
            assert!(started.elapsed() < std::time::Duration::from_millis(400));

            // Shared RateLimitGate pauses sibling parallel workers until deadline clears.
            let parallel_gate = std::sync::Arc::new(jobs::RateLimitGate::new());
            parallel_gate.extend_pause(std::time::Duration::from_millis(90));
            let (_tx2, mut rx2) = tokio::sync::watch::channel(false);
            let wait_start = std::time::Instant::now();
            parallel_gate
                .wait_until_clear_cancellable(&mut rx2)
                .await
                .unwrap();
            assert!(wait_start.elapsed() >= std::time::Duration::from_millis(70));
        });
    }

    #[test]
    fn export_path_long_isekai_title_drops_codec_keeps_audio_distinct_and_avoids_collisions() {
        let save_dir = std::path::Path::new(r"C:\Users\thiag\AppData\Roaming\app.harbor\ai-subtitles");
        let title = "The Laid-Off Cheat-Granting Mage Enjoys a Second Lease on Life";
        let path0 = build_auto_save_path(
            save_dir,
            title,
            Some(1),
            Some(1),
            Some("English"),
            "whisper-large-v3-turbo",
            "English · ATSC A/52B (AC-3, E-AC-3)",
            0,
            true,
            ExportFormat::Srt,
        );
        let s0 = path0.to_string_lossy();
        let tmp0 = temp_path_for(&path0).unwrap();
        assert!(
            path_utf16_len(&path0) <= SAFE_MAX_FULL_PATH_CHARS,
            "path0 len {} exceeded {}: {s0}",
            path_utf16_len(&path0),
            SAFE_MAX_FULL_PATH_CHARS
        );
        assert!(path_utf16_len(&tmp0) <= SAFE_MAX_FULL_PATH_CHARS);
        let file0 = path0.file_name().unwrap().to_string_lossy();
        assert!(!file0.contains("ATSC") && !file0.contains("AC-3") && !file0.contains("E-AC"));
        assert_eq!(file0.matches("English").count(), 1);
        assert!(file0.contains("S01E01 [English - whisper-large-v3-turbo].srt"));

        let path1 = build_auto_save_path(
            save_dir,
            title,
            Some(1),
            Some(1),
            Some("English"),
            "whisper-large-v3-turbo",
            "Japanese · AAC",
            1,
            true,
            ExportFormat::Srt,
        );
        let file1 = path1.file_name().unwrap().to_string_lossy();
        assert!(path_utf16_len(&path1) <= SAFE_MAX_FULL_PATH_CHARS);
        assert!(file1.contains(" - a2.srt"));
        assert_ne!(path0, path1);

        // Two ultra-long titles sharing an identical 70-character prefix never collide.
        let prefix = "Reincarnated Into Another World With My Endless Light Novel Subtitle Prefix";
        let path_a = build_auto_save_path(
            save_dir,
            &format!("{prefix} Part Alpha"),
            Some(1),
            Some(1),
            Some("en"),
            "whisper-large-v3-turbo",
            "Default",
            0,
            false,
            ExportFormat::Srt,
        );
        let path_b = build_auto_save_path(
            save_dir,
            &format!("{prefix} Part Beta"),
            Some(1),
            Some(1),
            Some("en"),
            "whisper-large-v3-turbo",
            "Default",
            0,
            false,
            ExportFormat::Srt,
        );
        assert_ne!(path_a, path_b);
        assert_ne!(
            path_a.parent().unwrap().parent().unwrap(),
            path_b.parent().unwrap().parent().unwrap()
        );
        assert!(path_utf16_len(&path_a) <= SAFE_MAX_FULL_PATH_CHARS);
        assert!(path_utf16_len(&path_b) <= SAFE_MAX_FULL_PATH_CHARS);
    }

    #[test]
    fn export_path_deep_google_drive_folders_stays_under_budget_and_writes_cleanly() {
        let drive_125 = std::path::Path::new(
            r"C:\Users\thiag\Google Drive\Shared Drives\Anime Archive\Completed Series\Subtitles\Harbor Backups\2026 Collection",
        );
        let drive_185 = std::path::Path::new(
            r"C:\Users\thiag\Google Drive\My Drive\Media Library\Anime and Movies\High Bitrate Encodes\Seasonal Releases\Winter 2026\Subtitles\Harbor Auto Exported Subtitles Archive",
        );
        let title = "The Laid-Off Cheat-Granting Mage Enjoys a Second Lease on Life";

        for folder in [drive_125, drive_185] {
            let dest = build_auto_save_path(
                folder,
                title,
                Some(12),
                Some(24),
                Some("English"),
                "openai/whisper-large-v3-turbo",
                "English · ATSC A/52B",
                1,
                true,
                ExportFormat::Srt,
            );
            let tmp = temp_path_for(&dest).unwrap();
            assert!(
                path_utf16_len(&dest) <= SAFE_MAX_FULL_PATH_CHARS,
                "dest len {} exceeded {}: {}",
                path_utf16_len(&dest),
                SAFE_MAX_FULL_PATH_CHARS,
                dest.display()
            );
            assert!(
                path_utf16_len(&tmp) <= SAFE_MAX_FULL_PATH_CHARS,
                "tmp len {} exceeded {}: {}",
                path_utf16_len(&tmp),
                SAFE_MAX_FULL_PATH_CHARS,
                tmp.display()
            );
        }

        // Real filesystem write inside a deep folder under temp_dir().
        let base = std::env::temp_dir().join(format!("harbor-deep-{}", uuid::Uuid::new_v4()));
        let deep_save = base
            .join("GoogleDriveSyncFolderWithLongSegmentName")
            .join("SubtitlesArchiveCollection2026");
        std::fs::create_dir_all(&deep_save).unwrap();

        let mut cfg = sample_config();
        cfg.save_folder = deep_save.to_string_lossy().into_owned();
        cfg.store_cache_in_save_folder = false;
        let paths = resolve_paths_from_app_data(&base.join("app_data"), &cfg).unwrap();
        let key = "a".repeat(64);
        let res = write_formatted_subtitle_in_paths(
            &paths,
            &WriteFormattedSubtitleRequest {
                config: cfg,
                cache_key: key,
                is_partial: false,
                format: Some(ExportFormat::Srt),
                content: "1\n00:00:01,000 --> 00:00:02,000\nHello world\n".to_string(),
                media_title: title.to_string(),
                season: Some(1),
                episode: Some(1),
                language: Some("English".to_string()),
                model: "whisper-large-v3-turbo".to_string(),
                audio_track_label: "English · ATSC A/52B (AC-3, E-AC-3)".to_string(),
                audio_ordinal: 0,
                has_multiple_audio_tracks: true,
            },
        )
        .unwrap();

        let saved = std::path::PathBuf::from(res.saved_path.unwrap());
        assert!(saved.is_file());
        assert!(path_utf16_len(&saved) <= SAFE_MAX_FULL_PATH_CHARS);
        let _ = std::fs::remove_dir_all(&base);
    }

    #[test]
    fn filename_sanitization_strips_trailing_dots_spaces_and_reserved_windows_names() {
        assert_eq!(sanitize_filename_segment("Re:Zero...", "Untitled", 50), "Re Zero");
        assert_eq!(sanitize_filename_segment("Title   ...  ", "Untitled", 50), "Title");
        assert_eq!(sanitize_filename_segment("...", "Untitled", 50), "Untitled");
        assert_eq!(sanitize_filename_segment("CON", "Untitled", 50), "CON_");
        assert_eq!(sanitize_filename_segment("nul", "Untitled", 50), "nul_");
        assert_eq!(sanitize_filename_segment("AUX.srt", "Untitled", 50), "AUX_.srt");
        assert_eq!(sanitize_filename_segment("COM1", "Untitled", 50), "COM1_");
        assert_eq!(sanitize_filename_segment("LPT9.txt", "Untitled", 50), "LPT9_.txt");

        let save_dir = std::path::Path::new(r"C:\Subs");
        let dest = build_auto_save_path(
            save_dir,
            "CON...",
            Some(1),
            Some(2),
            Some("en"),
            "whisper-large-v3",
            "Default",
            0,
            false,
            ExportFormat::Vtt,
        );
        for comp in dest.components() {
            let s = comp.as_os_str().to_string_lossy();
            assert!(!s.ends_with('.') && !s.ends_with(' '), "bad component: {s}");
        }
        let dir_name = dest
            .parent()
            .unwrap()
            .parent()
            .unwrap()
            .file_name()
            .unwrap()
            .to_string_lossy();
        assert_eq!(dir_name, "CON_");
    }

    #[test]
    fn cache_paths_use_compact_keys_in_deep_folders_and_fall_back_if_too_deep() {
        let base = std::env::temp_dir().join(format!("harbor-cache-deep-{}", uuid::Uuid::new_v4()));
        // Pad a save folder so <save>/harbor-ai-subtitles-cache sits around ~165 chars
        // (too deep for 64-char cache filenames, safe for compact 24-char cache filenames).
        let base_len = path_utf16_len(&base);
        let pad_len = 138usize.saturating_sub(base_len).max(12);
        let pad: String = std::iter::repeat_n('x', pad_len).collect();
        let deep_save = base.join(pad);
        std::fs::create_dir_all(&deep_save).unwrap();

        let app_data = base.join("app_data");
        let mut cfg = sample_config();
        cfg.save_folder = deep_save.to_string_lossy().into_owned();
        cfg.store_cache_in_save_folder = true;

        let paths = resolve_paths_from_app_data(&app_data, &cfg).unwrap();
        assert!(paths.effective_cache.starts_with(&deep_save));

        let req = validate_transcription_request(&cfg, Some("sk-or-test123456".into())).unwrap();
        let identity = MediaIdentityInput {
            episode_key: "tt99999|1|1".to_string(),
            imdb_episode_key: None,
            release_fingerprint: "torrent:11223344:0".to_string(),
            audio_track_key: "idx:0|lang:ja|title:|codec:aac".to_string(),
            audio_track_label: "Japanese".to_string(),
            audio_track_lang: Some("ja".to_string()),
            audio_ordinal: 0,
            has_multiple_audio_tracks: false,
            media_title: "Compact Cache Show".to_string(),
            season: Some(1),
            episode: Some(1),
        };
        let key = compute_cache_key(&build_cache_descriptor(&req, &identity)).unwrap();
        let mut completed_parts = BTreeMap::new();
        completed_parts.insert(
            0usize,
            PartialChunkEntry {
                index: 0,
                offset: 0.0,
                duration: 60.0,
                transcript: sample_transcript("Hello"),
            },
        );
        let partial = PartialCacheRecord {
            key: key.clone(),
            descriptor: build_cache_descriptor(&req, &identity),
            meta: CacheEntryMeta {
                episode_key: identity.episode_key.clone(),
                imdb_episode_key: None,
                release_fingerprint: identity.release_fingerprint.clone(),
                audio_track_key: identity.audio_track_key.clone(),
                audio_track_label: identity.audio_track_label.clone(),
                audio_track_lang: identity.audio_track_lang.clone(),
                audio_ordinal: 0,
                has_multiple_audio_tracks: false,
                media_title: identity.media_title.clone(),
                season: Some(1),
                episode: Some(1),
                provider: ProviderKind::Openrouter,
                model: req.model.clone(),
                detected_language: Some("ja".to_string()),
                source_language: "auto".to_string(),
                translate: false,
                created_at: 1000,
                updated_at: 1000,
            },
            duration_sec: 120.0,
            audio_mode: AudioMode::Chunks,
            plan: vec![
                ChunkSpec {
                    index: 0,
                    offset: 0.0,
                    duration: 60.0,
                },
                ChunkSpec {
                    index: 1,
                    offset: 58.5,
                    duration: 61.5,
                },
            ],
            completed_parts,
            updated_at: 1000,
        };
        write_partial_record(&paths.effective_cache, &partial, true).unwrap();
        let compact_regen = paths
            .effective_cache
            .join("partial")
            .join(format!("{}.regen.json", &key[..24]));
        assert!(compact_regen.is_file());
        assert!(path_utf16_len(&compact_regen) <= SAFE_MAX_FULL_PATH_CHARS);
        assert!(path_utf16_len(&temp_path_for(&compact_regen).unwrap()) <= SAFE_MAX_FULL_PATH_CHARS);
        assert!(read_partial_record(&paths.effective_cache, &key, true)
            .unwrap()
            .is_some());
        delete_partial_records(&paths.effective_cache, &key);
        assert!(read_partial_record(&paths.effective_cache, &key, true)
            .unwrap()
            .is_none());

        let rendered_res = write_formatted_subtitle_in_paths(
            &paths,
            &WriteFormattedSubtitleRequest {
                config: cfg.clone(),
                cache_key: key.clone(),
                is_partial: false,
                format: Some(ExportFormat::Srt),
                content: "1\n00:00:01,000 --> 00:00:02,000\nHi\n".to_string(),
                media_title: "Compact Cache Show".to_string(),
                season: Some(1),
                episode: Some(1),
                language: Some("ja".to_string()),
                model: req.model.clone(),
                audio_track_label: "Japanese".to_string(),
                audio_ordinal: 0,
                has_multiple_audio_tracks: false,
            },
        )
        .unwrap();
        assert!(
            path_utf16_len(std::path::Path::new(&rendered_res.rendered_path))
                <= SAFE_MAX_FULL_PATH_CHARS
        );

        // Ultra-deep save_folder (>175 chars) automatically falls back cache to internal default_save/cache.
        let mut ultra_cfg = cfg;
        let ultra_save = deep_save.join("NestedFolderBeyondPortableCacheBudget12345");
        ultra_cfg.save_folder = ultra_save.to_string_lossy().into_owned();
        let ultra_paths = resolve_paths_from_app_data(&app_data, &ultra_cfg).unwrap();
        assert_eq!(ultra_paths.effective_cache, ultra_paths.default_save.join("cache"));

        let _ = std::fs::remove_dir_all(&base);
    }

    #[test]
    fn progressive_prefix_waits_for_gaps_and_merges_contiguous_chunks() {
        let make_entry = |index: usize, offset: f64, text: &str| PartialChunkEntry {
            index,
            offset,
            duration: 10.0,
            transcript: NormalizedTranscript {
                text: text.to_string(),
                language: Some("en".to_string()),
                segments: vec![TimedEntry {
                    start: 1.0,
                    end: 2.5,
                    text: text.to_string(),
                }],
                words: vec![],
                warnings: vec![],
            },
        };

        let mut parts = BTreeMap::new();
        // Chunk 1 and 2 arrive before chunk 0 (parallel_requests > 1) -> contiguous prefix is 0.
        parts.insert(1, make_entry(1, 8.5, "Second"));
        parts.insert(2, make_entry(2, 17.0, "Third"));
        assert_eq!(jobs::contiguous_prefix_len(&parts, 4), 0);
        assert!(jobs::merge_contiguous_prefix(&parts, 0).unwrap().is_none());

        // Chunk 0 arrives -> contiguous prefix immediately jumps to 3 (0..3)!
        parts.insert(0, make_entry(0, 0.0, "First"));
        assert_eq!(jobs::contiguous_prefix_len(&parts, 4), 3);
        let merged = jobs::merge_contiguous_prefix(&parts, 3).unwrap().unwrap();
        assert_eq!(merged.segments.len(), 3);
        assert_eq!(merged.segments[0].text, "First");
        assert_eq!(merged.segments[1].text, "Second");
        assert_eq!(merged.segments[2].text, "Third");
        assert!((merged.segments[1].start - 9.5).abs() < 1e-6);
        assert!((merged.segments[2].start - 18.0).abs() < 1e-6);
    }

    #[test]
    fn priority_seek_planning_and_zero_waste_mixed_resume() {
        let plan: Vec<ChunkSpec> = (0..8)
            .map(|i| ChunkSpec {
                index: i,
                offset: i as f64 * 100.0,
                duration: 101.5,
            })
            .collect();

        // When disabled, start from 0. When < 30s, start from 0. Otherwise jump to chunk covering pos.
        assert_eq!(audio::select_start_chunk_index(&plan, Some(520.0), false), 0);
        assert_eq!(audio::select_start_chunk_index(&plan, Some(25.0), true), 0);
        assert_eq!(audio::select_start_chunk_index(&plan, Some(520.0), true), 5);

        // Mixed partial cache: 0..=2 and 6 already done, resuming at pos=520s (chunk 5):
        // Phase 1 runs [5, 7], Phase 2 backfills strictly [3, 4] — zero duplicate chunks!
        let mut completed = HashSet::new();
        completed.insert(0);
        completed.insert(1);
        completed.insert(2);
        completed.insert(6);
        let start = audio::select_start_chunk_index(&plan, Some(520.0), true);
        let (phase1, phase2) = audio::partition_missing_passes(&plan, &completed, start);
        assert_eq!(
            phase1.iter().map(|c| c.index).collect::<Vec<_>>(),
            vec![5, 7]
        );
        assert_eq!(
            phase2.iter().map(|c| c.index).collect::<Vec<_>>(),
            vec![3, 4]
        );

        // Two-stage seek pre-rolls 15s and fine-trims remaining delta.
        let (pre, fine) = audio::compute_two_stage_seek(500.0);
        assert!((pre - 485.0).abs() < 1e-6);
        assert!((fine - 15.0).abs() < 1e-6);
    }

    #[test]
    fn progressive_multi_run_merges_chronologically_without_dropping_phase1() {
        let make_entry = |index: usize, offset: f64, text: &str| PartialChunkEntry {
            index,
            offset,
            duration: 100.0,
            transcript: NormalizedTranscript {
                text: text.to_string(),
                language: Some("en".to_string()),
                segments: vec![TimedEntry {
                    start: 5.0,
                    end: 8.0,
                    text: text.to_string(),
                }],
                words: vec![],
                warnings: vec![],
            },
        };

        let mut parts = BTreeMap::new();
        // Phase 1 completes chunks 5 and 6 first while playing mid-video.
        parts.insert(5, make_entry(5, 500.0, "Mid-5"));
        parts.insert(6, make_entry(6, 598.5, "Mid-6"));
        let idx1 = jobs::collect_progressive_indices(&parts, 8, 5);
        assert_eq!(idx1, vec![5, 6]);
        let ranges1 = jobs::merge_covered_ranges(&parts, &idx1);
        assert_eq!(ranges1.len(), 1);
        assert!((ranges1[0].0 - 500.0).abs() < 1e-6);
        assert!((ranges1[0].1 - 698.5).abs() < 1e-6);
        let merged1 = jobs::merge_chunk_indices(&parts, &idx1).unwrap().unwrap();
        assert_eq!(
            merged1.segments.iter().map(|s| s.text.as_str()).collect::<Vec<_>>(),
            vec!["Mid-5", "Mid-6"]
        );

        // Phase 2 begins backfilling from chunk 0 -> both [0] AND [5, 6] are preserved chronologically!
        parts.insert(0, make_entry(0, 0.0, "Intro-0"));
        let idx2 = jobs::collect_progressive_indices(&parts, 8, 5);
        assert_eq!(idx2, vec![0, 5, 6]);
        let ranges2 = jobs::merge_covered_ranges(&parts, &idx2);
        assert_eq!(ranges2.len(), 2);
        assert!((ranges2[0].0 - 0.0).abs() < 1e-6);
        assert!((ranges2[0].1 - 100.0).abs() < 1e-6);
        assert!((ranges2[1].0 - 500.0).abs() < 1e-6);
        assert!((ranges2[1].1 - 698.5).abs() < 1e-6);
        let merged2 = jobs::merge_chunk_indices(&parts, &idx2).unwrap().unwrap();
        assert_eq!(
            merged2.segments.iter().map(|s| s.text.as_str()).collect::<Vec<_>>(),
            vec!["Intro-0", "Mid-5", "Mid-6"]
        );
        assert!((merged2.segments[0].start - 5.0).abs() < 1e-6);
        assert!((merged2.segments[1].start - 505.0).abs() < 1e-6);
        assert!((merged2.segments[2].start - 603.5).abs() < 1e-6);
    }

    #[test]
    fn ffmpeg_midstream_two_stage_seek_preserves_exact_timestamps_and_backfill_early_stop() {
        let ffmpeg = crate::transcode::locate_ffmpeg()
            .expect("ffmpeg must be available in environment to run seek precision lab test");
        let temp_root = std::env::temp_dir().join(format!("harbor-ai-seek-lab-{}", uuid::Uuid::new_v4()));
        std::fs::create_dir_all(&temp_root).unwrap();
        let mkv_path = temp_root.join("tone_lab_50s.mkv");

        // Synthesize a 50s AAC MKV with silence everywhere except an exact 1000 Hz burst at 40.0s..41.0s.
        let gen_status = std::process::Command::new(&ffmpeg)
            .args([
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-f",
                "lavfi",
                "-i",
                "aevalsrc=if(between(t\\,40\\,41)\\,0.8*sin(2*PI*1000*t)\\,0):s=48000:d=50",
                "-c:a",
                "aac",
                "-b:a",
                "128k",
            ])
            .arg(&mkv_path)
            .status()
            .unwrap();
        assert!(gen_status.success(), "ffmpeg failed generating synthetic MKV");

        let source = audio::ActiveMpvAudioSource {
            ffmpeg_input: mkv_path.to_string_lossy().into_owned(),
            ffmpeg_is_local: true,
            ffmpeg_map_spec: "0:a:0".to_string(),
            headers: HashMap::new(),
            is_live: false,
            duration_sec: Some(50.0),
            is_local_file: true,
            local_file_size: None,
            audio_track_key: "default".to_string(),
            audio_track_label: "Default".to_string(),
            audio_track_lang: None,
            audio_ordinal: 0,
            has_multiple_audio_tracks: false,
        };

        let rt = tokio::runtime::Builder::new_current_thread()
            .enable_all()
            .build()
            .unwrap();

        rt.block_on(async {
            // 1. Direct two-stage mid-stream seek to 35.0s for a 12.0s FLAC chunk (35.0s..47.0s).
            // The 40.0s..41.0s tone MUST land at exact chunk-relative 5.0s +/- 0.06s!
            let (_cancel_tx, mut cancel_rx) = tokio::sync::watch::channel(false);
            let (tx, mut rx) = tokio::sync::mpsc::channel(8);
            let spec = ChunkSpec {
                index: 2,
                offset: 35.0,
                duration: 12.0,
            };
            audio::run_single_pcm_pass(
                &source,
                &temp_root,
                &[spec],
                AudioFormat::Flac,
                24_000_000,
                Some(35.0),
                true,
                tx,
                &mut cancel_rx,
            )
            .await
            .expect("two-stage mid-stream seek should succeed");

            let upload = rx.recv().await.expect("expected 1 encoded chunk");
            let flac_path = temp_root.join("probe_seek.flac");
            std::fs::write(&flac_path, &upload.bytes).unwrap();

            let pcm_out = std::process::Command::new(&ffmpeg)
                .args([
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-i",
                ])
                .arg(&flac_path)
                .args(["-ac", "1", "-ar", "16000", "-f", "s16le", "-acodec", "pcm_s16le", "pipe:1"])
                .output()
                .unwrap();
            assert!(pcm_out.status.success());

            let samples: Vec<i16> = pcm_out
                .stdout
                .chunks_exact(2)
                .map(|b| i16::from_le_bytes([b[0], b[1]]))
                .collect();
            let window = 320usize; // 20 ms at 16 kHz
            let mut onset_sec: Option<f64> = None;
            for win_idx in 0..(samples.len() / window) {
                let slice = &samples[win_idx * window..(win_idx + 1) * window];
                let mean_abs = slice.iter().map(|&s| (s as f64).abs()).sum::<f64>() / window as f64;
                if mean_abs > 3000.0 {
                    onset_sec = Some((win_idx * window) as f64 / 16_000.0);
                    break;
                }
            }
            let onset = onset_sec.expect("expected 1000 Hz tone onset inside seeked chunk");
            assert!(
                (onset - 5.0).abs() <= 0.06,
                "expected tone onset at 5.00s +/- 0.06s after seek to 35.0s, measured {onset:.4}s"
            );

            // 2. Mixed resume + priority Phase 1 + Phase 2 early-stop backfill:
            // Chunks: 0 (0..15), 1 (13.5..28.5), 2 (27..42), 3 (40.5..50).
            // Suppose chunk 0 is already cached, playback is at 35.0s (chunk 2).
            // Emitted order MUST be [2, 3, 1] — skips chunk 0 and stops Phase 2 right after chunk 1!
            let plan = vec![
                ChunkSpec { index: 0, offset: 0.0, duration: 15.0 },
                ChunkSpec { index: 1, offset: 13.5, duration: 15.0 },
                ChunkSpec { index: 2, offset: 27.0, duration: 15.0 },
                ChunkSpec { index: 3, offset: 40.5, duration: 9.5 },
            ];
            let mut completed = HashSet::new();
            completed.insert(0);
            let (tx2, mut rx2) = tokio::sync::mpsc::channel(8);
            let mut cancel_rx2 = cancel_rx.clone();
            audio::stream_missing_chunks_sequentially(
                &source,
                &temp_root,
                &plan,
                &completed,
                Some(35.0),
                true,
                AudioFormat::Flac,
                24_000_000,
                tx2,
                &mut cancel_rx2,
            )
            .await
            .expect("priority Phase 1 + early-stop Phase 2 should succeed");

            let mut order = Vec::new();
            while let Some(item) = rx2.recv().await {
                order.push(item.plan_index);
            }
            assert_eq!(order, vec![2, 3, 1]);
        });

        let _ = std::fs::remove_dir_all(&temp_root);
    }
}
