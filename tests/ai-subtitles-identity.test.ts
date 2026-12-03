import assert from "node:assert/strict";
import test from "node:test";
import type { CachedTrackSummary } from "../src/lib/ai-subtitles/client.ts";
import {
  buildAiSubtitleMediaIdentity,
  buildReleaseFingerprint,
  selectPreferredCachedTrack,
} from "../src/lib/ai-subtitles/identity.ts";
import type { TrackInfo } from "../src/lib/player/bridge.ts";
import type { PlayerSrc } from "../src/lib/view.ts";

function makeSrc(url: string, overrides?: Partial<PlayerSrc>): PlayerSrc {
  return {
    meta: { id: "tt0903747", type: "series", name: "Breaking Bad" },
    episode: { season: 1, episode: 1, name: "Pilot" },
    url,
    title: "Breaking Bad",
    streamRef: {
      infoHash: "ABCDEF1234567890",
      fileIdx: 0,
      addonId: "torrentio",
      resolution: "1080p",
    },
    ...overrides,
  };
}

test("Debrid/TorBox release fingerprint stays identical across changing signed URLs", () => {
  const day1 = makeSrc("https://cdn1.torbox.app/dl/token-abc-111/Breaking.Bad.S01E01.mkv");
  const day2 = makeSrc("https://cdn9.torbox.app/dl/token-xyz-999/Breaking.Bad.S01E01.mkv");

  assert.equal(
    buildReleaseFingerprint({ src: day1, durationSec: 3480 }),
    buildReleaseFingerprint({ src: day2, durationSec: 3481 }),
  );

  // Even without streamRef, signed host/query tokens are stripped from fallback fingerprint.
  const bare1 = makeSrc("https://node-a.real-debrid.com/d/TOKEN111/Episode.mkv?dl=1", {
    streamRef: undefined,
  });
  const bare2 = makeSrc("https://node-b.real-debrid.com/d/TOKEN222/Episode.mkv?dl=2", {
    streamRef: undefined,
  });
  assert.equal(
    buildReleaseFingerprint({ src: bare1, durationSec: 1440 }),
    buildReleaseFingerprint({ src: bare2, durationSec: 1440.4 }),
  );
});

test("Different audio tracks and different releases produce distinct keys under the same episode", () => {
  const audioTracks: TrackInfo[] = [
    { id: "1", label: "English · AAC", lang: "en", title: "Dub", codec: "AAC", kind: "audio", selected: true },
    { id: "2", label: "Japanese · FLAC", lang: "ja", title: "Original", codec: "FLAC", kind: "audio", selected: false },
  ];

  const srcA = makeSrc("https://torbox.app/dl/1/ep.mkv");
  const idA = buildAiSubtitleMediaIdentity({
    src: srcA,
    season: 1,
    episode: 1,
    durationSec: 1440,
    audioTracks,
  });

  const switchedAudio: TrackInfo[] = audioTracks.map((t) => ({
    ...t,
    selected: t.id === "2",
  }));
  const idB = buildAiSubtitleMediaIdentity({
    src: srcA,
    season: 1,
    episode: 1,
    durationSec: 1440,
    audioTracks: switchedAudio,
  });

  assert.equal(idA.episodeKey, idB.episodeKey);
  assert.equal(idA.releaseFingerprint, idB.releaseFingerprint);
  assert.notEqual(idA.audioTrackKey, idB.audioTrackKey);

  const srcOtherRelease = makeSrc("https://torbox.app/dl/2/other.mkv", {
    streamRef: { infoHash: "9999999999999999", fileIdx: 0 },
  });
  const idOther = buildAiSubtitleMediaIdentity({
    src: srcOtherRelease,
    season: 1,
    episode: 1,
    durationSec: 1440,
    audioTracks,
  });
  assert.equal(idA.episodeKey, idOther.episodeKey);
  assert.notEqual(idA.releaseFingerprint, idOther.releaseFingerprint);
});

test("selectPreferredCachedTrack only auto-selects complete exact-release tracks for active audio", () => {
  const base: Omit<CachedTrackSummary, "key" | "isPartial" | "exactRelease" | "matchesActiveAudio" | "matchesActiveKey" | "percent"> = {
    completedChunks: 5,
    totalChunks: 10,
    language: "ja",
    model: "openai/whisper-large-v3",
    provider: "openrouter",
    audioTrackKey: "idx:0|lang:ja",
    audioTrackLabel: "Japanese",
    audioTrackLang: "ja",
    audioOrdinal: 0,
    hasMultipleAudioTracks: false,
    mediaTitle: "Demo",
    season: 1,
    episode: 1,
    updatedAt: 2000,
  };

  const partialExact: CachedTrackSummary = {
    ...base,
    key: "k-partial",
    isPartial: true,
    exactRelease: true,
    matchesActiveAudio: true,
    matchesActiveKey: true,
    percent: 50,
  };
  const otherReleaseComplete: CachedTrackSummary = {
    ...base,
    key: "k-other",
    isPartial: false,
    exactRelease: false,
    matchesActiveAudio: true,
    matchesActiveKey: false,
    percent: 100,
  };
  const wrongAudioComplete: CachedTrackSummary = {
    ...base,
    key: "k-dub",
    isPartial: false,
    exactRelease: true,
    matchesActiveAudio: false,
    matchesActiveKey: false,
    percent: 100,
  };
  const exactComplete: CachedTrackSummary = {
    ...base,
    key: "k-exact",
    isPartial: false,
    exactRelease: true,
    matchesActiveAudio: true,
    matchesActiveKey: true,
    percent: 100,
  };

  assert.equal(
    selectPreferredCachedTrack([partialExact, otherReleaseComplete, wrongAudioComplete], true),
    null,
  );
  assert.equal(
    selectPreferredCachedTrack(
      [partialExact, otherReleaseComplete, wrongAudioComplete, exactComplete],
      false,
    ),
    null,
  );
  assert.equal(
    selectPreferredCachedTrack(
      [partialExact, otherReleaseComplete, wrongAudioComplete, exactComplete],
      true,
    )?.key,
    "k-exact",
  );
});
