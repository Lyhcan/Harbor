import assert from "node:assert/strict";
import test from "node:test";
import {
  createPlaybackDelayTracker,
  evaluateAutomationDecision,
  formatAutomationBadgeKey,
  hasAvailableDialogueSubtitle,
  isForcedOrSignsTrack,
  resolveEffectiveAutomation,
  resolveSmartMenuAutomationUi,
} from "../src/lib/ai-subtitles/automation.ts";
import {
  buildSeriesIdentity,
  lookupSeriesPreference,
  updateSeriesPreferencesMap,
} from "../src/lib/ai-subtitles/series-identity.ts";
import {
  disableSessionAuto,
  enableSessionAuto,
  getSessionAutoSnapshot,
  isSessionAutoActiveFor,
  reconcileSessionAutoForNavigation,
  registerLinkedSeriesKeys,
  resetSessionAutoForTests,
} from "../src/lib/ai-subtitles/session-auto.ts";
import type { CachedTrackSummary } from "../src/lib/ai-subtitles/client.ts";
import type { TrackInfo } from "../src/lib/player/bridge.ts";
import type { PlayerSrc } from "../src/lib/view.ts";

function makeDecisionInput(
  overrides: Partial<Parameters<typeof evaluateAutomationDecision>[0]> = {},
): Parameters<typeof evaluateAutomationDecision>[0] {
  return {
    enabled: true,
    desktopMpv: true,
    isLive: false,
    hasValidConfig: true,
    durationSec: 24 * 60,
    preferCachedOnLoad: true,
    hasExactCompleteCache: false,
    hasResumablePartialCache: false,
    seriesMode: "inherit",
    sessionActive: false,
    globalAutoMode: "off",
    isJobRunning: false,
    suppressedForCurrentPlay: false,
    bypassDelay: false,
    delayElapsed: true,
    subtitlesSettled: true,
    hasDialogueSubtitle: false,
    autoMaxDurationMinutes: 90,
    ...overrides,
  };
}

function makeSubTrack(overrides: Partial<TrackInfo> = {}): TrackInfo {
  return {
    id: "sub-1",
    label: "English",
    lang: "eng",
    kind: "subtitle",
    selected: false,
    ...overrides,
  };
}

function makeSrc(overrides: Partial<PlayerSrc> = {}): PlayerSrc {
  return {
    meta: { id: "tt0903747", type: "series", name: "Breaking Bad" },
    episode: { season: 1, episode: 1, name: "Pilot" },
    url: "https://cdn.example.com/Breaking.Bad.S01E01.mkv",
    title: "Breaking Bad",
    ...overrides,
  };
}

test("decision hierarchy enforces safety guards, zero-cost cache, series override, session auto, and global mode", () => {
  // 1. Absolute guards block paid calls even when series rule is always
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({ enabled: false, seriesMode: "always" }),
    ),
    { action: "none", reason: "disabled" },
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({ desktopMpv: false, seriesMode: "always" }),
    ),
    { action: "none", reason: "not-desktop" },
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({ isLive: true, seriesMode: "always" }),
    ),
    { action: "none", reason: "live" },
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({ hasValidConfig: false, seriesMode: "always" }),
    ),
    { action: "none", reason: "invalid-config" },
  );

  // 2. Exact complete cache NEVER triggers paid generation, even in Always mode
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        hasExactCompleteCache: true,
        seriesMode: "always",
        globalAutoMode: "always",
      }),
    ),
    { action: "load-cache" },
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        hasExactCompleteCache: true,
        preferCachedOnLoad: false,
        seriesMode: "missing",
      }),
    ),
    { action: "load-cache" },
  );

  // 3. Partial cache resumes instead of restarting from scratch
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        hasResumablePartialCache: true,
        seriesMode: "always",
      }),
    ),
    { action: "resume" },
  );

  // 4. Permanent series override beats session and global rules
  assert.deepEqual(
    resolveEffectiveAutomation({
      seriesMode: "never",
      sessionActive: true,
      globalAutoMode: "always",
    }),
    { mode: "never", source: "series" },
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        seriesMode: "never",
        sessionActive: true,
        globalAutoMode: "always",
      }),
    ),
    { action: "none", reason: "series-never" },
  );

  // 5. Session mode beats global=off when series=inherit
  assert.deepEqual(
    resolveEffectiveAutomation({
      seriesMode: "inherit",
      sessionActive: true,
      globalAutoMode: "off",
    }),
    { mode: "always", source: "session" },
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        seriesMode: "inherit",
        sessionActive: true,
        globalAutoMode: "off",
      }),
    ),
    { action: "generate" },
  );

  // 6. Global mode applies when series=inherit and session is off
  assert.deepEqual(
    resolveEffectiveAutomation({
      seriesMode: "inherit",
      sessionActive: false,
      globalAutoMode: "missing",
    }),
    { mode: "missing", source: "global" },
  );
});

test("playback delay tracker counts only active playing time, pauses on buffer/pause, and resets on audio change", () => {
  const tracker = createPlaybackDelayTracker(10);
  tracker.onAudioTrackChanged("idx:0|lang:en|title:|codec:aac");

  // Not playing or buffering or before first frame -> zero progress
  assert.equal(
    tracker.tick(5000, {
      isPlaying: false,
      firstFrameReady: true,
      buffering: false,
      hasValidDuration: true,
    }),
    false,
  );
  assert.equal(
    tracker.tick(5000, {
      isPlaying: true,
      firstFrameReady: true,
      buffering: true,
      hasValidDuration: true,
    }),
    false,
  );
  assert.equal(
    tracker.tick(5000, {
      isPlaying: true,
      firstFrameReady: false,
      buffering: false,
      hasValidDuration: true,
    }),
    false,
  );
  assert.equal(tracker.getPlayedMs(), 0);
  assert.equal(tracker.remainingSeconds(), 10);

  // Real playback advances
  assert.equal(
    tracker.tick(6000, {
      isPlaying: true,
      firstFrameReady: true,
      buffering: false,
      hasValidDuration: true,
    }),
    false,
  );
  assert.equal(tracker.remainingSeconds(), 4);

  // Switching audio track resets countdown cleanly
  tracker.onAudioTrackChanged("idx:1|lang:ja|title:|codec:aac");
  assert.equal(tracker.getPlayedMs(), 0);
  assert.equal(tracker.remainingSeconds(), 10);

  // Reaches 10s of real playback
  assert.equal(
    tracker.tick(10000, {
      isPlaying: true,
      firstFrameReady: true,
      buffering: false,
      hasValidDuration: true,
    }),
    true,
  );
  assert.equal(tracker.isDone(), true);

  // Manual generation cancels delay cleanly
  tracker.reset();
  tracker.cancel();
  assert.equal(
    tracker.tick(15000, {
      isPlaying: true,
      firstFrameReady: true,
      buffering: false,
      hasValidDuration: true,
    }),
    false,
  );
  assert.equal(tracker.isCancelled(), true);
});

test("anti-loop suppression blocks re-trigger after cancel/error/dismiss, while mid-episode activation re-evaluates immediately", () => {
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        seriesMode: "always",
        suppressedForCurrentPlay: true,
      }),
    ),
    { action: "none", reason: "suppressed" },
  );

  // Immediate mid-episode activation bypasses delay while honoring When missing and duration guard
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        seriesMode: "always",
        delayElapsed: false,
        bypassDelay: true,
      }),
    ),
    { action: "generate" },
  );

  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        seriesMode: "missing",
        delayElapsed: false,
        bypassDelay: true,
        subtitlesSettled: true,
        hasDialogueSubtitle: true,
      }),
    ),
    { action: "skip-subtitle-available" },
  );

  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        seriesMode: "always",
        delayElapsed: false,
        bypassDelay: true,
        durationSec: 120 * 60,
        autoMaxDurationMinutes: 90,
      }),
    ),
    {
      action: "confirm-long-video",
      durationMinutes: 120,
      limitMinutes: 90,
      canResume: false,
    },
  );
});

test("When missing ignores Forced, Signs & Songs, and Other release AI tracks, and waits until subtitles settle", () => {
  assert.equal(isForcedOrSignsTrack(makeSubTrack({ forced: true })), true);
  assert.equal(isForcedOrSignsTrack(makeSubTrack({ foreignOnly: true })), true);
  assert.equal(isForcedOrSignsTrack(makeSubTrack({ title: "English [Signs & Songs]" })), true);
  assert.equal(isForcedOrSignsTrack(makeSubTrack({ label: "Portuguese (Placas)" })), true);
  assert.equal(isForcedOrSignsTrack(makeSubTrack({ title: "Signs Only" })), true);
  assert.equal(isForcedOrSignsTrack(makeSubTrack({ title: "Full Subtitles" })), false);

  const forcedOnlyTracks: TrackInfo[] = [
    makeSubTrack({ id: "1", lang: "en", forced: true, title: "English Forced" }),
    makeSubTrack({ id: "2", lang: "en", title: "Signs & Songs", label: "Signs & Songs" }),
    makeSubTrack({
      id: "3",
      lang: "en",
      external: true,
      provider: "AI",
      originalUrl: "ai-subtitles://other-release-key",
      autoSelectionEligible: false,
      title: "AI · Whisper · English · Other release",
    }),
    makeSubTrack({ id: "4", lang: "es", title: "Spanish Full" }),
  ];

  const listing: CachedTrackSummary[] = [
    {
      key: "other-release-key",
      model: "whisper-large-v3",
      language: "en",
      audioTrackKey: "idx:0|lang:ja",
      audioTrackLabel: "Japanese",
      audioOrdinal: 0,
      hasMultipleAudioTracks: false,
      mediaTitle: "Anime Ep 1",
      season: 1,
      episode: 1,
      cueCount: 300,
      completedChunks: 10,
      totalChunks: 10,
      percent: 100,
      isPartial: false,
      exactRelease: false,
      matchesActiveAudio: true,
      matchesActiveKey: false,
      updatedAt: 1000,
      renderedPath: null,
    },
  ];

  assert.equal(
    hasAvailableDialogueSubtitle(forcedOnlyTracks, ["English", "Portuguese"], listing),
    false,
  );

  // Unsettled addons keep decision in wait-subtitles
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        globalAutoMode: "missing",
        subtitlesSettled: false,
        hasDialogueSubtitle: false,
      }),
    ),
    { action: "wait-subtitles" },
  );

  // Full dialogue subtitle in preferred language skips paid generation
  const withDialogue = [
    ...forcedOnlyTracks,
    makeSubTrack({ id: "5", lang: "pt-br", title: "Portuguese (Brazil)" }),
  ];
  assert.equal(
    hasAvailableDialogueSubtitle(withDialogue, ["English", "Portuguese"], listing),
    true,
  );
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        globalAutoMode: "missing",
        subtitlesSettled: true,
        hasDialogueSubtitle: true,
      }),
    ),
    { action: "skip-subtitle-available" },
  );
});

test("long video duration guard pauses auto generation and disables when limit is 0", () => {
  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        globalAutoMode: "always",
        durationSec: 95 * 60,
        autoMaxDurationMinutes: 90,
        hasResumablePartialCache: true,
      }),
    ),
    {
      action: "confirm-long-video",
      durationMinutes: 95,
      limitMinutes: 90,
      canResume: true,
    },
  );

  assert.deepEqual(
    evaluateAutomationDecision(
      makeDecisionInput({
        globalAutoMode: "always",
        durationSec: 180 * 60,
        autoMaxDurationMinutes: 0,
      }),
    ),
    { action: "generate" },
  );
});

test("session automation survives PlayerView unmount, picker, same-series detail, and linked anime cours; turns off on new title", () => {
  resetSessionAutoForTests();

  // Link split-cour anime entries (Part 1 & Part 2)
  registerLinkedSeriesKeys(["kitsu:1001", "kitsu:1002", "tt5555555"]);
  enableSessionAuto({
    canonicalKey: "kitsu:1001",
    candidateKeys: ["kitsu:1001"],
    displayTitle: "Frieren",
  });

  // Unmounting PlayerView for Picker -> still active
  reconcileSessionAutoForNavigation({
    kind: "picker",
    candidateKeys: ["kitsu:1001"],
  });
  assert.equal(isSessionAutoActiveFor(["kitsu:1001"]), true);

  // Returning to series detail page or other shell views -> still active
  reconcileSessionAutoForNavigation({
    kind: "meta",
    candidateKeys: ["kitsu:1001"],
  });
  assert.equal(getSessionAutoSnapshot() != null, true);

  reconcileSessionAutoForNavigation({ kind: "other" });
  assert.equal(getSessionAutoSnapshot() != null, true);

  // Advancing into Part 2 (linked anime entry kitsu:1002) -> stays active!
  reconcileSessionAutoForNavigation({
    kind: "player",
    candidateKeys: ["kitsu:1002"],
  });
  assert.equal(isSessionAutoActiveFor(["kitsu:1002"]), true);
  assert.equal(getSessionAutoSnapshot() != null, true);

  // Opening a different show -> turns off automatically
  reconcileSessionAutoForNavigation({
    kind: "player",
    candidateKeys: ["tt9999999"],
  });
  assert.equal(getSessionAutoSnapshot(), null);
  assert.equal(isSessionAutoActiveFor(["kitsu:1001"]), false);

  // Live stream also disables active session
  enableSessionAuto({
    canonicalKey: "tt0903747",
    candidateKeys: ["tt0903747"],
    displayTitle: "Breaking Bad",
  });
  reconcileSessionAutoForNavigation({ kind: "player", isLive: true });
  assert.equal(getSessionAutoSnapshot(), null);
  disableSessionAuto();
});

test("per-series preferences propagate across linked anime IDs and loose local files stay isolated", () => {
  const animeSrcCour2 = makeSrc({
    meta: { id: "kitsu:2002", type: "series", name: "Jujutsu Kaisen 2nd Season" },
    episode: { season: 1, episode: 1, kitsuStreamId: "kitsu:2002:1", sourceMetaId: "kitsu:2002" },
    isAnime: true,
  });
  const identityCour2 = buildSeriesIdentity({
    src: animeSrcCour2,
    franchiseRootId: "kitsu:2001",
    resolvedImdbId: "tt12343534",
  });
  assert.equal(identityCour2.canonicalKey, "kitsu:2001");
  assert.deepEqual(identityCour2.candidateKeys, [
    "kitsu:2001",
    "kitsu:2002",
    "tt12343534",
  ]);

  let prefs = updateSeriesPreferencesMap(
    { "kitsu:2002": { mode: "always", title: "Old alias" } },
    {
      canonicalKey: identityCour2.canonicalKey!,
      candidateKeys: identityCour2.candidateKeys,
      mode: "missing",
      title: "Jujutsu Kaisen",
    },
  );
  assert.equal(prefs["kitsu:2002"], undefined);
  assert.deepEqual(prefs["kitsu:2001"], { mode: "missing", title: "Jujutsu Kaisen" });
  assert.equal(
    lookupSeriesPreference(prefs, ["kitsu:2002", "kitsu:2001"])?.pref.mode,
    "missing",
  );

  // Loose uncataloged local files must NEVER collapse under a generic "local:" key
  const localA = buildSeriesIdentity({
    src: makeSrc({
      meta: { id: "local:abc123", type: "movie", name: "Clip A" },
      episode: undefined,
      url: "C:\\Videos\\Clip A.mkv",
    }),
  });
  const localB = buildSeriesIdentity({
    src: makeSrc({
      meta: { id: "local:def456", type: "movie", name: "Clip B" },
      episode: undefined,
      url: "C:\\Videos\\Clip B.mp4",
    }),
  });
  assert.equal(localA.isStandaloneLocal, true);
  assert.equal(localB.isStandaloneLocal, true);
  assert.notEqual(localA.canonicalKey, localB.canonicalKey);
  assert.notEqual(localA.canonicalKey, "local:");
  assert.notEqual(localB.canonicalKey, "local:");

  // Live IPTV streams have no series key
  const live = buildSeriesIdentity({
    src: makeSrc({ meta: { id: "iptv:news1", type: "tv", name: "News" }, isLive: true }),
  });
  assert.equal(live.canonicalKey, null);
  assert.deepEqual(live.candidateKeys, []);
});

test("smart menu hides redundant session toggle when covered by permanent or global automation", () => {
  // Uncovered series + global off -> show session toggle
  const uncovered = resolveSmartMenuAutomationUi({
    canUseSession: true,
    seriesMode: "inherit",
    sessionActive: false,
    globalAutoMode: "off",
  });
  assert.equal(uncovered.showSessionToggle, true);
  assert.equal(uncovered.statusBadge, null);

  // Covered by permanent series rule -> hide toggle, show clean status
  const bySeries = resolveSmartMenuAutomationUi({
    canUseSession: true,
    seriesMode: "always",
    sessionActive: false,
    globalAutoMode: "off",
  });
  assert.equal(bySeries.showSessionToggle, false);
  assert.equal(
    formatAutomationBadgeKey(bySeries.statusBadge!),
    "Auto: Always (series rule)",
  );

  // Covered by global mode -> hide toggle, show clean status
  const byGlobal = resolveSmartMenuAutomationUi({
    canUseSession: true,
    seriesMode: "inherit",
    sessionActive: false,
    globalAutoMode: "missing",
  });
  assert.equal(byGlobal.showSessionToggle, false);
  assert.equal(
    formatAutomationBadgeKey(byGlobal.statusBadge!),
    "Auto: When missing (global)",
  );

  // Standalone local file -> session toggle unavailable
  const standalone = resolveSmartMenuAutomationUi({
    canUseSession: false,
    seriesMode: "inherit",
    sessionActive: false,
    globalAutoMode: "off",
  });
  assert.equal(standalone.showSessionToggle, false);
  assert.equal(standalone.statusBadge, null);
});
