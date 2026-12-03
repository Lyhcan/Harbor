pub mod config;
pub mod providers;
pub mod storage;
pub mod transcript;

use crate::settings_store;
use config::{redact, AiSubtitlesConfig, ALL_SECRET_KEYS};
use providers::{AudioTestResult, ModelDiscoveryResult};
use storage::StorageInfo;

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

#[cfg(test)]
mod tests {
    use super::config::*;
    use super::transcript::*;
    use serde_json::json;
    use std::collections::BTreeMap;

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
            save_folder: String::new(),
            store_cache_in_save_folder: false,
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
}
