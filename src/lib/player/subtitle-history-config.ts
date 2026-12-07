export type SubLookupEdgePrevLanding = "last" | "first";
export type SubLookupControllerPointerMode = "click" | "match-mouse" | "hover";
export type SubHistoryLayout = "right" | "left" | "above" | "corner" | "custom";
export type SubHistoryCorner = "top-right" | "top-left" | "bottom-right" | "bottom-left";
export type SubHistoryScope = "spoken" | "full";
export type SubHistoryLineClickAction = "seek" | "lookup" | "copy" | "off";
export type SubHistoryHeaderMode = "always" | "hover" | "hidden";
export type SubHistoryTriggerMode = "toggle" | "hold";
export type SubHistoryHighlightStyle =
  | "left-bar"
  | "outline"
  | "soft-fill"
  | "bar-and-fill"
  | "outline-fill"
  | "text-marker"
  | "text-accent"
  | "underline"
  | "off";
export type SubHistoryHighlightShape = "sharp" | "subtle" | "rounded" | "pill";

export const DEFAULT_SUB_LOOKUP_EDGE_WRAP = true;
export const DEFAULT_SUB_LOOKUP_EDGE_PREV_LANDING: SubLookupEdgePrevLanding = "last";
export const DEFAULT_SUB_LOOKUP_CONTROLLER_POINTER_MODE: SubLookupControllerPointerMode = "click";

export const DEFAULT_SUB_HISTORY_LAYOUT: SubHistoryLayout = "right";
export const DEFAULT_SUB_HISTORY_CORNER: SubHistoryCorner = "top-right";
export const DEFAULT_SUB_HISTORY_MATCH_THEME = true;
export const DEFAULT_SUB_HISTORY_BG_COLOR = "#0d1117";
export const DEFAULT_SUB_HISTORY_TEXT_COLOR = "#f3f4f6";
export const DEFAULT_SUB_HISTORY_ACCENT_COLOR = "#38bdf8";

export const SUB_HISTORY_OPACITY_MIN = 0;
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

export const DEFAULT_SUB_HISTORY_CURRENT_STYLE: SubHistoryHighlightStyle = "left-bar";
export const DEFAULT_SUB_HISTORY_CURRENT_SHAPE: SubHistoryHighlightShape = "subtle";
export const DEFAULT_SUB_HISTORY_CURRENT_COLOR = "";

export const DEFAULT_SUB_HISTORY_FOCUS_STYLE: SubHistoryHighlightStyle = "outline";
export const DEFAULT_SUB_HISTORY_FOCUS_SHAPE: SubHistoryHighlightShape = "rounded";
export const DEFAULT_SUB_HISTORY_FOCUS_COLOR = "";

export const DEFAULT_SUB_HISTORY_HEADER_MODE: SubHistoryHeaderMode = "always";
export const DEFAULT_SUB_HISTORY_CUSTOM_X = 0.7;
export const DEFAULT_SUB_HISTORY_CUSTOM_Y = 0.14;
export const DEFAULT_SUB_HISTORY_CUSTOM_W = 0.28;
export const DEFAULT_SUB_HISTORY_CUSTOM_H = 0.45;
export const SUB_HISTORY_CUSTOM_SIZE_MIN = 0.15;
export const SUB_HISTORY_CUSTOM_SIZE_MAX = 0.95;

export const DEFAULT_SUB_HISTORY_SPOKEN_KEEP_SEEN = true;
export const SUB_HISTORY_AUTO_RETURN_MIN = 0;
export const SUB_HISTORY_AUTO_RETURN_MAX = 30;
export const SUB_HISTORY_AUTO_RETURN_PRESETS = [0, 3, 5, 8, 12, 20, 30] as const;
export const DEFAULT_SUB_HISTORY_AUTO_RETURN_SEC = 8;
export const DEFAULT_SUB_HISTORY_TRIGGER_MODE: SubHistoryTriggerMode = "toggle";
export const DEFAULT_SUB_HISTORY_HIDE_MAIN_SUB = false;

const PREV_LANDINGS: ReadonlySet<string> = new Set(["last", "first"]);
const CONTROLLER_POINTER_MODES: ReadonlySet<string> = new Set(["click", "match-mouse", "hover"]);
const LAYOUTS: ReadonlySet<string> = new Set(["right", "left", "above", "corner", "custom"]);
const CORNERS: ReadonlySet<string> = new Set([
  "top-right",
  "top-left",
  "bottom-right",
  "bottom-left",
]);
const SCOPES: ReadonlySet<string> = new Set(["spoken", "full"]);
const CLICK_ACTIONS: ReadonlySet<string> = new Set(["seek", "lookup", "copy", "off"]);
const HEADER_MODES: ReadonlySet<string> = new Set(["always", "hover", "hidden"]);
const TRIGGER_MODES: ReadonlySet<string> = new Set(["toggle", "hold"]);
const HIGHLIGHT_STYLES: ReadonlySet<string> = new Set([
  "left-bar",
  "outline",
  "soft-fill",
  "bar-and-fill",
  "outline-fill",
  "text-marker",
  "text-accent",
  "underline",
  "off",
]);
const HIGHLIGHT_SHAPES: ReadonlySet<string> = new Set(["sharp", "subtle", "rounded", "pill"]);
const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

export function highlightShapeRadiusPx(
  shape: SubHistoryHighlightShape,
  multiline = false,
): string {
  switch (shape) {
    case "sharp":
      return "0px";
    case "subtle":
      return "4px";
    case "rounded":
      return "8px";
    case "pill":
      return multiline ? "14px" : "999px";
  }
}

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

export function sanitizeSubLookupControllerPointerMode(
  value: unknown,
): SubLookupControllerPointerMode {
  return typeof value === "string" && CONTROLLER_POINTER_MODES.has(value)
    ? (value as SubLookupControllerPointerMode)
    : DEFAULT_SUB_LOOKUP_CONTROLLER_POINTER_MODE;
}

export function sanitizeSubHistoryHighlightStyle(
  value: unknown,
  fallback: SubHistoryHighlightStyle,
): SubHistoryHighlightStyle {
  return typeof value === "string" && HIGHLIGHT_STYLES.has(value)
    ? (value as SubHistoryHighlightStyle)
    : fallback;
}

export function sanitizeSubHistoryHighlightShape(
  value: unknown,
  fallback: SubHistoryHighlightShape,
): SubHistoryHighlightShape {
  return typeof value === "string" && HIGHLIGHT_SHAPES.has(value)
    ? (value as SubHistoryHighlightShape)
    : fallback;
}

export function sanitizeSubHistoryOptionalColor(value: unknown): string {
  if (value === "") return "";
  return typeof value === "string" && HEX_COLOR_RE.test(value) ? value : "";
}

export function sanitizeSubHistoryHeaderMode(value: unknown): SubHistoryHeaderMode {
  return typeof value === "string" && HEADER_MODES.has(value)
    ? (value as SubHistoryHeaderMode)
    : DEFAULT_SUB_HISTORY_HEADER_MODE;
}

export function sanitizeSubHistoryCustomCoord(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const bounded = Math.min(1, Math.max(0, value));
  return Math.round(bounded * 10000) / 10000;
}

export function sanitizeSubHistoryCustomSize(value: unknown, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const bounded = Math.min(SUB_HISTORY_CUSTOM_SIZE_MAX, Math.max(SUB_HISTORY_CUSTOM_SIZE_MIN, value));
  return Math.round(bounded * 10000) / 10000;
}

export function sanitizeSubHistorySpokenKeepSeen(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_HISTORY_SPOKEN_KEEP_SEEN;
}

export function sanitizeSubHistoryAutoReturnSec(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_SUB_HISTORY_AUTO_RETURN_SEC;
  }
  const rounded = Math.round(value);
  if (rounded <= 0) return 0;
  return Math.min(SUB_HISTORY_AUTO_RETURN_MAX, Math.max(3, rounded));
}

export function sanitizeSubHistoryTriggerMode(value: unknown): SubHistoryTriggerMode {
  return typeof value === "string" && TRIGGER_MODES.has(value)
    ? (value as SubHistoryTriggerMode)
    : DEFAULT_SUB_HISTORY_TRIGGER_MODE;
}

export function sanitizeSubHistoryHideMainSub(value: unknown): boolean {
  return typeof value === "boolean" ? value : DEFAULT_SUB_HISTORY_HIDE_MAIN_SUB;
}
