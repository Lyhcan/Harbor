import assert from "node:assert/strict";
import test from "node:test";
import {
  PROGRESSIVE_COALESCE_MS,
  PROGRESSIVE_MAX_DEFER_MS,
  coveredAheadSec,
  createDeferredSubtitleUpdater,
  evaluateProgressiveReloadPolicy,
  mergeTimeRanges,
  rangesOnlyExtendBehind,
  resolveAiQuickToggleAction,
  resolveAiRegenerateAction,
  resolveProgressiveTrackState,
  shouldHoldReloadBlankFrame,
  shouldRestoreCompleteTrackAfterRegenerateCancel,
} from "../src/lib/ai-subtitles/progressive.ts";
import {
  isLookupEngaged,
  setLookupNavActive,
  setLookupPopupOpen,
  subscribeLookupEngagement,
} from "../src/lib/player/lookup-nav.ts";
import { HOTKEYS, effectiveBinding } from "../src/lib/hotkeys.ts";
import {
  CONTROL_META,
  CONTROL_STATES,
  DEFAULT_DEFAULT_CONFIG,
  DEFAULT_STREMIO_CONFIG,
} from "../src/lib/player-chrome.ts";

test("progressive subtitle updates defer while Yomitan popup or Word lookup is active and flush newest on close", async () => {
  const popupOwner = {};
  const applied: string[] = [];
  const updater = createDeferredSubtitleUpdater<string>(isLookupEngaged, (value) => {
    applied.push(value);
  });
  const unsub = subscribeLookupEngagement(() => {
    if (!isLookupEngaged()) void updater.flush();
  });

  try {
    // When idle, update applies immediately.
    assert.equal(await updater.push("chunk-1"), "applied");
    assert.deepEqual(applied, ["chunk-1"]);

    // Open Yomitan lookup popup: updates defer and coalesce to latest.
    setLookupPopupOpen(popupOwner, true);
    assert.equal(isLookupEngaged(), true);
    assert.equal(await updater.push("chunk-2"), "deferred");
    assert.equal(await updater.push("chunk-3"), "deferred");
    assert.equal(updater.hasPending(), true);
    assert.deepEqual(applied, ["chunk-1"]);

    // Closing popup flushes only the latest coalesced update automatically.
    setLookupPopupOpen(popupOwner, false);
    assert.equal(isLookupEngaged(), false);
    // Allow microtask queue in flush() to settle.
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(updater.hasPending(), false);
    assert.deepEqual(applied, ["chunk-1", "chunk-3"]);

    // Keyboard Word lookup mode also blocks updates until exited.
    setLookupNavActive(true);
    assert.equal(await updater.push("chunk-4"), "deferred");
    setLookupNavActive(false);
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(applied, ["chunk-1", "chunk-3", "chunk-4"]);

    // clear() discards any deferred update (e.g. on media change or cancel).
    setLookupPopupOpen(popupOwner, true);
    assert.equal(await updater.push("stale-chunk"), "deferred");
    updater.clear();
    assert.equal(updater.hasPending(), false);
    setLookupPopupOpen(popupOwner, false);
    await new Promise((r) => setTimeout(r, 0));
    assert.deepEqual(applied, ["chunk-1", "chunk-3", "chunk-4"]);
  } finally {
    setLookupPopupOpen(popupOwner, false);
    setLookupNavActive(false);
    unsub();
  }
});

test("resolveProgressiveTrackState preserves primary, secondary, hidden, and user-switched-away states", () => {
  const partialPath = "C:\\Users\\demo\\cache\\rendered\\abc.p.srt";
  const finalPath = "C:\\Users\\demo\\cache\\rendered\\abc.srt";

  // First injection activates if autoActivateTrack is true.
  const initial = resolveProgressiveTrackState({
    existingTrack: undefined,
    autoActivateTrack: true,
    subsHidden: false,
    renderedPath: partialPath,
  });
  assert.deepEqual(initial, {
    select: true,
    secondary: false,
    unhideSubs: true,
    forceReplace: false,
    canReloadInPlace: false,
  });

  // Subsequent progressive chunk on same .p.srt reloads in place and preserves subsHidden=true.
  const reloadHidden = resolveProgressiveTrackState({
    existingTrack: { selected: true, secondary: false, externalFilename: partialPath },
    autoActivateTrack: true,
    subsHidden: true,
    renderedPath: partialPath,
  });
  assert.equal(reloadHidden.select, true);
  assert.equal(reloadHidden.unhideSubs, false);
  assert.equal(reloadHidden.canReloadInPlace, true);

  // Secondary Dual Subtitle track stays secondary on reload and forces replace on 100% final file.
  const secondaryPartial = resolveProgressiveTrackState({
    existingTrack: { selected: false, secondary: true, externalFilename: partialPath },
    autoActivateTrack: true,
    subsHidden: false,
    renderedPath: partialPath,
  });
  assert.equal(secondaryPartial.select, false);
  assert.equal(secondaryPartial.secondary, true);
  assert.equal(secondaryPartial.canReloadInPlace, true);

  const secondaryFinal = resolveProgressiveTrackState({
    existingTrack: { selected: false, secondary: true, externalFilename: partialPath },
    autoActivateTrack: true,
    subsHidden: false,
    renderedPath: finalPath,
  });
  assert.equal(secondaryFinal.select, false);
  assert.equal(secondaryFinal.secondary, true);
  assert.equal(secondaryFinal.forceReplace, true);
  assert.equal(secondaryFinal.canReloadInPlace, false);

  // If user switched to another track while generating, never steal focus back.
  const switchedAway = resolveProgressiveTrackState({
    existingTrack: { selected: false, secondary: false, externalFilename: partialPath },
    autoActivateTrack: true,
    subsHidden: false,
    renderedPath: finalPath,
  });
  assert.equal(switchedAway.select, false);
  assert.equal(switchedAway.secondary, false);
  assert.equal(switchedAway.unhideSubs, false);
});

test("quick toggle and regenerate decisions guard against double triggers and accidental cancel", () => {
  // Left-click while running opens menu instead of cancelling; hotkey is a noop.
  assert.deepEqual(
    resolveAiQuickToggleAction({
      source: "button",
      isRunning: true,
      blockedReason: null,
      hasReadyTrack: false,
      activeAiTrackVisible: false,
    }),
    { kind: "open-menu" },
  );
  assert.deepEqual(
    resolveAiQuickToggleAction({
      source: "hotkey",
      isRunning: true,
      blockedReason: null,
      hasReadyTrack: true,
      activeAiTrackVisible: true,
    }),
    { kind: "noop" },
  );
  assert.deepEqual(
    resolveAiRegenerateAction({ isRunning: true, blockedReason: null }),
    { kind: "noop" },
  );

  // When ready track is visible -> turns off; when ready but off -> turns on; when none -> generates.
  assert.deepEqual(
    resolveAiQuickToggleAction({
      source: "hotkey",
      isRunning: false,
      blockedReason: null,
      hasReadyTrack: true,
      activeAiTrackVisible: true,
    }),
    { kind: "turn-off" },
  );
  assert.deepEqual(
    resolveAiQuickToggleAction({
      source: "button",
      isRunning: false,
      blockedReason: null,
      hasReadyTrack: true,
      activeAiTrackVisible: false,
    }),
    { kind: "turn-on" },
  );
  assert.deepEqual(
    resolveAiQuickToggleAction({
      source: "hotkey",
      isRunning: false,
      blockedReason: null,
      hasReadyTrack: false,
      activeAiTrackVisible: false,
    }),
    { kind: "generate" },
  );
  assert.deepEqual(
    resolveAiRegenerateAction({ isRunning: false, blockedReason: "Missing API key" }),
    { kind: "blocked", reason: "Missing API key" },
  );
});

test("AI subtitle hotkeys exist in Player scope without default conflicts and support clearing", () => {
  const toggleDef = HOTKEYS.find((h) => h.id === "playerAiSubtitlesToggle");
  const regenDef = HOTKEYS.find((h) => h.id === "playerAiSubtitlesRegenerate");
  assert.ok(toggleDef);
  assert.ok(regenDef);
  assert.equal(toggleDef.scope, "Player");
  assert.equal(regenDef.scope, "Player");
  assert.equal(toggleDef.defaultBinding, "ctrl+g");
  assert.equal(regenDef.defaultBinding, "ctrl+alt+g");

  // Verify neither new AI hotkey conflicts with any existing hotkey default across all scopes.
  const toggleMatches = HOTKEYS.filter((h) => h.defaultBinding === "ctrl+g");
  const regenMatches = HOTKEYS.filter((h) => h.defaultBinding === "ctrl+alt+g");
  assert.deepEqual(
    toggleMatches.map((h) => h.id),
    ["playerAiSubtitlesToggle"],
  );
  assert.deepEqual(
    regenMatches.map((h) => h.id),
    ["playerAiSubtitlesRegenerate"],
  );

  // Clearing a binding to "" works via overrides.
  assert.equal(effectiveBinding("playerAiSubtitlesToggle", {}), "ctrl+g");
  assert.equal(
    effectiveBinding("playerAiSubtitlesToggle", { playerAiSubtitlesToggle: "" }),
    "",
  );
  assert.equal(
    effectiveBinding("playerAiSubtitlesRegenerate", { playerAiSubtitlesRegenerate: "alt+r" }),
    "alt+r",
  );
});

test("ai-subtitles control is registered in default and stremio player chrome and Layout Editor", () => {
  assert.equal(CONTROL_META["ai-subtitles"].label, "AI subtitles");
  assert.deepEqual(CONTROL_STATES["ai-subtitles"], [
    "idle",
    "active",
    "generating",
    "rate_limited",
  ]);
  assert.ok(DEFAULT_DEFAULT_CONFIG.controls.some((c) => c.id === "ai-subtitles" && !c.hidden));
  assert.ok(DEFAULT_STREMIO_CONFIG.controls.some((c) => c.id === "ai-subtitles" && !c.hidden));
});

test("cancelling Regenerate restores previous complete track only when a partial preview replaced it", () => {
  assert.equal(
    shouldRestoreCompleteTrackAfterRegenerateCancel({
      ignoreCache: true,
      hadCompleteBefore: true,
      partialApplied: true,
    }),
    true,
  );
  // Cancelling a fresh generation (no prior complete cache) must not try to restore a complete track.
  assert.equal(
    shouldRestoreCompleteTrackAfterRegenerateCancel({
      ignoreCache: false,
      hadCompleteBefore: false,
      partialApplied: true,
    }),
    false,
  );
  // Cancelling Regenerate before any partial subtitle replaced the track leaves the original track untouched.
  assert.equal(
    shouldRestoreCompleteTrackAfterRegenerateCancel({
      ignoreCache: true,
      hadCompleteBefore: true,
      partialApplied: false,
    }),
    false,
  );
});

test("flicker-free progressive reload policy respects gaps, backfill, coalescing, and frontier safety", () => {
  assert.deepEqual(
    mergeTimeRanges([
      [500, 620],
      [0, 120],
      [618.5, 740],
    ]),
    [
      [0, 120],
      [500, 740],
    ],
  );
  assert.equal(coveredAheadSec([[500, 740]], 710), 30);
  assert.equal(coveredAheadSec([[500, 740]], 400), 0);

  // Yomitan lookup always blocks reloads.
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: true,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: false,
      positionSec: 735,
      subDelaySec: 0,
      loadedRanges: [[500, 740]],
      pendingRanges: [[500, 860]],
      isFinal: false,
      elapsedSinceQueuedMs: 5000,
      elapsedSinceLastPushMs: 5000,
    }),
    { action: "blocked-lookup" },
  );

  // First injection applies immediately even mid-speech.
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: false,
      aiTrackVisible: false,
      isPlaying: true,
      hasActiveSubtitleText: true,
      positionSec: 520,
      subDelaySec: 0,
      loadedRanges: [],
      pendingRanges: [[500, 620]],
      isFinal: false,
      elapsedSinceQueuedMs: 0,
      elapsedSinceLastPushMs: 0,
    }),
    { action: "apply-now" },
  );

  // Silent gap with plenty of headroom coalesces brief parallel bursts, then applies cleanly.
  const coalescing = evaluateProgressiveReloadPolicy({
    lookupEngaged: false,
    hasExistingAiTrack: true,
    aiTrackVisible: true,
    isPlaying: true,
    hasActiveSubtitleText: false,
    positionSec: 520,
    subDelaySec: 0,
    loadedRanges: [[500, 620]],
    pendingRanges: [[500, 740]],
    isFinal: false,
    elapsedSinceQueuedMs: 50,
    elapsedSinceLastPushMs: 50,
  });
  assert.equal(coalescing.action, "wait");
  if (coalescing.action === "wait") {
    assert.equal(coalescing.reason, "coalesce");
    assert.equal(coalescing.waitMs, PROGRESSIVE_COALESCE_MS - 50);
  }
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: false,
      positionSec: 520,
      subDelaySec: 0,
      loadedRanges: [[500, 620]],
      pendingRanges: [[500, 740]],
      isFinal: false,
      elapsedSinceQueuedMs: 400,
      elapsedSinceLastPushMs: 400,
    }),
    { action: "apply-now" },
  );

  // Phase 2 backfill behind current position waits during active speech, then flushes on gap or backward seek.
  assert.equal(
    rangesOnlyExtendBehind([[500, 740]], [[0, 120], [500, 740]], 520),
    true,
  );
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: true,
      positionSec: 520,
      subDelaySec: 0,
      loadedRanges: [[500, 740]],
      pendingRanges: [[0, 120], [500, 740]],
      isFinal: false,
      elapsedSinceQueuedMs: 5000,
      elapsedSinceLastPushMs: 5000,
    }),
    { action: "wait", waitMs: null, reason: "backfill" },
  );
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: false,
      positionSec: 520,
      subDelaySec: 0,
      loadedRanges: [[500, 740]],
      pendingRanges: [[0, 120], [500, 740]],
      isFinal: false,
      elapsedSinceQueuedMs: 10,
      elapsedSinceLastPushMs: 10,
    }),
    { action: "apply-now" },
  );
  // Seeking backward into newly backfilled range applies IMMEDIATELY even if paused or mid-speech!
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: true,
      positionSec: 80,
      subDelaySec: 0,
      loadedRanges: [[500, 740]],
      pendingRanges: [[0, 120], [500, 740]],
      isFinal: false,
      elapsedSinceQueuedMs: 0,
      elapsedSinceLastPushMs: 0,
    }),
    { action: "apply-now" },
  );

  // Safety frontier (<= 10s, accounting for subDelaySec): applies IMMEDIATELY even mid-speech.
  // Loaded end = 740. Position = 742, subDelaySec = +8 -> effective subtitle time = 734 (6s ahead <= 10s)!
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: true,
      positionSec: 742,
      subDelaySec: 8,
      loadedRanges: [[500, 740]],
      pendingRanges: [[500, 860]],
      isFinal: false,
      elapsedSinceQueuedMs: 100,
      elapsedSinceLastPushMs: 100,
    }),
    { action: "apply-now" },
  );

  // Paused video applies immediately even with active dialogue and headroom.
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: false,
      hasActiveSubtitleText: true,
      positionSec: 520,
      subDelaySec: 0,
      loadedRanges: [[500, 620]],
      pendingRanges: [[500, 740]],
      isFinal: false,
      elapsedSinceQueuedMs: 50,
      elapsedSinceLastPushMs: 50,
    }),
    { action: "apply-now" },
  );

  // Continuous dialogue with >10s headroom waits up to PROGRESSIVE_MAX_DEFER_MS then applies.
  const waitingDialogue = evaluateProgressiveReloadPolicy({
    lookupEngaged: false,
    hasExistingAiTrack: true,
    aiTrackVisible: true,
    isPlaying: true,
    hasActiveSubtitleText: true,
    positionSec: 520,
    subDelaySec: 0,
    loadedRanges: [[500, 620]],
    pendingRanges: [[500, 740]],
    isFinal: false,
    elapsedSinceQueuedMs: 1000,
    elapsedSinceLastPushMs: 1000,
  });
  assert.equal(waitingDialogue.action, "wait");
  if (waitingDialogue.action === "wait") {
    assert.equal(waitingDialogue.reason, "silent-gap");
    assert.equal(waitingDialogue.waitMs, PROGRESSIVE_MAX_DEFER_MS - 1000);
  }
  assert.deepEqual(
    evaluateProgressiveReloadPolicy({
      lookupEngaged: false,
      hasExistingAiTrack: true,
      aiTrackVisible: true,
      isPlaying: true,
      hasActiveSubtitleText: true,
      positionSec: 520,
      subDelaySec: 0,
      loadedRanges: [[500, 620]],
      pendingRanges: [[500, 740]],
      isFinal: false,
      elapsedSinceQueuedMs: PROGRESSIVE_MAX_DEFER_MS,
      elapsedSinceLastPushMs: PROGRESSIVE_MAX_DEFER_MS,
    }),
    { action: "apply-now" },
  );
});

test("shouldHoldReloadBlankFrame holds transient empty events during sub-reload and releases cleanly", () => {
  assert.equal(
    shouldHoldReloadBlankFrame({
      nowMs: 1050,
      holdUntilMs: 1180,
      nextText: "",
      currentText: "Hello there",
    }),
    true,
  );
  // Real non-empty replacement always passes through immediately.
  assert.equal(
    shouldHoldReloadBlankFrame({
      nowMs: 1050,
      holdUntilMs: 1180,
      nextText: "Updated line",
      currentText: "Hello there",
    }),
    false,
  );
  // Once the 180ms hold window expires, genuine empty clear passes through so text never sticks.
  assert.equal(
    shouldHoldReloadBlankFrame({
      nowMs: 1180,
      holdUntilMs: 1180,
      nextText: "",
      currentText: "Hello there",
    }),
    false,
  );
});
