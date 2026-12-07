// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import {
  computeSubtitleHistoryLayout,
  type SubtitleHistoryLayoutInput,
} from "../src/lib/player/subtitle-history-layout.ts";
import { computeLookupPopupPosition } from "../src/components/player/lookup/lookup-popup.tsx";

function baseLayoutInput(
  overrides: Partial<SubtitleHistoryLayoutInput> = {},
): SubtitleHistoryLayoutInput {
  return {
    layout: "right",
    corner: "top-right",
    width: 360,
    maxHeightPct: 55,
    viewportWidth: 1280,
    viewportHeight: 720,
    chromeVisible: false,
    tenFoot: false,
    controlsInsetFraction: 0,
    customizeBarOpen: false,
    topLeftOccupied: false,
    topRightOccupied: false,
    aiPillActive: false,
    bottomLeftOccupied: false,
    bottomRightOccupied: false,
    subtitleBottomClearancePx: 0,
    subMarginY: 8,
    subFontSize: 42,
    subSecondaryPlacement: "top",
    hasSecondarySub: false,
    subAssNative: false,
    ...overrides,
  };
}

test("Right panel and Left panel respect viewport width cap, chrome insets, and popupPreferredSide", () => {
  const right = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "right",
      width: 900, // should clamp to 40% of 1280 = 512
      chromeVisible: true,
      controlsInsetFraction: 0.14,
      topRightOccupied: true,
      aiPillActive: true,
    }),
  );
  assert.equal(right.style.right, 16);
  assert.equal(right.style.left, undefined);
  assert.equal(right.style.width, 512);
  assert.equal(right.popupPreferredSide, "left");
  assert.equal(right.topFadeMask, false);
  assert.ok((right.style.top ?? 0) >= 156);

  const left = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "left",
      width: 340,
      topLeftOccupied: true,
    }),
  );
  assert.equal(left.style.left, 16);
  assert.equal(left.style.right, undefined);
  assert.equal(left.style.width, 340);
  assert.equal(left.popupPreferredSide, "right");
  assert.ok((left.style.top ?? 0) >= 116);
});

test("Right and Left panels shift down when Customize bar is open", () => {
  const closed = computeSubtitleHistoryLayout(
    baseLayoutInput({ layout: "right", maxHeightPct: 80, customizeBarOpen: false }),
  );
  const open = computeSubtitleHistoryLayout(
    baseLayoutInput({ layout: "right", maxHeightPct: 80, customizeBarOpen: true }),
  );
  assert.ok((open.style.top ?? 0) >= 148);
  assert.ok((open.style.top ?? 0) > (closed.style.top ?? 0));
});

test("Above subtitles centers panel above measured subtitles and caps huge subtitles", () => {
  const normal = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "above",
      width: 360,
      maxHeightPct: 60,
      subtitleBottomClearancePx: 140,
      chromeVisible: true,
      controlsInsetFraction: 0.12,
    }),
  );
  assert.equal(normal.topFadeMask, true);
  assert.equal(normal.popupPreferredSide, "auto");
  assert.ok((normal.style.bottom ?? 0) >= 152);
  assert.ok(normal.style.maxHeight <= Math.round(720 * 0.45));

  // Huge subtitleBottomClearancePx must still leave safe room above without covering the whole video.
  const huge = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "above",
      viewportHeight: 720,
      maxHeightPct: 85,
      subtitleBottomClearancePx: 680,
      customizeBarOpen: true,
    }),
  );
  const topSafe = 148;
  assert.ok((huge.style.bottom ?? 0) <= 720 - topSafe - 120);
  assert.ok(huge.style.maxHeight >= 110);
  assert.ok((huge.style.bottom ?? 0) + huge.style.maxHeight <= 720 - topSafe + 1);
});

test("Corner layout supports all 4 corners with smart anti-collision", () => {
  const trClear = computeSubtitleHistoryLayout(
    baseLayoutInput({ layout: "corner", corner: "top-right" }),
  );
  const trBlocked = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "corner",
      corner: "top-right",
      topRightOccupied: true,
      aiPillActive: true,
    }),
  );
  assert.equal(trClear.style.right, 16);
  assert.equal(trBlocked.style.right, 16);
  assert.ok((trBlocked.style.top ?? 0) > (trClear.style.top ?? 0));
  assert.equal(trBlocked.popupPreferredSide, "left");

  const tlBlocked = computeSubtitleHistoryLayout(
    baseLayoutInput({ layout: "corner", corner: "top-left", topLeftOccupied: true }),
  );
  assert.equal(tlBlocked.style.left, 16);
  assert.ok((tlBlocked.style.top ?? 0) >= 124);
  assert.equal(tlBlocked.popupPreferredSide, "right");

  const brBlocked = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "corner",
      corner: "bottom-right",
      bottomRightOccupied: true,
      width: 500, // clamped to <= 34% of 1280 = 435 to flank central subtitles
    }),
  );
  assert.equal(brBlocked.style.right, 16);
  assert.ok((brBlocked.style.bottom ?? 0) >= 148);
  assert.ok(brBlocked.style.width <= Math.round(1280 * 0.34));
  assert.equal(brBlocked.popupPreferredSide, "left");

  const blClear = computeSubtitleHistoryLayout(
    baseLayoutInput({ layout: "corner", corner: "bottom-left", controlsInsetFraction: 0.14 }),
  );
  assert.equal(blClear.style.left, 16);
  assert.ok((blClear.style.bottom ?? 0) >= Math.round(0.14 * 720) + 12);
  assert.equal(blClear.popupPreferredSide, "right");
});

test("computeLookupPopupPosition places popup to the left of right-anchored panel and flips if tight", () => {
  const rightPanel = { left: 904, right: 1264, top: 60, bottom: 500, width: 360, height: 440 };
  const wordRect = { left: 930, right: 1010, top: 180, bottom: 210, width: 80, height: 30 };

  const placedLeft = computeLookupPopupPosition({
    anchor: wordRect,
    popupWidth: 340,
    viewportWidth: 1280,
    viewportHeight: 720,
    preferredSide: "left",
    panelRect: rightPanel,
  });
  assert.ok(placedLeft.left + 340 <= rightPanel.left);
  assert.ok(placedLeft.left >= 12);

  // Near left edge of screen with a left-anchored panel: prefers right of panel.
  const leftPanel = { left: 16, right: 376, top: 60, bottom: 500, width: 360, height: 440 };
  const placedRight = computeLookupPopupPosition({
    anchor: { left: 40, right: 110, top: 520, bottom: 550, width: 70, height: 30 },
    popupWidth: 340,
    viewportWidth: 1280,
    viewportHeight: 720,
    preferredSide: "right",
    panelRect: leftPanel,
  });
  assert.ok(placedRight.left >= leftPanel.right + 10);
  assert.notEqual(placedRight.bottom, undefined);

  // On very narrow viewport where neither side fits beside panel, falls back above/below anchor.
  const narrow = computeLookupPopupPosition({
    anchor: { left: 80, right: 160, top: 380, bottom: 410, width: 80, height: 30 },
    popupWidth: 320,
    viewportWidth: 420,
    viewportHeight: 720,
    preferredSide: "left",
    panelRect: { left: 40, right: 400, top: 60, bottom: 600, width: 360, height: 540 },
  });
  assert.ok(narrow.left >= 12 && narrow.left + 320 <= 420 - 12);
});

test("Custom layout scales relative coordinates, clamps within viewport, and flips popup side dynamically", () => {
  const rightSide = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "custom",
      customX: 0.72,
      customY: 0.15,
      customW: 0.3,
      customH: 0.5,
      viewportWidth: 1280,
      viewportHeight: 720,
    }),
  );
  assert.equal(rightSide.popupPreferredSide, "left");
  assert.equal(rightSide.style.width, 384);
  assert.equal(rightSide.style.height, 360);
  assert.ok((rightSide.style.left ?? 0) + rightSide.style.width <= 1280 - 12);

  const clampedLeft = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "custom",
      customX: 0,
      customY: 0,
      customW: 0.2,
      customH: 0.25,
      viewportWidth: 1280,
      viewportHeight: 720,
    }),
  );
  assert.equal(clampedLeft.style.left, 12);
  assert.equal(clampedLeft.style.top, 12);
  assert.equal(clampedLeft.popupPreferredSide, "right");
});

test("Real Customize bar rect pushes overlapping corner/side panels below bar bottom and ignores non-overlapping panels", () => {
  const wideBar = { left: 260, right: 1660, top: 68, bottom: 214 };
  const cornerOverlapping = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "corner",
      corner: "top-right",
      viewportWidth: 1920,
      viewportHeight: 1080,
      width: 360,
      customizeBarOpen: true,
      customizeBarRect: wideBar,
    }),
  );
  assert.ok((cornerOverlapping.style.top ?? 0) >= 214 + 12);

  const narrowBar = { left: 600, right: 1320, top: 68, bottom: 214 };
  const cornerClear = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "corner",
      corner: "top-right",
      viewportWidth: 1920,
      viewportHeight: 1080,
      width: 360,
      customizeBarOpen: true,
      customizeBarRect: narrowBar,
    }),
  );
  assert.equal(cornerClear.style.top, 18);
});

test("Above layout lowers cleanly when main subtitle is hidden", () => {
  const hiddenMain = computeSubtitleHistoryLayout(
    baseLayoutInput({
      layout: "above",
      subMarginY: 12,
      subFontSize: 60,
      mainSubtitleHidden: true,
    }),
  );
  assert.equal(hiddenMain.style.bottom, 28);
});
