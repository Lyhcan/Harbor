export type FocusOutlineStyle = "double" | "ring" | "glow";
export type FocusOutlineColor = "accent" | "high-contrast";

export const FOCUS_OUTLINE_THICKNESS_MIN = 2;
export const FOCUS_OUTLINE_THICKNESS_MAX = 5;
export const DEFAULT_FOCUS_OUTLINE_THICKNESS = 3;
export const DEFAULT_FOCUS_OUTLINE_STYLE: FocusOutlineStyle = "double";
export const DEFAULT_FOCUS_OUTLINE_COLOR: FocusOutlineColor = "accent";

export type RectBox = {
  top: number;
  right: number;
  bottom: number;
  left: number;
  width: number;
  height: number;
};

export function sanitizeFocusOutlineThickness(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_FOCUS_OUTLINE_THICKNESS;
  }
  const rounded = Math.round(value);
  return Math.max(FOCUS_OUTLINE_THICKNESS_MIN, Math.min(FOCUS_OUTLINE_THICKNESS_MAX, rounded));
}

export function sanitizeFocusOutlineStyle(value: unknown): FocusOutlineStyle {
  if (value === "double" || value === "ring" || value === "glow") return value;
  return DEFAULT_FOCUS_OUTLINE_STYLE;
}

export function sanitizeFocusOutlineColor(value: unknown): FocusOutlineColor {
  if (value === "accent" || value === "high-contrast") return value;
  return DEFAULT_FOCUS_OUTLINE_COLOR;
}

export function isLightSurface(root?: HTMLElement | null): boolean {
  const docEl =
    root ?? (typeof document !== "undefined" ? document.documentElement : null);
  if (!docEl) return false;
  if (docEl.dataset.themeMode === "light") return true;
  if (docEl.dataset.kids === "on") return true;
  if (typeof document !== "undefined" && document.querySelector('[data-kids="on"]') !== null) {
    return true;
  }
  return false;
}

export function resolveFocusVisualTarget(el: HTMLElement): HTMLElement | null {
  if (typeof document !== "undefined") {
    if (el === document.body || el === document.documentElement) return null;
  }

  if (
    el.closest("[data-search-overlay]") &&
    el.matches(
      'input[data-search-editing="true"], [data-tv-text-auto="true"][data-search-editing="true"]',
    )
  ) {
    return null;
  }

  const customFrame = el.querySelector<HTMLElement>("[data-tv-focus-frame]");
  if (customFrame) return customFrame;

  if (el.matches("[data-media-card], [data-movie-card], [data-focused-card], .media-card")) {
    return el.querySelector<HTMLElement>(".harbor-poster") ?? el;
  }

  if (
    el.hasAttribute("data-search-nav-mode") ||
    el.matches(
      'input[type="text"], input[type="search"], input[type="email"], input[type="url"], input[type="tel"], input[type="password"], textarea',
    )
  ) {
    return el.closest<HTMLElement>("[data-tv-text-field], [data-tv-focus-container], label") ?? el;
  }

  return el;
}

function parseRadiusPx(raw: string): number {
  const first = raw.trim().split(/\s+/)[0] ?? "";
  if (!first) return 0;
  if (first.endsWith("%")) {
    const pct = Number.parseFloat(first);
    return Number.isFinite(pct) && pct >= 45 ? 9999 : 0;
  }
  if (first.endsWith("rem") || first.endsWith("em")) {
    const em = Number.parseFloat(first);
    return Number.isFinite(em) && em > 0 ? em * 16 : 0;
  }
  const px = Number.parseFloat(first);
  return Number.isFinite(px) && px > 0 ? px : 0;
}

function formatOutsetRadius(px: number, outset: number): string {
  if (px <= 0) return "0px";
  if (px >= 999) return "9999px";
  return `${Math.round((px + outset) * 10) / 10}px`;
}

export function resolveCornerRadius(
  el: HTMLElement,
  visualTarget: HTMLElement,
  outsetPx: number,
): string {
  const cs = window.getComputedStyle(visualTarget);
  let corners = [
    parseRadiusPx(cs.borderTopLeftRadius),
    parseRadiusPx(cs.borderTopRightRadius),
    parseRadiusPx(cs.borderBottomRightRadius),
    parseRadiusPx(cs.borderBottomLeftRadius),
  ];

  if (corners.every((v) => v <= 0)) {
    const parentRadius = parseRadiusPx(cs.borderRadius);
    if (parentRadius > 0) {
      corners = [parentRadius, parentRadius, parentRadius, parentRadius];
    }
  }

  if (corners.every((v) => v <= 0)) {
    if (
      el.matches("[data-media-card], [data-movie-card], [data-focused-card], .media-card") ||
      !!el.closest("[data-media-card], [data-focused-card]")
    ) {
      const rootRadius = window
        .getComputedStyle(document.documentElement)
        .getPropertyValue("--poster-radius")
        .trim();
      const px = parseRadiusPx(rootRadius || "12px") || 12;
      corners = [px, px, px, px];
    } else {
      const child = el.querySelector<HTMLElement>(".harbor-poster, [data-preview-anchor], img");
      if (child) {
        const childCs = window.getComputedStyle(child);
        const childPx = parseRadiusPx(childCs.borderTopLeftRadius || childCs.borderRadius);
        if (childPx > 0) {
          corners = [childPx, childPx, childPx, childPx];
        }
      }
    }
  }

  if (corners.every((v) => v <= 0) && el.matches('button, a, [role="button"], input[type="range"]')) {
    corners = [8, 8, 8, 8];
  }

  return corners.map((c) => formatOutsetRadius(c, outsetPx)).join(" ");
}

export function computeClipInsets(
  ringRect: RectBox,
  clipRects: RectBox[],
  viewport: { width: number; height: number },
): { clipPath: string | null; fullyClipped: boolean } {
  let clipLeft = 0;
  let clipTop = 0;
  let clipRight = viewport.width;
  let clipBottom = viewport.height;

  for (const r of clipRects) {
    clipLeft = Math.max(clipLeft, r.left);
    clipTop = Math.max(clipTop, r.top);
    clipRight = Math.min(clipRight, r.right);
    clipBottom = Math.min(clipBottom, r.bottom);
  }

  if (clipRight <= clipLeft || clipBottom <= clipTop) {
    return { clipPath: null, fullyClipped: true };
  }

  if (
    ringRect.right <= clipLeft ||
    ringRect.left >= clipRight ||
    ringRect.bottom <= clipTop ||
    ringRect.top >= clipBottom
  ) {
    return { clipPath: null, fullyClipped: true };
  }

  const top = Math.max(0, clipTop - ringRect.top);
  const right = Math.max(0, ringRect.right - clipRight);
  const bottom = Math.max(0, ringRect.bottom - clipBottom);
  const left = Math.max(0, clipLeft - ringRect.left);

  if (top <= 0.5 && right <= 0.5 && bottom <= 0.5 && left <= 0.5) {
    return { clipPath: null, fullyClipped: false };
  }

  const fmt = (n: number) => `${Math.round(n * 10) / 10}px`;
  return {
    clipPath: `inset(${fmt(top)} ${fmt(right)} ${fmt(bottom)} ${fmt(left)})`,
    fullyClipped: false,
  };
}

const SCROLL_OVERFLOW_RE = /(auto|scroll|overlay)/;

export function collectAncestorClipRects(
  target: HTMLElement,
  viewport: { width: number; height: number },
): RectBox[] {
  const rects: RectBox[] = [];
  let scrolledMain = false;
  let node: HTMLElement | null = target.parentElement;

  while (node && node !== document.body && node !== document.documentElement) {
    const cs = window.getComputedStyle(node);
    const scrollsX =
      SCROLL_OVERFLOW_RE.test(cs.overflowX) && node.scrollWidth > node.clientWidth + 2;
    const scrollsY =
      SCROLL_OVERFLOW_RE.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 2;
    const isScrollingMain = node.tagName === "MAIN" && cs.overflowY !== "visible";

    if (scrollsX || scrollsY || isScrollingMain) {
      const r = node.getBoundingClientRect();
      rects.push({
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        left: r.left,
        width: r.width,
        height: r.height,
      });
      if (node.scrollTop > 16) scrolledMain = true;
    }

    node = node.parentElement;
  }

  if (
    !target.closest("[data-tv-top-chrome]") &&
    !target.closest('[role="dialog"], [aria-modal="true"], [data-tv-focus-scope], [data-dropdown-menu]')
  ) {
    const topChromes = document.querySelectorAll<HTMLElement>("[data-tv-top-chrome]");
    let maxSolidTop = 0;
    const targetRect = target.getBoundingClientRect();

    topChromes.forEach((chrome) => {
      const cs = window.getComputedStyle(chrome);
      if (cs.display === "none" || cs.visibility === "hidden" || Number.parseFloat(cs.opacity) === 0) {
        return;
      }
      const cr = chrome.getBoundingClientRect();
      if (cr.width <= 0 || cr.height <= 0) return;
      if (cr.bottom <= 0 || cr.bottom > viewport.height * 0.35) return;
      if (cr.right <= targetRect.left || cr.left >= targetRect.right) return;

      const isCompactSolidBar = cr.height <= 44 || chrome.hasAttribute("data-hybrid-title-bar");
      if (isCompactSolidBar || scrolledMain) {
        maxSolidTop = Math.max(maxSolidTop, cr.bottom);
      }
    });

    if (maxSolidTop > 0) {
      rects.push({
        top: maxSolidTop,
        left: 0,
        right: viewport.width,
        bottom: viewport.height,
        width: viewport.width,
        height: Math.max(0, viewport.height - maxSolidTop),
      });
    }
  }

  return rects;
}

export function resolveFocusPalette(opts: {
  colorMode: FocusOutlineColor;
  style: FocusOutlineStyle;
  thickness: number;
  lightSurface: boolean;
}): {
  borderColor: string;
  boxShadow: string;
  outset: number;
  borderWidth: number;
} {
  const borderWidth = sanitizeFocusOutlineThickness(opts.thickness);
  const style = sanitizeFocusOutlineStyle(opts.style);
  const colorMode = sanitizeFocusOutlineColor(opts.colorMode);
  const outset = 2;

  const primary =
    colorMode === "high-contrast"
      ? opts.lightSurface
        ? "#0f172a"
        : "#ffffff"
      : "var(--color-accent)";

  const separator = opts.lightSurface ? "rgba(255, 255, 255, 0.94)" : "rgba(0, 0, 0, 0.90)";
  const outerLift = opts.lightSurface ? "rgba(15, 23, 42, 0.42)" : "rgba(255, 255, 255, 0.24)";

  let boxShadow: string;
  if (style === "ring") {
    boxShadow = `0 0 0 1px ${separator}`;
  } else if (style === "glow") {
    const blur = Math.round(borderWidth * 4 + 6);
    boxShadow = `0 0 0 1.5px ${separator}, 0 0 ${blur}px color-mix(in srgb, ${primary} 58%, transparent)`;
  } else {
    boxShadow = `inset 0 0 0 1.5px ${separator}, 0 0 0 2px ${separator}, 0 0 0 3px ${outerLift}`;
  }

  return {
    borderColor: primary,
    boxShadow,
    outset,
    borderWidth,
  };
}
