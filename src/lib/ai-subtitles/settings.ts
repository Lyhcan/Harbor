export type AiSubtitlesProvider = "openrouter" | "groq" | "deepinfra" | "custom";
export type AiSubtitlesAutoMode = "off" | "missing" | "always";
export type AiSubtitlesSeriesMode = "inherit" | "always" | "missing" | "never";
export type AiSubtitlesApiMode = "transcriptions" | "chat";
export type AiSubtitlesResponseFormat = "verbose_json" | "json";
export type AiSubtitlesCueBreaks = "provider" | "speech" | "words";
export type AiSubtitlesDeliveryMode = "progressive" | "complete";
export type AiSubtitlesAudioFormat = "mp3" | "flac";
export type AiSubtitlesAudioMode = "chunks" | "whole";
export type AiSubtitlesExportFormat = "srt" | "vtt";
export type AiSubtitlesProgressStyle = "pill" | "minimal";
export type AiSubtitlesProgressVisibility = "always" | "controls" | "hidden";

export type AiSubtitlesSeriesPreference = {
  mode: AiSubtitlesSeriesMode;
  title?: string;
};

export type AiSubtitlesSettings = {
  // General & automation
  enabled: boolean;
  showPlayerButton: boolean;
  autoActivateTrack: boolean;
  preferCachedOnLoad: boolean;
  autoMode: AiSubtitlesAutoMode;
  autoDelaySeconds: number;
  autoMaxDurationMinutes: number;
  seriesPreferences: Record<string, AiSubtitlesSeriesPreference>;

  // Provider & model (API keys live exclusively in Harbor's native secrets.json vault)
  provider: AiSubtitlesProvider;
  openrouterMode: AiSubtitlesApiMode;
  openrouterProvider: string;
  openrouterNoFallback: boolean;
  customMode: AiSubtitlesApiMode;
  customProvider: string;
  baseUrl: string;
  model: string;
  deepinfraModel: string;
  groqModel: string;
  responseFormat: AiSubtitlesResponseFormat;
  wordTimestamps: boolean;
  supportsTranslation: boolean;
  translate: boolean;
  language: string;
  prompt: string;
  extraHeaders: Record<string, string>;

  // Subtitle layout
  cueBreaks: AiSubtitlesCueBreaks;
  wordsPerLine: number;
  maxLineLength: number;

  // Audio & delivery (advanced)
  deliveryMode: AiSubtitlesDeliveryMode;
  prioritizeCurrentPosition: boolean;
  progressIndicatorStyle: AiSubtitlesProgressStyle;
  progressIndicatorVisibility: AiSubtitlesProgressVisibility;
  progressIndicatorOpacity: number;
  audioFormatProfiles: Record<string, AiSubtitlesAudioFormat>;
  audioMode: AiSubtitlesAudioMode;
  parallelRequests: number;
  chunkSeconds: number;
  maxUploadMb: number;
  timeoutSeconds: number;
  rateLimitAutoRetry: boolean;
  rateLimitRetryDelaySeconds: number;
  rateLimitMaxRetries: number;

  // Save folder & cache
  cacheEnabled: boolean;
  saveFolder: string;
  storeCacheInSaveFolder: boolean;
  exportFormat: AiSubtitlesExportFormat;
  autoSaveFile: boolean;
};

export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const DEEPINFRA_BASE_URL = "https://api.deepinfra.com/v1/inference";

export const DEFAULT_AI_SUBTITLES_MODEL = "openai/whisper-large-v3";
export const DEFAULT_DEEPINFRA_MODEL = "openai/whisper-large-v3-turbo";
export const DEFAULT_GROQ_MODEL = "whisper-large-v3-turbo";

export const MAX_AUDIO_FORMAT_PROFILES = 128;
const MAX_AUDIO_FORMAT_PROFILES_BYTES = 32768;
const MAX_SERIES_PREFERENCES = 500;
const MAX_PROMPT_CHARS = 896;
const MAX_HEADER_VALUE_CHARS = 1024;
const MAX_SAVE_FOLDER_CHARS = 400;

const PROVIDER_SLUG_RE = /^[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/;
const GROQ_MODEL_RE = /^[A-Za-z0-9_.-]+$/;
const DEEPINFRA_MODEL_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const LANGUAGE_RE = /^[a-z]{2,3}(?:-[A-Za-z0-9]+)?$/;
const EXTRA_HEADER_NAME_RE = /^x-[a-z0-9-]+$/i;
const ABSOLUTE_PATH_RE = /^(?:[A-Za-z]:[\\/]|\\\\|\/)/;
const OPENROUTER_WHISPER_RE = /^openai\/whisper(?:-|$)/i;
const FORBIDDEN_HEADER_NAMES = new Set(["authorization", "host", "cookie"]);
const OPENROUTER_MODEL_VARIANTS = new Set([
  "free",
  "extended",
  "thinking",
  "online",
  "nitro",
  "floor",
  "exacto",
]);

export const DEFAULT_AI_SUBTITLES_SETTINGS: AiSubtitlesSettings = {
  enabled: true,
  showPlayerButton: true,
  autoActivateTrack: true,
  preferCachedOnLoad: true,
  autoMode: "off",
  autoDelaySeconds: 10,
  autoMaxDurationMinutes: 90,
  seriesPreferences: {},

  provider: "openrouter",
  openrouterMode: "transcriptions",
  openrouterProvider: "",
  openrouterNoFallback: false,
  customMode: "transcriptions",
  customProvider: "",
  baseUrl: OPENROUTER_BASE_URL,
  model: DEFAULT_AI_SUBTITLES_MODEL,
  deepinfraModel: DEFAULT_DEEPINFRA_MODEL,
  groqModel: DEFAULT_GROQ_MODEL,
  responseFormat: "verbose_json",
  wordTimestamps: true,
  supportsTranslation: false,
  translate: false,
  language: "",
  prompt: "",
  extraHeaders: {},

  cueBreaks: "speech",
  wordsPerLine: 12,
  maxLineLength: 8,

  deliveryMode: "progressive",
  prioritizeCurrentPosition: true,
  progressIndicatorStyle: "pill",
  progressIndicatorVisibility: "always",
  progressIndicatorOpacity: 100,
  audioFormatProfiles: {},
  audioMode: "chunks",
  parallelRequests: 1,
  chunkSeconds: 120,
  maxUploadMb: 24,
  timeoutSeconds: 150,
  rateLimitAutoRetry: true,
  rateLimitRetryDelaySeconds: 20,
  rateLimitMaxRetries: 3,

  cacheEnabled: true,
  saveFolder: "",
  storeCacheInSaveFolder: false,
  exportFormat: "srt",
  autoSaveFile: true,
};

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function sanitizeBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function sanitizeEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function sanitizeProviderSlug(value: unknown): string {
  if (typeof value !== "string") return "";
  const slug = value.trim().toLowerCase();
  if (!slug || slug.length > 100 || !PROVIDER_SLUG_RE.test(slug)) return "";
  return slug;
}

export function isLocalLoopbackHttpUrl(url: URL): boolean {
  return (
    url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "localhost")
  );
}

export function validateAiSubtitlesBaseUrl(
  value: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = value.trim();
  if (!trimmed) {
    return { ok: false, error: "API address is required." };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "API address is invalid. Enter a full address such as https://your-provider.example/v1.",
    };
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) {
    return {
      ok: false,
      error: "API address must not contain credentials, query parameters, or fragments.",
    };
  }
  if (parsed.protocol !== "https:" && !isLocalLoopbackHttpUrl(parsed)) {
    return {
      ok: false,
      error: "Use HTTPS, or HTTP on 127.0.0.1 or localhost for a local API.",
    };
  }
  return { ok: true, url: parsed.href.replace(/\/+$/, "") };
}

export function sanitizeAiSubtitlesBaseUrl(
  value: unknown,
  fallback: string = OPENROUTER_BASE_URL,
): string {
  if (typeof value !== "string") return fallback;
  const checked = validateAiSubtitlesBaseUrl(value);
  return checked.ok ? checked.url : fallback;
}

export function sanitizeLanguageCode(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 20 || !LANGUAGE_RE.test(trimmed)) return "";
  return trimmed;
}

export function sanitizeSaveFolder(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_SAVE_FOLDER_CHARS || !ABSOLUTE_PATH_RE.test(trimmed)) {
    return "";
  }
  return trimmed;
}

export function sanitizeExtraHeaders(value: unknown): Record<string, string> {
  if (!isPlainRecord(value)) return {};
  const out: Record<string, string> = {};
  for (const [rawName, rawVal] of Object.entries(value)) {
    const name = rawName.trim();
    if (!name) continue;
    if (FORBIDDEN_HEADER_NAMES.has(name.toLowerCase())) continue;
    if (!EXTRA_HEADER_NAME_RE.test(name)) continue;
    if (typeof rawVal !== "string") continue;
    if (/[\r\n]/.test(rawVal) || rawVal.length > MAX_HEADER_VALUE_CHARS) continue;
    out[name] = rawVal;
  }
  return out;
}

export function parseExtraHeadersJson(
  raw: string,
): { ok: true; headers: Record<string, string> } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, headers: {} };
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: "Extra headers must be a valid JSON object." };
  }
  if (!isPlainRecord(parsed)) {
    return { ok: false, error: "Extra headers must be a JSON object." };
  }
  const out: Record<string, string> = {};
  for (const [rawName, rawVal] of Object.entries(parsed)) {
    const name = rawName.trim();
    if (FORBIDDEN_HEADER_NAMES.has(name.toLowerCase())) {
      return {
        ok: false,
        error: `Header "${name}" is blocked. Only custom X-* headers are allowed.`,
      };
    }
    if (!EXTRA_HEADER_NAME_RE.test(name)) {
      return {
        ok: false,
        error: `Header "${name}" is invalid. Only X-* header names are allowed.`,
      };
    }
    if (typeof rawVal !== "string") {
      return {
        ok: false,
        error: `Header "${name}" must have a string value.`,
      };
    }
    if (/[\r\n]/.test(rawVal) || rawVal.length > MAX_HEADER_VALUE_CHARS) {
      return {
        ok: false,
        error: `Header "${name}" must be single-line and at most ${MAX_HEADER_VALUE_CHARS} characters.`,
      };
    }
    out[name] = rawVal;
  }
  return { ok: true, headers: out };
}

export function sanitizeSeriesPreferences(
  value: unknown,
): Record<string, AiSubtitlesSeriesPreference> {
  if (!isPlainRecord(value)) return {};
  const out: Record<string, AiSubtitlesSeriesPreference> = {};
  let count = 0;
  for (const [rawKey, entry] of Object.entries(value)) {
    if (count >= MAX_SERIES_PREFERENCES) break;
    const key = rawKey.trim();
    if (!key || key.length > 200 || !isPlainRecord(entry)) continue;
    const mode = sanitizeEnum<AiSubtitlesSeriesMode>(
      entry.mode,
      ["inherit", "always", "missing", "never"],
      "inherit",
    );
    const title =
      typeof entry.title === "string" && entry.title.trim()
        ? entry.title.trim().slice(0, 200)
        : undefined;
    out[key] = title ? { mode, title } : { mode };
    count += 1;
  }
  return out;
}

export function sanitizeAudioFormatProfiles(
  value: unknown,
): Record<string, AiSubtitlesAudioFormat> {
  if (!isPlainRecord(value)) return {};
  const out: Record<string, AiSubtitlesAudioFormat> = {};
  let count = 0;
  let totalBytes = 2; // {}
  for (const [key, format] of Object.entries(value)) {
    if (count >= MAX_AUDIO_FORMAT_PROFILES) break;
    if (format !== "mp3" && format !== "flac") continue;
    let route: unknown;
    try {
      route = JSON.parse(key);
    } catch {
      continue;
    }
    if (!Array.isArray(route) || route.length !== 5 || route.some((v) => typeof v !== "string")) {
      continue;
    }
    const [provider, endpoint, mode, model, pin] = route as [
      string,
      string,
      string,
      string,
      string,
    ];
    if (!["openrouter", "groq", "deepinfra", "custom"].includes(provider)) continue;
    const checkedUrl = validateAiSubtitlesBaseUrl(endpoint);
    if (!checkedUrl.ok || checkedUrl.url !== endpoint) continue;
    if (mode !== "chat" && mode !== "transcriptions") continue;
    if (!model.trim() || model !== model.trim() || model.length > 200) continue;
    if (pin.length > 100 || (pin && !PROVIDER_SLUG_RE.test(pin))) continue;
    if (JSON.stringify(route) !== key) continue;
    const entrySize = key.length + format.length + 6;
    if (totalBytes + entrySize > MAX_AUDIO_FORMAT_PROFILES_BYTES) break;
    out[key] = format;
    totalBytes += entrySize;
    count += 1;
  }
  return out;
}

export function sanitizeAiSubtitlesSettings(raw: unknown): AiSubtitlesSettings {
  const input = isPlainRecord(raw) ? raw : {};
  const provider = sanitizeEnum<AiSubtitlesProvider>(
    input.provider,
    ["openrouter", "groq", "deepinfra", "custom"],
    DEFAULT_AI_SUBTITLES_SETTINGS.provider,
  );
  const openrouterMode = sanitizeEnum<AiSubtitlesApiMode>(
    input.openrouterMode,
    ["transcriptions", "chat"],
    DEFAULT_AI_SUBTITLES_SETTINGS.openrouterMode,
  );
  const customMode = sanitizeEnum<AiSubtitlesApiMode>(
    input.customMode,
    ["transcriptions", "chat"],
    DEFAULT_AI_SUBTITLES_SETTINGS.customMode,
  );

  const rawModel = typeof input.model === "string" ? input.model.trim() : "";
  const model =
    rawModel && rawModel.length <= 200 ? rawModel : DEFAULT_AI_SUBTITLES_SETTINGS.model;

  const rawDeepinfraModel =
    typeof input.deepinfraModel === "string" ? input.deepinfraModel.trim() : "";
  const deepinfraModel =
    rawDeepinfraModel &&
    rawDeepinfraModel.length <= 200 &&
    DEEPINFRA_MODEL_RE.test(rawDeepinfraModel)
      ? rawDeepinfraModel
      : DEFAULT_AI_SUBTITLES_SETTINGS.deepinfraModel;

  const rawGroqModel = typeof input.groqModel === "string" ? input.groqModel.trim() : "";
  const groqModel =
    rawGroqModel &&
    rawGroqModel.length <= 200 &&
    !rawGroqModel.toLowerCase().startsWith("openai/") &&
    GROQ_MODEL_RE.test(rawGroqModel)
      ? rawGroqModel
      : DEFAULT_AI_SUBTITLES_SETTINGS.groqModel;

  const supportsTranslation = sanitizeBool(
    input.supportsTranslation,
    DEFAULT_AI_SUBTITLES_SETTINGS.supportsTranslation,
  );
  const rawTranslate = sanitizeBool(input.translate, DEFAULT_AI_SUBTITLES_SETTINGS.translate);
  const translate =
    provider === "custom" && supportsTranslation && customMode !== "chat" ? rawTranslate : false;

  const rawPrompt = typeof input.prompt === "string" ? input.prompt : "";
  const prompt = rawPrompt.slice(0, MAX_PROMPT_CHARS);

  return {
    enabled: sanitizeBool(input.enabled, DEFAULT_AI_SUBTITLES_SETTINGS.enabled),
    showPlayerButton: sanitizeBool(
      input.showPlayerButton,
      DEFAULT_AI_SUBTITLES_SETTINGS.showPlayerButton,
    ),
    autoActivateTrack: sanitizeBool(
      input.autoActivateTrack,
      DEFAULT_AI_SUBTITLES_SETTINGS.autoActivateTrack,
    ),
    preferCachedOnLoad: sanitizeBool(
      input.preferCachedOnLoad,
      DEFAULT_AI_SUBTITLES_SETTINGS.preferCachedOnLoad,
    ),
    autoMode: sanitizeEnum<AiSubtitlesAutoMode>(
      input.autoMode,
      ["off", "missing", "always"],
      DEFAULT_AI_SUBTITLES_SETTINGS.autoMode,
    ),
    autoDelaySeconds: clampInt(
      input.autoDelaySeconds,
      0,
      60,
      DEFAULT_AI_SUBTITLES_SETTINGS.autoDelaySeconds,
    ),
    autoMaxDurationMinutes: clampInt(
      input.autoMaxDurationMinutes,
      0,
      600,
      DEFAULT_AI_SUBTITLES_SETTINGS.autoMaxDurationMinutes,
    ),
    seriesPreferences: sanitizeSeriesPreferences(input.seriesPreferences),

    provider,
    openrouterMode,
    openrouterProvider: sanitizeProviderSlug(input.openrouterProvider),
    openrouterNoFallback: sanitizeBool(
      input.openrouterNoFallback,
      DEFAULT_AI_SUBTITLES_SETTINGS.openrouterNoFallback,
    ),
    customMode,
    customProvider: sanitizeProviderSlug(input.customProvider),
    baseUrl: sanitizeAiSubtitlesBaseUrl(input.baseUrl, DEFAULT_AI_SUBTITLES_SETTINGS.baseUrl),
    model,
    deepinfraModel,
    groqModel,
    responseFormat: sanitizeEnum<AiSubtitlesResponseFormat>(
      input.responseFormat,
      ["verbose_json", "json"],
      DEFAULT_AI_SUBTITLES_SETTINGS.responseFormat,
    ),
    wordTimestamps: sanitizeBool(
      input.wordTimestamps,
      DEFAULT_AI_SUBTITLES_SETTINGS.wordTimestamps,
    ),
    supportsTranslation,
    translate,
    language: sanitizeLanguageCode(input.language),
    prompt,
    extraHeaders: sanitizeExtraHeaders(input.extraHeaders),

    cueBreaks: sanitizeEnum<AiSubtitlesCueBreaks>(
      input.cueBreaks,
      ["provider", "speech", "words"],
      DEFAULT_AI_SUBTITLES_SETTINGS.cueBreaks,
    ),
    wordsPerLine: clampInt(
      input.wordsPerLine,
      1,
      40,
      DEFAULT_AI_SUBTITLES_SETTINGS.wordsPerLine,
    ),
    maxLineLength: clampInt(
      input.maxLineLength,
      0,
      40,
      DEFAULT_AI_SUBTITLES_SETTINGS.maxLineLength,
    ),

    deliveryMode: sanitizeEnum<AiSubtitlesDeliveryMode>(
      input.deliveryMode,
      ["progressive", "complete"],
      DEFAULT_AI_SUBTITLES_SETTINGS.deliveryMode,
    ),
    prioritizeCurrentPosition: sanitizeBool(
      input.prioritizeCurrentPosition,
      DEFAULT_AI_SUBTITLES_SETTINGS.prioritizeCurrentPosition,
    ),
    progressIndicatorStyle: sanitizeEnum<AiSubtitlesProgressStyle>(
      input.progressIndicatorStyle,
      ["pill", "minimal"],
      DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorStyle,
    ),
    progressIndicatorVisibility: sanitizeEnum<AiSubtitlesProgressVisibility>(
      input.progressIndicatorVisibility,
      ["always", "controls", "hidden"],
      DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorVisibility,
    ),
    progressIndicatorOpacity: clampInt(
      input.progressIndicatorOpacity,
      25,
      100,
      DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorOpacity,
    ),
    audioFormatProfiles: sanitizeAudioFormatProfiles(input.audioFormatProfiles),
    audioMode: sanitizeEnum<AiSubtitlesAudioMode>(
      input.audioMode,
      ["chunks", "whole"],
      DEFAULT_AI_SUBTITLES_SETTINGS.audioMode,
    ),
    parallelRequests: clampInt(
      input.parallelRequests,
      1,
      3,
      DEFAULT_AI_SUBTITLES_SETTINGS.parallelRequests,
    ),
    chunkSeconds: clampInt(
      input.chunkSeconds,
      5,
      1200,
      DEFAULT_AI_SUBTITLES_SETTINGS.chunkSeconds,
    ),
    maxUploadMb: clampInt(
      input.maxUploadMb,
      1,
      100,
      DEFAULT_AI_SUBTITLES_SETTINGS.maxUploadMb,
    ),
    timeoutSeconds: clampInt(
      input.timeoutSeconds,
      10,
      600,
      DEFAULT_AI_SUBTITLES_SETTINGS.timeoutSeconds,
    ),
    rateLimitAutoRetry: sanitizeBool(
      input.rateLimitAutoRetry,
      DEFAULT_AI_SUBTITLES_SETTINGS.rateLimitAutoRetry,
    ),
    rateLimitRetryDelaySeconds: clampInt(
      input.rateLimitRetryDelaySeconds,
      5,
      300,
      DEFAULT_AI_SUBTITLES_SETTINGS.rateLimitRetryDelaySeconds,
    ),
    rateLimitMaxRetries: clampInt(
      input.rateLimitMaxRetries,
      1,
      10,
      DEFAULT_AI_SUBTITLES_SETTINGS.rateLimitMaxRetries,
    ),

    cacheEnabled: sanitizeBool(input.cacheEnabled, DEFAULT_AI_SUBTITLES_SETTINGS.cacheEnabled),
    saveFolder: sanitizeSaveFolder(input.saveFolder),
    storeCacheInSaveFolder: sanitizeBool(
      input.storeCacheInSaveFolder,
      DEFAULT_AI_SUBTITLES_SETTINGS.storeCacheInSaveFolder,
    ),
    exportFormat: sanitizeEnum<AiSubtitlesExportFormat>(
      input.exportFormat,
      ["srt", "vtt"],
      DEFAULT_AI_SUBTITLES_SETTINGS.exportFormat,
    ),
    autoSaveFile: sanitizeBool(input.autoSaveFile, DEFAULT_AI_SUBTITLES_SETTINGS.autoSaveFile),
  };
}

export function isChatMode(settings: AiSubtitlesSettings): boolean {
  if (settings.provider === "groq" || settings.provider === "deepinfra") return false;
  return (
    (settings.provider === "openrouter" ? settings.openrouterMode : settings.customMode) === "chat"
  );
}

export function isOpenRouterTarget(settings: AiSubtitlesSettings): boolean {
  if (settings.provider === "groq" || settings.provider === "deepinfra") return false;
  if (settings.provider === "openrouter") return true;
  try {
    return new URL(settings.baseUrl).hostname === "openrouter.ai";
  } catch {
    return false;
  }
}

export function activeProviderModel(settings: AiSubtitlesSettings): string {
  if (settings.provider === "groq") return settings.groqModel;
  if (settings.provider === "deepinfra") return settings.deepinfraModel;
  return settings.model;
}

export function activeBaseUrl(settings: AiSubtitlesSettings): string {
  if (settings.provider === "groq") return GROQ_BASE_URL;
  if (settings.provider === "deepinfra") return DEEPINFRA_BASE_URL;
  if (settings.provider === "openrouter") return OPENROUTER_BASE_URL;
  return settings.baseUrl;
}

export function activePinnedProvider(settings: AiSubtitlesSettings): string {
  if (settings.provider === "groq" || settings.provider === "deepinfra") return "";
  return (
    settings.provider === "openrouter" ? settings.openrouterProvider : settings.customProvider
  )
    .trim()
    .toLowerCase();
}

export type ResolvedProviderRouting = {
  model: string;
  pin: string;
  strict: boolean;
  error?: string;
};

export function resolveProviderRouting(settings: AiSubtitlesSettings): ResolvedProviderRouting {
  const strict = isOpenRouterTarget(settings) && settings.openrouterNoFallback === true;
  let model = activeProviderModel(settings).trim();
  let pin = activePinnedProvider(settings);

  const suffix = strict
    ? model.match(/^(.+):([a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*)$/i)
    : null;
  if (suffix && !OPENROUTER_MODEL_VARIANTS.has(suffix[2].toLowerCase())) {
    const selected = suffix[2].toLowerCase();
    if (selected.length > 100) {
      return { model, pin, strict, error: "Provider slug is too long." };
    }
    if (pin && pin !== selected) {
      return {
        model,
        pin,
        strict,
        error:
          "The model provider suffix conflicts with Pin provider. Choose the same provider in both fields.",
      };
    }
    model = suffix[1];
    pin = selected;
  }

  return { model, pin, strict };
}

export function audioProfileKey(settings: AiSubtitlesSettings): string | null {
  const routing = resolveProviderRouting(settings);
  if (routing.error || !routing.model || routing.model.length > 200) return null;
  if (routing.pin && (routing.pin.length > 100 || !PROVIDER_SLUG_RE.test(routing.pin))) {
    return null;
  }
  const checkedUrl = validateAiSubtitlesBaseUrl(activeBaseUrl(settings));
  if (!checkedUrl.ok) return null;
  const mode: AiSubtitlesApiMode = isChatMode(settings) ? "chat" : "transcriptions";
  return JSON.stringify([settings.provider, checkedUrl.url, mode, routing.model, routing.pin]);
}

export function effectiveAudioFormat(settings: AiSubtitlesSettings): AiSubtitlesAudioFormat {
  const key = audioProfileKey(settings);
  if (!key) return "mp3";
  return settings.audioFormatProfiles[key] === "flac" ? "flac" : "mp3";
}

export function setAudioFormatForActiveProfile(
  settings: AiSubtitlesSettings,
  format: AiSubtitlesAudioFormat,
): Record<string, AiSubtitlesAudioFormat> {
  const key = audioProfileKey(settings);
  if (!key) return settings.audioFormatProfiles;
  const next = { ...settings.audioFormatProfiles };
  if (format === "mp3") {
    delete next[key];
  } else {
    next[key] = format;
  }
  // Cap at 128 profiles by dropping oldest entries first if needed.
  const keys = Object.keys(next);
  while (keys.length > MAX_AUDIO_FORMAT_PROFILES) {
    const oldest = keys.shift();
    if (oldest) delete next[oldest];
  }
  return sanitizeAudioFormatProfiles(next);
}

export function validateAiSubtitlesPreflight(
  settings: AiSubtitlesSettings,
  apiKey: string,
): { ok: true; model: string; pin: string; endpoint: string } | { ok: false; error: string } {
  const checkedUrl = validateAiSubtitlesBaseUrl(activeBaseUrl(settings));
  if (!checkedUrl.ok) return checkedUrl;

  const routing = resolveProviderRouting(settings);
  if (routing.error) return { ok: false, error: routing.error };
  if (!routing.model || routing.model.length > 200) {
    return { ok: false, error: "Enter a valid model ID before running transcription." };
  }

  const chat = isChatMode(settings);
  const openrouter = isOpenRouterTarget(settings);

  if (openrouter && !chat && (routing.strict || routing.pin)) {
    return {
      ok: false,
      error:
        "Strict provider routing is unavailable on OpenRouter Audio Transcriptions. Use Chat Completions with a compatible audio model, or a direct provider API; no audio will be sent.",
    };
  }
  if (routing.strict && !routing.pin) {
    return {
      ok: false,
      error: "Strict no-fallback mode requires a pinned provider or a model:provider shorthand.",
    };
  }
  if (openrouter && chat && OPENROUTER_WHISPER_RE.test(routing.model)) {
    return {
      ok: false,
      error:
        "Whisper models cannot use OpenRouter Chat Completions. Switch to Audio Transcriptions or choose an audio-capable chat model.",
    };
  }

  if (settings.language && !LANGUAGE_RE.test(settings.language.trim())) {
    return {
      ok: false,
      error: "Use a valid ISO language code such as en, ja, or pt-BR (or leave empty for auto-detect).",
    };
  }

  if (settings.provider === "groq") {
    if (!GROQ_MODEL_RE.test(routing.model) || routing.model.toLowerCase().startsWith("openai/")) {
      return {
        ok: false,
        error: "Use a Groq model ID such as whisper-large-v3-turbo without the openai/ prefix.",
      };
    }
    if (settings.translate) {
      return { ok: false, error: "Groq supports transcription only. Disable translation." };
    }
    if (settings.language.includes("-")) {
      return { ok: false, error: "For Groq, use a base language code such as pt instead of pt-BR." };
    }
  }

  if (settings.provider === "deepinfra") {
    if (!DEEPINFRA_MODEL_RE.test(routing.model)) {
      return {
        ok: false,
        error: "Use a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.",
      };
    }
    if (settings.translate) {
      return { ok: false, error: "DeepInfra supports transcription only. Disable translation." };
    }
    if (settings.language.includes("-")) {
      return {
        ok: false,
        error: "For DeepInfra, use a base language code such as pt instead of pt-BR.",
      };
    }
  }

  if (settings.translate && (settings.provider !== "custom" || !settings.supportsTranslation || chat)) {
    return {
      ok: false,
      error: "Translation is available only with a Custom API that supports /audio/translations.",
    };
  }

  const trimmedKey = apiKey.trim();
  const parsedUrl = new URL(checkedUrl.url);
  const localCustomNoAuth = settings.provider === "custom" && isLocalLoopbackHttpUrl(parsedUrl);
  if (!trimmedKey && !localCustomNoAuth) {
    const label =
      settings.provider === "openrouter"
        ? "OpenRouter"
        : settings.provider === "groq"
          ? "Groq"
          : settings.provider === "deepinfra"
            ? "DeepInfra"
            : "Custom API";
    return { ok: false, error: `Set your ${label} API key first.` };
  }

  const endpoint =
    settings.provider === "groq"
      ? `${checkedUrl.url}/audio/transcriptions`
      : settings.provider === "deepinfra"
        ? `${checkedUrl.url}/${routing.model}`
        : chat
          ? `${checkedUrl.url}/chat/completions`
          : `${checkedUrl.url}/audio/${settings.translate ? "translations" : "transcriptions"}`;

  return { ok: true, model: routing.model, pin: routing.pin, endpoint };
}

export function redactAiSubtitlesSecrets(
  message: string,
  secrets: ReadonlyArray<string | null | undefined>,
  extraHeaders?: Record<string, string>,
): string {
  let text = String(message || "Unknown error");
  const candidates = [
    ...secrets,
    ...Object.values(extraHeaders ?? {}),
  ]
    .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    .sort((a, b) => b.length - a.length);
  for (const secret of candidates) {
    text = text.split(secret).join("[redacted]");
    const trimmed = secret.trim();
    if (trimmed && trimmed !== secret) {
      text = text.split(trimmed).join("[redacted]");
    }
  }
  return text
    .replace(/Bearer\s+[^\s"'`<>]+/gi, "Bearer [redacted]")
    .replace(/\b(?:sk-or-v1-|sk-or-|gsk_|sk-)[A-Za-z0-9._-]{6,}/g, "[redacted]")
    .slice(0, 1000);
}
