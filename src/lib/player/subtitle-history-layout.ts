import type { SubHistoryCorner, SubHistoryLayout } from "@/lib/player/subtitle-history-config";

export type SubtitleHistoryCustomizeBarRect = {
  left: number;
  right: number;
  top: number;
  bottom: number;
};

export type SubtitleHistoryLayoutInput = {
  layout: SubHistoryLayout;
  corner: SubHistoryCorner;
  width: number;
  maxHeightPct: number;
  customX?: number;
  customY?: number;
  customW?: number;
  customH?: number;
  viewportWidth: number;
  viewportHeight: number;
  chromeVisible: boolean;
  tenFoot: boolean;
  controlsInsetFraction: number;
  customizeBarOpen: boolean;
  customizeBarRect?: SubtitleHistoryCustomizeBarRect | null;
  topLeftOccupied: boolean;
  topRightOccupied: boolean;
  aiPillActive: boolean;
  bottomLeftOccupied: boolean;
  bottomRightOccupied: boolean;
  subtitleBottomClearancePx: number;
  subMarginY: number;
  subFontSize: number;
  subSecondaryPlacement: "top" | "bottom";
  hasSecondarySub: boolean;
  subAssNative: boolean;
  mainSubtitleHidden?: boolean;
};

export type SubtitleHistoryBoxGeometry = {
  style: {
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
    width: number;
    height?: number;
    maxHeight: number;
  };
  popupPreferredSide: "auto" | "left" | "right";
  topFadeMask: boolean;
};

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function computeCustomizeTopClearance(
  panelLeft: number,
  panelRight: number,
  customizeBarOpen: boolean,
  customizeBarRect?: SubtitleHistoryCustomizeBarRect | null,
): number {
  if (!customizeBarOpen) return 0;
  if (
    customizeBarRect &&
    customizeBarRect.bottom > 0 &&
    customizeBarRect.right > customizeBarRect.left
  ) {
    const overlapsHoriz =
      panelLeft < customizeBarRect.right + 8 && panelRight > customizeBarRect.left - 8;
    return overlapsHoriz ? Math.ceil(customizeBarRect.bottom) + 12 : 0;
  }
  return 156;
}

export function computeSubtitleHistoryLayout(
  input: SubtitleHistoryLayoutInput,
): SubtitleHistoryBoxGeometry {
  const vw = Math.max(320, Math.round(input.viewportWidth || 1280));
  const vh = Math.max(240, Math.round(input.viewportHeight || 720));

  if (input.layout === "custom") {
    const w = clamp(Math.round((input.customW ?? 0.28) * vw), 220, Math.max(220, vw - 24));
    const h = clamp(Math.round((input.customH ?? 0.45) * vh), 120, Math.max(120, vh - 24));
    const left = clamp(Math.round((input.customX ?? 0.7) * vw), 12, Math.max(12, vw - w - 12));
    const top = clamp(Math.round((input.customY ?? 0.14) * vh), 12, Math.max(12, vh - h - 12));
    return {
      style: {
        left,
        top,
        width: w,
        height: h,
        maxHeight: h,
      },
      popupPreferredSide: left + w / 2 > vw / 2 ? "left" : "right",
      topFadeMask: false,
    };
  }

  const insetShare = clamp(input.controlsInsetFraction, 0, 0.6);
  const bottomChromePx = insetShare > 0 ? Math.round(insetShare * vh) + 12 : 18;
  const topChromePx = input.chromeVisible ? (input.tenFoot ? 28 : 84) : 18;

  if (input.layout === "right" || input.layout === "left") {
    const w = Math.max(220, Math.min(Math.round(input.width), Math.round(vw * 0.4), vw - 32));
    const panelLeft = input.layout === "right" ? vw - 16 - w : 16;
    const panelRight = panelLeft + w;
    const customizeTopPx = computeCustomizeTopClearance(
      panelLeft,
      panelRight,
      input.customizeBarOpen,
      input.customizeBarRect,
    );
    const sideTopOcc =
      input.layout === "right" ? input.topRightOccupied || input.aiPillActive : input.topLeftOccupied;
    const occOffset =
      input.layout === "right" && input.topRightOccupied && input.aiPillActive
        ? 156
        : sideTopOcc
          ? 116
          : 18;
    const topSafe = Math.max(topChromePx, occOffset, customizeTopPx);
    const bottomSafe = Math.max(18, bottomChromePx);
    const availableH = Math.max(140, vh - topSafe - bottomSafe);
    const maxHeight = Math.min(Math.round((clamp(input.maxHeightPct, 15, 85) / 100) * vh), availableH);
    const top = Math.round(topSafe + Math.max(0, (availableH - maxHeight) / 2));

    return {
      style: {
        ...(input.layout === "right" ? { right: 16 } : { left: 16 }),
        top,
        width: w,
        maxHeight,
      },
      popupPreferredSide: input.layout === "right" ? "left" : "right",
      topFadeMask: false,
    };
  }

  if (input.layout === "above") {
    const w = Math.max(
      280,
      Math.min(Math.round(input.width * 1.55), Math.round(vw * 0.8), vw - 32),
    );
    const panelLeft = Math.round((vw - w) / 2);
    const panelRight = panelLeft + w;
    const customizeTopPx = computeCustomizeTopClearance(
      panelLeft,
      panelRight,
      input.customizeBarOpen,
      input.customizeBarRect,
    );
    const responsive = clamp(vh / 1080, 0.3, 2.5);
    const fontPx = clamp(input.subFontSize, 16, 120);
    const estPrimaryH = Math.round(fontPx * responsive * 1.25 * 1.4);
    const estSecondaryExtra =
      input.subSecondaryPlacement === "bottom" && input.hasSecondarySub
        ? Math.round(estPrimaryH * 0.85) + 8
        : 0;
    const marginBasePx = Math.round((clamp(input.subMarginY, 0, 100) / 100) * vh);
    const liftFloorPx = insetShare > 0 ? Math.max(marginBasePx, bottomChromePx) : marginBasePx;
    const fallbackClearance = input.mainSubtitleHidden
      ? bottomChromePx + 10
      : liftFloorPx + estPrimaryH + estSecondaryExtra + 14;
    const measuredClearance =
      !input.subAssNative && !input.mainSubtitleHidden && input.subtitleBottomClearancePx > 0
        ? input.subtitleBottomClearancePx + 12
        : 0;
    const rawBottom = Math.max(measuredClearance, fallbackClearance, bottomChromePx + 10);
    const topSafe = Math.max(topChromePx, customizeTopPx, 24);
    const maxAllowedBottom = Math.max(bottomChromePx + 10, vh - topSafe - 120);
    const bottom = Math.min(rawBottom, maxAllowedBottom);
    const availableAbove = Math.max(110, vh - bottom - topSafe);
    const maxHeight = Math.min(
      Math.round((clamp(input.maxHeightPct, 15, 85) / 100) * vh),
      availableAbove,
      Math.round(vh * 0.45),
    );

    return {
      style: {
        left: panelLeft,
        bottom,
        width: w,
        maxHeight,
      },
      popupPreferredSide: "auto",
      topFadeMask: true,
    };
  }

  // "corner"
  const isTop = input.corner === "top-left" || input.corner === "top-right";
  const isRight = input.corner === "top-right" || input.corner === "bottom-right";
  const maxWidthRatio = isTop ? 0.38 : 0.34;
  const w = Math.max(
    220,
    Math.min(Math.round(input.width), Math.round(vw * maxWidthRatio), vw - 32),
  );
  const posX = isRight ? { right: 16 } : { left: 16 };
  const panelLeft = isRight ? vw - 16 - w : 16;
  const panelRight = panelLeft + w;
  const customizeTopPx = computeCustomizeTopClearance(
    panelLeft,
    panelRight,
    input.customizeBarOpen,
    input.customizeBarRect,
  );

  if (isTop) {
    const occTop = isRight
      ? input.topRightOccupied && input.aiPillActive
        ? 164
        : input.topRightOccupied || input.aiPillActive
          ? 116
          : 18
      : input.topLeftOccupied
        ? 124
        : 18;
    const top = Math.max(topChromePx, occTop, customizeTopPx);
    const available = Math.max(130, vh - top - Math.max(bottomChromePx, 18));
    const maxHeight = Math.min(Math.round((clamp(input.maxHeightPct, 15, 85) / 100) * vh), available);

    return {
      style: {
        ...posX,
        top,
        width: w,
        maxHeight,
      },
      popupPreferredSide: isRight ? "left" : "right",
      topFadeMask: false,
    };
  }

  const cornerBottomOcc = isRight ? input.bottomRightOccupied : input.bottomLeftOccupied;
  const bottom = Math.max(bottomChromePx, cornerBottomOcc ? 148 : 18);
  const topSafe = Math.max(topChromePx, customizeTopPx, 18);
  const available = Math.max(130, vh - bottom - topSafe);
  const maxHeight = Math.min(Math.round((clamp(input.maxHeightPct, 15, 85) / 100) * vh), available);

  return {
    style: {
      ...posX,
      bottom,
      width: w,
      maxHeight,
    },
    popupPreferredSide: isRight ? "left" : "right",
    topFadeMask: false,
  };
}
