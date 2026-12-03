import { isLivePlaybackSrc } from "@/lib/player/live-src";
import { isLocalUrl } from "@/lib/player/local-url";
import { animeSeriesFromStreamId, isAnimeId } from "@/lib/series-episodes";
import type { PlayerSrc } from "@/lib/view";
import { buildReleaseFingerprint, mediaBasename } from "./identity";
import {
  sanitizeSeriesPreferences,
  type AiSubtitlesSeriesMode,
  type AiSubtitlesSeriesPreference,
} from "./settings";

export type SeriesIdentity = {
  canonicalKey: string | null;
  candidateKeys: string[];
  displayTitle: string;
  isSeries: boolean;
  isStandaloneLocal: boolean;
  isAnime: boolean;
  animeFranchiseSeedId: string | null;
};

function normalizeKeyPart(value: string | null | undefined, maxLen = 160): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, maxLen);
}

export function isUncatalogedLocalId(id: string | null | undefined): boolean {
  const trimmed = (id ?? "").trim();
  if (!trimmed) return true;
  return (
    trimmed === "local" ||
    trimmed.startsWith("local:") ||
    trimmed.startsWith("file:") ||
    trimmed.startsWith("magnet:")
  );
}

function isCatalogSeriesId(id: string | null | undefined): id is string {
  return typeof id === "string" && id.trim().length > 0 && !isUncatalogedLocalId(id);
}

function pushUnique(out: string[], seen: Set<string>, raw: string | null | undefined): void {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed || seen.has(trimmed)) return;
  seen.add(trimmed);
  out.push(trimmed);
}

export function buildSeriesIdentity(params: {
  src: PlayerSrc;
  resolvedImdbId?: string | null;
  franchiseRootId?: string | null;
  linkedIds?: ReadonlyArray<string | null | undefined>;
}): SeriesIdentity {
  const { src, resolvedImdbId, franchiseRootId, linkedIds } = params;
  const rawDisplayTitle = (
    src.meta.name ||
    src.title ||
    mediaBasename(src.url) ||
    "Untitled"
  ).trim();

  if (isLivePlaybackSrc(src) || src.meta.id?.startsWith("iptv:")) {
    return {
      canonicalKey: null,
      candidateKeys: [],
      displayTitle: rawDisplayTitle,
      isSeries: false,
      isStandaloneLocal: false,
      isAnime: false,
      animeFranchiseSeedId: null,
    };
  }

  const kitsuStreamSeries = animeSeriesFromStreamId(src.episode?.kitsuStreamId);
  const isAnime =
    src.isAnime === true ||
    isAnimeId(src.meta.id ?? "") ||
    !!kitsuStreamSeries ||
    (src.meta.genres ?? []).some((g) => g.toLowerCase() === "anime");

  const hasCatalogId =
    isCatalogSeriesId(src.meta.id) ||
    isCatalogSeriesId(resolvedImdbId) ||
    isCatalogSeriesId(src.episode?.sourceMetaId) ||
    isCatalogSeriesId(kitsuStreamSeries);

  if (isLocalUrl(src.url) && !hasCatalogId) {
    const normalizedName = normalizeKeyPart(src.meta.name, 140);
    const hasNamedLocalShow =
      src.meta.type === "series" &&
      src.episode != null &&
      normalizedName.length > 0 &&
      normalizedName !== "local" &&
      normalizedName !== "untitled";
    if (hasNamedLocalShow) {
      const key = `local-series:${normalizedName}`;
      return {
        canonicalKey: key,
        candidateKeys: [key],
        displayTitle: rawDisplayTitle,
        isSeries: true,
        isStandaloneLocal: false,
        isAnime,
        animeFranchiseSeedId: null,
      };
    }

    const base = normalizeKeyPart(mediaBasename(src.url), 140);
    const uniqueSuffix = base || normalizeKeyPart(buildReleaseFingerprint({ src }), 140) || "file";
    const key = `local-file:${uniqueSuffix}`;
    return {
      canonicalKey: key,
      candidateKeys: [key],
      displayTitle: rawDisplayTitle,
      isSeries: false,
      isStandaloneLocal: true,
      isAnime: false,
      animeFranchiseSeedId: null,
    };
  }

  const candidates: string[] = [];
  const seen = new Set<string>();

  if (isAnime && isCatalogSeriesId(franchiseRootId)) {
    pushUnique(candidates, seen, franchiseRootId);
  }
  if (isCatalogSeriesId(kitsuStreamSeries)) {
    pushUnique(candidates, seen, kitsuStreamSeries);
  }
  if (isCatalogSeriesId(src.meta.id)) {
    pushUnique(candidates, seen, src.meta.id);
  }
  if (isCatalogSeriesId(src.episode?.sourceMetaId)) {
    pushUnique(candidates, seen, src.episode?.sourceMetaId);
  }
  if (isCatalogSeriesId(resolvedImdbId)) {
    pushUnique(candidates, seen, resolvedImdbId);
  }
  if (linkedIds) {
    for (const linked of linkedIds) {
      if (isCatalogSeriesId(linked)) {
        pushUnique(candidates, seen, linked);
      }
    }
  }

  const canonicalKey =
    (isAnime && isCatalogSeriesId(franchiseRootId)
      ? franchiseRootId.trim()
      : isCatalogSeriesId(src.meta.id)
        ? src.meta.id.trim()
        : isCatalogSeriesId(resolvedImdbId)
          ? resolvedImdbId.trim()
          : candidates[0]) ?? null;

  const animeFranchiseSeedId = isAnime
    ? (kitsuStreamSeries ??
      (isCatalogSeriesId(src.meta.id) &&
      (isAnimeId(src.meta.id) || src.meta.id.startsWith("tt"))
        ? src.meta.id
        : null) ??
      (isCatalogSeriesId(src.episode?.sourceMetaId) ? src.episode?.sourceMetaId : null) ??
      (isCatalogSeriesId(resolvedImdbId) ? resolvedImdbId : null))
    : null;

  const isSeries = src.meta.type === "series" || src.episode != null || isAnime;

  return {
    canonicalKey,
    candidateKeys: candidates,
    displayTitle: rawDisplayTitle,
    isSeries,
    isStandaloneLocal: false,
    isAnime,
    animeFranchiseSeedId,
  };
}

export function lookupSeriesPreference(
  prefs: Record<string, AiSubtitlesSeriesPreference>,
  candidateKeys: ReadonlyArray<string>,
): { key: string; pref: AiSubtitlesSeriesPreference } | null {
  let inheritMatch: { key: string; pref: AiSubtitlesSeriesPreference } | null = null;
  for (const key of candidateKeys) {
    const pref = prefs[key];
    if (!pref) continue;
    if (pref.mode !== "inherit") {
      return { key, pref };
    }
    if (!inheritMatch) {
      inheritMatch = { key, pref };
    }
  }
  return inheritMatch;
}

export function updateSeriesPreferencesMap(
  prefs: Record<string, AiSubtitlesSeriesPreference>,
  params: {
    canonicalKey: string;
    candidateKeys?: ReadonlyArray<string>;
    mode: AiSubtitlesSeriesMode;
    title?: string | null;
  },
): Record<string, AiSubtitlesSeriesPreference> {
  const next: Record<string, AiSubtitlesSeriesPreference> = { ...prefs };
  delete next[params.canonicalKey];
  if (params.candidateKeys) {
    for (const key of params.candidateKeys) {
      delete next[key];
    }
  }
  if (params.mode !== "inherit") {
    const cleanTitle = (params.title ?? "").trim();
    next[params.canonicalKey] = cleanTitle
      ? { mode: params.mode, title: cleanTitle }
      : { mode: params.mode };
  }
  return sanitizeSeriesPreferences(next);
}
