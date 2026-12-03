import { open } from "@tauri-apps/plugin-dialog";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  AudioLines,
  Check,
  FolderOpen,
  Loader2,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from "./icons";
import { useSettings } from "@/lib/settings";
import { useT } from "@/lib/i18n";
import {
  aiSubtitlesAvailable,
  clearAiSubtitlesCache,
  discoverAiSubtitlesModels,
  getAiSubtitlesConfig,
  getAiSubtitlesStorageInfo,
  testAiSubtitlesAudio,
  type AiSubtitlesAudioTestResult,
  type AiSubtitlesModelOption,
  type AiSubtitlesStorageInfo,
} from "@/lib/ai-subtitles/client";
import {
  EMPTY_AI_SUBTITLES_KEYS,
  loadAiSubtitlesApiKeys,
  saveAiSubtitlesApiKey,
  type AiSubtitlesKeyMap,
} from "@/lib/ai-subtitles/secrets";
import {
  DEFAULT_AI_SUBTITLES_SETTINGS,
  OPENROUTER_BASE_URL,
  activeProviderModel,
  audioProfileKey,
  effectiveAudioFormat,
  isChatMode,
  isOpenRouterTarget,
  parseExtraHeadersJson,
  redactAiSubtitlesSecrets,
  sanitizeAiSubtitlesSettings,
  setAudioFormatForActiveProfile,
  validateAiSubtitlesBaseUrl,
  validateAiSubtitlesPreflight,
  type AiSubtitlesApiMode,
  type AiSubtitlesAudioFormat,
  type AiSubtitlesAudioMode,
  type AiSubtitlesAutoMode,
  type AiSubtitlesCueBreaks,
  type AiSubtitlesDeliveryMode,
  type AiSubtitlesExportFormat,
  type AiSubtitlesProgressStyle,
  type AiSubtitlesProgressVisibility,
  type AiSubtitlesProvider,
  type AiSubtitlesResponseFormat,
  type AiSubtitlesSeriesMode,
  type AiSubtitlesSettings,
} from "@/lib/ai-subtitles/settings";
import { fillStyle, SliderReset } from "@/components/slider";
import { Disclosure } from "./disclosure";
import { ModalButton, ROW_ACTION, SettingRow, SettingsModal } from "./kit";
import { ExtLink, KeyField, Section, Segmented, ToggleRow } from "./shared";
import { SButton } from "./ui";

const INPUT_CLS =
  "h-10 min-w-0 w-full rounded-[8px] border border-edge-soft bg-elevated px-3 text-[14.5px] text-ink outline-none transition-colors placeholder:text-ink-subtle/60 focus:border-edge focus:bg-raised";
const NARROW_INPUT_CLS =
  "h-10 w-[112px] rounded-[8px] border border-edge-soft bg-elevated px-3 text-[14.5px] tabular-nums text-ink outline-none transition-colors focus:border-edge focus:bg-raised";
const SELECT_CLS =
  "h-10 min-w-[200px] max-w-full rounded-[8px] border border-edge-soft bg-elevated px-3 text-[14.5px] text-ink outline-none transition-colors focus:border-edge focus:bg-raised";
const TEXTAREA_CLS =
  "min-h-[84px] w-full rounded-[8px] border border-edge-soft bg-elevated px-3 py-2.5 text-[14px] leading-[20px] text-ink outline-none transition-colors placeholder:text-ink-subtle/60 focus:border-edge focus:bg-raised";
const BADGE_CLS =
  "inline-flex h-[22px] shrink-0 items-center rounded-[6px] bg-elevated px-2 text-[12px] font-semibold tracking-[0.03em] text-ink-subtle";

const PROVIDER_META: Record<
  AiSubtitlesProvider,
  {
    name: string;
    keyLabel: string;
    keyPlaceholder: string;
    docsLabel?: string;
    docsUrl?: string;
    modelPlaceholder: string;
  }
> = {
  openrouter: {
    name: "OpenRouter",
    keyLabel: "OpenRouter API key",
    keyPlaceholder: "sk-or-v1-...",
    docsLabel: "OpenRouter keys",
    docsUrl: "https://openrouter.ai/keys",
    modelPlaceholder: "openai/whisper-large-v3",
  },
  groq: {
    name: "Groq",
    keyLabel: "Groq API key",
    keyPlaceholder: "gsk_...",
    docsLabel: "Groq Console",
    docsUrl: "https://console.groq.com/keys",
    modelPlaceholder: "whisper-large-v3-turbo",
  },
  deepinfra: {
    name: "DeepInfra",
    keyLabel: "DeepInfra API key",
    keyPlaceholder: "Paste your DeepInfra API key",
    docsLabel: "DeepInfra API keys",
    docsUrl: "https://deepinfra.com/dash/api_keys",
    modelPlaceholder: "openai/whisper-large-v3-turbo",
  },
  custom: {
    name: "Custom API",
    keyLabel: "Custom API key",
    keyPlaceholder: "Paste your API key (optional on localhost)",
    modelPlaceholder: "openai/whisper-large-v3",
  },
};

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatCueTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = safe - mins * 60;
  return `${String(mins).padStart(2, "0")}:${secs.toFixed(2).padStart(5, "0")}`;
}

export function AiSubtitlesPanel() {
  const t = useT();
  if (!aiSubtitlesAvailable()) {
    return (
      <Section
        title={t("Subtitle generation")}
        subtitle={t(
          "Native AI subtitle generation runs in the Harbor desktop app on Windows, macOS, and Linux.",
        )}
      >
        <span className="text-[14px] text-ink-subtle">
          {t(
            "Open Harbor on a desktop computer to configure transcription providers, test audio clips, and manage your subtitle save folder.",
          )}
        </span>
      </Section>
    );
  }
  return <AiSubtitlesDesktopPanel />;
}

function AiSubtitlesDesktopPanel() {
  const t = useT();
  const { settings, update } = useSettings();
  const cfg = useMemo(() => getAiSubtitlesConfig(settings), [settings]);

  const patchCfg = useCallback(
    (patch: Partial<AiSubtitlesSettings>) => {
      update({
        aiSubtitles: sanitizeAiSubtitlesSettings({ ...cfg, ...patch }),
      });
    },
    [cfg, update],
  );

  // Separate keys per provider stored strictly in secrets.json
  const [keys, setKeys] = useState<AiSubtitlesKeyMap>(EMPTY_AI_SUBTITLES_KEYS);
  const [keysLoaded, setKeysLoaded] = useState(false);
  const [keySaved, setKeySaved] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const savedTimer = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    void loadAiSubtitlesApiKeys()
      .then((loaded) => {
        if (!cancelled) {
          setKeys(loaded);
          setKeysLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setKeysLoaded(true);
      });
    return () => {
      cancelled = true;
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    };
  }, []);

  const currentKey = keys[cfg.provider] ?? "";
  const commitProviderKey = useCallback(
    async (provider: AiSubtitlesProvider, value: string): Promise<boolean> => {
      setKeyError(null);
      try {
        await saveAiSubtitlesApiKey(provider, value);
        setKeys((prev) => ({ ...prev, [provider]: value.trim() }));
        setKeySaved(true);
        if (savedTimer.current) window.clearTimeout(savedTimer.current);
        savedTimer.current = window.setTimeout(() => setKeySaved(false), 1800);
        return true;
      } catch (err) {
        setKeySaved(false);
        setKeyError(
          err instanceof Error
            ? err.message
            : t("Could not save the API key to Harbor's secure vault."),
        );
        return false;
      }
    },
    [t],
  );

  // Automatic mode confirmation modal (credits warning)
  const [pendingAutoMode, setPendingAutoMode] = useState<AiSubtitlesAutoMode | null>(null);
  const onSelectAutoMode = (next: AiSubtitlesAutoMode) => {
    if (next === cfg.autoMode) return;
    if (next === "off") {
      patchCfg({ autoMode: "off" });
      return;
    }
    setPendingAutoMode(next);
  };

  // Drafts for text/JSON inputs
  const [baseUrlDraft, setBaseUrlDraft] = useState(cfg.baseUrl);
  const [baseUrlError, setBaseUrlError] = useState<string | null>(null);
  useEffect(() => {
    setBaseUrlDraft(cfg.baseUrl);
    setBaseUrlError(null);
  }, [cfg.baseUrl]);

  const activeModel = activeProviderModel(cfg);
  const [modelDraft, setModelDraft] = useState(activeModel);
  useEffect(() => {
    setModelDraft(activeModel);
  }, [activeModel, cfg.provider]);

  const [pinDraft, setPinDraft] = useState(
    cfg.provider === "openrouter" ? cfg.openrouterProvider : cfg.customProvider,
  );
  useEffect(() => {
    setPinDraft(cfg.provider === "openrouter" ? cfg.openrouterProvider : cfg.customProvider);
  }, [cfg.provider, cfg.openrouterProvider, cfg.customProvider]);

  const [languageDraft, setLanguageDraft] = useState(cfg.language);
  useEffect(() => {
    setLanguageDraft(cfg.language);
  }, [cfg.language]);

  const [promptDraft, setPromptDraft] = useState(cfg.prompt);
  useEffect(() => {
    setPromptDraft(cfg.prompt);
  }, [cfg.prompt]);

  const serializedHeaders = useMemo(
    () => (Object.keys(cfg.extraHeaders).length ? JSON.stringify(cfg.extraHeaders, null, 2) : ""),
    [cfg.extraHeaders],
  );
  const [headersDraft, setHeadersDraft] = useState(serializedHeaders);
  const [headersError, setHeadersError] = useState<string | null>(null);
  useEffect(() => {
    setHeadersDraft(serializedHeaders);
    setHeadersError(null);
  }, [serializedHeaders]);

  // Dynamic model discovery state
  const [discovering, setDiscovering] = useState(false);
  const [discoveredModels, setDiscoveredModels] = useState<AiSubtitlesModelOption[]>([]);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [discoverInfo, setDiscoverInfo] = useState<string | null>(null);

  useEffect(() => {
    setDiscoveredModels([]);
    setDiscoverError(null);
    setDiscoverInfo(null);
  }, [cfg.provider, cfg.openrouterMode, cfg.customMode, cfg.baseUrl]);

  const onFetchModels = async () => {
    setDiscoverError(null);
    setDiscoverInfo(null);
    setDiscovering(true);
    try {
      const savedOk = await commitProviderKey(cfg.provider, currentKey);
      if (!savedOk) return;
      const result = await discoverAiSubtitlesModels(cfg);
      setDiscoveredModels(result.models);
      setDiscoverInfo(
        result.models.length > 0
          ? t("Found {count} compatible models.", { count: result.models.length })
          : t("No compatible models were returned. You can still enter a model ID manually."),
      );
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      setDiscoverError(
        redactAiSubtitlesSecrets(raw, Object.values(keys), cfg.extraHeaders),
      );
    } finally {
      setDiscovering(false);
    }
  };

  // Short audio file test state
  const [testingAudio, setTestingAudio] = useState(false);
  const [testResult, setTestResult] = useState<AiSubtitlesAudioTestResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const onTestAudio = async () => {
    setTestError(null);
    setTestResult(null);
    const savedOk = await commitProviderKey(cfg.provider, currentKey);
    if (!savedOk) return;

    const preflight = validateAiSubtitlesPreflight(cfg, currentKey);
    if (!preflight.ok) {
      setTestError(preflight.error);
      return;
    }

    let picked: string | string[] | null = null;
    try {
      picked = await open({
        multiple: false,
        title: t("Choose a short audio file (max 2 MB)"),
        filters: [
          {
            name: "Audio",
            extensions: ["mp3", "wav", "flac", "m4a", "ogg", "opus", "webm", "aac"],
          },
        ],
      });
    } catch {
      setTestError(t("Could not open the file picker. Try again."));
      return;
    }

    if (typeof picked !== "string" || !picked) return;

    setTestingAudio(true);
    try {
      const result = await testAiSubtitlesAudio(cfg, picked);
      setTestResult(result);
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      setTestError(
        redactAiSubtitlesSecrets(raw, Object.values(keys), cfg.extraHeaders),
      );
    } finally {
      setTestingAudio(false);
    }
  };

  // Folder & cache info state
  const [storageInfo, setStorageInfo] = useState<AiSubtitlesStorageInfo | null>(null);
  const [folderError, setFolderError] = useState<string | null>(null);
  const [clearCacheOpen, setClearCacheOpen] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheError, setCacheError] = useState<string | null>(null);

  const refreshStorageInfo = useCallback(async () => {
    try {
      const info = await getAiSubtitlesStorageInfo(cfg);
      setStorageInfo(info);
    } catch {
      setStorageInfo(null);
    }
  }, [cfg]);

  useEffect(() => {
    void refreshStorageInfo();
  }, [refreshStorageInfo]);

  const onConfirmClearCache = async () => {
    setClearingCache(true);
    setCacheError(null);
    try {
      const next = await clearAiSubtitlesCache(cfg);
      setStorageInfo(next);
      setClearCacheOpen(false);
    } catch (err) {
      setCacheError(
        err instanceof Error ? err.message : t("Could not clear the AI subtitle cache."),
      );
    } finally {
      setClearingCache(false);
    }
  };

  const onPickSaveFolder = async () => {
    setFolderError(null);
    try {
      const picked = await open({
        directory: true,
        defaultPath: cfg.saveFolder || storageInfo?.effectiveSaveFolder || undefined,
      });
      if (typeof picked === "string" && picked.trim()) {
        patchCfg({ saveFolder: picked.trim() });
      }
    } catch {
      setFolderError(t("Could not open the folder picker. Try again."));
    }
  };

  const onRevealSaveFolder = async () => {
    const target = storageInfo?.effectiveSaveFolder || cfg.saveFolder;
    if (!target) return;
    setFolderError(null);
    try {
      await revealItemInDir(target);
    } catch {
      setFolderError(t("Could not open that folder. Check that the folder exists."));
    }
  };

  // Derived provider helpers
  const chatMode = isChatMode(cfg);
  const openRouterTarget = isOpenRouterTarget(cfg);
  const meta = PROVIDER_META[cfg.provider];
  const preflight = useMemo(
    () => (keysLoaded ? validateAiSubtitlesPreflight(cfg, currentKey) : { ok: true as const }),
    [cfg, currentKey, keysLoaded],
  );
  const currentAudioFormat = effectiveAudioFormat(cfg);
  const currentProfileKey = audioProfileKey(cfg);
  const customFormatProfileCount = Object.keys(cfg.audioFormatProfiles).length;
  const seriesEntries = Object.entries(cfg.seriesPreferences);

  const commitModel = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setModelDraft(activeModel);
      return;
    }
    if (cfg.provider === "groq") {
      patchCfg({ groqModel: trimmed });
    } else if (cfg.provider === "deepinfra") {
      patchCfg({ deepinfraModel: trimmed });
    } else {
      patchCfg({ model: trimmed });
    }
  };

  const commitPin = (raw: string) => {
    const cleaned = raw.trim().toLowerCase();
    if (cfg.provider === "openrouter") {
      patchCfg({ openrouterProvider: cleaned });
    } else if (cfg.provider === "custom") {
      patchCfg({ customProvider: cleaned });
    }
  };

  const commitBaseUrl = (raw: string) => {
    const checked = validateAiSubtitlesBaseUrl(raw);
    if (!checked.ok) {
      setBaseUrlError(checked.error);
      return;
    }
    setBaseUrlError(null);
    patchCfg({ baseUrl: checked.url });
  };

  const commitExtraHeaders = (raw: string) => {
    const parsed = parseExtraHeadersJson(raw);
    if (!parsed.ok) {
      setHeadersError(parsed.error);
      return;
    }
    setHeadersError(null);
    patchCfg({ extraHeaders: parsed.headers });
  };

  const removeSeriesPref = (seriesKey: string) => {
    const next = { ...cfg.seriesPreferences };
    delete next[seriesKey];
    patchCfg({ seriesPreferences: next });
  };

  const updateSeriesPrefMode = (seriesKey: string, mode: AiSubtitlesSeriesMode) => {
    const existing = cfg.seriesPreferences[seriesKey];
    if (!existing) return;
    if (mode === "inherit") {
      removeSeriesPref(seriesKey);
      return;
    }
    patchCfg({
      seriesPreferences: {
        ...cfg.seriesPreferences,
        [seriesKey]: existing.title ? { mode, title: existing.title } : { mode },
      },
    });
  };

  return (
    <div className="hset-form-page flex flex-col gap-10">
      {/* 1. General & Automation */}
      <Section
        title={t("Subtitle generation")}
        subtitle={t(
          "Generate synchronized subtitles natively using your own transcription API provider. API keys are stored separately in Harbor's local secure vault.",
        )}
      >
        <ToggleRow
          label={t("Enable AI subtitle generation")}
          sub={t(
            "Turns on Harbor's built-in AI subtitle generation settings and prepares the feature for playback.",
          )}
          value={cfg.enabled}
          onChange={(enabled) => patchCfg({ enabled })}
        />
        <ToggleRow
          label={t("Show AI subtitles button in player")}
          sub={t(
            "Display a quick button in the player bar to generate subtitles on demand (activates in the player integration stage).",
          )}
          value={cfg.showPlayerButton}
          onChange={(showPlayerButton) => patchCfg({ showPlayerButton })}
        />
        <SettingRow
          label={t("Progress indicator style")}
          desc={t(
            "Choose between the compact floating pill or a minimal icon-and-text label over the video.",
          )}
        >
          <Segmented<AiSubtitlesProgressStyle>
            value={cfg.progressIndicatorStyle}
            onChange={(progressIndicatorStyle) => patchCfg({ progressIndicatorStyle })}
            options={[
              { value: "pill", label: "Compact pill" },
              { value: "minimal", label: "Minimal (icon & text only)" },
            ]}
          />
        </SettingRow>
        <SettingRow
          label={t("Progress indicator visibility")}
          desc={t(
            "Control when the on-screen progress indicator appears during subtitle generation.",
          )}
        >
          <Segmented<AiSubtitlesProgressVisibility>
            value={cfg.progressIndicatorVisibility}
            onChange={(progressIndicatorVisibility) => patchCfg({ progressIndicatorVisibility })}
            options={[
              { value: "always", label: "Always while generating" },
              { value: "controls", label: "Only with player controls" },
              { value: "hidden", label: "Hidden" },
            ]}
          />
        </SettingRow>
        <SettingRow
          wide
          label={t("Progress indicator opacity")}
          desc={t("Adjust transparency of the on-screen progress indicator (25%–100%).")}
        >
          <div className="flex h-11 w-full max-w-[520px] items-center gap-4">
            <input
              type="range"
              aria-label={t("Progress indicator opacity")}
              min={25}
              max={100}
              step={5}
              value={cfg.progressIndicatorOpacity}
              onChange={(e) =>
                patchCfg({ progressIndicatorOpacity: Math.round(Number(e.target.value)) })
              }
              className="harbor-slider min-w-0 flex-1"
              style={fillStyle(cfg.progressIndicatorOpacity, 25, 100, 5)}
            />
            <span className="w-[56px] shrink-0 text-end text-[15.5px] font-medium tabular-nums text-ink">
              {cfg.progressIndicatorOpacity}%
            </span>
            <SliderReset
              show={cfg.progressIndicatorOpacity !== DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorOpacity}
              onReset={() =>
                patchCfg({
                  progressIndicatorOpacity: DEFAULT_AI_SUBTITLES_SETTINGS.progressIndicatorOpacity,
                })
              }
            />
          </div>
        </SettingRow>
        <ToggleRow
          label={t("Activate generated subtitle track automatically")}
          sub={t("Select the newly generated subtitle track automatically as soon as it is ready.")}
          value={cfg.autoActivateTrack}
          onChange={(autoActivateTrack) => patchCfg({ autoActivateTrack })}
        />
        <ToggleRow
          label={t("Prefer cached AI subtitles on load")}
          sub={t(
            "Automatically load and select a complete cached AI subtitle matching the exact video release and active audio track at zero API cost.",
          )}
          value={cfg.preferCachedOnLoad}
          onChange={(preferCachedOnLoad) => patchCfg({ preferCachedOnLoad })}
        />
        <SettingRow
          label={t("Automatic generation")}
          desc={t(
            "Choose whether Harbor should start generating subtitles automatically when playback begins. Automatic modes send audio to your API provider and use API credits.",
          )}
        >
          <Segmented<AiSubtitlesAutoMode>
            value={cfg.autoMode}
            onChange={onSelectAutoMode}
            options={[
              { value: "off", label: "Off" },
              { value: "missing", label: "When missing" },
              { value: "always", label: "Always" },
            ]}
          />
        </SettingRow>
        <SettingRow
          label={t("Start delay (seconds)")}
          desc={t(
            "Wait this many seconds after playback starts before automatic generation triggers (0–60 seconds).",
          )}
        >
          <NumberField
            ariaLabel={t("Start delay (seconds)")}
            value={cfg.autoDelaySeconds}
            min={0}
            max={60}
            fallback={DEFAULT_AI_SUBTITLES_SETTINGS.autoDelaySeconds}
            onCommit={(autoDelaySeconds) => patchCfg({ autoDelaySeconds })}
          />
        </SettingRow>
        <SettingRow
          label={t("Maximum video length (minutes)")}
          desc={t(
            "Skip automatic generation for videos longer than this limit to avoid unexpected API costs. Set to 0 for no limit (0–600 minutes).",
          )}
        >
          <NumberField
            ariaLabel={t("Maximum video length (minutes)")}
            value={cfg.autoMaxDurationMinutes}
            min={0}
            max={600}
            fallback={DEFAULT_AI_SUBTITLES_SETTINGS.autoMaxDurationMinutes}
            onCommit={(autoMaxDurationMinutes) => patchCfg({ autoMaxDurationMinutes })}
          />
        </SettingRow>
        <SettingRow
          label={t("Per-series overrides")}
          desc={t(
            "Saved series-specific rules override the global automatic generation setting.",
          )}
          wide
        >
          {seriesEntries.length === 0 ? (
            <p className="text-[14px] text-ink-subtle">
              {t("No per-series overrides saved yet.")}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {seriesEntries.map(([seriesKey, pref]) => (
                <div
                  key={seriesKey}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-edge-soft bg-canvas/50 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-[14.5px] font-medium text-ink">
                      {pref.title || seriesKey}
                    </span>
                    <span className="text-[12.5px] text-ink-subtle">
                      {pref.title ? seriesKey : t("Saved override")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={t("Mode for {title}", { title: pref.title || seriesKey })}
                      value={pref.mode === "inherit" ? "missing" : pref.mode}
                      onChange={(e) =>
                        updateSeriesPrefMode(seriesKey, e.target.value as AiSubtitlesSeriesMode)
                      }
                      className="h-9 rounded-[8px] border border-edge-soft bg-elevated px-2.5 text-[13.5px] text-ink outline-none transition-colors focus:border-edge focus:bg-raised"
                    >
                      <option value="always">{t("Always")}</option>
                      <option value="missing">{t("When missing")}</option>
                      <option value="never">{t("Never")}</option>
                    </select>
                    <SButton
                      variant="danger"
                      onClick={() => removeSeriesPref(seriesKey)}
                      title={t("Remove override")}
                    >
                      <Trash2 size={15} />
                      {t("Remove")}
                    </SButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SettingRow>
      </Section>

      {/* 2. Provider & Model */}
      <Section
        title={t("AI transcription provider")}
        subtitle={t(
          "Configure your transcription service, model, and optional hints. Harbor validates every setting before sending any audio and never retries or switches providers silently.",
        )}
      >
        <SettingRow
          label={t("Transcription provider")}
          desc={t(
            "Each provider keeps its own separate API key in Harbor's secure vault so switching providers never overwrites another key.",
          )}
        >
          <Segmented<AiSubtitlesProvider>
            value={cfg.provider}
            onChange={(provider) => {
              const patch: Partial<AiSubtitlesSettings> = { provider };
              if (provider === "openrouter") {
                patch.baseUrl = OPENROUTER_BASE_URL;
              }
              patchCfg(patch);
            }}
            options={[
              { value: "openrouter", label: "OpenRouter" },
              { value: "groq", label: "Groq" },
              { value: "deepinfra", label: "DeepInfra" },
              { value: "custom", label: "Custom API" },
            ]}
          />
        </SettingRow>

        <div className="hset-row" data-span="">
          <div className="w-full">
            <KeyField
              key={cfg.provider}
              label={t(meta.keyLabel)}
              placeholder={t(meta.keyPlaceholder)}
              value={currentKey}
              onChange={(val) => {
                setKeys((prev) => ({ ...prev, [cfg.provider]: val }));
                setKeySaved(false);
                setKeyError(null);
              }}
              onSave={() => {
                void commitProviderKey(cfg.provider, currentKey);
              }}
              saved={keySaved}
              headerExtra={
                currentKey.trim() ? (
                  <button
                    type="button"
                    className={ROW_ACTION}
                    onClick={() => {
                      void commitProviderKey(cfg.provider, "");
                    }}
                  >
                    {t("Clear key")}
                  </button>
                ) : undefined
              }
              help={
                <>
                  {t(
                    "Saved only in Harbor's local secure vault (secrets.json), never in settings.json, browser storage, or backups.",
                  )}{" "}
                  {meta.docsUrl && meta.docsLabel && (
                    <ExtLink href={meta.docsUrl}>{t(meta.docsLabel)}</ExtLink>
                  )}
                </>
              }
            />
            {keyError && (
              <p role="alert" className="mt-2 text-[14px] text-danger">
                {keyError}
              </p>
            )}
          </div>
        </div>

        {cfg.provider === "custom" && (
          <SettingRow
            label={t("API base URL")}
            desc={t(
              "HTTPS endpoint, or http://127.0.0.1 / http://localhost for a local server (for example https://api.example.com/v1).",
            )}
            warn={baseUrlError ?? undefined}
            wide
          >
            <input
              type="text"
              value={baseUrlDraft}
              onChange={(e) => {
                setBaseUrlDraft(e.target.value);
                setBaseUrlError(null);
              }}
              onBlur={() => commitBaseUrl(baseUrlDraft)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitBaseUrl(baseUrlDraft);
              }}
              placeholder="https://api.example.com/v1"
              spellCheck={false}
              className={INPUT_CLS}
            />
          </SettingRow>
        )}

        {cfg.provider === "openrouter" && (
          <SettingRow
            label={t("OpenRouter API mode")}
            desc={t(
              "Audio Transcriptions uses Whisper-compatible endpoints. Chat Completions sends base64 audio to multimodal chat models and supports strict provider pinning.",
            )}
          >
            <Segmented<AiSubtitlesApiMode>
              value={cfg.openrouterMode}
              onChange={(openrouterMode) => patchCfg({ openrouterMode })}
              options={[
                { value: "transcriptions", label: "Audio Transcriptions" },
                { value: "chat", label: "Chat Completions" },
              ]}
            />
          </SettingRow>
        )}

        {cfg.provider === "custom" && (
          <SettingRow
            label={t("Custom API mode")}
            desc={t(
              "Use Audio Transcriptions for OpenAI-compatible /audio/transcriptions endpoints, or Chat Completions for audio-capable chat models.",
            )}
          >
            <Segmented<AiSubtitlesApiMode>
              value={cfg.customMode}
              onChange={(customMode) => patchCfg({ customMode })}
              options={[
                { value: "transcriptions", label: "Audio Transcriptions" },
                { value: "chat", label: "Chat Completions" },
              ]}
            />
          </SettingRow>
        )}

        <SettingRow
          label={t("Transcription model")}
          desc={
            cfg.provider === "groq"
              ? t("Enter a Groq model ID without the openai/ prefix, such as whisper-large-v3-turbo.")
              : cfg.provider === "deepinfra"
                ? t("Enter a DeepInfra model ID in org/model format, such as openai/whisper-large-v3-turbo.")
                : t("Enter a model ID or click Fetch models to browse compatible models.")
          }
          wide
        >
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={modelDraft}
                onChange={(e) => setModelDraft(e.target.value)}
                onBlur={() => commitModel(modelDraft)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitModel(modelDraft);
                }}
                placeholder={meta.modelPlaceholder}
                spellCheck={false}
                className={`${INPUT_CLS} flex-1`}
              />
              <SButton onClick={() => void onFetchModels()} disabled={discovering}>
                {discovering ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <RefreshCw size={15} />
                )}
                {discovering ? t("Fetching models…") : t("Fetch models")}
              </SButton>
            </div>
            {discoveredModels.length > 0 && (
              <select
                aria-label={t("Choose a discovered model")}
                value={
                  discoveredModels.some((m) => m.id === activeModel) ? activeModel : ""
                }
                onChange={(e) => {
                  if (!e.target.value) return;
                  setModelDraft(e.target.value);
                  commitModel(e.target.value);
                }}
                className={SELECT_CLS}
              >
                <option value="">{t("Select a fetched model…")}</option>
                {discoveredModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name ? `${m.id} — ${m.name}` : m.id}
                  </option>
                ))}
              </select>
            )}
            {discoverInfo && (
              <p className="text-[13.5px] text-ink-muted">{discoverInfo}</p>
            )}
            {discoverError && (
              <p role="alert" className="text-[13.5px] text-danger">
                {discoverError}
              </p>
            )}
          </div>
        </SettingRow>

        {(cfg.provider === "openrouter" || cfg.provider === "custom") && (
          <SettingRow
            label={t("Pin provider (optional)")}
            desc={
              openRouterTarget
                ? t(
                    "Restrict OpenRouter Chat Completions to a specific upstream provider slug (for example deepinfra or google-vertex). Leave empty for default routing.",
                  )
                : t(
                    "Optional upstream provider slug sent in the provider field when supported by your endpoint.",
                  )
            }
            wide
          >
            <input
              type="text"
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value)}
              onBlur={() => commitPin(pinDraft)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitPin(pinDraft);
              }}
              placeholder="deepinfra"
              spellCheck={false}
              className={INPUT_CLS}
            />
          </SettingRow>
        )}

        {openRouterTarget && (
          <ToggleRow
            label={t("Strict mode (never fall back)")}
            sub={t(
              "Requires Chat Completions and a pinned provider (or model:provider shorthand). Blocks requests instead of letting OpenRouter fall back to another provider.",
            )}
            value={cfg.openrouterNoFallback}
            onChange={(openrouterNoFallback) => patchCfg({ openrouterNoFallback })}
          />
        )}

        {(cfg.provider === "openrouter" || cfg.provider === "custom") && !chatMode && (
          <SettingRow
            label={t("Response format")}
            desc={t(
              "verbose_json returns real segment and word timestamps. Plain json is accepted only if the provider includes timestamps.",
            )}
          >
            <Segmented<AiSubtitlesResponseFormat>
              value={cfg.responseFormat}
              onChange={(responseFormat) => patchCfg({ responseFormat })}
              options={[
                { value: "verbose_json", label: "verbose_json" },
                { value: "json", label: "json" },
              ]}
            />
          </SettingRow>
        )}

        <ToggleRow
          label={t("Word-level timestamps")}
          sub={t(
            "Request word timing in addition to segment timing for cleaner speech-based subtitle breaks.",
          )}
          value={cfg.wordTimestamps}
          onChange={(wordTimestamps) => patchCfg({ wordTimestamps })}
        />

        {cfg.provider === "custom" && !chatMode && (
          <>
            <ToggleRow
              label={t("Endpoint supports /audio/translations")}
              sub={t(
                "Enable only if your custom server implements the OpenAI /audio/translations endpoint.",
              )}
              value={cfg.supportsTranslation}
              onChange={(supportsTranslation) =>
                patchCfg({
                  supportsTranslation,
                  translate: supportsTranslation ? cfg.translate : false,
                })
              }
            />
            {cfg.supportsTranslation && (
              <ToggleRow
                label={t("Translate speech to English")}
                sub={t("Send audio to /audio/translations instead of /audio/transcriptions.")}
                value={cfg.translate}
                onChange={(translate) => patchCfg({ translate })}
              />
            )}
          </>
        )}

        <SettingRow
          label={t("Spoken language (optional)")}
          desc={
            cfg.provider === "groq" || cfg.provider === "deepinfra"
              ? t(
                  "Base ISO code without region (for example en, ja, pt). Leave empty to auto-detect.",
                )
              : t("ISO language code (for example en, ja, pt-BR). Leave empty to auto-detect.")
          }
        >
          <input
            type="text"
            value={languageDraft}
            onChange={(e) => setLanguageDraft(e.target.value)}
            onBlur={() => patchCfg({ language: languageDraft.trim() })}
            onKeyDown={(e) => {
              if (e.key === "Enter") patchCfg({ language: languageDraft.trim() });
            }}
            placeholder={t("Auto-detect")}
            spellCheck={false}
            maxLength={20}
            className="h-10 w-[160px] rounded-[8px] border border-edge-soft bg-elevated px-3 text-[14.5px] text-ink outline-none transition-colors placeholder:text-ink-subtle/60 focus:border-edge focus:bg-raised"
          />
        </SettingRow>

        <SettingRow
          label={t("Vocabulary prompt (optional)")}
          desc={t(
            "Proper nouns, character names, or terminology hints sent to the model ({used}/{max} characters).",
            { used: promptDraft.length, max: 896 },
          )}
          wide
        >
          <textarea
            value={promptDraft}
            onChange={(e) => setPromptDraft(e.target.value.slice(0, 896))}
            onBlur={() => patchCfg({ prompt: promptDraft })}
            placeholder={t("Optional names, places, or domain terms…")}
            maxLength={896}
            className={TEXTAREA_CLS}
          />
        </SettingRow>

        {cfg.provider === "custom" && (
          <SettingRow
            label={t("Extra headers (JSON, X-* only)")}
            desc={t(
              "Optional JSON object with custom X-* headers (single-line, max 1024 chars). Authorization, Host, and Cookie are always blocked.",
            )}
            warn={headersError ?? undefined}
            wide
          >
            <textarea
              value={headersDraft}
              onChange={(e) => {
                setHeadersDraft(e.target.value);
                setHeadersError(null);
              }}
              onBlur={() => commitExtraHeaders(headersDraft)}
              placeholder='{"X-Custom-Header": "value"}'
              spellCheck={false}
              className={`${TEXTAREA_CLS} font-mono text-[13px]`}
            />
          </SettingRow>
        )}

        {!preflight.ok && (
          <div className="hset-row" data-span="">
            <div className="flex w-full items-start gap-2.5 rounded-[8px] border border-danger/35 bg-danger/10 px-3.5 py-3 text-[14px] leading-[20px] text-danger">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <span>{preflight.error}</span>
            </div>
          </div>
        )}

        <SettingRow
          label={t("Test with audio file")}
          desc={t(
            "Pick a short local audio clip (up to 2 MB) to verify your provider, key, model, and real timestamp output before using it on videos.",
          )}
          wide
        >
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <SButton
                variant="primary"
                onClick={() => void onTestAudio()}
                disabled={testingAudio}
              >
                {testingAudio ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <AudioLines size={16} />
                )}
                {testingAudio ? t("Testing audio…") : t("Test with audio file")}
              </SButton>
            </div>

            {testError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[8px] border border-danger/35 bg-danger/10 px-3.5 py-3 text-[14px] leading-[20px] text-danger"
              >
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span className="break-words">{testError}</span>
              </div>
            )}

            {testResult && (
              <div
                role="status"
                className="flex flex-col gap-2.5 rounded-[10px] border border-edge-soft bg-canvas/60 p-4 text-[14px]"
              >
                <div className="flex flex-wrap items-center gap-2 text-ink">
                  <Check size={16} className="text-success" />
                  <span className="font-semibold">{t("Transcription test succeeded")}</span>
                  <span className={BADGE_CLS}>{testResult.elapsedMs} ms</span>
                  <span className={BADGE_CLS}>{testResult.route}</span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 text-[13.5px] text-ink-muted sm:grid-cols-3">
                  <div>
                    <span className="text-ink-subtle">{t("Language")}: </span>
                    <span className="font-medium text-ink">
                      {testResult.detectedLanguage || t("Not reported")}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-subtle">{t("Segments")}: </span>
                    <span className="font-medium text-ink tabular-nums">
                      {testResult.segmentCount}
                    </span>
                  </div>
                  <div>
                    <span className="text-ink-subtle">{t("Timed words")}: </span>
                    <span className="font-medium text-ink tabular-nums">
                      {testResult.wordCount}
                    </span>
                  </div>
                </div>
                {testResult.sampleText && (
                  <p className="rounded-[6px] bg-elevated px-3 py-2 text-[13.5px] leading-[20px] text-ink">
                    “{testResult.sampleText}”
                  </p>
                )}
                {testResult.cuesPreview.length > 0 && (
                  <div className="flex flex-col gap-1 text-[12.5px] text-ink-subtle">
                    {testResult.cuesPreview.slice(0, 3).map((cue, index) => (
                      <div key={`${cue.start}-${cue.end}-${index}`} className="flex gap-2">
                        <span className="shrink-0 font-mono text-ink-muted">
                          [{formatCueTime(cue.start)} → {formatCueTime(cue.end)}]
                        </span>
                        <span className="truncate text-ink">{cue.text}</span>
                      </div>
                    ))}
                  </div>
                )}
                {testResult.warnings.length > 0 && (
                  <ul className="list-disc ps-5 text-[13px] text-ink-subtle">
                    {testResult.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </SettingRow>
      </Section>

      {/* 3. Subtitle Layout */}
      <Section
        title={t("Generated subtitle layout")}
        subtitle={t(
          "Control how generated transcripts are grouped into subtitle cues and wrapped into lines.",
        )}
      >
        <SettingRow
          label={t("Subtitle break style")}
          desc={t(
            "Speech pauses groups words naturally at pauses and punctuation. Word count splits strictly by word limit. Provider segments keeps the provider's original cues.",
          )}
        >
          <Segmented<AiSubtitlesCueBreaks>
            value={cfg.cueBreaks}
            onChange={(cueBreaks) => patchCfg({ cueBreaks })}
            options={[
              { value: "speech", label: "Speech pauses" },
              { value: "words", label: "Word count" },
              { value: "provider", label: "Provider segments" },
            ]}
          />
        </SettingRow>
        <SettingRow
          label={t("Words per subtitle cue")}
          desc={t("Maximum number of words in each subtitle cue (1–40).")}
        >
          <NumberField
            ariaLabel={t("Words per subtitle cue")}
            value={cfg.wordsPerLine}
            min={1}
            max={40}
            fallback={DEFAULT_AI_SUBTITLES_SETTINGS.wordsPerLine}
            onCommit={(wordsPerLine) => patchCfg({ wordsPerLine })}
          />
        </SettingRow>
        <SettingRow
          label={t("Maximum words per line")}
          desc={t(
            "Wrap cues onto a second line after this many words (0–40). Set to 0 to disable line wrapping.",
          )}
        >
          <NumberField
            ariaLabel={t("Maximum words per line")}
            value={cfg.maxLineLength}
            min={0}
            max={40}
            fallback={DEFAULT_AI_SUBTITLES_SETTINGS.maxLineLength}
            onCommit={(maxLineLength) => patchCfg({ maxLineLength })}
          />
        </SettingRow>
      </Section>

      {/* 4. Audio & Delivery (Advanced) */}
      <Section
        title={t("Audio & delivery")}
        subtitle={t(
          "Advanced audio splitting, upload format, concurrency, and timeout settings for Stage 2 video transcription.",
        )}
      >
        <div className="p-2">
          <Disclosure
            title={t("Advanced audio and delivery options")}
            summary={t(
              "Delivery mode, MP3/FLAC format per route profile, chunk duration, parallel requests, upload size limit, and timeout.",
            )}
            art={<SlidersHorizontal size={18} />}
          >
            <div className="harbor-settings-group">
              <SettingRow
                label={t("Subtitle delivery mode")}
                desc={t(
                  "Progressive shows subtitles chunk by chunk as they finish. Complete waits until the entire video is transcribed.",
                )}
              >
                <Segmented<AiSubtitlesDeliveryMode>
                  value={cfg.deliveryMode}
                  onChange={(deliveryMode) => patchCfg({ deliveryMode })}
                  options={[
                    { value: "progressive", label: "Progressive" },
                    { value: "complete", label: "Complete" },
                  ]}
                />
              </SettingRow>
              <ToggleRow
                label={t("Prioritize current playback position")}
                sub={t(
                  "When generating or resuming mid-video, transcribe from your current playback position to the end first, then automatically fill in any earlier missing parts.",
                )}
                value={cfg.prioritizeCurrentPosition}
                onChange={(prioritizeCurrentPosition) => patchCfg({ prioritizeCurrentPosition })}
              />

              <SettingRow
                label={t("Audio format for this route")}
                desc={
                  <>
                    {t(
                      "Saved independently for the current provider, endpoint, mode, model, and pin combination. Default is MP3.",
                    )}{" "}
                    {customFormatProfileCount > 0 && (
                      <span className="text-ink-subtle">
                        {t("({count} custom route profile(s) saved)", {
                          count: customFormatProfileCount,
                        })}
                      </span>
                    )}
                  </>
                }
              >
                <Segmented<AiSubtitlesAudioFormat>
                  value={currentAudioFormat}
                  onChange={(format) => {
                    if (!currentProfileKey) return;
                    patchCfg({
                      audioFormatProfiles: setAudioFormatForActiveProfile(cfg, format),
                    });
                  }}
                  options={[
                    { value: "mp3", label: "MP3 (smaller)" },
                    { value: "flac", label: "FLAC (lossless)" },
                  ]}
                />
              </SettingRow>

              <SettingRow
                label={t("Audio upload mode")}
                desc={t(
                  "Split into chunks is safer for long videos and enables progressive subtitles. Whole audio sends a single request when within the size limit.",
                )}
              >
                <Segmented<AiSubtitlesAudioMode>
                  value={cfg.audioMode}
                  onChange={(audioMode) => patchCfg({ audioMode })}
                  options={[
                    { value: "chunks", label: "Chunks" },
                    { value: "whole", label: "Whole audio" },
                  ]}
                />
              </SettingRow>

              <SettingRow
                label={t("Chunk duration (seconds)")}
                desc={t("Length of each audio part when sending in chunks (5–1200 seconds).")}
              >
                <NumberField
                  ariaLabel={t("Chunk duration (seconds)")}
                  value={cfg.chunkSeconds}
                  min={5}
                  max={1200}
                  fallback={DEFAULT_AI_SUBTITLES_SETTINGS.chunkSeconds}
                  onCommit={(chunkSeconds) => patchCfg({ chunkSeconds })}
                />
              </SettingRow>

              <SettingRow
                label={t("Parallel requests")}
                desc={t(
                  "Number of audio chunks transcribed at the same time (1–3). Keep at 1 to avoid rate limits.",
                )}
              >
                <NumberField
                  ariaLabel={t("Parallel requests")}
                  value={cfg.parallelRequests}
                  min={1}
                  max={3}
                  fallback={DEFAULT_AI_SUBTITLES_SETTINGS.parallelRequests}
                  onCommit={(parallelRequests) => patchCfg({ parallelRequests })}
                />
              </SettingRow>

              <SettingRow
                label={t("Maximum upload size (MB)")}
                desc={t("Hard limit per uploaded audio part (1–100 MB).")}
              >
                <NumberField
                  ariaLabel={t("Maximum upload size (MB)")}
                  value={cfg.maxUploadMb}
                  min={1}
                  max={100}
                  fallback={DEFAULT_AI_SUBTITLES_SETTINGS.maxUploadMb}
                  onCommit={(maxUploadMb) => patchCfg({ maxUploadMb })}
                />
              </SettingRow>

              <SettingRow
                label={t("Request timeout (seconds)")}
                desc={t(
                  "Maximum time to wait for a single transcription request (10–600 seconds). Timeouts are never retried automatically.",
                )}
              >
                <NumberField
                  ariaLabel={t("Request timeout (seconds)")}
                  value={cfg.timeoutSeconds}
                  min={10}
                  max={600}
                  fallback={DEFAULT_AI_SUBTITLES_SETTINGS.timeoutSeconds}
                  onCommit={(timeoutSeconds) => patchCfg({ timeoutSeconds })}
                />
              </SettingRow>

              <ToggleRow
                label={t("Auto-retry on rate limit (HTTP 429)")}
                sub={t(
                  "Automatically wait and retry only when the provider replies with HTTP 429 (rate limit). Never retries auth errors, timeouts, or network failures.",
                )}
                value={cfg.rateLimitAutoRetry}
                onChange={(rateLimitAutoRetry) => patchCfg({ rateLimitAutoRetry })}
              />

              <SettingRow
                label={t("Retry delay (seconds)")}
                desc={t(
                  "Default wait before retrying after HTTP 429 when the provider does not send a Retry-After time (5–300 seconds). Waits over 5 minutes stop immediately and keep partial progress.",
                )}
              >
                <NumberField
                  ariaLabel={t("Retry delay (seconds)")}
                  value={cfg.rateLimitRetryDelaySeconds}
                  min={5}
                  max={300}
                  fallback={DEFAULT_AI_SUBTITLES_SETTINGS.rateLimitRetryDelaySeconds}
                  onCommit={(rateLimitRetryDelaySeconds) =>
                    patchCfg({ rateLimitRetryDelaySeconds })
                  }
                />
              </SettingRow>

              <SettingRow
                label={t("Max retries per part")}
                desc={t(
                  "Maximum automatic retries per audio part on HTTP 429 before stopping and saving partial progress (1–10).",
                )}
              >
                <NumberField
                  ariaLabel={t("Max retries per part")}
                  value={cfg.rateLimitMaxRetries}
                  min={1}
                  max={10}
                  fallback={DEFAULT_AI_SUBTITLES_SETTINGS.rateLimitMaxRetries}
                  onCommit={(rateLimitMaxRetries) => patchCfg({ rateLimitMaxRetries })}
                />
              </SettingRow>
            </div>
          </Disclosure>
        </div>
      </Section>

      {/* 5. Save Folder & Cache */}
      <Section
        title={t("Save folder & cache")}
        subtitle={t(
          "Choose where generated subtitle files and reusable transcription cache are stored. Keeping the cache inside your save folder lets Google Drive Desktop or OneDrive sync it across computers.",
        )}
      >
        <SettingRow
          label={
            <span className="inline-flex min-w-0 flex-wrap items-center gap-2">
              <span className="min-w-0">{t("Subtitle save folder")}</span>
              <span className={BADGE_CLS}>
                {cfg.saveFolder ? t("Custom") : t("Default")}
              </span>
            </span>
          }
          desc={
            <span className="block break-all font-mono text-[14px] leading-[20px] text-ink">
              {storageInfo?.effectiveSaveFolder || cfg.saveFolder || t("Harbor app data folder")}
            </span>
          }
          warn={folderError ?? undefined}
        >
          <span className="flex flex-wrap items-center gap-2">
            <SButton onClick={() => void onPickSaveFolder()}>{t("Choose folder")}</SButton>
            {(storageInfo?.saveFolderExists || cfg.saveFolder) && (
              <SButton onClick={() => void onRevealSaveFolder()}>
                <FolderOpen size={15} />
                {t("Open")}
              </SButton>
            )}
            {cfg.saveFolder && (
              <SButton onClick={() => patchCfg({ saveFolder: "" })}>
                <RotateCcw size={15} />
                {t("Reset to default")}
              </SButton>
            )}
          </span>
        </SettingRow>

        <ToggleRow
          label={t("Store reusable cache in save folder")}
          sub={t(
            "Save the reusable AI transcription cache inside the folder above so cloud tools like Google Drive Desktop or OneDrive can sync it automatically.",
          )}
          value={cfg.storeCacheInSaveFolder}
          onChange={(storeCacheInSaveFolder) => patchCfg({ storeCacheInSaveFolder })}
        />

        <SettingRow
          label={t("Export subtitle format")}
          desc={t("File format used when saving generated subtitles to disk.")}
        >
          <Segmented<AiSubtitlesExportFormat>
            value={cfg.exportFormat}
            onChange={(exportFormat) => patchCfg({ exportFormat })}
            options={[
              { value: "srt", label: ".srt" },
              { value: "vtt", label: ".vtt" },
            ]}
          />
        </SettingRow>

        <ToggleRow
          label={t("Auto-save generated subtitles")}
          sub={t("Automatically write finished subtitles into the save folder above.")}
          value={cfg.autoSaveFile}
          onChange={(autoSaveFile) => patchCfg({ autoSaveFile })}
        />

        <ToggleRow
          label={t("Enable transcription cache")}
          sub={t(
            "Reuse previous transcriptions for the same video and model so you do not pay twice for the same audio.",
          )}
          value={cfg.cacheEnabled}
          onChange={(cacheEnabled) => patchCfg({ cacheEnabled })}
        />

        <SettingRow
          label={t("Cache status")}
          desc={
            <span className="flex flex-col gap-1">
              <span className="block break-all font-mono text-[13px] text-ink-muted">
                {storageInfo?.effectiveCacheFolder || t("Default internal cache folder")}
              </span>
              <span>
                {!storageInfo
                  ? t("Reading cache status…")
                  : storageInfo.cacheEntryCount === 0
                    ? t("Cache is empty · 0 B")
                    : storageInfo.partialCount > 0
                      ? t("{complete} complete, {partial} resumable · {size}", {
                          complete: storageInfo.completeCount,
                          partial: storageInfo.partialCount,
                          size: formatBytes(storageInfo.cacheSizeBytes),
                        })
                      : t("{complete} cached subtitle(s) · {size}", {
                          complete: storageInfo.completeCount,
                          size: formatBytes(storageInfo.cacheSizeBytes),
                        })}
              </span>
            </span>
          }
          warn={cacheError ?? undefined}
        >
          <SButton
            variant="danger"
            disabled={!storageInfo || storageInfo.cacheEntryCount === 0 || clearingCache}
            onClick={() => {
              setCacheError(null);
              setClearCacheOpen(true);
            }}
          >
            <Trash2 size={15} />
            {t("Clear cache")}
          </SButton>
        </SettingRow>
      </Section>

      {/* Confirmation modal for clearing internal AI subtitle cache */}
      <SettingsModal
        open={clearCacheOpen}
        onClose={() => {
          if (!clearingCache) setClearCacheOpen(false);
        }}
        title={t("Clear AI subtitle cache?")}
        sub={t(
          "This removes all cached complete and resumable AI transcriptions inside the cache folder.",
        )}
        actions={
          <>
            <ModalButton
              ghost
              onClick={() => {
                if (!clearingCache) setClearCacheOpen(false);
              }}
            >
              {t("Cancel")}
            </ModalButton>
            <ModalButton
              onClick={() => {
                if (!clearingCache) void onConfirmClearCache();
              }}
            >
              {clearingCache ? t("Clearing…") : t("Clear cache")}
            </ModalButton>
          </>
        }
      >
        <p className="text-[14.5px] leading-[22px] text-ink-muted">
          {t(
            "Exported .srt and .vtt files already saved in your subtitle save folder will not be deleted.",
          )}
        </p>
      </SettingsModal>

      {/* Confirmation modal for enabling global automatic AI subtitle generation */}
      <SettingsModal
        open={pendingAutoMode !== null}
        onClose={() => setPendingAutoMode(null)}
        title={t("Enable automatic AI subtitle generation?")}
        sub={t(
          "This setting can send audio to your configured API provider automatically when videos start playing.",
        )}
        actions={
          <>
            <ModalButton ghost onClick={() => setPendingAutoMode(null)}>
              {t("Cancel")}
            </ModalButton>
            <ModalButton
              onClick={() => {
                if (pendingAutoMode) patchCfg({ autoMode: pendingAutoMode });
                setPendingAutoMode(null);
              }}
            >
              {t("Enable automatic mode")}
            </ModalButton>
          </>
        }
      >
        <p className="text-[14.5px] leading-[22px] text-ink-muted">
          {pendingAutoMode === "always"
            ? t(
                "In Always mode, Harbor will request AI transcription even when subtitles already exist, which consumes API credits on every eligible video.",
              )
            : t(
                "In When missing mode, Harbor will request AI transcription whenever no matching subtitle is found, which consumes API credits automatically.",
              )}
        </p>
        <p className="text-[14px] leading-[20px] text-ink-subtle">
          {t(
            "Tip: You can keep the maximum video length limit enabled or leave Automatic generation set to Off to generate subtitles manually.",
          )}
        </p>
      </SettingsModal>
    </div>
  );
}

function NumberField({
  ariaLabel,
  value,
  min,
  max,
  fallback,
  onCommit,
}: {
  ariaLabel: string;
  value: number;
  min: number;
  max: number;
  fallback: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    const trimmed = draft.trim();
    const parsed = Math.round(Number(trimmed));
    if (!trimmed || !Number.isFinite(parsed)) {
      setDraft(String(fallback));
      onCommit(fallback);
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    setDraft(String(clamped));
    if (clamped !== value) onCommit(clamped);
  };

  return (
    <input
      type="number"
      aria-label={ariaLabel}
      min={min}
      max={max}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") commit();
      }}
      className={NARROW_INPUT_CLS}
    />
  );
}
