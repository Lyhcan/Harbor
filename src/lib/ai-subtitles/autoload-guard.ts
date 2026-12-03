import { useSyncExternalStore } from "react";
import {
  AI_SUBTITLE_URL_PREFIX,
  isAiSubtitleTrack,
} from "@/components/player/subtitle-menu/ai-subtitles-store";

export type AiPreferredLoadStatus = "idle" | "checking" | "applying" | "applied" | "none";

export type AiPreferredLoadState = {
  mediaUrl: string;
  status: AiPreferredLoadStatus;
  appliedTrackUrl: string | null;
};

let current: AiPreferredLoadState | null = null;
let cachedIdle: AiPreferredLoadState | null = null;
const listeners = new Set<() => void>();

export function publishAiPreferredLoadState(next: AiPreferredLoadState | null): void {
  if (
    current === next ||
    (current != null &&
      next != null &&
      current.mediaUrl === next.mediaUrl &&
      current.status === next.status &&
      current.appliedTrackUrl === next.appliedTrackUrl)
  ) {
    return;
  }
  current = next;
  listeners.forEach((listener) => listener());
}

export function getAiPreferredLoadState(mediaUrl: string): AiPreferredLoadState {
  if (current && current.mediaUrl === mediaUrl) {
    return current;
  }
  if (!cachedIdle || cachedIdle.mediaUrl !== mediaUrl) {
    cachedIdle = { mediaUrl, status: "idle", appliedTrackUrl: null };
  }
  return cachedIdle;
}

export function useAiPreferredLoadState(mediaUrl: string): AiPreferredLoadState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => getAiPreferredLoadState(mediaUrl),
    () => getAiPreferredLoadState(mediaUrl),
  );
}

export type AiPreferredAutoloadReadinessParams = {
  desktopMpv: boolean;
  enabled: boolean;
  cacheEnabled: boolean;
  preferCachedOnLoad: boolean;
  isLive: boolean;
  hasSubtitlePreselect: boolean;
  firstFrameReady: boolean;
  status: string;
  hasMpvInfo: boolean;
  durationSec: number;
  resolutionSettled: boolean;
  listingMatchesCurrentScopeAndAudio: boolean;
};

export function isReadyForPreferredAiAutoload(
  params: AiPreferredAutoloadReadinessParams,
): boolean {
  return (
    params.desktopMpv === true &&
    params.enabled === true &&
    params.cacheEnabled === true &&
    params.preferCachedOnLoad === true &&
    !params.isLive &&
    params.hasSubtitlePreselect === false &&
    params.firstFrameReady === true &&
    params.status !== "idle" &&
    params.status !== "loading" &&
    params.status !== "ended" &&
    params.status !== "error" &&
    params.hasMpvInfo === true &&
    Number.isFinite(params.durationSec) &&
    params.durationSec > 0 &&
    params.resolutionSettled === true &&
    params.listingMatchesCurrentScopeAndAudio === true
  );
}

export function shouldDeferAutoSubtitleToAi(params: {
  aiEnabled: boolean;
  aiCacheEnabled: boolean;
  preferCachedOnLoad: boolean;
  canAutoSelectSubtitle: boolean;
  aiLoadStatus: AiPreferredLoadStatus;
  appliedAiTrackUrl: string | null;
  currentSelectedTrack: { originalUrl?: string; url?: string; provider?: string } | null;
  subtitleTracks: ReadonlyArray<{
    originalUrl?: string;
    url?: string;
    provider?: string;
    selected?: boolean;
  }>;
}): boolean {
  if (!params.aiEnabled || !params.aiCacheEnabled || !params.preferCachedOnLoad) {
    return false;
  }
  if (!params.canAutoSelectSubtitle) {
    return false;
  }
  if (params.aiLoadStatus === "checking" || params.aiLoadStatus === "applying") {
    return true;
  }
  if (params.aiLoadStatus === "applied") {
    if (params.currentSelectedTrack && isAiSubtitleTrack(params.currentSelectedTrack)) {
      return true;
    }
    if (
      params.appliedAiTrackUrl != null &&
      !params.subtitleTracks.some(
        (t) => t.originalUrl === params.appliedAiTrackUrl || t.url === params.appliedAiTrackUrl,
      )
    ) {
      return true;
    }
  }
  return false;
}

export function isAiRememberedPlaybackChoice(
  choice: { provider?: string; source?: string } | null | undefined,
): boolean {
  if (!choice) return false;
  if (choice.provider === "AI") return true;
  return (
    typeof choice.source === "string" &&
    (choice.source.startsWith(AI_SUBTITLE_URL_PREFIX) || choice.source.startsWith("ai-subtitle://"))
  );
}
