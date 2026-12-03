use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::sync::OnceLock;
use url::Url;

pub const OPENROUTER_BASE_URL: &str = "https://openrouter.ai/api/v1";
pub const GROQ_BASE_URL: &str = "https://api.groq.com/openai/v1";
pub const DEEPINFRA_BASE_URL: &str = "https://api.deepinfra.com/v1/inference";

pub const SECRET_KEY_OPENROUTER: &str = "harbor.ai-subtitles.key.openrouter.v1";
pub const SECRET_KEY_GROQ: &str = "harbor.ai-subtitles.key.groq.v1";
pub const SECRET_KEY_DEEPINFRA: &str = "harbor.ai-subtitles.key.deepinfra.v1";
pub const SECRET_KEY_CUSTOM: &str = "harbor.ai-subtitles.key.custom.v1";

pub const ALL_SECRET_KEYS: [&str; 4] = [
    SECRET_KEY_OPENROUTER,
    SECRET_KEY_GROQ,
    SECRET_KEY_DEEPINFRA,
    SECRET_KEY_CUSTOM,
];

const FORBIDDEN_HEADERS: [&str; 3] = ["authorization", "host", "cookie"];
const OPENROUTER_MODEL_VARIANTS: [&str; 7] = [
    "free", "extended", "thinking", "online", "nitro", "floor", "exacto",
];
const MAX_PROMPT_CHARS: usize = 896;
const MAX_HEADER_VALUE_CHARS: usize = 1024;
const MAX_SAVE_FOLDER_CHARS: usize = 400;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ProviderKind {
    Openrouter,
    Groq,
    Deepinfra,
    Custom,
}

impl ProviderKind {
    pub fn secret_key(self) -> &'static str {
        match self {
            ProviderKind::Openrouter => SECRET_KEY_OPENROUTER,
            ProviderKind::Groq => SECRET_KEY_GROQ,
            ProviderKind::Deepinfra => SECRET_KEY_DEEPINFRA,
            ProviderKind::Custom => SECRET_KEY_CUSTOM,
        }
    }

    pub fn display_name(self) -> &'static str {
        match self {
            ProviderKind::Openrouter => "OpenRouter",
            ProviderKind::Groq => "Groq",
            ProviderKind::Deepinfra => "DeepInfra",
            ProviderKind::Custom => "Custom API",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ApiMode {
    Transcriptions,
    Chat,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ResponseFormat {
    VerboseJson,
    Json,
}

impl ResponseFormat {
    pub fn as_str(self) -> &'static str {
        match self {
            ResponseFormat::VerboseJson => "verbose_json",
            ResponseFormat::Json => "json",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AudioMode {
    Chunks,
    Whole,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum DeliveryMode {
    Progressive,
    Complete,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AudioFormat {
    Mp3,
    Flac,
}

impl AudioFormat {
    pub fn as_str(self) -> &'static str {
        match self {
            AudioFormat::Mp3 => "mp3",
            AudioFormat::Flac => "flac",
        }
    }

    pub fn mime_type(self) -> &'static str {
        match self {
            AudioFormat::Mp3 => "audio/mpeg",
            AudioFormat::Flac => "audio/flac",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ExportFormat {
    Srt,
    Vtt,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AiSubtitlesConfig {
    pub provider: ProviderKind,
    #[serde(default = "default_transcriptions_mode")]
    pub openrouter_mode: ApiMode,
    #[serde(default)]
    pub openrouter_provider: String,
    #[serde(default)]
    pub openrouter_no_fallback: bool,
    #[serde(default = "default_transcriptions_mode")]
    pub custom_mode: ApiMode,
    #[serde(default)]
    pub custom_provider: String,
    #[serde(default = "default_base_url")]
    pub base_url: String,
    #[serde(default = "default_model")]
    pub model: String,
    #[serde(default = "default_deepinfra_model")]
    pub deepinfra_model: String,
    #[serde(default = "default_groq_model")]
    pub groq_model: String,
    #[serde(default = "default_response_format")]
    pub response_format: ResponseFormat,
    #[serde(default = "default_true")]
    pub word_timestamps: bool,
    #[serde(default)]
    pub supports_translation: bool,
    #[serde(default)]
    pub translate: bool,
    #[serde(default)]
    pub language: String,
    #[serde(default)]
    pub prompt: String,
    #[serde(default)]
    pub extra_headers: BTreeMap<String, String>,
    #[serde(default = "default_timeout_seconds")]
    pub timeout_seconds: u64,
    #[serde(default = "default_true")]
    pub rate_limit_auto_retry: bool,
    #[serde(default = "default_rate_limit_retry_delay_seconds")]
    pub rate_limit_retry_delay_seconds: u64,
    #[serde(default = "default_rate_limit_max_retries")]
    pub rate_limit_max_retries: u8,
    #[serde(default)]
    pub save_folder: String,
    #[serde(default)]
    pub store_cache_in_save_folder: bool,
    #[serde(default = "default_audio_mode")]
    pub audio_mode: AudioMode,
    #[serde(default = "default_delivery_mode")]
    pub delivery_mode: DeliveryMode,
    #[serde(default = "default_true")]
    pub prioritize_current_position: bool,
    #[serde(default)]
    pub audio_format_profiles: BTreeMap<String, AudioFormat>,
    #[serde(default)]
    pub audio_format: Option<AudioFormat>,
    #[serde(default = "default_parallel_requests")]
    pub parallel_requests: u8,
    #[serde(default = "default_chunk_seconds")]
    pub chunk_seconds: u64,
    #[serde(default = "default_max_upload_mb")]
    pub max_upload_mb: u64,
    #[serde(default = "default_true")]
    pub cache_enabled: bool,
    #[serde(default = "default_export_format")]
    pub export_format: ExportFormat,
    #[serde(default = "default_true")]
    pub auto_save_file: bool,
}

fn default_transcriptions_mode() -> ApiMode {
    ApiMode::Transcriptions
}

fn default_base_url() -> String {
    OPENROUTER_BASE_URL.to_string()
}

fn default_model() -> String {
    "openai/whisper-large-v3".to_string()
}

fn default_deepinfra_model() -> String {
    "openai/whisper-large-v3-turbo".to_string()
}

fn default_groq_model() -> String {
    "whisper-large-v3-turbo".to_string()
}

fn default_response_format() -> ResponseFormat {
    ResponseFormat::VerboseJson
}

fn default_true() -> bool {
    true
}

fn default_timeout_seconds() -> u64 {
    150
}

fn default_rate_limit_retry_delay_seconds() -> u64 {
    20
}

fn default_rate_limit_max_retries() -> u8 {
    3
}

fn default_audio_mode() -> AudioMode {
    AudioMode::Chunks
}

fn default_delivery_mode() -> DeliveryMode {
    DeliveryMode::Progressive
}

fn default_parallel_requests() -> u8 {
    1
}

fn default_chunk_seconds() -> u64 {
    120
}

fn default_max_upload_mb() -> u64 {
    24
}

fn default_export_format() -> ExportFormat {
    ExportFormat::Srt
}

#[derive(Debug, Clone)]
pub struct ValidatedTranscription {
    pub provider: ProviderKind,
    pub endpoint_url: String,
    pub route_label: String,
    pub endpoint_mode: String,
    pub model: String,
    pub pin: Option<String>,
    pub strict_no_fallback: bool,
    pub is_chat: bool,
    pub is_openrouter_target: bool,
    pub response_format: ResponseFormat,
    pub word_timestamps: bool,
    pub translate: bool,
    pub language: Option<String>,
    pub prompt: Option<String>,
    pub extra_headers: BTreeMap<String, String>,
    pub timeout_seconds: u64,
    pub rate_limit_auto_retry: bool,
    pub rate_limit_retry_delay_seconds: u64,
    pub rate_limit_max_retries: u8,
    pub audio_mode: AudioMode,
    pub delivery_mode: DeliveryMode,
    pub prioritize_current_position: bool,
    pub audio_format: AudioFormat,
    pub parallel_requests: u8,
    pub chunk_seconds: u64,
    pub max_upload_mb: u64,
    pub api_key: Option<String>,
}

#[derive(Debug, Clone)]
pub struct ValidatedDiscovery {
    pub provider: ProviderKind,
    pub base_url: String,
    pub is_chat: bool,
    pub is_openrouter_target: bool,
    pub extra_headers: BTreeMap<String, String>,
    pub api_key: Option<String>,
}

struct Patterns {
    provider_slug: Regex,
    groq_model: Regex,
    deepinfra_model: Regex,
    language: Regex,
    extra_header: Regex,
    whisper_model: Regex,
    bearer_token: Regex,
    api_token: Regex,
    auth_header: Regex,
}

fn patterns() -> &'static Patterns {
    static PATTERNS: OnceLock<Patterns> = OnceLock::new();
    PATTERNS.get_or_init(|| Patterns {
        provider_slug: Regex::new(r"^[a-z0-9][a-z0-9._-]*(?:/[a-z0-9][a-z0-9._-]*)*$").unwrap(),
        groq_model: Regex::new(r"^[A-Za-z0-9_.-]+$").unwrap(),
        deepinfra_model: Regex::new(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$").unwrap(),
        language: Regex::new(r"^[a-z]{2,3}(?:-[A-Za-z0-9]+)?$").unwrap(),
        extra_header: Regex::new(r"(?i)^x-[a-z0-9-]+$").unwrap(),
        whisper_model: Regex::new(r"(?i)^openai/whisper(?:-|$)").unwrap(),
        bearer_token: Regex::new(r#"(?i)Bearer\s+[^\s"'`<>]+"#).unwrap(),
        api_token: Regex::new(r"\b(?:sk-or-v1-|sk-or-|gsk_|sk-)[A-Za-z0-9._-]{6,}").unwrap(),
        auth_header: Regex::new(r"(?im)\b(authorization|x-api-key)\s*:\s*[^\r\n]*").unwrap(),
    })
}

pub fn is_local_loopback_http(url: &Url) -> bool {
    url.scheme() == "http" && matches!(url.host_str(), Some("127.0.0.1") | Some("localhost"))
}

pub fn validate_base_url(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("API address is required.".to_string());
    }
    let parsed = Url::parse(trimmed).map_err(|_| {
        "API address is invalid. Enter a full address such as https://your-provider.example/v1."
            .to_string()
    })?;
    if !parsed.username().is_empty()
        || parsed.password().is_some()
        || parsed.query().is_some()
        || parsed.fragment().is_some()
    {
        return Err(
            "API address must not contain credentials, query parameters, or fragments.".to_string(),
        );
    }
    if parsed.scheme() != "https" && !is_local_loopback_http(&parsed) {
        return Err("Use HTTPS, or HTTP on 127.0.0.1 or localhost for a local API.".to_string());
    }
    Ok(parsed.as_str().trim_end_matches('/').to_string())
}

pub fn validate_extra_headers(
    headers: &BTreeMap<String, String>,
) -> Result<BTreeMap<String, String>, String> {
    let pat = patterns();
    let mut out = BTreeMap::new();
    for (raw_name, value) in headers {
        let name = raw_name.trim();
        let lower = name.to_ascii_lowercase();
        if FORBIDDEN_HEADERS.contains(&lower.as_str()) {
            return Err(format!(
                "Header \"{name}\" is blocked. Only custom X-* headers are allowed."
            ));
        }
        if !pat.extra_header.is_match(name) {
            return Err(format!(
                "Additional header \"{name}\" is invalid. Only X-* header names are allowed."
            ));
        }
        if value.contains('\r') || value.contains('\n') || value.chars().count() > MAX_HEADER_VALUE_CHARS
        {
            return Err(format!(
                "Additional header \"{name}\" must be single-line and at most {MAX_HEADER_VALUE_CHARS} characters."
            ));
        }
        out.insert(name.to_string(), value.clone());
    }
    Ok(out)
}

pub fn validate_save_folder(raw: &str) -> Result<Option<String>, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Ok(None);
    }
    if trimmed.chars().count() > MAX_SAVE_FOLDER_CHARS {
        return Err("Save folder path is too long.".to_string());
    }
    let path = std::path::Path::new(trimmed);
    if !path.is_absolute() {
        return Err("Save folder must be an absolute path.".to_string());
    }
    Ok(Some(trimmed.to_string()))
}

fn is_chat_mode(config: &AiSubtitlesConfig) -> bool {
    match config.provider {
        ProviderKind::Openrouter => config.openrouter_mode == ApiMode::Chat,
        ProviderKind::Custom => config.custom_mode == ApiMode::Chat,
        ProviderKind::Groq | ProviderKind::Deepinfra => false,
    }
}

fn is_openrouter_target(config: &AiSubtitlesConfig, normalized_base_url: &str) -> bool {
    match config.provider {
        ProviderKind::Openrouter => true,
        ProviderKind::Groq | ProviderKind::Deepinfra => false,
        ProviderKind::Custom => Url::parse(normalized_base_url)
            .ok()
            .and_then(|u| u.host_str().map(|h| h.eq_ignore_ascii_case("openrouter.ai")))
            .unwrap_or(false),
    }
}

fn resolve_provider_routing(
    config: &AiSubtitlesConfig,
    is_openrouter: bool,
) -> Result<(String, Option<String>, bool), String> {
    let pat = patterns();
    let strict = is_openrouter && config.openrouter_no_fallback;
    let raw_model = match config.provider {
        ProviderKind::Groq => config.groq_model.trim(),
        ProviderKind::Deepinfra => config.deepinfra_model.trim(),
        ProviderKind::Openrouter | ProviderKind::Custom => config.model.trim(),
    };
    let mut model = raw_model.to_string();

    let raw_pin = match config.provider {
        ProviderKind::Openrouter => config.openrouter_provider.trim().to_ascii_lowercase(),
        ProviderKind::Custom => config.custom_provider.trim().to_ascii_lowercase(),
        ProviderKind::Groq | ProviderKind::Deepinfra => String::new(),
    };
    if !raw_pin.is_empty() && (raw_pin.len() > 100 || !pat.provider_slug.is_match(&raw_pin)) {
        return Err("Enter a valid provider slug, such as groq or deepinfra.".to_string());
    }
    let mut pin = if raw_pin.is_empty() {
        None
    } else {
        Some(raw_pin)
    };

    if strict {
        if let Some((base, suffix)) = model.rsplit_once(':') {
            let candidate = suffix.to_ascii_lowercase();
            if !base.is_empty()
                && !OPENROUTER_MODEL_VARIANTS.contains(&candidate.as_str())
                && pat.provider_slug.is_match(&candidate)
            {
                if candidate.len() > 100 {
                    return Err("Provider slug is too long.".to_string());
                }
                if let Some(existing) = &pin {
                    if existing != &candidate {
                        return Err("The model provider suffix conflicts with Pin provider. Choose the same provider in both fields.".to_string());
                    }
                }
                model = base.to_string();
                pin = Some(candidate);
            }
        }
    }

    Ok((model, pin, strict))
}

pub fn validate_discovery_request(
    config: &AiSubtitlesConfig,
    api_key: Option<String>,
) -> Result<ValidatedDiscovery, String> {
    let base_url = match config.provider {
        ProviderKind::Openrouter => OPENROUTER_BASE_URL.to_string(),
        ProviderKind::Groq => GROQ_BASE_URL.to_string(),
        ProviderKind::Deepinfra => DEEPINFRA_BASE_URL.to_string(),
        ProviderKind::Custom => validate_base_url(&config.base_url)?,
    };
    let is_chat = is_chat_mode(config);
    let is_openrouter = is_openrouter_target(config, &base_url);
    let extra_headers = validate_extra_headers(&config.extra_headers)?;

    let cleaned_key = api_key
        .map(|k| k.trim().to_string())
        .filter(|k| !k.is_empty());

    // DeepInfra's model list is public; Groq requires its key; OpenRouter works with or without key
    // for public catalog, while Custom uses its key when configured.
    if config.provider == ProviderKind::Groq && cleaned_key.is_none() {
        return Err("Set your Groq API key first before fetching Groq models.".to_string());
    }

    Ok(ValidatedDiscovery {
        provider: config.provider,
        base_url,
        is_chat,
        is_openrouter_target: is_openrouter,
        extra_headers,
        api_key: cleaned_key,
    })
}

pub fn validate_transcription_request(
    config: &AiSubtitlesConfig,
    api_key: Option<String>,
) -> Result<ValidatedTranscription, String> {
    let pat = patterns();
    let base_url = match config.provider {
        ProviderKind::Openrouter => OPENROUTER_BASE_URL.to_string(),
        ProviderKind::Groq => GROQ_BASE_URL.to_string(),
        ProviderKind::Deepinfra => DEEPINFRA_BASE_URL.to_string(),
        ProviderKind::Custom => validate_base_url(&config.base_url)?,
    };
    let is_chat = is_chat_mode(config);
    let is_openrouter = is_openrouter_target(config, &base_url);
    let extra_headers = validate_extra_headers(&config.extra_headers)?;

    let (model, pin, strict) = resolve_provider_routing(config, is_openrouter)?;
    if model.is_empty() || model.chars().count() > 200 {
        return Err("Enter a valid model ID before running transcription.".to_string());
    }

    if is_openrouter && !is_chat && (strict || pin.is_some()) {
        return Err("Strict provider routing is unavailable on OpenRouter Audio Transcriptions. Use Chat Completions with a compatible audio model, or a direct provider API; no audio was sent.".to_string());
    }
    if strict && pin.is_none() {
        return Err("Strict no-fallback mode requires a pinned provider or a model:provider shorthand; no audio was sent.".to_string());
    }
    if is_openrouter && is_chat && pat.whisper_model.is_match(&model) {
        return Err("Whisper models cannot use OpenRouter Chat Completions. Use Audio Transcriptions or choose an audio-capable chat model; no audio was sent.".to_string());
    }

    let language = {
        let trimmed = config.language.trim();
        if trimmed.is_empty() {
            None
        } else {
            if trimmed.len() > 20 || !pat.language.is_match(trimmed) {
                return Err(
                    "Use a valid ISO language code such as en, ja, or pt (or leave empty for auto-detect)."
                        .to_string(),
                );
            }
            Some(trimmed.to_string())
        }
    };

    if config.prompt.chars().count() > MAX_PROMPT_CHARS {
        return Err(format!(
            "Vocabulary prompt must be at most {MAX_PROMPT_CHARS} characters."
        ));
    }
    let prompt = {
        let trimmed = config.prompt.trim();
        if trimmed.is_empty() {
            None
        } else {
            Some(trimmed.to_string())
        }
    };

    match config.provider {
        ProviderKind::Groq => {
            if !pat.groq_model.is_match(&model) || model.to_ascii_lowercase().starts_with("openai/")
            {
                return Err("Use a Groq model ID such as whisper-large-v3-turbo without the openai/ prefix; no audio was sent.".to_string());
            }
            if config.translate {
                return Err(
                    "Groq supports transcription only. Turn off translation to continue."
                        .to_string(),
                );
            }
            if let Some(lang) = &language {
                if lang.contains('-') {
                    return Err(
                        "For Groq, use a base language code such as pt instead of pt-BR; no audio was sent."
                            .to_string(),
                    );
                }
            }
        }
        ProviderKind::Deepinfra => {
            if !pat.deepinfra_model.is_match(&model) {
                return Err("Use a DeepInfra model ID in org/model format such as openai/whisper-large-v3-turbo; no audio was sent.".to_string());
            }
            if config.translate {
                return Err(
                    "DeepInfra supports transcription only. Turn off translation to continue."
                        .to_string(),
                );
            }
            if let Some(lang) = &language {
                if lang.contains('-') {
                    return Err(
                        "For DeepInfra, use a base language code such as pt instead of pt-BR; no audio was sent."
                            .to_string(),
                    );
                }
            }
        }
        ProviderKind::Openrouter | ProviderKind::Custom => {}
    }

    if config.translate
        && (config.provider != ProviderKind::Custom || !config.supports_translation || is_chat)
    {
        return Err(
            "Translation requires a Custom API that supports /audio/translations; no audio was sent."
                .to_string(),
        );
    }

    let cleaned_key = api_key
        .map(|k| k.trim().to_string())
        .filter(|k| !k.is_empty());
    if let Some(key) = &cleaned_key {
        if key.len() > 4096 {
            return Err("API key is too long.".to_string());
        }
    }

    let parsed_base = Url::parse(&base_url).map_err(|_| "API address is invalid.".to_string())?;
    let local_custom_no_auth =
        config.provider == ProviderKind::Custom && is_local_loopback_http(&parsed_base);
    if cleaned_key.is_none() && !local_custom_no_auth {
        return Err(format!(
            "Set your {} API key first. Keys for each provider are stored separately in Harbor's secure vault.",
            config.provider.display_name()
        ));
    }

    let (endpoint_url, route_label) = match config.provider {
        ProviderKind::Groq => (
            format!("{base_url}/audio/transcriptions"),
            "groq/audio/transcriptions".to_string(),
        ),
        ProviderKind::Deepinfra => {
            let encoded = model
                .split('/')
                .map(|seg| url::form_urlencoded::byte_serialize(seg.as_bytes()).collect::<String>())
                .collect::<Vec<_>>()
                .join("/");
            (
                format!("{base_url}/{encoded}"),
                "deepinfra/inference".to_string(),
            )
        }
        ProviderKind::Openrouter => {
            if is_chat {
                (
                    format!("{base_url}/chat/completions"),
                    "openrouter/chat/completions".to_string(),
                )
            } else {
                (
                    format!("{base_url}/audio/transcriptions"),
                    "openrouter/audio/transcriptions".to_string(),
                )
            }
        }
        ProviderKind::Custom => {
            if is_chat {
                (
                    format!("{base_url}/chat/completions"),
                    "custom/chat/completions".to_string(),
                )
            } else if config.translate {
                (
                    format!("{base_url}/audio/translations"),
                    "custom/audio/translations".to_string(),
                )
            } else {
                (
                    format!("{base_url}/audio/transcriptions"),
                    "custom/audio/transcriptions".to_string(),
                )
            }
        }
    };

    let timeout_seconds = config.timeout_seconds.clamp(10, 600);
    let rate_limit_auto_retry = config.rate_limit_auto_retry;
    let rate_limit_retry_delay_seconds = config.rate_limit_retry_delay_seconds.clamp(5, 300);
    let rate_limit_max_retries = config.rate_limit_max_retries.clamp(1, 10);
    let parallel_requests = config.parallel_requests.clamp(1, 3);
    let chunk_seconds = config.chunk_seconds.clamp(5, 1200);
    let max_upload_mb = config.max_upload_mb.clamp(1, 100);
    let endpoint_mode = if is_chat {
        "chat".to_string()
    } else {
        "transcriptions".to_string()
    };
    let audio_format = resolve_audio_format(config, &base_url, &endpoint_mode, &model, pin.as_deref());

    Ok(ValidatedTranscription {
        provider: config.provider,
        endpoint_url,
        route_label,
        endpoint_mode,
        model,
        pin,
        strict_no_fallback: strict,
        is_chat,
        is_openrouter_target: is_openrouter,
        response_format: config.response_format,
        word_timestamps: config.word_timestamps,
        translate: config.translate,
        language,
        prompt,
        extra_headers,
        timeout_seconds,
        rate_limit_auto_retry,
        rate_limit_retry_delay_seconds,
        rate_limit_max_retries,
        audio_mode: config.audio_mode,
        delivery_mode: config.delivery_mode,
        prioritize_current_position: config.prioritize_current_position,
        audio_format,
        parallel_requests,
        chunk_seconds,
        max_upload_mb,
        api_key: cleaned_key,
    })
}

pub fn resolve_audio_format(
    config: &AiSubtitlesConfig,
    base_url: &str,
    endpoint_mode: &str,
    model: &str,
    pin: Option<&str>,
) -> AudioFormat {
    if let Some(explicit) = config.audio_format {
        return explicit;
    }
    let provider_str = match config.provider {
        ProviderKind::Openrouter => "openrouter",
        ProviderKind::Groq => "groq",
        ProviderKind::Deepinfra => "deepinfra",
        ProviderKind::Custom => "custom",
    };
    if let Ok(key) = serde_json::to_string(&[
        provider_str,
        base_url,
        endpoint_mode,
        model,
        pin.unwrap_or(""),
    ]) {
        if let Some(fmt) = config.audio_format_profiles.get(&key) {
            return *fmt;
        }
    }
    AudioFormat::Mp3
}

pub fn redact(message: &str, secrets: &[String]) -> String {
    let mut text = if message.is_empty() {
        "Unknown error".to_string()
    } else {
        message.to_string()
    };

    let mut ordered: Vec<&str> = secrets
        .iter()
        .map(String::as_str)
        .filter(|s| !s.trim().is_empty())
        .collect();
    ordered.sort_by(|a, b| b.len().cmp(&a.len()));

    for secret in ordered {
        text = text.replace(secret, "[redacted]");
        let trimmed = secret.trim();
        if !trimmed.is_empty() && trimmed != secret {
            text = text.replace(trimmed, "[redacted]");
        }
    }

    let pat = patterns();
    text = pat
        .auth_header
        .replace_all(&text, "$1: [redacted]")
        .into_owned();
    text = pat
        .bearer_token
        .replace_all(&text, "Bearer [redacted]")
        .into_owned();
    text = pat.api_token.replace_all(&text, "[redacted]").into_owned();

    text.chars().take(1000).collect()
}
