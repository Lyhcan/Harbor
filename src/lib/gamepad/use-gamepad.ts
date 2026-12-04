import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { makeSafeTauriUnlisten } from "@/lib/tauri-unlisten";
import { useSettings } from "@/lib/settings";
import { useView } from "@/lib/view";
import { dispatchTvNav } from "@/lib/keyboard-navigation";
import { isBigPictureActive } from "@/lib/big-picture";
import { HOTKEY_MAP } from "@/lib/hotkeys";
import {
  LOOKUP_ACTIONS,
  isLookupNavActive,
  isLookupPopupOpen,
  sendLookupCommand,
  type LookupCommand,
} from "@/lib/player/lookup-nav";
import {
  PAD_MODIFIERS,
  isDefaultPadBinding,
  modifierInUse,
  padAction,
  type PadMode,
} from "./bindings";
import { runPadAction } from "./dispatch";
import { POINTER_YIELD_EVENT, pointerOnLookup, pointerShown } from "./pointer-target";
import { readPlayerPadContext, resolvePlayerPadModalRouting } from "./routing";
import { isGamepadCaptured } from "./capture";
import { publishGamepads } from "./store";
import { resetLiveGamepad, setLiveAxis, setLiveButton } from "./live";
import { pushTouch, resetTouch } from "./touchpad";
import { isPlayStationPad, startWebGamepadSource } from "./web-source";
import type { GamepadEventPayload, GamepadInfo, GpAxis, GpButton } from "./protocol";
import {
  NAV_ARROW,
  NAV_AXIS,
  NAV_BUTTON,
  NAV_REPEATABLE,
  PLAYER_AXIS,
  PLAYER_BUTTON,
  PLAYER_REPEATABLE,
  type PlayerKey,
} from "./mapping";

const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const CONTROLLER_ACTIVITY = "harbor:controller-activity";
const DPAD = new Set<GpButton>(["dup", "ddown", "dleft", "dright"]);

function controlsUp(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.hasAttribute("data-player-chrome-visible")
  );
}

function synthKey({ key, code }: PlayerKey): void {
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

function seedList(): void {
  void invoke<GamepadInfo[]>("gamepad_list")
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
  });
  cfgRef.current = {
    deadzone: settings.controllerDeadzone,
    repeatMs: settings.controllerRepeatMs,
    initialDelayMs: settings.controllerInitialDelayMs,
  };

  const playerRef = useRef(!!player);
  playerRef.current = !!player;
  const desktopUiRef = useRef(settings.bigPicturePlayerUi === "desktop");
  desktopUiRef.current = settings.bigPicturePlayerUi === "desktop";
  const cursorRef = useRef(settings.controllerCursorEnabled);
  cursorRef.current = settings.controllerCursorEnabled;

  const bindRef = useRef({ pad: settings.gamepadHotkeys ?? {}, keys: settings.hotkeys ?? {} });
  bindRef.current = { pad: settings.gamepadHotkeys ?? {}, keys: settings.hotkeys ?? {} };

  const backgroundInputRef = useRef(backgroundInput);
  backgroundInputRef.current = backgroundInput;

  useEffect(() => {
    if (!isTauri || !enabled) return;

    const repeats = new Map<string, { delay: number | null; interval: number | null }>();
    const axisDir = new Map<GpAxis, "neg" | "pos" | null>();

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

    const contentOverlayOpen = () =>
      !!document.querySelector("[data-harbor-context-layer],[data-harbor-image-viewer]");
    const lookupMode = () => playerRef.current && isLookupNavActive();
    const padMode = (): PadMode => (lookupMode() ? "lookup" : "normal");

    // `chord` is the button, or "modifier+button" while a shoulder or trigger
    // that some binding combines with is held.
    const fireButton = (button: GpButton, repeat = false, chord: string = button) => {
      if (isGamepadCaptured()) return;
      const { pad, keys } = bindRef.current;
      const plain = chord === button;
      if (playerRef.current && !contentOverlayOpen()) {
        if (lookupMode()) {
          const id = padAction(pad, "lookup", chord);
          const cmd = id && LOOKUP_ACTIONS.find(([a]) => a === id)?.[1];
          if (cmd) {
            window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
            sendLookupCommand(cmd);
            return;
          }
        } else if (isLookupPopupOpen() && padAction(pad, "lookup", chord) === "lookupExit") {
          // A popup opened with the pointer closes with the same button.
          sendLookupCommand("exit");
          return;
        }
        // While the pointer is on screen A is its click, as the mouse button
        // (gamepad-runner); the left stick hides it to hand A back.
        if (plain && button === "south" && !lookupMode() && pointerShown()) return;
        const id = padAction(pad, "normal", chord);
        const isDefault = plain && isDefaultPadBinding(pad, "normal", chord);
        const modalDecision = resolvePlayerPadModalRouting({
          button,
          plain,
          isDefault,
          context: readPlayerPadContext(isBigPictureActive() && !desktopUiRef.current),
        });
        if (modalDecision.kind === "bp-dialog-arrow") {
          window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
          synthKey(NAV_ARROW[modalDecision.dir]);
          return;
        }
        if (modalDecision.kind === "bp-dialog-select") {
          window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
          synthKey({ key: "Enter", code: "Enter" });
          return;
        }
        if (modalDecision.kind === "bp-dialog-back") {
          window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
          synthKey({ key: "Escape", code: "Escape" });
          return;
        }
        if (modalDecision.kind === "block") {
          return;
        }
        // The on-screen keyboard still takes the D-pad.
        const dir = NAV_BUTTON[button];
        if (plain && DPAD.has(button) && dir && keyboardNav(dir)) return;
        // A button the user bound acts like a keyboard hotkey: it does its
        // job without bringing up the controls. So does the D-pad always, as
        // the arrow keys do.
        if (!DPAD.has(button) && (!id || isDefault)) {
          window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
        }
        // With the controls up, A presses the focused control unless it was
        // rebound. The D-pad never moves around them; the left stick does.
        const navigates = button === "south" && (!id || isDefault);
        if (
          !(
            plain &&
            !lookupMode() &&
            (controlsUp() || modalDecision.allowPromptSelect) &&
            navigates
          )
        ) {
          if (!id || HOTKEY_MAP[id].scope === "Word lookup") return;
          // Untouched defaults still press the key they always pressed, so
          // menus that listen for Escape or Space behave exactly as before.
          // The D-pad runs its action directly, so the arrow keys it used to
          // press cannot move around the controls.
          const legacy = isDefault && !DPAD.has(button) ? PLAYER_BUTTON[button] : undefined;
          if (legacy) synthKey(legacy);
          else runPadAction(id, keys, repeat);
          return;
        }
      } else {
        const id = padAction(pad, "normal", chord);
        if (id && HOTKEY_MAP[id].scope !== "Player" && HOTKEY_MAP[id].scope !== "Word lookup") {
          runPadAction(id, keys, repeat);
          return;
        }
        if (!plain) return;
      }
      const nav = NAV_BUTTON[button];
      if (nav && !keyboardNav(nav)) {
        dispatchTvNav(nav, repeat);
        document.activeElement?.dispatchEvent(
          new CustomEvent("harbor-controller-focus", { bubbles: true }),
        );
      }
    };

    // While picking a word the sticks move between words and scroll the popup.
    const LOOKUP_AXIS: Partial<Record<GpAxis, { neg: LookupCommand; pos: LookupCommand }>> = {
      lx: { neg: "prevWord", pos: "nextWord" },
      ly: { neg: "prevLine", pos: "nextLine" },
      ry: { neg: "scrollUp", pos: "scrollDown" },
    };

    const fireAxis = (axis: GpAxis, dir: "neg" | "pos", repeat = false) => {
      if (isGamepadCaptured()) return;
      const lookupAxis = lookupMode() ? LOOKUP_AXIS[axis] : undefined;
      if (lookupAxis) {
        window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
        sendLookupCommand(lookupAxis[dir], axis === "ry" ? 0.5 : 1);
        return;
      }
      if (playerRef.current && !contentOverlayOpen()) {
        // The left stick scrolls the popup under the pointer instead.
        if (axis === "ly" && pointerOnLookup()) return;
        window.dispatchEvent(new Event(CONTROLLER_ACTIVITY));
        // Moving around the controls starts from the focused one, not from
        // where the pointer last was, and A then presses it.
        if (axis === "lx" || axis === "ly") window.dispatchEvent(new Event(POINTER_YIELD_EVENT));
        // Big Picture's own player chrome moves on the arrow keys, which the
        // D-pad used to press there.
        const arrow =
          isBigPictureActive() && !desktopUiRef.current ? NAV_AXIS[axis]?.[dir] : undefined;
        if (arrow && (axis === "lx" || axis === "ly")) {
          if (!keyboardNav(arrow)) synthKey(NAV_ARROW[arrow as keyof typeof NAV_ARROW]);
          return;
        }
        if (!axisNavigates(axis)) {
          const key = PLAYER_AXIS[axis]?.[dir];
          if (key) synthKey(key);
          return;
        }
      }
      const nav = NAV_AXIS[axis]?.[dir];
      // In the player the left stick is what moves around the on-screen
      // keyboard, since the D-pad keeps its actions there.
      if (nav && !(playerRef.current && keyboardNav(nav))) dispatchTvNav(nav, repeat);
    };

    // A shoulder or trigger that a binding combines with waits for its
    // release: alone it does its own job then, held with another button it
    // forms the chord. One no binding combines with acts on press, as before.
    const heldModifiers = new Map<GpButton, boolean>();

    const onButton = (button: GpButton, pressed: boolean) => {
      if (!pressed) {
        stopRepeat(`btn:${button}`);
        if (heldModifiers.has(button)) {
          const used = heldModifiers.get(button);
          heldModifiers.delete(button);
          if (!used) fireButton(button);
        }
        return;
      }
      if (isGamepadCaptured()) return;
      const { pad } = bindRef.current;
      const modifier = PAD_MODIFIERS.find((m) => m !== button && heldModifiers.has(m));
      if (!modifier && PAD_MODIFIERS.includes(button) && modifierInUse(pad, padMode(), button)) {
        heldModifiers.set(button, false);
        return;
      }
      if (modifier) heldModifiers.set(modifier, true);
      const chord = modifier ? `${modifier}+${button}` : button;
      const repeatable =
        playerRef.current && !contentOverlayOpen()
          ? PLAYER_REPEATABLE.has(button)
          : NAV_REPEATABLE.has(button);
      if (repeatable) startRepeat(`btn:${button}`, (r) => fireButton(button, r, chord));
      else fireButton(button, false, chord);
    };

    const axisNavigates = (axis: GpAxis) =>
      !playerRef.current ||
      contentOverlayOpen() ||
      (controlsUp() && !!NAV_AXIS[axis] && axis !== "ry");
    // In the player the left stick also brings the hidden controls up, since
    // it is what moves around them.
    const axisWakes = (axis: GpAxis) => playerRef.current && (axis === "lx" || axis === "ly");

    // In the player the right stick is only the pointer, when there is one.
    const pointerAxis = (axis: GpAxis) =>
      playerRef.current && cursorRef.current && (axis === "rx" || axis === "ry");

    const onAxis = (axis: GpAxis, value: number) => {
      const mapped =
        (lookupMode() ? LOOKUP_AXIS[axis] : undefined) ??
        (pointerAxis(axis)
          ? undefined
          : axisNavigates(axis) || axisWakes(axis)
            ? NAV_AXIS[axis]
            : PLAYER_AXIS[axis]);
      const dz = Math.max(0.05, cfgRef.current.deadzone);
      const dir: "neg" | "pos" | null = !mapped
        ? null
        : value <= -dz
          ? "neg"
          : value >= dz
            ? "pos"
            : null;
      if ((axisDir.get(axis) ?? null) === dir) return;
      axisDir.set(axis, dir);
      stopRepeat(`axis:${axis}`);
      if (dir) startRepeat(`axis:${axis}`, (r) => fireAxis(axis, dir, r));
    };

    let unlisten: (() => void) | undefined;
    let cancelled = false;

    void invoke("gamepad_set_enabled", { enabled: true }).catch(() => {});
    seedList();

    void listen<GamepadEventPayload>("gamepad://event", (event) => {
      const p = event.payload;
      switch (p.kind) {
        case "connected":
          seedList();
          break;
        case "disconnected":
          resetLiveGamepad();
          resetTouch();
          seedList();
          break;
        case "touch":
          pushTouch(p.x, p.y, p.touching);
          break;
        case "button":
          setLiveButton(p.button, p.pressed);
          onButton(p.button, p.pressed);
          break;
        case "axis":
          setLiveAxis(p.axis, p.value);
          onAxis(p.axis, p.value);
          break;
      }
    }).then((raw) => {
      const safe = makeSafeTauriUnlisten(raw);
      if (cancelled) safe();
      else unlisten = safe;
    });

    const stopWebSource = startWebGamepadSource({
      onButton: (button, isPressed) => {
        setLiveButton(button, isPressed);
        onButton(button, isPressed);
      },
      onAxis: (axis, value) => {
        setLiveAxis(axis, value);
        onAxis(axis, value);
      },
      onPads: (pads) => {
        webPads = pads;
        publishMerged();
      },
      inputAllowed: () => backgroundInputRef.current || document.hasFocus(),
      // A PlayStation pad Harbor reads itself (gamepad/playstation.rs)
      // would otherwise press every button twice.
      skip: (pad) => nativePads.some((p) => p.hid) && isPlayStationPad(pad.id),
    });

    return () => {
      cancelled = true;
      stopAll();
      heldModifiers.clear();
      stopWebSource();
      axisDir.clear();
      webPads = [];
      resetLiveGamepad();
      unlisten?.();
      void invoke("gamepad_set_enabled", { enabled: false }).catch(() => {});
    };
  }, [enabled]);
}
