import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  aiSubtitleOriginalUrl,
  publishAiSubtitlesHandle,
  type AiSubtitlesMenuState,
  type AiSubtitlesMenuTrack,
} from "@/components/player/subtitle-menu/ai-subtitles-store";
import {
  aiSubtitlesAvailable,
  cancelAiSubtitlesJob,
  getAiSubtitlesActiveMediaInfo,
  getAiSubtitlesConfig,
  getAiSubtitlesTranscript,
  listenAiSubtitlesProgress,
  listAiSubtitlesForMedia,
  startAiSubtitlesJob,
  writeAiSubtitlesFormattedFile,
  type ActiveMpvMediaInfo,
  type AiSubtitlesJobProgress,
  type AiSubtitlesMediaCacheListing,
  type LoadedCachedTranscript,
} from "@/lib/ai-subtitles/client";
import { exportSubtitles, formatTranscript, type MergedTranscript } from "@/lib/ai-subtitles/formats";
import {
  buildAiSubtitleMediaIdentity,
  selectPreferredCachedTrack,
} from "@/lib/ai-subtitles/identity";
import {
  EMPTY_AI_SUBTITLES_KEYS,
  loadAiSubtitlesApiKeys,
  type AiSubtitlesKeyMap,
} from "@/lib/ai-subtitles/secrets";
import {
  activeProviderModel,
  isLocalLoopbackHttpUrl,
  validateAiSubtitlesPreflight,
  type AiSubtitlesProvider,
  type AiSubtitlesSettings,
} from "@/lib/ai-subtitles/settings";
import {
  getAiPreferredLoadState,
  isReadyForPreferredAiAutoload,
  publishAiPreferredLoadState,
} from "@/lib/ai-subtitles/autoload-guard";
import { setSubsHidden } from "@/lib/player/subs-hidden";
import type { PlayerBridge, PlayerSnapshot } from "@/lib/player/bridge";
import { playerLoadIdentity } from "@/lib/player/load-identity";
import { isLivePlaybackSrc } from "@/lib/player/live-src";
import { setSecondarySub } from "@/lib/player/secondary-sub";
import type { SubtitleSelectionOrigin } from "@/lib/player/subtitle-selection";
import type { Settings } from "@/lib/settings";
import { trackLanguageName } from "@/lib/subtitles/language";
import type { PlayerSrc } from "@/lib/view";

const PROVIDER_NAMES: Record<AiSubtitlesProvider, string> = {
  openrouter: "OpenRouter",
  groq: "Groq",
  deepinfra: "DeepInfra",
  custom: "Custom API",
};

function shortModelName(model: string): string {
  const last = model.split("/").pop() ?? model;
  return last.split(":")[0] || last;
}

function buildTrackDisplayTitle(params: {
  model: string;
  language: string | null;
  isPartial: boolean;
  percent: number;
  exactRelease: boolean;
  audioTrackLabel: string;
  hasMultipleAudioTracks: boolean;
}): string {
  const parts: string[] = [
    params.isPartial ? `AI (${params.percent}%)` : "AI",
    shortModelName(params.model),
  ];
  if (params.language) {
    const langName = trackLanguageName(params.language) || params.language.toUpperCase();
    parts.push(langName);
  }
  if (params.hasMultipleAudioTracks && params.audioTrackLabel) {
    parts.push(params.audioTrackLabel);
  }
  if (!params.exactRelease) {
    parts.push("Other release");
  }
  return parts.join(" · ");
}

function isMissingApiKey(cfg: AiSubtitlesSettings, apiKey: string): boolean {
  if (apiKey.trim()) return false;
  if (cfg.provider === "custom") {
    try {
      return !isLocalLoopbackHttpUrl(new URL(cfg.baseUrl));
    } catch {
      return true;
    }
  }
  return true;
}

export function useAiSubtitles(params: {
  src: PlayerSrc;
  snap: PlayerSnapshot;
  engine: "html5" | "mpv";
  settings: Settings;
  bridgeRef: RefObject<PlayerBridge | null>;
  bridgeReady: boolean;
  bridgeKey: string | number;
  resolvedImdbId: string | null;
  resolutionSettled: boolean;
  season: number | undefined;
  episode: number | undefined;
}): void {
  const {
    src,
    snap,
    engine,
    settings,
    bridgeRef,
    bridgeReady,
    bridgeKey,
    resolvedImdbId,
    resolutionSettled,
    season,
    episode,
  } = params;

  const cfg = useMemo(() => getAiSubtitlesConfig(settings), [settings]);
  const desktopMpv = aiSubtitlesAvailable() && engine === "mpv";
  const isLive = isLivePlaybackSrc(src);

  const scopeKey = useMemo(
    () => JSON.stringify([bridgeKey, playerLoadIdentity(src, src.url, season, episode)]),
    [bridgeKey, src, season, episode],
  );
  const scopeKeyRef = useRef(scopeKey);
  scopeKeyRef.current = scopeKey;

  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const srcRef = useRef(src);
  srcRef.current = src;
  const resolutionSettledRef = useRef(resolutionSettled);
  resolutionSettledRef.current = resolutionSettled;

  const [keys, setKeys] = useState<AiSubtitlesKeyMap>(EMPTY_AI_SUBTITLES_KEYS);
  const [keysLoaded, setKeysLoaded] = useState(false);
  useEffect(() => {
    if (!desktopMpv) return;
    let cancelled = false;
    void loadAiSubtitlesApiKeys()
      .then((loaded) => {
        if (!cancelled) {
          setKeys(loaded);
          setKeysLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setKeysLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [desktopMpv, cfg.provider, cfg.enabled]);

  const [mpvInfo, setMpvInfo] = useState<ActiveMpvMediaInfo | null>(null);
  const [listing, setListing] = useState<AiSubtitlesMediaCacheListing>({
    activeCacheKey: null,
    tracks: [],
  });
  const [listingMeta, setListingMeta] = useState<{
    scopeKey: string;
    audioTrackKey: string;
    hasMpvInfo: boolean;
    durationSec: number;
    firstFrameReady: boolean;
    resolutionSettled: boolean;
  } | null>(null);
  const [job, setJob] = useState<AiSubtitlesJobProgress | null>(null);

  const activeJobIdRef = useRef<string | null>(null);
  const refreshSeqRef = useRef(0);
  const loadedTranscriptsRef = useRef<
    Map<
      string,
      {
        transcript: MergedTranscript;
        isPartial: boolean;
        percent: number;
        exactRelease: boolean;
        language: string | null;
        model: string;
        audioTrackLabel: string;
        audioOrdinal: number;
        hasMultipleAudioTracks: boolean;
        mediaTitle: string;
        season: number | null;
        episode: number | null;
      }
    >
  >(new Map());
  const pendingSecondaryKeyRef = useRef<{ cacheKey: string; excludeId: string | null } | null>(null);
  const autoAppliedScopeAudioRef = useRef<string | null>(null);

  const selectedAudioSig = useMemo(() => {
    const sel = snap.audioTracks.find((t) => t.selected);
    return `${snap.audioTracks.length}|${sel ? `${sel.id}:${sel.lang ?? ""}:${sel.title ?? ""}:${sel.codec ?? ""}` : "none"}`;
  }, [snap.audioTracks]);

  const effectiveDuration = mpvInfo?.durationSec ?? snap.durationSec;

  const mediaIdentity = useMemo(
    () =>
      buildAiSubtitleMediaIdentity({
        src,
        resolvedImdbId,
        season,
        episode,
        durationSec: effectiveDuration,
        audioTracks: snap.audioTracks,
        mpvInfo,
      }),
    [src, resolvedImdbId, season, episode, effectiveDuration, snap.audioTracks, mpvInfo],
  );
  const mediaIdentityRef = useRef(mediaIdentity);
  mediaIdentityRef.current = mediaIdentity;

  // Cancel any in-flight job and clear local state when media/scope changes or unmounts.
  useEffect(() => {
    activeJobIdRef.current = null;
    pendingSecondaryKeyRef.current = null;
    autoAppliedScopeAudioRef.current = null;
    refreshSeqRef.current += 1;
    loadedTranscriptsRef.current.clear();
    setMpvInfo(null);
    setListing({ activeCacheKey: null, tracks: [] });
    setListingMeta(null);
    setJob(null);
    if (
      desktopMpv &&
      cfgRef.current.enabled &&
      cfgRef.current.cacheEnabled &&
      cfgRef.current.preferCachedOnLoad &&
      !isLive &&
      srcRef.current.subtitlePreselect == null
    ) {
      publishAiPreferredLoadState({
        mediaUrl: srcRef.current.url,
        status: "checking",
        appliedTrackUrl: null,
      });
    } else {
      publishAiPreferredLoadState({
        mediaUrl: srcRef.current.url,
        status: "none",
        appliedTrackUrl: null,
      });
    }
    return () => {
      activeJobIdRef.current = null;
      if (desktopMpv) {
        void cancelAiSubtitlesJob(scopeKey);
      }
    };
  }, [scopeKey, desktopMpv, isLive]);

  const refreshMediaAndCache = useCallback(async () => {
    if (!desktopMpv || !cfgRef.current.enabled) return;
    const expectedScope = scopeKeyRef.current;
    const seq = ++refreshSeqRef.current;
    let currentMpvInfo: ActiveMpvMediaInfo | null = null;
    if (bridgeReady && snapRef.current.status !== "idle") {
      currentMpvInfo = await getAiSubtitlesActiveMediaInfo().catch(() => null);
    }
    if (scopeKeyRef.current !== expectedScope || refreshSeqRef.current !== seq) return;
    if (currentMpvInfo) {
      setMpvInfo(currentMpvInfo);
    }
    const nextDuration = currentMpvInfo?.durationSec ?? snapRef.current.durationSec;
    const nextIdentity = buildAiSubtitleMediaIdentity({
      src: srcRef.current,
      resolvedImdbId,
      season,
      episode,
      durationSec: nextDuration,
      audioTracks: snapRef.current.audioTracks,
      mpvInfo: currentMpvInfo,
    });
    const nextListing = await listAiSubtitlesForMedia(cfgRef.current, nextIdentity).catch(() => ({
      activeCacheKey: null,
      tracks: [],
    }));
    if (scopeKeyRef.current !== expectedScope || refreshSeqRef.current !== seq) return;
    setListing(nextListing);
    setListingMeta({
      scopeKey: expectedScope,
      audioTrackKey: nextIdentity.audioTrackKey,
      hasMpvInfo: currentMpvInfo != null,
      durationSec: nextDuration ?? 0,
      firstFrameReady: snapRef.current.firstFrameReady,
      resolutionSettled: resolutionSettledRef.current,
    });
  }, [desktopMpv, bridgeReady, resolvedImdbId, season, episode]);

  useEffect(() => {
    if (!desktopMpv || !cfg.enabled || !bridgeReady) return;
    if (snap.status === "idle") return;
    void refreshMediaAndCache();
  }, [
    desktopMpv,
    cfg.enabled,
    cfg.provider,
    cfg.model,
    cfg.groqModel,
    cfg.deepinfraModel,
    cfg.openrouterMode,
    cfg.openrouterProvider,
    cfg.openrouterNoFallback,
    cfg.customMode,
    cfg.customProvider,
    cfg.baseUrl,
    cfg.language,
    cfg.translate,
    cfg.wordTimestamps,
    cfg.responseFormat,
    cfg.prompt,
    cfg.saveFolder,
    cfg.storeCacheInSaveFolder,
    bridgeReady,
    snap.status,
    snap.durationSec > 0,
    snap.firstFrameReady,
    snap.audioTracks.length,
    resolutionSettled,
    selectedAudioSig,
    refreshMediaAndCache,
  ]);

  // Listen to native job progress events.
  useEffect(() => {
    if (!desktopMpv) return;
    let disposed = false;
    let unlisten: (() => void) | null = null;
    void listenAiSubtitlesProgress((progress) => {
      if (disposed) return;
      if (progress.scopeKey !== scopeKeyRef.current) return;
      if (activeJobIdRef.current && progress.jobId !== activeJobIdRef.current) return;
      if (progress.stage === "cancelled") {
        setJob(null);
      } else {
        setJob(progress);
      }
    }).then((fn) => {
      if (disposed) fn();
      else unlisten = fn;
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [desktopMpv]);

  // Resolve pending secondary track once mpv adds it to snap.subtitleTracks.
  useEffect(() => {
    const pending = pendingSecondaryKeyRef.current;
    if (!pending) return;
    const targetUrl = aiSubtitleOriginalUrl(pending.cacheKey);
    const match = snap.subtitleTracks.find(
      (t) => (t.originalUrl === targetUrl || t.url === targetUrl) && t.id !== pending.excludeId,
    );
    if (match) {
      pendingSecondaryKeyRef.current = null;
      setSecondarySub(match.id);
    }
  }, [snap.subtitleTracks]);

  const injectTranscript = useCallback(
    async (params: {
      cacheKey: string;
      transcript: MergedTranscript;
      isPartial: boolean;
      percent: number;
      exactRelease: boolean;
      language: string | null;
      model: string;
      audioTrackLabel: string;
      audioOrdinal: number;
      hasMultipleAudioTracks: boolean;
      mediaTitle: string;
      season: number | null;
      episode: number | null;
      select: boolean;
      secondary: boolean;
      forceReplace?: boolean;
      origin: SubtitleSelectionOrigin;
    }) => {
      const bridge = bridgeRef.current;
      if (!bridge) return;
      const expectedScope = scopeKeyRef.current;
      const currentCfg = cfgRef.current;
      const formatted = formatTranscript(params.transcript, {
        cueBreaks: currentCfg.cueBreaks,
        wordsPerLine: currentCfg.wordsPerLine,
        maxLineLength: currentCfg.maxLineLength,
        wordTimestamps: currentCfg.wordTimestamps,
      });
      const serialized = exportSubtitles(formatted, currentCfg.exportFormat);
      const written = await writeAiSubtitlesFormattedFile({
        config: currentCfg,
        cacheKey: params.cacheKey,
        isPartial: params.isPartial,
        format: currentCfg.exportFormat,
        content: serialized,
        mediaTitle: params.mediaTitle,
        season: params.season,
        episode: params.episode,
        language: params.language,
        model: params.model,
        audioTrackLabel: params.audioTrackLabel,
        audioOrdinal: params.audioOrdinal,
        hasMultipleAudioTracks: params.hasMultipleAudioTracks,
      });
      if (scopeKeyRef.current !== expectedScope) return;

      loadedTranscriptsRef.current.set(params.cacheKey, {
        transcript: params.transcript,
        isPartial: params.isPartial,
        percent: params.percent,
        exactRelease: params.exactRelease,
        language: params.language,
        model: params.model,
        audioTrackLabel: params.audioTrackLabel,
        audioOrdinal: params.audioOrdinal,
        hasMultipleAudioTracks: params.hasMultipleAudioTracks,
        mediaTitle: params.mediaTitle,
        season: params.season,
        episode: params.episode,
      });

      const originalUrl = aiSubtitleOriginalUrl(params.cacheKey);
      if (params.secondary) {
        const existing = snapRef.current.subtitleTracks.find(
          (t) => t.originalUrl === originalUrl || t.url === originalUrl,
        );
        if (!params.forceReplace && existing) {
          setSecondarySub(existing.secondary ? null : existing.id);
          return;
        }
        pendingSecondaryKeyRef.current = {
          cacheKey: params.cacheKey,
          excludeId: params.forceReplace ? (existing?.id ?? null) : null,
        };
      }

      const title = buildTrackDisplayTitle({
        model: params.model,
        language: params.language,
        isPartial: params.isPartial,
        percent: params.percent,
        exactRelease: params.exactRelease,
        audioTrackLabel: params.audioTrackLabel,
        hasMultipleAudioTracks: params.hasMultipleAudioTracks,
      });

      const added = await bridge.addSubtitle(
        written.renderedPath,
        params.language ?? undefined,
        title,
        params.select,
        {
          originalUrl,
          format: currentCfg.exportFormat,
          provider: "AI",
          providerDerived: false,
          release: shortModelName(params.model),
          localTrusted: true,
          prepared: true,
          autoSelectionEligible: params.exactRelease && !params.isPartial,
        },
        params.origin,
      );
      if (!added) {
        if (pendingSecondaryKeyRef.current?.cacheKey === params.cacheKey) {
          pendingSecondaryKeyRef.current = null;
        }
        throw new Error("Could not load the generated subtitle into mpv.");
      }
    },
    [bridgeRef],
  );

  // Instant zero-cost re-formatting when layout or export format changes.
  useEffect(() => {
    if (!desktopMpv || !bridgeReady) return;
    const loadedEntries = Array.from(loadedTranscriptsRef.current.entries());
    if (loadedEntries.length === 0) return;

    const currentTracks = snapRef.current.subtitleTracks;
    for (const [cacheKey, entry] of loadedEntries) {
      const originalUrl = aiSubtitleOriginalUrl(cacheKey);
      const trackInMpv = currentTracks.find(
        (t) => t.originalUrl === originalUrl || t.url === originalUrl,
      );
      if (!trackInMpv) continue;
      const wasPrimary = trackInMpv.selected;
      const wasSecondary = trackInMpv.secondary === true;
      void injectTranscript({
        cacheKey,
        transcript: entry.transcript,
        isPartial: entry.isPartial,
        percent: entry.percent,
        exactRelease: entry.exactRelease,
        language: entry.language,
        model: entry.model,
        audioTrackLabel: entry.audioTrackLabel,
        audioOrdinal: entry.audioOrdinal,
        hasMultipleAudioTracks: entry.hasMultipleAudioTracks,
        mediaTitle: entry.mediaTitle,
        season: entry.season,
        episode: entry.episode,
        select: wasPrimary,
        secondary: wasSecondary,
        forceReplace: wasSecondary,
        origin: "manual",
      }).catch((err) => {
        console.warn("[ai-subtitles] reformat failed", err);
      });
    }
  }, [
    desktopMpv,
    bridgeReady,
    cfg.cueBreaks,
    cfg.wordsPerLine,
    cfg.maxLineLength,
    cfg.exportFormat,
    injectTranscript,
  ]);

  // Safety timeout: never let preferred AI check keep normal subtitle autoload waiting indefinitely.
  useEffect(() => {
    if (
      !desktopMpv ||
      !cfg.enabled ||
      !cfg.cacheEnabled ||
      !cfg.preferCachedOnLoad ||
      isLive ||
      src.subtitlePreselect != null ||
      !snap.firstFrameReady
    ) {
      return;
    }
    const mediaUrl = src.url;
    const timer = window.setTimeout(() => {
      if (getAiPreferredLoadState(mediaUrl).status === "checking") {
        publishAiPreferredLoadState({
          mediaUrl,
          status: "none",
          appliedTrackUrl: null,
        });
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [
    desktopMpv,
    cfg.enabled,
    cfg.cacheEnabled,
    cfg.preferCachedOnLoad,
    isLive,
    src.subtitlePreselect,
    src.url,
    snap.firstFrameReady,
    scopeKey,
  ]);

  // Refinement #2: Prefer cached AI subtitles on load (exact release + complete + active audio, zero API cost).
  useEffect(() => {
    if (
      !desktopMpv ||
      !cfg.enabled ||
      !cfg.cacheEnabled ||
      !cfg.preferCachedOnLoad ||
      isLive ||
      src.subtitlePreselect != null
    ) {
      publishAiPreferredLoadState({
        mediaUrl: src.url,
        status: "none",
        appliedTrackUrl: null,
      });
      return;
    }

    const listingFresh =
      listingMeta != null &&
      listingMeta.scopeKey === scopeKey &&
      listingMeta.audioTrackKey === mediaIdentity.audioTrackKey &&
      listingMeta.hasMpvInfo &&
      listingMeta.durationSec > 0 &&
      listingMeta.firstFrameReady &&
      listingMeta.resolutionSettled;

    const ready =
      bridgeReady &&
      isReadyForPreferredAiAutoload({
        desktopMpv,
        enabled: cfg.enabled,
        cacheEnabled: cfg.cacheEnabled,
        preferCachedOnLoad: cfg.preferCachedOnLoad,
        isLive,
        hasSubtitlePreselect: src.subtitlePreselect != null,
        firstFrameReady: snap.firstFrameReady,
        status: snap.status,
        hasMpvInfo: mpvInfo != null,
        durationSec: effectiveDuration,
        resolutionSettled,
        listingMatchesCurrentScopeAndAudio: listingFresh,
      });
    if (!ready) return;

    const preferred = selectPreferredCachedTrack(listing.tracks, cfg.preferCachedOnLoad);
    if (!preferred) {
      publishAiPreferredLoadState({
        mediaUrl: src.url,
        status: "none",
        appliedTrackUrl: null,
      });
      return;
    }

    const scopeAudioKey = `${scopeKey}|${mediaIdentity.audioTrackKey}|${preferred.key}`;
    if (autoAppliedScopeAudioRef.current === scopeAudioKey) return;

    const bridge = bridgeRef.current;
    if (!bridge || bridge.canAutoSelectSubtitle?.() === false) {
      publishAiPreferredLoadState({
        mediaUrl: src.url,
        status: "none",
        appliedTrackUrl: null,
      });
      return;
    }

    autoAppliedScopeAudioRef.current = scopeAudioKey;
    const expectedScope = scopeKey;
    const mediaUrl = src.url;
    publishAiPreferredLoadState({
      mediaUrl,
      status: "applying",
      appliedTrackUrl: null,
    });

    void (async () => {
      const loaded: LoadedCachedTranscript = await getAiSubtitlesTranscript(
        cfgRef.current,
        preferred.key,
        false,
      );
      if (scopeKeyRef.current !== expectedScope) return;
      if (bridgeRef.current?.canAutoSelectSubtitle?.() === false) {
        publishAiPreferredLoadState({
          mediaUrl,
          status: "none",
          appliedTrackUrl: null,
        });
        return;
      }
      await injectTranscript({
        cacheKey: loaded.key,
        transcript: loaded.transcript,
        isPartial: false,
        percent: 100,
        exactRelease: true,
        language: loaded.language,
        model: loaded.model,
        audioTrackLabel: loaded.audioTrackLabel,
        audioOrdinal: loaded.audioOrdinal,
        hasMultipleAudioTracks: loaded.hasMultipleAudioTracks,
        mediaTitle: loaded.mediaTitle,
        season: loaded.season,
        episode: loaded.episode,
        select: true,
        secondary: false,
        origin: "automatic",
      });
      if (scopeKeyRef.current !== expectedScope) return;
      setSubsHidden(false);
      publishAiPreferredLoadState({
        mediaUrl,
        status: "applied",
        appliedTrackUrl: aiSubtitleOriginalUrl(loaded.key),
      });
    })().catch((err) => {
      if (autoAppliedScopeAudioRef.current === scopeAudioKey) {
        autoAppliedScopeAudioRef.current = null;
      }
      if (scopeKeyRef.current === expectedScope) {
        publishAiPreferredLoadState({
          mediaUrl,
          status: "none",
          appliedTrackUrl: null,
        });
      }
      console.warn("[ai-subtitles] auto-load cached track failed", err);
    });
  }, [
    desktopMpv,
    bridgeReady,
    bridgeRef,
    cfg.enabled,
    cfg.cacheEnabled,
    cfg.preferCachedOnLoad,
    isLive,
    mpvInfo,
    effectiveDuration,
    resolutionSettled,
    listingMeta,
    snap.firstFrameReady,
    snap.status,
    src.subtitlePreselect,
    src.url,
    scopeKey,
    mediaIdentity.audioTrackKey,
    listing.tracks,
    injectTranscript,
  ]);

  const startGeneration = useCallback(
    (ignoreCache: boolean) => {
      if (!desktopMpv || !cfgRef.current.enabled) return;
      if (activeJobIdRef.current) return;

      const jobId = crypto.randomUUID();
      const expectedScope = scopeKeyRef.current;
      activeJobIdRef.current = jobId;
      setJob({
        jobId,
        scopeKey: expectedScope,
        cacheKey: listing.activeCacheKey ?? "",
        stage: "extracting",
        completedChunks: 0,
        totalChunks: 0,
        resumedChunks: 0,
        resumingFromPartial: false,
        percent: 0,
        audioFormat: null,
        message: "Extracting audio…",
        error: null,
      });

      void (async () => {
        try {
          const latestMpvInfo = await getAiSubtitlesActiveMediaInfo().catch(() => null);
          if (scopeKeyRef.current !== expectedScope || activeJobIdRef.current !== jobId) return;
          const identity = buildAiSubtitleMediaIdentity({
            src: srcRef.current,
            resolvedImdbId,
            season,
            episode,
            durationSec: snapRef.current.durationSec,
            audioTracks: snapRef.current.audioTracks,
            mpvInfo: latestMpvInfo,
          });
          const res = await startAiSubtitlesJob({
            jobId,
            scopeKey: expectedScope,
            config: cfgRef.current,
            identity,
            headers: srcRef.current.headers,
            ignoreCache,
          });
          if (scopeKeyRef.current !== expectedScope || activeJobIdRef.current !== jobId) return;

          const existingTrack = snapRef.current.subtitleTracks.find(
            (t) => t.originalUrl === aiSubtitleOriginalUrl(res.cacheKey),
          );
          const preserveSecondary = existingTrack?.secondary === true;

          const willSelect = cfgRef.current.autoActivateTrack && !preserveSecondary;
          await injectTranscript({
            cacheKey: res.cacheKey,
            transcript: res.transcript,
            isPartial: false,
            percent: 100,
            exactRelease: true,
            language: res.language,
            model: res.model,
            audioTrackLabel: res.audioTrackLabel,
            audioOrdinal: res.audioOrdinal,
            hasMultipleAudioTracks: res.hasMultipleAudioTracks,
            mediaTitle: res.mediaTitle,
            season: res.season,
            episode: res.episode,
            select: willSelect,
            secondary: preserveSecondary,
            forceReplace: preserveSecondary,
            origin: "manual",
          });
          if (willSelect) {
            setSubsHidden(false);
            publishAiPreferredLoadState({
              mediaUrl: srcRef.current.url,
              status: "applied",
              appliedTrackUrl: aiSubtitleOriginalUrl(res.cacheKey),
            });
          }
          await refreshMediaAndCache();
          if (activeJobIdRef.current === jobId) {
            activeJobIdRef.current = null;
            setJob(null);
          }
        } catch (err) {
          if (scopeKeyRef.current !== expectedScope) return;
          const msg = err instanceof Error ? err.message : String(err);
          if (activeJobIdRef.current === jobId) {
            activeJobIdRef.current = null;
          }
          if (msg === "Cancelled") {
            setJob(null);
          } else {
            setJob({
              jobId,
              scopeKey: expectedScope,
              cacheKey: listing.activeCacheKey ?? "",
              stage: "error",
              completedChunks: 0,
              totalChunks: 0,
              resumedChunks: 0,
              resumingFromPartial: false,
              percent: 0,
              audioFormat: null,
              message: msg,
              error: msg,
            });
          }
          await refreshMediaAndCache();
        }
      })();
    },
    [
      desktopMpv,
      listing.activeCacheKey,
      resolvedImdbId,
      season,
      episode,
      injectTranscript,
      refreshMediaAndCache,
    ],
  );

  const selectTrack = useCallback(
    (cacheKey: string, isPartial: boolean, secondary: boolean) => {
      const targetUrl = aiSubtitleOriginalUrl(cacheKey);
      const existing = snapRef.current.subtitleTracks.find(
        (t) => t.originalUrl === targetUrl || t.url === targetUrl,
      );
      if (existing) {
        if (secondary) {
          setSecondarySub(existing.secondary ? null : existing.id);
        } else {
          setSubsHidden(false);
          bridgeRef.current?.setSubtitleTrack(existing.id, "manual");
        }
        return;
      }

      const summary = listing.tracks.find((t) => t.key === cacheKey);
      const expectedScope = scopeKeyRef.current;
      void (async () => {
        const loaded = await getAiSubtitlesTranscript(cfgRef.current, cacheKey, isPartial);
        if (scopeKeyRef.current !== expectedScope) return;
        await injectTranscript({
          cacheKey: loaded.key,
          transcript: loaded.transcript,
          isPartial: loaded.isPartial,
          percent: loaded.percent,
          exactRelease: summary?.exactRelease ?? true,
          language: loaded.language,
          model: loaded.model,
          audioTrackLabel: loaded.audioTrackLabel,
          audioOrdinal: loaded.audioOrdinal,
          hasMultipleAudioTracks: loaded.hasMultipleAudioTracks,
          mediaTitle: loaded.mediaTitle,
          season: loaded.season,
          episode: loaded.episode,
          select: !secondary,
          secondary,
          origin: "manual",
        });
        if (!secondary) {
          setSubsHidden(false);
        }
      })().catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        setJob({
          jobId: "",
          scopeKey: expectedScope,
          cacheKey,
          stage: "error",
          completedChunks: 0,
          totalChunks: 0,
          resumedChunks: 0,
          resumingFromPartial: false,
          percent: 0,
          audioFormat: null,
          message: msg,
          error: msg,
        });
      });
    },
    [bridgeRef, injectTranscript, listing.tracks],
  );

  const cancel = useCallback(() => {
    activeJobIdRef.current = null;
    setJob(null);
    void cancelAiSubtitlesJob(scopeKeyRef.current);
  }, []);

  const dismissError = useCallback(() => {
    setJob((prev) => (prev?.stage === "error" ? null : prev));
  }, []);

  const activeKey = keys[cfg.provider] ?? "";
  const missingKeyProvider =
    keysLoaded && isMissingApiKey(cfg, activeKey) ? PROVIDER_NAMES[cfg.provider] : null;
  const preflight = useMemo(() => {
    if (!keysLoaded || missingKeyProvider) return { ok: true as const };
    return validateAiSubtitlesPreflight(cfg, activeKey);
  }, [cfg, activeKey, keysLoaded, missingKeyProvider]);

  const menuState = useMemo<AiSubtitlesMenuState>(() => {
    const tracks: AiSubtitlesMenuTrack[] = listing.tracks.map((t) => ({
      ...t,
      injectedUrl: aiSubtitleOriginalUrl(t.key),
    }));
    return {
      enabled: cfg.enabled,
      available: desktopMpv,
      isLive: isLive || mpvInfo?.isLive === true,
      provider: cfg.provider,
      providerName: PROVIDER_NAMES[cfg.provider],
      model: activeProviderModel(cfg),
      missingKeyProvider,
      preflightError: preflight.ok ? null : preflight.error,
      audioTrackLabel: mediaIdentity.audioTrackLabel,
      hasMultipleAudioTracks: mediaIdentity.hasMultipleAudioTracks,
      activeCacheKey: listing.activeCacheKey,
      tracks,
      job,
    };
  }, [
    cfg,
    desktopMpv,
    isLive,
    mpvInfo?.isLive,
    missingKeyProvider,
    preflight,
    mediaIdentity.audioTrackLabel,
    mediaIdentity.hasMultipleAudioTracks,
    listing.activeCacheKey,
    listing.tracks,
    job,
  ]);

  const actions = useMemo(
    () => ({
      generate: () => startGeneration(false),
      regenerate: () => startGeneration(true),
      cancel,
      selectTrack,
      dismissError,
    }),
    [startGeneration, cancel, selectTrack, dismissError],
  );

  const handle = useMemo(() => ({ state: menuState, actions }), [menuState, actions]);

  useEffect(() => {
    if (!desktopMpv || !cfg.enabled) {
      publishAiSubtitlesHandle(null);
      return;
    }
    publishAiSubtitlesHandle(handle);
  }, [desktopMpv, cfg.enabled, handle]);

  useEffect(
    () => () => {
      publishAiSubtitlesHandle(null);
      publishAiPreferredLoadState(null);
    },
    [],
  );
}
