import type { TrackInfo } from "@/lib/player/bridge";
import { isLocalUrl } from "@/lib/player/local-url";
import { normalizeLang, trackLanguageName } from "@/lib/subtitles/language";
import { subtitleMediaKey, subtitleStreamKey } from "@/lib/subtitles/subtitle-memory";
import type { PlayerSrc } from "@/lib/view";
import type {
  ActiveMpvMediaInfo,
  AiSubtitlesMediaIdentityInput,
  CachedTrackSummary,
} from "./client";

function normalizePart(value: string | null | undefined, maxLen = 180): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, maxLen);
}

export function durationBucket(durationSec: number | null | undefined): number {
  if (typeof durationSec !== "number" || !Number.isFinite(durationSec) || durationSec <= 0) {
    return 0;
  }
  return Math.round(durationSec / 2) * 2;
}

export function mediaBasename(url: string): string {
  const withoutQuery = url.split(/[?#]/)[0] ?? "";
  let pathPart = withoutQuery;
  if (/^file:\/\//i.test(pathPart)) {
    pathPart = pathPart.replace(/^file:\/+/i, "");
  } else if (/^https?:\/\//i.test(pathPart)) {
    try {
      pathPart = new URL(withoutQuery).pathname;
    } catch {
      /* keep raw */
    }
  }
  try {
    pathPart = decodeURIComponent(pathPart);
  } catch {
    /* keep raw */
  }
  const base = pathPart.split(/[\\/]/).filter(Boolean).pop() ?? "";
  return base.trim();
}

export function buildAudioTrackIdentity(
  audioTracks: ReadonlyArray<TrackInfo>,
  mpvInfo?: ActiveMpvMediaInfo | null,
): {
  audioTrackKey: string;
  audioTrackLabel: string;
  audioTrackLang: string | null;
  audioOrdinal: number;
  hasMultipleAudioTracks: boolean;
} {
  if (mpvInfo?.audioTrackKey) {
    return {
      audioTrackKey: mpvInfo.audioTrackKey,
      audioTrackLabel: mpvInfo.audioTrackLabel,
      audioTrackLang: mpvInfo.audioTrackLang,
      audioOrdinal: mpvInfo.audioOrdinal,
      hasMultipleAudioTracks: mpvInfo.hasMultipleAudioTracks || audioTracks.length > 1,
    };
  }
  const internal = audioTracks.filter((t) => !t.external);
  const selected = audioTracks.find((t) => t.selected) ?? internal[0] ?? audioTracks[0] ?? null;
  const hasMultipleAudioTracks = audioTracks.length > 1;
  if (!selected) {
    return {
      audioTrackKey: "idx:0|lang:|title:|codec:",
      audioTrackLabel: "Default audio",
      audioTrackLang: null,
      audioOrdinal: 0,
      hasMultipleAudioTracks,
    };
  }
  const internalIdx = selected.external ? -1 : internal.findIndex((t) => t.id === selected.id);
  const ordinal = internalIdx >= 0 ? internalIdx : 0;
  const lang = normalizeLang(selected.lang ?? "") || null;
  const titleNorm = normalizePart(selected.title, 80);
  const codecNorm = normalizePart(selected.codec, 32);
  const audioTrackKey = selected.external
    ? `ext:${normalizePart(mediaBasename(selected.externalFilename ?? selected.label), 120)}|lang:${lang ?? ""}`
    : `idx:${ordinal}|lang:${lang ?? ""}|title:${titleNorm}|codec:${codecNorm}`;

  const langDisplay = lang ? trackLanguageName(lang, selected.title) : "";
  const parts = [
    langDisplay || selected.title?.trim() || `Audio ${ordinal + 1}`,
    selected.codec?.trim() || null,
  ].filter(Boolean);

  return {
    audioTrackKey,
    audioTrackLabel: parts.join(" · "),
    audioTrackLang: lang,
    audioOrdinal: ordinal,
    hasMultipleAudioTracks,
  };
}

export function buildReleaseFingerprint(params: {
  src: PlayerSrc;
  durationSec?: number | null;
  localFileSize?: number | null;
}): string {
  const { src, durationSec, localFileSize } = params;
  const ref = src.streamRef;
  if (ref?.infoHash) {
    return `torrent:${ref.infoHash.trim().toLowerCase()}:${ref.fileIdx ?? 0}`;
  }
  if (src.homeServer) {
    return `server:${src.homeServer.connectionId}|${src.homeServer.itemId}|${src.homeServer.versionId}`;
  }
  if (isLocalUrl(src.url)) {
    const base = normalizePart(mediaBasename(src.url), 160);
    const sizeOrDur =
      localFileSize && localFileSize > 0
        ? `sz:${localFileSize}`
        : `dur:${durationBucket(durationSec)}`;
    return `local:${base}|${sizeOrDur}`;
  }
  if (ref?.resolvedFilename) {
    const file = normalizePart(ref.resolvedFilename, 160);
    const sizeOrDur =
      ref.size && ref.size > 0 ? `sz:${ref.size}` : `dur:${durationBucket(durationSec)}`;
    return `file:${file}|${sizeOrDur}`;
  }
  const streamKey = subtitleStreamKey(ref);
  if (streamKey) {
    return `${streamKey}|dur:${durationBucket(durationSec)}`;
  }
  // Bare HTTP fallback without streamRef: never include host, query, or signed Debrid token.
  const base = normalizePart(mediaBasename(src.url), 160);
  return `media:${base}|dur:${durationBucket(durationSec)}`;
}

export function buildAiSubtitleMediaIdentity(params: {
  src: PlayerSrc;
  resolvedImdbId?: string | null;
  season?: number | null;
  episode?: number | null;
  durationSec?: number | null;
  audioTracks: ReadonlyArray<TrackInfo>;
  mpvInfo?: ActiveMpvMediaInfo | null;
}): AiSubtitlesMediaIdentityInput {
  const { src, resolvedImdbId, season, episode, durationSec, audioTracks, mpvInfo } = params;
  const isLocal = isLocalUrl(src.url);
  const episodeKey =
    isLocal && (!src.meta.id || src.meta.id.startsWith("local:"))
      ? `local-ep:${normalizePart(mediaBasename(src.url), 160)}`
      : subtitleMediaKey(src.meta.id, season, episode);
  const imdbEpisodeKey =
    resolvedImdbId && resolvedImdbId !== src.meta.id
      ? subtitleMediaKey(resolvedImdbId, season, episode)
      : null;

  const releaseFingerprint = buildReleaseFingerprint({
    src,
    durationSec: mpvInfo?.durationSec ?? durationSec,
    localFileSize: mpvInfo?.localFileSize ?? null,
  });

  const audio = buildAudioTrackIdentity(audioTracks, mpvInfo);
  const mediaTitle = (src.meta.name || src.title || "Untitled").trim();

  return {
    episodeKey,
    imdbEpisodeKey,
    releaseFingerprint,
    audioTrackKey: audio.audioTrackKey,
    audioTrackLabel: audio.audioTrackLabel,
    audioTrackLang: audio.audioTrackLang,
    audioOrdinal: audio.audioOrdinal,
    hasMultipleAudioTracks: audio.hasMultipleAudioTracks,
    mediaTitle,
    season: season ?? null,
    episode: episode ?? null,
  };
}

/** Picks an exact-release, complete cached AI subtitle matching the active audio track.
 *  Never auto-selects partial caches or other-release tracks intended for Auto-Sync. */
export function selectPreferredCachedTrack(
  tracks: ReadonlyArray<CachedTrackSummary>,
  preferCachedOnLoad: boolean,
): CachedTrackSummary | null {
  if (!preferCachedOnLoad) return null;
  const candidates = tracks.filter(
    (track) => !track.isPartial && track.exactRelease && track.matchesActiveAudio,
  );
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (a.matchesActiveKey !== b.matchesActiveKey) {
      return a.matchesActiveKey ? -1 : 1;
    }
    return b.updatedAt - a.updatedAt;
  });
  return candidates[0] ?? null;
}
