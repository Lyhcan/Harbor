import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { getSeekHovering, subscribeSeekHovering } from "@/lib/player/playback-clock";
import { jumpMarksVisible, subscribeJumpMarks } from "@/lib/player/jump-marks";
import {
  hasChromeHoldingPlayerScope,
  isLookupScopeTop,
  subscribePlayerScope,
} from "@/lib/player/input-scope";
import {
  consumeLookupPlayTransition,
  isLookupEngaged,
  subscribeLookupEngagement,
} from "@/lib/player/lookup-nav";
import {
  CHROME_HIDE_MS_PAUSED,
  CHROME_HIDE_MS_PLAYING,
  CHROME_HIDE_MS_RESUME,
} from "../player-utils";

const UI_SCALE_ACTIVITY_EVENT = "harbor:ui-scale-activity";
const UI_SCALE_RESIZE_HOLD_MS = 700;

export function useChromeVisibility(params: {
  playing: boolean;
  drawMode: boolean;
  pipMode: boolean;
  setChromeHidden: (hidden: boolean) => void;
  keyboardPauseShowsControls: boolean;
  subLookupKeepScreenClean: boolean;
  tenFoot: boolean;
}) {
  const {
    playing,
    drawMode,
    pipMode,
    setChromeHidden,
    keyboardPauseShowsControls,
    subLookupKeepScreenClean,
    tenFoot,
  } = params;
  const [chromeVisible, setChromeVisible] = useState(false);
  const lastInputKeyboardRef = useRef(false);
  const prevPlayingRef = useRef(playing);
  const chromeVisibleRef = useRef(false);
  useEffect(() => {
    chromeVisibleRef.current = chromeVisible;
    document.documentElement.toggleAttribute("data-player-chrome-visible", chromeVisible);
    document.documentElement.setAttribute("data-player-chrome-mounted", "");
    return () => {
      document.documentElement.removeAttribute("data-player-chrome-visible");
      document.documentElement.removeAttribute("data-player-chrome-mounted");
    };
  }, [chromeVisible]);

  const hideTimer = useRef<number | null>(null);
  const resizeTimer = useRef<number | null>(null);
  const resizingUiRef = useRef(false);
  const anyMenuOpenRef = useRef(false);
  const scopeHoldingChromeRef = useRef(hasChromeHoldingPlayerScope());
  const resumeHideRef = useRef(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const drawModeRef = useRef(drawMode);
  drawModeRef.current = drawMode;
  const pipModeRef = useRef(pipMode);
  pipModeRef.current = pipMode;
  const keepCleanRef = useRef(subLookupKeepScreenClean);
  keepCleanRef.current = subLookupKeepScreenClean;
  const tenFootRef = useRef(tenFoot);
  tenFootRef.current = tenFoot;

  const hideChromeNow = useCallback(() => {
    if (hideTimer.current) {
      window.clearTimeout(hideTimer.current);
      hideTimer.current = null;
    }
    setChromeVisible(false);
    setChromeHidden(true);
  }, [setChromeHidden]);

  const wakeChrome = useCallback(() => {
    setChromeVisible(true);
    setChromeHidden(pipModeRef.current);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    if (
      resizingUiRef.current ||
      anyMenuOpenRef.current ||
      scopeHoldingChromeRef.current ||
      getSeekHovering() ||
      jumpMarksVisible()
    )
      return;
    let wait =
      playingRef.current && !drawModeRef.current ? CHROME_HIDE_MS_PLAYING : CHROME_HIDE_MS_PAUSED;
    if (resumeHideRef.current) {
      resumeHideRef.current = false;
      wait = CHROME_HIDE_MS_RESUME;
    }
    hideTimer.current = window.setTimeout(() => {
      setChromeVisible(false);
      setChromeHidden(true);
    }, wait);
  }, [setChromeHidden]);
  const wakeChromeRef = useRef(wakeChrome);
  wakeChromeRef.current = wakeChrome;

  const hideForResume = useCallback(() => {
    resumeHideRef.current = true;
  }, []);

  useEffect(() => {
    const playingChanged = prevPlayingRef.current !== playing;
    prevPlayingRef.current = playing;
    const lookupTransition =
      !tenFoot &&
      playingChanged &&
      subLookupKeepScreenClean &&
      consumeLookupPlayTransition("desktop");
    const keepLookupClean = subLookupKeepScreenClean && isLookupEngaged();
    if (lookupTransition || keepLookupClean) {
      hideChromeNow();
    } else if (playingChanged && lastInputKeyboardRef.current && !keyboardPauseShowsControls) {
      hideChromeNow();
    } else {
      wakeChrome();
    }
    const onMove = () => {
      lastInputKeyboardRef.current = false;
      wakeChrome();
    };
    const onControllerActivity = () => {
      if (keepCleanRef.current && (isLookupEngaged() || isLookupScopeTop())) {
        return;
      }
      lastInputKeyboardRef.current = false;
      wakeChrome();
    };
    const onPointerDown = () => {
      lastInputKeyboardRef.current = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isTrusted) lastInputKeyboardRef.current = true;
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("touchstart", onMove);
    window.addEventListener("harbor:controller-activity", onControllerActivity);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchstart", onMove);
      window.removeEventListener("harbor:controller-activity", onControllerActivity);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      if (resizeTimer.current) window.clearTimeout(resizeTimer.current);
      setChromeHidden(false);
    };
  }, [
    wakeChrome,
    hideChromeNow,
    setChromeHidden,
    playing,
    keyboardPauseShowsControls,
    subLookupKeepScreenClean,
    tenFoot,
  ]);

  useEffect(() => {
    if (!subLookupKeepScreenClean) return;
    if (isLookupEngaged()) hideChromeNow();
    return subscribeLookupEngagement(() => {
      if (keepCleanRef.current && isLookupEngaged()) {
        hideChromeNow();
      }
    });
  }, [subLookupKeepScreenClean, hideChromeNow]);

  useEffect(() => {
    scopeHoldingChromeRef.current = hasChromeHoldingPlayerScope();
    return subscribePlayerScope(() => {
      const held = hasChromeHoldingPlayerScope();
      if (held === scopeHoldingChromeRef.current) return;
      scopeHoldingChromeRef.current = held;
      if (held) {
        if (!tenFootRef.current) setChromeVisible(true);
        if (hideTimer.current) window.clearTimeout(hideTimer.current);
      } else if (
        !anyMenuOpenRef.current &&
        !(keepCleanRef.current && (isLookupEngaged() || isLookupScopeTop()))
      ) {
        wakeChromeRef.current();
      }
    });
  }, []);

  useEffect(() => {
    const onScaleActivity = () => {
      resizingUiRef.current = true;
      setChromeVisible(true);
      setChromeHidden(pipMode);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
      if (resizeTimer.current) window.clearTimeout(resizeTimer.current);
      resizeTimer.current = window.setTimeout(() => {
        resizingUiRef.current = false;
        wakeChrome();
      }, UI_SCALE_RESIZE_HOLD_MS);
    };
    window.addEventListener(UI_SCALE_ACTIVITY_EVENT, onScaleActivity);
    return () => {
      window.removeEventListener(UI_SCALE_ACTIVITY_EVENT, onScaleActivity);
      if (resizeTimer.current) window.clearTimeout(resizeTimer.current);
    };
  }, [pipMode, setChromeHidden, wakeChrome]);

  useEffect(() => {
    const onLeave = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      if (!playing || drawMode) return;
      if (anyMenuOpenRef.current || scopeHoldingChromeRef.current || getSeekHovering()) return;
      hideChromeNow();
    };
    document.addEventListener("mouseout", onLeave);
    return () => document.removeEventListener("mouseout", onLeave);
  }, [playing, drawMode, hideChromeNow]);

  useEffect(() => {
    const onBlur = () => {
      hideChromeNow();
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [hideChromeNow]);

  useEffect(
    () =>
      subscribeSeekHovering(() => {
        if (getSeekHovering()) {
          setChromeVisible(true);
          if (hideTimer.current) window.clearTimeout(hideTimer.current);
        } else {
          wakeChrome();
        }
      }),
    [wakeChrome],
  );

  useEffect(
    () =>
      subscribeJumpMarks(() => {
        if (jumpMarksVisible()) {
          setChromeVisible(true);
          setChromeHidden(pipModeRef.current);
          if (hideTimer.current) window.clearTimeout(hideTimer.current);
        } else {
          wakeChrome();
        }
      }),
    [wakeChrome, setChromeHidden],
  );

  const [anyMenuOpen, setAnyMenuOpen] = useState(false);
  useEffect(() => {
    anyMenuOpenRef.current = anyMenuOpen;
    if (anyMenuOpen) {
      setChromeVisible(true);
      if (hideTimer.current) window.clearTimeout(hideTimer.current);
    } else if (!(keepCleanRef.current && (isLookupEngaged() || isLookupScopeTop()))) {
      wakeChromeRef.current();
    }
  }, [anyMenuOpen]);

  const cursorStyle: CSSProperties = useMemo(
    () =>
      drawMode
        ? { cursor: "none" }
        : !chromeVisible && playing
          ? { cursor: "none" }
          : { cursor: "var(--harbor-cursor-default, default)" },
    [drawMode, chromeVisible, playing],
  );

  return {
    chromeVisible,
    wakeChrome,
    hideChromeNow,
    hideForResume,
    anyMenuOpen,
    setAnyMenuOpen,
    cursorStyle,
  };
}
