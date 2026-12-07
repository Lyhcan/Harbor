import { useEffect, useRef, useState, type RefObject } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { PlayerBridge, PlayerSnapshot, TrackInfo } from "@/lib/player/bridge";
import { writePlayerPrefs } from "@/lib/player-prefs";
import { writePlayerVolume } from "@/lib/player-volume";
import {
  createHotkeyMatcher,
  digitFromEvent,
  effectiveBinding,
  eventToBinding,
  eventToUnshiftedBinding,
  hasExactBindingInScope,
  isBindingCapture,
  isPlayerHotkeyTarget,
  isTypingTarget,
  type HotkeyId,
} from "@/lib/hotkeys";
import { isWindowsDesktop } from "@/lib/platform";
import { isRtxHdrBlocked, isRtxVsrBlocked } from "@/lib/player/rtx-video-policy";
import { mediaKeyGate } from "@/lib/media-session";
import { setVideoOwnsMediaKeys } from "@/lib/player/media-key-owner";
import { useSettings } from "@/lib/settings";
import { isAnyFullscreen, exitAnyFullscreen } from "@/lib/fullscreen-state";
import { isBigPictureActive } from "@/lib/big-picture";
import { getLeaveConfirm, openLeaveConfirm } from "@/lib/player/leave-confirm";
import { isPlayerInteractionLocked } from "@/lib/player/interaction-lock";
import { HOLD_SPEED_DELAY_MS, holdSpeedRate } from "@/lib/player/hold-speed";
import { tracePlayback } from "@/lib/player/pause-trace";
import { round2 } from "../player-utils";
import type { ImmersionAction } from "./use-immersion";
import { subCueSeekTarget } from "@/lib/player/sub-seek";
import {
  lineFromSnapshot,
  playbackToSubTime,
  subToPlaybackTime,
} from "@/lib/player/sub-timing";
import { getPlaybackPosition } from "@/lib/player/playback-clock";
import { dismissTopPlayerScope, getTopPlayerScope } from "@/lib/player/input-scope";
import {
  LOOKUP_ACTIONS,
  isLookupNavActive,
  isLookupPopupOpen,
  sendLookupCommand,
} from "@/lib/player/lookup-nav";
import {
  getSubtitleHistoryUiState,
  isLanguageLearningMenuOpen,
  releasePeekSubtitleHistory,
  sendSubtitleHistoryCommand,
} from "@/lib/player/subtitle-history-ui";
import { sanitizeSubHistoryTriggerMode } from "@/lib/player/subtitle-history-config";
import { createHistoryPeekController } from "@/lib/player/subtitle-history-trigger";
import { PLAYER_HOTKEY_EVENT, type PlayerHotkeyDetail } from "@/lib/gamepad/dispatch";
import { slowSpeedToggleRate, stepPlaybackRate } from "@/lib/seek-step";

import { SFX } from "@/lib/sfx";
import { dismissChatHistory } from "@/lib/together/chat-history-dismiss";
import type { ActionFeedback } from "@/components/player/action-indicator";
import { fmtTime } from "@/components/player/transport/transport-utils";
import { useT } from "@/lib/i18n";
import { flashJumpMarks } from "@/lib/player/jump-marks";
import { subtitleTrackLanguageLabel } from "@/lib/subtitles/track-label";

export function useKeyboardShortcuts(params: {
  bridgeRef: RefObject<PlayerBridge | null>;
  snap: PlayerSnapshot;
  drawMode: boolean;
  setDrawMode: (v: boolean) => void;
  closePlayer: () => void;
  returnToPreview?: () => void;
  playPauseToggle: () => void;
  seekStep: (delta: number) => void;
  seekTo: (sec: number) => void;
  onFrameStep?: (dir: 1 | -1) => void;
  toggleFullscreen: () => void;
  togglePip?: () => void;
  fullscreen: boolean;
  cycleSubtitles: (direction: 1 | -1) => TrackInfo | null | undefined;
  cycleAudio?: () => void;
  onSubSize?: (direction: 1 | -1) => void;
  setShowStats: (updater: (prev: boolean) => boolean) => void;
  showShortcuts: boolean;
  setShowShortcuts: (updater: (prev: boolean) => boolean) => void;
  canShowShortcuts?: () => boolean;
  metaId: string;
  svpActive: boolean;
  onNextEp?: () => void;
  onPrevEp?: () => void;
  hasNextEp?: boolean;
  hasPrevEp?: boolean;
  toggleSwitcher?: () => void;
  toggleEpisodePanel?: () => void;
  toggleGuide?: () => void;
  toggleDvr?: () => void;
  toggleSleep?: () => void;
  onScreenshot?: () => void;
  onGifRecord?: () => void;
  onClipRecord?: () => void;
  onToggleCrop?: () => void;
  onPanscanUp?: () => void;
  onPanscanDown?: () => void;
  onPrevChannel?: () => void;
  onToggleAnime4k?: () => void;
  onAnime4kOn?: () => void;
  onAnime4kOff?: () => void;
  onReloadSource?: () => void;
  onRestartServer?: () => void;
  onVolumeFeedback?: (volume: number, muted: boolean) => void;
  onToggleSubtitles?: () => void;
  onAiSubtitlesToggle?: () => void;
  onAiSubtitlesRegenerate?: () => void;
  onImmersion?: (action: ImmersionAction) => void;
  onLookupMode?: () => void;
  onToggleSubtitleHistory?: (source: "keyboard" | "gamepad", opts?: { peek?: boolean }) => void;
  onToggleLanguageLearningMenu?: () => void;
  onFocusControls?: () => void;
  onPopupSize?: (dir: 1 | -1) => void;
  onOsd?: (feedback: ActionFeedback) => void;
  onSpeedFeedback?: (rate: number) => void;
  onLoopStart?: () => void;
  onLoopEnd?: () => void;
  onLoopClear?: () => void;
}) {
  const {
    bridgeRef,
    snap,
    drawMode,
    setDrawMode,
    closePlayer,
    returnToPreview,
    playPauseToggle,
    seekStep,
    seekTo,
    onFrameStep,
    toggleFullscreen,
    togglePip,
    cycleSubtitles,
    cycleAudio,
    onSubSize,
    setShowStats,
    showShortcuts,
    setShowShortcuts,
    canShowShortcuts,
    metaId,
    svpActive,
    onNextEp,
    onPrevEp,
    hasNextEp,
    hasPrevEp,
    toggleSwitcher,
    toggleEpisodePanel,
    toggleGuide,
    toggleDvr,
    toggleSleep,
    onScreenshot,
    onGifRecord,
    onClipRecord,
    onToggleCrop,
    onPanscanUp,
    onPanscanDown,
    onPrevChannel,
    onToggleAnime4k,
    onAnime4kOn,
    onAnime4kOff,
    onReloadSource,
    onRestartServer,
    onVolumeFeedback,
    onToggleSubtitles,
    onAiSubtitlesToggle,
    onAiSubtitlesRegenerate,
    onImmersion,
    onLookupMode,
    onToggleSubtitleHistory,
    onToggleLanguageLearningMenu,
    onFocusControls,
    onPopupSize,
    onOsd,
    onSpeedFeedback,
    onLoopStart,
    onLoopEnd,
    onLoopClear,
  } = params;
  const t = useT();
  const { settings, update } = useSettings();
  const overrides = settings.hotkeys ?? {};
  const seekBackStepSec = settings.seekBackStepSec;
  const seekForwardStepSec = settings.seekForwardStepSec;
  const seekBackStepShortSec = settings.seekBackStepShortSec;
  const seekForwardStepShortSec = settings.seekForwardStepShortSec;
  const seekBackStepLongSec = settings.seekBackStepLongSec;
  const seekForwardStepLongSec = settings.seekForwardStepLongSec;
  // Rapid presses step line by line from where the last jump was headed, not
  // from a position the player has not reported yet.
  const subSeekRef = useRef<{ target: number; at: number } | null>(null);
  // The last line shown, so replay still works in the gap after it ends.
  const lastLineRef = useRef<{ start: number; end: number } | null>(null);
  const currentLine = lineFromSnapshot(snap);
  if (currentLine) lastLineRef.current = currentLine;
  const [subtitleOffsetSec, setSubtitleOffsetSec] = useState<number | null>(null);
  const subtitleOffsetTimerRef = useRef<number | null>(null);
  const showSubtitleOffset = (delaySec: number) => {
    setSubtitleOffsetSec(delaySec);
    if (subtitleOffsetTimerRef.current != null) {
      window.clearTimeout(subtitleOffsetTimerRef.current);
    }
    subtitleOffsetTimerRef.current = window.setTimeout(() => {
      setSubtitleOffsetSec(null);
      subtitleOffsetTimerRef.current = null;
    }, 1800);
  };
  useEffect(
    () => () => {
      if (subtitleOffsetTimerRef.current != null) {
        window.clearTimeout(subtitleOffsetTimerRef.current);
      }
    },
    [],
  );

  // Pause and resume from a key or media button name the state they reached.
  const togglePlayRef = useRef(() => {});
  togglePlayRef.current = () => {
    const pausing = mediaRef.current.status === "playing";
    playPauseToggle();
    onOsd?.({
      icon: pausing ? "pause" : "play",
      title: t("Playback"),
      value: pausing ? t("Paused") : t("Resumed"),
    });
  };

  const holdRef = useRef<{
    key: string | null;
    timer: number | null;
    engaged: boolean;
    baseRate: number;
  }>({ key: null, timer: null, engaged: false, baseRate: 1 });
  const historyPeekRef = useRef(createHistoryPeekController());
  const [holdSpeedActive, setHoldSpeedActive] = useState(false);
  const mediaRef = useRef({
    status: snap.status,
    playPauseToggle,
    seekStep,
    seekTo,
    onNextEp,
    onPrevEp,
    hasNextEp,
    hasPrevEp,
  });
  mediaRef.current = {
    status: snap.status,
    playPauseToggle,
    seekStep,
    seekTo,
    onNextEp,
    onPrevEp,
    hasNextEp,
    hasPrevEp,
  };

  useEffect(() => {
    // `forced` runs one action by id: a controller button bound to it, which
    // works even when the action has no keyboard key.
    const onKey = (e: KeyboardEvent, forced?: HotkeyId) => {
      if (!e.key.startsWith("Media") && !isPlayerHotkeyTarget(e)) {
        // A controller button still reaches a docked player, never a detached one.
        const detached = document.querySelector('[data-harbor-player][data-detached="true"]');
        if (!forced || detached) return;
      }
      if (isPlayerInteractionLocked()) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (isTypingTarget(e)) return;
      if (isBindingCapture()) return;

      const hotkeyMatch = createHotkeyMatcher(e, overrides, "Player");
      const match = (id: HotkeyId): boolean => (forced ? id === forced : hotkeyMatch(id));
      const lookupHotkeyMatch = forced
        ? null
        : createHotkeyMatcher(e, overrides, "Word lookup");
      const lookupMatch = (id: HotkeyId): boolean =>
        forced ? id === forced : lookupHotkeyMatch!(id);
      // Shift picks the fine/big step for these, unless Shift+key is explicitly bound to another action.
      const exactBinding = forced ? "" : eventToBinding(e);
      const hasExactShiftClaim =
        !forced && e.shiftKey && hasExactBindingInScope(exactBinding, overrides, "Player");
      const matchOrShifted = (id: HotkeyId) =>
        match(id) ||
        (!forced &&
          e.shiftKey &&
          !hasExactShiftClaim &&
          eventToUnshiftedBinding(e) === effectiveBinding(id, overrides));
      const seekBy = (delta: number) => {
        seekStep(delta);
        onOsd?.({
          icon: delta < 0 ? "rewind" : "forward",
          title: t("Seek"),
          value: `${delta < 0 ? "−" : "+"}${Math.abs(delta)}s`,
        });
      };
      const jumpTo = (sec: number, icon: "start" | "end") => {
        seekTo(sec);
        onOsd?.({ icon, title: t("Position"), value: fmtTime(sec) });
      };

      const topScope = getTopPlayerScope();
      if (
        topScope === "player-menu" &&
        match("playerLanguageLearningMenu") &&
        isLanguageLearningMenuOpen() &&
        onToggleLanguageLearningMenu
      ) {
        e.preventDefault();
        if (!e.repeat) onToggleLanguageLearningMenu();
        return;
      }
      if (
        !e.key.startsWith("Media") &&
        (topScope === "controller-keyboard" ||
          topScope === "sub-popover" ||
          topScope === "modal-dialog" ||
          topScope === "player-menu")
      ) {
        return;
      }

      if (match("playerSubtitleHistory") && onToggleSubtitleHistory) {
        e.preventDefault();
        const isHoldMode =
          !forced && sanitizeSubHistoryTriggerMode(settings.subHistoryTriggerMode) === "hold";
        if (isHoldMode && !getSubtitleHistoryUiState().open) {
          if (!e.repeat) {
            historyPeekRef.current.startKeyboardPeek([e.code, e.key], () => {
              onToggleSubtitleHistory("keyboard", { peek: true });
            });
          }
          return;
        }
        const ui = getSubtitleHistoryUiState();
        if (isHoldMode && ui.peeking && !ui.latched) return;
        historyPeekRef.current.clearWithoutRelease();
        if (!e.repeat) onToggleSubtitleHistory(forced ? "gamepad" : "keyboard");
        return;
      }

      // While picking a word or navigating its popup, lookup keys come first
      // and background video playback hotkeys stay blocked.
      if (isLookupNavActive() || topScope === "lookup-subtitle" || topScope === "lookup-popup") {
        const hit = LOOKUP_ACTIONS.find(([id]) => lookupMatch(id));
        if (hit) {
          e.preventDefault();
          e.stopImmediatePropagation();
          sendLookupCommand(hit[1]);
          return;
        }
      }
      if (topScope === "subtitle-history" && !isLookupNavActive()) {
        if (e.key === "ArrowUp") {
          e.preventDefault();
          e.stopImmediatePropagation();
          sendSubtitleHistoryCommand("prevLine");
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          e.stopImmediatePropagation();
          sendSubtitleHistoryCommand("nextLine");
          return;
        }
        if (e.key === "PageUp") {
          e.preventDefault();
          e.stopImmediatePropagation();
          sendSubtitleHistoryCommand("pageUp");
          return;
        }
        if (e.key === "PageDown") {
          e.preventDefault();
          e.stopImmediatePropagation();
          sendSubtitleHistoryCommand("pageDown");
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) sendSubtitleHistoryCommand("toggleLookup");
          return;
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) sendSubtitleHistoryCommand("jumpCurrent");
          return;
        }
        if (!e.ctrlKey && !e.altKey && !e.metaKey) {
          if (e.code === "KeyJ" || e.key === "j" || e.key === "J") {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) sendSubtitleHistoryCommand("jumpCurrent");
            return;
          }
          if (e.code === "KeyC" || e.key === "c" || e.key === "C") {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) sendSubtitleHistoryCommand("copyFocused");
            return;
          }
          if (e.code === "KeyS" || e.key === "s" || e.key === "S") {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (!e.repeat) sendSubtitleHistoryCommand("toggleScope");
            return;
          }
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) sendSubtitleHistoryCommand("activate");
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (!e.repeat) sendSubtitleHistoryCommand("back");
          return;
        }
      }
      // A popup opened with the mouse or the controller pointer closes with
      // the same key, instead of the key also leaving the player.
      if (isLookupPopupOpen() && lookupMatch("lookupExit")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        sendLookupCommand("exit");
        return;
      }
      if (match("playerLookupMode") && onLookupMode) {
        e.preventDefault();
        if (!e.repeat) onLookupMode();
        return;
      }
      if (onPopupSize && (match("playerPopupBigger") || match("playerPopupSmaller"))) {
        e.preventDefault();
        onPopupSize(match("playerPopupBigger") ? 1 : -1);
        return;
      }
      if (
        !e.key.startsWith("Media") &&
        (topScope === "lookup-popup" ||
          topScope === "lookup-subtitle" ||
          topScope === "subtitle-history")
      ) {
        return;
      }
      if (match("playerLanguageLearningMenu") && onToggleLanguageLearningMenu) {
        e.preventDefault();
        if (!e.repeat) onToggleLanguageLearningMenu();
        return;
      }
      if (match("playerFocusControls") && onFocusControls) {
        e.preventDefault();
        if (!e.repeat) onFocusControls();
        return;
      }
      // Hold-to-speed-up needs the key's release, which a controller event
      // does not have.
      if (forced === "playerPlayPause") {
        togglePlayRef.current();
        return;
      }

      if (e.key.startsWith("Media")) tracePlayback(`media-key-dom ${e.key}`);

      if (e.key === "MediaPlayPause") {
        e.preventDefault();
        if (mediaKeyGate()) togglePlayRef.current();
        return;
      }
      if (e.key === "MediaPlay") {
        e.preventDefault();
        if (mediaRef.current.status !== "playing" && mediaKeyGate()) togglePlayRef.current();
        return;
      }
      if (e.key === "MediaPause" || e.key === "MediaStop") {
        e.preventDefault();
        if (mediaRef.current.status === "playing" && mediaKeyGate()) togglePlayRef.current();
        return;
      }
      if (e.key === "MediaTrackNext" && hasNextEp && onNextEp) {
        e.preventDefault();
        if (mediaKeyGate()) onNextEp();
        return;
      }
      if (e.key === "MediaTrackPrevious" && hasPrevEp && onPrevEp) {
        e.preventDefault();
        if (mediaKeyGate()) onPrevEp();
        return;
      }

      // The panel is modal even when focus has drifted out of it: only the two
      // bindings that dismiss it reach the player while it is open.
      if (showShortcuts) {
        if (match("playerClose") || match("playerShortcuts")) {
          e.preventDefault();
          if (!e.repeat) setShowShortcuts(() => false);
        }
        return;
      }

      if (match("playerClose")) {
        // A held key that just dismissed a panel must not go on to close playback.
        if (e.repeat) return;
        if (getLeaveConfirm().open) return;
        if (getTopPlayerScope() === "player-chrome" && dismissTopPlayerScope()) {
          e.preventDefault();
          return;
        }
        if (drawMode) {
          setDrawMode(false);
          return;
        }
        if (dismissChatHistory()) {
          e.preventDefault();
          return;
        }
        if (returnToPreview) {
          e.preventDefault();
          returnToPreview();
          return;
        }
        void (async () => {
          if (
            settings.playerEscExitsFullscreen &&
            !isBigPictureActive() &&
            (await isAnyFullscreen())
          ) {
            await exitAnyFullscreen();
            return;
          }
          if (settings.playerConfirmLeave) {
            openLeaveConfirm((remember) => {
              if (remember) update({ playerConfirmLeave: false });
              closePlayer();
            });
            return;
          }
          closePlayer();
        })();
        return;
      }
      if (match("playerPip")) {
        e.preventDefault();
        togglePip?.();
        return;
      }
      if (match("playerPlayPause")) {
        e.preventDefault();
        if (e.repeat) return;
        const h = holdRef.current;
        h.key = e.key;
        h.baseRate = snap.rate;
        h.timer = window.setTimeout(() => {
          h.timer = null;
          h.engaged = true;
          setHoldSpeedActive(true);
          bridgeRef.current?.setRate(holdSpeedRate(h.baseRate));
        }, HOLD_SPEED_DELAY_MS);
        return;
      }
      if (match("playerSeekBack10")) {
        e.preventDefault();
        seekBy(-seekBackStepSec);
        return;
      }
      if (match("playerSeekForward10")) {
        e.preventDefault();
        seekBy(seekForwardStepSec);
        return;
      }
      if (match("playerSeekBackShort")) {
        e.preventDefault();
        seekBy(-seekBackStepShortSec);
        return;
      }
      if (match("playerSeekForwardShort")) {
        e.preventDefault();
        seekBy(seekForwardStepShortSec);
        return;
      }
      if (match("playerSeekBack30")) {
        e.preventDefault();
        seekBy(-seekBackStepLongSec);
        return;
      }
      if (match("playerSeekForward30")) {
        e.preventDefault();
        seekBy(seekForwardStepLongSec);
        return;
      }
      if (match("playerSubNext") || match("playerSubPrev")) {
        e.preventDefault();
        const dir = match("playerSubNext") ? 1 : -1;
        const bridge = bridgeRef.current;
        if (!bridge) return;
        const cues = bridge.getSelectedTrackCues();
        if (cues?.length) {
          const last = subSeekRef.current;
          const now = getPlaybackPosition();
          const from = last && performance.now() - last.at < 1500 ? last.target : now;
          const target = subCueSeekTarget(cues, playbackToSubTime(from, snap), dir);
          if (target == null) return;
          const at = subToPlaybackTime(target, snap);
          subSeekRef.current = { target: at, at: performance.now() };
          seekStep(at - now);
          return;
        }
        // Embedded tracks have no cue list here; mpv steps through them itself.
        if (bridge.capabilities().engine === "mpv") {
          invoke("mpv_command", { cmd: ["sub-seek", dir] }).catch(() => {});
        }
        return;
      }
      if (match("playerFrameForward") && onFrameStep) {
        e.preventDefault();
        onFrameStep(1);
        onOsd?.({ icon: "frame-forward", title: t("Next frame"), value: "" });
        return;
      }
      if (match("playerFrameBack") && onFrameStep) {
        e.preventDefault();
        onFrameStep(-1);
        onOsd?.({ icon: "frame-back", title: t("Previous frame"), value: "" });
        return;
      }
      if (matchOrShifted("playerVolumeUp")) {
        e.preventDefault();
        const step = e.shiftKey ? 0.5 : 0.05;
        const max =
          bridgeRef.current?.capabilities().engine === "mpv"
            ? Math.max(1, Math.min(6, settings.volumeBoostMax || 2))
            : 1;
        const next = Math.min(max, Math.max(0, snap.volume + step));
        bridgeRef.current?.setVolume(next);
        bridgeRef.current?.setMuted(false);
        writePlayerVolume({ volume: next, muted: false });
        onVolumeFeedback?.(next, false);
        if (settings.playerVolumeSfx) SFX.volumeChange(true);
        return;
      }
      if (matchOrShifted("playerVolumeDown")) {
        e.preventDefault();
        const step = e.shiftKey ? 0.5 : 0.05;
        const max =
          bridgeRef.current?.capabilities().engine === "mpv"
            ? Math.max(1, Math.min(6, settings.volumeBoostMax || 2))
            : 1;
        const next = Math.min(max, Math.max(0, snap.volume - step));
        bridgeRef.current?.setVolume(next);
        bridgeRef.current?.setMuted(false);
        writePlayerVolume({ volume: next, muted: false });
        onVolumeFeedback?.(next, false);
        if (settings.playerVolumeSfx) SFX.volumeChange(false);
        return;
      }
      if (match("playerMute")) {
        e.preventDefault();
        const next = !snap.muted;
        bridgeRef.current?.setMuted(next);
        writePlayerVolume({ muted: next });
        onVolumeFeedback?.(snap.volume, next);
        if (settings.playerVolumeSfx) SFX.volumeChange(true);
        return;
      }
      if (match("playerFullscreen")) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (match("playerCrop") && onToggleCrop) {
        e.preventDefault();
        onToggleCrop();
        return;
      }
      if (match("playerAnime4kToggle") && onToggleAnime4k) {
        e.preventDefault();
        onToggleAnime4k();
        return;
      }
      if (match("playerAnime4kOn") && onAnime4kOn) {
        e.preventDefault();
        onAnime4kOn();
        return;
      }
      if (match("playerAnime4kOff") && onAnime4kOff) {
        e.preventDefault();
        onAnime4kOff();
        return;
      }
      if (match("playerRtxHdrToggle")) {
        e.preventDefault();
        if (e.repeat) return;
        if (!isWindowsDesktop() || isRtxHdrBlocked(settings.playerHdrToSdr, svpActive)) return;
        if (bridgeRef.current?.capabilities().engine !== "mpv") return;
        update({ playerRtxHdr: !settings.playerRtxHdr });
        onOsd?.({
          icon: "video",
          title: t("RTX Video HDR"),
          value: settings.playerRtxHdr ? t("Off") : t("On"),
        });
        return;
      }
      if (match("playerRtxVsrToggle")) {
        e.preventDefault();
        if (e.repeat) return;
        if (!isWindowsDesktop() || isRtxVsrBlocked(svpActive)) return;
        if (bridgeRef.current?.capabilities().engine !== "mpv") return;
        update({ playerRtxVsr: !settings.playerRtxVsr });
        onOsd?.({
          icon: "video",
          title: t("RTX Video Super Resolution"),
          value: settings.playerRtxVsr ? t("Off") : t("On"),
        });
        return;
      }
      if (match("playerPanscanUp") && onPanscanUp) {
        e.preventDefault();
        onPanscanUp();
        return;
      }
      if (match("playerPanscanDown") && onPanscanDown) {
        e.preventDefault();
        onPanscanDown();
        return;
      }
      if (match("playerPrevChannel") && onPrevChannel) {
        e.preventDefault();
        onPrevChannel();
        return;
      }
      if (match("playerSubReplay")) {
        e.preventDefault();
        if (e.repeat) return;
        const line = lastLineRef.current;
        if (!line) return;
        seekStep(line.start - getPlaybackPosition());
        if (mediaRef.current.status !== "playing") mediaRef.current.playPauseToggle();
        return;
      }
      if (match("playerSubtitleToggle") && onToggleSubtitles) {
        e.preventDefault();
        if (e.repeat) return;
        onToggleSubtitles();
        return;
      }
      if (match("playerAiSubtitlesToggle") && onAiSubtitlesToggle) {
        e.preventDefault();
        if (e.repeat) return;
        onAiSubtitlesToggle();
        return;
      }
      if (match("playerAiSubtitlesRegenerate") && onAiSubtitlesRegenerate) {
        e.preventDefault();
        if (e.repeat) return;
        onAiSubtitlesRegenerate();
        return;
      }
      if (onImmersion) {
        const immersion: [HotkeyId, ImmersionAction][] = [
          ["playerAnkiNewCard", "new"],
          ["playerAnkiUpdateLast", "update"],
          ["playerAnkiAudioCard", "audio"],
          ["playerRecordNew", "record-new"],
          ["playerRecordUpdate", "record-update"],
          ["playerRecordAudio", "record-audio"],
        ];
        const hit = immersion.find(([id]) => match(id));
        if (hit) {
          e.preventDefault();
          if (!e.repeat) onImmersion(hit[1]);
          return;
        }
      }
      const cycleForward = match("playerSubtitleCycle") || match("playerSubtitleCycleAlt");
      if (cycleForward || match("playerSubtitleCycleBack")) {
        e.preventDefault();
        const track = cycleSubtitles(cycleForward ? 1 : -1);
        if (track !== undefined) {
          onOsd?.(
            track
              ? {
                  icon: "subtitles",
                  title: t("Subtitles"),
                  value: t(subtitleTrackLanguageLabel(track)),
                }
              : { icon: "subtitles-off", title: t("Subtitles"), value: t("Off") },
          );
        }
        return;
      }
      if (match("playerLoopStart") && onLoopStart) {
        e.preventDefault();
        if (e.repeat) return;
        onLoopStart();
        onOsd?.({ icon: "loop", title: t("A-B loop"), value: t("Start set") });
        return;
      }
      if (match("playerLoopEnd") && onLoopEnd) {
        e.preventDefault();
        if (e.repeat) return;
        onLoopEnd();
        onOsd?.({ icon: "loop", title: t("A-B loop"), value: t("End set") });
        return;
      }
      if (match("playerLoopClear") && onLoopClear) {
        e.preventDefault();
        if (e.repeat) return;
        onLoopClear();
        onOsd?.({ icon: "loop", title: t("A-B loop"), value: t("Off") });
        return;
      }
      if (match("playerNextEpisode") && hasNextEp && onNextEp) {
        e.preventDefault();
        onNextEp();
        return;
      }
      if (match("playerPrevEpisode") && hasPrevEp && onPrevEp) {
        e.preventDefault();
        onPrevEp();
        return;
      }
      if (match("playerStart")) {
        e.preventDefault();
        jumpTo(0, "start");
        return;
      }
      if (match("playerEnd")) {
        e.preventDefault();
        if (snap.durationSec > 0) jumpTo(snap.durationSec - 0.5, "end");
        return;
      }
      if (match("playerStats")) {
        e.preventDefault();
        setShowStats((v) => !v);
        return;
      }
      if (match("playerAudioCycle") && cycleAudio) {
        e.preventDefault();
        if (e.repeat) return;
        cycleAudio();
        return;
      }
      if (match("playerSubSizeDown") && onSubSize) {
        e.preventDefault();
        onSubSize(-1);
        return;
      }
      if (match("playerSubSizeUp") && onSubSize) {
        e.preventDefault();
        onSubSize(1);
        return;
      }
      if (match("playerShortcuts")) {
        if (canShowShortcuts && !canShowShortcuts()) return;
        e.preventDefault();
        if (e.repeat) return;
        setShowShortcuts(() => true);
        return;
      }
      if (match("playerSpeedDown")) {
        e.preventDefault();
        const r = stepPlaybackRate(snap.rate, -settings.speedDownStep);
        bridgeRef.current?.setRate(r);
        writePlayerPrefs(metaId, { rate: r });
        onSpeedFeedback?.(r);
        return;
      }
      if (match("playerSpeedUp")) {
        e.preventDefault();
        const r = stepPlaybackRate(snap.rate, settings.speedUpStep);
        bridgeRef.current?.setRate(r);
        writePlayerPrefs(metaId, { rate: r });
        onSpeedFeedback?.(r);
        return;
      }
      if (match("playerHalfSpeed")) {
        e.preventDefault();
        if (e.repeat) return;
        const r = slowSpeedToggleRate(snap.rate, settings.halfSpeedRate || 0.5);
        bridgeRef.current?.setRate(r);
        writePlayerPrefs(metaId, { rate: r });
        onSpeedFeedback?.(r);
        return;
      }
      if (matchOrShifted("playerSubDelayDown")) {
        e.preventDefault();
        const step = e.shiftKey ? 0.05 : 0.1;
        const delay = round2(snap.subDelaySec - step);
        bridgeRef.current?.setSubDelay(delay);
        showSubtitleOffset(delay);
        writePlayerPrefs(metaId, { subDelaySec: delay });
        return;
      }
      if (matchOrShifted("playerSubDelayUp")) {
        e.preventDefault();
        const step = e.shiftKey ? 0.05 : 0.1;
        const delay = round2(snap.subDelaySec + step);
        bridgeRef.current?.setSubDelay(delay);
        showSubtitleOffset(delay);
        writePlayerPrefs(metaId, { subDelaySec: delay });
        return;
      }
      if (match("playerStreamSwitcher") && toggleSwitcher) {
        e.preventDefault();
        toggleSwitcher();
        return;
      }
      if (match("playerEpisodePanel") && toggleEpisodePanel) {
        e.preventDefault();
        toggleEpisodePanel();
        return;
      }
      if (match("playerTvGuide") && toggleGuide) {
        e.preventDefault();
        toggleGuide();
        return;
      }
      if (match("playerDvr") && toggleDvr) {
        e.preventDefault();
        toggleDvr();
        return;
      }
      if (match("playerSleep") && toggleSleep) {
        e.preventDefault();
        toggleSleep();
        return;
      }
      if (match("playerScreenshot") && onScreenshot) {
        e.preventDefault();
        if (e.repeat) return;
        onScreenshot();
        return;
      }
      if (match("playerGifRecord") && onGifRecord) {
        e.preventDefault();
        if (e.repeat) return;
        onGifRecord();
        return;
      }
      if (match("playerClipRecord") && onClipRecord) {
        e.preventDefault();
        if (e.repeat) return;
        onClipRecord();
        return;
      }
      if (match("playerReloadSource") && onReloadSource) {
        e.preventDefault();
        if (e.repeat) return;
        onReloadSource();
        return;
      }
      if (match("playerRestartServer") && onRestartServer) {
        e.preventDefault();
        if (e.repeat) return;
        onRestartServer();
        return;
      }
      if (!forced) {
        const digit = digitFromEvent(e, effectiveBinding("playerJumpDigits", overrides));
        if (digit != null) {
          e.preventDefault();
          flashJumpMarks();
          if (digit === 0) seekTo(0);
          else if (snap.durationSec > 0) seekTo((snap.durationSec * digit) / 10);
          return;
        }
      }
    };
    const releaseHold = () => {
      const h = holdRef.current;
      h.key = null;
      if (h.timer != null) {
        window.clearTimeout(h.timer);
        h.timer = null;
        return "tap" as const;
      }
      if (h.engaged) {
        h.engaged = false;
        setHoldSpeedActive(false);
        bridgeRef.current?.setRate(h.baseRate);
      }
      return "held" as const;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      historyPeekRef.current.releaseKeyboard([e.code, e.key], releasePeekSubtitleHistory);
      const h = holdRef.current;
      if (isPlayerInteractionLocked()) {
        if (e.cancelable) e.preventDefault();
        if (h.key != null && e.key === h.key) releaseHold();
        return;
      }
      if (h.key == null || e.key !== h.key) return;
      if (releaseHold() === "tap") togglePlayRef.current();
    };
    const onBlur = () => {
      historyPeekRef.current.cancelAll(releasePeekSubtitleHistory);
      if (holdRef.current.key != null) releaseHold();
    };
    const onForced = (ev: Event) => {
      const { id, repeat } = (ev as CustomEvent<PlayerHotkeyDetail>).detail;
      onKey(new KeyboardEvent("keydown", { repeat, cancelable: true }), id);
    };
    const onKeyDown = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(PLAYER_HOTKEY_EVENT, onForced);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(PLAYER_HOTKEY_EVENT, onForced);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    closePlayer,
    returnToPreview,
    togglePip,
    drawMode,
    showShortcuts,
    setShowShortcuts,
    canShowShortcuts,
    cycleAudio,
    onSubSize,
    snap.muted,
    snap.volume,
    snap.rate,
    snap.durationSec,
    snap.subDelaySec,
    snap.subtitleFps,
    snap.videoFps,
    overrides,
    seekBackStepSec,
    seekForwardStepSec,
    seekBackStepShortSec,
    seekForwardStepShortSec,
    seekBackStepLongSec,
    seekForwardStepLongSec,
    seekTo,
    toggleSwitcher,
    toggleEpisodePanel,
    toggleGuide,
    toggleDvr,
    toggleSleep,
    onScreenshot,
    onGifRecord,
    onClipRecord,
    onToggleCrop,
    onPanscanUp,
    onPanscanDown,
    onPrevChannel,
    onToggleAnime4k,
    onAnime4kOn,
    onAnime4kOff,
    onReloadSource,
    onRestartServer,
    onFrameStep,
    onVolumeFeedback,
    onToggleSubtitles,
    onAiSubtitlesToggle,
    onAiSubtitlesRegenerate,
    onImmersion,
    onLookupMode,
    onToggleSubtitleHistory,
    onToggleLanguageLearningMenu,
    onFocusControls,
    onPopupSize,
    settings.halfSpeedRate,
    settings.speedDownStep,
    settings.speedUpStep,
    onOsd,
    t,
    onSpeedFeedback,
    onLoopStart,
    onLoopEnd,
    onLoopClear,
    settings.playerEscExitsFullscreen,
    settings.playerConfirmLeave,
    settings.playerVolumeSfx,
    settings.playerHdrToSdr,
    settings.playerRtxHdr,
    settings.playerRtxVsr,
    settings.subHistoryTriggerMode,
    svpActive,
    update,
  ]);

  useEffect(() => {
    if (typeof window === "undefined" || !("__TAURI_INTERNALS__" in window)) return;
    setVideoOwnsMediaKeys(true);
    let dead = false;
    let cleanup: (() => void) | undefined;
    void import("@tauri-apps/api/event").then(async ({ listen }) => {
      const u1 = await listen<string>("harbor://media-key", (e) => {
        const m = mediaRef.current;
        const playing = m.status === "playing";
        tracePlayback(`media-key ${e.payload} status=${m.status}`);
        switch (e.payload) {
          case "playpause":
            if (mediaKeyGate()) togglePlayRef.current();
            break;
          case "play":
            if (!playing && mediaKeyGate()) togglePlayRef.current();
            break;
          case "pause":
          case "stop":
            if (playing && mediaKeyGate()) togglePlayRef.current();
            break;
          case "next":
            if (m.hasNextEp && m.onNextEp && mediaKeyGate()) m.onNextEp();
            break;
          case "previous":
            if (m.hasPrevEp && m.onPrevEp && mediaKeyGate()) m.onPrevEp();
            break;
        }
      });
      const u2 = await listen<number>("harbor://media-seek-relative", (e) => {
        if (typeof e.payload === "number" && Number.isFinite(e.payload)) {
          mediaRef.current.seekStep(e.payload);
        }
      });
      const u3 = await listen<number>("harbor://media-seek-absolute", (e) => {
        if (typeof e.payload === "number" && Number.isFinite(e.payload)) {
          mediaRef.current.seekTo(e.payload);
        }
      });
      const u4 = await listen<number>("harbor://media-set-volume", (e) => {
        if (typeof e.payload === "number" && Number.isFinite(e.payload)) {
          const vol = Math.max(0, Math.min(1, e.payload));
          bridgeRef.current?.setVolume(vol);
          bridgeRef.current?.setMuted(false);
          writePlayerVolume({ volume: vol, muted: false });
          onVolumeFeedback?.(vol, false);
        }
      });
      if (dead) {
        u1();
        u2();
        u3();
        u4();
      } else {
        cleanup = () => {
          u1();
          u2();
          u3();
          u4();
        };
      }
    });
    return () => {
      dead = true;
      setVideoOwnsMediaKeys(false);
      cleanup?.();
    };
  }, []);

  return { holdSpeedActive, subtitleOffsetSec };
}
