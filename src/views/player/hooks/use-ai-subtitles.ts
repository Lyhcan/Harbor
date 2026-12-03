import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  aiSubtitleOriginalUrl,
  isAiSubtitleTrack,
  publishAiSubtitlesHandle,
  type AiSubtitlesMenuState,
  type AiSubtitlesMenuTrack,
  type AiSubtitlesReadyBanner,
  type AiSubtitlesToggleOutcome,
} from "@/components/player/subtitle-menu/ai-subtitles-store";
import {
  aiSubtitlesAvailable,
  cancelAiSubtitlesJob,
  getAiSubtitlesActiveMediaInfo,
  getAiSubtitlesConfig,
  getAiSubtitlesTranscript,
  listenAiSubtitlesPartialReady,
  listenAiSubtitlesProgress,
  listAiSubtitlesForMedia,
  openAiSubtitlesSaveFolder,
  startAiSubtitlesJob,
  writeAiSubtitlesFormattedFile,
  type ActiveMpvMediaInfo,
  type AiSubtitlesGenerateResult,
  type AiSubtitlesJobProgress,
  type AiSubtitlesMediaCacheListing,
  type AiSubtitlesPartialReadyEvent,
  type LoadedCachedTranscript,
} from "@/lib/ai-subtitles/client";
import { exportSubtitles, formatTranscript, type MergedTranscript } from "@/lib/ai-subtitles/formats";
import {
  buildAiSubtitleMediaIdentity,
  selectPreferredCachedTrack,
} from "@/lib/ai-subtitles/identity";
import {
  createPlaybackDelayTracker,
  evaluateAutomationDecision,
  hasAvailableDialogueSubtitle,
  resolveEffectiveAutomation,
  SUBTITLE_SETTLE_TIMEOUT_MS,
} from "@/lib/ai-subtitles/automation";
import {
  buildSeriesIdentity,
  lookupSeriesPreference,
  updateSeriesPreferencesMap,
} from "@/lib/ai-subtitles/series-identity";
import {
  disableSessionAuto,
  enableSessionAuto,
  isSessionAutoActiveFor,
  registerLinkedSeriesKeys,
  useAiSubtitlesSessionAuto,
} from "@/lib/ai-subtitles/session-auto";
import {
  createDeferredSubtitleUpdater,
  evaluateProgressiveReloadPolicy,
  mergeTimeRanges,
  resolveAiQuickToggleAction,
  resolveProgressiveTrackState,
  shouldRestoreCompleteTrackAfterRegenerateCancel,
  type DeferredSubtitleUpdater,
  type SubtitleTimeRange,
} from "@/lib/ai-subtitles/progressive";
import {
  EMPTY_AI_SUBTITLES_KEYS,
  loadAiSubtitlesApiKeys,
  type AiSubtitlesKeyMap,
} from "@/lib/ai-subtitles/secrets";
import {
  activeProviderModel,
  isLocalLoopbackHttpUrl,
  sanitizeAiSubtitlesSettings,
  validateAiSubtitlesPreflight,
  type AiSubtitlesCueBreaks,
  type AiSubtitlesProvider,
  type AiSubtitlesSeriesMode,
  type AiSubtitlesSettings,
} from "@/lib/ai-subtitles/settings";
import {
  getAiPreferredLoadState,
  isReadyForPreferredAiAutoload,
  publishAiPreferredLoadState,
} from "@/lib/ai-subtitles/autoload-guard";
import { isLookupEngaged, subscribeLookupEngagement } from "@/lib/player/lookup-nav";
import { isSubsHidden, setSubsHidden, useSubsHidden } from "@/lib/player/subs-hidden";
import type { PlayerBridge, PlayerSnapshot } from "@/lib/player/bridge";
import { playerLoadIdentity } from "@/lib/player/load-identity";
import { isLivePlaybackSrc } from "@/lib/player/live-src";
import { setSecondarySub } from "@/lib/player/secondary-sub";
import type { SubtitleSelectionOrigin } from "@/lib/player/subtitle-selection";
import { trackPreferences } from "@/lib/player/track-preferences";
import { readPlayerPrefs } from "@/lib/player-prefs";
import { franchiseRoot, franchiseRootSync } from "@/lib/providers/anime-franchise-root";
import { useSettings, type Settings } from "@/lib/settings";
import { trackLanguageName } from "@/lib/subtitles/language";
import type { SubCue } from "@/lib/subtitles/parser";
import type { PlayerSrc } from "@/lib/view";

const PROVIDER_NAMES: Record<AiSubtitlesProvider, string> = {
  openrouter: "OpenRouter",
  groq: "Groq",
  deepinfra: "DeepInfra",
  custom: "Custom API",
};

const READY_BANNER_DURATION_MS = 3200;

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

function isJobRunningStage(job: AiSubtitlesJobProgress | null): boolean {
  return (
    job != null &&
    (job.stage === "extracting" ||
      job.stage === "transcribing" ||
      job.stage === "rate_limited" ||
      job.stage === "formatting")
  );
}

type LoadedTranscriptEntry = {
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
};

type DeferredUpdatePayload =
  | { kind: "partial"; event: AiSubtitlesPartialReadyEvent; expectedScope: string }
  | {
      kind: "final";
      result: AiSubtitlesGenerateResult;
      renderedPath: string;
      cues: SubCue[];
      expectedScope: string;
    }
  | { kind: "reformat"; expectedScope: string };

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
  subtitleSearchActive?: boolean;
  subtitlePreflightSettled?: boolean;
  season: number | undefined;
  episode: number | undefined;
  onOpenSettings?: () => void;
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
    subtitleSearchActive = false,
    subtitlePreflightSettled = true,
    season,
    episode,
    onOpenSettings,
  } = params;

  const { update } = useSettings();
  const subsHidden = useSubsHidden();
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
  const onOpenSettingsRef = useRef(onOpenSettings);
  onOpenSettingsRef.current = onOpenSettings;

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
  const listingRef = useRef(listing);
  listingRef.current = listing;
  const [listingMeta, setListingMeta] = useState<{
    scopeKey: string;
    audioTrackKey: string;
    hasMpvInfo: boolean;
    durationSec: number;
    firstFrameReady: boolean;
    resolutionSettled: boolean;
  } | null>(null);
  const [job, setJob] = useState<AiSubtitlesJobProgress | null>(null);
  const [readyBanner, setReadyBanner] = useState<AiSubtitlesReadyBanner | null>(null);

  const activeJobIdRef = useRef<string | null>(null);
  const activeRunRef = useRef<{
    jobId: string;
    cacheKey: string | null;
    ignoreCache: boolean;
    hadCompleteBefore: boolean;
    partialApplied: boolean;
    restoreAttempted: boolean;
  } | null>(null);
  const lastProgressCompletedRef = useRef<number>(0);
  const refreshSeqRef = useRef(0);
  const readyBannerTimerRef = useRef<number | null>(null);
  const loadedTranscriptsRef = useRef<Map<string, LoadedTranscriptEntry>>(new Map());
  const pendingSecondaryKeyRef = useRef<{ cacheKey: string; excludeId: string | null } | null>(null);
  const autoAppliedScopeAudioRef = useRef<string | null>(null);
  const suppressedAutoAudioKeysRef = useRef<Set<string>>(new Set());
  const autoTriggeredAudioKeysRef = useRef<Set<string>>(new Set());
  const delayTrackerRef = useRef(createPlaybackDelayTracker(cfg.autoDelaySeconds));
  const [delayElapsed, setDelayElapsed] = useState(cfg.autoDelaySeconds <= 0);
  const [immediateEvalAudioKey, setImmediateEvalAudioKey] = useState<string | null>(null);
  const [subtitleSettleTimedOut, setSubtitleSettleTimedOut] = useState(false);
  const [longVideoPrompt, setLongVideoPrompt] = useState<{
    durationMinutes: number;
    limitMinutes: number;
    canResume: boolean;
  } | null>(null);
  const [autoStatusText, setAutoStatusText] = useState<string | null>(null);
  const deferredUpdaterRef = useRef<DeferredSubtitleUpdater<DeferredUpdatePayload> | null>(null);
  const loadedRangesRef = useRef<SubtitleTimeRange[]>([]);
  const pendingProgressiveRef = useRef<{
    payload: Extract<DeferredUpdatePayload, { kind: "partial" | "final" }>;
    pendingRanges: SubtitleTimeRange[];
    isFinal: boolean;
    firstQueuedAt: number;
    lastPushedAt: number;
  } | null>(null);
  const progressiveTimerRef = useRef<number | null>(null);

  const clearPendingProgressive = useCallback(() => {
    if (progressiveTimerRef.current != null) {
      window.clearTimeout(progressiveTimerRef.current);
      progressiveTimerRef.current = null;
    }
    pendingProgressiveRef.current = null;
  }, []);

  const clearReadyBanner = useCallback(() => {
    if (readyBannerTimerRef.current != null) {
      window.clearTimeout(readyBannerTimerRef.current);
      readyBannerTimerRef.current = null;
    }
    setReadyBanner(null);
  }, []);

  const showReadyBanner = useCallback(
    (message: string) => {
      if (readyBannerTimerRef.current != null) {
        window.clearTimeout(readyBannerTimerRef.current);
      }
      setReadyBanner({ message, at: Date.now() });
      readyBannerTimerRef.current = window.setTimeout(() => {
        readyBannerTimerRef.current = null;
        setReadyBanner(null);
      }, READY_BANNER_DURATION_MS);
    },
    [],
  );

  useEffect(() => () => clearReadyBanner(), [clearReadyBanner]);

  const selectedAudioSig = useMemo(() => {
    const sel = snap.audioTracks.find((t) => t.selected);
    return `${snap.audioTracks.length}|${sel ? `${sel.id}:${sel.lang ?? ""}:${sel.title ?? ""}:${sel.codec ?? ""}` : "none"}`;
  }, [snap.audioTracks]);

  const effectiveDuration = mpvInfo?.durationSec ?? snap.durationSec;
  const effectiveDurationRef = useRef(effectiveDuration);
  effectiveDurationRef.current = effectiveDuration;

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

  const initialSeriesIdentity = useMemo(
    () => buildSeriesIdentity({ src, resolvedImdbId }),
    [src, resolvedImdbId],
  );
  const animeSeedId = initialSeriesIdentity.animeFranchiseSeedId;
  const [franchiseRootState, setFranchiseRootState] = useState<{
    seedId: string | null;
    rootId: string | null;
    settled: boolean;
  }>(() => ({
    seedId: animeSeedId,
    rootId: animeSeedId ? franchiseRootSync(animeSeedId) : null,
    settled: !animeSeedId || franchiseRootSync(animeSeedId) != null,
  }));

  useEffect(() => {
    if (!animeSeedId) {
      setFranchiseRootState({ seedId: null, rootId: null, settled: true });
      return;
    }
    const syncRoot = franchiseRootSync(animeSeedId);
    if (syncRoot) {
      setFranchiseRootState({ seedId: animeSeedId, rootId: syncRoot, settled: true });
      return;
    }
    let cancelled = false;
    setFranchiseRootState({ seedId: animeSeedId, rootId: null, settled: false });
    void franchiseRoot(animeSeedId)
      .then((rootId) => {
        if (!cancelled) {
          setFranchiseRootState({ seedId: animeSeedId, rootId, settled: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFranchiseRootState({ seedId: animeSeedId, rootId: null, settled: true });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [animeSeedId]);

  const resolvedFranchiseRootId =
    franchiseRootState.seedId === animeSeedId ? franchiseRootState.rootId : null;
  const franchiseSettled =
    !animeSeedId || (franchiseRootState.seedId === animeSeedId && franchiseRootState.settled);

  const seriesIdentity = useMemo(
    () =>
      buildSeriesIdentity({
        src,
        resolvedImdbId,
        franchiseRootId: resolvedFranchiseRootId,
      }),
    [src, resolvedImdbId, resolvedFranchiseRootId],
  );
  const seriesIdentityRef = useRef(seriesIdentity);
  seriesIdentityRef.current = seriesIdentity;

  useEffect(() => {
    if (seriesIdentity.candidateKeys.length > 1) {
      registerLinkedSeriesKeys(seriesIdentity.candidateKeys);
    }
  }, [seriesIdentity.candidateKeys]);

  const sessionAuto = useAiSubtitlesSessionAuto();
  const seriesPrefMatch = useMemo(
    () => lookupSeriesPreference(cfg.seriesPreferences, seriesIdentity.candidateKeys),
    [cfg.seriesPreferences, seriesIdentity.candidateKeys],
  );
  const seriesMode: AiSubtitlesSeriesMode = seriesPrefMatch?.pref.mode ?? "inherit";
  const sessionAutoActive = useMemo(
    () =>
      sessionAuto != null &&
      seriesIdentity.candidateKeys.length > 0 &&
      isSessionAutoActiveFor(seriesIdentity.candidateKeys),
    [sessionAuto, seriesIdentity.candidateKeys],
  );
  const canUseSessionAuto =
    !isLive && seriesIdentity.canonicalKey != null && !seriesIdentity.isStandaloneLocal;
  const effectiveAutomation = useMemo(
    () =>
      resolveEffectiveAutomation({
        seriesMode,
        sessionActive: sessionAutoActive,
        globalAutoMode: cfg.autoMode,
      }),
    [seriesMode, sessionAutoActive, cfg.autoMode],
  );
  const currentAudioScopeKey = `${scopeKey}|${mediaIdentity.audioTrackKey}`;
  const currentAudioScopeKeyRef = useRef(currentAudioScopeKey);
  currentAudioScopeKeyRef.current = currentAudioScopeKey;

  // Cancel any in-flight job and clear local state when media/scope changes or unmounts.
  useEffect(() => {
    activeJobIdRef.current = null;
    activeRunRef.current = null;
    pendingSecondaryKeyRef.current = null;
    autoAppliedScopeAudioRef.current = null;
    suppressedAutoAudioKeysRef.current.clear();
    autoTriggeredAudioKeysRef.current.clear();
    delayTrackerRef.current.reset();
    delayTrackerRef.current.setDelaySeconds(cfgRef.current.autoDelaySeconds);
    setDelayElapsed(cfgRef.current.autoDelaySeconds <= 0);
    setImmediateEvalAudioKey(null);
    setSubtitleSettleTimedOut(false);
    setLongVideoPrompt(null);
    setAutoStatusText(null);
    refreshSeqRef.current += 1;
    loadedTranscriptsRef.current.clear();
    loadedRangesRef.current = [];
    clearPendingProgressive();
    deferredUpdaterRef.current?.clear();
    clearReadyBanner();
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
      clearPendingProgressive();
      deferredUpdaterRef.current?.clear();
      if (desktopMpv) {
        void cancelAiSubtitlesJob(scopeKey);
      }
    };
  }, [scopeKey, desktopMpv, isLive, clearReadyBanner, clearPendingProgressive]);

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
  const refreshMediaAndCacheRef = useRef(refreshMediaAndCache);
  refreshMediaAndCacheRef.current = refreshMediaAndCache;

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
        if (progress.cacheKey && activeRunRef.current?.jobId === progress.jobId) {
          activeRunRef.current.cacheKey = progress.cacheKey;
        }
        if (
          progress.completedChunks > lastProgressCompletedRef.current &&
          !activeRunRef.current?.ignoreCache
        ) {
          lastProgressCompletedRef.current = progress.completedChunks;
          void refreshMediaAndCacheRef.current();
        }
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

  const formatAndWriteTranscript = useCallback(
    async (params: {
      cacheKey: string;
      transcript: MergedTranscript;
      isPartial: boolean;
      language: string | null;
      model: string;
      audioTrackLabel: string;
      audioOrdinal: number;
      hasMultipleAudioTracks: boolean;
      mediaTitle: string;
      season: number | null;
      episode: number | null;
    }): Promise<{ renderedPath: string; cues: SubCue[] }> => {
      const currentCfg = cfgRef.current;
      const formatted = formatTranscript(params.transcript, {
        cueBreaks: currentCfg.cueBreaks,
        wordsPerLine: currentCfg.wordsPerLine,
        maxLineLength: currentCfg.maxLineLength,
        wordTimestamps: currentCfg.wordTimestamps,
      });
      const cues: SubCue[] = formatted.map((c) => ({
        start: c.start,
        end: c.end,
        text: c.text,
      }));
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
      return { renderedPath: written.renderedPath, cues };
    },
    [],
  );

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
      allowInPlaceReload?: boolean;
      unhideSubs?: boolean;
      prewritten?: { renderedPath: string; cues: SubCue[] };
      origin: SubtitleSelectionOrigin;
    }) => {
      const bridge = bridgeRef.current;
      if (!bridge) return;
      const expectedScope = scopeKeyRef.current;
      const currentCfg = cfgRef.current;
      const written =
        params.prewritten ?? (await formatAndWriteTranscript(params));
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

      const title = buildTrackDisplayTitle({
        model: params.model,
        language: params.language,
        isPartial: params.isPartial,
        percent: params.percent,
        exactRelease: params.exactRelease,
        audioTrackLabel: params.audioTrackLabel,
        hasMultipleAudioTracks: params.hasMultipleAudioTracks,
      });

      const originalUrl = aiSubtitleOriginalUrl(params.cacheKey);
      const existingTrack = snapRef.current.subtitleTracks.find(
        (t) => t.originalUrl === originalUrl || t.url === originalUrl,
      );

      if (
        params.allowInPlaceReload &&
        existingTrack &&
        existingTrack.externalFilename &&
        existingTrack.externalFilename.replace(/\\/g, "/") ===
          written.renderedPath.replace(/\\/g, "/") &&
        bridge.reloadSubtitleTrack
      ) {
        const reloaded = await bridge.reloadSubtitleTrack(written.renderedPath, existingTrack.id, {
          cues: written.cues,
          title,
        });
        if (reloaded) {
          if (params.unhideSubs) setSubsHidden(false);
          return;
        }
      }

      if (params.secondary) {
        if (!params.forceReplace && existingTrack) {
          setSecondarySub(existingTrack.secondary ? null : existingTrack.id);
          return;
        }
        pendingSecondaryKeyRef.current = {
          cacheKey: params.cacheKey,
          excludeId: params.forceReplace ? (existingTrack?.id ?? null) : null,
        };
      }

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
          cues: written.cues,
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
      if (params.unhideSubs) {
        setSubsHidden(false);
      }
    },
    [bridgeRef, formatAndWriteTranscript],
  );

  // Shared deferred updater: keeps Yomitan lookup popups and Word lookup nav safe from live updates.
  const applyDeferredPayload = useCallback(
    async (payload: DeferredUpdatePayload) => {
      if (payload.expectedScope !== scopeKeyRef.current) return;
      if (payload.kind === "partial") {
        const ev = payload.event;
        if (activeJobIdRef.current !== ev.jobId) return;
        if (activeRunRef.current?.jobId === ev.jobId) {
          activeRunRef.current.cacheKey = ev.cacheKey;
          activeRunRef.current.partialApplied = true;
        }
        const written = await formatAndWriteTranscript({
          cacheKey: ev.cacheKey,
          transcript: ev.transcript,
          isPartial: true,
          language: ev.language,
          model: ev.model,
          audioTrackLabel: ev.audioTrackLabel,
          audioOrdinal: ev.audioOrdinal,
          hasMultipleAudioTracks: ev.hasMultipleAudioTracks,
          mediaTitle: ev.mediaTitle,
          season: ev.season,
          episode: ev.episode,
        });
        if (
          payload.expectedScope !== scopeKeyRef.current ||
          activeJobIdRef.current !== ev.jobId
        ) {
          return;
        }
        const originalUrl = aiSubtitleOriginalUrl(ev.cacheKey);
        const existingTrack = snapRef.current.subtitleTracks.find(
          (t) => t.originalUrl === originalUrl || t.url === originalUrl,
        );
        const plan = resolveProgressiveTrackState({
          existingTrack,
          autoActivateTrack: cfgRef.current.autoActivateTrack,
          subsHidden: isSubsHidden(),
          renderedPath: written.renderedPath,
        });
        await injectTranscript({
          cacheKey: ev.cacheKey,
          transcript: ev.transcript,
          isPartial: true,
          percent: ev.percent,
          exactRelease: true,
          language: ev.language,
          model: ev.model,
          audioTrackLabel: ev.audioTrackLabel,
          audioOrdinal: ev.audioOrdinal,
          hasMultipleAudioTracks: ev.hasMultipleAudioTracks,
          mediaTitle: ev.mediaTitle,
          season: ev.season,
          episode: ev.episode,
          select: plan.select,
          secondary: plan.secondary,
          forceReplace: plan.forceReplace,
          allowInPlaceReload: plan.canReloadInPlace,
          unhideSubs: plan.unhideSubs,
          prewritten: written,
          origin: existingTrack ? "manual" : cfgRef.current.autoActivateTrack ? "manual" : "automatic",
        });
        loadedRangesRef.current = mergeTimeRanges(ev.coveredRanges ?? []);
        return;
      }

      if (payload.kind === "final") {
        const res = payload.result;
        const originalUrl = aiSubtitleOriginalUrl(res.cacheKey);
        const existingTrack = snapRef.current.subtitleTracks.find(
          (t) => t.originalUrl === originalUrl || t.url === originalUrl,
        );
        const plan = resolveProgressiveTrackState({
          existingTrack,
          autoActivateTrack: cfgRef.current.autoActivateTrack,
          subsHidden: isSubsHidden(),
          renderedPath: payload.renderedPath,
        });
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
          select: plan.select,
          secondary: plan.secondary,
          forceReplace: plan.forceReplace,
          allowInPlaceReload: plan.canReloadInPlace,
          unhideSubs: plan.unhideSubs,
          prewritten: { renderedPath: payload.renderedPath, cues: payload.cues },
          origin: "manual",
        });
        loadedRangesRef.current = [[0, Math.max(effectiveDurationRef.current || 0, 86400)]];
        if (plan.select && plan.unhideSubs) {
          publishAiPreferredLoadState({
            mediaUrl: srcRef.current.url,
            status: "applied",
            appliedTrackUrl: originalUrl,
          });
        }
        return;
      }

      if (payload.kind === "reformat") {
        const loadedEntries = Array.from(loadedTranscriptsRef.current.entries());
        if (loadedEntries.length === 0) return;
        const currentTracks = snapRef.current.subtitleTracks;
        for (const [cacheKey, entry] of loadedEntries) {
          const originalUrl = aiSubtitleOriginalUrl(cacheKey);
          const trackInMpv = currentTracks.find(
            (t) => t.originalUrl === originalUrl || t.url === originalUrl,
          );
          if (!trackInMpv) continue;
          const written = await formatAndWriteTranscript({
            cacheKey,
            transcript: entry.transcript,
            isPartial: entry.isPartial,
            language: entry.language,
            model: entry.model,
            audioTrackLabel: entry.audioTrackLabel,
            audioOrdinal: entry.audioOrdinal,
            hasMultipleAudioTracks: entry.hasMultipleAudioTracks,
            mediaTitle: entry.mediaTitle,
            season: entry.season,
            episode: entry.episode,
          });
          if (payload.expectedScope !== scopeKeyRef.current) return;
          const plan = resolveProgressiveTrackState({
            existingTrack: trackInMpv,
            autoActivateTrack: cfgRef.current.autoActivateTrack,
            subsHidden: isSubsHidden(),
            renderedPath: written.renderedPath,
          });
          await injectTranscript({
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
            select: plan.select,
            secondary: plan.secondary,
            forceReplace: plan.forceReplace,
            allowInPlaceReload: plan.canReloadInPlace,
            unhideSubs: plan.unhideSubs,
            prewritten: written,
            origin: "manual",
          });
        }
      }
    },
    [formatAndWriteTranscript, injectTranscript],
  );

  const applyDeferredPayloadRef = useRef(applyDeferredPayload);
  applyDeferredPayloadRef.current = applyDeferredPayload;

  const evaluatePendingProgressive = useCallback(() => {
    const pending = pendingProgressiveRef.current;
    if (!pending) return;

    if (pending.payload.expectedScope !== scopeKeyRef.current) {
      clearPendingProgressive();
      return;
    }

    const s = snapRef.current;
    const cacheKey =
      pending.payload.kind === "partial"
        ? pending.payload.event.cacheKey
        : pending.payload.result.cacheKey;
    const originalUrl = aiSubtitleOriginalUrl(cacheKey);
    const existingTrack = s.subtitleTracks.find(
      (t) => t.originalUrl === originalUrl || t.url === originalUrl,
    );
    const hiddenNow = isSubsHidden();
    const isPrimary = existingTrack?.selected === true;
    const isSecondary = existingTrack?.secondary === true;
    const aiTrackVisible = (isPrimary && !hiddenNow) || isSecondary;
    const hasActiveSubtitleText = isPrimary
      ? !hiddenNow && s.subText.trim().length > 0
      : isSecondary
        ? s.secondarySubText.trim().length > 0
        : false;

    const now = Date.now();
    const decision = evaluateProgressiveReloadPolicy({
      lookupEngaged: isLookupEngaged(),
      hasExistingAiTrack: existingTrack != null,
      aiTrackVisible,
      isPlaying: s.status === "playing",
      hasActiveSubtitleText,
      positionSec: s.positionSec,
      subDelaySec: s.subDelaySec,
      loadedRanges: loadedRangesRef.current,
      pendingRanges: pending.pendingRanges,
      isFinal: pending.isFinal,
      elapsedSinceQueuedMs: now - pending.firstQueuedAt,
      elapsedSinceLastPushMs: now - pending.lastPushedAt,
    });

    if (decision.action === "apply-now") {
      if (progressiveTimerRef.current != null) {
        window.clearTimeout(progressiveTimerRef.current);
        progressiveTimerRef.current = null;
      }
      pendingProgressiveRef.current = null;
      void deferredUpdaterRef.current?.push(pending.payload).catch((err) => {
        console.warn("[ai-subtitles] progressive update failed", err);
      });
      return;
    }

    if (progressiveTimerRef.current != null) {
      window.clearTimeout(progressiveTimerRef.current);
      progressiveTimerRef.current = null;
    }

    if (decision.action === "wait" && decision.waitMs != null) {
      progressiveTimerRef.current = window.setTimeout(() => {
        progressiveTimerRef.current = null;
        evaluatePendingProgressive();
      }, decision.waitMs);
    }
  }, [clearPendingProgressive]);

  const evaluatePendingProgressiveRef = useRef(evaluatePendingProgressive);
  evaluatePendingProgressiveRef.current = evaluatePendingProgressive;

  const scheduleProgressiveUpdate = useCallback(
    (
      payload: Extract<DeferredUpdatePayload, { kind: "partial" | "final" }>,
      pendingRanges: SubtitleTimeRange[],
      isFinal: boolean,
    ) => {
      const existing = pendingProgressiveRef.current;
      // Never let an earlier partial chunk overwrite a queued final 100% track.
      if (existing?.isFinal && !isFinal) return;
      const now = Date.now();
      pendingProgressiveRef.current = {
        payload,
        pendingRanges: mergeTimeRanges(pendingRanges),
        isFinal,
        firstQueuedAt: existing ? existing.firstQueuedAt : now,
        lastPushedAt: now,
      };
      evaluatePendingProgressive();
    },
    [evaluatePendingProgressive],
  );
  const scheduleProgressiveUpdateRef = useRef(scheduleProgressiveUpdate);
  scheduleProgressiveUpdateRef.current = scheduleProgressiveUpdate;

  useEffect(() => {
    const updater = createDeferredSubtitleUpdater<DeferredUpdatePayload>(
      isLookupEngaged,
      (payload) => applyDeferredPayloadRef.current(payload),
    );
    deferredUpdaterRef.current = updater;
    const unsubLookup = subscribeLookupEngagement(() => {
      if (!isLookupEngaged()) {
        evaluatePendingProgressiveRef.current();
        void updater.flush().catch((err) => {
          console.warn("[ai-subtitles] deferred flush failed", err);
        });
      }
    });
    return () => {
      unsubLookup();
      clearPendingProgressive();
      updater.clear();
      if (deferredUpdaterRef.current === updater) {
        deferredUpdaterRef.current = null;
      }
    };
  }, [clearPendingProgressive]);

  // Listen to native progressive partial-ready events.
  useEffect(() => {
    if (!desktopMpv) return;
    let disposed = false;
    let unlisten: (() => void) | null = null;
    void listenAiSubtitlesPartialReady((ev) => {
      if (disposed) return;
      if (cfgRef.current.deliveryMode !== "progressive") return;
      if (ev.scopeKey !== scopeKeyRef.current) return;
      if (!activeJobIdRef.current || ev.jobId !== activeJobIdRef.current) return;
      scheduleProgressiveUpdateRef.current(
        { kind: "partial", event: ev, expectedScope: ev.scopeKey },
        ev.coveredRanges ?? [],
        false,
      );
    }).then((fn) => {
      if (disposed) fn();
      else unlisten = fn;
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, [desktopMpv]);

  // Re-evaluate queued progressive/final reloads whenever a silent gap opens, playback pauses,
  // user seeks, or playback nears the uncovered subtitle frontier.
  const hasPrimarySubText = snap.subText.trim().length > 0;
  const hasSecondarySubText = snap.secondarySubText.trim().length > 0;
  const positionBucketSec = Math.floor(snap.positionSec);
  const activeAiTrackSig = useMemo(
    () =>
      snap.subtitleTracks
        .filter((t) => (t.selected || t.secondary === true) && isAiSubtitleTrack(t))
        .map((t) => `${t.id}:${t.selected ? "1" : "0"}:${t.secondary ? "1" : "0"}`)
        .join("|"),
    [snap.subtitleTracks],
  );
  useEffect(() => {
    if (pendingProgressiveRef.current) {
      evaluatePendingProgressive();
    }
  }, [
    hasPrimarySubText,
    hasSecondarySubText,
    snap.status,
    positionBucketSec,
    snap.subDelaySec,
    subsHidden,
    activeAiTrackSig,
    evaluatePendingProgressive,
  ]);

  // Instant zero-cost re-formatting when layout or export format changes.
  useEffect(() => {
    if (!desktopMpv || !bridgeReady) return;
    if (loadedTranscriptsRef.current.size === 0) return;
    void deferredUpdaterRef.current
      ?.push({ kind: "reformat", expectedScope: scopeKeyRef.current })
      .catch((err) => {
        console.warn("[ai-subtitles] reformat failed", err);
      });
  }, [
    desktopMpv,
    bridgeReady,
    cfg.cueBreaks,
    cfg.wordsPerLine,
    cfg.maxLineLength,
    cfg.exportFormat,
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

  // Prefer cached AI subtitles on load (exact release + complete + active audio, zero API cost).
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
        unhideSubs: true,
        origin: "automatic",
      });
      if (scopeKeyRef.current !== expectedScope) return;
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

  const restoreCompleteTrackIfNeeded = useCallback(
    async (
      run: {
        jobId: string;
        cacheKey: string | null;
        ignoreCache: boolean;
        hadCompleteBefore: boolean;
        partialApplied: boolean;
        restoreAttempted: boolean;
      } | null,
      expectedScope: string,
    ) => {
      if (!run || run.restoreAttempted || !run.cacheKey) return;
      if (!shouldRestoreCompleteTrackAfterRegenerateCancel(run)) return;
      run.restoreAttempted = true;
      try {
        const loaded = await getAiSubtitlesTranscript(cfgRef.current, run.cacheKey, false);
        if (scopeKeyRef.current !== expectedScope) return;
        const written = await formatAndWriteTranscript({
          cacheKey: loaded.key,
          transcript: loaded.transcript,
          isPartial: false,
          language: loaded.language,
          model: loaded.model,
          audioTrackLabel: loaded.audioTrackLabel,
          audioOrdinal: loaded.audioOrdinal,
          hasMultipleAudioTracks: loaded.hasMultipleAudioTracks,
          mediaTitle: loaded.mediaTitle,
          season: loaded.season,
          episode: loaded.episode,
        });
        if (scopeKeyRef.current !== expectedScope) return;
        const originalUrl = aiSubtitleOriginalUrl(loaded.key);
        const existingTrack = snapRef.current.subtitleTracks.find(
          (t) => t.originalUrl === originalUrl || t.url === originalUrl,
        );
        const plan = resolveProgressiveTrackState({
          existingTrack,
          autoActivateTrack: cfgRef.current.autoActivateTrack,
          subsHidden: isSubsHidden(),
          renderedPath: written.renderedPath,
        });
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
          select: plan.select,
          secondary: plan.secondary,
          forceReplace: plan.forceReplace,
          allowInPlaceReload: plan.canReloadInPlace,
          unhideSubs: plan.unhideSubs,
          prewritten: written,
          origin: "manual",
        });
      } catch (err) {
        console.warn("[ai-subtitles] could not restore complete track after regenerate cancel", err);
      }
    },
    [formatAndWriteTranscript, injectTranscript],
  );

  const startGeneration = useCallback(
    (ignoreCache: boolean) => {
      if (!desktopMpv || !cfgRef.current.enabled) return;
      if (activeJobIdRef.current) return;

      delayTrackerRef.current.cancel();
      setLongVideoPrompt(null);
      setAutoStatusText(null);
      clearReadyBanner();
      clearPendingProgressive();
      loadedRangesRef.current = [];
      const jobId = crypto.randomUUID();
      const expectedScope = scopeKeyRef.current;
      const currentListing = listingRef.current;
      const activeKey = currentListing.activeCacheKey ?? null;
      const hadCompleteBefore = currentListing.tracks.some(
        (t) => !t.isPartial && (activeKey ? t.key === activeKey : t.matchesActiveKey),
      );
      lastProgressCompletedRef.current = 0;
      const runState = {
        jobId,
        cacheKey: activeKey,
        ignoreCache,
        hadCompleteBefore,
        partialApplied: false,
        restoreAttempted: false,
      };
      activeRunRef.current = runState;
      activeJobIdRef.current = jobId;
      setJob({
        jobId,
        scopeKey: expectedScope,
        cacheKey: activeKey ?? "",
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
          const rawPos = snapRef.current.positionSec;
          const startPositionSec =
            Number.isFinite(rawPos) && rawPos > 0 ? rawPos : undefined;
          const res = await startAiSubtitlesJob({
            jobId,
            scopeKey: expectedScope,
            config: cfgRef.current,
            identity,
            headers: srcRef.current.headers,
            ignoreCache,
            startPositionSec,
          });
          if (scopeKeyRef.current !== expectedScope || activeJobIdRef.current !== jobId) return;

          // Persist final formatted file (.srt/.vtt in saveFolder) immediately at 100%,
          // while deferring ONLY the visual mpv swap if the user is mid-lookup in Yomitan.
          const written = await formatAndWriteTranscript({
            cacheKey: res.cacheKey,
            transcript: res.transcript,
            isPartial: false,
            language: res.language,
            model: res.model,
            audioTrackLabel: res.audioTrackLabel,
            audioOrdinal: res.audioOrdinal,
            hasMultipleAudioTracks: res.hasMultipleAudioTracks,
            mediaTitle: res.mediaTitle,
            season: res.season,
            episode: res.episode,
          });
          if (scopeKeyRef.current !== expectedScope || activeJobIdRef.current !== jobId) return;

          scheduleProgressiveUpdate(
            {
              kind: "final",
              result: res,
              renderedPath: written.renderedPath,
              cues: written.cues,
              expectedScope,
            },
            [[0, Math.max(effectiveDurationRef.current || 0, 86400)]],
            true,
          );

          await refreshMediaAndCache();
          if (activeJobIdRef.current === jobId) {
            activeJobIdRef.current = null;
            if (activeRunRef.current?.jobId === jobId) {
              activeRunRef.current = null;
            }
            setJob(null);
            showReadyBanner("AI subtitles ready");
          }
        } catch (err) {
          if (scopeKeyRef.current !== expectedScope) return;
          const msg = err instanceof Error ? err.message : String(err);
          suppressedAutoAudioKeysRef.current.add(currentAudioScopeKeyRef.current);
          if (activeJobIdRef.current === jobId) {
            activeJobIdRef.current = null;
          }
          if (activeRunRef.current?.jobId === jobId) {
            activeRunRef.current = null;
          }
          if (msg === "Cancelled") {
            setJob(null);
          } else {
            setJob({
              jobId,
              scopeKey: expectedScope,
              cacheKey: listingRef.current.activeCacheKey ?? "",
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
          if (msg === "Cancelled") {
            await restoreCompleteTrackIfNeeded(runState, expectedScope);
          }
        }
      })();
    },
    [
      desktopMpv,
      resolvedImdbId,
      season,
      episode,
      clearReadyBanner,
      clearPendingProgressive,
      formatAndWriteTranscript,
      refreshMediaAndCache,
      restoreCompleteTrackIfNeeded,
      scheduleProgressiveUpdate,
      showReadyBanner,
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
          unhideSubs: !secondary,
          origin: "manual",
        });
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
    const scope = scopeKeyRef.current;
    suppressedAutoAudioKeysRef.current.add(currentAudioScopeKeyRef.current);
    delayTrackerRef.current.cancel();
    setImmediateEvalAudioKey(null);
    setLongVideoPrompt(null);
    activeJobIdRef.current = null;
    activeRunRef.current = null;
    loadedRangesRef.current = [];
    clearPendingProgressive();
    deferredUpdaterRef.current?.clear();
    clearReadyBanner();
    setJob(null);
    void cancelAiSubtitlesJob(scope).finally(() => {
      if (scopeKeyRef.current === scope) {
        void refreshMediaAndCacheRef.current();
      }
    });
  }, [clearReadyBanner, clearPendingProgressive]);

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

  const loadedAiTracks = useMemo(
    () => snap.subtitleTracks.filter((t) => isAiSubtitleTrack(t)),
    [snap.subtitleTracks],
  );
  const selectedPrimaryAi = useMemo(
    () => loadedAiTracks.find((t) => t.selected) ?? null,
    [loadedAiTracks],
  );
  const selectedSecondaryAi = useMemo(
    () => loadedAiTracks.find((t) => t.secondary === true) ?? null,
    [loadedAiTracks],
  );
  const activeAiTrackId = selectedPrimaryAi?.id ?? selectedSecondaryAi?.id ?? null;
  const activeAiTrackVisible =
    selectedPrimaryAi != null ? !subsHidden : selectedSecondaryAi != null;
  const hasReadyTrack =
    loadedAiTracks.length > 0 || listing.tracks.some((t) => !t.isPartial);
  const canResumePartial = listing.tracks.some((t) => t.isPartial && t.matchesActiveKey);

  const isRunning = isJobRunningStage(job);
  const blockedReason = isLive || mpvInfo?.isLive === true
    ? "Unavailable for live streams"
    : missingKeyProvider
      ? `Set your ${missingKeyProvider} API key in Settings → Languages → Subtitle generation.`
      : preflight.ok
        ? null
        : preflight.error;

  const toggleOrGenerate = useCallback((): AiSubtitlesToggleOutcome => {
    const decision = resolveAiQuickToggleAction({
      source: "hotkey",
      isRunning,
      blockedReason,
      hasReadyTrack,
      activeAiTrackVisible,
    });
    if (decision.kind === "noop" || decision.kind === "open-menu") return "busy";
    if (decision.kind === "blocked") return "blocked";
    if (decision.kind === "turn-off") {
      if (selectedPrimaryAi) {
        setSubsHidden(false);
        bridgeRef.current?.setSubtitleTrack(null, "manual");
      } else if (selectedSecondaryAi) {
        setSecondarySub(null);
      }
      return "toggled-off";
    }
    if (decision.kind === "turn-on") {
      const activeUrl = listing.activeCacheKey
        ? aiSubtitleOriginalUrl(listing.activeCacheKey)
        : null;
      const loadedTarget =
        (activeUrl
          ? loadedAiTracks.find((t) => t.originalUrl === activeUrl || t.url === activeUrl)
          : undefined) ?? loadedAiTracks[0];
      if (loadedTarget) {
        setSubsHidden(false);
        bridgeRef.current?.setSubtitleTrack(loadedTarget.id, "manual");
        return "toggled-on";
      }
      const completeTracks = listing.tracks.filter((t) => !t.isPartial);
      const preferred =
        completeTracks.find((t) => t.matchesActiveKey) ??
        selectPreferredCachedTrack(completeTracks, true) ??
        completeTracks[0];
      if (preferred) {
        selectTrack(preferred.key, false, false);
        return "toggled-on";
      }
    }
    startGeneration(false);
    return "started";
  }, [
    isRunning,
    blockedReason,
    hasReadyTrack,
    activeAiTrackVisible,
    selectedPrimaryAi,
    selectedSecondaryAi,
    bridgeRef,
    listing.activeCacheKey,
    listing.tracks,
    loadedAiTracks,
    selectTrack,
    startGeneration,
  ]);

  const setCueBreaks = useCallback(
    (cueBreaks: AiSubtitlesCueBreaks) => {
      update({
        aiSubtitles: sanitizeAiSubtitlesSettings({ ...cfgRef.current, cueBreaks }),
      });
    },
    [update],
  );

  const openSaveFolder = useCallback(() => {
    void openAiSubtitlesSaveFolder(cfgRef.current).catch((err) => {
      console.warn("[ai-subtitles] could not open save folder", err);
    });
  }, []);

  const openSettings = useCallback(() => {
    onOpenSettingsRef.current?.();
  }, []);

  // Sync audio track switches and configured delay seconds with the playback delay tracker.
  useEffect(() => {
    delayTrackerRef.current.setDelaySeconds(cfg.autoDelaySeconds);
    delayTrackerRef.current.onAudioTrackChanged(mediaIdentity.audioTrackKey);
    setDelayElapsed(delayTrackerRef.current.isDone());
  }, [cfg.autoDelaySeconds, mediaIdentity.audioTrackKey]);

  useEffect(() => {
    setLongVideoPrompt(null);
    setAutoStatusText(null);
    setImmediateEvalAudioKey(null);
  }, [mediaIdentity.audioTrackKey]);

  // Safety timeout for When missing so slow or offline subtitle addons cannot stall automation.
  useEffect(() => {
    if (
      !desktopMpv ||
      !cfg.enabled ||
      isLive ||
      !snap.firstFrameReady ||
      subtitleSettleTimedOut ||
      (subtitlePreflightSettled && !subtitleSearchActive)
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSubtitleSettleTimedOut(true);
    }, SUBTITLE_SETTLE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [
    desktopMpv,
    cfg.enabled,
    isLive,
    snap.firstFrameReady,
    subtitleSettleTimedOut,
    subtitlePreflightSettled,
    subtitleSearchActive,
    scopeKey,
  ]);

  // Tick start delay ONLY while video is genuinely playing after first frame (pauses on pause/buffering).
  const canTickDelay =
    desktopMpv &&
    cfg.enabled &&
    !isLive &&
    mpvInfo?.isLive !== true &&
    bridgeReady &&
    keysLoaded &&
    resolutionSettled &&
    franchiseSettled &&
    !missingKeyProvider &&
    preflight.ok &&
    (effectiveAutomation.mode === "always" || effectiveAutomation.mode === "missing") &&
    !isRunning &&
    !delayElapsed &&
    immediateEvalAudioKey !== currentAudioScopeKey &&
    !suppressedAutoAudioKeysRef.current.has(currentAudioScopeKey) &&
    !autoTriggeredAudioKeysRef.current.has(currentAudioScopeKey);

  useEffect(() => {
    if (!canTickDelay) return;
    const id = window.setInterval(() => {
      const s = snapRef.current;
      const done = delayTrackerRef.current.tick(500, {
        isPlaying: s.status === "playing",
        firstFrameReady: s.firstFrameReady,
        buffering: s.buffering,
        hasValidDuration: (effectiveDurationRef.current ?? 0) > 0,
      });
      if (done) {
        setDelayElapsed(true);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [canTickDelay]);

  const setSeriesMode = useCallback(
    (mode: AiSubtitlesSeriesMode) => {
      const identity = seriesIdentityRef.current;
      if (!identity.canonicalKey) return;
      const nextPrefs = updateSeriesPreferencesMap(cfgRef.current.seriesPreferences, {
        canonicalKey: identity.canonicalKey,
        candidateKeys: identity.candidateKeys,
        mode,
        title: identity.displayTitle,
      });
      update({
        aiSubtitles: sanitizeAiSubtitlesSettings({
          ...cfgRef.current,
          seriesPreferences: nextPrefs,
        }),
      });
      const audioScopeKey = currentAudioScopeKeyRef.current;
      if (mode === "always" || mode === "missing") {
        suppressedAutoAudioKeysRef.current.delete(audioScopeKey);
        autoTriggeredAudioKeysRef.current.delete(audioScopeKey);
        if (!isRunning) {
          setImmediateEvalAudioKey(audioScopeKey);
        }
      } else if (mode === "never") {
        delayTrackerRef.current.cancel();
        setImmediateEvalAudioKey(null);
        setLongVideoPrompt(null);
        setAutoStatusText(null);
      }
    },
    [update, isRunning],
  );

  const setSessionAuto = useCallback(
    (enabled: boolean) => {
      const identity = seriesIdentityRef.current;
      if (!identity.canonicalKey || identity.isStandaloneLocal) return;
      const audioScopeKey = currentAudioScopeKeyRef.current;
      if (enabled) {
        enableSessionAuto({
          canonicalKey: identity.canonicalKey,
          candidateKeys: identity.candidateKeys,
          displayTitle: identity.displayTitle,
        });
        suppressedAutoAudioKeysRef.current.delete(audioScopeKey);
        autoTriggeredAudioKeysRef.current.delete(audioScopeKey);
        if (!isRunning) {
          setImmediateEvalAudioKey(audioScopeKey);
        }
      } else {
        disableSessionAuto();
        setImmediateEvalAudioKey(null);
        setLongVideoPrompt(null);
        setAutoStatusText(null);
      }
    },
    [isRunning],
  );

  const confirmLongVideo = useCallback(() => {
    setImmediateEvalAudioKey(null);
    setLongVideoPrompt(null);
    setAutoStatusText(null);
    autoTriggeredAudioKeysRef.current.add(currentAudioScopeKeyRef.current);
    startGeneration(false);
  }, [startGeneration]);

  const dismissLongVideo = useCallback(() => {
    setImmediateEvalAudioKey(null);
    setLongVideoPrompt(null);
    setAutoStatusText(null);
    suppressedAutoAudioKeysRef.current.add(currentAudioScopeKeyRef.current);
    delayTrackerRef.current.cancel();
  }, []);

  // Evaluate Stage 4 automation hierarchy & credit guards.
  const listingFreshForAuto =
    listingMeta != null &&
    listingMeta.scopeKey === scopeKey &&
    listingMeta.audioTrackKey === mediaIdentity.audioTrackKey &&
    listingMeta.hasMpvInfo &&
    listingMeta.durationSec > 0 &&
    listingMeta.firstFrameReady &&
    listingMeta.resolutionSettled;

  const subtitlesSettled = (subtitlePreflightSettled && !subtitleSearchActive) || subtitleSettleTimedOut;

  useEffect(() => {
    if (!desktopMpv || !bridgeReady || !keysLoaded || !resolutionSettled || !franchiseSettled) {
      return;
    }
    if (!listingFreshForAuto) return;

    const preferredTrack = selectPreferredCachedTrack(listing.tracks, true);
    const hasExactCompleteCache = preferredTrack != null;
    const hasResumablePartialCache = listing.tracks.some((t) => t.isPartial && t.matchesActiveKey);
    const hasValidConfig = !isLive && mpvInfo?.isLive !== true && !missingKeyProvider && preflight.ok;
    const preferredSubLangs = trackPreferences(
      src,
      settings,
      readPlayerPrefs(src.meta.id),
    ).subLangs;
    const hasDialogueSubtitle = hasAvailableDialogueSubtitle(
      snap.subtitleTracks,
      preferredSubLangs,
      listing.tracks,
    );

    const decision = evaluateAutomationDecision({
      enabled: cfg.enabled,
      desktopMpv,
      isLive: isLive || mpvInfo?.isLive === true,
      hasValidConfig,
      durationSec: effectiveDuration,
      preferCachedOnLoad: cfg.preferCachedOnLoad,
      hasExactCompleteCache,
      hasResumablePartialCache,
      seriesMode,
      sessionActive: sessionAutoActive,
      globalAutoMode: cfg.autoMode,
      isJobRunning: isRunning,
      suppressedForCurrentPlay:
        suppressedAutoAudioKeysRef.current.has(currentAudioScopeKey) ||
        autoTriggeredAudioKeysRef.current.has(currentAudioScopeKey),
      bypassDelay: immediateEvalAudioKey === currentAudioScopeKey,
      delayElapsed,
      subtitlesSettled,
      hasDialogueSubtitle,
      autoMaxDurationMinutes: cfg.autoMaxDurationMinutes,
    });

    if (decision.action === "load-cache") {
      setLongVideoPrompt(null);
      setAutoStatusText(null);
      if (!preferredTrack) return;
      const scopeAudioKey = `${scopeKey}|${mediaIdentity.audioTrackKey}|${preferredTrack.key}`;
      const preferredUrl = aiSubtitleOriginalUrl(preferredTrack.key);
      const alreadyInMpv = snap.subtitleTracks.some(
        (t) => t.originalUrl === preferredUrl || t.url === preferredUrl,
      );
      if (
        !cfg.preferCachedOnLoad &&
        !alreadyInMpv &&
        autoAppliedScopeAudioRef.current !== scopeAudioKey &&
        bridgeRef.current?.canAutoSelectSubtitle?.() !== false
      ) {
        autoAppliedScopeAudioRef.current = scopeAudioKey;
        selectTrack(preferredTrack.key, false, false);
      }
      return;
    }

    if (decision.action === "skip-subtitle-available") {
      setLongVideoPrompt(null);
      setAutoStatusText("Auto-AI skipped (subtitle available)");
      return;
    }

    if (decision.action === "confirm-long-video") {
      setLongVideoPrompt({
        durationMinutes: decision.durationMinutes,
        limitMinutes: decision.limitMinutes,
        canResume: decision.canResume,
      });
      setAutoStatusText("Auto-AI paused (long video)");
      return;
    }

    if (decision.action === "resume" || decision.action === "generate") {
      setImmediateEvalAudioKey(null);
      setLongVideoPrompt(null);
      setAutoStatusText(null);
      autoTriggeredAudioKeysRef.current.add(currentAudioScopeKey);
      startGeneration(false);
      return;
    }

    if (decision.action === "wait-delay" || decision.action === "wait-subtitles") {
      setLongVideoPrompt(null);
      return;
    }

    setLongVideoPrompt(null);
    if (decision.reason !== "job-running" && decision.reason !== "suppressed") {
      setAutoStatusText(null);
    }
  }, [
    desktopMpv,
    bridgeReady,
    bridgeRef,
    keysLoaded,
    resolutionSettled,
    franchiseSettled,
    listingFreshForAuto,
    listing.tracks,
    isLive,
    mpvInfo?.isLive,
    missingKeyProvider,
    preflight.ok,
    src,
    settings,
    snap.subtitleTracks,
    cfg.enabled,
    cfg.preferCachedOnLoad,
    cfg.autoMode,
    cfg.autoMaxDurationMinutes,
    effectiveDuration,
    seriesMode,
    sessionAutoActive,
    isRunning,
    currentAudioScopeKey,
    immediateEvalAudioKey,
    delayElapsed,
    subtitlesSettled,
    scopeKey,
    mediaIdentity.audioTrackKey,
    selectTrack,
    startGeneration,
  ]);

  const menuState = useMemo<AiSubtitlesMenuState>(() => {
    const tracks: AiSubtitlesMenuTrack[] = listing.tracks.map((t) => ({
      ...t,
      injectedUrl: aiSubtitleOriginalUrl(t.key),
    }));
    return {
      enabled: cfg.enabled,
      available: desktopMpv,
      showPlayerButton: cfg.showPlayerButton,
      progressIndicatorStyle: cfg.progressIndicatorStyle,
      progressIndicatorVisibility: cfg.progressIndicatorVisibility,
      progressIndicatorOpacity: cfg.progressIndicatorOpacity,
      isLive: isLive || mpvInfo?.isLive === true,
      provider: cfg.provider,
      providerName: PROVIDER_NAMES[cfg.provider],
      model: activeProviderModel(cfg),
      cueBreaks: cfg.cueBreaks,
      missingKeyProvider,
      preflightError: preflight.ok ? null : preflight.error,
      audioTrackLabel: mediaIdentity.audioTrackLabel,
      hasMultipleAudioTracks: mediaIdentity.hasMultipleAudioTracks,
      activeCacheKey: listing.activeCacheKey,
      tracks,
      job,
      readyBanner,
      activeAiTrackId,
      activeAiTrackVisible,
      hasReadyTrack,
      canResumePartial,
      seriesKey: seriesIdentity.canonicalKey,
      seriesTitle: seriesIdentity.displayTitle,
      seriesMode,
      globalAutoMode: cfg.autoMode,
      sessionAutoActive,
      canUseSessionAuto,
      effectiveAutoMode: effectiveAutomation.mode,
      effectiveAutoSource: effectiveAutomation.source,
      autoStatusText,
      longVideoPrompt,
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
    readyBanner,
    activeAiTrackId,
    activeAiTrackVisible,
    hasReadyTrack,
    canResumePartial,
    seriesIdentity.canonicalKey,
    seriesIdentity.displayTitle,
    seriesMode,
    sessionAutoActive,
    canUseSessionAuto,
    effectiveAutomation.mode,
    effectiveAutomation.source,
    autoStatusText,
    longVideoPrompt,
  ]);

  const actions = useMemo(
    () => ({
      generate: () => startGeneration(false),
      regenerate: () => startGeneration(true),
      cancel,
      selectTrack,
      dismissError,
      toggleOrGenerate,
      setCueBreaks,
      setSeriesMode,
      setSessionAuto,
      confirmLongVideo,
      dismissLongVideo,
      openSaveFolder,
      openSettings,
      dismissReadyBanner: clearReadyBanner,
    }),
    [
      startGeneration,
      cancel,
      selectTrack,
      dismissError,
      toggleOrGenerate,
      setCueBreaks,
      setSeriesMode,
      setSessionAuto,
      confirmLongVideo,
      dismissLongVideo,
      openSaveFolder,
      openSettings,
      clearReadyBanner,
    ],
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
