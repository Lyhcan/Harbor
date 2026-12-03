import { invoke } from "@tauri-apps/api/core";
import { isLinuxDesktop, isMacDesktop, isWeb, isWindowsDesktop } from "@/lib/platform";
import type { Settings } from "@/lib/settings/types";
import {
  DEFAULT_AI_SUBTITLES_SETTINGS,
  sanitizeAiSubtitlesSettings,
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

export type AiSubtitlesCuePreview = {
  start: number;
  end: number;
  text: string;
};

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
  cacheSizeBytes: number;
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
