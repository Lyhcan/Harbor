// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import {
  __resetLookupNavSessionForTest,
  advanceLookupCueJumpHop,
  beginLookupCueJump,
  clearLookupCueJump,
  enterLookupNavSession,
  exitLookupNavSession,
  findNextSelectableCueTarget,
  getLookupNavSession,
  isLookupEngaged,
  isLookupNavActive,
  landingWordForLines,
  lastWord,
  MAX_WORDLESS_CUE_HOPS,
  prevWord,
  resolveCueJumpArrival,
  type WordSegmenterCtor,
} from "../src/lib/player/lookup-nav.ts";

test("lastWord finds the last word in English including contractions and hyphens", () => {
  assert.deepEqual(lastWord(["Hello world", "It's well-known!"]), { line: 1, index: 5 });
  assert.deepEqual(lastWord(["First line...", "..."]), { line: 0, index: 6 });
  assert.equal(lastWord(["...", "♪ — !"]), null);
});

test("lastWord uses Intl.Segmenter for Japanese/CJK and landingWordForLines pre-populates history", () => {
  const jaLine = "今日は学校へ行く";
  const expectedWordStart = jaLine.indexOf("行く");
  const pos = lastWord([jaLine], "japanese");
  assert.ok(pos);
  assert.equal(pos.line, 0);
  // If Intl.Segmenter segments 行く as one word, landing sits at its start (index 6),
  // never at the trailing character 7.
  assert.equal(pos.index, expectedWordStart);

  const landed = landingWordForLines(["あした", jaLine], "last", "ja");
  assert.ok(landed);
  assert.deepEqual(landed.pos, { line: 1, index: expectedWordStart });
  assert.ok(landed.history.length >= 3, "history should contain preceding segments");
  assert.deepEqual(landed.history[0], { line: 0, index: 0 });
  assert.equal(landed.history[landed.history.length - 1]?.line, 1);
  assert.ok(landed.history[landed.history.length - 1]!.index < expectedWordStart);

  // Stepping back via history returns to earlier words instead of jumping character-by-character.
  const popped = landed.history.pop();
  assert.ok(popped);
  assert.ok(popped.index < expectedWordStart);

  // Katakana loanwords with prolonged sound mark (ー) stay a single segmented word.
  assert.deepEqual(lastWord(["美味しいラーメン"], "ja"), { line: 0, index: 4 });
  assert.deepEqual(lastWord(["コーヒー"], "ja"), { line: 0, index: 0 });
});

test("lastWord falls back safely when Intl.Segmenter is unavailable or throws", () => {
  const throwingSegmenter: WordSegmenterCtor = function () {
    throw new Error("segmenter unsupported");
  } as unknown as WordSegmenterCtor;

  assert.deepEqual(lastWord(["日本語テスト"], "japanese", null), { line: 0, index: 5 });
  assert.deepEqual(lastWord(["日本語テスト"], "japanese", throwingSegmenter), {
    line: 0,
    index: 5,
  });
  assert.deepEqual(lastWord(["Hello 日本語"], "japanese", null), { line: 0, index: 8 });
  assert.deepEqual(prevWord(["日本語テスト"], { line: 0, index: 5 }), { line: 0, index: 4 });
});

test("pendingCueJump keeps Word lookup engaged, tracks monotonic tokens, and clears safely", () => {
  __resetLookupNavSessionForTest();
  assert.equal(isLookupNavActive(), false);
  assert.equal(isLookupEngaged(), false);

  enterLookupNavSession(true);
  assert.equal(isLookupNavActive(), true);
  assert.equal(isLookupEngaged(), true);
  assert.equal(getLookupNavSession().pausedByNav, true);

  const first = beginLookupCueJump({
    dir: 1,
    landing: "first",
    fromText: "One",
    fromLines: ["One"],
    fromStartSec: 10,
    fromEndSec: 12,
    fromNavPos: { line: 0, index: 0 },
    nowMs: 1000,
  });
  const second = beginLookupCueJump({
    dir: 1,
    landing: "first",
    fromText: "One",
    fromLines: ["One"],
    fromStartSec: 10,
    fromEndSec: 12,
    fromNavPos: { line: 0, index: 0 },
    nowMs: 1020,
  });
  assert.ok(second.token > first.token);

  // Clearing with an obsolete token does NOT drop the newer jump.
  clearLookupCueJump(first.token);
  assert.equal(getLookupNavSession().pendingJump?.token, second.token);

  // Stale token arrival is ignored even if subText cleared temporarily during seek.
  const stale = resolveCueJumpArrival({
    pending: second,
    token: first.token,
    text: "",
    startSec: 0,
    nowMs: 1050,
  });
  assert.equal(stale.kind, "ignore-stale");

  // Blank subText during seek keeps waiting and keeps nav active for anti-flicker hold.
  const waiting = resolveCueJumpArrival({
    pending: second,
    token: second.token,
    text: "",
    startSec: 0,
    nowMs: 1080,
  });
  assert.equal(waiting.kind, "wait");
  assert.equal(isLookupNavActive(), true);
  assert.equal(isLookupEngaged(), true);

  // Landing on the new cue picks first word and clears pending jump.
  const landed = resolveCueJumpArrival({
    pending: second,
    token: second.token,
    text: "Two words",
    startSec: 13,
    langTag: "english",
    nowMs: 1120,
  });
  assert.equal(landed.kind, "land");
  if (landed.kind === "land") {
    assert.deepEqual(landed.pos, { line: 0, index: 0 });
    assert.deepEqual(landed.history, []);
  }
  clearLookupCueJump(second.token);
  assert.equal(getLookupNavSession().pendingJump, null);

  const exited = exitLookupNavSession();
  assert.equal(exited.pausedByNav, true);
  assert.equal(isLookupNavActive(), false);
  __resetLookupNavSessionForTest();
});

test("findNextSelectableCueTarget skips wordless cues, respects hop cap, and handles boundaries", () => {
  const cues = [
    { start: 1, end: 3, text: "First line" },
    { start: 4, end: 5, text: "..." },
    { start: 6, end: 7, text: "♪" },
    { start: 8, end: 9, text: "—" },
    { start: 10, end: 12, text: "Second line" },
    { start: 13, end: 14, text: "..." },
    { start: 15, end: 16, text: "♪" },
    { start: 17, end: 18, text: "—" },
    { start: 19, end: 20, text: "---" },
    { start: 21, end: 22, text: "***" },
    { start: 23, end: 24, text: "!!!" },
    { start: 25, end: 27, text: "Too far" },
  ];

  // Forward past 3 wordless cues lands slightly inside "Second line".
  const forward = findNextSelectableCueTarget(cues, 1, 1);
  assert.ok(forward);
  assert.equal(forward.cueStartSec, 10);
  assert.equal(forward.skippedWordless, 3);
  assert.ok(forward.targetSubSec > 10 && forward.targetSubSec < 10.05);

  // Backward from "Second line" skips the 3 wordless cues back to "First line".
  const backward = findNextSelectableCueTarget(cues, 10, -1);
  assert.ok(backward);
  assert.equal(backward.cueStartSec, 1);
  assert.equal(backward.skippedWordless, 3);

  // Boundary at start and end returns null (graceful no-op).
  assert.equal(findNextSelectableCueTarget(cues, 1, -1), null);
  assert.equal(findNextSelectableCueTarget(cues, 25, 1), null);

  // Exceeding MAX_WORDLESS_CUE_HOPS (6 wordless cues between 10 and 25) stops safely.
  assert.equal(findNextSelectableCueTarget(cues, 10, 1, MAX_WORDLESS_CUE_HOPS), null);
});

test("resolveCueJumpArrival handles wordless embedded hops, duplicate lines after settle, and timeout", () => {
  __resetLookupNavSessionForTest();
  const pending = beginLookupCueJump({
    dir: -1,
    landing: "last",
    fromText: "Same line",
    fromLines: ["Same line"],
    fromStartSec: 20,
    fromEndSec: 22,
    fromNavPos: { line: 0, index: 0 },
    nowMs: 5000,
  });

  // Same text with moved startSec waits until settled to avoid sub-start/sub-text event races.
  assert.equal(
    resolveCueJumpArrival({
      pending,
      token: pending.token,
      text: "Same line",
      startSec: 15,
      langTag: "english",
      nowMs: 5020,
      settled: false,
    }).kind,
    "wait",
  );
  // Once settled, consecutive identical cue lands on its last word.
  const settledRes = resolveCueJumpArrival({
    pending,
    token: pending.token,
    text: "Same line",
    startSec: 15,
    langTag: "english",
    nowMs: 5070,
    settled: true,
  });
  assert.equal(settledRes.kind, "land");
  if (settledRes.kind === "land") {
    assert.deepEqual(settledRes.pos, { line: 0, index: 5 });
    assert.deepEqual(settledRes.history, [{ line: 0, index: 0 }]);
  }

  // Wordless embedded cue triggers skip-wordless until hop cap.
  let cur = pending;
  for (let hop = 0; hop < MAX_WORDLESS_CUE_HOPS; hop++) {
    const start = 14 - hop;
    const r = resolveCueJumpArrival({
      pending: cur,
      token: cur.token,
      text: "♪ ♪",
      startSec: start,
      nowMs: 5100,
    });
    assert.equal(r.kind, "skip-wordless");
    cur = advanceLookupCueJumpHop(cur.token, {
      lastSkippedText: "♪ ♪",
      lastSkippedStartSec: start,
      nowMs: 5100,
    })!;
    assert.ok(cur);
    // Re-evaluating the same skipped wordless cue waits instead of burning the hop budget.
    assert.equal(
      resolveCueJumpArrival({
        pending: cur,
        token: cur.token,
        text: "♪ ♪",
        startSec: start,
        nowMs: 5105,
      }).kind,
      "wait",
    );
  }
  assert.equal(advanceLookupCueJumpHop(cur.token, { nowMs: 5100 }), null);
  assert.equal(
    resolveCueJumpArrival({
      pending: cur,
      token: cur.token,
      text: "♪",
      startSec: 8,
      nowMs: 5110,
    }).kind,
    "noop-limit",
  );

  // Past deadline resolves to timeout (graceful no-op).
  assert.equal(
    resolveCueJumpArrival({
      pending: cur,
      token: cur.token,
      text: "",
      startSec: 0,
      nowMs: cur.deadlineMs + 1,
    }).kind,
    "timeout",
  );
  __resetLookupNavSessionForTest();
});
