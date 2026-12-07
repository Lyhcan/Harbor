import type { GpAxis, GpButton } from "./protocol";

export type NavAction =
  | "up"
  | "down"
  | "left"
  | "right"
  | "select"
  | "back"
  | "home"
  | "prevTab"
  | "nextTab"
  | "options";
export type PlayerKey = { key: string; code: string };

export const NAV_BUTTON: Partial<Record<GpButton, NavAction>> = {
  dup: "up",
  ddown: "down",
  dleft: "left",
  dright: "right",
  south: "select",
  east: "back",
  back: "home",
  guide: "home",
  lb: "prevTab",
  rb: "nextTab",
  north: "options",
};

export const NAV_REPEATABLE = new Set<GpButton>(["dup", "ddown", "dleft", "dright"]);

export const NAV_AXIS: Partial<Record<GpAxis, { neg: NavAction; pos: NavAction }>> = {
  lx: { neg: "left", pos: "right" },
  ly: { neg: "up", pos: "down" },
};

const ARROW_LEFT: PlayerKey = { key: "ArrowLeft", code: "ArrowLeft" };
const ARROW_RIGHT: PlayerKey = { key: "ArrowRight", code: "ArrowRight" };
const ARROW_UP: PlayerKey = { key: "ArrowUp", code: "ArrowUp" };
const ARROW_DOWN: PlayerKey = { key: "ArrowDown", code: "ArrowDown" };

/** The arrow key for each direction, for surfaces that move on arrow keys. */
export const NAV_ARROW: Record<"up" | "down" | "left" | "right", PlayerKey> = {
  up: ARROW_UP,
  down: ARROW_DOWN,
  left: ARROW_LEFT,
  right: ARROW_RIGHT,
};

export const PLAYER_REPEATABLE = new Set<GpButton>(["dleft", "dright", "dup", "ddown"]);
