import { stableCardNavigationRect } from "@/lib/poster-backdrop-expansion";

export type Dir = "up" | "down" | "left" | "right";

export const FOCUSABLE_SELECTOR = [
  'a[href]:not([tabindex="-1"])',
  'button:not([disabled]):not([tabindex="-1"])',
  'input:not([disabled]):not([type="hidden"]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  'summary:not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]:not([tabindex="-1"])',
  '[data-focusable="true"]',
].join(", ");

const SELECTOR = FOCUSABLE_SELECTOR;

const KEY_TO_DIR: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Up: "up",
  Down: "down",
  Left: "left",
  Right: "right",
};

const CODE_TO_DIR: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

const KEYCODE_TO_DIR: Record<number, Dir> = {
  38: "up",
  40: "down",
  37: "left",
  39: "right",
  19: "up",
  20: "down",
  21: "left",
  22: "right",
};

export const CENTER_KEYCODES = new Set([13, 23, 32]);
const BACK_KEYCODES = new Set([27, 4, 461, 10009, 166]);
const BACK_KEYS = new Set(["Escape", "Esc", "BrowserBack", "GoBack", "Back"]);
const AXIS_TOLERANCE = 24;

const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"]';
const LOCAL_KEYBOARD_SELECTOR = [
  '[role="listbox"]',
  '[role="menu"]:not([data-tv-focus-scope])',
  '[role="grid"]',
  '[role="tree"]',
  '[role="tablist"]',
].join(", ");

const PRESS_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "image",
  "radio",
  "reset",
  "submit",
]);

function inputType(el: HTMLInputElement) {
  return (el.getAttribute("type") || "text").toLowerCase();
}

export function isEditable(el: HTMLElement | null) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLInputElement) return !PRESS_INPUT_TYPES.has(inputType(el));
  const tag = el.tagName;
  return tag === "TEXTAREA" || tag === "SELECT";
}

export function isSearchLikeField(el: HTMLElement | null) {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement) return true;
  if (!(el instanceof HTMLInputElement)) return false;
  const type = inputType(el);
  return type !== "range" && !PRESS_INPUT_TYPES.has(type);
}

export function navOwnsFocus(el: HTMLElement | null): boolean {
  return !!el && el.hasAttribute("data-tv-focused");
}

export function hasHiddenAncestor(el: HTMLElement): boolean {
  let node = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const cs = window.getComputedStyle(node);
    if (
      cs.display === "none" ||
      cs.visibility === "hidden" ||
      Number.parseFloat(cs.opacity) === 0
    ) {
      return true;
    }
    const singleOverflow = cs.overflow && !cs.overflow.includes(" ") ? cs.overflow : "";
    const clipsX = /(hidden|clip)/.test(
      cs.overflowX && cs.overflowX !== "visible" ? cs.overflowX : singleOverflow,
    );
    const clipsY = /(hidden|clip)/.test(
      cs.overflowY && cs.overflowY !== "visible" ? cs.overflowY : singleOverflow,
    );
    if (clipsX || clipsY) {
      const cr = node.getBoundingClientRect();
      if ((clipsY && cr.height <= 0.5) || (clipsX && cr.width <= 0.5)) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

export function isVisible(el: HTMLElement) {
  if (!el.isConnected) return false;
  if (el.closest('[hidden], [inert], [aria-hidden="true"], [data-layer-inactive], [data-tv-skip]'))
    return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity) === 0)
    return false;
  if (hasHiddenAncestor(el)) return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (el.getClientRects().length === 0) return false;
  return true;
}

const ONSCREEN_MARGIN = 320;

export function isOnScreen(el: HTMLElement, margin = ONSCREEN_MARGIN): boolean {
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (r.right <= -margin || r.bottom <= -margin || r.left >= vw + margin || r.top >= vh + margin) {
    return false;
  }
  let node = el.parentElement;
  const clips = /(auto|scroll|hidden|clip|overlay)/;
  while (node && node !== document.body && node !== document.documentElement) {
    const s = window.getComputedStyle(node);
    const singleOverflow = s.overflow && !s.overflow.includes(" ") ? s.overflow : "";
    const clipsX = clips.test(s.overflowX && s.overflowX !== "visible" ? s.overflowX : singleOverflow);
    const clipsY = clips.test(s.overflowY && s.overflowY !== "visible" ? s.overflowY : singleOverflow);
    if (clipsX || clipsY) {
      const cr = node.getBoundingClientRect();
      if ((clipsY && cr.height <= 0.5) || (clipsX && cr.width <= 0.5)) return false;
      const mx = /(auto|scroll|overlay)/.test(s.overflowX) ? margin : 4;
      const my = /(auto|scroll|overlay)/.test(s.overflowY) ? margin : 4;
      if (
        (clipsX && (r.right <= cr.left - mx || r.left >= cr.right + mx)) ||
        (clipsY && (r.bottom <= cr.top - my || r.top >= cr.bottom + my))
      ) {
        return false;
      }
    }
    node = node.parentElement;
  }
  return true;
}

export function isInNav(el: HTMLElement): boolean {
  return !!el.closest("[data-harbor-nav], [data-tv-nav-zone]");
}

export function isRangeInput(el: HTMLElement | null): el is HTMLInputElement {
  return el instanceof HTMLInputElement && el.type === "range";
}

export function isRtl(el?: HTMLElement | null): boolean {
  return window.getComputedStyle(el ?? document.documentElement).direction === "rtl";
}

export function isInHero(el: HTMLElement): boolean {
  return !!el.closest("[data-tv-hero-zone]");
}

export function zoneOf(el: HTMLElement): "nav" | "hero" | "content" {
  if (isInNav(el)) return "nav";
  if (isInHero(el)) return "hero";
  return "content";
}

export function getSoundType(el: HTMLElement): "light" | "movie" {
  if (isInNav(el)) return "light";
  if (el.closest('[role="dialog"], [role="menu"], [role="tablist"], [role="switch"], form'))
    return "light";
  const container = el.closest("[data-media-card], [data-tv-hero-zone]");
  if (container || el.querySelector("img")) return "movie";
  return "light";
}

export function getFocusable(root: ParentNode = document): HTMLElement[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>(SELECTOR)).filter(
    (el) =>
      isVisible(el) && !el.closest("[data-tv-skip]") && (zoneOf(el) === "nav" || isOnScreen(el)),
  );
  return all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
}

export function getFocusableInZone(
  zone: "nav" | "hero" | "content",
  root: ParentNode = document,
): HTMLElement[] {
  return getFocusable(root).filter((el) => zoneOf(el) === zone);
}

export function getNavCandidates(root: ParentNode = document): HTMLElement[] {
  return getFocusable(root).filter(isInNav);
}

const NAV_FOCUS_SELECTOR =
  "[data-harbor-nav], [data-tv-nav-zone] button, [data-harbor-sidebar] button, [data-tv-nav-zone] a[href], [data-harbor-sidebar] a[href], [data-tv-nav-zone] [data-focusable='true'], [data-harbor-sidebar] [data-focusable='true']";

export function getNavFocusTarget(): HTMLElement | null {
  const navItems = Array.from(document.querySelectorAll<HTMLElement>(NAV_FOCUS_SELECTOR)).filter(
    (el) => isVisible(el) && isInNav(el) && !el.closest("[data-tv-skip]"),
  );
  return (
    navItems.find(
      (el) =>
        el.matches('[data-active], [aria-current="page"]') ||
        !!el.closest('[data-active], [aria-current="page"]'),
    ) ??
    navItems[0] ??
    null
  );
}

export function scrollNavItemIntoView(
  el: HTMLElement,
  mode: "center" | "nearest" = "center",
): boolean {
  const sidebarRoot =
    el.closest<HTMLElement>("[data-harbor-sidebar]") ??
    el.closest<HTMLElement>("[data-tv-nav-zone]");
  if (!sidebarRoot) return false;

  let scroller: HTMLElement | null = el.parentElement;
  while (scroller) {
    if (scroller.scrollHeight > scroller.clientHeight + 1) break;
    if (scroller === sidebarRoot) {
      scroller = null;
      break;
    }
    scroller = scroller.parentElement;
  }

  if (!scroller && sidebarRoot.scrollHeight > sidebarRoot.clientHeight + 1) {
    scroller = sidebarRoot;
  }
  if (!scroller) return false;

  const itemRect = el.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();

  if (mode === "center") {
    const itemCenter = itemRect.top + itemRect.height / 2;
    const scrollerCenter = scrollerRect.top + scrollerRect.height / 2;
    scroller.scrollTo({
      top: scroller.scrollTop + itemCenter - scrollerCenter,
      behavior: "smooth",
    });
    return true;
  }

  const edgePadding = 12;
  if (itemRect.top < scrollerRect.top + edgePadding) {
    scroller.scrollBy({ top: itemRect.top - scrollerRect.top - edgePadding, behavior: "smooth" });
  } else if (itemRect.bottom > scrollerRect.bottom - edgePadding) {
    scroller.scrollBy({
      top: itemRect.bottom - scrollerRect.bottom + edgePadding,
      behavior: "smooth",
    });
  }
  return true;
}

export function navZoneReentry(nearest: HTMLElement, candidates: HTMLElement[]): HTMLElement {
  const zone = nearest.closest<HTMLElement>("[data-tv-nav-zone]");
  if (!zone) return nearest;
  const marked = candidates.filter(
    (el) => zone.contains(el) && el.matches('[data-active], [aria-current="page"]'),
  );
  return marked[marked.length - 1] ?? nearest;
}

const SCROLLABLE = /(auto|scroll|overlay)/;

function bandInset(scroller: HTMLElement) {
  const cs = window.getComputedStyle(scroller);
  const start = Number.parseFloat(cs.scrollPaddingBlockStart);
  const end = Number.parseFloat(cs.scrollPaddingBlockEnd);
  return {
    start: Number.isFinite(start) ? start : 0,
    end: Number.isFinite(end) ? end : 0,
  };
}

function bandDelta(start: number, size: number, near: number, far: number) {
  if (size >= far - near) return start - near;
  return start - (near + far - size) / 2;
}

function isPinned(el: HTMLElement) {
  const position = window.getComputedStyle(el).position;
  return position === "sticky" || position === "fixed";
}

export function scrollFocusIntoView(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  let pinned = isPinned(el);
  let shiftY = 0;
  let shiftX = 0;

  const settle = (
    scroller: HTMLElement,
    boxTop: number,
    boxStart: number,
    scrollsY: boolean,
    scrollsX: boolean,
  ) => {
    const inset = bandInset(scroller);
    const room = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const top = scrollsY
      ? Math.max(
          -scroller.scrollTop,
          Math.min(
            bandDelta(
              rect.top - shiftY,
              rect.height,
              boxTop + inset.start,
              boxTop + scroller.clientHeight - inset.end,
            ),
            room - scroller.scrollTop,
          ),
        )
      : 0;
    const left = scrollsX
      ? bandDelta(rect.left - shiftX, rect.width, boxStart, boxStart + scroller.clientWidth)
      : 0;
    if (Math.abs(top) <= 1 && Math.abs(left) <= 1) return;
    scroller.scrollBy({ top, left, behavior: "smooth" });
    shiftY += top;
    shiftX += left;
  };

  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.body && node !== document.documentElement) {
    const cs = window.getComputedStyle(node);
    const scrollsY = SCROLLABLE.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 1;
    const scrollsX = SCROLLABLE.test(cs.overflowX) && node.scrollWidth > node.clientWidth + 1;
    if ((scrollsY || scrollsX) && !pinned) {
      const box = node.getBoundingClientRect();
      settle(node, box.top + node.clientTop, box.left + node.clientLeft, scrollsY, scrollsX);
    }
    if (cs.position === "sticky" || cs.position === "fixed") pinned = true;
    node = node.parentElement;
  }

  if (pinned) return;
  const root = document.scrollingElement;
  if (!(root instanceof HTMLElement)) return;
  const scrollsY = root.scrollHeight > root.clientHeight + 1;
  const scrollsX = root.scrollWidth > root.clientWidth + 1;
  if (scrollsY || scrollsX) settle(root, 0, 0, scrollsY, scrollsX);
}

export function getActiveModal(target: HTMLElement | null): HTMLElement | null {
  const owned = target?.closest<HTMLElement>(MODAL_SELECTOR);
  if (owned && isVisible(owned)) return owned;
  const visible = Array.from(document.querySelectorAll<HTMLElement>(MODAL_SELECTOR)).filter(
    isVisible,
  );
  return visible[visible.length - 1] ?? null;
}

export function isLocallyManaged(target: HTMLElement | null): boolean {
  return !!target?.closest(LOCAL_KEYBOARD_SELECTOR);
}

function getRect(el: HTMLElement) {
  const cell = el.closest<HTMLElement>(
    "[data-tv-nav-cell], [data-tv-nav-base-width], [data-tv-text-field]",
  );
  const r = cell?.getBoundingClientRect() ?? el.getBoundingClientRect();
  const baseWidth = cell?.dataset.tvNavBaseWidth ? Number(cell.dataset.tvNavBaseWidth) : undefined;
  const rtl = cell ? window.getComputedStyle(cell).direction === "rtl" : false;
  return stableCardNavigationRect(r, baseWidth, rtl);
}

function overlap(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return Math.max(0, Math.min(aEnd, bEnd) - Math.max(aStart, bStart));
}

export function findClosestByY(from: HTMLElement, candidates: HTMLElement[]): HTMLElement | null {
  const src = getRect(from);
  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const el of candidates) {
    if (el === from) continue;
    const dst = getRect(el);
    const score = Math.abs(dst.cy - src.cy) * 10 + Math.abs(dst.cx - src.cx);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

export function findClosestByX(
  from: HTMLElement,
  candidates: HTMLElement[],
  dir?: "up" | "down",
): HTMLElement | null {
  const src = getRect(from);
  const directional = candidates.filter((el) => {
    if (el === from) return false;
    if (!dir) return true;
    const dst = getRect(el);
    return dir === "down" ? dst.cy > src.cy + 4 : dst.cy < src.cy - 4;
  });

  if (directional.length === 0) return null;

  let pool = directional;
  if (dir) {
    let minPrimary = Number.POSITIVE_INFINITY;
    const gaps = directional.map((el) => {
      const dst = getRect(el);
      const primary =
        dir === "down" ? Math.max(0, dst.top - src.bottom) : Math.max(0, src.top - dst.bottom);
      if (primary < minPrimary) minPrimary = primary;
      return { el, primary };
    });
    const bandSlack = 48;
    pool = gaps.filter((g) => g.primary <= minPrimary + bandSlack).map((g) => g.el);
  }

  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;
  for (const el of pool) {
    const dst = getRect(el);
    const dx = Math.abs(dst.cx - src.cx);
    const dy = Math.abs(dst.cy - src.cy);
    const score = dx * 10 + dy;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

export function findNearestToPoint(
  point: { cx: number; cy: number },
  candidates: HTMLElement[],
  dir?: Dir,
): HTMLElement | null {
  if (candidates.length === 0) return null;
  let pool = candidates;
  if (dir) {
    const directional = candidates.filter((el) => {
      const dst = getRect(el);
      if (dir === "down") return dst.cy >= point.cy - 8;
      if (dir === "up") return dst.cy <= point.cy + 8;
      if (dir === "right") return dst.cx >= point.cx - 8;
      return dst.cx <= point.cx + 8;
    });
    if (directional.length > 0) pool = directional;
  }

  let best: HTMLElement | null = null;
  let bestDist = Number.POSITIVE_INFINITY;
  for (const el of pool) {
    const dst = getRect(el);
    const dist = Math.hypot(dst.cx - point.cx, dst.cy - point.cy);
    if (dist < bestDist) {
      bestDist = dist;
      best = el;
    }
  }
  return best;
}

export function stepRangeInput(input: HTMLInputElement, dir: "left" | "right"): boolean {
  if (input.disabled || input.readOnly || input.type !== "range") return false;
  const minRaw = input.min !== "" ? Number(input.min) : 0;
  const maxRaw = input.max !== "" ? Number(input.max) : 100;
  const min = Number.isFinite(minRaw) ? minRaw : 0;
  const max = Number.isFinite(maxRaw) ? maxRaw : 100;
  if (max <= min) return false;

  const stepAttr = input.step;
  let step = 1;
  if (stepAttr === "any") {
    step = (max - min) / 20;
  } else if (stepAttr !== "") {
    const parsedStep = Number(stepAttr);
    if (Number.isFinite(parsedStep) && parsedStep > 0) step = parsedStep;
  }

  const curRaw = Number(input.value);
  const cur = Number.isFinite(curRaw) ? curRaw : min;
  const rtl = isRtl(input);
  const sign = (dir === "right" ? 1 : -1) * (rtl ? -1 : 1);

  const stepStr = String(step);
  const dotIdx = stepStr.indexOf(".");
  const decimals = dotIdx >= 0 ? Math.min(6, stepStr.length - dotIdx - 1) : 0;
  const next = Math.min(max, Math.max(min, Number((cur + sign * step).toFixed(decimals))));
  if (next === cur) return false;

  const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (valueSetter) {
    valueSetter.call(input, String(next));
  } else {
    input.value = String(next);
  }
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  return true;
}

export function hasInlineStartNeighbor(
  active: HTMLElement,
  root: ParentNode = document,
  rtl = false,
): boolean {
  const src = getRect(active);
  return getFocusable(root).some((el) => {
    if (el === active || isInNav(el)) return false;
    const dst = getRect(el);
    const sameRow = Math.abs(dst.cy - src.cy) < Math.max(24, src.height * 0.6);
    return sameRow && (rtl ? dst.cx > src.cx + 8 : dst.cx < src.cx - 8);
  });
}

export function getDirection(e: KeyboardEvent): Dir | null {
  if (KEY_TO_DIR[e.key]) return KEY_TO_DIR[e.key];
  if (CODE_TO_DIR[e.code]) return CODE_TO_DIR[e.code];
  return KEYCODE_TO_DIR[e.keyCode] ?? null;
}

export function isNativeArrowKey(e: KeyboardEvent): boolean {
  return CODE_TO_DIR[e.key] != null || CODE_TO_DIR[e.code] != null;
}

export function isBackKey(e: KeyboardEvent): boolean {
  if (BACK_KEYS.has(e.key)) return true;
  if (BACK_KEYCODES.has(e.keyCode)) return true;
  return false;
}

export function getInitialFocus(list: HTMLElement[]) {
  return list.find((el) => el.hasAttribute("data-tv-initial-focus")) ?? list[0] ?? null;
}

export function findBest(
  focused: HTMLElement,
  candidates: HTMLElement[],
  dir: Dir,
): HTMLElement | null {
  const src = getRect(focused);
  const horizontal = dir === "left" || dir === "right";
  const rowSlop = Math.max(24, src.height * 0.6);
  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === focused) continue;
    const dst = getRect(el);

    if (dir === "right" && dst.cx <= src.cx + AXIS_TOLERANCE) continue;
    if (dir === "left" && dst.cx >= src.cx - AXIS_TOLERANCE) continue;
    if (dir === "down" && dst.cy <= src.cy + AXIS_TOLERANCE) continue;
    if (dir === "up" && dst.cy >= src.cy - AXIS_TOLERANCE) continue;

    if (horizontal && Math.abs(dst.cy - src.cy) >= rowSlop) continue;

    const primary =
      dir === "right"
        ? Math.max(0, dst.left - src.right)
        : dir === "left"
          ? Math.max(0, src.left - dst.right)
          : dir === "down"
            ? Math.max(0, dst.top - src.bottom)
            : Math.max(0, src.top - dst.bottom);

    const secondary = horizontal ? Math.abs(dst.cy - src.cy) : Math.abs(dst.cx - src.cx);

    const axisOverlap = horizontal
      ? overlap(src.top, src.bottom, dst.top, dst.bottom)
      : overlap(src.left, src.right, dst.left, dst.right);

    const minSpan = horizontal
      ? Math.max(1, Math.min(src.height, dst.height))
      : Math.max(1, Math.min(src.width, dst.width));
    const overlapRatio = Math.min(1, axisOverlap / minSpan);
    const overlapBonus = overlapRatio * 48;
    const score = primary * 10 + secondary * 3 - overlapBonus;

    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

export function getSpatialOrder(list: HTMLElement[]) {
  return [...list].sort((a, b) => {
    const ra = getRect(a);
    const rb = getRect(b);
    if (Math.abs(ra.top - rb.top) > 8) return ra.top - rb.top;
    return ra.left - rb.left;
  });
}
