export type SubLookupEdgePrevLanding = "last" | "first";
export type SubHistoryLayout = "right" | "left" | "above" | "corner";
export type SubHistoryCorner = "top-right" | "top-left" | "bottom-right" | "bottom-left";
export type SubHistoryScope = "spoken" | "full";
export type SubHistoryLineClickAction = "seek" | "lookup" | "copy" | "off";

export const DEFAULT_SUB_LOOKUP_EDGE_WRAP = true;
export const DEFAULT_SUB_LOOKUP_EDGE_PREV_LANDING: SubLookupEdgePrevLanding = "last";

export const DEFAULT_SUB_HISTORY_LAYOUT: SubHistoryLayout = "right";
export const DEFAULT_SUB_HISTORY_CORNER: SubHistoryCorner = "top-right";
export const DEFAULT_SUB_HISTORY_MATCH_THEME = true;
export const DEFAULT_SUB_HISTORY_BG_COLOR = "#0d1117";
export const DEFAULT_SUB_HISTORY_TEXT_COLOR = "#f3f4f6";
export const DEFAULT_SUB_HISTORY_ACCENT_COLOR = "#38bdf8";

export const SUB_HISTORY_OPACITY_MIN = 0.2;
export const SUB_HISTORY_OPACITY_MAX = 1;
export const DEFAULT_SUB_HISTORY_OPACITY = 0.88;

export const SUB_HISTORY_BLUR_MIN = 0;
export const SUB_HISTORY_BLUR_MAX = 32;
export const DEFAULT_SUB_HISTORY_BLUR = 12;

export const SUB_HISTORY_FONT_SIZE_MIN = 11;
export const SUB_HISTORY_FONT_SIZE_MAX = 32;
export const DEFAULT_SUB_HISTORY_FONT_SIZE = 15;

export const SUB_HISTORY_WIDTH_MIN = 240;
export const SUB_HISTORY_WIDTH_MAX = 640;
export const DEFAULT_SUB_HISTORY_WIDTH = 360;

export const SUB_HISTORY_MAX_HEIGHT_MIN = 15;
export const SUB_HISTORY_MAX_HEIGHT_MAX = 85;
export const DEFAULT_SUB_HISTORY_MAX_HEIGHT = 45;

export const SUB_HISTORY_MAX_LINES_MIN = 20;
export const SUB_HISTORY_MAX_LINES_MAX = 2000;
export const DEFAULT_SUB_HISTORY_MAX_LINES = 200;

export const DEFAULT_SUB_HISTORY_SHOW_TIMESTAMPS = true;
export const DEFAULT_SUB_HISTORY_SHOW_SECONDARY = true;
export const DEFAULT_SUB_HISTORY_AUTO_SCROLL = true;
export const DEFAULT_SUB_HISTORY_SCOPE: SubHistoryScope = "spoken";
export const DEFAULT_SUB_HISTORY_LINE_CLICK_ACTION: SubHistoryLineClickAction = "seek";

const PREV_LANDINGS: ReadonlySet<string> = new Set(["last", "first"]);
const LAYOUTS: ReadonlySet<string> = new Set(["right", "left", "above", "corner"]);
const CORNERS: ReadonlySet<string> = new Set([
  "top-right",
  "top-left",
  "bottom-right",
  "bottom-left",
]);
const SCOPES: ReadonlySet<string> = new Set(["spoken", "full"]);
const CLICK_ACTIONS: ReadonlySet<string> = new Set(["seek", "lookup", "copy", "off"]);
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function sanitizeSubLookupEdgeWrap(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_LOOKUP_EDGE_WRAP;
}

export function sanitizeSubLookupEdgePrevLanding(value: unknown): SubLookupEdgePrevLanding {
  return typeof value === "string" && PREV_LANDINGS.has(value)
    ? (value as SubLookupEdgePrevLanding)
    : DEFAULT_SUB_LOOKUP_EDGE_PREV_LANDING;
}

export function sanitizeSubHistoryLayout(value: unknown): SubHistoryLayout {
  return typeof value === "string" && LAYOUTS.has(value)
    ? (value as SubHistoryLayout)
    : DEFAULT_SUB_HISTORY_LAYOUT;
}

export function sanitizeSubHistoryCorner(value: unknown): SubHistoryCorner {
  return typeof value === "string" && CORNERS.has(value)
    ? (value as SubHistoryCorner)
    : DEFAULT_SUB_HISTORY_CORNER;
}

export function sanitizeSubHistoryMatchTheme(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_HISTORY_MATCH_THEME;
}

export function sanitizeSubHistoryColor(value: unknown, fallback: string): string {
  return typeof value === "string" && HEX_COLOR_RE.test(value) ? value : fallback;
}

export function sanitizeSubHistoryOpacity(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_SUB_HISTORY_OPACITY;
  const bounded = Math.min(SUB_HISTORY_OPACITY_MAX, Math.max(SUB_HISTORY_OPACITY_MIN, value));
  return Math.round(bounded * 100) / 100;
}

export function sanitizeSubHistoryBlur(value: unknown): number {
  return clampInt(value, SUB_HISTORY_BLUR_MIN, SUB_HISTORY_BLUR_MAX, DEFAULT_SUB_HISTORY_BLUR);
}

export function sanitizeSubHistoryFontSize(value: unknown): number {
  return clampInt(
    value,
    SUB_HISTORY_FONT_SIZE_MIN,
    SUB_HISTORY_FONT_SIZE_MAX,
    DEFAULT_SUB_HISTORY_FONT_SIZE,
  );
}

export function sanitizeSubHistoryWidth(value: unknown): number {
  return clampInt(value, SUB_HISTORY_WIDTH_MIN, SUB_HISTORY_WIDTH_MAX, DEFAULT_SUB_HISTORY_WIDTH);
}

export function sanitizeSubHistoryMaxHeight(value: unknown): number {
  return clampInt(
    value,
    SUB_HISTORY_MAX_HEIGHT_MIN,
    SUB_HISTORY_MAX_HEIGHT_MAX,
    DEFAULT_SUB_HISTORY_MAX_HEIGHT,
  );
}

export function sanitizeSubHistoryMaxLines(value: unknown): number {
  return clampInt(
    value,
    SUB_HISTORY_MAX_LINES_MIN,
    SUB_HISTORY_MAX_LINES_MAX,
    DEFAULT_SUB_HISTORY_MAX_LINES,
  );
}

export function sanitizeSubHistoryShowTimestamps(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_HISTORY_SHOW_TIMESTAMPS;
}

export function sanitizeSubHistoryShowSecondary(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_HISTORY_SHOW_SECONDARY;
}

export function sanitizeSubHistoryAutoScroll(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_HISTORY_AUTO_SCROLL;
}

export function sanitizeSubHistoryScope(value: unknown): SubHistoryScope {
  return typeof value === "string" && SCOPES.has(value)
    ? (value as SubHistoryScope)
    : DEFAULT_SUB_HISTORY_SCOPE;
}

export function sanitizeSubHistoryLineClickAction(value: unknown): SubHistoryLineClickAction {
  return typeof value === "string" && CLICK_ACTIONS.has(value)
    ? (value as SubHistoryLineClickAction)
    : DEFAULT_SUB_HISTORY_LINE_CLICK_ACTION;
}
