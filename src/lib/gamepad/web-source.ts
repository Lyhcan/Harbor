import type { GamepadInfo, GpAxis, GpButton } from "./protocol";

const STANDARD_BUTTONS: (GpButton | null)[] = [
  "south",
  "east",
  "west",
  "north",
  "lb",
  "rb",
  "lt",
  "rt",
  "back",
  "start",
  "lstick",
  "rstick",
  "dup",
  "ddown",
  "dleft",
  "dright",
  "guide",
];

const STANDARD_AXES: (GpAxis | null)[] = ["lx", "ly", "rx", "ry"];

const PRESS_THRESHOLD = 0.5;
const WEB_ID_BASE = 1000;

function isWindows(): boolean {
  return typeof navigator !== "undefined" && /Windows/i.test(navigator.userAgent);
}

const MICROSOFT_VENDOR = "045e";
const SONY_VENDOR = "054c";
const NINTENDO_VENDOR = "057e";
// DualSense, DualSense Edge, DualShock 4 v1 and v2, and the DualShock 4 USB
// wireless adapter: the pads Harbor reads itself (gamepad/playstation.rs).
const PLAYSTATION_PRODUCTS = ["0ce6", "0df2", "05c4", "09cc", "0ba0"];

export function isPlayStationPad(id: string): boolean {
  const s = id.toLowerCase();
  return (
    s.includes(`vendor: ${SONY_VENDOR}`) &&
    PLAYSTATION_PRODUCTS.some((p) => s.includes(`product: ${p}`))
  );
}

export function isNintendoPad(id: string): boolean {
  const s = id.toLowerCase();
  return (
    s.includes(`vendor: ${NINTENDO_VENDOR}`) ||
    /\bnintendo\b|\bpro controller\b|\bjoy-con\b/i.test(id)
  );
}

export function isExplicitXinputPad(id: string): boolean {
  const s = id.toLowerCase();
  return s.includes("xinput") || s.includes(MICROSOFT_VENDOR) || /\bxbox\b/i.test(id);
}

const AUDIO_DEVICE = /headset|headphone|audio|cloud|\bmic\b/i;
const NON_GAMEPAD_VENDORS = ["0951", "03f0"];

export type GamepadShape = {
  id: string;
  mapping: string;
  buttons: readonly unknown[];
  axes: readonly number[];
};

export function isLikelyGamepad(pad: GamepadShape): boolean {
  const id = pad.id.toLowerCase();
  if (AUDIO_DEVICE.test(id)) return false;
  if (NON_GAMEPAD_VENDORS.some((vendor) => id.includes(`vendor: ${vendor}`))) return false;
  if (pad.mapping === "standard") return true;
  return pad.buttons.length >= 8 && pad.axes.length >= 2;
}

/**
 * Selects indices in `webPads` that are already driven by Harbor's native Rust
 * backend (gilrs XInput or direct Sony HID), preventing double-firing on Windows
 * including 3rd-party XInput pads whose Chromium WGI id lacks "xinput"/"045e".
 */
export function selectSkippedWebPadIndices(
  webPads: readonly GamepadShape[],
  nativePads: readonly GamepadInfo[],
): Set<number> {
  const skipped = new Set<number>();
  const hasNativeHid = nativePads.some((p) => p.hid);
  let xinputBudget = nativePads.filter((p) => !p.hid).length;

  for (let i = 0; i < webPads.length; i++) {
    const pad = webPads[i];
    if (isExplicitXinputPad(pad.id)) {
      skipped.add(i);
      if (xinputBudget > 0) xinputBudget--;
      continue;
    }
    if (hasNativeHid && isPlayStationPad(pad.id)) {
      skipped.add(i);
    }
  }

  for (let i = 0; i < webPads.length && xinputBudget > 0; i++) {
    if (skipped.has(i)) continue;
    const pad = webPads[i];
    if (pad.mapping === "standard" && !isPlayStationPad(pad.id) && !isNintendoPad(pad.id)) {
      skipped.add(i);
      xinputBudget--;
    }
  }

  return skipped;
}

export type WebGamepadHandlers = {
  onButton: (id: number, button: GpButton, pressed: boolean) => void;
  onAxis: (id: number, axis: GpAxis, value: number) => void;
  onDisconnect?: (id: number) => void;
  onPads: (pads: GamepadInfo[]) => void;
  /** Gate input dispatch (e.g. on window focus loss). Defaults to always allowed. */
  inputAllowed?: () => boolean;
  /** Native pads currently held by Rust (gilrs + HID) for deduplication. */
  getNativePads?: () => readonly GamepadInfo[];
  /** Extra skip predicate for custom callers/tests. */
  skip?: (pad: Gamepad) => boolean;
};

export function startWebGamepadSource(h: WebGamepadHandlers): () => void {
  if (!isWindows()) return () => {};
  if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") {
    return () => {};
  }

  const pressed = new Map<string, boolean>();
  const axisValue = new Map<string, number>();
  const activeIndices = new Set<number>();
  const inputAllowed = h.inputAllowed ?? (() => true);
  let wasAllowed = inputAllowed();
  let padSignature = "";
  let raf = 0;
  let stopped = false;
  let polling = false;

  const readPads = (): (Gamepad | null)[] => {
    try {
      return navigator.getGamepads();
    } catch {
      return [];
    }
  };

  const releasePadState = (padIndex: number, notifyDisconnect: boolean) => {
    const webId = WEB_ID_BASE + padIndex;
    const prefix = `${padIndex}:`;
    for (const [key, down] of [...pressed.entries()]) {
      if (!key.startsWith(prefix)) continue;
      if (down) h.onButton(webId, key.slice(prefix.length) as GpButton, false);
      pressed.delete(key);
    }
    for (const [key, val] of [...axisValue.entries()]) {
      if (!key.startsWith(prefix)) continue;
      if (val !== 0) h.onAxis(webId, key.slice(prefix.length) as GpAxis, 0);
      axisValue.delete(key);
    }
    if (notifyDisconnect) h.onDisconnect?.(webId);
  };

  const poll = () => {
    if (stopped) return;
    const list = readPads();

    const candidates: Gamepad[] = [];
    const connectedIndices = new Set<number>();
    for (const pad of list) {
      if (!pad || !pad.connected || !isLikelyGamepad(pad)) continue;
      candidates.push(pad);
      connectedIndices.add(pad.index);
    }

    const nativeList = h.getNativePads?.() ?? [];
    const skippedPos = selectSkippedWebPadIndices(candidates, nativeList);

    const active: GamepadInfo[] = [];
    const nextActiveIndices = new Set<number>();
    let skipped = false;
    const allowed = inputAllowed();

    candidates.forEach((pad, pos) => {
      const isSkipped = skippedPos.has(pos) || !!h.skip?.(pad);
      if (isSkipped) {
        skipped = true;
        if (activeIndices.has(pad.index)) {
          releasePadState(pad.index, false);
        }
        return;
      }

      const webId = WEB_ID_BASE + pad.index;
      nextActiveIndices.add(pad.index);
      active.push({ id: webId, name: pad.id });

      if (!allowed) {
        if (wasAllowed) releasePadState(pad.index, false);
        return;
      }

      pad.buttons.forEach((btn, i) => {
        const name = STANDARD_BUTTONS[i];
        if (!name) return;
        const key = `${pad.index}:${name}`;
        const down = btn.pressed || btn.value >= PRESS_THRESHOLD;
        if ((pressed.get(key) ?? false) === down) return;
        pressed.set(key, down);
        h.onButton(webId, name, down);
      });

      pad.axes.forEach((value, i) => {
        const name = STANDARD_AXES[i];
        if (!name) return;
        const key = `${pad.index}:${name}`;
        if ((axisValue.get(key) ?? 0) === value) return;
        axisValue.set(key, value);
        h.onAxis(webId, name, value);
      });
    });

    for (const idx of activeIndices) {
      if (!connectedIndices.has(idx)) {
        releasePadState(idx, true);
      }
    }

    activeIndices.clear();
    for (const idx of nextActiveIndices) activeIndices.add(idx);
    wasAllowed = allowed;

    const signature = active.map((p) => `${p.id}:${p.name}`).join("|");
    if (signature !== padSignature) {
      padSignature = signature;
      h.onPads(active);
    }
    polling = active.length > 0 || skipped;
    if (polling) raf = requestAnimationFrame(poll);
  };

  const start = () => {
    if (stopped || polling) return;
    polling = true;
    raf = requestAnimationFrame(poll);
  };

  const onDisconnected = (e: Event) => {
    const pad = (e as GamepadEvent).gamepad;
    if (pad && activeIndices.has(pad.index)) {
      activeIndices.delete(pad.index);
      releasePadState(pad.index, true);
    }
    if (!stopped) poll();
  };

  window.addEventListener("gamepadconnected", start);
  window.addEventListener("gamepaddisconnected", onDisconnected);
  start();
  return () => {
    stopped = true;
    polling = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("gamepadconnected", start);
    window.removeEventListener("gamepaddisconnected", onDisconnected);
    for (const idx of [...activeIndices]) {
      releasePadState(idx, false);
    }
    activeIndices.clear();
  };
}
