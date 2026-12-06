export type ControllerStickRole = "scroll" | "navigate" | "cursor" | "off";
export type StickDir = "up" | "down" | "left" | "right";
export type AnalogScrollAxis = "x" | "y";

export const CONTROLLER_DEADZONE_MIN = 0;
export const CONTROLLER_DEADZONE_MAX = 0.6;
export const DEFAULT_CONTROLLER_DEADZONE = 0.35;
export const DIGITAL_STICK_DEADZONE_FLOOR = 0.005;

export const CONTROLLER_SCROLL_SPEED_MIN = 200;
export const CONTROLLER_SCROLL_SPEED_MAX = 2400;
export const DEFAULT_CONTROLLER_SCROLL_SPEED = 1000;

export const CONTROLLER_SCROLL_CURVE_MIN = 1.0;
export const CONTROLLER_SCROLL_CURVE_MAX = 3.0;
export const DEFAULT_CONTROLLER_SCROLL_CURVE = 1.6;

export const CONTROLLER_CURSOR_SPEED_MIN = 300;
export const CONTROLLER_CURSOR_SPEED_MAX = 2000;
export const DEFAULT_CONTROLLER_CURSOR_SPEED = 900;

export const DEFAULT_CONTROLLER_LEFT_STICK_ROLE: ControllerStickRole = "scroll";
export const DEFAULT_CONTROLLER_RIGHT_STICK_ROLE: ControllerStickRole = "cursor";

const STICK_ROLES: ReadonlySet<string> = new Set(["scroll", "navigate", "cursor", "off"]);
const DOMINANT_SWITCH_RATIO = 1.15;

export function sanitizeControllerStickRole(
  value: unknown,
  fallback: ControllerStickRole,
): ControllerStickRole {
  return typeof value === "string" && STICK_ROLES.has(value)
    ? (value as ControllerStickRole)
    : fallback;
}

export function sanitizeControllerDeadzone(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_CONTROLLER_DEADZONE;
  const clamped = Math.min(CONTROLLER_DEADZONE_MAX, Math.max(CONTROLLER_DEADZONE_MIN, value));
  return Math.round(clamped * 100) / 100;
}

export function sanitizeControllerScrollSpeed(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_CONTROLLER_SCROLL_SPEED;
  }
  const clamped = Math.min(
    CONTROLLER_SCROLL_SPEED_MAX,
    Math.max(CONTROLLER_SCROLL_SPEED_MIN, value),
  );
  return Math.round(clamped / 50) * 50;
}

export function sanitizeControllerScrollCurve(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_CONTROLLER_SCROLL_CURVE;
  }
  const clamped = Math.min(
    CONTROLLER_SCROLL_CURVE_MAX,
    Math.max(CONTROLLER_SCROLL_CURVE_MIN, value),
  );
  return Math.round(clamped * 10) / 10;
}

export function sanitizeControllerCursorSpeed(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_CONTROLLER_CURSOR_SPEED;
  }
  const clamped = Math.min(
    CONTROLLER_CURSOR_SPEED_MAX,
    Math.max(CONTROLLER_CURSOR_SPEED_MIN, value),
  );
  return Math.round(clamped);
}

/**
 * Big Picture uses a ten-foot focus grid with no free page scrollbar, so a left
 * stick configured as "scroll" automatically acts as "navigate" there.
 */
export function effectiveStickRole(
  side: "left" | "right",
  role: ControllerStickRole,
  inBigPicture: boolean,
): ControllerStickRole {
  if (inBigPicture && side === "left" && role === "scroll") return "navigate";
  return role;
}

/**
 * Resolves a discrete navigation direction using radial magnitude + dominant-axis
 * lock (with mild hysteresis when already locked to an axis), preventing diagonal
 * thumb tilt from spilling into the sidebar or orthogonal rows.
 */
export function resolveDominantStickDir(
  x: number,
  y: number,
  deadzone: number,
  prevDir: StickDir | null = null,
): StickDir | null {
  const mag = Math.hypot(x, y);
  const threshold = Math.max(Math.max(0, deadzone), DIGITAL_STICK_DEADZONE_FLOOR);
  if (mag <= threshold) return null;

  const ax = Math.abs(x);
  const ay = Math.abs(y);

  let horizontal: boolean;
  if (prevDir === "left" || prevDir === "right") {
    horizontal = !(ay > ax * DOMINANT_SWITCH_RATIO);
  } else if (prevDir === "up" || prevDir === "down") {
    horizontal = ax > ay * DOMINANT_SWITCH_RATIO;
  } else {
    horizontal = ax > ay;
  }

  if (horizontal) return x < 0 ? "left" : "right";
  return y < 0 ? "up" : "down";
}

export function resolveAnalogScrollAxis(
  x: number,
  y: number,
  deadzone: number,
  prevAxis: AnalogScrollAxis | null = null,
): { axis: AnalogScrollAxis | null; raw: number } {
  const dz = Math.max(0, Math.min(0.95, deadzone));
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  if (Math.hypot(x, y) <= dz || Math.max(ax, ay) <= dz) {
    return { axis: null, raw: 0 };
  }

  let axis: AnalogScrollAxis;
  if (prevAxis === "y") {
    axis = ax > ay * 1.5 && ax > dz ? "x" : "y";
  } else if (prevAxis === "x") {
    axis = ay > ax * 1.35 && ay > dz ? "y" : "x";
  } else {
    axis = ax > ay * 1.25 && ax > dz ? "x" : ay > dz ? "y" : "x";
  }

  return { axis, raw: axis === "x" ? x : y };
}

export function computeAnalogScrollVelocity(
  rawAxis: number,
  deadzone: number,
  maxSpeedPxPerSec: number,
  curve: number,
): number {
  const abs = Math.abs(rawAxis);
  const dz = Math.max(0, Math.min(0.95, deadzone));
  if (abs <= dz) return 0;
  const normalized = Math.min(1, (abs - dz) / (1 - dz));
  const curved = Math.pow(normalized, Math.max(1, curve));
  return Math.sign(rawAxis) * curved * maxSpeedPxPerSec;
}

export function stepSubpixelScroll(
  remainder: number,
  velocityPxPerSec: number,
  dtSec: number,
): { deltaPx: number; nextRemainder: number } {
  if (velocityPxPerSec === 0 || dtSec <= 0) {
    return { deltaPx: 0, nextRemainder: 0 };
  }
  const base =
    remainder !== 0 && Math.sign(remainder) !== Math.sign(velocityPxPerSec) ? 0 : remainder;
  const total = base + velocityPxPerSec * dtSec;
  const truncated = Math.trunc(total);
  const deltaPx = truncated === 0 ? 0 : truncated;
  return { deltaPx, nextRemainder: total - deltaPx };
}

export function computeAnalogCursorVector(
  x: number,
  y: number,
  deadzone: number,
): { x: number; y: number } {
  const mag = Math.hypot(x, y);
  const dz = Math.max(0, Math.min(0.95, deadzone));
  if (mag <= dz || mag === 0) return { x: 0, y: 0 };
  const scaled = Math.min(1, (mag - dz) / (1 - dz));
  return { x: (x / mag) * scaled, y: (y / mag) * scaled };
}
