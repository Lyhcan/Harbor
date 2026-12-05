import { memo } from "react";
import { AiSubtitlesLongVideoPrompt } from "@/components/player/ai-subtitles-long-video-prompt";
import { AiSubtitlesPill } from "@/components/player/ai-subtitles-pill";
import { Anime4kIndicator } from "@/components/player/anime4k-indicator";
import { SvpIndicator } from "@/components/player/svp-indicator";
import { StatsOverlay } from "@/components/player/stats-overlay";
import { ShortcutsOverlay } from "@/components/player/shortcuts-overlay";
import { SubtitleOffsetIndicator } from "@/components/player/subtitle-offset-indicator";
import { SubStyleBar } from "@/components/player/sub-style-bar";
import { PictureBar } from "@/components/player/picture-bar";
import { SubSyncBar } from "@/components/player/sub-sync-bar";
import { SubtitleOverlay } from "@/components/player/subtitle-overlay";
import { useSubsHidden } from "@/lib/player/subs-hidden";
import type { LookupControls } from "@/components/player/lookup/use-subtitle-lookup";
import {
  VolumeIndicator,
  type VolumeHudPosition,
  type VolumeIndicatorState,
} from "@/components/player/volume-indicator";
import { ActionIndicator, type ActionIndicatorState } from "@/components/player/action-indicator";
import { SpeedIndicator, type SpeedIndicatorState } from "@/components/player/speed-indicator";
import type { PlayerSnapshot } from "@/lib/player/bridge";
import type { ParentalCategory } from "@/lib/providers/harbor-imdb";
import {
  ContentAdvisoryToast,
  type ContentAdvisoryPosition,
} from "@/components/player/content-advisory-toast";
import { useT } from "@/lib/i18n";
import { useCaptionsPopoutOpen } from "@/lib/player/captions-popout-state";
import { ContentAdvisoryPrompt } from "@/components/player/content-advisory-prompt";

export const StageOverlays = memo(function StageOverlays({
  snap,
  engine,
  pipMode,
  tenFoot = false,
  subShowInPip,
  subAssNative,
  showStats,
  showShortcuts,
  onCloseShortcuts,
  subtitleOffsetSec,
  holdSpeedActive,
  volumeIndicator,
  volumeHudPosition,
  speedIndicator,
  speedHudPosition,
  actionIndicator,
  subDropToast,
  contentAdvisory,
  contentAdvisoryPosition,
  topRightOccupied = false,
  onSubDelay,
  onEnterSync,
  chromeVisible,
  lookupControls,
}: {
  snap: PlayerSnapshot;
  engine: "html5" | "mpv";
  pipMode: boolean;
  tenFoot?: boolean;
  subShowInPip: boolean;
  subAssNative: boolean;
  showStats: boolean;
  showShortcuts: boolean;
  onCloseShortcuts: () => void;
  subtitleOffsetSec: number | null;
  holdSpeedActive: boolean;
  volumeIndicator: VolumeIndicatorState;
  volumeHudPosition: VolumeHudPosition;
  speedIndicator: SpeedIndicatorState;
  speedHudPosition: VolumeHudPosition;
  actionIndicator: ActionIndicatorState;
  subDropToast: string | null;
  contentAdvisory: {
    categories: ParentalCategory[];
    playKey: string;
    imdbId: string | null;
    mpaRating?: string | null;
  };
  contentAdvisoryPosition: ContentAdvisoryPosition;
  topRightOccupied?: boolean;
  onSubDelay: (sec: number) => void;
  onEnterSync?: () => void;
  chromeVisible: boolean;
  lookupControls?: LookupControls;
}) {
  const t = useT();
  const captionsPopout = useCaptionsPopoutOpen();
  const subsHidden = useSubsHidden();
  const showVolumeIndicator = volumeIndicator.visible;
  const showActionIndicator = actionIndicator.visible && !holdSpeedActive;
  const showSpeedIndicator = speedIndicator.visible && !holdSpeedActive;
  // Any card in the top slot hides the badges that share it.
  const topVolumeShowing =
    ((showVolumeIndicator || showActionIndicator) && volumeHudPosition === "top") ||
    (showSpeedIndicator && speedHudPosition === "top");
  const primarySubtitleVisible =
    !subAssNative && snap.subtitleTracks.some((track) => track.selected);
  return (
    <>
      {(!pipMode || subShowInPip) &&
        !captionsPopout &&
        !subsHidden &&
        (!subAssNative || snap.secondarySubText) && (
          <SubtitleOverlay
            text={primarySubtitleVisible ? snap.subText : ""}
            startSec={primarySubtitleVisible ? snap.subStartSec : 0}
            scale={pipMode ? 0.45 : 1}
            secondaryText={snap.secondarySubText}
            lookup={
              lookupControls && !pipMode && primarySubtitleVisible
                ? { controls: lookupControls, endSec: snap.subEndSec }
                : undefined
            }
            hidden={subsHidden}
          />
        )}
      {!pipMode &&
        !captionsPopout &&
        subAssNative &&
        engine === "mpv" &&
        lookupControls &&
        snap.subText && (
          <SubtitleOverlay
            text={snap.subText}
            startSec={snap.subStartSec}
            lookup={{ controls: lookupControls, endSec: snap.subEndSec, native: true }}
            hidden={subsHidden}
          />
        )}
      {showStats && !pipMode && <StatsOverlay snap={snap} engine={engine} />}
      {showShortcuts && !pipMode && <ShortcutsOverlay onClose={onCloseShortcuts} />}
      {!pipMode && <SubtitleOffsetIndicator delaySec={subtitleOffsetSec} />}
      {!pipMode && (
        <Anime4kIndicator
          engine={engine}
          chromeVisible={chromeVisible}
          suppressed={topVolumeShowing}
        />
      )}
      {!pipMode && (
        <SvpIndicator engine={engine} chromeVisible={chromeVisible} suppressed={topVolumeShowing} />
      )}
      {!pipMode && !tenFoot && (
        <AiSubtitlesPill
          topRightOccupied={topRightOccupied}
          controlsVisible={chromeVisible}
        />
      )}
      {!pipMode && !tenFoot && <AiSubtitlesLongVideoPrompt topRightOccupied={topRightOccupied} />}
      {holdSpeedActive && !pipMode && (
        <div className="pointer-events-none absolute left-1/2 top-8 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-canvas/85 px-3.5 py-1.5 text-[13px] font-semibold text-ink backdrop-blur-md">
          {snap.rate}x<span className="font-normal text-ink-muted">{t("speed")}</span>
        </div>
      )}
      {!holdSpeedActive && !pipMode && (
        <VolumeIndicator
          state={{ ...volumeIndicator, visible: showVolumeIndicator }}
          allowBoost={engine === "mpv"}
          position={volumeHudPosition}
        />
      )}
      {!holdSpeedActive && !pipMode && (
        <ActionIndicator
          state={{ ...actionIndicator, visible: showActionIndicator }}
          position={volumeHudPosition}
        />
      )}
      {!holdSpeedActive && !pipMode && (
        <SpeedIndicator
          state={{ ...speedIndicator, visible: showSpeedIndicator }}
          position={speedHudPosition}
        />
      )}
      {subDropToast && !pipMode && (
        <div className="pointer-events-none absolute bottom-28 left-1/2 z-30 -translate-x-1/2 rounded-full bg-canvas/90 px-4 py-2 text-[13px] font-medium text-ink backdrop-blur-md">
          {subDropToast}
        </div>
      )}
      {!pipMode && (
        <ContentAdvisoryToast
          categories={contentAdvisory.categories}
          playKey={contentAdvisory.playKey}
          titleId={contentAdvisory.imdbId}
          position={contentAdvisoryPosition}
          mpaRating={contentAdvisory.mpaRating}
        />
      )}
      {!pipMode && (
        <ContentAdvisoryPrompt
          ready={snap.status === "playing" && snap.firstFrameReady && !!contentAdvisory.imdbId}
          position={contentAdvisoryPosition}
        />
      )}
      {!pipMode && <SubStyleBar />}
      {!pipMode && <PictureBar />}
      {!pipMode && (
        <SubSyncBar
          delaySec={snap.subDelaySec}
          onDelay={onSubDelay}
          onEnterSync={onEnterSync}
          syncAvailable={snap.subtitleTracks.some((t) => t.selected)}
        />
      )}
    </>
  );
});
