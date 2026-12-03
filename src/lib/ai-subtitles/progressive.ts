export type DeferredPushResult = "applied" | "deferred";

export type DeferredSubtitleUpdater<T> = {
  push: (payload: T) => Promise<DeferredPushResult>;
  flush: () => Promise<void>;
  clear: () => void;
  hasPending: () => boolean;
};

/**
 * Serializes subtitle track updates and defers visual swaps/reloads while the user
 * has the Yomitan dictionary popup or keyboard Word lookup mode active.
 */
export function createDeferredSubtitleUpdater<T>(
  isBlocked: () => boolean,
  apply: (payload: T) => void | Promise<void>,
): DeferredSubtitleUpdater<T> {
  let pending: { value: T } | null = null;
  let queue: Promise<void> = Promise.resolve();
  let generation = 0;

  const enqueue = (fn: () => Promise<void>): Promise<void> => {
    const next = queue.then(fn, fn);
    queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };

  const runApply = (payload: T, expectedGen: number): Promise<void> =>
    enqueue(async () => {
      if (expectedGen !== generation) return;
      if (isBlocked()) {
        // Lookup opened while an earlier task was in flight; re-defer the latest payload.
        pending = { value: payload };
        return;
      }
      await apply(payload);
    });

  return {
    async push(payload: T): Promise<DeferredPushResult> {
      if (isBlocked()) {
        pending = { value: payload };
        return "deferred";
      }
      pending = null;
      await runApply(payload, generation);
      return "applied";
    },
    async flush(): Promise<void> {
      if (isBlocked() || !pending) return;
      const next = pending.value;
      pending = null;
      await runApply(next, generation);
    },
    clear(): void {
      generation += 1;
      pending = null;
    },
    hasPending(): boolean {
      return pending !== null;
    },
  };
}

export type TrackSnapshotLike = {
  selected: boolean;
  secondary?: boolean;
  externalFilename?: string;
};

export type ProgressiveTrackPlan = {
  select: boolean;
  secondary: boolean;
  unhideSubs: boolean;
  forceReplace: boolean;
  canReloadInPlace: boolean;
};

function normalizeTrackPath(path: string | undefined | null): string {
  return (path ?? "").replace(/\\/g, "/");
}

/**
 * Decides how a progressive chunk update or final 100% completion updates mpv
 * without stealing focus if the user switched away or hid subtitles.
 */
export function resolveProgressiveTrackState(params: {
  existingTrack: TrackSnapshotLike | undefined;
  autoActivateTrack: boolean;
  subsHidden: boolean;
  renderedPath: string;
}): ProgressiveTrackPlan {
  const { existingTrack, autoActivateTrack, subsHidden, renderedPath } = params;
  if (!existingTrack) {
    return {
      select: autoActivateTrack,
      secondary: false,
      unhideSubs: autoActivateTrack,
      forceReplace: false,
      canReloadInPlace: false,
    };
  }
  const wasPrimary = existingTrack.selected;
  const wasSecondary = existingTrack.secondary === true;
  const sameRenderedFile =
    normalizeTrackPath(existingTrack.externalFilename) !== "" &&
    normalizeTrackPath(existingTrack.externalFilename) === normalizeTrackPath(renderedPath);

  return {
    select: wasPrimary,
    secondary: wasSecondary,
    unhideSubs: wasPrimary && !subsHidden,
    forceReplace: wasSecondary && !sameRenderedFile,
    canReloadInPlace: sameRenderedFile,
  };
}

export type AiQuickToggleDecision =
  | { kind: "open-menu" }
  | { kind: "noop" }
  | { kind: "blocked"; reason: string }
  | { kind: "turn-off" }
  | { kind: "turn-on" }
  | { kind: "generate" };

export type AiRegenerateDecision =
  | { kind: "noop" }
  | { kind: "blocked"; reason: string }
  | { kind: "regenerate" };

export function resolveAiQuickToggleAction(params: {
  source: "button" | "hotkey";
  isRunning: boolean;
  blockedReason: string | null;
  hasReadyTrack: boolean;
  activeAiTrackVisible: boolean;
}): AiQuickToggleDecision {
  if (params.isRunning) {
    return params.source === "button" ? { kind: "open-menu" } : { kind: "noop" };
  }
  if (params.blockedReason) {
    return { kind: "blocked", reason: params.blockedReason };
  }
  if (params.hasReadyTrack) {
    return params.activeAiTrackVisible ? { kind: "turn-off" } : { kind: "turn-on" };
  }
  return { kind: "generate" };
}

export function resolveAiRegenerateAction(params: {
  isRunning: boolean;
  blockedReason: string | null;
}): AiRegenerateDecision {
  if (params.isRunning) {
    return { kind: "noop" };
  }
  if (params.blockedReason) {
    return { kind: "blocked", reason: params.blockedReason };
  }
  return { kind: "regenerate" };
}

export function shouldRestoreCompleteTrackAfterRegenerateCancel(params: {
  ignoreCache: boolean;
  hadCompleteBefore: boolean;
  partialApplied: boolean;
}): boolean {
  return params.ignoreCache && params.hadCompleteBefore && params.partialApplied;
}

export type SubtitleTimeRange = readonly [number, number];

export const PROGRESSIVE_FRONTIER_SEC = 10;
export const PROGRESSIVE_COALESCE_MS = 350;
export const PROGRESSIVE_MAX_DEFER_MS = 3500;
export const PROGRESSIVE_BACKFILL_MARGIN_SEC = 5;

export function mergeTimeRanges(ranges: readonly SubtitleTimeRange[]): SubtitleTimeRange[] {
  const valid = ranges
    .filter(([start, end]) => Number.isFinite(start) && Number.isFinite(end) && end > start)
    .map(([start, end]) => [Math.max(0, start), Math.max(0, end)] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  if (valid.length === 0) return [];
  const merged: [number, number][] = [valid[0]];
  for (let i = 1; i < valid.length; i += 1) {
    const [start, end] = valid[i];
    const last = merged[merged.length - 1];
    if (start <= last[1] + 0.05) {
      if (end > last[1]) last[1] = end;
    } else {
      merged.push([start, end]);
    }
  }
  return merged;
}

export function coveredAheadSec(
  ranges: readonly SubtitleTimeRange[],
  effectivePosSec: number,
): number {
  if (!Number.isFinite(effectivePosSec) || ranges.length === 0) return 0;
  let best = 0;
  for (const [start, end] of mergeTimeRanges(ranges)) {
    if (effectivePosSec >= start - 0.5 && effectivePosSec <= end) {
      const ahead = Math.max(0, end - effectivePosSec);
      if (ahead > best) best = ahead;
    }
  }
  return best;
}

export function rangesOnlyExtendBehind(
  loadedRanges: readonly SubtitleTimeRange[],
  pendingRanges: readonly SubtitleTimeRange[],
  effectivePosSec: number,
  marginSec: number = PROGRESSIVE_BACKFILL_MARGIN_SEC,
): boolean {
  const loaded = mergeTimeRanges(loadedRanges);
  if (loaded.length === 0 || coveredAheadSec(loaded, effectivePosSec) <= 0) {
    return false;
  }
  const pending = mergeTimeRanges(pendingRanges);
  if (pending.length === 0) return true;
  const cutoff = Math.max(0, effectivePosSec - marginSec);
  for (const [start, end] of pending) {
    if (end <= cutoff + 0.05) continue;
    const relevantStart = Math.max(start, cutoff);
    const contained = loaded.some(
      ([ls, le]) => ls <= relevantStart + 0.05 && le >= end - 0.05,
    );
    if (!contained) return false;
  }
  return true;
}

export type ProgressiveReloadDecision =
  | { action: "blocked-lookup" }
  | { action: "apply-now" }
  | { action: "wait"; waitMs: number | null; reason: "coalesce" | "silent-gap" | "backfill" };

export function evaluateProgressiveReloadPolicy(params: {
  lookupEngaged: boolean;
  hasExistingAiTrack: boolean;
  aiTrackVisible: boolean;
  isPlaying: boolean;
  hasActiveSubtitleText: boolean;
  positionSec: number;
  subDelaySec: number;
  loadedRanges: readonly SubtitleTimeRange[];
  pendingRanges: readonly SubtitleTimeRange[];
  isFinal: boolean;
  elapsedSinceQueuedMs: number;
  elapsedSinceLastPushMs: number;
  frontierSec?: number;
  coalesceMs?: number;
  maxDeferMs?: number;
}): ProgressiveReloadDecision {
  if (params.lookupEngaged) {
    return { action: "blocked-lookup" };
  }
  if (!params.hasExistingAiTrack || !params.aiTrackVisible) {
    return { action: "apply-now" };
  }

  const frontierSec = params.frontierSec ?? PROGRESSIVE_FRONTIER_SEC;
  const coalesceMs = params.coalesceMs ?? PROGRESSIVE_COALESCE_MS;
  const maxDeferMs = params.maxDeferMs ?? PROGRESSIVE_MAX_DEFER_MS;
  const effectivePos = params.positionSec - (Number.isFinite(params.subDelaySec) ? params.subDelaySec : 0);

  const loadedAhead = coveredAheadSec(params.loadedRanges, effectivePos);
  const pendingAhead = coveredAheadSec(params.pendingRanges, effectivePos);

  // Urgent frontier / seek guarantee: never let playback outrun loaded cues when newer cues exist.
  if (loadedAhead <= frontierSec && (pendingAhead > loadedAhead + 0.05 || params.isFinal)) {
    return { action: "apply-now" };
  }

  if (!params.isPlaying) {
    return { action: "apply-now" };
  }

  const onlyBehind =
    !params.isFinal &&
    rangesOnlyExtendBehind(params.loadedRanges, params.pendingRanges, effectivePos);

  if (!params.hasActiveSubtitleText) {
    if (
      !params.isFinal &&
      !onlyBehind &&
      params.elapsedSinceLastPushMs < coalesceMs &&
      loadedAhead > frontierSec
    ) {
      return {
        action: "wait",
        waitMs: Math.max(10, Math.ceil(coalesceMs - params.elapsedSinceLastPushMs)),
        reason: "coalesce",
      };
    }
    return { action: "apply-now" };
  }

  if (onlyBehind) {
    return { action: "wait", waitMs: null, reason: "backfill" };
  }

  if (params.elapsedSinceQueuedMs >= maxDeferMs) {
    return { action: "apply-now" };
  }

  return {
    action: "wait",
    waitMs: Math.max(10, Math.ceil(maxDeferMs - params.elapsedSinceQueuedMs)),
    reason: "silent-gap",
  };
}

export function shouldHoldReloadBlankFrame(params: {
  nowMs: number;
  holdUntilMs: number;
  nextText: string;
  currentText: string;
}): boolean {
  return params.nextText === "" && params.currentText !== "" && params.nowMs < params.holdUntilMs;
}
