import assert from "node:assert/strict";
import test from "node:test";
import "./_localstorage-stub.ts";
import {
  DEFAULT_AI_SUBTITLES_SETTINGS,
  audioProfileKey,
  effectiveAudioFormat,
  parseExtraHeadersJson,
  redactAiSubtitlesSecrets,
  sanitizeAiSubtitlesSettings,
  setAudioFormatForActiveProfile,
  validateAiSubtitlesPreflight,
} from "../src/lib/ai-subtitles/settings.ts";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";
import {
  forkToProfile,
  loadEffective,
  persistEffective,
  recoverSettingsFile,
} from "../src/lib/settings/profile-store.ts";

test("aiSubtitles defaults and bounds are sanitized cleanly through parseStoredSettings", () => {
  const fresh = parseStoredSettings(null).settings.aiSubtitles;
  assert.deepEqual(fresh, DEFAULT_AI_SUBTITLES_SETTINGS);

  const raw = JSON.stringify({
    aiSubtitles: {
      enabled: "yes",
      autoMode: "invalid-mode",
      autoDelaySeconds: 999,
      autoMaxDurationMinutes: -5,
      wordsPerLine: 0,
      maxLineLength: 99,
      parallelRequests: 10,
      chunkSeconds: 2,
      maxUploadMb: 250,
      timeoutSeconds: 3,
      rateLimitAutoRetry: "always",
      rateLimitRetryDelaySeconds: 999,
      rateLimitMaxRetries: 0,
      provider: "groq",
      groqModel: "openai/whisper-large-v3",
      deepinfraModel: "no-slash-model",
      baseUrl: "http://evil.example.com/v1",
      language: "invalid language code!!",
      saveFolder: "relative/path/not-allowed",
      translate: true,
      supportsTranslation: true,
      extraHeaders: {
        Authorization: "Bearer leaked",
        Host: "evil.example",
        Cookie: "sid=1",
        "X-Good-Header": "ok",
        "X-Multiline": "line1\nline2",
        "Not-X-Header": "nope",
      },
      seriesPreferences: {
        "tt12345": { mode: "always", title: "Demo Show" },
        "tt99999": { mode: "bad-mode" },
      },
    },
  });

  const parsed = parseStoredSettings(raw).settings.aiSubtitles;
  assert.equal(parsed.enabled, true);
  assert.equal(parsed.preferCachedOnLoad, true);
  assert.equal(parsed.autoMode, "off");
  assert.equal(parsed.autoDelaySeconds, 60);
  assert.equal(parsed.autoMaxDurationMinutes, 0);
  assert.equal(parsed.wordsPerLine, 1);
  assert.equal(parsed.maxLineLength, 40);
  assert.equal(parsed.parallelRequests, 3);
  assert.equal(parsed.chunkSeconds, 5);
  assert.equal(parsed.maxUploadMb, 100);
  assert.equal(parsed.timeoutSeconds, 10);
  assert.equal(parsed.rateLimitAutoRetry, DEFAULT_AI_SUBTITLES_SETTINGS.rateLimitAutoRetry);
  assert.equal(parsed.rateLimitRetryDelaySeconds, 300);
  assert.equal(parsed.rateLimitMaxRetries, 1);
  assert.equal(parsed.groqModel, DEFAULT_AI_SUBTITLES_SETTINGS.groqModel);
  assert.equal(parsed.deepinfraModel, DEFAULT_AI_SUBTITLES_SETTINGS.deepinfraModel);
  assert.equal(parsed.baseUrl, DEFAULT_AI_SUBTITLES_SETTINGS.baseUrl);
  assert.equal(parsed.language, "");
  assert.equal(parsed.saveFolder, "");
  assert.equal(parsed.translate, false);
  assert.deepEqual(parsed.extraHeaders, { "X-Good-Header": "ok" });
  assert.deepEqual(parsed.seriesPreferences, {
    tt12345: { mode: "always", title: "Demo Show" },
    tt99999: { mode: "inherit" },
  });

  const disabledCachePref = parseStoredSettings(
    JSON.stringify({ aiSubtitles: { preferCachedOnLoad: false } }),
  ).settings.aiSubtitles;
  assert.equal(disabledCachePref.preferCachedOnLoad, false);

  const customRetry = parseStoredSettings(
    JSON.stringify({
      aiSubtitles: {
        rateLimitAutoRetry: false,
        rateLimitRetryDelaySeconds: 2,
        rateLimitMaxRetries: 99,
      },
    }),
  ).settings.aiSubtitles;
  assert.equal(customRetry.rateLimitAutoRetry, false);
  assert.equal(customRetry.rateLimitRetryDelaySeconds, 5);
  assert.equal(customRetry.rateLimitMaxRetries, 10);

  // Progress indicator customization and playback-position priority bounds
  assert.equal(DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorStyle, "pill");
  assert.equal(DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorVisibility, "always");
  assert.equal(DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorOpacity, 100);
  assert.equal(DEFAULT_AI_SUBTITLES_SETTINGS.prioritizeCurrentPosition, true);

  const indicatorValid = sanitizeAiSubtitlesSettings({
    progressIndicatorStyle: "minimal",
    progressIndicatorVisibility: "controls",
    progressIndicatorOpacity: 65,
    prioritizeCurrentPosition: false,
  });
  assert.equal(indicatorValid.progressIndicatorStyle, "minimal");
  assert.equal(indicatorValid.progressIndicatorVisibility, "controls");
  assert.equal(indicatorValid.progressIndicatorOpacity, 65);
  assert.equal(indicatorValid.prioritizeCurrentPosition, false);

  const indicatorClamped = sanitizeAiSubtitlesSettings({
    progressIndicatorStyle: "glow-box",
    progressIndicatorVisibility: "sometimes",
    progressIndicatorOpacity: 5,
    prioritizeCurrentPosition: "nope",
  });
  assert.equal(indicatorClamped.progressIndicatorStyle, "pill");
  assert.equal(indicatorClamped.progressIndicatorVisibility, "always");
  assert.equal(indicatorClamped.progressIndicatorOpacity, 25);
  assert.equal(indicatorClamped.prioritizeCurrentPosition, true);
});

test("extra headers JSON parser blocks forbidden headers and allows X-* single-line headers", () => {
  assert.equal(parseExtraHeadersJson('{"Authorization": "Bearer x"}').ok, false);
  assert.equal(parseExtraHeadersJson('{"Host": "example.com"}').ok, false);
  assert.equal(parseExtraHeadersJson('{"Cookie": "a=b"}').ok, false);
  assert.equal(parseExtraHeadersJson('{"Content-Type": "text/plain"}').ok, false);
  assert.equal(parseExtraHeadersJson('{"X-Bad": "a\\nb"}').ok, false);

  const ok = parseExtraHeadersJson('{"X-Tenant": "harbor", "X-Region": "sa"}');
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.headers, { "X-Tenant": "harbor", "X-Region": "sa" });
  }
});

test("audioFormatProfiles isolates MP3/FLAC per composite provider route and caps at 128 entries", () => {
  const base = sanitizeAiSubtitlesSettings({
    provider: "openrouter",
    openrouterMode: "transcriptions",
    model: "openai/whisper-large-v3",
  });
  assert.equal(effectiveAudioFormat(base), "mp3");

  const withFlac = sanitizeAiSubtitlesSettings({
    ...base,
    audioFormatProfiles: setAudioFormatForActiveProfile(base, "flac"),
  });
  assert.equal(effectiveAudioFormat(withFlac), "flac");

  // Switching provider or model falls back to mp3 without affecting the saved OpenRouter profile
  const groqView = sanitizeAiSubtitlesSettings({ ...withFlac, provider: "groq" });
  assert.equal(effectiveAudioFormat(groqView), "mp3");

  // Cap at 128 entries
  const many: Record<string, "mp3" | "flac"> = {};
  for (let i = 0; i < 150; i += 1) {
    const key = audioProfileKey(
      sanitizeAiSubtitlesSettings({
        provider: "openrouter",
        model: `org/model-${i}`,
      }),
    );
    if (key) many[key] = "flac";
  }
  const capped = sanitizeAiSubtitlesSettings({ audioFormatProfiles: many });
  assert.equal(Object.keys(capped.audioFormatProfiles).length, 128);
});

test("pre-flight validation enforces provider, model, route, URL, language, and API key rules", () => {
  // Missing key on OpenRouter
  const orMissing = validateAiSubtitlesPreflight(DEFAULT_AI_SUBTITLES_SETTINGS, "");
  assert.equal(orMissing.ok, false);

  // Whisper blocked on OpenRouter Chat Completions
  const orWhisperChat = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "openrouter",
      openrouterMode: "chat",
      model: "openai/whisper-large-v3",
    }),
    "sk-or-v1-test123456",
  );
  assert.equal(orWhisperChat.ok, false);

  // Strict no-fallback requires chat + pinned provider, accepts model:provider shorthand
  const orStrictTranscriptions = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "openrouter",
      openrouterMode: "transcriptions",
      openrouterNoFallback: true,
      openrouterProvider: "deepinfra",
    }),
    "sk-or-v1-test123456",
  );
  assert.equal(orStrictTranscriptions.ok, false);

  const orStrictShorthand = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "openrouter",
      openrouterMode: "chat",
      openrouterNoFallback: true,
      model: "google/gemini-2.5-flash:google-vertex",
    }),
    "sk-or-v1-test123456",
  );
  assert.equal(orStrictShorthand.ok, true);
  if (orStrictShorthand.ok) {
    assert.equal(orStrictShorthand.model, "google/gemini-2.5-flash");
    assert.equal(orStrictShorthand.pin, "google-vertex");
  }

  // OpenRouter :free variant is preserved, not treated as a provider pin
  const orStrictFreeVariant = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "openrouter",
      openrouterMode: "chat",
      openrouterNoFallback: true,
      model: "google/gemini-2.5-flash:free",
    }),
    "sk-or-v1-test123456",
  );
  assert.equal(orStrictFreeVariant.ok, false);

  // Groq rejects regional language codes like pt-BR and accepts base codes like pt
  const groqRegion = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "groq",
      groqModel: "whisper-large-v3-turbo",
      language: "pt-BR",
    }),
    "gsk_secret123456",
  );
  assert.equal(groqRegion.ok, false);

  const groqOk = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "groq",
      groqModel: "whisper-large-v3-turbo",
      language: "pt",
    }),
    "gsk_secret123456",
  );
  assert.equal(groqOk.ok, true);

  // DeepInfra rejects regional language codes and builds inference endpoint
  const diRegion = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "deepinfra",
      deepinfraModel: "openai/whisper-large-v3-turbo",
      language: "en-US",
    }),
    "di-secret-123456",
  );
  assert.equal(diRegion.ok, false);

  const diOk = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "deepinfra",
      deepinfraModel: "openai/whisper-large-v3-turbo",
      language: "en",
    }),
    "di-secret-123456",
  );
  assert.equal(diOk.ok, true);
  if (diOk.ok) {
    assert.equal(
      diOk.endpoint,
      "https://api.deepinfra.com/v1/inference/openai/whisper-large-v3-turbo",
    );
  }

  // Custom API allows http://localhost and http://127.0.0.1, rejects arbitrary http://
  const customHttpBad = validateAiSubtitlesPreflight(
    {
      ...DEFAULT_AI_SUBTITLES_SETTINGS,
      provider: "custom",
      baseUrl: "http://example.com/v1",
    },
    "custom-key-123",
  );
  assert.equal(customHttpBad.ok, false);

  const customLocalOk = validateAiSubtitlesPreflight(
    sanitizeAiSubtitlesSettings({
      provider: "custom",
      baseUrl: "http://localhost:8000/v1",
      supportsTranslation: true,
      translate: true,
    }),
    "",
  );
  assert.equal(customLocalOk.ok, true);
  if (customLocalOk.ok) {
    assert.equal(customLocalOk.endpoint, "http://localhost:8000/v1/audio/translations");
  }
});

test("redactAiSubtitlesSecrets strips API keys, Bearer tokens, and custom header values", () => {
  const leaked =
    "OpenRouter HTTP 401: Bearer sk-or-v1-abc123456789 failed for key my-groq-secret and header secret-tag-99";
  const safe = redactAiSubtitlesSecrets(
    leaked,
    ["my-groq-secret", "sk-or-v1-abc123456789"],
    { "X-Token": "secret-tag-99" },
  );
  assert.equal(safe.includes("sk-or-v1-abc123456789"), false);
  assert.equal(safe.includes("my-groq-secret"), false);
  assert.equal(safe.includes("secret-tag-99"), false);
  assert.ok(safe.includes("[redacted]"));
});

test("aiSubtitles settings persist across profiles and disk recovery without storing API keys", () => {
  localStorage.clear();
  try {
    const customAi = sanitizeAiSubtitlesSettings({
      provider: "groq",
      groqModel: "whisper-large-v3",
      saveFolder: "D:\\Subtitles",
      storeCacheInSaveFolder: true,
      exportFormat: "vtt",
    });
    const backup = persistEffective({ ...DEFAULT, aiSubtitles: customAi }, "default", true);
    forkToProfile("kid");
    assert.equal(loadEffective("kid", false).aiSubtitles.provider, "groq");
    assert.equal(loadEffective("kid", false).aiSubtitles.storeCacheInSaveFolder, true);
    assert.equal(loadEffective("kid", false).aiSubtitles.exportFormat, "vtt");

    localStorage.clear();
    const recovered = recoverSettingsFile(backup, "default", true);
    assert.equal(recovered?.aiSubtitles.provider, "groq");
    assert.equal(recovered?.aiSubtitles.saveFolder, "D:\\Subtitles");
    assert.equal(recovered?.aiSubtitles.storeCacheInSaveFolder, true);
  } finally {
    localStorage.clear();
  }
});
