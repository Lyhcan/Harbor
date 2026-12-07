import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GamepadCursor } from "@/components/gamepad-cursor";
import { isBigPictureActive } from "@/lib/big-picture";
import { pushBackHandler } from "@/lib/back-intercept";
import { tvFocus, tvHover } from "@/lib/keyboard-navigation";
import { useGamepadCapture } from "@/lib/gamepad/capture";
import { liveAxes, useLiveButtons } from "@/lib/gamepad/live";
import { useGamepads } from "@/lib/gamepad/store";
import { useGamepad } from "@/lib/gamepad/use-gamepad";
import {
  POINTER_SHOWN_ATTR,
  POINTER_YIELD_EVENT,
  isLookupTarget,
  pointerOnLookup,
  pointerShown,
} from "@/lib/gamepad/pointer-target";
import {
  GAMEPAD_SCROLL_EVENT,
  findActiveScrollModal,
  isSubtitleHistoryAnalogScrollAllowed,
  resolveHorizontalScrollTarget,
  resolveScrollTarget,
} from "@/lib/gamepad/scroll-target";
import {
  computeAnalogCursorVector,
  computeAnalogScrollVelocity,
  effectiveStickRole,
  resolveAnalogScrollAxis,
  stepSubpixelScroll,
  type AnalogScrollAxis,
} from "@/lib/gamepad/sticks";
import { takeTouchDelta } from "@/lib/gamepad/touchpad";
import { padAction } from "@/lib/gamepad/bindings";
import { resolveNavBindings } from "@/lib/gamepad/nav-bindings";
import {
  OPEN_CONTROLLER_KEYBOARD_EVENT,
  isControllerTextField,
  type ControllerTextField,
  type OpenControllerKeyboardDetail,
} from "@/lib/gamepad/keyboard-events";
import {
  KEYBOARD_NUMBER_ROW,
  getKeyboardRows,
  isSearchField,
  typeInto,
  type KeyboardLanguage,
  type KeyboardLayerMode,
} from "@/lib/gamepad/controller-keyboard-utils";
import {
  getTopPlayerScope,
  registerPlayerScope,
  type PlayerInputScopeKind,
} from "@/lib/player/input-scope";
import { getSubtitleHistoryUiState } from "@/lib/player/subtitle-history-ui";
import { useSettings } from "@/lib/settings";
import { useT } from "@/lib/i18n";

function hoverCss(rules: CSSRuleList): string {
  return Array.from(rules)
    .map((rule) => {
      if (rule instanceof CSSKeyframesRule) return "";
      if (rule instanceof CSSStyleRule && rule.selectorText.includes(":hover")) {
        return `${rule.selectorText.replaceAll(":hover", "[data-gamepad-hover]")}{${rule.style.cssText}${hoverCss(rule.cssRules)}}`;
      }
      if (!("cssRules" in rule)) return "";
      const inner = hoverCss((rule as CSSGroupingRule).cssRules);
      return inner ? `${rule.cssText.slice(0, rule.cssText.indexOf("{"))}{${inner}}` : "";
    })
    .join("");
}

// The pointer's opacity, mirrored on the root so input handlers can tell
// whether A and the left stick are aimed at what it points at.
function showPointer(cursor: HTMLDivElement | null, shown: boolean) {
  cursor?.style.setProperty("opacity", shown ? "1" : "0");
  document.documentElement.toggleAttribute(POINTER_SHOWN_ATTR, shown);
}

// A finger sliding across the whole touchpad moves the cursor about one and a
// half window widths at the default cursor speed; the pad is 16:9.
const TOUCH_GAIN = 1.5;
const TOUCH_ASPECT = 1080 / 1920;
const DEFAULT_CURSOR_SPEED = 900;

type TextField = ControllerTextField;
const isTextField = isControllerTextField;

export function GamepadRunner() {
  useGamepad();
  const buttons = useLiveButtons();
  const { settings } = useSettings();
  const cursor = useRef<HTMLDivElement>(null);
  const position = useRef({ x: innerWidth / 2, y: innerHeight / 2 });
  const active = useRef(false);
  const settingsRef = useRef({
    deadzone: settings.controllerDeadzone,
    cursorSpeed: settings.controllerCursorSpeed,
    cursorEnabled: settings.controllerCursorEnabled,
    cursorHideMs: settings.controllerCursorHideMs,
    leftStickRole: settings.controllerLeftStickRole,
    rightStickRole: settings.controllerRightStickRole,
    scrollSpeed: settings.controllerScrollSpeed,
    scrollCurve: settings.controllerScrollCurve,
  });
  settingsRef.current = {
    deadzone: settings.controllerDeadzone,
    cursorSpeed: settings.controllerCursorSpeed,
    cursorEnabled: settings.controllerCursorEnabled,
    cursorHideMs: settings.controllerCursorHideMs,
    leftStickRole: settings.controllerLeftStickRole,
    rightStickRole: settings.controllerRightStickRole,
    scrollSpeed: settings.controllerScrollSpeed,
    scrollCurve: settings.controllerScrollCurve,
  };
  const lastActivity = useRef(0);
  const hovered = useRef<HTMLElement>(null);
  const hoverPath = useRef<HTMLElement[]>([]);
  const controllerField = useRef<TextField | null>(null);
  const [keyboard, setKeyboard] = useState<TextField | null>(null);
  const pads = useGamepads();
  const captured = useGamepadCapture();
  const capturedRef = useRef(captured);
  capturedRef.current = captured;

  // Mirroring every :hover rule means walking every rule in every stylesheet. These styles
  // only do anything once a pad is driving hover, and re-running the walk per inserted
  // <style> made it quadratic while the app was still loading its sheets.
  const padConnected = pads.length > 0;
  useEffect(() => {
    if (!padConnected) return;
    const style = document.createElement("style");
    style.setAttribute("data-gamepad-hover-styles", "");
    document.head.appendChild(style);
    let frame = 0;
    const apply = () => {
      frame = 0;
      style.textContent = Array.from(document.styleSheets)
        .filter((sheet) => sheet.ownerNode !== style)
        .map((sheet) => {
          try {
            return hoverCss(sheet.cssRules);
          } catch {
            return "";
          }
        })
        .join("");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    apply();
    const observer = new MutationObserver(schedule);
    observer.observe(document.head, { childList: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      style.remove();
    };
  }, [padConnected]);

  useEffect(() => {
    if (pads.length === 0) {
      active.current = false;
      showPointer(cursor.current, false);
      return;
    }
    let frame = 0;
    let previous = performance.now();
    let refreshHover = false;
    let activeScrollAxis: AnalogScrollAxis | null = null;
    let scrollRemainderX = 0;
    let scrollRemainderY = 0;
    let scrollCacheDirtyX = true;
    let scrollCacheDirtyY = true;
    let scrollCacheResolvedX = false;
    let scrollCacheResolvedY = false;
    let cachedScrollTargetX: HTMLElement | null = null;
    let cachedScrollTargetY: HTMLElement | null = null;
    let cachedInPlayerX = false;
    let cachedInPlayerY = false;
    let lastNullResolveAtX = 0;
    let lastNullResolveAtY = 0;
    let cachedActiveElX: Element | null = null;
    let cachedActiveElY: Element | null = null;
    let cachedPointerHitX: HTMLElement | null = null;
    let cachedPointerHitY: HTMLElement | null = null;
    let cachedPointerShownX = false;
    let cachedPointerShownY = false;
    let cachedTopScopeY: PlayerInputScopeKind | null = null;
    let cachedHistoryOpenY = false;
    let snapSuspendedEl: HTMLElement | null = null;
    let snapRestoreTimer: number | null = null;

    const restoreSuspendedSnap = () => {
      if (snapRestoreTimer !== null) {
        window.clearTimeout(snapRestoreTimer);
        snapRestoreTimer = null;
      }
      if (snapSuspendedEl) {
        snapSuspendedEl.style.scrollSnapType = "";
        snapSuspendedEl.style.scrollBehavior = "";
        snapSuspendedEl = null;
      }
    };

    const scheduleSnapRestore = () => {
      if (!snapSuspendedEl || snapRestoreTimer !== null) return;
      snapRestoreTimer = window.setTimeout(() => {
        snapRestoreTimer = null;
        if (snapSuspendedEl) {
          snapSuspendedEl.style.scrollSnapType = "";
          snapSuspendedEl.style.scrollBehavior = "";
          snapSuspendedEl = null;
        }
      }, 180);
    };

    const suspendSnapFor = (el: HTMLElement) => {
      if (snapRestoreTimer !== null) {
        window.clearTimeout(snapRestoreTimer);
        snapRestoreTimer = null;
      }
      if (snapSuspendedEl && snapSuspendedEl !== el) {
        snapSuspendedEl.style.scrollSnapType = "";
        snapSuspendedEl.style.scrollBehavior = "";
      }
      if (snapSuspendedEl !== el) {
        snapSuspendedEl = el;
        el.style.scrollSnapType = "none";
        el.style.scrollBehavior = "auto";
      }
    };

    const resetScrollCacheX = () => {
      scrollRemainderX = 0;
      cachedScrollTargetX = null;
      scrollCacheResolvedX = false;
      cachedInPlayerX = false;
      lastNullResolveAtX = 0;
      cachedActiveElX = null;
      cachedPointerHitX = null;
      cachedPointerShownX = false;
      scrollCacheDirtyX = true;
    };

    const resetScrollCacheY = () => {
      scrollRemainderY = 0;
      cachedScrollTargetY = null;
      scrollCacheResolvedY = false;
      cachedInPlayerY = false;
      lastNullResolveAtY = 0;
      cachedActiveElY = null;
      cachedPointerHitY = null;
      cachedPointerShownY = false;
      cachedTopScopeY = null;
      cachedHistoryOpenY = false;
      scrollCacheDirtyY = true;
    };

    const invalidateScrollCache = () => {
      scrollCacheDirtyX = true;
      scrollCacheDirtyY = true;
    };
    const onBlur = () => {
      refreshHover = true;
      activeScrollAxis = null;
      restoreSuspendedSnap();
      resetScrollCacheX();
      resetScrollCacheY();
    };

    window.addEventListener("blur", onBlur);
    document.addEventListener("focusin", invalidateScrollCache, true);

    const tick = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 0.05);
      previous = now;
      if (capturedRef.current) {
        takeTouchDelta();
        activeScrollAxis = null;
        scrollRemainderX = 0;
        scrollRemainderY = 0;
        restoreSuspendedSnap();
        showPointer(cursor.current, false);
        frame = requestAnimationFrame(tick);
        return;
      }

      const s = settingsRef.current;
      const ax = liveAxes();
      const inBp = isBigPictureActive();
      const leftRole = effectiveStickRole("left", s.leftStickRole, inBp);
      const rightRole = effectiveStickRole("right", s.rightStickRole, inBp);

      let cursorVec = { x: 0, y: 0 };
      if (s.cursorEnabled) {
        if (leftRole === "cursor") {
          const v = computeAnalogCursorVector(ax.lx, ax.ly, s.deadzone);
          if (Math.hypot(v.x, v.y) > Math.hypot(cursorVec.x, cursorVec.y)) cursorVec = v;
        }
        if (rightRole === "cursor") {
          const v = computeAnalogCursorVector(ax.rx, ax.ry, s.deadzone);
          if (Math.hypot(v.x, v.y) > Math.hypot(cursorVec.x, cursorVec.y)) cursorVec = v;
        }
      }

      const touch = takeTouchDelta();
      const touchScale = innerWidth * TOUCH_GAIN * (s.cursorSpeed / DEFAULT_CURSOR_SPEED);
      const tx = touch.x * touchScale;
      const ty = touch.y * touchScale * TOUCH_ASPECT;

      if (s.cursorEnabled && (cursorVec.x !== 0 || cursorVec.y !== 0 || tx !== 0 || ty !== 0)) {
        active.current = true;
        lastActivity.current = now;
        position.current.x = Math.max(
          0,
          Math.min(innerWidth, position.current.x + cursorVec.x * s.cursorSpeed * dt + tx),
        );
        position.current.y = Math.max(
          0,
          Math.min(innerHeight, position.current.y + cursorVec.y * s.cursorSpeed * dt + ty),
        );
        const hit = document.elementFromPoint(
          position.current.x,
          position.current.y,
        ) as HTMLElement | null;
        if (refreshHover || hit !== hoverPath.current[0]) {
          refreshHover = false;
          const previousHit = hoverPath.current[0];
          for (const el of hoverPath.current) el.removeAttribute("data-gamepad-hover");
          hoverPath.current = [];
          for (let el = hit; el; el = el.parentElement) hoverPath.current.push(el);
          for (const el of hoverPath.current) el.setAttribute("data-gamepad-hover", "");
          previousHit?.dispatchEvent(
            new PointerEvent("pointerout", { bubbles: true, relatedTarget: hit }),
          );
          previousHit?.dispatchEvent(new PointerEvent("pointerleave", { relatedTarget: hit }));
          previousHit?.dispatchEvent(
            new MouseEvent("mouseout", { bubbles: true, relatedTarget: hit }),
          );
          previousHit?.dispatchEvent(new MouseEvent("mouseleave", { relatedTarget: hit }));
          hit?.dispatchEvent(
            new PointerEvent("pointerover", { bubbles: true, relatedTarget: previousHit }),
          );
          hit?.dispatchEvent(new PointerEvent("pointerenter", { relatedTarget: previousHit }));
          hit?.dispatchEvent(
            new MouseEvent("mouseover", { bubbles: true, relatedTarget: previousHit }),
          );
          hit?.dispatchEvent(new MouseEvent("mouseenter", { relatedTarget: previousHit }));
        }
        hit?.dispatchEvent(
          new PointerEvent("pointermove", {
            bubbles: true,
            clientX: position.current.x,
            clientY: position.current.y,
          }),
        );
        hit?.dispatchEvent(
          new MouseEvent("mousemove", {
            bubbles: true,
            clientX: position.current.x,
            clientY: position.current.y,
          }),
        );
        const target =
          hit?.closest<HTMLElement>(
            "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex='-1']),[data-focusable='true']",
          ) ?? null;
        if (target && document.activeElement !== target) target.focus({ preventScroll: true });
        if (target !== hovered.current) {
          tvHover((hovered.current = target));
        }
      }

      const bpPlayerSurface = document.querySelector("[data-bp-player-surface]");
      const inPlayer =
        bpPlayerSurface !== null ||
        document.documentElement.hasAttribute("data-player-chrome-mounted");
      const playerChromeHidden = bpPlayerSurface
        ? bpPlayerSurface.getAttribute("data-bp-player-chrome") !== "up"
        : document.documentElement.hasAttribute("data-player-chrome-mounted") &&
          !document.documentElement.hasAttribute("data-player-chrome-visible");

      // Over a subtitle or its popup the pointer stays visible when the
      // player controls hide, as the mouse cursor does while reading.
      showPointer(
        cursor.current,
        s.cursorEnabled &&
          active.current &&
          now - lastActivity.current < s.cursorHideMs &&
          (!playerChromeHidden || hoverPath.current.some(isLookupTarget)),
      );
      cursor.current?.style.setProperty(
        "transform",
        `translate(${position.current.x}px,${position.current.y}px) translate(-50%,-50%)`,
      );

      let scrollXRaw = 0;
      let scrollYRaw = 0;
      const topPlayerScope = getTopPlayerScope();
      const historyOpen = getSubtitleHistoryUiState().open;
      const historyScrollEligible = isSubtitleHistoryAnalogScrollAllowed({
        inPlayer,
        historyOpen,
        topScope: topPlayerScope,
      });
      const allowPlayerScroll =
        !inPlayer ||
        historyScrollEligible ||
        topPlayerScope === "subtitle-history" ||
        topPlayerScope === "lookup-popup" ||
        topPlayerScope === "player-menu" ||
        topPlayerScope === "modal-dialog" ||
        topPlayerScope === "sub-popover";
      if (allowPlayerScroll) {
        if (leftRole === "scroll" && rightRole === "scroll") {
          if (Math.hypot(ax.lx, ax.ly) >= Math.hypot(ax.rx, ax.ry)) {
            scrollXRaw = ax.lx;
            scrollYRaw = ax.ly;
          } else {
            scrollXRaw = ax.rx;
            scrollYRaw = ax.ry;
          }
        } else if (leftRole === "scroll") {
          scrollXRaw = ax.lx;
          scrollYRaw = ax.ly;
        } else if (rightRole === "scroll") {
          scrollXRaw = ax.rx;
          scrollYRaw = ax.ry;
        }
      } else if (inPlayer && pointerOnLookup()) {
        scrollYRaw = ax.ly;
      }

      if (historyScrollEligible && !pointerShown() && !findActiveScrollModal()) {
        scrollXRaw = 0;
      }

      const resolvedAxis = resolveAnalogScrollAxis(
        scrollXRaw,
        scrollYRaw,
        s.deadzone,
        activeScrollAxis,
      );
      activeScrollAxis = resolvedAxis.axis;
      const velocity = computeAnalogScrollVelocity(
        resolvedAxis.raw,
        s.deadzone,
        s.scrollSpeed,
        s.scrollCurve,
      );

      if (resolvedAxis.axis === null || velocity === 0) {
        scheduleSnapRestore();
        resetScrollCacheX();
        resetScrollCacheY();
      } else if (resolvedAxis.axis === "x") {
        resetScrollCacheY();
        const isPointerShown = pointerShown();
        const pointerHit = isPointerShown ? (hoverPath.current[0] ?? null) : null;
        const activeEl = document.activeElement;
        const targetStillLive =
          cachedScrollTargetX === null
            ? now - lastNullResolveAtX < 250
            : cachedScrollTargetX.isConnected &&
              !cachedScrollTargetX.closest("[hidden], [inert], [data-layer-inactive], .hidden");
        const cacheValid =
          !scrollCacheDirtyX &&
          scrollCacheResolvedX &&
          targetStillLive &&
          cachedInPlayerX === inPlayer &&
          cachedActiveElX === activeEl &&
          cachedPointerShownX === isPointerShown &&
          (!isPointerShown || cachedPointerHitX === pointerHit);

        if (!cacheValid) {
          cachedScrollTargetX = resolveHorizontalScrollTarget({
            pointerVisible: isPointerShown,
            pointerHit,
            pointerX: position.current.x,
            pointerY: position.current.y,
            inPlayer,
            activeElement: activeEl,
          });
          scrollCacheResolvedX = true;
          cachedInPlayerX = inPlayer;
          lastNullResolveAtX = cachedScrollTargetX === null ? now : 0;
          cachedActiveElX = activeEl;
          cachedPointerHitX = pointerHit;
          cachedPointerShownX = isPointerShown;
          scrollCacheDirtyX = false;
        }

        const step = stepSubpixelScroll(scrollRemainderX, velocity, dt);
        scrollRemainderX = step.nextRemainder;
        if (cachedScrollTargetX && step.deltaPx !== 0) {
          suspendSnapFor(cachedScrollTargetX);
          cachedScrollTargetX.scrollBy({ left: step.deltaPx, behavior: "instant" });
        } else if (!cachedScrollTargetX) {
          scheduleSnapRestore();
        }
      } else {
        scheduleSnapRestore();
        resetScrollCacheX();
        const isPointerShown = pointerShown();
        const pointerHit = isPointerShown ? (hoverPath.current[0] ?? null) : null;
        const activeEl = document.activeElement;
        const targetStillLive =
          cachedScrollTargetY === null
            ? now - lastNullResolveAtY < 250
            : cachedScrollTargetY.isConnected &&
              !cachedScrollTargetY.closest("[hidden], [inert], [data-layer-inactive], .hidden");
        const cacheValid =
          !scrollCacheDirtyY &&
          scrollCacheResolvedY &&
          targetStillLive &&
          cachedInPlayerY === inPlayer &&
          cachedTopScopeY === topPlayerScope &&
          cachedHistoryOpenY === historyOpen &&
          cachedActiveElY === activeEl &&
          cachedPointerShownY === isPointerShown &&
          (!isPointerShown || cachedPointerHitY === pointerHit);

        if (!cacheValid) {
          cachedScrollTargetY = resolveScrollTarget({
            pointerVisible: isPointerShown,
            pointerHit,
            pointerX: position.current.x,
            pointerY: position.current.y,
            inPlayer,
            activeElement: activeEl,
          });
          scrollCacheResolvedY = true;
          cachedInPlayerY = inPlayer;
          cachedTopScopeY = topPlayerScope;
          cachedHistoryOpenY = historyOpen;
          lastNullResolveAtY = cachedScrollTargetY === null ? now : 0;
          cachedActiveElY = activeEl;
          cachedPointerHitY = pointerHit;
          cachedPointerShownY = isPointerShown;
          scrollCacheDirtyY = false;
        }

        const step = stepSubpixelScroll(scrollRemainderY, velocity, dt);
        scrollRemainderY = step.nextRemainder;
        if (cachedScrollTargetY && step.deltaPx !== 0) {
          cachedScrollTargetY.scrollBy({ top: step.deltaPx, behavior: "instant" });
          cachedScrollTargetY.dispatchEvent(new Event(GAMEPAD_SCROLL_EVENT));
        }
      }

      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      restoreSuspendedSnap();
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("focusin", invalidateScrollCache, true);
      document.documentElement.removeAttribute(POINTER_SHOWN_ATTR);
    };
  }, [pads.length]);

  // Yield the pointer to the mouse/keyboard, and in the player to the left
  // stick. Only real user input counts: the runner dispatches synthetic events
  // itself, filtered via `isTrusted`.
  useEffect(() => {
    const yieldPointer = () => {
      if (!active.current) return;
      active.current = false;
      lastActivity.current = 0;
      showPointer(cursor.current, false);
      for (const el of hoverPath.current) el.removeAttribute("data-gamepad-hover");
      hoverPath.current = [];
      hovered.current = null;
      tvHover(null);
    };
    const hide = (e: Event) => {
      if (e.isTrusted) yieldPointer();
    };
    window.addEventListener(POINTER_YIELD_EVENT, yieldPointer);
    window.addEventListener("mousemove", hide, true);
    window.addEventListener("mousedown", hide, true);
    window.addEventListener("keydown", hide, true);
    window.addEventListener("pointerdown", hide, true);
    window.addEventListener("wheel", hide, true);
    window.addEventListener("touchstart", hide, true);
    return () => {
      window.removeEventListener("mousemove", hide, true);
      window.removeEventListener("mousedown", hide, true);
      window.removeEventListener("keydown", hide, true);
      window.removeEventListener("pointerdown", hide, true);
      window.removeEventListener("wheel", hide, true);
      window.removeEventListener("touchstart", hide, true);
      window.removeEventListener(POINTER_YIELD_EVENT, yieldPointer);
    };
  }, []);

  const navBindings = resolveNavBindings(settings.controllerNavBindings);
  // The touchpad's click clicks under the cursor too, unless it was bound to
  // an action in Hotkeys.
  const inPlayerScope =
    typeof document !== "undefined" &&
    (document.querySelector("[data-bp-player-surface]") !== null ||
      document.documentElement.hasAttribute("data-player-chrome-mounted"));
  const touchClick =
    settings.controllerTouchpadPointer &&
    !!buttons.touchpad &&
    !padAction(settings.gamepadHotkeys, inPlayerScope ? "normal" : "browse", "touchpad");
  const clickPressed = !!buttons[navBindings.select] || touchClick;
  useEffect(() => {
    if (captured || !clickPressed) return;
    const selectedField =
      document.activeElement === controllerField.current ? controllerField.current : null;
    if (!active.current && !selectedField) return;
    if (
      keyboard &&
      document.activeElement instanceof HTMLButtonElement &&
      document.activeElement.closest("[data-controller-keyboard]")
    ) {
      if (pointerShown() || touchClick) {
        document.activeElement.click();
      }
      return;
    }
    const target = document.elementFromPoint(position.current.x, position.current.y);
    // A pointer that faded out over the subtitle leaves A to the player.
    if (
      target?.closest("[data-hb-subtitle], [data-hb-subtitle-history], .hb-lookup-popup") &&
      !document.documentElement.hasAttribute(POINTER_SHOWN_ATTR)
    )
      return;
    const field = isTextField(target) ? target : selectedField;
    if (field) {
      // A page-owned keyboard must not stack with the generic controller one.
      if (field.hasAttribute("data-controller-keyboard-managed")) {
        setKeyboard(null);
        field.click();
      } else {
        setKeyboard(field);
      }
      return;
    }
    const seek = target?.closest<HTMLElement>("[data-player-seekbar]");
    if (seek) {
      seek.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          clientX: position.current.x,
          clientY: position.current.y,
        }),
      );
      return;
    }
    const stage = target?.closest<HTMLElement>("[data-player-click-stage]");
    if (stage) {
      stage.dispatchEvent(
        new MouseEvent("mousedown", {
          bubbles: true,
          button: 0,
          clientX: position.current.x,
          clientY: position.current.y,
        }),
      );
      window.dispatchEvent(
        new MouseEvent("mouseup", {
          button: 0,
          clientX: position.current.x,
          clientY: position.current.y,
        }),
      );
      return;
    }
    const clickable = target?.closest<HTMLElement>(
      "button,a,input,select,textarea,[role='button'],[tabindex]",
    );
    if (clickable) clickable.click();
    // With the pointer's position, as a mouse click has: a subtitle looks up
    // the word under it.
    else if (target instanceof HTMLElement)
      target.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
          clientX: position.current.x,
          clientY: position.current.y,
        }),
      );
  }, [clickPressed, captured]);

  useEffect(() => {
    if (
      !captured &&
      buttons.west &&
      keyboard &&
      navBindings.select !== "west" &&
      navBindings.back !== "west"
    ) {
      typeInto(keyboard, "Backspace");
    }
  }, [buttons.west, keyboard, captured, navBindings.select, navBindings.back]);

  useEffect(() => {
    if (
      !captured &&
      buttons.north &&
      keyboard &&
      navBindings.select !== "north" &&
      navBindings.back !== "north"
    ) {
      typeInto(keyboard, " ");
    }
  }, [buttons.north, keyboard, captured, navBindings.select, navBindings.back]);

  const closeKeyboard = useCallback(
    (opts?: { moveToSearchResults?: boolean }) => {
      const target = keyboard;
      setKeyboard(null);
      requestAnimationFrame(() => {
        if (opts?.moveToSearchResults && target?.isConnected) {
          const overlay = target.closest<HTMLElement>("[data-search-overlay]");
          const body = overlay?.querySelector<HTMLElement>(".harbor-search-body");
          const firstResult = body?.querySelector<HTMLElement>(
            'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), [tabindex="0"]',
          );
          if (firstResult) {
            target.removeAttribute("data-search-editing");
            tvFocus(firstResult);
            return;
          }
        }
        if (target?.isConnected) {
          tvFocus(target);
        }
      });
    },
    [keyboard],
  );

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const field = (ev as CustomEvent<OpenControllerKeyboardDetail>).detail?.field;
      if (!field?.isConnected) return;
      if (field.hasAttribute("data-controller-keyboard-managed")) {
        setKeyboard(null);
        field.click();
        return;
      }
      controllerField.current = field;
      setKeyboard(field);
    };
    window.addEventListener(OPEN_CONTROLLER_KEYBOARD_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CONTROLLER_KEYBOARD_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!keyboard?.isConnected) return;
    const unsubScope = registerPlayerScope({
      kind: "controller-keyboard",
      container: () => document.querySelector<HTMLElement>("[data-controller-keyboard]"),
      onDismiss: () => closeKeyboard(),
      keepChromeOpen: false,
    });
    const unsubBack = pushBackHandler(() => {
      closeKeyboard();
      return true;
    });
    const raf = requestAnimationFrame(() => {
      const root = document.querySelector<HTMLElement>("[data-controller-keyboard]");
      if (root && !root.contains(document.activeElement)) {
        root.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus({
          preventScroll: true,
        });
      }
    });
    return () => {
      cancelAnimationFrame(raf);
      unsubBack();
      unsubScope();
    };
  }, [keyboard, closeKeyboard]);

  useEffect(() => {
    if (!keyboard) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      closeKeyboard();
    };
    const observer = new MutationObserver(() => {
      if (!keyboard.isConnected) setKeyboard(null);
    });
    window.addEventListener("keydown", close, true);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      window.removeEventListener("keydown", close, true);
      observer.disconnect();
    };
  }, [keyboard, closeKeyboard]);

  useEffect(() => {
    if (pads.length > 0) return;
    active.current = false;
    showPointer(cursor.current, false);
    for (const el of hoverPath.current) el.removeAttribute("data-gamepad-hover");
    hoverPath.current = [];
    hovered.current = null;
    tvHover(null);
  }, [pads]);

  useEffect(() => {
    const select = (e: Event) => {
      controllerField.current = isTextField(e.target) ? e.target : null;
    };
    document.addEventListener("harbor-controller-focus", select);
    return () => document.removeEventListener("harbor-controller-focus", select);
  }, []);

  return createPortal(
    <>
      {keyboard?.isConnected && (
        <ControllerKeyboard
          input={keyboard}
          size={settings.controllerKeyboardSize}
          onClose={() => closeKeyboard()}
          onConfirm={(moveToResults) => closeKeyboard({ moveToSearchResults: moveToResults })}
        />
      )}
      <div
        ref={cursor}
        className="pointer-events-none fixed left-0 top-0 z-[2147483647] text-accent opacity-0 drop-shadow-lg"
        style={{ width: settings.controllerCursorSize, height: settings.controllerCursorSize }}
      >
        <GamepadCursor
          id={settings.controllerCursor}
          image={settings.controllerCursorImage}
          className="h-full w-full"
        />
      </div>
    </>,
    document.body,
  );
}

function ControllerKeyboard({
  input,
  size,
  onClose,
  onConfirm,
}: {
  input: TextField;
  size: number;
  onClose: () => void;
  onConfirm: (moveToSearchResults: boolean) => void;
}) {
  const t = useT();
  const [language, setLanguage] = useState<KeyboardLanguage>("English");
  const [mode, setMode] = useState<KeyboardLayerMode>("letters");
  const [shifted, setShifted] = useState(false);
  const [pressed, setPressed] = useState("");
  const flash = (key: string) => {
    setPressed(key);
    window.setTimeout(() => setPressed(""), 120);
  };
  const tap = (key: string) => {
    flash(key);
    typeInto(input, key);
  };
  const rows = getKeyboardRows({ language, mode, shifted });
  const search = isSearchField(input);
  const keyClass = (key: string) =>
    `h-12 w-12 rounded-full bg-elevated text-lg font-semibold text-ink transition hover:bg-accent/20 hover:ring-4 hover:ring-accent/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/60 ${
      pressed === key ? "scale-75 bg-accent text-canvas" : ""
    }`;

  const confirm = () => {
    flash("Enter");
    const inSearchOverlay = input.closest("[data-search-overlay]") !== null;
    if (inSearchOverlay) {
      if (input.hasAttribute("data-ai-mode")) {
        typeInto(input, "Enter");
      }
      onConfirm(true);
      return;
    }
    typeInto(input, "Enter");
    onConfirm(false);
  };

  return (
    <div
      data-controller-keyboard
      data-tv-focus-scope="true"
      className="fixed inset-x-0 bottom-0 z-[2147483646] flex flex-col items-center gap-2 border-t border-edge bg-canvas/95 p-4 shadow-2xl backdrop-blur-xl"
      style={{ transform: `scale(${size / 100})`, transformOrigin: "bottom center" }}
    >
      <div className="flex gap-2">
        {KEYBOARD_NUMBER_ROW.split("").map((key) => (
          <button key={key} type="button" onClick={() => tap(key)} className={keyClass(key)}>
            {key}
          </button>
        ))}
      </div>
      {rows.map((row, rowIndex) => (
        <div key={`${mode}-${language}-${rowIndex}`} className="flex gap-2">
          {[...row].map((key) => (
            <button key={key} type="button" onClick={() => tap(key)} className={keyClass(key)}>
              {key}
            </button>
          ))}
        </div>
      ))}
      <div className="flex flex-wrap justify-center gap-2">
        {mode === "letters" && language === "English" && (
          <button
            type="button"
            aria-pressed={shifted}
            aria-label={t("Shift")}
            onClick={() => {
              flash("Shift");
              setShifted((s) => !s);
            }}
            className={`h-12 px-5 rounded-xl font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 ${
              shifted
                ? "bg-accent text-canvas"
                : "bg-elevated text-ink hover:bg-raised"
            } ${pressed === "Shift" ? "scale-90" : ""}`}
          >
            ⇧ {t("Shift")}
          </button>
        )}
        <button
          type="button"
          aria-pressed={mode === "symbols"}
          onClick={() => {
            flash("Symbols");
            setMode((m) => (m === "letters" ? "symbols" : "letters"));
          }}
          className={`h-12 px-5 rounded-xl font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 ${
            mode === "symbols"
              ? "bg-accent text-canvas"
              : "bg-elevated text-ink hover:bg-raised"
          } ${pressed === "Symbols" ? "scale-90" : ""}`}
        >
          {mode === "symbols" ? "ABC" : "?123"}
        </button>
        <button
          type="button"
          onClick={() => {
            flash("Language");
            setMode("letters");
            setLanguage(language === "English" ? "العربية" : "English");
          }}
          className={`h-12 px-5 rounded-xl bg-elevated font-semibold text-ink transition hover:bg-raised focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 ${pressed === "Language" ? "scale-90 bg-accent text-canvas" : ""}`}
        >
          {language === "English" ? "العربية" : t("English")}
        </button>
        <button
          type="button"
          onClick={() => tap(" ")}
          className={`h-12 w-52 rounded-xl bg-elevated font-semibold text-ink transition hover:bg-raised focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 ${pressed === " " ? "scale-90 bg-accent text-canvas" : ""}`}
        >
          {t("Space")}
        </button>
        <button
          type="button"
          onClick={() => tap("Backspace")}
          className={`h-12 px-5 rounded-xl bg-elevated font-semibold text-ink transition hover:bg-raised focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 ${pressed === "Backspace" ? "scale-90 bg-accent text-canvas" : ""}`}
        >
          {t("Backspace")}
        </button>
        <button
          type="button"
          onClick={confirm}
          className={`h-12 px-6 rounded-xl bg-accent font-semibold text-canvas transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50 ${pressed === "Enter" ? "scale-90 brightness-75" : ""}`}
        >
          {search ? t("Search") : t("Done")}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="h-12 px-5 rounded-xl bg-elevated font-semibold text-ink transition hover:bg-raised focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50 active:scale-90"
        >
          {t("Close")}
        </button>
      </div>
    </div>
  );
}
