// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { emptySnapshot, type PlayerSnapshot } from "../src/lib/player/bridge.ts";
import {
  cleanSubtitleHistoryText,
  computeRowScrollAdjustment,
  createSubtitleHistoryStore,
  findActiveEntryIndex,
  isAssVectorDrawingLine,
} from "../src/lib/player/subtitle-history.ts";

function makeFakeTimers() {
  let nextId = 1;
  const tasks = new Map<number, () => void>();
  return {
    setTimeoutFn(fn: () => void, _ms: number) {
      const id = nextId++;
      tasks.set(id, fn);
      return id;
    },
    clearTimeoutFn(id: number) {
      tasks.delete(id);
    },
    flushAll() {
      const entries = [...tasks.entries()];
      tasks.clear();
      for (const [, fn] of entries) fn();
    },
    get pendingCount() {
      return tasks.size;
    },
  };
}

function makeSnap(overrides: Partial<PlayerSnapshot> = {}): PlayerSnapshot {
  return {
    ...emptySnapshot,
    mediaRevision: 1,
    subtitleTracks: [{ id: "1", label: "Japanese", kind: "subtitle", selected: true }],
    ...overrides,
  };
}

test("ASS vector drawing filter rejects \\p1 tags and raw vector paths while keeping dialogue", () => {
  assert.equal(isAssVectorDrawingLine("{\\p1}m 0 0 l 100 0 100 100 0 100{\\p0}"), true);
  assert.equal(isAssVectorDrawingLine("m 10 20 l 30 40 50 60"), true);
  assert.equal(isAssVectorDrawingLine("Hello world"), false);

  assert.equal(cleanSubtitleHistoryText("{\\p1}m 0 0 l 100 0 100 100"), null);
  assert.equal(cleanSubtitleHistoryText("   \n  "), null);
  assert.deepEqual(
    cleanSubtitleHistoryText("{\\i1}First line{\\i0}\\N{\\p1}m 0 0 l 10 10\\NSecond line"),
    {
      text: "First line\nSecond line",
      lines: ["First line", "Second line"],
    },
  );
});

test("Layer 1 micro-debounce captures lines, secondary subs, and deduplicates karaoke/replay/simultaneous lines", () => {
  const timers = makeFakeTimers();
  let now = 1000;
  const store = createSubtitleHistoryStore({
    debounceMs: 80,
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
    nowFn: () => ++now,
  });

  // ASS karaoke progressive reveal at same startSec consolidates to the full line.
  store.observeSnapshot(makeSnap({ subText: "Kon", subStartSec: 5, subEndSec: 8 }));
  assert.equal(timers.pendingCount, 1);
  assert.equal(store.getEntries({ scope: "spoken", playbackPosSec: 10 }).length, 0);
  timers.flushAll();

  store.observeSnapshot(
    makeSnap({
      subText: "Konnichiwa",
      subStartSec: 5.05,
      subEndSec: 8,
      secondarySubText: "Hello",
    }),
  );
  timers.flushAll();

  // Replaying the same interval does not duplicate.
  store.observeSnapshot(
    makeSnap({
      subText: "Konnichiwa",
      subStartSec: 5.1,
      subEndSec: 8.2,
      secondarySubText: "Hello",
    }),
  );
  timers.flushAll();

  let entries = store.getEntries({ scope: "spoken", playbackPosSec: 10 });
  assert.equal(entries.length, 1);
  assert.equal(entries[0]?.text, "Konnichiwa");
  assert.equal(entries[0]?.secondaryText, "Hello");
  assert.equal(entries[0]?.rawEndSec, 8.2);
  assert.equal(entries[0]?.source, "live");

  // Simultaneous lines: superset upgrades subset, then subset is ignored.
  store.observeSnapshot(makeSnap({ subText: "Line A", subStartSec: 12, subEndSec: 15 }));
  timers.flushAll();
  store.observeSnapshot(makeSnap({ subText: "Line A\nLine B", subStartSec: 12, subEndSec: 15 }));
  timers.flushAll();
  store.observeSnapshot(makeSnap({ subText: "Line B", subStartSec: 12.1, subEndSec: 15 }));
  timers.flushAll();

  entries = store.getEntries({ scope: "spoken", playbackPosSec: 20 });
  assert.equal(entries.length, 2);
  assert.deepEqual(entries[1]?.lines, ["Line A", "Line B"]);
  store.destroy();
});

test("Layer 2 enriches with full cues, preserves IDs across AI reload, and recalculates subDelay/subFps", () => {
  const timers = makeFakeTimers();
  const store = createSubtitleHistoryStore({
    debounceMs: 0,
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  // First, live observation captures secondary subtitle text for cue at 10s.
  store.observeSnapshot(
    makeSnap({
      subText: "Line one",
      subStartSec: 10,
      subEndSec: 12,
      secondarySubText: "Linha um",
    }),
    null,
  );

  // Partial AI reload arrives with 2 cues.
  const partialCues = [
    { start: 10, end: 12, text: "Line one" },
    { start: 20, end: 22, text: "Line two" },
  ];
  store.observeSnapshot(makeSnap({ subDelaySec: 1.5, subtitleFps: 48, videoFps: 24 }), partialCues);
  const firstId = store.getEntries({ scope: "full", playbackPosSec: 0 })[0]?.id;
  assert.ok(firstId);
  assert.equal(store.getEntries({ scope: "full", playbackPosSec: 0 })[0]?.secondaryText, "Linha um");
  // playbackStartSec = 10 * (48/24) + 1.5 = 21.5
  assert.equal(store.getEntries({ scope: "full", playbackPosSec: 0 })[0]?.playbackStartSec, 21.5);

  // Reloading in-place with expanded AI cues preserves existing IDs and secondaryText.
  const finalCues = [...partialCues, { start: 30, end: 32, text: "Line three" }];
  store.observeSnapshot(makeSnap({ subDelaySec: 0, subtitleFps: 0, videoFps: 24 }), finalCues);

  // Spoken so far at playbackPosSec = 21 hides Line three (30s) -> no spoilers.
  const spoken = store.getEntries({ scope: "spoken", playbackPosSec: 21 });
  assert.deepEqual(
    spoken.map((e) => e.text),
    ["Line one", "Line two"],
  );
  assert.equal(spoken[0]?.id, firstId);
  assert.equal(spoken[0]?.secondaryText, "Linha um");
  assert.equal(spoken[0]?.playbackStartSec, 10);

  // Full track shows all 3 cues.
  const full = store.getEntries({ scope: "full", playbackPosSec: 21 });
  assert.deepEqual(
    full.map((e) => e.text),
    ["Line one", "Line two", "Line three"],
  );
  store.destroy();
});

test("History clears automatically when mediaRevision or selected track ID changes", () => {
  const timers = makeFakeTimers();
  const store = createSubtitleHistoryStore({
    debounceMs: 0,
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  store.observeSnapshot(makeSnap({ subText: "Track 1 line", subStartSec: 4, subEndSec: 6 }));
  assert.equal(store.getEntries({ scope: "spoken", playbackPosSec: 10 }).length, 1);

  // Switching primary track clears history.
  store.observeSnapshot(
    makeSnap({
      subtitleTracks: [
        { id: "1", label: "Japanese", kind: "subtitle", selected: false },
        { id: "2", label: "English", kind: "subtitle", selected: true },
      ],
      subText: "",
      subStartSec: 0,
    }),
  );
  assert.equal(store.getEntries({ scope: "spoken", playbackPosSec: 10 }).length, 0);

  // Add entry on track 2, then bump mediaRevision -> clears history.
  store.observeSnapshot(
    makeSnap({
      subtitleTracks: [{ id: "2", label: "English", kind: "subtitle", selected: true }],
      subText: "Track 2 line",
      subStartSec: 8,
      subEndSec: 10,
    }),
  );
  assert.equal(store.getEntries({ scope: "spoken", playbackPosSec: 10 }).length, 1);

  store.observeSnapshot(
    makeSnap({
      mediaRevision: 2,
      subtitleTracks: [{ id: "2", label: "English", kind: "subtitle", selected: true }],
      subText: "",
      subStartSec: 0,
    }),
  );
  assert.equal(store.getEntries({ scope: "spoken", playbackPosSec: 10 }).length, 0);
  store.destroy();
});

test("Spoken high-water mark keeps seen lines on rewind and Full mode never truncates at maxLines", () => {
  const timers = makeFakeTimers();
  const store = createSubtitleHistoryStore({
    debounceMs: 0,
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  const cues = Array.from({ length: 40 }, (_, i) => ({
    start: (i + 1) * 5,
    end: (i + 1) * 5 + 3,
    text: `Line ${i + 1}`,
  }));
  store.observeSnapshot(makeSnap(), cues);

  // Playback reaches 50s (10 cues).
  const at50 = store.getEntries({ scope: "spoken", playbackPosSec: 50, maxLines: 25, keepSeen: true });
  assert.equal(at50.length, 10);
  assert.equal(store.getMaxReachedSec(), 50);

  // Seeking backward to 10s keeps all 10 reached lines when keepSeen is true.
  const rewoundKeep = store.getEntries({ scope: "spoken", playbackPosSec: 10, maxLines: 25, keepSeen: true });
  assert.equal(rewoundKeep.length, 10);
  // Active entry index accurately tracks playback position 10s (Line 2 -> index 1), not 50s!
  assert.equal(findActiveEntryIndex(rewoundKeep, 10.5), 1);

  // With keepSeen: false, only lines up to 10s show.
  const rewoundStrict = store.getEntries({ scope: "spoken", playbackPosSec: 10, maxLines: 25, keepSeen: false });
  assert.equal(rewoundStrict.length, 2);

  // Full mode ignores maxLines cap and returns all 40 cues.
  const full = store.getEntries({ scope: "full", playbackPosSec: 10, maxLines: 20 });
  assert.equal(full.length, 40);

  // clear() resets maxReachedSec back to 0.
  store.clear();
  assert.equal(store.getMaxReachedSec(), 0);
  store.destroy();
});

test("findActiveEntryIndex advances monotonically over overlapping long cues and syncTrackCues sorts out-of-order cues", () => {
  const timers = makeFakeTimers();
  const store = createSubtitleHistoryStore({
    debounceMs: 0,
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  // Out-of-order ASS cues including a long overlapping sign/lyric cue (0..40s).
  store.observeSnapshot(makeSnap(), [
    { start: 10, end: 13, text: "Dialogue 2" },
    { start: 0, end: 40, text: "Long ASS sign" },
    { start: 5, end: 8, text: "Dialogue 1" },
  ]);

  const full = store.getEntries({ scope: "full", playbackPosSec: 0 });
  assert.deepEqual(
    full.map((e) => e.text),
    ["Long ASS sign", "Dialogue 1", "Dialogue 2"],
  );
  assert.equal(findActiveEntryIndex(full, 1), 0);
  assert.equal(findActiveEntryIndex(full, 5.5), 1);
  assert.equal(findActiveEntryIndex(full, 10.5), 2);
  store.destroy();
});

test("computeRowScrollAdjustment frames rows inside visible list bounds without bottom clipping", () => {
  // Bottom clipped: rowBottom=312 > safeBottom=290 (300 - 10) -> +22px scrollDown.
  assert.equal(
    computeRowScrollAdjustment({
      listTop: 100,
      listBottom: 300,
      rowTop: 270,
      rowBottom: 312,
      marginTop: 10,
      marginBottom: 10,
    }),
    22,
  );
  // Bottom flush at edge (within margin): rowBottom=298 > 290 -> +8px clearance.
  assert.equal(
    computeRowScrollAdjustment({
      listTop: 100,
      listBottom: 300,
      rowTop: 260,
      rowBottom: 298,
      marginTop: 10,
      marginBottom: 10,
    }),
    8,
  );
  // Top clipped: rowTop=95 < safeTop=110 -> -15px scrollUp.
  assert.equal(
    computeRowScrollAdjustment({
      listTop: 100,
      listBottom: 300,
      rowTop: 95,
      rowBottom: 135,
      marginTop: 10,
      marginBottom: 10,
    }),
    -15,
  );
  // Already comfortably framed -> 0px.
  assert.equal(
    computeRowScrollAdjustment({
      listTop: 100,
      listBottom: 300,
      rowTop: 140,
      rowBottom: 180,
      marginTop: 10,
      marginBottom: 10,
    }),
    0,
  );
  // Taller than viewport -> aligns top to safeTop.
  assert.equal(
    computeRowScrollAdjustment({
      listTop: 100,
      listBottom: 200,
      rowTop: 80,
      rowBottom: 240,
      marginTop: 10,
      marginBottom: 10,
    }),
    -30,
  );
});
