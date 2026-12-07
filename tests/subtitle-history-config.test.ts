// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";
import {
  DEFAULT_SUB_HISTORY_ACCENT_COLOR,
  DEFAULT_SUB_HISTORY_BG_COLOR,
  DEFAULT_SUB_HISTORY_BLUR,
  DEFAULT_SUB_HISTORY_CORNER,
  DEFAULT_SUB_HISTORY_FONT_SIZE,
  DEFAULT_SUB_HISTORY_LAYOUT,
  DEFAULT_SUB_HISTORY_LINE_CLICK_ACTION,
  DEFAULT_SUB_HISTORY_MAX_HEIGHT,
  DEFAULT_SUB_HISTORY_MAX_LINES,
  DEFAULT_SUB_HISTORY_OPACITY,
  DEFAULT_SUB_HISTORY_SCOPE,
  DEFAULT_SUB_HISTORY_TEXT_COLOR,
  DEFAULT_SUB_HISTORY_WIDTH,
  DEFAULT_SUB_LOOKUP_EDGE_PREV_LANDING,
  DEFAULT_SUB_LOOKUP_EDGE_WRAP,
  sanitizeSubHistoryBlur,
  sanitizeSubHistoryFontSize,
  sanitizeSubHistoryMaxHeight,
  sanitizeSubHistoryMaxLines,
  sanitizeSubHistoryOpacity,
  sanitizeSubHistoryWidth,
} from "../src/lib/player/subtitle-history-config.ts";

test("subtitle history & edge-wrap defaults match schema expectations", () => {
  assert.equal(DEFAULT.subLookupEdgeWrap, true);
  assert.equal(DEFAULT.subLookupEdgePrevLanding, "last");
  assert.equal(DEFAULT.subHistoryLayout, "right");
  assert.equal(DEFAULT.subHistoryCorner, "top-right");
  assert.equal(DEFAULT.subHistoryMatchTheme, true);
  assert.equal(DEFAULT.subHistoryBgColor, DEFAULT_SUB_HISTORY_BG_COLOR);
  assert.equal(DEFAULT.subHistoryTextColor, DEFAULT_SUB_HISTORY_TEXT_COLOR);
  assert.equal(DEFAULT.subHistoryAccentColor, DEFAULT_SUB_HISTORY_ACCENT_COLOR);
  assert.equal(DEFAULT.subHistoryOpacity, DEFAULT_SUB_HISTORY_OPACITY);
  assert.equal(DEFAULT.subHistoryBlur, DEFAULT_SUB_HISTORY_BLUR);
  assert.equal(DEFAULT.subHistoryFontSize, DEFAULT_SUB_HISTORY_FONT_SIZE);
  assert.equal(DEFAULT.subHistoryWidth, DEFAULT_SUB_HISTORY_WIDTH);
  assert.equal(DEFAULT.subHistoryMaxHeight, DEFAULT_SUB_HISTORY_MAX_HEIGHT);
  assert.equal(DEFAULT.subHistoryMaxLines, DEFAULT_SUB_HISTORY_MAX_LINES);
  assert.equal(DEFAULT.subHistoryShowTimestamps, true);
  assert.equal(DEFAULT.subHistoryShowSecondary, true);
  assert.equal(DEFAULT.subHistoryAutoScroll, true);
  assert.equal(DEFAULT.subHistoryScope, "spoken");
  assert.equal(DEFAULT.subHistoryLineClickAction, "seek");
});

test("parseStoredSettings preserves valid edge-wrap and subtitle-history values", () => {
  const { settings } = parseStoredSettings(
    JSON.stringify({
      subLookupEdgeWrap: false,
      subLookupEdgePrevLanding: "first",
      subHistoryLayout: "corner",
      subHistoryCorner: "bottom-left",
      subHistoryMatchTheme: false,
      subHistoryBgColor: "#112233",
      subHistoryTextColor: "#abcdef",
      subHistoryAccentColor: "#ff5500",
      subHistoryOpacity: 0.65,
      subHistoryBlur: 20,
      subHistoryFontSize: 18,
      subHistoryWidth: 420,
      subHistoryMaxHeight: 60,
      subHistoryMaxLines: 500,
      subHistoryShowTimestamps: false,
      subHistoryShowSecondary: false,
      subHistoryAutoScroll: false,
      subHistoryScope: "full",
      subHistoryLineClickAction: "lookup",
    }),
  );

  assert.equal(settings.subLookupEdgeWrap, false);
  assert.equal(settings.subLookupEdgePrevLanding, "first");
  assert.equal(settings.subHistoryLayout, "corner");
  assert.equal(settings.subHistoryCorner, "bottom-left");
  assert.equal(settings.subHistoryMatchTheme, false);
  assert.equal(settings.subHistoryBgColor, "#112233");
  assert.equal(settings.subHistoryTextColor, "#abcdef");
  assert.equal(settings.subHistoryAccentColor, "#ff5500");
  assert.equal(settings.subHistoryOpacity, 0.65);
  assert.equal(settings.subHistoryBlur, 20);
  assert.equal(settings.subHistoryFontSize, 18);
  assert.equal(settings.subHistoryWidth, 420);
  assert.equal(settings.subHistoryMaxHeight, 60);
  assert.equal(settings.subHistoryMaxLines, 500);
  assert.equal(settings.subHistoryShowTimestamps, false);
  assert.equal(settings.subHistoryShowSecondary, false);
  assert.equal(settings.subHistoryAutoScroll, false);
  assert.equal(settings.subHistoryScope, "full");
  assert.equal(settings.subHistoryLineClickAction, "lookup");
});

test("parseStoredSettings and numeric sanitizers clamp out-of-range and invalid inputs", () => {
  assert.equal(sanitizeSubHistoryOpacity(0.01), 0.2);
  assert.equal(sanitizeSubHistoryOpacity(2.5), 1);
  assert.equal(sanitizeSubHistoryBlur(-5), 0);
  assert.equal(sanitizeSubHistoryBlur(99), 32);
  assert.equal(sanitizeSubHistoryFontSize(5), 11);
  assert.equal(sanitizeSubHistoryFontSize(100), 32);
  assert.equal(sanitizeSubHistoryWidth(100), 240);
  assert.equal(sanitizeSubHistoryWidth(999), 640);
  assert.equal(sanitizeSubHistoryMaxHeight(2), 15);
  assert.equal(sanitizeSubHistoryMaxHeight(95), 85);
  assert.equal(sanitizeSubHistoryMaxLines(3), 20);
  assert.equal(sanitizeSubHistoryMaxLines(50000), 2000);

  const { settings } = parseStoredSettings(
    JSON.stringify({
      subLookupEdgeWrap: "nope",
      subLookupEdgePrevLanding: "middle",
      subHistoryLayout: "floating",
      subHistoryCorner: "center",
      subHistoryMatchTheme: 1,
      subHistoryBgColor: "red",
      subHistoryTextColor: "#12345",
      subHistoryAccentColor: null,
      subHistoryOpacity: Number.NaN,
      subHistoryBlur: "blur",
      subHistoryFontSize: 999,
      subHistoryWidth: 10,
      subHistoryMaxHeight: -10,
      subHistoryMaxLines: 99999,
      subHistoryShowTimestamps: 0,
      subHistoryShowSecondary: "true",
      subHistoryAutoScroll: null,
      subHistoryScope: "all",
      subHistoryLineClickAction: "delete",
    }),
  );

  assert.equal(settings.subLookupEdgeWrap, DEFAULT_SUB_LOOKUP_EDGE_WRAP);
  assert.equal(settings.subLookupEdgePrevLanding, DEFAULT_SUB_LOOKUP_EDGE_PREV_LANDING);
  assert.equal(settings.subHistoryLayout, DEFAULT_SUB_HISTORY_LAYOUT);
  assert.equal(settings.subHistoryCorner, DEFAULT_SUB_HISTORY_CORNER);
  assert.equal(settings.subHistoryMatchTheme, true);
  assert.equal(settings.subHistoryBgColor, DEFAULT_SUB_HISTORY_BG_COLOR);
  assert.equal(settings.subHistoryTextColor, DEFAULT_SUB_HISTORY_TEXT_COLOR);
  assert.equal(settings.subHistoryAccentColor, DEFAULT_SUB_HISTORY_ACCENT_COLOR);
  assert.equal(settings.subHistoryOpacity, DEFAULT_SUB_HISTORY_OPACITY);
  assert.equal(settings.subHistoryBlur, DEFAULT_SUB_HISTORY_BLUR);
  assert.equal(settings.subHistoryFontSize, 32);
  assert.equal(settings.subHistoryWidth, 240);
  assert.equal(settings.subHistoryMaxHeight, 15);
  assert.equal(settings.subHistoryMaxLines, 2000);
  assert.equal(settings.subHistoryShowTimestamps, true);
  assert.equal(settings.subHistoryShowSecondary, true);
  assert.equal(settings.subHistoryAutoScroll, true);
  assert.equal(settings.subHistoryScope, DEFAULT_SUB_HISTORY_SCOPE);
  assert.equal(settings.subHistoryLineClickAction, DEFAULT_SUB_HISTORY_LINE_CLICK_ACTION);
});
