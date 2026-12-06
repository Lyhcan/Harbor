import { useSyncExternalStore } from "react";
import type { GpAxis, GpButton } from "./protocol";

export type LiveGamepad = {
  buttons: Partial<Record<GpButton, boolean>>;
  axes: Record<GpAxis, number>;
  seq: number;
};

type PadLiveState = {
  buttons: Partial<Record<GpButton, boolean>>;
  axes: Record<GpAxis, number>;
};

const ZERO_AXES: Record<GpAxis, number> = { lx: 0, ly: 0, rx: 0, ry: 0 };
const EMPTY: LiveGamepad = { buttons: {}, axes: ZERO_AXES, seq: 0 };

const pads = new Map<number, PadLiveState>();
let state: LiveGamepad = EMPTY;
const listeners = new Set<() => void>();

function emit(): void {
  for (const l of listeners) l();
}

function getOrCreatePad(padId: number): PadLiveState {
  let pad = pads.get(padId);
  if (!pad) {
    pad = { buttons: {}, axes: { lx: 0, ly: 0, rx: 0, ry: 0 } };
    pads.set(padId, pad);
  }
  return pad;
}

function buttonsEqual(
  a: Partial<Record<GpButton, boolean>>,
  b: Partial<Record<GpButton, boolean>>,
): boolean {
  const keysA = Object.keys(a) as GpButton[];
  const keysB = Object.keys(b) as GpButton[];
  for (const k of keysA) if (!!a[k] !== !!b[k]) return false;
  for (const k of keysB) if (!!a[k] !== !!b[k]) return false;
  return true;
}

function mergeButtons(): Partial<Record<GpButton, boolean>> {
  const merged: Partial<Record<GpButton, boolean>> = {};
  for (const pad of pads.values()) {
    for (const [btn, down] of Object.entries(pad.buttons) as Array<[GpButton, boolean]>) {
      if (down) merged[btn] = true;
    }
  }
  return merged;
}

function mergeStickPair(
  xKey: "lx" | "rx",
  yKey: "ly" | "ry",
): [number, number] {
  let bestX = 0;
  let bestY = 0;
  let bestMag = 0;
  for (const pad of pads.values()) {
    const x = pad.axes[xKey];
    const y = pad.axes[yKey];
    const mag = Math.hypot(x, y);
    if (mag > bestMag) {
      bestMag = mag;
      bestX = x;
      bestY = y;
    }
  }
  return [bestX, bestY];
}

function mergeAxes(): Record<GpAxis, number> {
  const [lx, ly] = mergeStickPair("lx", "ly");
  const [rx, ry] = mergeStickPair("rx", "ry");
  return { lx, ly, rx, ry };
}

function recomputeAndEmit(forceButtonsRef = false): void {
  const nextButtons = mergeButtons();
  const nextAxes = mergeAxes();
  const buttons =
    !forceButtonsRef && buttonsEqual(state.buttons, nextButtons) ? state.buttons : nextButtons;
  const axesUnchanged =
    state.axes.lx === nextAxes.lx &&
    state.axes.ly === nextAxes.ly &&
    state.axes.rx === nextAxes.rx &&
    state.axes.ry === nextAxes.ry;
  if (buttons === state.buttons && axesUnchanged) return;
  state = {
    buttons,
    axes: axesUnchanged ? state.axes : nextAxes,
    seq: state.seq + 1,
  };
  emit();
}

export function setLiveButton(button: GpButton, pressed: boolean, padId = 0): void {
  const pad = getOrCreatePad(padId);
  if (!!pad.buttons[button] === pressed) return;
  if (pressed) pad.buttons[button] = true;
  else delete pad.buttons[button];
  recomputeAndEmit();
}

export function setLiveAxis(axis: GpAxis, value: number, padId = 0): void {
  const pad = getOrCreatePad(padId);
  const v = Math.max(-1, Math.min(1, value));
  const prev = pad.axes[axis];
  // Always allow returning cleanly to exact 0.0 so deadzone 0% never leaves
  // residual < 0.004 drift latched.
  if (!(v === 0 && prev !== 0) && Math.abs(prev - v) < 0.004) return;
  pad.axes[axis] = v;
  recomputeAndEmit();
}

export function resetLiveGamepad(padId?: number): void {
  if (padId !== undefined) {
    if (!pads.delete(padId)) return;
    if (pads.size === 0) {
      if (state === EMPTY) return;
      state = { buttons: {}, axes: ZERO_AXES, seq: state.seq + 1 };
      emit();
      return;
    }
    recomputeAndEmit();
    return;
  }
  pads.clear();
  if (state === EMPTY) return;
  state = { buttons: {}, axes: ZERO_AXES, seq: state.seq + 1 };
  emit();
}

export function subscribeLive(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function liveButtons(): LiveGamepad["buttons"] {
  return state.buttons;
}

export function liveAxes(): LiveGamepad["axes"] {
  return state.axes;
}

export function useLiveButtons(): LiveGamepad["buttons"] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state.buttons,
    () => EMPTY.buttons,
  );
}

export function useLiveGamepad(): LiveGamepad {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}
