import { aiSubtitleCacheKeyFromTrack, isAiSubtitleTrack } from "@/components/player/subtitle-menu/ai-subtitles-store";
import type { TrackInfo } from "@/lib/player/bridge";
import { langScore } from "@/lib/subtitles/language";
import type { CachedTrackSummary } from "./client";
import type { AiSubtitlesAutoMode, AiSubtitlesSeriesMode } from "./settings";

export const SUBTITLE_SETTLE_TIMEOUT_MS = 12_000;

export type AiAutomationRuleSource = "series" | "session" | "global" | "none";
export type AiEffectiveAutoMode = "off" | "missing" | "always" | "never";

export type AiAutomationDecision =
  | {
      action: "none";
      reason:
        | "disabled"
        | "not-desktop"
        | "live"
        | "invalid-config"
        | "mode-off"
        | "series-never"
        | "job-running"
        | "suppressed"
        | "no-duration";
    }
  | { action: "load-cache" }
  | { action: "wait-delay" }
  | { action: "wait-subtitles" }
  | { action: "skip-subtitle-available" }
  | {
      action: "confirm-long-video";
      durationMinutes: number;
      limitMinutes: number;
      canResume: boolean;
    }
  | { action: "resume" }
  | { action: "generate" };

const FORCED_OR_SIGNS_PATTERNS: ReadonlyArray<RegExp> = [
  /\bforced\b/i,
  /\bfor[cç]ad[oa]s?\b/i,
  /\bsigns?\s*(?:&|and|\+|\/)\s*songs?\b/i,
  /\bsongs?\s*(?:&|and|\+|\/)\s*signs?\b/i,
  /\bsigns?\s*only\b/i,
  /\bonly\s*signs?\b/i,
  /\bsongs?\s*only\b/i,
  /\bonly\s*songs?\b/i,
  /\bnon[- ]?dialogue\b/i,
  /\bcaptions?\s*only\b/i,
  /\bplacas\b/i,
  /[\[(]\s*signs?\s*[\])]/i,
];

export function isForcedOrSignsTrack(
  track: Pick<TrackInfo, "forced" | "foreignOnly" | "title" | "label">,
): boolean {
  if (track.forced === true || track.foreignOnly === true) {
    return true;
  }
  const text = `${track.title ?? ""} ${track.label ?? ""}`.trim();
  if (!text) return false;
  return FORCED_OR_SIGNS_PATTERNS.some((pattern) => pattern.test(text));
}

export function isUsableDialogueSubtitleTrack(
  track: TrackInfo,
  preferredSubLangs: ReadonlyArray<string>,
  listingTracks?: ReadonlyArray<CachedTrackSummary>,
): boolean {
  if (isForcedOrSignsTrack(track)) {
    return false;
  }
  if (
    track.timingStatus === "different-cut" ||
    track.timingStatus === "invalid" ||
    track.matchConfidence === "incompatible"
  ) {
    return false;
  }

  if (isAiSubtitleTrack(track)) {
    const cacheKey = aiSubtitleCacheKeyFromTrack(track);
    if (cacheKey && listingTracks) {
      const entry = listingTracks.find((item) => item.key === cacheKey);
      if (entry) {
        return !entry.isPartial && entry.exactRelease && entry.matchesActiveAudio;
      }
    }
    return track.autoSelectionEligible === true;
  }

  if (track.selected === true) {
    return true;
  }

  if (preferredSubLangs.length === 0) {
    return false;
  }
  return langScore(track.lang ?? "", [...preferredSubLangs]) >= 0;
}

export function hasAvailableDialogueSubtitle(
  tracks: ReadonlyArray<TrackInfo>,
  preferredSubLangs: ReadonlyArray<string>,
  listingTracks?: ReadonlyArray<CachedTrackSummary>,
): boolean {
  return tracks.some((track) =>
    isUsableDialogueSubtitleTrack(track, preferredSubLangs, listingTracks),
  );
}

export function resolveEffectiveAutomation(params: {
  seriesMode: AiSubtitlesSeriesMode;
  sessionActive: boolean;
  globalAutoMode: AiSubtitlesAutoMode;
}): { mode: AiEffectiveAutoMode; source: AiAutomationRuleSource } {
  if (params.seriesMode !== "inherit") {
    return { mode: params.seriesMode, source: "series" };
  }
  if (params.sessionActive) {
    return { mode: "always", source: "session" };
  }
  if (params.globalAutoMode !== "off") {
    return { mode: params.globalAutoMode, source: "global" };
  }
  return { mode: "off", source: "none" };
}

export function resolveSmartMenuAutomationUi(params: {
  canUseSession: boolean;
  seriesMode: AiSubtitlesSeriesMode;
  sessionActive: boolean;
  globalAutoMode: AiSubtitlesAutoMode;
}): {
  showSessionToggle: boolean;
  statusBadge: { mode: AiEffectiveAutoMode; source: AiAutomationRuleSource } | null;
} {
  const effective = resolveEffectiveAutomation(params);
  const showSessionToggle =
    params.canUseSession &&
    params.seriesMode === "inherit" &&
    params.globalAutoMode === "off";
  const statusBadge =
    !showSessionToggle && effective.mode !== "off" ? effective : null;
  return { showSessionToggle, statusBadge };
}

export function formatAutomationBadgeKey(badge: {
  mode: AiEffectiveAutoMode;
  source: AiAutomationRuleSource;
}): string {
  if (badge.source === "series") {
    if (badge.mode === "always") return "Auto: Always (series rule)";
    if (badge.mode === "missing") return "Auto: When missing (series rule)";
    return "Auto: Never (series rule)";
  }
  if (badge.source === "global") {
    return badge.mode === "always"
      ? "Auto: Always (global)"
      : "Auto: When missing (global)";
  }
  return "Auto: On for this session";
}

export function evaluateAutomationDecision(params: {
  enabled: boolean;
  desktopMpv: boolean;
  isLive: boolean;
  hasValidConfig: boolean;
  durationSec: number;
  preferCachedOnLoad: boolean;
  hasExactCompleteCache: boolean;
  hasResumablePartialCache: boolean;
  seriesMode: AiSubtitlesSeriesMode;
  sessionActive: boolean;
  globalAutoMode: AiSubtitlesAutoMode;
  isJobRunning: boolean;
  suppressedForCurrentPlay: boolean;
  bypassDelay?: boolean;
  delayElapsed: boolean;
  subtitlesSettled: boolean;
  hasDialogueSubtitle: boolean;
  autoMaxDurationMinutes: number;
}): AiAutomationDecision {
  if (!params.enabled) {
    return { action: "none", reason: "disabled" };
  }
  if (!params.desktopMpv) {
    return { action: "none", reason: "not-desktop" };
  }
  if (params.isLive) {
    return { action: "none", reason: "live" };
  }
  if (!params.hasValidConfig) {
    return { action: "none", reason: "invalid-config" };
  }
  if (!Number.isFinite(params.durationSec) || params.durationSec <= 0) {
    return { action: "none", reason: "no-duration" };
  }

  const effective = resolveEffectiveAutomation({
    seriesMode: params.seriesMode,
    sessionActive: params.sessionActive,
    globalAutoMode: params.globalAutoMode,
  });

  if (params.hasExactCompleteCache) {
    if (
      params.preferCachedOnLoad ||
      effective.mode === "always" ||
      effective.mode === "missing"
    ) {
      return { action: "load-cache" };
    }
    return { action: "none", reason: "mode-off" };
  }

  if (effective.mode === "never") {
    return { action: "none", reason: "series-never" };
  }
  if (effective.mode === "off") {
    return { action: "none", reason: "mode-off" };
  }
  if (params.isJobRunning) {
    return { action: "none", reason: "job-running" };
  }
  if (params.suppressedForCurrentPlay) {
    return { action: "none", reason: "suppressed" };
  }

  if (!params.bypassDelay && !params.delayElapsed) {
    return { action: "wait-delay" };
  }

  if (effective.mode === "missing") {
    if (!params.subtitlesSettled) {
      return { action: "wait-subtitles" };
    }
    if (params.hasDialogueSubtitle) {
      return { action: "skip-subtitle-available" };
    }
  }

  if (
    params.autoMaxDurationMinutes > 0 &&
    params.durationSec > params.autoMaxDurationMinutes * 60
  ) {
    return {
      action: "confirm-long-video",
      durationMinutes: Math.max(1, Math.round(params.durationSec / 60)),
      limitMinutes: params.autoMaxDurationMinutes,
      canResume: params.hasResumablePartialCache,
    };
  }

  return params.hasResumablePartialCache
    ? { action: "resume" }
    : { action: "generate" };
}

export type PlaybackDelayTickInput = {
  isPlaying: boolean;
  firstFrameReady: boolean;
  buffering: boolean;
  hasValidDuration: boolean;
};

export type PlaybackDelayTracker = {
  setDelaySeconds: (seconds: number) => void;
  tick: (deltaMs: number, state: PlaybackDelayTickInput) => boolean;
  onAudioTrackChanged: (audioTrackKey: string) => void;
  cancel: () => void;
  reset: () => void;
  isDone: () => boolean;
  isCancelled: () => boolean;
  remainingSeconds: () => number;
  getPlayedMs: () => number;
};

export function createPlaybackDelayTracker(initialDelaySeconds: number): PlaybackDelayTracker {
  let targetMs = Math.max(0, Math.round(initialDelaySeconds)) * 1000;
  let playedMs = 0;
  let cancelled = false;
  let lastAudioKey: string | null = null;

  const isDone = () => !cancelled && playedMs >= targetMs;

  return {
    setDelaySeconds(seconds: number) {
      targetMs = Math.max(0, Math.round(seconds)) * 1000;
    },
    tick(deltaMs: number, state: PlaybackDelayTickInput): boolean {
      if (cancelled) return false;
      if (
        state.isPlaying &&
        state.firstFrameReady &&
        !state.buffering &&
        state.hasValidDuration &&
        deltaMs > 0
      ) {
        playedMs = Math.min(targetMs, playedMs + deltaMs);
      }
      return isDone();
    },
    onAudioTrackChanged(audioTrackKey: string) {
      if (lastAudioKey === null) {
        lastAudioKey = audioTrackKey;
        return;
      }
      if (lastAudioKey !== audioTrackKey) {
        lastAudioKey = audioTrackKey;
        playedMs = 0;
        cancelled = false;
      }
    },
    cancel() {
      cancelled = true;
    },
    reset() {
      playedMs = 0;
      cancelled = false;
    },
    isDone,
    isCancelled() {
      return cancelled;
    },
    remainingSeconds() {
      if (cancelled) return 0;
      return Math.max(0, Math.ceil((targetMs - playedMs) / 1000));
    },
    getPlayedMs() {
      return playedMs;
    },
  };
}
