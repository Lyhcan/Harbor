import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { PlayerBridge, PlayerSnapshot } from "@/lib/player/bridge";
import { usePlaybackPosition } from "@/lib/player/playback-clock";
import { subToPlaybackTime, type SubTiming } from "@/lib/player/sub-timing";
import type { SubHistoryScope } from "@/lib/player/subtitle-history-config";
import type { SubCue } from "@/lib/subtitles/parser";

export type SubtitleHistoryEntry = {
  id: string;
  trackId: string;
  text: string;
  lines: string[];
  rawStartSec: number;
  rawEndSec?: number;
  playbackStartSec: number;
  playbackEndSec?: number;
  secondaryText?: string;
  source: "live" | "cue";
  seenAtMs: number;
};

export type SubtitleHistoryStoreOptions = {
  debounceMs?: number;
  maxLiveEntries?: number;
  setTimeoutFn?: (fn: () => void, ms: number) => number;
  clearTimeoutFn?: (id: number) => void;
  nowFn?: () => number;
};

export const DEFAULT_HISTORY_DEBOUNCE_MS = 80;
const DEFAULT_MAX_LIVE_ENTRIES = 5000;
const SPOKEN_LEAD_SLACK_SEC = 0.15;
const START_MATCH_WINDOW_SEC = 0.35;
const KARAOKE_START_WINDOW_SEC = 0.25;

// ASS drawing mode tag (\p1..\p9, not \p0 which turns drawing mode off).
const ASS_DRAW_TAG_RE = /\\p[1-9]\b/i;
// Raw ASS vector path coordinates left over if tags were already stripped.
const ASS_VECTOR_PATH_RE =
  /^\s*m\s+-?\d+(?:\.\d+)?\s+-?\d+(?:\.\d+)?(?:\s+(?:[mnlbspc]|-?\d+(?:\.\d+)?)){2,}\s*$/i;
const ASS_TAG_BLOCK_RE = /\{[^}]*\}/g;

export function isAssVectorDrawingLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return false;
  if (ASS_DRAW_TAG_RE.test(trimmed)) return true;
  const withoutTags = trimmed.replace(ASS_TAG_BLOCK_RE, "").trim();
  if (!withoutTags) return false;
  return ASS_VECTOR_PATH_RE.test(withoutTags);
}

export function cleanSubtitleHistoryText(
  raw: string | undefined | null,
): { text: string; lines: string[] } | null {
  if (!raw) return null;
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\\N/g, "\n");
  const lines: string[] = [];
  for (const segment of normalized.split("\n")) {
    if (isAssVectorDrawingLine(segment)) continue;
    const cleaned = segment
      .replace(ASS_TAG_BLOCK_RE, "")
      .replace(/\\n|\\h/g, " ")
      .replace(/[ \t]+/g, " ")
      .trim();
    if (!cleaned || ASS_VECTOR_PATH_RE.test(cleaned)) continue;
    lines.push(cleaned);
  }
  if (lines.length === 0) return null;
  return { text: lines.join("\n"), lines };
}

function normalizeForDedup(text: string): string {
  return text
    .split("\n")
    .map((l) => l.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join("\n");
}

function timingEquals(a: SubTiming, b: SubTiming): boolean {
  return (
    a.subDelaySec === b.subDelaySec &&
    a.subtitleFps === b.subtitleFps &&
    a.videoFps === b.videoFps
  );
}

function timingFromSnap(snap: Pick<PlayerSnapshot, "subDelaySec" | "subtitleFps" | "videoFps">): SubTiming {
  return {
    subDelaySec: Number.isFinite(snap.subDelaySec) ? snap.subDelaySec : 0,
    subtitleFps: snap.subtitleFps,
    videoFps: snap.videoFps,
  };
}

function selectedTrackIdFromSnap(snap: Pick<PlayerSnapshot, "subtitleTracks">): string | null {
  return snap.subtitleTracks.find((t) => t.selected)?.id ?? null;
}

function intervalsOverlap(
  aStart: number,
  aEnd: number | undefined,
  bStart: number,
  bEnd: number | undefined,
): boolean {
  const endA = aEnd != null && aEnd > aStart ? aEnd : aStart + START_MATCH_WINDOW_SEC;
  const endB = bEnd != null && bEnd > bStart ? bEnd : bStart + START_MATCH_WINDOW_SEC;
  return aStart <= endB + START_MATCH_WINDOW_SEC && bStart <= endA + START_MATCH_WINDOW_SEC;
}

function isSubsetLines(subset: string[], superset: string[]): boolean {
  if (subset.length === 0 || subset.length > superset.length) return false;
  const set = new Set(superset.map((l) => l.trim()));
  return subset.every((l) => set.has(l.trim()));
}

function applyTimingToEntry(entry: SubtitleHistoryEntry, timing: SubTiming): SubtitleHistoryEntry {
  const playbackStartSec = subToPlaybackTime(entry.rawStartSec, timing);
  const playbackEndSec =
    entry.rawEndSec != null ? subToPlaybackTime(entry.rawEndSec, timing) : undefined;
  if (
    playbackStartSec === entry.playbackStartSec &&
    playbackEndSec === entry.playbackEndSec
  ) {
    return entry;
  }
  return { ...entry, playbackStartSec, playbackEndSec };
}

type PendingLiveSample = {
  trackId: string;
  subText: string;
  subStartSec: number;
  subEndSec?: number;
  secondarySubText: string;
};

export type SubtitleHistoryState = {
  mediaRevision: number | undefined;
  activeTrackId: string | null;
  hasFullTrack: boolean;
  liveCount: number;
  cueCount: number;
  revision: number;
};

export function createSubtitleHistoryStore(options: SubtitleHistoryStoreOptions = {}) {
  const debounceMs = Math.max(0, options.debounceMs ?? DEFAULT_HISTORY_DEBOUNCE_MS);
  const maxLiveEntries = Math.max(20, options.maxLiveEntries ?? DEFAULT_MAX_LIVE_ENTRIES);
  const setTimeoutFn =
    options.setTimeoutFn ?? ((fn: () => void, ms: number) => window.setTimeout(fn, ms));
  const clearTimeoutFn =
    options.clearTimeoutFn ?? ((id: number) => window.clearTimeout(id));
  const nowFn = options.nowFn ?? (() => Date.now());

  let nextEntryNum = 1;
  let storeRevision = 0;
  let currentMediaRevision: number | undefined = undefined;
  let activeTrackId: string | null = null;
  let timing: SubTiming = { subDelaySec: 0 };
  let liveEntries: SubtitleHistoryEntry[] = [];
  let cueEntries: SubtitleHistoryEntry[] = [];
  let lastCueArray: SubCue[] | null = null;
  let pending: PendingLiveSample | null = null;
  let timerId: number | null = null;
  const listeners = new Set<() => void>();

  const notify = () => {
    storeRevision += 1;
    for (const l of listeners) l();
  };

  const clearPendingTimer = () => {
    if (timerId != null) {
      clearTimeoutFn(timerId);
      timerId = null;
    }
  };

  const resetAll = (nextMediaRev: number | undefined, nextTrackId: string | null) => {
    clearPendingTimer();
    pending = null;
    currentMediaRevision = nextMediaRev;
    activeTrackId = nextTrackId;
    liveEntries = [];
    cueEntries = [];
    lastCueArray = null;
  };

  const mergeSecondaryIntoMatchingCues = (
    rawStartSec: number,
    normText: string,
    secondaryText: string | undefined,
  ) => {
    if (!secondaryText || cueEntries.length === 0) return false;
    let changed = false;
    cueEntries = cueEntries.map((entry) => {
      if (
        Math.abs(entry.rawStartSec - rawStartSec) <= START_MATCH_WINDOW_SEC &&
        normalizeForDedup(entry.text) === normText &&
        entry.secondaryText !== secondaryText
      ) {
        changed = true;
        return { ...entry, secondaryText };
      }
      return entry;
    });
    return changed;
  };

  const commitSample = (sample: PendingLiveSample): boolean => {
    if (!activeTrackId || sample.trackId !== activeTrackId) return false;
    const cleaned = cleanSubtitleHistoryText(sample.subText);
    if (!cleaned) return false;

    const rawStartSec = Number.isFinite(sample.subStartSec) ? sample.subStartSec : 0;
    const rawEndSec =
      sample.subEndSec != null &&
      Number.isFinite(sample.subEndSec) &&
      sample.subEndSec > rawStartSec
        ? sample.subEndSec
        : undefined;
    const secondary = cleanSubtitleHistoryText(sample.secondarySubText)?.text;
    const norm = normalizeForDedup(cleaned.text);

    // Enrich matching Layer 2 cues with observed secondary subtitle text.
    const cueSecondaryChanged = mergeSecondaryIntoMatchingCues(rawStartSec, norm, secondary);

    let updated = false;
    const nextLive = liveEntries.slice();
    for (let i = nextLive.length - 1; i >= 0; i--) {
      const existing = nextLive[i]!;
      const existingNorm = normalizeForDedup(existing.text);
      const startDiff = Math.abs(existing.rawStartSec - rawStartSec);

      // 1. Same line replayed/re-emitted in the same interval.
      if (existingNorm === norm && startDiff <= START_MATCH_WINDOW_SEC) {
        const mergedEnd =
          rawEndSec != null && (existing.rawEndSec == null || rawEndSec > existing.rawEndSec)
            ? rawEndSec
            : existing.rawEndSec;
        const mergedSecondary = secondary ?? existing.secondaryText;
        if (mergedEnd !== existing.rawEndSec || mergedSecondary !== existing.secondaryText) {
          nextLive[i] = applyTimingToEntry(
            { ...existing, rawEndSec: mergedEnd, secondaryText: mergedSecondary },
            timing,
          );
          liveEntries = nextLive;
          return true;
        }
        return cueSecondaryChanged;
      }

      // 2. ASS karaoke / progressive reveal at the same start time.
      if (
        startDiff <= KARAOKE_START_WINDOW_SEC &&
        (norm.startsWith(existingNorm) ||
          existingNorm.startsWith(norm) ||
          norm.includes(existingNorm) ||
          existingNorm.includes(norm))
      ) {
        if (norm.length >= existingNorm.length) {
          nextLive[i] = applyTimingToEntry(
            {
              ...existing,
              text: cleaned.text,
              lines: cleaned.lines,
              rawEndSec: rawEndSec ?? existing.rawEndSec,
              secondaryText: secondary ?? existing.secondaryText,
            },
            timing,
          );
          liveEntries = nextLive;
          return true;
        }
        return cueSecondaryChanged;
      }

      // 3. Simultaneous overlapping lines (subset/superset in same interval).
      if (intervalsOverlap(existing.rawStartSec, existing.rawEndSec, rawStartSec, rawEndSec)) {
        if (isSubsetLines(cleaned.lines, existing.lines)) {
          const mergedSecondary = secondary ?? existing.secondaryText;
          if (mergedSecondary !== existing.secondaryText) {
            nextLive[i] = { ...existing, secondaryText: mergedSecondary };
            liveEntries = nextLive;
            return true;
          }
          return cueSecondaryChanged;
        }
        if (startDiff <= START_MATCH_WINDOW_SEC && isSubsetLines(existing.lines, cleaned.lines)) {
          nextLive[i] = applyTimingToEntry(
            {
              ...existing,
              text: cleaned.text,
              lines: cleaned.lines,
              rawEndSec: rawEndSec ?? existing.rawEndSec,
              secondaryText: secondary ?? existing.secondaryText,
            },
            timing,
          );
          liveEntries = nextLive;
          return true;
        }
      }
    }

    const entry = applyTimingToEntry(
      {
        id: `live-${nextEntryNum++}`,
        trackId: activeTrackId,
        text: cleaned.text,
        lines: cleaned.lines,
        rawStartSec,
        rawEndSec,
        playbackStartSec: rawStartSec,
        playbackEndSec: rawEndSec,
        secondaryText: secondary,
        source: "live",
        seenAtMs: nowFn(),
      },
      timing,
    );

    nextLive.push(entry);
    nextLive.sort((a, b) => a.rawStartSec - b.rawStartSec || a.seenAtMs - b.seenAtMs);
    if (nextLive.length > maxLiveEntries) {
      nextLive.splice(0, nextLive.length - maxLiveEntries);
    }
    liveEntries = nextLive;
    updated = true;
    return updated || cueSecondaryChanged;
  };

  const flush = (): boolean => {
    clearPendingTimer();
    if (!pending) return false;
    const sample = pending;
    pending = null;
    const changed = commitSample(sample);
    if (changed) notify();
    return changed;
  };

  const observeSnapshot = (snap: PlayerSnapshot, cues?: SubCue[] | null): void => {
    const nextTrackId = selectedTrackIdFromSnap(snap);
    const mediaChanged = snap.mediaRevision !== currentMediaRevision;
    const trackChanged = nextTrackId !== activeTrackId;
    let changed = false;

    if (mediaChanged || trackChanged) {
      const hadData =
        liveEntries.length > 0 ||
        cueEntries.length > 0 ||
        activeTrackId !== nextTrackId ||
        currentMediaRevision !== snap.mediaRevision;
      resetAll(snap.mediaRevision, nextTrackId);
      if (hadData) changed = true;
    }

    const nextTiming = timingFromSnap(snap);
    if (!timingEquals(timing, nextTiming)) {
      timing = nextTiming;
      if (liveEntries.length > 0) {
        liveEntries = liveEntries.map((e) => applyTimingToEntry(e, timing));
        changed = true;
      }
      if (cueEntries.length > 0) {
        cueEntries = cueEntries.map((e) => applyTimingToEntry(e, timing));
        changed = true;
      }
    }

    if (cues !== undefined && activeTrackId && cues !== lastCueArray) {
      if (syncTrackCuesInternal(activeTrackId, cues)) changed = true;
    }

    if (activeTrackId) {
      const sample: PendingLiveSample = {
        trackId: activeTrackId,
        subText: snap.subText,
        subStartSec: snap.subStartSec,
        subEndSec: snap.subEndSec,
        secondarySubText: snap.secondarySubText,
      };
      const cleanedIncoming = cleanSubtitleHistoryText(sample.subText);
      if (cleanedIncoming) {
        // Flush an earlier pending cue if playback moved to a different cue start.
        if (
          pending &&
          Math.abs(pending.subStartSec - sample.subStartSec) > KARAOKE_START_WINDOW_SEC &&
          normalizeForDedup(pending.subText) !== normalizeForDedup(sample.subText)
        ) {
          if (commitSample(pending)) changed = true;
        }
        pending = sample;
        clearPendingTimer();
        if (debounceMs === 0) {
          const toCommit = pending;
          pending = null;
          if (commitSample(toCommit)) changed = true;
        } else {
          timerId = setTimeoutFn(() => {
            timerId = null;
            flush();
          }, debounceMs);
        }
      } else if (pending && !sample.subText.trim()) {
        // Subtitle cleared after a brief flash: flush pending if needed or keep waiting.
        if (commitSample(pending)) changed = true;
        pending = null;
        clearPendingTimer();
      }
    }

    if (changed) notify();
  };

  const syncTrackCuesInternal = (trackId: string, cues: SubCue[] | null): boolean => {
    if (!activeTrackId || trackId !== activeTrackId) return false;
    if (cues === lastCueArray) return false;
    lastCueArray = cues;
    if (!cues || cues.length === 0) {
      if (cueEntries.length === 0) return false;
      cueEntries = [];
      return true;
    }

    const existingByMatch = new Map<string, SubtitleHistoryEntry>();
    for (const prev of cueEntries) {
      existingByMatch.set(`${prev.rawStartSec.toFixed(2)}|${normalizeForDedup(prev.text)}`, prev);
    }
    const findMatchingLive = (startSec: number, normText: string): SubtitleHistoryEntry | undefined =>
      liveEntries.find(
        (l) =>
          Math.abs(l.rawStartSec - startSec) <= START_MATCH_WINDOW_SEC &&
          normalizeForDedup(l.text) === normText,
      );

    const nextCues: SubtitleHistoryEntry[] = [];
    for (let i = 0; i < cues.length; i++) {
      const cue = cues[i]!;
      const cleaned = cleanSubtitleHistoryText(cue.text);
      if (!cleaned) continue;
      const rawStartSec = Number.isFinite(cue.start) ? cue.start : 0;
      const rawEndSec =
        Number.isFinite(cue.end) && cue.end > rawStartSec ? cue.end : undefined;
      const norm = normalizeForDedup(cleaned.text);

      // Deduplicate identical cues at the same timestamp (e.g., layered ASS styles).
      const prevAdded = nextCues[nextCues.length - 1];
      if (
        prevAdded &&
        Math.abs(prevAdded.rawStartSec - rawStartSec) <= 0.05 &&
        normalizeForDedup(prevAdded.text) === norm
      ) {
        if (rawEndSec != null && (prevAdded.rawEndSec == null || rawEndSec > prevAdded.rawEndSec)) {
          nextCues[nextCues.length - 1] = applyTimingToEntry(
            { ...prevAdded, rawEndSec },
            timing,
          );
        }
        continue;
      }

      const key = `${rawStartSec.toFixed(2)}|${norm}`;
      const priorCue = existingByMatch.get(key);
      const matchingLive = findMatchingLive(rawStartSec, norm);

      nextCues.push(
        applyTimingToEntry(
          {
            id: priorCue?.id ?? matchingLive?.id ?? `cue-${trackId}-${i}-${rawStartSec.toFixed(3)}`,
            trackId,
            text: cleaned.text,
            lines: cleaned.lines,
            rawStartSec,
            rawEndSec,
            playbackStartSec: rawStartSec,
            playbackEndSec: rawEndSec,
            secondaryText: priorCue?.secondaryText ?? matchingLive?.secondaryText,
            source: "cue",
            seenAtMs: priorCue?.seenAtMs ?? matchingLive?.seenAtMs ?? nowFn(),
          },
          timing,
        ),
      );
    }

    cueEntries = nextCues;
    return true;
  };

  const syncTrackCues = (trackId: string, cues: SubCue[] | null): void => {
    if (syncTrackCuesInternal(trackId, cues)) notify();
  };

  const getEntries = (params: {
    scope: SubHistoryScope;
    playbackPosSec: number;
    maxLines?: number;
  }): SubtitleHistoryEntry[] => {
    const base = cueEntries.length > 0 ? cueEntries : liveEntries;
    const pos = Number.isFinite(params.playbackPosSec) ? params.playbackPosSec : 0;
    const filtered =
      params.scope === "spoken"
        ? base.filter((e) => e.playbackStartSec <= pos + SPOKEN_LEAD_SLACK_SEC)
        : base;
    const cap = params.maxLines;
    if (cap != null && cap > 0 && filtered.length > cap) {
      return params.scope === "spoken" ? filtered.slice(-cap) : filtered.slice(0, cap);
    }
    return filtered;
  };

  const clear = (): void => {
    if (liveEntries.length === 0 && cueEntries.length === 0 && !pending) return;
    resetAll(currentMediaRevision, activeTrackId);
    notify();
  };

  const destroy = (): void => {
    clearPendingTimer();
    pending = null;
    listeners.clear();
  };

  const getState = (): SubtitleHistoryState => ({
    mediaRevision: currentMediaRevision,
    activeTrackId,
    hasFullTrack: cueEntries.length > 0,
    liveCount: liveEntries.length,
    cueCount: cueEntries.length,
    revision: storeRevision,
  });

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  return {
    observeSnapshot,
    syncTrackCues,
    getEntries,
    flush,
    clear,
    destroy,
    getState,
    subscribe,
  };
}

export type SubtitleHistoryStore = ReturnType<typeof createSubtitleHistoryStore>;

export function useSubtitleHistory(params: {
  bridgeRef: RefObject<PlayerBridge | null>;
  snap: PlayerSnapshot;
  scope: SubHistoryScope;
  maxLines?: number;
  enabled?: boolean;
}) {
  const { bridgeRef, snap, scope, maxLines, enabled = true } = params;
  const storeRef = useRef<SubtitleHistoryStore | null>(null);
  if (!storeRef.current) {
    storeRef.current = createSubtitleHistoryStore();
  }
  const store = storeRef.current;

  const [storeVersion, setStoreVersion] = useState(0);
  const playbackPosSec = usePlaybackPosition();

  useEffect(() => {
    return store.subscribe(() => setStoreVersion((v) => v + 1));
  }, [store]);

  useEffect(() => () => store.destroy(), [store]);

  const bridge = bridgeRef.current;
  useEffect(() => {
    if (!enabled) return;
    if (!bridge) {
      store.observeSnapshot(snap, null);
      return;
    }
    return bridge.subscribe((nextSnap) => {
      store.observeSnapshot(nextSnap, bridge.getSelectedTrackCues());
    });
  }, [enabled, bridge, store]);

  useEffect(() => {
    if (!enabled) return;
    store.observeSnapshot(snap, bridge?.getSelectedTrackCues() ?? undefined);
  }, [enabled, snap, bridge, store]);

  const clear = useCallback(() => {
    store.clear();
  }, [store]);

  const state = useMemo(() => {
    void storeVersion;
    return store.getState();
  }, [store, storeVersion]);

  const entries = useMemo(() => {
    void storeVersion;
    if (!enabled) return [];
    return store.getEntries({ scope, playbackPosSec, maxLines });
  }, [store, storeVersion, enabled, scope, playbackPosSec, maxLines]);

  const totalCount = useMemo(() => {
    void storeVersion;
    return state.hasFullTrack ? state.cueCount : state.liveCount;
  }, [state, storeVersion]);

  return {
    entries,
    hasFullTrack: state.hasFullTrack,
    activeTrackId: state.activeTrackId,
    totalCount,
    clear,
  };
}
