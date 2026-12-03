import assert from "node:assert/strict";
import test from "node:test";
import { aiSubtitleOriginalUrl } from "../src/components/player/subtitle-menu/ai-subtitles-store.ts";
import {
  getAiPreferredLoadState,
  isAiRememberedPlaybackChoice,
  isReadyForPreferredAiAutoload,
  publishAiPreferredLoadState,
  shouldDeferAutoSubtitleToAi,
  type AiPreferredAutoloadReadinessParams,
} from "../src/lib/ai-subtitles/autoload-guard.ts";
import { restoreHarness, subtitleTrack } from "./helpers/subtitle-memory-harness.ts";

function readyBase(
  overrides?: Partial<AiPreferredAutoloadReadinessParams>,
): AiPreferredAutoloadReadinessParams {
  return {
    desktopMpv: true,
    enabled: true,
    cacheEnabled: true,
    preferCachedOnLoad: true,
    isLive: false,
    hasSubtitlePreselect: false,
    firstFrameReady: true,
    status: "playing",
    hasMpvInfo: true,
    durationSec: 1420,
    resolutionSettled: true,
    listingMatchesCurrentScopeAndAudio: true,
    ...overrides,
  };
}

test("isReadyForPreferredAiAutoload waits for late mpv duration, firstFrameReady, resolutionSettled, and matching listing", () => {
  assert.equal(isReadyForPreferredAiAutoload(readyBase()), true);

  assert.equal(isReadyForPreferredAiAutoload(readyBase({ firstFrameReady: false })), false);
  assert.equal(isReadyForPreferredAiAutoload(readyBase({ status: "loading" })), false);
  assert.equal(isReadyForPreferredAiAutoload(readyBase({ durationSec: 0 })), false);
  assert.equal(isReadyForPreferredAiAutoload(readyBase({ hasMpvInfo: false })), false);
  assert.equal(isReadyForPreferredAiAutoload(readyBase({ resolutionSettled: false })), false);
  assert.equal(
    isReadyForPreferredAiAutoload(readyBase({ listingMatchesCurrentScopeAndAudio: false })),
    false,
  );
  assert.equal(isReadyForPreferredAiAutoload(readyBase({ hasSubtitlePreselect: true })), false);
  assert.equal(isReadyForPreferredAiAutoload(readyBase({ preferCachedOnLoad: false })), false);
});

test("shouldDeferAutoSubtitleToAi protects cached AI priority on reopen while respecting manual switches", () => {
  const aiUrl = aiSubtitleOriginalUrl("abc123");
  const aiTrack = { originalUrl: aiUrl, url: aiUrl, provider: "AI", selected: true };
  const addonTrack = {
    originalUrl: "https://sub.addons.example/en.srt",
    url: "https://sub.addons.example/en.srt",
    provider: "OpenSubtitles",
    selected: false,
  };

  // While AI cache lookup or injection is still running, normal autoload/restore/subsOff must defer.
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: true,
      canAutoSelectSubtitle: true,
      aiLoadStatus: "checking",
      appliedAiTrackUrl: null,
      currentSelectedTrack: null,
      subtitleTracks: [],
    }),
    true,
  );
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: true,
      canAutoSelectSubtitle: true,
      aiLoadStatus: "applying",
      appliedAiTrackUrl: null,
      currentSelectedTrack: null,
      subtitleTracks: [],
    }),
    true,
  );

  // Brief IPC gap right after mpv_sub_add before track-list event arrives: still defers.
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: true,
      canAutoSelectSubtitle: true,
      aiLoadStatus: "applied",
      appliedAiTrackUrl: aiUrl,
      currentSelectedTrack: null,
      subtitleTracks: [addonTrack],
    }),
    true,
  );

  // Once AI track is selected in mpv, late addons / remembered subs must NOT overwrite it.
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: true,
      canAutoSelectSubtitle: true,
      aiLoadStatus: "applied",
      appliedAiTrackUrl: aiUrl,
      currentSelectedTrack: aiTrack,
      subtitleTracks: [aiTrack, addonTrack],
    }),
    true,
  );

  // The moment the user manually picks another subtitle (or turns Off), canAutoSelectSubtitle becomes false.
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: true,
      canAutoSelectSubtitle: false,
      aiLoadStatus: "applied",
      appliedAiTrackUrl: aiUrl,
      currentSelectedTrack: addonTrack,
      subtitleTracks: [aiTrack, addonTrack],
    }),
    false,
  );

  // When no exact-release cached AI sub exists ("none") or setting is disabled, autoload proceeds normally.
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: true,
      canAutoSelectSubtitle: true,
      aiLoadStatus: "none",
      appliedAiTrackUrl: null,
      currentSelectedTrack: null,
      subtitleTracks: [addonTrack],
    }),
    false,
  );
  assert.equal(
    shouldDeferAutoSubtitleToAi({
      aiEnabled: true,
      aiCacheEnabled: true,
      preferCachedOnLoad: false,
      canAutoSelectSubtitle: true,
      aiLoadStatus: "checking",
      appliedAiTrackUrl: null,
      currentSelectedTrack: null,
      subtitleTracks: [],
    }),
    false,
  );
});

test("isAiRememberedPlaybackChoice identifies AI history entries without flagging addon/embedded tracks", () => {
  assert.equal(isAiRememberedPlaybackChoice({ provider: "AI" }), true);
  assert.equal(
    isAiRememberedPlaybackChoice({ source: aiSubtitleOriginalUrl("deadbeef") }),
    true,
  );
  assert.equal(
    isAiRememberedPlaybackChoice({ provider: "OpenSubtitles", source: "https://example.com/a.srt" }),
    false,
  );
  assert.equal(isAiRememberedPlaybackChoice(null), false);
});

test("publishAiPreferredLoadState isolates status per mediaUrl across episode transitions", () => {
  const ep1 = "https://torbox.app/dl/token1/s01e01.mkv";
  const ep2 = "https://torbox.app/dl/token2/s01e02.mkv";

  publishAiPreferredLoadState({
    mediaUrl: ep1,
    status: "applied",
    appliedTrackUrl: aiSubtitleOriginalUrl("key-ep1"),
  });
  assert.equal(getAiPreferredLoadState(ep1).status, "applied");
  assert.equal(getAiPreferredLoadState(ep2).status, "idle");
  assert.equal(getAiPreferredLoadState(ep2).appliedTrackUrl, null);

  publishAiPreferredLoadState(null);
  assert.equal(getAiPreferredLoadState(ep1).status, "idle");
});

test("use-track-autoload restore effect defers to preferred AI subtitles and ignores AI history entries", () => {
  const track5 = subtitleTrack("5");
  const rememberedAddon = {
    source: track5.url,
    subId: track5.subId,
    provider: track5.provider,
    release: track5.release,
    lang: track5.lang,
    streamKey: "torrent:fixture:0",
    updatedAt: 1000,
  };
  const h = restoreHarness(rememberedAddon, [{ ...track5, selected: false }]);
  h.scope.deferToPreferredAi = () => true;
  h.run();
  assert.deepEqual(h.picks, []);
  assert.deepEqual(h.adds, []);

  // Even if preferCachedOnLoad is turned off later, an AI entry in playback history must never
  // re-add ai-subtitles:// via standard subtitle restore or emit a failure toast.
  const aiUrl = aiSubtitleOriginalUrl("cached-ai-key");
  const toasts: string[] = [];
  const hAi = restoreHarness(
    {
      source: aiUrl,
      provider: "AI",
      lang: "en",
      streamKey: "torrent:fixture:0",
      updatedAt: 1000,
    },
    [],
  );
  hAi.scope.rememberedSession = {
    subtitle: {
      external: true,
      provider: "AI",
      source: aiUrl,
      lang: "en",
    },
  } as unknown as null;
  hAi.scope.emitListToast = (msg: string) => {
    toasts.push(msg);
  };
  hAi.run();
  assert.deepEqual(hAi.picks, []);
  assert.deepEqual(hAi.adds, []);
  assert.deepEqual(toasts, []);
});

