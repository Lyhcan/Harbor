import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { isLinuxDesktop, isMacDesktop, isWeb, isWindowsDesktop } from "@/lib/platform";
import type { Settings } from "@/lib/settings/types";
import type { MergedTranscript, TimedEntry } from "./formats";
import {
  DEFAULT_AI_SUBTITLES_SETTINGS,
  sanitizeAiSubtitlesSettings,
  type AiSubtitlesAudioFormat,
  type AiSubtitlesExportFormat,
  type AiSubtitlesProvider,
  type AiSubtitlesSettings,
} from "./settings";

export function aiSubtitlesAvailable(): boolean {
  return !isWeb() && (isWindowsDesktop() || isLinuxDesktop() || isMacDesktop());
}

export function getAiSubtitlesConfig(settings: Pick<Settings, "aiSubtitles">): AiSubtitlesSettings {
  return sanitizeAiSubtitlesSettings(settings.aiSubtitles ?? DEFAULT_AI_SUBTITLES_SETTINGS);
}

export type AiSubtitlesModelOption = {
  id: string;
  name?: string | null;
};

export type AiSubtitlesModelDiscoveryResult = {
  provider: AiSubtitlesProvider;
  models: AiSubtitlesModelOption[];
};

export type AiSubtitlesCuePreview = TimedEntry;

export type AiSubtitlesAudioTestResult = {
  elapsedMs: number;
  provider: AiSubtitlesProvider;
  model: string;
  route: string;
  detectedLanguage: string | null;
  segmentCount: number;
  wordCount: number;
  sampleText: string;
  cuesPreview: AiSubtitlesCuePreview[];
  warnings: string[];
};

export type AiSubtitlesStorageInfo = {
  defaultSaveFolder: string;
  effectiveSaveFolder: string;
  usingCustomSaveFolder: boolean;
  effectiveCacheFolder: string;
  cacheInSaveFolder: boolean;
  saveFolderExists: boolean;
  cacheFolderExists: boolean;
  cacheEntryCount: number;
  completeCount: number;
  partialCount: number;
  cacheSizeBytes: number;
};

export type ActiveMpvMediaInfo = {
  isLive: boolean;
  durationSec: number | null;
  isLocalFile: boolean;
  localFileSize: number | null;
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
};

export type AiSubtitlesMediaIdentityInput = {
  episodeKey: string;
  imdbEpisodeKey: string | null;
  releaseFingerprint: string;
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
  mediaTitle: string;
  season: number | null;
  episode: number | null;
};

export type CachedTrackSummary = {
  key: string;
  isPartial: boolean;
  exactRelease: boolean;
  matchesActiveAudio: boolean;
  matchesActiveKey: boolean;
  completedChunks: number;
  totalChunks: number;
  percent: number;
  language: string | null;
  model: string;
  provider: AiSubtitlesProvider;
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
  mediaTitle: string;
  season: number | null;
  episode: number | null;
  updatedAt: number;
};

export type AiSubtitlesMediaCacheListing = {
  activeCacheKey: string | null;
  tracks: CachedTrackSummary[];
};

export type LoadedCachedTranscript = {
  key: string;
  isPartial: boolean;
  completedChunks: number;
  totalChunks: number;
  percent: number;
  language: string | null;
  model: string;
  provider: AiSubtitlesProvider;
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
  mediaTitle: string;
  season: number | null;
  episode: number | null;
  transcript: MergedTranscript;
};

export type WriteFormattedSubtitleResult = {
  renderedPath: string;
  savedPath: string | null;
};

export type AiSubtitlesJobStage =
  | "extracting"
  | "transcribing"
  | "rate_limited"
  | "formatting"
  | "ready"
  | "cancelled"
  | "error";

export type AiSubtitlesJobProgress = {
  jobId: string;
  scopeKey: string;
  cacheKey: string;
  stage: AiSubtitlesJobStage;
  completedChunks: number;
  totalChunks: number;
  resumedChunks: number;
  resumingFromPartial: boolean;
  percent: number;
  audioFormat: AiSubtitlesAudioFormat | null;
  message: string;
  error: string | null;
  retryWaitSeconds?: number | null;
  retryPart?: number | null;
  retryAttempt?: number | null;
  retryMaxAttempts?: number | null;
};

export type AiSubtitlesGenerateResult = {
  cacheKey: string;
  fromCache: boolean;
  resumedChunks: number;
  totalChunks: number;
  language: string | null;
  model: string;
  provider: AiSubtitlesProvider;
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
  mediaTitle: string;
  season: number | null;
  episode: number | null;
  transcript: MergedTranscript;
};

export type AiSubtitlesPartialReadyEvent = {
  jobId: string;
  scopeKey: string;
  cacheKey: string;
  contiguousChunks: number;
  completedChunks: number;
  totalChunks: number;
  percent: number;
  coveredRanges?: Array<[number, number]>;
  language: string | null;
  model: string;
  provider: AiSubtitlesProvider;
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
  mediaTitle: string;
  season: number | null;
  episode: number | null;
  transcript: MergedTranscript;
};

export async function discoverAiSubtitlesModels(
  config: AiSubtitlesSettings,
): Promise<AiSubtitlesModelDiscoveryResult> {
  return invoke<AiSubtitlesModelDiscoveryResult>("ai_subtitles_discover_models", {
    config: sanitizeAiSubtitlesSettings(config),
  });
}

export async function testAiSubtitlesAudio(
  config: AiSubtitlesSettings,
  audioPath: string,
): Promise<AiSubtitlesAudioTestResult> {
  return invoke<AiSubtitlesAudioTestResult>("ai_subtitles_test_audio", {
    config: sanitizeAiSubtitlesSettings(config),
    audioPath,
  });
}

export async function getAiSubtitlesStorageInfo(
  config: AiSubtitlesSettings,
): Promise<AiSubtitlesStorageInfo> {
  return invoke<AiSubtitlesStorageInfo>("ai_subtitles_storage_info", {
    config: sanitizeAiSubtitlesSettings(config),
  });
}

export async function clearAiSubtitlesCache(
  config: AiSubtitlesSettings,
): Promise<AiSubtitlesStorageInfo> {
  return invoke<AiSubtitlesStorageInfo>("ai_subtitles_clear_cache", {
    config: sanitizeAiSubtitlesSettings(config),
  });
}

export async function getAiSubtitlesActiveMediaInfo(): Promise<ActiveMpvMediaInfo | null> {
  if (!aiSubtitlesAvailable()) return null;
  return invoke<ActiveMpvMediaInfo>("ai_subtitles_active_media_info");
}

export async function listAiSubtitlesForMedia(
  config: AiSubtitlesSettings,
  identity: AiSubtitlesMediaIdentityInput,
): Promise<AiSubtitlesMediaCacheListing> {
  if (!aiSubtitlesAvailable()) {
    return { activeCacheKey: null, tracks: [] };
  }
  return invoke<AiSubtitlesMediaCacheListing>("ai_subtitles_list_for_media", {
    config: sanitizeAiSubtitlesSettings(config),
    identity,
  });
}

export async function getAiSubtitlesTranscript(
  config: AiSubtitlesSettings,
  cacheKey: string,
  isPartial: boolean,
): Promise<LoadedCachedTranscript> {
  return invoke<LoadedCachedTranscript>("ai_subtitles_get_transcript", {
    config: sanitizeAiSubtitlesSettings(config),
    cacheKey,
    isPartial,
  });
}

export async function writeAiSubtitlesFormattedFile(params: {
  config: AiSubtitlesSettings;
  cacheKey: string;
  isPartial: boolean;
  format: AiSubtitlesExportFormat;
  content: string;
  mediaTitle: string;
  season: number | null;
  episode: number | null;
  language: string | null;
  model: string;
  audioTrackLabel: string;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
}): Promise<WriteFormattedSubtitleResult> {
  return invoke<WriteFormattedSubtitleResult>("ai_subtitles_write_formatted_subtitle", {
    req: {
      ...params,
      config: sanitizeAiSubtitlesSettings(params.config),
    },
  });
}

export async function startAiSubtitlesJob(params: {
  jobId: string;
  scopeKey: string;
  config: AiSubtitlesSettings;
  identity: AiSubtitlesMediaIdentityInput;
  headers?: Record<string, string>;
  ignoreCache: boolean;
  startPositionSec?: number;
}): Promise<AiSubtitlesGenerateResult> {
  return invoke<AiSubtitlesGenerateResult>("ai_subtitles_start_job", {
    req: {
      jobId: params.jobId,
      scopeKey: params.scopeKey,
      config: sanitizeAiSubtitlesSettings(params.config),
      identity: params.identity,
      headers: params.headers ?? null,
      ignoreCache: params.ignoreCache,
      startPositionSec:
        typeof params.startPositionSec === "number" && Number.isFinite(params.startPositionSec)
          ? Math.max(0, params.startPositionSec)
          : null,
    },
  });
}

export async function cancelAiSubtitlesJob(scopeKey?: string): Promise<void> {
  if (!aiSubtitlesAvailable()) return;
  await invoke("ai_subtitles_cancel_job", {
    scopeKey: scopeKey ?? null,
  }).catch(() => {});
}

export async function openAiSubtitlesSaveFolder(config: AiSubtitlesSettings): Promise<void> {
  if (!aiSubtitlesAvailable()) return;
  await invoke("ai_subtitles_open_save_folder", {
    config: sanitizeAiSubtitlesSettings(config),
  });
}

export function listenAiSubtitlesProgress(
  handler: (progress: AiSubtitlesJobProgress) => void,
): Promise<UnlistenFn> {
  if (!aiSubtitlesAvailable()) {
    return Promise.resolve(() => {});
  }
  return listen<AiSubtitlesJobProgress>("ai-subtitles://progress", (event) => {
    handler(event.payload);
  });
}

export function listenAiSubtitlesPartialReady(
  handler: (event: AiSubtitlesPartialReadyEvent) => void,
): Promise<UnlistenFn> {
  if (!aiSubtitlesAvailable()) {
    return Promise.resolve(() => {});
  }
  return listen<AiSubtitlesPartialReadyEvent>("ai-subtitles://partial-ready", (event) => {
    handler(event.payload);
  });
}
