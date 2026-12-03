import { useEffect } from "react";
import { SubtitleMenuBody } from "@/components/player/subtitle-menu";
import {
  publishAiSubtitlesHandle,
  type AiSubtitlesMenuState,
} from "@/components/player/subtitle-menu/ai-subtitles-store";
import {
  publishSubtitleContext,
  type SubtitleContentContext,
} from "@/components/player/subtitle-menu/subtitle-context-store";
import { modalOverlayEmitAction } from "@/lib/modal-overlay";
import type { TrackInfo } from "@/lib/player/bridge";
import type { SubtitleAddHandler } from "@/lib/player/subtitle-load";
import { ResizableSubtitlePanel } from "@/components/player/subtitle-menu/resizable-panel";
import type { GeneratedSubtitleGroup } from "@/lib/subtitles/types";
import {
  clearTranslationJobs,
  registerTranslationJob,
  type TranslationJob,
} from "@/lib/subtitles/translation-jobs";
import { replaceAddedSubs } from "@/lib/subtitles/added-subs";

export type SubtitleModalState = {
  engine?: "html5" | "mpv";
  tracks: TrackInfo[];
  selectedId: string | null;
  delaySec: number;
  metaImdbId: string | null;
  metaTitle: string | null;
  metaReleaseDate: string | null;
  season: number | null;
  episode: number | null;
  preferredLanguages: string[];
  subtitleContext: SubtitleContentContext | null;
  aiSubtitlesState?: AiSubtitlesMenuState | null;
  generated?: GeneratedSubtitleGroup[];
  translations?: TranslationJob[];
  addedUrls?: string[];
};

type Props = {
  state: SubtitleModalState;
  onSelect: (id: string | null) => void;
  onSelectSecondary: (id: string | null) => void;
  onDelay: (sec: number) => void;
  onEnterSync: () => void;
  onAddSubtitle: SubtitleAddHandler;
  onClose: () => void;
};

export function SubtitleModal({
  state,
  onSelect,
  onSelectSecondary,
  onDelay,
  onEnterSync,
  onAddSubtitle,
  onClose,
}: Props) {
  useEffect(() => {
    publishSubtitleContext(state.subtitleContext);
    return () => publishSubtitleContext(null);
  }, [state.subtitleContext]);

  useEffect(() => {
    clearTranslationJobs();
    for (const job of state.translations ?? []) registerTranslationJob(job);
    replaceAddedSubs(state.addedUrls ?? []);
  }, [state.translations, state.addedUrls]);
  useEffect(() => () => clearTranslationJobs(), []);

  useEffect(() => {
    if (!state.aiSubtitlesState) {
      publishAiSubtitlesHandle(null);
      return;
    }
    publishAiSubtitlesHandle({
      state: state.aiSubtitlesState,
      actions: {
        generate: () => {
          void modalOverlayEmitAction("modal://subtitle/ai-generate", {});
        },
        regenerate: () => {
          void modalOverlayEmitAction("modal://subtitle/ai-regenerate", {});
        },
        cancel: () => {
          void modalOverlayEmitAction("modal://subtitle/ai-cancel", {});
        },
        selectTrack: (cacheKey, isPartial, secondary) => {
          void modalOverlayEmitAction("modal://subtitle/ai-select", {
            cacheKey,
            isPartial,
            secondary,
          });
        },
        dismissError: () => {
          void modalOverlayEmitAction("modal://subtitle/ai-dismiss-error", {});
        },
        toggleOrGenerate: () => "started",
        setCueBreaks: () => {},
        setSeriesMode: (mode) => {
          void modalOverlayEmitAction("modal://subtitle/ai-set-series-mode", { mode });
        },
        setSessionAuto: (enabled) => {
          void modalOverlayEmitAction("modal://subtitle/ai-set-session-auto", { enabled });
        },
        confirmLongVideo: () => {},
        dismissLongVideo: () => {},
        openSaveFolder: () => {},
        openSettings: () => {},
        dismissReadyBanner: () => {},
      },
    });
    return () => publishAiSubtitlesHandle(null);
  }, [state.aiSubtitlesState]);

  return (
    <div
      className="fixed inset-0 flex items-end justify-end"
      style={{ background: "transparent" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <ResizableSubtitlePanel className="mb-[84px] me-[56px]">
        <div className="flex min-h-0 flex-1 flex-col" onClick={(e) => e.stopPropagation()}>
          <SubtitleMenuBody
            engine={state.engine}
            generated={state.generated}
            tracks={state.tracks}
            selectedId={state.selectedId}
            delaySec={state.delaySec}
            onSelect={onSelect}
            onSelectSecondary={onSelectSecondary}
            onDelay={onDelay}
            onEnterSync={onEnterSync}
            onAddSubtitle={onAddSubtitle}
            metaImdbId={state.metaImdbId}
            metaTitle={state.metaTitle}
            metaReleaseDate={state.metaReleaseDate}
            season={state.season}
            episode={state.episode}
            preferredLanguages={state.preferredLanguages}
            onClose={onClose}
          />
        </div>
      </ResizableSubtitlePanel>
    </div>
  );
}
