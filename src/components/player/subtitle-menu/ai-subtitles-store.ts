import { useSyncExternalStore } from "react";
import type {
  AiAutomationRuleSource,
  AiEffectiveAutoMode,
} from "@/lib/ai-subtitles/automation";
import type { AiSubtitlesJobProgress, CachedTrackSummary } from "@/lib/ai-subtitles/client";
import type {
  AiSubtitlesAutoMode,
  AiSubtitlesCueBreaks,
  AiSubtitlesProgressStyle,
  AiSubtitlesProgressVisibility,
  AiSubtitlesProvider,
  AiSubtitlesSeriesMode,
} from "@/lib/ai-subtitles/settings";
import type { TrackInfo } from "@/lib/player/bridge";

export const AI_SUBTITLE_URL_PREFIX = "ai-subtitles://";

export function aiSubtitleOriginalUrl(cacheKey: string): string {
  return `${AI_SUBTITLE_URL_PREFIX}${cacheKey}`;
}

export function aiSubtitleCacheKeyFromTrack(
  track: Pick<TrackInfo, "originalUrl" | "url"> | null | undefined,
): string | null {
  const source = track?.originalUrl ?? track?.url ?? "";
  if (!source.startsWith(AI_SUBTITLE_URL_PREFIX)) return null;
  const key = source.slice(AI_SUBTITLE_URL_PREFIX.length).trim();
  return key || null;
}

export function isAiSubtitleTrack(
  track: Pick<TrackInfo, "originalUrl" | "url"> | null | undefined,
): boolean {
  return aiSubtitleCacheKeyFromTrack(track) !== null;
}

export type AiSubtitlesMenuTrack = CachedTrackSummary & {
  injectedUrl: string;
};

export type AiSubtitlesReadyBanner = {
  message: string;
  at: number;
};

export type AiSubtitlesMenuState = {
  enabled: boolean;
  available: boolean;
  showPlayerButton: boolean;
  progressIndicatorStyle: AiSubtitlesProgressStyle;
  progressIndicatorVisibility: AiSubtitlesProgressVisibility;
  progressIndicatorOpacity: number;
  isLive: boolean;
  provider: AiSubtitlesProvider;
  providerName: string;
  model: string;
  cueBreaks: AiSubtitlesCueBreaks;
  missingKeyProvider: string | null;
  preflightError: string | null;
  audioTrackLabel: string;
  hasMultipleAudioTracks: boolean;
  activeCacheKey: string | null;
  tracks: AiSubtitlesMenuTrack[];
  job: AiSubtitlesJobProgress | null;
  readyBanner: AiSubtitlesReadyBanner | null;
  activeAiTrackId: string | null;
  activeAiTrackVisible: boolean;
  hasReadyTrack: boolean;
  canResumePartial: boolean;
  seriesKey: string | null;
  seriesTitle: string | null;
  seriesMode: AiSubtitlesSeriesMode;
  globalAutoMode: AiSubtitlesAutoMode;
  sessionAutoActive: boolean;
  canUseSessionAuto: boolean;
  effectiveAutoMode: AiEffectiveAutoMode;
  effectiveAutoSource: AiAutomationRuleSource;
  autoStatusText: string | null;
  longVideoPrompt: {
    durationMinutes: number;
    limitMinutes: number;
    canResume: boolean;
  } | null;
};

export type AiSubtitlesToggleOutcome = "started" | "toggled-on" | "toggled-off" | "busy" | "blocked";

export type AiSubtitlesActions = {
  generate: () => void;
  regenerate: () => void;
  cancel: () => void;
  selectTrack: (cacheKey: string, isPartial: boolean, secondary: boolean) => void;
  dismissError: () => void;
  toggleOrGenerate: () => AiSubtitlesToggleOutcome;
  setCueBreaks: (mode: AiSubtitlesCueBreaks) => void;
  setSeriesMode: (mode: AiSubtitlesSeriesMode) => void;
  setSessionAuto: (enabled: boolean) => void;
  confirmLongVideo: () => void;
  dismissLongVideo: () => void;
  openSaveFolder: () => void;
  openSettings: () => void;
  dismissReadyBanner: () => void;
};

export type AiSubtitlesHandle = {
  state: AiSubtitlesMenuState;
  actions: AiSubtitlesActions;
};

let current: AiSubtitlesHandle | null = null;
const listeners = new Set<() => void>();

export function publishAiSubtitlesHandle(handle: AiSubtitlesHandle | null): void {
  if (current === handle) return;
  current = handle;
  listeners.forEach((l) => l());
}

export function getAiSubtitlesHandle(): AiSubtitlesHandle | null {
  return current;
}

export function useAiSubtitlesHandle(): AiSubtitlesHandle | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => null,
  );
}
