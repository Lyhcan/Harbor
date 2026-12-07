import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { makeSafeTauriUnlisten } from "@/lib/tauri-unlisten";
import { useSettings } from "@/lib/settings";
import { useView } from "@/lib/view";
import { dispatchTvNav, markTvKeysModality } from "@/lib/keyboard-navigation";
import { isBigPictureActive } from "@/lib/big-picture";
import { HOTKEY_MAP } from "@/lib/hotkeys";
import {
  CONTROLLER_CONTEXT_ACTION_EVENT,
  dismissTopPlayerScope,
  getTopPlayerScope,
  isLookupScopeTop,
  subscribePlayerScope,
} from "@/lib/player/input-scope";
import {
  LOOKUP_ACTIONS,
  isLookupEngaged,
  isLookupNavActive,
  sendLookupCommand,
  type LookupCommand,
} from "@/lib/player/lookup-nav";
import { sanitizeSubHistoryTriggerMode } from "@/lib/player/subtitle-history-config";
import { createHistoryPeekController } from "@/lib/player/subtitle-history-trigger";
import {
  getSubtitleHistoryUiState,
  isLanguageLearningMenuOpen,
  latchSubtitleHistory,
  openSubtitleHistory,
  releasePeekSubtitleHistory,
  sendSubtitleHistoryCommand,
} from "@/lib/player/subtitle-history-ui";
import { createLookupPopupBackController } from "./lookup-popup-back";
import {
  sanitizeControllerLookupPopupBackAction,
  sanitizeControllerLookupPopupQuickAction,
  type ControllerLookupPopupQuickAction,
} from "./lookup-popup-config";
import {
  createSouthCardPressController,
  dispatchCardAction,
  findCardActionHost,
  sanitizeControllerCardHoldAction,
  sanitizeControllerCardSecondaryAction,
  sanitizeControllerContinueTapAction,
} from "./card-actions";
import {
  PAD_MODIFIERS,
  isDefaultPadBinding,
  modifierInUse,
  padAction,
  type PadMode,
} from "./bindings";
import { runPadAction } from "./dispatch";
import {
  POINTER_YIELD_EVENT,
  hidePhysicalCursor,
  pointerOnLookup,
  pointerShown,
  showPhysicalCursor,
} from "./pointer-target";
import { readPlayerPadContext, resolvePlayerPadModalRouting } from "./routing";
import { isSubtitleHistoryAnalogScrollAllowed } from "./scroll-target";
import { isGamepadCaptured } from "./capture";
import { publishGamepads } from "./store";
import { resetLiveGamepad, setLiveAxis, setLiveButton } from "./live";
import { pushTouch, resetTouch } from "./touchpad";
import { startWebGamepadSource } from "./web-source";
import {
  DIGITAL_STICK_DEADZONE_FLOOR,
  effectiveStickRole,
  resolveDominantStickDir,
  type StickDir,
} from "./sticks";
import type { GamepadEventPayload, GamepadInfo, GpAxis, GpButton } from "./protocol";
import { NAV_ARROW, NAV_REPEATABLE, PLAYER_REPEATABLE } from "./mapping";
import {
  isBrowseChordProtectedByNav,
  isSecondaryWestReservedByNav,
  resolveNavAction,
  resolveNavBindings,
} from "./nav-bindings";
import { isControllerTextField, openControllerKeyboard } from "./keyboard-events";

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const CONTROLLER_ACTIVITY = "harbor:controller-activity";
const DPAD = new Set<GpButton>(["dup", "ddown", "dleft", "dright"]);

function isTenFootPlayerMounted(): boolean {
  return (
    typeof document !== "undefined" && document.querySelector("[data-bp-player-surface]") !== null
  );
}

function synthKey({ key, code }: { key: string; code: string }): void {
  const init = { key, code, bubbles: true, cancelable: true };
  window.dispatchEvent(new KeyboardEvent("keydown", init));
  window.dispatchEvent(new KeyboardEvent("keyup", init));
}

function keyboardNav(dir: string): boolean {
  const root = document.querySelector<HTMLElement>("[data-controller-keyboard]");
  if (!root || !["up", "down", "left", "right"].includes(dir)) return false;
  const keys = [...root.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
  const current = root.contains(document.activeElement)
    ? (document.activeElement as HTMLButtonElement)
    : null;
  if (!current) {
    keys[0]?.focus({ preventScroll: true });
    return true;
  }
  const a = current.getBoundingClientRect(),
    ax = a.left + a.width / 2,
    ay = a.top + a.height / 2;
  let candidates = keys
    .filter((key) => key !== current)
    .map((key) => {
      const b = key.getBoundingClientRect(),
        dx = b.left + b.width / 2 - ax,
        dy = b.top + b.height / 2 - ay;
      const valid =
        dir === "left" ? dx < 0 : dir === "right" ? dx > 0 : dir === "up" ? dy < 0 : dy > 0;
      const primary = dir === "left" || dir === "right" ? Math.abs(dx) : Math.abs(dy);
      const cross = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      return { key, valid, primary, cross };
    })
    .filter((x) => x.valid);
  if (dir === "left" || dir === "right") {
    const sameRow = candidates.filter((x) => x.cross < a.height / 2);
    if (sameRow.length) candidates = sameRow;
  }
  const next = candidates.sort((x, y) => x.primary + x.cross * 2 - y.primary - y.cross * 2)[0];
  next?.key.focus({ preventScroll: true });
  return true;
}

let nativePads: GamepadInfo[] = [];
let webPads: GamepadInfo[] = [];

function publishMerged(): void {
  publishGamepads([...nativePads, ...webPads]);
}

function upsertNativePad(pad: GamepadInfo): void {
  const idx = nativePads.findIndex((p) => p.id === pad.id);
  if (idx >= 0) {
    nativePads = nativePads.map((p, i) => (i === idx ? pad : p));
  } else {
    nativePads = [...nativePads, pad];
  }
  publishMerged();
}

function removeNativePad(id: number): void {
  nativePads = nativePads.filter((p) => p.id !== id);
  publishMerged();
}

function seedList(): Promise<void> {
  return invoke<GamepadInfo[]>("gamepad_list")
    .then((list) => {
      nativePads = list ?? [];
      publishMerged();
    })
    .catch(() => {});
}

export function useGamepad(): void {
  const { settings } = useSettings();
  const { player } = useView();
  const enabled = settings.controllerSupportEnabled;
  const backgroundInput = settings.controllerBackgroundInput;

  useEffect(() => {
    void invoke("gamepad_set_background_input", { allowed: backgroundInput }).catch(() => {});
  }, [backgroundInput]);

  // Off, the touchpad stays the system's (on Linux Harbor stops holding it,
  // on Windows the WebView reads the pad again).
  const touchpadPointer =
    enabled && settings.controllerTouchpadPointer && settings.controllerCursorEnabled;
  useEffect(() => {
    void invoke("gamepad_set_touchpad_pointer", { enabled: touchpadPointer }).catch(() => {});
  }, [touchpadPointer]);

  const cfgRef = useRef({
    deadzone: settings.controllerDeadzone,
    repeatMs: settings.controllerRepeatMs,
    initialDelayMs: settings.controllerInitialDelayMs,
    leftStickRole: settings.controllerLeftStickRole,
    rightStickRole: settings.controllerRightStickRole,
    continueCardTapAction: sanitizeControllerContinueTapAction(
      settings.controllerContinueCardTapAction,
    ),
    cardHoldAction: sanitizeControllerCardHoldAction(settings.controllerCardHoldAction),
    cardSecondaryAction: sanitizeControllerCardSecondaryAction(
      settings.controllerCardSecondaryAction,
    ),
    subLookupKeepScreenClean: settings.subLookupKeepScreenClean,
    lookupPopupBackAction: sanitizeControllerLookupPopupBackAction(
      settings.controllerLookupPopupBackAction,
    ),
    lookupPopupQuickAction: sanitizeControllerLookupPopupQuickAction(
      settings.controllerLookupPopupQuickAction,
    ),
    subHistoryTriggerMode: sanitizeSubHistoryTriggerMode(settings.subHistoryTriggerMode),
  });
  cfgRef.current = {
    deadzone: settings.controllerDeadzone,
    repeatMs: settings.controllerRepeatMs,
    initialDelayMs: settings.controllerInitialDelayMs,
    leftStickRole: settings.controllerLeftStickRole,
    rightStickRole: settings.controllerRightStickRole,
    continueCardTapAction: sanitizeControllerContinueTapAction(
      settings.controllerContinueCardTapAction,
    ),
    cardHoldAction: sanitizeControllerCardHoldAction(settings.controllerCardHoldAction),
    cardSecondaryAction: sanitizeControllerCardSecondaryAction(
      settings.controllerCardSecondaryAction,
    ),
    subLookupKeepScreenClean: settings.subLookupKeepScreenClean,
    lookupPopupBackAction: sanitizeControllerLookupPopupBackAction(
      settings.controllerLookupPopupBackAction,
    ),
    lookupPopupQuickAction: sanitizeControllerLookupPopupQuickAction(
      settings.controllerLookupPopupQuickAction,
    ),
    subHistoryTriggerMode: sanitizeSubHistoryTriggerMode(settings.subHistoryTriggerMode),
  };

  const playerRef = useRef(!!player);
  playerRef.current = !!player;
  const desktopUiRef = useRef(settings.bigPicturePlayerUi === "desktop");
  desktopUiRef.current = settings.bigPicturePlayerUi === "desktop";
  const cursorRef = useRef(settings.controllerCursorEnabled);
  cursorRef.current = settings.controllerCursorEnabled;

  const bindRef = useRef({
    pad: settings.gamepadHotkeys ?? {},
    nav: resolveNavBindings(settings.controllerNavBindings),
  });
  bindRef.current = {
    pad: settings.gamepadHotkeys ?? {},
    nav: resolveNavBindings(settings.controllerNavBindings),
  };

  const backgroundInputRef = useRef(backgroundInput);
  backgroundInputRef.current = backgroundInput;

  useEffect(() => {
    if (!isTauri || !enabled) return;

    const repeats = new Map<string, { delay: number | null; interval: number | null }>();
    const padAxes = new Map<number, Record<GpAxis, number>>();
    const stickDir = new Map<string, StickDir | null>();
    const heldModifiersByPad = new Map<number, Map<GpButton, boolean>>();
    const southHold = createSouthCardPressController();
    const lookupPopupBack = createLookupPopupBackController();
    const historyPeek = createHistoryPeekController();
    const unsubScope = subscribePlayerScope(() => {
      lookupPopupBack.cancel();
    });

    const stopRepeat = (id: string) => {
      const r = repeats.get(id);
      if (!r) return;
      if (r.delay != null) window.clearTimeout(r.delay);
      if (r.interval != null) window.clearInterval(r.interval);
      repeats.delete(id);
    };
    // fire is told whether this is the first press or the autorepeat, because a
    // synthetic keydown that always claimed repeat:false made a held stick
    // indistinguishable from a burst of taps downstream.
    const startRepeat = (id: string, fire: (repeat: boolean) => void) => {
      stopRepeat(id);
      fire(false);
      const r: { delay: number | null; interval: number | null } = { delay: null, interval: null };
      r.delay = window.setTimeout(
        () => {
          r.delay = null;
          r.interval = window.setInterval(() => fire(true), Math.max(40, cfgRef.current.repeatMs));
        },
        Math.max(0, cfgRef.current.initialDelayMs),
      );
      repeats.set(id, r);
    };
    const stopAll = () => {
      for (const id of [...repeats.keys()]) stopRepeat(id);
    };

    const stopPad = (padId: number) => {
      const btnPrefix = `btn:${padId}:`;
      const stickPrefix = `stick:${padId}:`;
      for (const key of [...repeats.keys()]) {
        if (key.startsWith(btnPrefix) || key.startsWith(stickPrefix)) {
          stopRepeat(key);
        }
      }
      padAxes.delete(padId);
      stickDir.delete(`${padId}:left`);
      stickDir.delete(`${padId}:right`);
      heldModifiersByPad.delete(padId);
      southHold.cancel(padId);
      lookupPopupBack.cancel(padId);
      historyPeek.cancelPad(padId, releasePeekSubtitleHistory);
    };

    const clearTransientInput = () => {
      stopAll();
      southHold.cancel();
      lookupPopupBack.cancel();
      historyPeek.cancelAll(releasePeekSubtitleHistory);
      padAxes.clear();
      stickDir.clear();
      heldModifiersByPad.clear();
      resetLiveGamepad();
      resetTouch();
    };

    const contentOverlayOpen = () =>
      !!document.querySelector("[data-harbor-context-layer],[data-harbor-image-viewer]");
    const lookupMode = () => playerRef.current && isLookupNavActive();
    const padMode = (): PadMode =>
      playerRef.current && !contentOverlayOpen() ? (lookupMode() ? "lookup" : "normal") : "browse";
    const isBrowseCardActionContext = () =>
      !playerRef.current &&
      !contentOverlayOpen() &&
      !isBigPictureActive() &&
      !document.querySelector("[data-controller-keyboard]") &&
      !pointerShown();

    const maybeDispatchControllerActivity = () => {
      if (
        cfgRef.current.subLookupKeepScreenClean &&
        (isLookupEngaged() || isLookupScopeTop())
      ) {
        return;
      }
      window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
    };

    const runLookupPopupQuickAction = (action: ControllerLookupPopupQuickAction) => {
      if (action === "audio") sendLookupCommand("audio");
      else if (action === "anki") sendLookupCommand("anki");
      else if (action === "ai") sendLookupCommand("ai");
    };

    // `chord` is the button, or "modifier+button" while a shoulder or trigger
    // that some binding combines with is held.
    const fireButton = (button: GpButton, repeat = false, chord: string = button) => {
      if (isGamepadCaptured()) return;
      const { pad, nav } = bindRef.current;
      const plain = chord === button;
      const navAct = plain ? resolveNavAction(button, nav) : null;
      if (playerRef.current && !contentOverlayOpen()) {
        const bpSurface =
          isTenFootPlayerMounted() || (isBigPictureActive() && !desktopUiRef.current);
        const context = readPlayerPadContext(bpSurface);
        const id = padAction(pad, "normal", chord);
        const isDefault = plain && isDefaultPadBinding(pad, "normal", chord);
        const modalDecision = resolvePlayerPadModalRouting({
          button,
          plain,
          isDefault,
          context,
          navBindings: nav,
        });

        if (modalDecision.kind === "bp-dialog-arrow") {
          maybeDispatchControllerActivity();
          synthKey(NAV_ARROW[modalDecision.dir]);
          return;
        }
        if (modalDecision.kind === "bp-dialog-select") {
          maybeDispatchControllerActivity();
          synthKey({ key: "Enter", code: "Enter" });
          return;
        }
        if (modalDecision.kind === "bp-dialog-back") {
          maybeDispatchControllerActivity();
          synthKey({ key: "Escape", code: "Escape" });
          return;
        }
        if (modalDecision.kind === "block") {
          return;
        }

        if (modalDecision.kind === "scope-ui") {
          if (modalDecision.scope === "controller-keyboard") {
            if (
              plain &&
              DPAD.has(button) &&
              (navAct === "up" || navAct === "down" || navAct === "left" || navAct === "right")
            ) {
              keyboardNav(navAct);
            } else if (plain && button === nav.select && !repeat && !pointerShown()) {
              const kbRoot = document.querySelector<HTMLElement>("[data-controller-keyboard]");
              const activeKey =
                kbRoot &&
                document.activeElement instanceof HTMLButtonElement &&
                kbRoot.contains(document.activeElement)
                  ? document.activeElement
                  : kbRoot?.querySelector<HTMLButtonElement>("button:not([disabled])");
              activeKey?.click();
            } else if (plain && button === nav.back && !repeat) {
              dismissTopPlayerScope();
            }
            return;
          }

          if (modalDecision.scope === "lookup-popup") {
            if (
              plain &&
              DPAD.has(button) &&
              (navAct === "up" || navAct === "down" || navAct === "left" || navAct === "right")
            ) {
              markTvKeysModality();
              maybeDispatchControllerActivity();
              dispatchTvNav(navAct, repeat);
              return;
            }
            if (plain && button === nav.select) {
              if (!pointerShown()) {
                markTvKeysModality();
                maybeDispatchControllerActivity();
                dispatchTvNav("select", repeat);
              }
              return;
            }
            if (plain && button === nav.back) {
              if (!repeat) {
                maybeDispatchControllerActivity();
                sendLookupCommand("closePopup");
              }
              return;
            }
            if (plain && button === "west" && !isSecondaryWestReservedByNav(nav)) {
              if (!repeat) {
                const activeEl = document.activeElement;
                if (activeEl instanceof HTMLElement) {
                  activeEl.dispatchEvent(
                    new CustomEvent(CONTROLLER_CONTEXT_ACTION_EVENT, {
                      bubbles: true,
                      cancelable: true,
                    }),
                  );
                }
              }
              return;
            }
            if (plain && button === "north") {
              if (!repeat) {
                maybeDispatchControllerActivity();
                runLookupPopupQuickAction(cfgRef.current.lookupPopupQuickAction);
              }
              return;
            }
            const lookupId = padAction(pad, "lookup", chord);
            const lookupCmd = lookupId && LOOKUP_ACTIONS.find(([a]) => a === lookupId)?.[1];
            if (lookupCmd && lookupCmd !== "nextWord" && lookupCmd !== "prevWord" && lookupCmd !== "prevLine" && lookupCmd !== "nextLine" && lookupCmd !== "popup") {
              maybeDispatchControllerActivity();
              sendLookupCommand(lookupCmd);
              return;
            }
            if (id === "playerPopupBigger" || id === "playerPopupSmaller") {
              runPadAction(id, repeat);
            }
            return;
          }

          // sub-popover, modal-dialog (Desktop), or player-menu: 100% exclusive to the active menu/modal.
          if (
            modalDecision.scope === "player-menu" &&
            id === "playerLanguageLearningMenu" &&
            isLanguageLearningMenuOpen()
          ) {
            if (!repeat) {
              maybeDispatchControllerActivity();
              runPadAction(id, repeat);
            }
            return;
          }
          if (
            plain &&
            DPAD.has(button) &&
            (navAct === "up" || navAct === "down" || navAct === "left" || navAct === "right")
          ) {
            markTvKeysModality();
            maybeDispatchControllerActivity();
            dispatchTvNav(navAct, repeat);
            return;
          }
          if (plain && button === nav.select) {
            if (!pointerShown()) {
              markTvKeysModality();
              maybeDispatchControllerActivity();
              dispatchTvNav("select", repeat);
            }
            return;
          }
          if (plain && button === nav.back) {
            if (!repeat) {
              maybeDispatchControllerActivity();
              dismissTopPlayerScope();
            }
            return;
          }
          if (plain && button === "west" && !isSecondaryWestReservedByNav(nav)) {
            if (!repeat) {
              const activeEl = document.activeElement;
              if (activeEl instanceof HTMLElement) {
                activeEl.dispatchEvent(
                  new CustomEvent(CONTROLLER_CONTEXT_ACTION_EVENT, {
                    bubbles: true,
                    cancelable: true,
                  }),
                );
              }
            }
            return;
          }
          return;
        }

        if (modalDecision.kind === "subtitle-history") {
          if (
            id === "playerSubtitleHistory" ||
            id === "playerPopupBigger" ||
            id === "playerPopupSmaller"
          ) {
            if (id === "playerSubtitleHistory") {
              const ui = getSubtitleHistoryUiState();
              if (ui.peeking && !ui.latched) return;
              historyPeek.clearWithoutRelease();
            }
            if (!repeat || id !== "playerSubtitleHistory") runPadAction(id, repeat);
            return;
          }
          if (isLookupNavActive()) {
            const lookupId = padAction(pad, "lookup", chord);
            const lookupCmd = lookupId && LOOKUP_ACTIONS.find(([a]) => a === lookupId)?.[1];
            if (lookupCmd) {
              maybeDispatchControllerActivity();
              sendLookupCommand(lookupCmd);
              return;
            }
            if (id === "playerLookupMode") {
              runPadAction(id, repeat);
              return;
            }
            if (plain && button === "west" && !isSecondaryWestReservedByNav(nav)) {
              if (!repeat) {
                maybeDispatchControllerActivity();
                sendSubtitleHistoryCommand("seekFocused");
              }
              return;
            }
            if (plain && button === nav.back) {
              if (!repeat) {
                maybeDispatchControllerActivity();
                sendSubtitleHistoryCommand("back");
              }
              return;
            }
            return;
          }
          if (plain && (button === "dup" || button === "ddown")) {
            maybeDispatchControllerActivity();
            sendSubtitleHistoryCommand(button === "dup" ? "prevLine" : "nextLine");
            return;
          }
          if (plain && button === "dleft") {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("jumpCurrent");
            }
            return;
          }
          if (plain && button === "dright") {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("toggleLookup");
            }
            return;
          }
          if (plain && (button === "lb" || button === "rb")) {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand(button === "lb" ? "pageUp" : "pageDown");
            }
            return;
          }
          if (plain && button === "start") {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("openCustomize");
            }
            return;
          }
          if (plain && button === nav.select) {
            if (!pointerShown() && !repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("activate");
            }
            return;
          }
          if (plain && button === "west" && !isSecondaryWestReservedByNav(nav)) {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("toggleLookup");
            }
            return;
          }
          if (plain && button === "north") {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("toggleScope");
            }
            return;
          }
          if (plain && button === nav.back) {
            if (!repeat) {
              maybeDispatchControllerActivity();
              sendSubtitleHistoryCommand("back");
            }
            return;
          }
          if (id === "playerLookupMode") {
            if (!repeat) runPadAction(id, repeat);
            return;
          }
          const lookupId = padAction(pad, "lookup", chord);
          const lookupCmd = lookupId && LOOKUP_ACTIONS.find(([a]) => a === lookupId)?.[1];
          if (lookupCmd === "audio" || lookupCmd === "anki" || lookupCmd === "ai") {
            maybeDispatchControllerActivity();
            sendLookupCommand(lookupCmd);
            return;
          }
          // Swallow everything else in subtitle-history so nothing leaks to video.
          return;
        }

        if (modalDecision.kind === "lookup-subtitle") {
          const lookupId = padAction(pad, "lookup", chord);
          const lookupCmd = lookupId && LOOKUP_ACTIONS.find(([a]) => a === lookupId)?.[1];
          if (lookupCmd) {
            maybeDispatchControllerActivity();
            sendLookupCommand(lookupCmd);
            return;
          }
          if (
            id === "playerLookupMode" ||
            id === "playerSubtitleHistory" ||
            id === "playerPopupBigger" ||
            id === "playerPopupSmaller"
          ) {
            runPadAction(id, repeat);
          }
          // Swallow everything else in lookup-subtitle so nothing leaks to video.
          return;
        }

        // While the pointer is on screen Select is its click, as the mouse button
        // (gamepad-runner); the left stick hides it to hand Select back.
        if (plain && button === nav.select && pointerShown()) return;

        if (modalDecision.kind === "player-chrome") {
          if (id === "playerFocusControls") {
            if (!repeat) runPadAction("playerFocusControls", repeat);
            return;
          }
          if (plain && button === nav.back) {
            if (!repeat) dismissTopPlayerScope();
            return;
          }
          if (
            plain &&
            DPAD.has(button) &&
            (navAct === "up" || navAct === "down" || navAct === "left" || navAct === "right")
          ) {
            markTvKeysModality();
            maybeDispatchControllerActivity();
            dispatchTvNav(navAct, repeat);
            return;
          }
          if (plain && button === nav.select && (!id || isDefault)) {
            const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            const clickableInPlayer =
              !!activeEl &&
              !!activeEl.closest("[data-harbor-player]") &&
              activeEl.matches(
                "button:not([disabled]), a[href], [role='button'], input:not([disabled]), select:not([disabled]), [data-focusable='true']:not([role='slider'])",
              );
            if (clickableInPlayer) {
              markTvKeysModality();
              maybeDispatchControllerActivity();
              dispatchTvNav("select", repeat);
              return;
            }
            if (!repeat) runPadAction("playerPlayPause", repeat);
            return;
          }
          if (plain && button === "west" && !isSecondaryWestReservedByNav(nav)) {
            const activeEl = document.activeElement;
            if (activeEl instanceof HTMLElement && activeEl.closest("[data-player-ai-subtitles]")) {
              if (!repeat) {
                activeEl.dispatchEvent(
                  new CustomEvent(CONTROLLER_CONTEXT_ACTION_EVENT, {
                    bubbles: true,
                    cancelable: true,
                  }),
                );
              }
              return;
            }
          }
        }

        // The on-screen keyboard still takes the D-pad.
        if (plain && DPAD.has(button) && navAct && keyboardNav(navAct)) return;
        // A button the user bound acts like a keyboard hotkey: it does its
        // job without bringing up the controls. So does the D-pad always, as
        // the arrow keys do.
        if (!DPAD.has(button) && (!id || isDefault)) {
          if (button === nav.select) markTvKeysModality();
          maybeDispatchControllerActivity();
        }
        const navigates = button === nav.select && (!id || isDefault);
        const allowPromptSelect =
          modalDecision.kind === "passthrough" && modalDecision.allowPromptSelect;
        if (!(plain && allowPromptSelect && navigates)) {
          if (!id || HOTKEY_MAP[id].scope === "Word lookup") return;
          if (id === "playerPlayPause") {
            if (!repeat) runPadAction("playerPlayPause", repeat);
            return;
          }
          runPadAction(id, repeat);
          return;
        }
      } else {
        const kbRoot = document.querySelector<HTMLElement>("[data-controller-keyboard]");
        if (kbRoot) {
          if (!plain) return;
          if (navAct === "up" || navAct === "down" || navAct === "left" || navAct === "right") {
            keyboardNav(navAct);
          } else if (navAct === "back") {
            if (!repeat) dispatchTvNav("back", false);
          } else if (navAct === "select" && !repeat && !pointerShown()) {
            const activeKey =
              document.activeElement instanceof HTMLButtonElement &&
              kbRoot.contains(document.activeElement)
                ? document.activeElement
                : kbRoot.querySelector<HTMLButtonElement>("button:not([disabled])");
            activeKey?.click();
          }
          return;
        }
        const blockedBrowseNav = plain && isBrowseChordProtectedByNav(chord, nav).protected;
        const id = blockedBrowseNav ? null : padAction(pad, "browse", chord);
        if (id && HOTKEY_MAP[id].scope !== "Player" && HOTKEY_MAP[id].scope !== "Word lookup") {
          if (id === "globalFocusNav" && isBigPictureActive()) return;
          runPadAction(id, repeat);
          return;
        }
        if (!plain) return;
        if (navAct === "select" && !repeat && !pointerShown()) {
          const activeEl = document.activeElement;
          if (
            isControllerTextField(activeEl) &&
            !activeEl.hasAttribute("data-controller-keyboard-managed")
          ) {
            openControllerKeyboard(activeEl);
            return;
          }
        }
      }
      if (navAct && !keyboardNav(navAct)) {
        markTvKeysModality();
        dispatchTvNav(navAct, repeat);
        document.activeElement?.dispatchEvent(
          new CustomEvent("harbor-controller-focus", { bubbles: true }),
        );
      }
    };

    const LOOKUP_DIR_CMD: Record<StickDir, LookupCommand> = {
      left: "prevWord",
      right: "nextWord",
      up: "prevLine",
      down: "nextLine",
    };

    // A shoulder or trigger that a binding combines with waits for its
    // release: alone it does its own job then, held with another button it
    // forms the chord. One no binding combines with acts on press, as before.
    const getHeldModifiers = (padId: number) => {
      let map = heldModifiersByPad.get(padId);
      if (!map) {
        map = new Map<GpButton, boolean>();
        heldModifiersByPad.set(padId, map);
      }
      return map;
    };

    const onButton = (padId: number, button: GpButton, pressed: boolean) => {
      const heldModifiers = getHeldModifiers(padId);
      const { pad, nav } = bindRef.current;
      if (!pressed) {
        if (historyPeek.releaseGamepadButton(padId, button, releasePeekSubtitleHistory)) {
          if (heldModifiers.has(button)) {
            heldModifiers.delete(button);
          }
          stopRepeat(`btn:${padId}:${button}`);
          return;
        }
        if (button === nav.back && lookupPopupBack.onRelease(padId)) {
          return;
        }
        if (
          button === nav.select &&
          southHold.onRelease(padId, (host, action, trigger) => {
            dispatchCardAction(host, action, trigger);
          })
        ) {
          return;
        }
        stopRepeat(`btn:${padId}:${button}`);
        if (heldModifiers.has(button)) {
          const used = heldModifiers.get(button);
          heldModifiers.delete(button);
          if (!used) fireButton(button);
        }
        return;
      }
      if (isGamepadCaptured()) return;
      if (button !== nav.select && southHold.hasPending(padId)) {
        southHold.cancel(padId);
      }
      if (button !== nav.back && lookupPopupBack.hasPending(padId)) {
        lookupPopupBack.cancel(padId);
      }
      hidePhysicalCursor();
      const modifier = PAD_MODIFIERS.find((m) => m !== button && heldModifiers.has(m));
      if (!modifier && PAD_MODIFIERS.includes(button) && modifierInUse(pad, padMode(), button)) {
        heldModifiers.set(button, false);
        return;
      }
      if (modifier) heldModifiers.set(modifier, true);
      const chord = modifier ? `${modifier}+${button}` : button;
      if (
        playerRef.current &&
        !contentOverlayOpen() &&
        cfgRef.current.subHistoryTriggerMode === "hold" &&
        !getSubtitleHistoryUiState().open &&
        padAction(pad, "normal", chord) === "playerSubtitleHistory"
      ) {
        const bpSurface =
          isTenFootPlayerMounted() || (isBigPictureActive() && !desktopUiRef.current);
        const context = readPlayerPadContext(bpSurface);
        const decision = resolvePlayerPadModalRouting({
          button,
          plain: chord === button,
          isDefault: chord === button && isDefaultPadBinding(pad, "normal", chord),
          context,
          navBindings: nav,
        });
        if (
          decision.kind === "passthrough" ||
          decision.kind === "player-chrome"
        ) {
          historyPeek.startGamepadPeek(
            padId,
            modifier ? [modifier, button] : [button],
            () => {
              openSubtitleHistory({
                focus: true,
                mode: "list",
                returnToPassiveOnBack: false,
                peeking: true,
                latched: false,
              });
            },
          );
          return;
        }
      }
      if (playerRef.current && !contentOverlayOpen() && !modifier && button === nav.back) {
        const topScope = getTopPlayerScope();
        if (
          (topScope === "sub-popover" || topScope === "lookup-popup") &&
          lookupPopupBack.onPress({
            padId,
            topScope,
            navActive: isLookupNavActive(),
            mode: cfgRef.current.lookupPopupBackAction,
            onDismissSubPopover: () => {
              maybeDispatchControllerActivity();
              dismissTopPlayerScope();
            },
            onClosePopup: () => {
              maybeDispatchControllerActivity();
              sendLookupCommand("closePopup");
            },
            onExitWordLookup: () => {
              maybeDispatchControllerActivity();
              sendLookupCommand("exit");
            },
          })
        ) {
          return;
        }
      }
      if (!modifier && isBrowseCardActionContext()) {
        if (button === nav.select) {
          const id = isBrowseChordProtectedByNav(button, nav).protected
            ? null
            : padAction(pad, "browse", button);
          const hasGlobalOverride =
            !!id && HOTKEY_MAP[id].scope !== "Player" && HOTKEY_MAP[id].scope !== "Word lookup";
          if (!hasGlobalOverride) {
            const host = findCardActionHost(document.activeElement);
            if (host) {
              southHold.onPress({
                padId,
                host,
                holdAction: cfgRef.current.cardHoldAction,
                continueTapAction: cfgRef.current.continueCardTapAction,
                onCardAction: (targetHost, action, trigger) => {
                  dispatchCardAction(targetHost, action, trigger);
                },
                onImmediateSelect: () => fireButton(button, false, button),
              });
              return;
            }
          }
        } else if (button === "west" && !isSecondaryWestReservedByNav(nav)) {
          const id = padAction(pad, "browse", "west");
          const hasGlobalOverride =
            !!id && HOTKEY_MAP[id].scope !== "Player" && HOTKEY_MAP[id].scope !== "Word lookup";
          if (!hasGlobalOverride) {
            const host = findCardActionHost(document.activeElement);
            if (host) {
              const action = cfgRef.current.cardSecondaryAction;
              if (action !== "off") {
                dispatchCardAction(host, action, "secondary");
              }
              return;
            }
            const activeEl = document.activeElement;
            if (
              activeEl instanceof HTMLElement &&
              activeEl.matches("[data-source-play-button]")
            ) {
              const copyBtn = activeEl
                .closest("[data-source-row]")
                ?.querySelector<HTMLButtonElement>("[data-copy-link-button]");
              if (copyBtn) {
                copyBtn.click();
                return;
              }
            }
          }
        }
      }
      const currentScope = getTopPlayerScope();
      const scopedNavUi =
        playerRef.current &&
        !contentOverlayOpen() &&
        currentScope !== "player-idle" &&
        currentScope !== "lookup-subtitle";
      const repeatable =
        playerRef.current && !contentOverlayOpen() && !scopedNavUi
          ? PLAYER_REPEATABLE.has(button)
          : NAV_REPEATABLE.has(button);
      if (repeatable) startRepeat(`btn:${padId}:${button}`, (r) => fireButton(button, r, chord));
      else fireButton(button, false, chord);
    };

    const getPadAxes = (padId: number): Record<GpAxis, number> => {
      let ax = padAxes.get(padId);
      if (!ax) {
        ax = { lx: 0, ly: 0, rx: 0, ry: 0 };
        padAxes.set(padId, ax);
      }
      return ax;
    };

    const clearStickRepeat = (stickKey: string, repeatKey: string) => {
      if ((stickDir.get(stickKey) ?? null) !== null) {
        stickDir.set(stickKey, null);
      }
      stopRepeat(repeatKey);
    };

    const onAxis = (padId: number, axis: GpAxis, value: number) => {
      const axes = getPadAxes(padId);
      axes[axis] = value;

      const side: "left" | "right" = axis === "lx" || axis === "ly" ? "left" : "right";
      const x = side === "left" ? axes.lx : axes.rx;
      const y = side === "left" ? axes.ly : axes.ry;
      const stickKey = `${padId}:${side}`;
      const repeatKey = `stick:${padId}:${side}`;
      const prevDir = stickDir.get(stickKey) ?? null;
      const dz = cfgRef.current.deadzone;
      const inBp = isBigPictureActive();
      const configuredRole =
        side === "left" ? cfgRef.current.leftStickRole : cfgRef.current.rightStickRole;
      const effRole = effectiveStickRole(side, configuredRole, inBp);

      if (
        !isGamepadCaptured() &&
        Math.hypot(x, y) > Math.max(dz, 0.15) &&
        (effRole !== "off" || (playerRef.current && !contentOverlayOpen()))
      ) {
        hidePhysicalCursor();
      }

      if (playerRef.current && !contentOverlayOpen()) {
        const topScope = getTopPlayerScope();

        if (topScope === "subtitle-history") {
          if (cursorRef.current && effRole === "cursor") {
            clearStickRepeat(stickKey, repeatKey);
            return;
          }
          if (effRole === "scroll") {
            // Yield to gamepad-runner's 60-120fps rAF analog scroll (never fire volume).
            clearStickRepeat(stickKey, repeatKey);
            return;
          }
          if (effRole === "navigate") {
            const dir = resolveDominantStickDir(x, y, dz, prevDir);
            if (dir === prevDir) return;
            stickDir.set(stickKey, dir);
            stopRepeat(repeatKey);
            if (dir) {
              startRepeat(repeatKey, () => {
                if (isGamepadCaptured()) return;
                maybeDispatchControllerActivity();
                latchSubtitleHistory();
                if (isLookupNavActive()) {
                  sendLookupCommand(LOOKUP_DIR_CMD[dir], 1);
                } else if (dir === "up" || dir === "down") {
                  sendSubtitleHistoryCommand(dir === "up" ? "prevLine" : "nextLine");
                }
              });
            }
            return;
          }
          clearStickRepeat(stickKey, repeatKey);
          return;
        }

        if (topScope === "lookup-subtitle") {
          if (!isGamepadCaptured() && Math.hypot(x, y) > Math.max(dz, 0.15)) {
            hidePhysicalCursor();
          }
          if (side === "left") {
            const dir = resolveDominantStickDir(x, y, dz, prevDir);
            if (dir === prevDir) return;
            stickDir.set(stickKey, dir);
            stopRepeat(repeatKey);
            if (dir) {
              startRepeat(repeatKey, () => {
                if (isGamepadCaptured()) return;
                maybeDispatchControllerActivity();
                sendLookupCommand(LOOKUP_DIR_CMD[dir], 1);
              });
            }
            return;
          }
          clearStickRepeat(stickKey, repeatKey);
          return;
        }

        if (
          topScope === "controller-keyboard" ||
          topScope === "sub-popover" ||
          topScope === "modal-dialog" ||
          topScope === "lookup-popup" ||
          topScope === "player-menu"
        ) {
          if (cursorRef.current && effRole === "cursor") {
            clearStickRepeat(stickKey, repeatKey);
            return;
          }
          if (effRole === "scroll") {
            // Yield to gamepad-runner's 60-120fps rAF analog scroll (never fire legacy volume).
            clearStickRepeat(stickKey, repeatKey);
            return;
          }
          if (effRole === "navigate") {
            const dir = resolveDominantStickDir(x, y, dz, prevDir);
            if (dir === prevDir) return;
            stickDir.set(stickKey, dir);
            stopRepeat(repeatKey);
            if (dir) {
              startRepeat(repeatKey, (r) => {
                if (isGamepadCaptured()) return;
                if (topScope === "controller-keyboard") {
                  keyboardNav(dir);
                  return;
                }
                if (topScope === "modal-dialog" && (isTenFootPlayerMounted() || (inBp && !desktopUiRef.current))) {
                  maybeDispatchControllerActivity();
                  if (!keyboardNav(dir)) synthKey(NAV_ARROW[dir]);
                  return;
                }
                markTvKeysModality();
                maybeDispatchControllerActivity();
                if (!keyboardNav(dir)) dispatchTvNav(dir, r);
              });
            }
            return;
          }
          clearStickRepeat(stickKey, repeatKey);
          return;
        }

        if (cursorRef.current && effRole === "cursor") {
          clearStickRepeat(stickKey, repeatKey);
          return;
        }
        if (
          effRole === "scroll" &&
          isSubtitleHistoryAnalogScrollAllowed({
            inPlayer: true,
            historyOpen: getSubtitleHistoryUiState().open,
            topScope,
          })
        ) {
          clearStickRepeat(stickKey, repeatKey);
          return;
        }
        if (side === "left") {
          if (!inBp && configuredRole === "off") {
            clearStickRepeat(stickKey, repeatKey);
            return;
          }
          if (pointerOnLookup() && Math.abs(y) >= Math.abs(x)) {
            clearStickRepeat(stickKey, repeatKey);
            return;
          }
          const dir = resolveDominantStickDir(x, y, dz, prevDir);
          if (dir === prevDir) return;
          stickDir.set(stickKey, dir);
          stopRepeat(repeatKey);
          if (dir) {
            startRepeat(repeatKey, (r) => {
              if (isGamepadCaptured()) return;
              markTvKeysModality();
              maybeDispatchControllerActivity();
              window.dispatchEvent(new Event(POINTER_YIELD_EVENT));
              if (isTenFootPlayerMounted() || (inBp && !desktopUiRef.current)) {
                if (!keyboardNav(dir)) synthKey(NAV_ARROW[dir]);
                return;
              }
              if (!keyboardNav(dir) && topScope === "player-chrome") {
                dispatchTvNav(dir, r);
              }
            });
          }
          return;
        }
        // Right stick inside player when cursor is disabled keeps volume control on Y in player-idle.
        if (topScope === "player-idle" && !cursorRef.current && configuredRole !== "off") {
          const threshold = Math.max(Math.max(0, dz), DIGITAL_STICK_DEADZONE_FLOOR);
          const dir: StickDir | null = Math.abs(y) > threshold ? (y < 0 ? "up" : "down") : null;
          if (dir === prevDir) return;
          stickDir.set(stickKey, dir);
          stopRepeat(repeatKey);
          if (dir) {
            const volumeAction = dir === "up" ? "playerVolumeUp" : "playerVolumeDown";
            startRepeat(repeatKey, (r) => {
              if (isGamepadCaptured()) return;
              maybeDispatchControllerActivity();
              runPadAction(volumeAction, r);
            });
          }
          return;
        }
        clearStickRepeat(stickKey, repeatKey);
        return;
      }

      // Browsing (Desktop or Big Picture, or content overlay open).
      // Only sticks whose effective role is "navigate" may drive focus navigation.
      if (effRole !== "navigate") {
        clearStickRepeat(stickKey, repeatKey);
        return;
      }

      const dir = resolveDominantStickDir(x, y, dz, prevDir);
      if (dir === prevDir) return;
      if (dir) southHold.cancel(padId);
      stickDir.set(stickKey, dir);
      stopRepeat(repeatKey);
      if (dir) {
        startRepeat(repeatKey, (r) => {
          if (isGamepadCaptured()) return;
          if (!keyboardNav(dir)) dispatchTvNav(dir, r);
        });
      }
    };

    const onFocusLoss = () => {
      lookupPopupBack.cancel();
      historyPeek.cancelAll(releasePeekSubtitleHistory);
      if (!backgroundInputRef.current) clearTransientInput();
    };
    const onVisibilityChange = () => {
      lookupPopupBack.cancel();
      if (document.hidden) historyPeek.cancelAll(releasePeekSubtitleHistory);
      if (document.hidden && !backgroundInputRef.current) clearTransientInput();
    };
    const onFocusChanged = () => {
      southHold.cancelIfFocusChanged(document.activeElement);
    };
    window.addEventListener("blur", onFocusLoss);
    document.addEventListener("visibilitychange", onVisibilityChange);
    document.addEventListener("focusin", onFocusChanged, true);
    document.addEventListener("focusout", onFocusChanged, true);

    let unlisten: (() => void) | undefined;
    let stopWebSource: (() => void) | undefined;
    let cancelled = false;

    void invoke("gamepad_set_enabled", { enabled: true }).catch(() => {});

    void listen<GamepadEventPayload>("gamepad://event", (event) => {
      const p = event.payload;
      switch (p.kind) {
        case "connected":
          upsertNativePad({ id: p.id, name: p.name, hid: !!p.hid });
          void seedList();
          break;
        case "disconnected":
          stopPad(p.id);
          resetLiveGamepad(p.id);
          resetTouch(p.id);
          removeNativePad(p.id);
          void seedList();
          break;
        case "touch":
          if (p.touching && !isGamepadCaptured()) hidePhysicalCursor();
          pushTouch(p.x, p.y, p.touching, p.id);
          break;
        case "button":
          setLiveButton(p.button, p.pressed, p.id);
          onButton(p.id, p.button, p.pressed);
          break;
        case "axis":
          setLiveAxis(p.axis, p.value, p.id);
          onAxis(p.id, p.axis, p.value);
          break;
      }
    }).then((raw) => {
      const safe = makeSafeTauriUnlisten(raw);
      if (cancelled) safe();
      else unlisten = safe;
    });

    // Wait for initial native pad list before polling WebView Gamepad API so
    // Windows XInput/PlayStation deduplication never races on startup.
    void seedList().finally(() => {
      if (cancelled) return;
      stopWebSource = startWebGamepadSource({
        onButton: (id, button, isPressed) => {
          setLiveButton(button, isPressed, id);
          onButton(id, button, isPressed);
        },
        onAxis: (id, axis, value) => {
          setLiveAxis(axis, value, id);
          onAxis(id, axis, value);
        },
        onDisconnect: (id) => {
          stopPad(id);
          resetLiveGamepad(id);
          resetTouch(id);
        },
        onPads: (pads) => {
          webPads = pads;
          publishMerged();
        },
        inputAllowed: () => backgroundInputRef.current || document.hasFocus(),
        getNativePads: () => nativePads,
      });
    });

    return () => {
      cancelled = true;
      window.removeEventListener("blur", onFocusLoss);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      document.removeEventListener("focusin", onFocusChanged, true);
      document.removeEventListener("focusout", onFocusChanged, true);
      unsubScope();
      lookupPopupBack.cancel();
      southHold.cancel();
      stopAll();
      padAxes.clear();
      stickDir.clear();
      heldModifiersByPad.clear();
      stopWebSource?.();
      webPads = [];
      resetLiveGamepad();
      resetTouch();
      unlisten?.();
      showPhysicalCursor();
      void invoke("gamepad_set_enabled", { enabled: false }).catch(() => {});
    };
  }, [enabled]);
}
