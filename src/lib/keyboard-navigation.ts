import { useEffect, useRef, type RefObject } from "react";
import { listen } from "@tauri-apps/api/event";
import { isBindingCapture, shouldHandleGlobalKeyboardEvent } from "@/lib/hotkeys";
import { SFX } from "@/lib/sfx";
import { isModalOverlayOpen, modalOverlayClose } from "@/lib/modal-overlay";
import { stableCardNavigationRect } from "@/lib/poster-backdrop-expansion";
import { isBigPictureActive, resetBigPictureToHome } from "@/lib/big-picture";
import { makeSafeTauriUnlisten } from "@/lib/tauri-unlisten";
import {
  POINTER_YIELD_EVENT,
  hidePhysicalCursor,
  pointerShown,
  showPhysicalCursor,
} from "@/lib/gamepad/pointer-target";
import { closeHoverPreview } from "@/lib/hover-preview/store";
import { getTopPlayerScope, getTopPlayerScopeContainer } from "@/lib/player/input-scope";
import { runBpBack } from "@/views/big-picture/bp-back";
import {
  FOCUSABLE_SELECTOR,
  findBest as findBestGeometry,
  findClosestByX as findClosestByXGeometry,
  findNearestToPoint,
  hasHiddenAncestor,
  isOnScreen,
  isRangeInput,
  navOwnsFocus,
  stepRangeInput,
} from "./keyboard-navigation/geometry";

export type Dir = "up" | "down" | "left" | "right";
type NavZone = "nav" | "chrome" | "bottom-chrome" | "hero" | "content";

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
  w: "up",
  W: "up",
  s: "down",
  S: "down",
  a: "left",
  A: "left",
  d: "right",
  D: "right",
};

const CODE_TO_DIR: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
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
  87: "up",
  83: "down",
  65: "left",
  68: "right",
};

const CENTER_KEYCODES = new Set([13, 23, 32]);
const BACK_KEYCODES = new Set([27, 4, 461, 10009, 166]);
const BACK_KEYS = new Set(["Escape", "Esc", "BrowserBack", "GoBack", "Back"]);

const MODAL_SELECTOR = '[role="dialog"], [aria-modal="true"]';
const CONTEXT_INPUT_SELECTOR = "[data-harbor-context-layer],[data-harbor-image-viewer]";
const LOCAL_KEYBOARD_SELECTOR = [
  // Embedded surfaces handle their own keys; shadow DOM retargets events to their host.
  "[data-local-keyboard]",
  '[role="listbox"]',
  '[role="menu"]:not([data-tv-focus-scope])',
  '[role="grid"]',
  '[role="tree"]',
  '[role="tablist"]',
].join(", ");

const AXIS_TOLERANCE = 24;

let activeSearchEditEl: HTMLElement | null = null;
let navEnabled = false;
let focusStylesInjected = false;
let hasTvNavigationIntent = false;

let lastFocusedEl: HTMLElement | null = null;
let lastFocusedRect: { cx: number; cy: number; zone: NavZone } | null = null;
let hoveredEl: HTMLElement | null = null;
let suppressFocusScroll = false;
let restorePointerGuardUntil = 0;
const WINDOW_RESTORE_POINTER_GUARD_MS = 350;
const focusChangeListeners = new Set<() => void>();

function notifyFocusChange() {
  focusChangeListeners.forEach((fn) => fn());
}

export function subscribeTvFocusChange(listener: () => void): () => void {
  focusChangeListeners.add(listener);
  return () => {
    focusChangeListeners.delete(listener);
  };
}

export function getTvFocusState(): {
  modality: InputModality | null;
  focusedEl: HTMLElement | null;
  navEnabled: boolean;
} {
  if (typeof document === "undefined") {
    return { modality: inputModality, focusedEl: null, navEnabled };
  }
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const marked =
    lastFocusedEl?.isConnected && lastFocusedEl.getAttribute("data-tv-focused") === "true"
      ? lastFocusedEl
      : null;
  return {
    modality: inputModality,
    focusedEl: marked ?? active,
    navEnabled,
  };
}
function reflectCardFocus() {
  if (typeof document === "undefined") return;
  const active = document.activeElement;
  const ring =
    lastFocusedEl?.isConnected && lastFocusedEl.getAttribute("data-tv-focused") === "true"
      ? lastFocusedEl
      : null;
  const onCard =
    (active instanceof HTMLElement && active.hasAttribute("data-focused-card")) ||
    (ring?.hasAttribute("data-focused-card") ?? false);
  document.documentElement.toggleAttribute("data-card-focused", onCard);
}

export function tvFocus(el: HTMLElement) {
  focusElement(el);
}

export function tvHover(el: HTMLElement | null) {
  clearTvFocusRing();
  hoveredEl = el;
}

function borrowRadius(el: HTMLElement) {
  // Focus restore can target top-level containers (e.g. <body> when search
  // closes). Never reshape the page itself; drop any stale inline radius.
  if (el === document.body || el === document.documentElement) {
    el.style.borderRadius = "";
    return;
  }
  const existing = el.style.borderRadius || getComputedStyle(el).borderRadius;
  if (existing && existing !== "0px") return;

  // Media cards and focused movie cards
  if (
    el.matches("[data-media-card], [data-movie-card], [data-focused-card], .media-card") ||
    el.closest("[data-media-card], [data-focused-card]")
  ) {
    const rootRadius = getComputedStyle(document.documentElement)
      .getPropertyValue("--poster-radius")
      .trim();
    el.style.borderRadius = rootRadius || "12px";
    return;
  }

  // Check child elements (e.g. poster container, thumbnail, preview anchor)
  const child = el.querySelector<HTMLElement>(
    ".harbor-poster, [data-preview-anchor], img, [class*='rounded']",
  );
  if (child) {
    const childRadius = getComputedStyle(child).borderRadius;
    if (childRadius && childRadius !== "0px") {
      el.style.borderRadius = childRadius;
      return;
    }
  }

  // Check parent
  const parent = el.parentElement;
  if (parent) {
    const radius = getComputedStyle(parent).borderRadius;
    if (radius && radius !== "0px") {
      el.style.borderRadius = radius;
      return;
    }
  }

  // Fallback for interactive buttons/links so focus ring is never sharp square
  if (el.matches("button, a, [role='button']")) {
    el.style.borderRadius = "8px";
  }
}

type InputModality = "pointer" | "keys";

/**
 * null until the first user input: TV/HTPC boots keep the focus ring visible,
 * while mouse/scroll activity switches to pointer modality and hides TV visuals.
 */
let inputModality: InputModality | null = null;
let lastPointerMoveX: number | null = null;
let lastPointerMoveY: number | null = null;

/** Mirror modality on <html> so injected TV ring styles can be scoped to it. */
function reflectModalityAttr() {
  if (typeof document === "undefined" || !inputModality) return;
  document.documentElement.setAttribute("data-input-modality", inputModality);
}

function setKeysModality() {
  if (inputModality === "keys") return;
  inputModality = "keys";
  reflectModalityAttr();
  notifyFocusChange();
}

function setPointerModality() {
  showPhysicalCursor();
  if (inputModality === "pointer") return;
  inputModality = "pointer";
  reflectModalityAttr();

  // Mouse users get native focus behavior: drop TV rings and un-arm any
  // read-only nav-mode text fields so they type like normal inputs.
  clearTvFocusRing();
  document.querySelectorAll<HTMLElement>('[data-search-nav-mode="true"]').forEach((field) => {
    clearSearchNavMode(field);
  });

  // A control focused by TV navigation can still match :focus-visible after its
  // TV marker is removed. Drop that stale focus so pointer movement does not
  // replace the inset TV ring with the regular outer keyboard outline.
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (active && !isEditable(active) && !isLocallyManaged(active)) active.blur();
  notifyFocusChange();
}

export function markTvKeysModality() {
  hasTvNavigationIntent = true;
  setKeysModality();
}

export function clearTvFocus() {
  clearTvFocusRing();
  notifyFocusChange();
}

export function focusFirstInScope(
  container: ParentNode | null,
  preferredSelector?: string,
): HTMLElement | null {
  if (!container || typeof document === "undefined") return null;
  hasTvNavigationIntent = true;
  setKeysModality();
  ensureFocusStyles();
  if (preferredSelector) {
    const preferred = container.querySelector<HTMLElement>(preferredSelector);
    if (preferred && isVisible(preferred)) {
      focusElement(preferred, "nearest");
      return preferred;
    }
  }
  const candidates = getFocusable(container);
  const first = getInitialFocus(candidates);
  if (first) {
    focusElement(first, "nearest");
    return first;
  }
  return null;
}

export function advanceFocus(el: HTMLElement, dir?: Dir) {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || !navOwnsFocus(active)) {
    el.focus({ preventScroll: true });
    return;
  }
  if (dir) SFX.navigate(dir, getSoundType(el));
  focusElement(el);
}

export function captureFocusReturn(): () => void {
  const el = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const ring = !!el && navOwnsFocus(el);
  return () => {
    if (!el || !el.isConnected) return;
    if (ring) focusElement(el);
    else el.focus({ preventScroll: true });
  };
}

/** Scroll/layout can synthesize pointermove without motion — require real movement. */
function notePointerMove(x: number, y: number) {
  if (typeof performance !== "undefined" && performance.now() < restorePointerGuardUntil) {
    lastPointerMoveX = x;
    lastPointerMoveY = y;
    return;
  }
  const moved =
    lastPointerMoveX !== null &&
    lastPointerMoveY !== null &&
    Math.hypot(x - lastPointerMoveX, y - lastPointerMoveY) >= 4;
  lastPointerMoveX = x;
  lastPointerMoveY = y;
  if (moved) setPointerModality();
}

function isEditable(el: HTMLElement | null) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

/**
 * Fields that use HTPC search-edit mode (Enter arms caret typing).
 * Prefer type/role/inputmode — not translated label text.
 */
export function isSearchLikeField(el: HTMLElement | null) {
  if (!el) return false;

  if (el instanceof HTMLTextAreaElement) return true;
  if (!(el instanceof HTMLInputElement)) return false;

  const type = (el.getAttribute("type") || "text").toLowerCase();
  const role = (el.getAttribute("role") || "").toLowerCase();
  const inputMode = (el.getAttribute("inputmode") || "").toLowerCase();

  // Home search commonly uses type="search", while Settings search may use
  // type="text". Treat text-entry fields as TV edit fields so navigation only
  // focuses them; typing starts after Enter, Space, or remote Select.
  const textEntryTypes = new Set(["text", "search", "email", "url", "tel", "password"]);

  return (
    textEntryTypes.has(type) ||
    role === "searchbox" ||
    inputMode === "search" ||
    inputMode === "text"
  );
}

export function isVisible(el: HTMLElement) {
  if (!el.isConnected) return false;
  if (
    el.closest(
      "[hidden], [inert], [aria-hidden='true'], [data-layer-inactive], [data-tv-skip='true'], [data-tv-skip], .hidden, .invisible, [class*='content-visibility']",
    )
  ) {
    return false;
  }

  // Skip brand/logo buttons in TV navigation
  if (el.matches("button, a")) {
    const label = el.getAttribute("aria-label") ?? "";
    if (
      label.toLowerCase().includes("harbor home") ||
      (label.includes("Harbor") && label.includes("الرئيسية")) ||
      el.hasAttribute("data-brand-logo") ||
      !!el.querySelector("svg.harbor-logo, img.harbor-logo")
    ) {
      return false;
    }
  }

  const style = window.getComputedStyle(el);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    parseFloat(style.opacity) === 0
  ) {
    return false;
  }
  if (hasHiddenAncestor(el)) return false;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (el.getClientRects().length === 0) return false;

  return true;
}

function isInSidebar(el: HTMLElement): boolean {
  if (el.closest("[data-tv-top-chrome]") || el.closest("[data-tv-bottom-chrome]")) return false;
  return !!el.closest("[data-harbor-sidebar], [data-tv-nav-zone]");
}

/** Horizontal top chrome (TopDock / Royal / etc.) — not the left sidebar. */
function isInTopChrome(el: HTMLElement): boolean {
  return !!el.closest("[data-tv-top-chrome]");
}

function isInBottomChrome(el: HTMLElement): boolean {
  return !!el.closest("[data-tv-bottom-chrome]");
}

function isInNav(el: HTMLElement): boolean {
  if (isInTopChrome(el) || isInBottomChrome(el)) return false;
  return !!el.closest("[data-tv-nav-zone], [data-harbor-sidebar], [data-harbor-nav]");
}

function isInHero(el: HTMLElement): boolean {
  return !!el.closest("[data-tv-hero-zone]");
}

function zoneOf(el: HTMLElement): NavZone {
  if (isInTopChrome(el)) return "chrome";
  if (isInBottomChrome(el)) return "bottom-chrome";
  if (isInNav(el)) return "nav";
  if (isInHero(el)) return "hero";
  return "content";
}

function getSoundType(el: HTMLElement): "light" | "movie" {
  if (isInNav(el)) return "light";
  if (
    el.closest(
      '[role="dialog"], [role="menu"], [role="tablist"], [role="switch"], form, .settings-panel',
    )
  )
    return "light";

  const isMovieContainer = el.closest(
    "[data-media-card], [data-movie-card], .media-card, [data-tv-hero-zone]",
  );
  if (
    isMovieContainer &&
    (el.querySelector("img") ||
      el.hasAttribute("data-media-card") ||
      el.classList.contains("media-card"))
  ) {
    return "movie";
  }
  return "light";
}

function getTopFocusScope(): HTMLElement | null {
  const scopes = Array.from(document.querySelectorAll<HTMLElement>("[data-tv-focus-scope]")).filter(
    isVisible,
  );
  return scopes.length ? scopes[scopes.length - 1]! : null;
}

export function getFocusable(
  root: ParentNode = getTopFocusScope() ?? document,
  opts?: { includeOffscreen?: boolean },
): HTMLElement[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>(SELECTOR)).filter((el) => {
    if (!isVisible(el)) return false;
    if (opts?.includeOffscreen) return true;
    const z = zoneOf(el);
    return z === "nav" || z === "chrome" || z === "bottom-chrome" || isOnScreen(el);
  });
  const set = new Set(all);
  return all.filter((el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      if (set.has(p)) return false;
    }
    return true;
  });
}

function getFocusableInZone(
  zone: NavZone,
  root: ParentNode = getTopFocusScope() ?? document,
  opts?: { includeOffscreen?: boolean },
): HTMLElement[] {
  return getFocusable(root, opts).filter((el) => zoneOf(el) === zone);
}

function resolveActiveScroller(from?: HTMLElement | null): HTMLElement | null {
  const scrollable = /(auto|scroll|overlay)/;
  let node = from?.parentElement ?? null;
  while (node && node !== document.body && node !== document.documentElement) {
    const cs = window.getComputedStyle(node);
    if (scrollable.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 2) {
      return node;
    }
    node = node.parentElement;
  }
  const activeLayerMain = document.querySelector<HTMLElement>(".harbor-layer-active main");
  if (activeLayerMain && isVisible(activeLayerMain)) return activeLayerMain;
  const visibleMain = Array.from(document.querySelectorAll<HTMLElement>("main")).find(isVisible);
  if (visibleMain) return visibleMain;
  return document.scrollingElement instanceof HTMLElement
    ? document.scrollingElement
    : document.documentElement;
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

function findClosestByY(from: HTMLElement, candidates: HTMLElement[]): HTMLElement | null {
  const src = getRect(from);
  let best: HTMLElement | null = null;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const el of candidates) {
    if (el === from) continue;
    const dst = getRect(el);
    const dy = Math.abs(dst.cy - src.cy);
    const dx = Math.abs(dst.cx - src.cx);
    const score = dy * 10 + dx;

    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

function findClosestByX(
  from: HTMLElement,
  candidates: HTMLElement[],
  dir?: "up" | "down",
): HTMLElement | null {
  return findClosestByXGeometry(from, candidates, dir);
}

function hasHorizontalNeighborInRow(
  active: HTMLElement,
  dir: "left" | "right",
  root: ParentNode = getTopFocusScope() ?? document,
): boolean {
  const src = getRect(active);
  const all = getFocusable(root).filter((el) => el !== active && !isInNav(el));
  const rowSlop = Math.max(24, src.height * 0.6);

  return all.some((el) => {
    const dst = getRect(el);
    if (Math.abs(dst.cy - src.cy) >= rowSlop) return false;
    return dir === "left" ? dst.cx < src.cx - 8 : dst.cx > src.cx + 8;
  });
}

function isTargetInHorizontalDirection(
  from: HTMLElement,
  target: HTMLElement,
  dir: "left" | "right",
): boolean {
  const fromX = getRect(from).cx;
  const targetX = getRect(target).cx;
  return dir === "left" ? targetX < fromX - 8 : targetX > fromX + 8;
}

function getActiveModal(target: HTMLElement | null): HTMLElement | null {
  const owned = target?.closest<HTMLElement>(MODAL_SELECTOR);
  if (owned && isVisible(owned)) return owned;
  const visible = Array.from(document.querySelectorAll<HTMLElement>(MODAL_SELECTOR)).filter(
    isVisible,
  );
  return visible[visible.length - 1] ?? null;
}

function isLocallyManaged(target: HTMLElement | null): boolean {
  return !!target?.closest(LOCAL_KEYBOARD_SELECTOR);
}

function getDirection(e: KeyboardEvent): Dir | null {
  if (KEY_TO_DIR[e.key]) return KEY_TO_DIR[e.key];
  if (CODE_TO_DIR[e.code]) return CODE_TO_DIR[e.code];
  return KEYCODE_TO_DIR[e.keyCode] ?? null;
}

export function isBackKey(e: KeyboardEvent): boolean {
  if (BACK_KEYS.has(e.key)) return true;
  if (BACK_KEYCODES.has(e.keyCode)) return true;
  return false;
}

function getInitialFocus(list: HTMLElement[]) {
  return list.find((el) => el.hasAttribute("data-tv-initial-focus")) ?? list[0] ?? null;
}

const NAV_FOCUS_SELECTOR =
  "[data-harbor-nav], [data-tv-nav-zone] button, [data-harbor-sidebar] button, [data-tv-nav-zone] a[href], [data-harbor-sidebar] a[href], [data-tv-nav-zone] [data-focusable='true'], [data-harbor-sidebar] [data-focusable='true']";

export function getNavCandidates(root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(NAV_FOCUS_SELECTOR)).filter(
    (el) => isVisible(el) && isInNav(el),
  );
}

export function getNavFocusTarget(root: ParentNode = document): HTMLElement | null {
  const navItems = getNavCandidates(root);

  const activeNav =
    navItems.find(
      (el) =>
        el.matches('[data-active], [aria-current="page"]') ||
        !!el.closest('[data-active], [aria-current="page"]'),
    ) ??
    navItems[0] ??
    null;

  if (activeNav) return activeNav;

  const topChromeItems = Array.from(
    document.querySelectorAll<HTMLElement>(
      "[data-tv-top-chrome] button, [data-tv-top-chrome] a[href]",
    ),
  ).filter(isVisible);
  if (topChromeItems.length > 0) {
    return (
      topChromeItems.find(
        (el) =>
          el.matches('[data-active], [aria-current="page"]') ||
          !!el.closest('[data-active], [aria-current="page"]'),
      ) ?? topChromeItems[0]
    );
  }

  const bottomItems = Array.from(
    document.querySelectorAll<HTMLElement>(
      "[data-tv-bottom-chrome] button, [data-tv-bottom-chrome] a[href]",
    ),
  ).filter(isVisible);
  if (bottomItems.length > 0) {
    return (
      bottomItems.find(
        (el) =>
          el.matches('[data-active], [aria-current="page"]') ||
          !!el.closest('[data-active], [aria-current="page"]'),
      ) ?? bottomItems[0]
    );
  }
  return null;
}

export function focusNavChrome() {
  const target = getNavFocusTarget();
  if (target) {
    focusElement(
      target,
      isInTopChrome(target) || isInBottomChrome(target) ? "none" : "center",
    );
  }
}

/** Focus the page's primary control (Play, etc.) or first content focusable. */
export function focusTvPageDefault(): void {
  if (!hasTvNavigationIntent) return;
  ensureFocusStyles();
  const scope = getTopFocusScope();
  if (scope) {
    const scoped = getFocusable(scope);
    const first = getInitialFocus(scoped);
    if (first) focusElement(first);
    return;
  }
  const marked = document.querySelector<HTMLElement>("[data-tv-initial-focus]");
  if (marked && isVisible(marked)) {
    focusElement(marked);
    return;
  }
  const content = getFocusableInZone("content");
  const first = getInitialFocus(content);
  if (first) {
    focusElement(first);
    return;
  }
  const nav = getNavFocusTarget();
  if (nav && isVisible(nav)) {
    focusElement(nav, isInTopChrome(nav) || isInBottomChrome(nav) ? "none" : "center");
  }
}

const MODAL_CLOSE_SELECTOR = "[data-tv-modal-close]";

/** Close the top TV focus-scoped modal via its close control, if any. */
function closeTopFocusScope(): boolean {
  if (isModalOverlayOpen()) {
    void modalOverlayClose();
    return true;
  }
  // Player root traps focus but is not dismissible — skip it.
  const scopes = Array.from(document.querySelectorAll<HTMLElement>("[data-tv-focus-scope]")).filter(
    (el) => isVisible(el) && !el.hasAttribute("data-harbor-player"),
  );
  const scope = scopes[scopes.length - 1] ?? null;
  if (!scope) return false;
  const closer = scope.querySelector<HTMLElement>(MODAL_CLOSE_SELECTOR);
  if (!closer) return false;
  closer.click();
  return true;
}

function ensureFocusStyles() {
  if (focusStylesInjected || typeof document === "undefined") return;
  focusStylesInjected = true;

  const style = document.createElement("style");
  style.setAttribute("data-tv-focus-styles", "true");
  // TV rings are keyboard/remote affordances. Pointer modality (mouse/touch)
  // keeps native focus visuals, so every ring rule is scoped to non-pointer.
  style.textContent = `
    html:not([data-input-modality="pointer"]):not([data-focus-ring-overlay="on"]) [data-tv-focused="true"] {
      outline: none !important;
      box-shadow: inset 0 0 0 2px var(--color-accent) !important;
      transition: box-shadow 120ms ease;
      z-index: 20;
      position: relative;
    }

    /*
     * Text fields are often nested inside a label/card. Put the TV focus ring
     * on that visible container so Settings search looks like every other item.
     */
    html:not([data-input-modality="pointer"]):not([data-focus-ring-overlay="on"]) [data-tv-search-nav-focused="true"] {
      outline: none !important;
      box-shadow: inset 0 0 0 2px var(--color-accent) !important;
      transition: box-shadow 120ms ease;
      z-index: 20;
      position: relative;
    }

    html:not([data-input-modality="pointer"]) [data-tv-search-nav-focused="true"] [data-tv-focused="true"] {
      box-shadow: none !important;
    }

    /* Editing keeps the same theme-aware cue without the navigation marker. */
    html:not([data-input-modality="pointer"]):not([data-focus-ring-overlay="on"]) [data-tv-search-editing-focused="true"],
    html:not([data-input-modality="pointer"]):not([data-focus-ring-overlay="on"]) [data-search-editing="true"]:not([data-tv-focused="true"]) {
      outline: none !important;
      box-shadow: inset 0 0 0 2px var(--color-accent) !important;
      transition: box-shadow 120ms ease;
      z-index: 20;
      position: relative;
    }

    html[data-focus-ring-overlay="on"][data-input-modality="keys"] [data-tv-focused="true"],
    html[data-focus-ring-overlay="on"][data-input-modality="keys"] [data-tv-search-nav-focused="true"],
    html[data-focus-ring-overlay="on"][data-input-modality="keys"] [data-tv-search-editing-focused="true"] {
      outline: none !important;
    }

    /*
     * Search overlay is a direct typing surface with its own panel styling.
     * Never ring its header container or input while editing.
     */
    html:not([data-input-modality="pointer"]) [data-search-overlay] [data-tv-search-editing-focused="true"],
    html:not([data-input-modality="pointer"]) [data-search-overlay] [data-search-editing="true"] {
      outline: none !important;
      box-shadow: none !important;
    }

    html:not([data-input-modality="pointer"]) [data-tv-search-editing-focused="true"] [data-search-editing="true"] {
      box-shadow: none !important;
    }

    /*
     * A typed field never carries the navigation ring. The markers are set from
     * several paths (nav engine, exported tvFocus, programmatic focus from a
     * dialog), so gating the writers is not enough; this removes the ring at the
     * only place that draws it.
     *
     * The repeated attribute is deliberate. The ring rules above carry both
     * !important and a :not() prefix, so a plainer selector here loses on
     * specificity and the ring survives. Repeating the marker outranks them.
     */
    html input[data-tv-focused="true"][data-tv-focused][data-tv-focused][data-tv-focused],
    html textarea[data-tv-focused="true"][data-tv-focused][data-tv-focused][data-tv-focused],
    html [contenteditable="true"][data-tv-focused="true"][data-tv-focused][data-tv-focused][data-tv-focused],
    html label[data-tv-focused="true"][data-tv-focused][data-tv-focused][data-tv-focused]:has(input, textarea),
    html [data-tv-text-field][data-tv-focused="true"][data-tv-focused][data-tv-focused][data-tv-focused],
    html [data-tv-focus-container][data-tv-focused="true"][data-tv-focused][data-tv-focused][data-tv-focused]:has(input, textarea),
    html [data-tv-search-nav-focused="true"][data-tv-search-nav-focused][data-tv-search-nav-focused][data-tv-search-nav-focused],
    html [data-tv-search-editing-focused="true"][data-tv-search-editing-focused][data-tv-search-editing-focused][data-tv-search-editing-focused],
    html [data-search-editing="true"][data-search-editing][data-search-editing][data-search-editing],
    html [data-search-nav-mode="true"][data-search-nav-mode][data-search-nav-mode][data-search-nav-mode] {
      outline: none !important;
      box-shadow: none !important;
    }
  `;
  document.head.appendChild(style);
}

function scrollNavItemIntoView(el: HTMLElement, mode: "center" | "nearest" = "center") {
  const sidebarRoot =
    el.closest<HTMLElement>("[data-harbor-sidebar]") ??
    el.closest<HTMLElement>("[data-tv-nav-zone]");
  if (!sidebarRoot) return;

  let scroller: HTMLElement | null = el.parentElement;

  while (scroller) {
    const canScroll = scroller.scrollHeight > scroller.clientHeight + 1;
    if (canScroll) break;

    if (scroller === sidebarRoot) {
      scroller = null;
      break;
    }

    scroller = scroller.parentElement;
  }

  if (!scroller && sidebarRoot.scrollHeight > sidebarRoot.clientHeight + 1) {
    scroller = sidebarRoot;
  }

  if (!scroller) return;

  const itemRect = el.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();

  if (mode === "center") {
    const itemCenter = itemRect.top + itemRect.height / 2;
    const scrollerCenter = scrollerRect.top + scrollerRect.height / 2;

    scroller.scrollTo({
      top: scroller.scrollTop + itemCenter - scrollerCenter,
      behavior: "smooth",
    });
    return;
  }

  const edgePadding = 12;

  if (itemRect.top < scrollerRect.top + edgePadding) {
    scroller.scrollBy({
      top: itemRect.top - scrollerRect.top - edgePadding,
      behavior: "smooth",
    });
  } else if (itemRect.bottom > scrollerRect.bottom - edgePadding) {
    scroller.scrollBy({
      top: itemRect.bottom - scrollerRect.bottom + edgePadding,
      behavior: "smooth",
    });
  }
}

function getSearchFocusVisual(el: HTMLElement): HTMLElement | null {
  if (!isSearchLikeField(el)) return null;

  return el.closest<HTMLElement>("label, [data-tv-text-field], [data-tv-focus-container]") ?? el;
}

function clearSearchVisualFocus() {
  document
    .querySelectorAll<HTMLElement>(
      '[data-tv-search-nav-focused="true"], [data-tv-search-editing-focused="true"]',
    )
    .forEach((el) => {
      el.removeAttribute("data-tv-search-nav-focused");
      el.removeAttribute("data-tv-search-editing-focused");
    });
}

/** Ring explicit field wrappers only; a bare input may live in a whole section. */
function markSearchEditingVisual(el: HTMLElement) {
  const visual = getSearchFocusVisual(el);
  if (visual && visual !== el) {
    visual.setAttribute("data-tv-search-editing-focused", "true");
  }
}

function focusElement(el: HTMLElement, scroll: "center" | "nearest" | "none" = "center") {
  ensureFocusStyles();

  // Remove stale TV focus markers while keeping the marker on the new item.
  clearTvFocusRing(el);

  // With navigation off there is no remote to show a ring for, and no modality is
  // ever recorded, so the ring rules would match on every pointer focus.
  if (navEnabled || inputModality === "keys") {
    el.setAttribute("data-tv-focused", "true");
    if (!document.documentElement.hasAttribute("data-focus-ring-overlay")) {
      borrowRadius(el);
    }
  }
  lastFocusedEl = el;
  const focusedRect = getRect(el);
  if (focusedRect.width > 0 && focusedRect.height > 0) {
    lastFocusedRect = { cx: focusedRect.cx, cy: focusedRect.cy, zone: zoneOf(el) };
  }

  if (el.hasAttribute("data-focused-card")) {
    document.getElementById("root")?.setAttribute("data-card-focus-active", "");
  }

  if (
    navEnabled &&
    inputModality !== "pointer" &&
    isSearchLikeField(el) &&
    activeSearchEditEl !== el
  ) {
    // Navigation focus is not editing mode.
    el.removeAttribute("data-search-editing");
    setSearchNavMode(el);

    // Settings text fields are commonly inside a label/card. Mark that visible
    // wrapper so it receives the same orange + white focus as other nav items.
    const visual = getSearchFocusVisual(el);
    visual?.setAttribute("data-tv-search-nav-focused", "true");
  }

  el.focus({ preventScroll: true });
  reflectCardFocus();
  notifyFocusChange();
  if (suppressFocusScroll) return;

  if (isInHero(el)) {
    const scroller = resolveActiveScroller(el);
    if (scroller && scroller !== document.documentElement && scroller !== document.body) {
      scroller.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    }
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
    return;
  }
  // Fixed top/bottom chrome must not scroll the page.
  if (isInTopChrome(el) || isInBottomChrome(el)) return;

  // Sidebar/nav focus scrolls only its own vertical container, never the page.
  // This still runs for "none" because that option blocks page scroll, not nav scrolling.
  if (isInSidebar(el) || isInNav(el)) {
    scrollNavItemIntoView(el, scroll === "nearest" ? "nearest" : "center");
    return;
  }

  if (scroll === "none") return;

  // Vertical moves center the focused row/card; horizontal stays nearest so
  // Left/Right in a shelf doesn't yank the page up/down.
  el.scrollIntoView({
    block: scroll === "center" ? "center" : "nearest",
    inline: "nearest",
    behavior: "smooth",
  });
}

function clearTvFocusRing(except?: HTMLElement) {
  document.querySelectorAll<HTMLElement>('[data-tv-focused="true"]').forEach((focused) => {
    if (focused !== except) {
      focused.removeAttribute("data-tv-focused");
      focused.style.removeProperty("border-radius");
    }
  });

  if (lastFocusedEl && lastFocusedEl !== except) {
    lastFocusedEl.style.removeProperty("border-radius");
    lastFocusedEl = null;
  }

  clearSearchVisualFocus();
  reflectCardFocus();

  if (!except?.hasAttribute("data-focused-card")) {
    document.getElementById("root")?.removeAttribute("data-card-focus-active");
  }
  notifyFocusChange();
}

function setSearchNavMode(el: HTMLElement) {
  if (!isSearchLikeField(el)) return;

  el.setAttribute("data-search-nav-mode", "true");

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.readOnly = true;
  }
}

function clearSearchNavMode(el: HTMLElement) {
  if (!isSearchLikeField(el)) return;

  el.removeAttribute("data-search-nav-mode");

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.readOnly = false;
  }
}

function enterSearchEditMode(el: HTMLElement) {
  activeSearchEditEl = el;
  clearSearchNavMode(el);

  // Editing mode is separate from TV navigation focus.
  clearTvFocusRing();
  el.removeAttribute("data-tv-focused");
  el.setAttribute("data-search-editing", "true");

  markSearchEditingVisual(el);

  el.focus({ preventScroll: true });

  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const len = el.value.length;
    try {
      el.setSelectionRange(len, len);
    } catch {}
  }
  notifyFocusChange();
}

function exitSearchEditMode() {
  if (!activeSearchEditEl) return;
  const el = activeSearchEditEl;
  activeSearchEditEl = null;
  el.removeAttribute("data-search-editing");
  setSearchNavMode(el);
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    el.blur();
  }
  focusElement(el);
}

function findBest(focused: HTMLElement, candidates: HTMLElement[], dir: Dir): HTMLElement | null {
  return findBestGeometry(focused, candidates, dir);
}

function getSpatialOrder(list: HTMLElement[]) {
  return [...list].sort((a, b) => {
    const ra = getRect(a);
    const rb = getRect(b);
    if (Math.abs(ra.top - rb.top) > 8) return ra.top - rb.top;
    return ra.left - rb.left;
  });
}

export function moveFocus(dir: Dir, wrap: boolean = true): void {
  hasTvNavigationIntent = true;
  setKeysModality();
  const rawActive = document.activeElement;
  const rawVisibleActive =
    rawActive instanceof HTMLElement &&
    rawActive !== document.body &&
    rawActive !== document.documentElement &&
    isVisible(rawActive)
      ? rawActive
      : null;
  const topPlayerContainer = getTopPlayerScopeContainer();
  const scopedRoot =
    topPlayerContainer && isVisible(topPlayerContainer)
      ? topPlayerContainer
      : getActiveModal(rawVisibleActive) ?? getTopFocusScope();
  const root = scopedRoot ?? document;
  const active =
    rawVisibleActive && (root === document || root.contains(rawVisibleActive))
      ? rawVisibleActive
      : null;
  const scroll = dir === "left" || dir === "right" ? "nearest" : "center";
  const horizontalDir = dir === "left" || dir === "right" ? dir : null;

  if (active && horizontalDir && !isInSidebar(active) && !isInTopChrome(active) && !isInBottomChrome(active)) {
    if (!hasHorizontalNeighborInRow(active, horizontalDir, root)) {
      const sidebarItems = getFocusable(root).filter(
        (el) => isInSidebar(el) && isTargetInHorizontalDirection(active, el, horizontalDir),
      );
      const targetNav = findClosestByY(active, sidebarItems);
      if (targetNav && isTargetInHorizontalDirection(active, targetNav, horizontalDir)) {
        SFX.navigate(horizontalDir, getSoundType(targetNav));
        focusElement(targetNav, "none");
        return;
      }
      // The row ended away from the sidebar (or this layout has none) — stay put.
      return;
    }
  }

  if (active && horizontalDir && isInSidebar(active)) {
    const contentItems = getFocusable(root).filter(
      (el) =>
        !isInSidebar(el) &&
        !isInTopChrome(el) &&
        isTargetInHorizontalDirection(active, el, horizontalDir),
    );
    const targetContent = findClosestByY(active, contentItems);
    if (targetContent && isTargetInHorizontalDirection(active, targetContent, horizontalDir)) {
      SFX.navigate(horizontalDir, getSoundType(targetContent));
      focusElement(targetContent, "center");
      return;
    }
    // Spatial match failed — force exit to first content, hero, or chrome item.
    const heroItems = getFocusableInZone("hero", root);
    const firstHero = getInitialFocus(heroItems);
    if (firstHero) {
      SFX.navigate(horizontalDir, getSoundType(firstHero));
      focusElement(firstHero, "center");
      return;
    }
    const allContent = getFocusableInZone("content", root);
    const firstContent = getInitialFocus(allContent);
    if (firstContent) {
      SFX.navigate(horizontalDir, getSoundType(firstContent));
      focusElement(firstContent, "center");
      return;
    }
    // No content or hero — stay in sidebar.
  }

  // Sidebar Up → jump to top chrome if present.
  if (active && dir === "up" && isInSidebar(active)) {
    const navAll = getFocusableInZone("nav", root);
    const above = findBest(active, navAll, "up");
    if (!above) {
      const topItems = getFocusable(root).filter(isInTopChrome);
      const target = findClosestByX(active, topItems) ?? topItems[0];
      if (target) {
        SFX.navigate(dir, getSoundType(target));
        focusElement(target, "none");
        return;
      }
    }
  }

  // SearchOverlay input: ArrowDown moves into results body without leaving the modal.
  if (active && dir === "down" && active.matches("[data-tv-text-auto]") && active.closest("[data-search-overlay]")) {
    active.removeAttribute("data-search-editing");
    if (activeSearchEditEl === active) activeSearchEditEl = null;
    clearSearchVisualFocus();
    const overlay = active.closest("[data-search-overlay]");
    const body = overlay?.querySelector<HTMLElement>(".harbor-search-body");
    const bodyItems = body ? getFocusable(body) : [];
    const target = findClosestByX(active, bodyItems, "down") ?? bodyItems[0];
    if (target) {
      SFX.navigate(dir, getSoundType(target));
      focusElement(target, "nearest");
    }
    return;
  }

  // Top chrome is its own nav strip — Down leaves to hero (if present) or page content.
  if (active && dir === "down" && isInTopChrome(active)) {
    const heroItems = getFocusableInZone("hero", root);
    if (heroItems.length > 0) {
      const target = findClosestByX(active, heroItems, "down") ?? getInitialFocus(heroItems);
      if (target) {
        SFX.navigate(dir, getSoundType(target));
        focusElement(target, "center");
        return;
      }
    }
    const contentItems = getFocusableInZone("content", root);
    const target = findClosestByX(active, contentItems, "down") ?? getInitialFocus(contentItems);
    if (target) {
      SFX.navigate(dir, getSoundType(target));
      focusElement(target, "center");
      return;
    }
  }

  const zone = active ? zoneOf(active) : "content";
  const all = getFocusableInZone(zone, root);
  if (!all.length) {
    const nav = getNavFocusTarget();
    if (nav && isVisible(nav)) {
      SFX.navigate(dir, getSoundType(nav));
      focusElement(nav, isInTopChrome(nav) || isInBottomChrome(nav) ? "none" : "center");
    }
    return;
  }

  if (!active || !all.includes(active)) {
    if (lastFocusedRect) {
      const onScreen = all.filter((el) => isOnScreen(el, 0));
      const nearest = findNearestToPoint(lastFocusedRect, onScreen, dir);
      if (nearest) {
        SFX.navigate(dir, getSoundType(nearest));
        focusElement(nearest, "nearest");
        return;
      }
    }
    // Prefer page primary CTA over DOM-order (avoids sidebar collapse).
    if (zone === "content") {
      const marked = document.querySelector<HTMLElement>("[data-tv-initial-focus]");
      if (marked && isVisible(marked) && all.includes(marked)) {
        focusElement(marked, "center");
        return;
      }
    }
    const first = getInitialFocus(all);
    if (first) {
      SFX.navigate(dir, getSoundType(first));
      focusElement(first, "center");
      return;
    }
    const nav = getNavFocusTarget();
    if (nav && isVisible(nav)) {
      SFX.navigate(dir, getSoundType(nav));
      focusElement(nav, isInTopChrome(nav) || isInBottomChrome(nav) ? "none" : "center");
      return;
    }
    return;
  }

  if (zone === "hero" && (dir === "up" || dir === "down")) {
    if (dir === "down") {
      const contentItems = getFocusableInZone("content", root);
      const target = findClosestByX(active, contentItems, "down") ?? getInitialFocus(contentItems);
      if (target) {
        SFX.navigate(dir, getSoundType(target));
        focusElement(target, "center");
        return;
      }
    }
    if (dir === "up") {
      const topItems = getFocusable(root).filter(isInTopChrome);
      if (topItems.length > 0) {
        const target = findClosestByX(active, topItems, "up") ?? topItems[0];
        if (target) {
          SFX.navigate(dir, getSoundType(target));
          focusElement(target, "none");
          return;
        }
      }
    }
    return;
  }

  if (zone === "bottom-chrome" && (dir === "up" || dir === "down")) {
    if (dir === "up") {
      const contentItems = getFocusableInZone("content", root);
      const target =
        findClosestByX(active, contentItems, "up") ?? contentItems[contentItems.length - 1];
      if (target) {
        SFX.navigate(dir, getSoundType(target));
        focusElement(target, "center");
        return;
      }
      const heroItems = getFocusableInZone("hero", root, { includeOffscreen: true });
      const heroTarget = getInitialFocus(heroItems);
      if (heroTarget) {
        SFX.navigate(dir, getSoundType(heroTarget));
        focusElement(heroTarget, "center");
      }
    }
    return;
  }

  if ((zone === "chrome" || zone === "bottom-chrome") && (dir === "left" || dir === "right")) {
    const sorted = [...all].sort((a, b) => getRect(a).cx - getRect(b).cx);
    if (sorted.length > 0) {
      const activeRect = getRect(active);
      let next: HTMLElement | null = null;
      if (dir === "right") {
        next = sorted.find((el) => getRect(el).cx > activeRect.cx + 4) ?? (wrap ? sorted[0] : null);
      } else {
        const leftItems = sorted.filter((el) => getRect(el).cx < activeRect.cx - 4);
        next = leftItems[leftItems.length - 1] ?? (wrap ? sorted[sorted.length - 1] : null);
      }
      if (next && next !== active) {
        SFX.navigate(dir, getSoundType(next));
        focusElement(next, "none");
        return;
      }
    }
  }

  const best = findBest(active, all, dir);
  if (best) {
    SFX.navigate(dir, getSoundType(best));
    focusElement(best, scroll);
    return;
  }

  // Don't wrap Left/Right onto another shelf when the current row is exhausted.
  if (dir === "left" || dir === "right") return;

  if (dir === "up" && active.closest("[data-search-overlay] .harbor-search-body")) {
    const searchInput = root.querySelector<HTMLElement>("input[data-tv-text-auto]");
    if (searchInput && isVisible(searchInput)) {
      SFX.navigate(dir, "light");
      focusElement(searchInput, "nearest");
      return;
    }
  }

  // Content with nowhere above → enter hero (if present) or the top chrome strip.
  if (dir === "up" && zone === "content") {
    const heroItems = getFocusableInZone("hero", root, { includeOffscreen: true });
    if (heroItems.length > 0) {
      const target = findClosestByX(active, heroItems, "up") ?? getInitialFocus(heroItems);
      if (target) {
        SFX.navigate(dir, getSoundType(target));
        focusElement(target, "center");
        return;
      }
    }
    const topItems = getFocusable(root).filter(isInTopChrome);
    const target =
      findBest(active, topItems, "up") ?? findClosestByX(active, topItems, "up") ?? topItems[0];
    if (target) {
      SFX.navigate(dir, getSoundType(target));
      focusElement(target, "none");
      return;
    }
  }

  // Scoped popup/modal with nowhere above: scroll up if scrollable content remains.
  if (dir === "up" && scopedRoot) {
    const scroller =
      resolveActiveScroller(active) ?? (scopedRoot instanceof HTMLElement ? scopedRoot : null);
    if (scroller && scroller !== document.scrollingElement && scroller.scrollTop > 4) {
      scroller.scrollBy({
        top: -Math.max(120, Math.round(scroller.clientHeight * 0.45)),
        behavior: "smooth",
      });
      return;
    }
  }

  // Content with nowhere below: try finding any focusable item below active, or scroll
  if (dir === "down" && zone === "content") {
    const src = getRect(active);
    const below = all.filter((el) => {
      const dst = getRect(el);
      return dst.top >= src.bottom - AXIS_TOLERANCE || dst.cy > src.cy + AXIS_TOLERANCE;
    });
    if (below.length > 0) {
      const target = findClosestByX(active, below, "down") ?? below[0];
      if (target) {
        SFX.navigate(dir, getSoundType(target));
        focusElement(target, "center");
        return;
      }
    }
    const scroller =
      resolveActiveScroller(active) ?? (scopedRoot instanceof HTMLElement ? scopedRoot : null);
    const threshold = scopedRoot ? 4 : 40;
    if (scroller && scroller.scrollHeight > scroller.scrollTop + scroller.clientHeight + threshold) {
      const step = scopedRoot ? Math.max(120, Math.round(scroller.clientHeight * 0.45)) : 340;
      scroller.scrollBy({ top: step, behavior: "smooth" });
      return;
    }
    if (!scopedRoot && !getTopFocusScope()) {
      const bottomItems = getFocusableInZone("bottom-chrome", root);
      if (bottomItems.length > 0) {
        const target =
          findClosestByX(active, bottomItems, "down") ??
          bottomItems.find(
            (el) =>
              el.matches('[data-active], [aria-current="page"]') ||
              !!el.closest('[data-active], [aria-current="page"]'),
          ) ??
          bottomItems[0];
        if (target) {
          SFX.navigate(dir, getSoundType(target));
          focusElement(target, "none");
          return;
        }
      }
    }
  }

  if (wrap) {
    const ordered = getSpatialOrder(all);
    const idx = ordered.indexOf(active);
    if (idx >= 0) {
      const next =
        dir === "down"
          ? (ordered[idx + 1] ?? ordered[0])
          : (ordered[idx - 1] ?? ordered[ordered.length - 1]);
      if (next) {
        SFX.navigate(dir, getSoundType(next));
        focusElement(next, scroll);
      }
    }
  }
}

type TVNavigationOptions = {
  enabled?: boolean;
  remoteBackEnabled?: boolean;
  wrap?: boolean;
  arrows?: boolean;
  onBack?: () => boolean;
  onBackToNav?: () => void;
};

type RemoteBackFns = {
  onBack?: () => boolean;
  onBackToNav?: () => void;
  wrap?: boolean;
};

type RemoteBackEntry = RemoteBackFns & { owner: object };
const remoteBackStack: RemoteBackEntry[] = [];

function currentRemoteBackFns(): RemoteBackFns {
  return remoteBackStack[remoteBackStack.length - 1] ?? {};
}

function runTvBack(onBack?: () => boolean, onBackToNav?: () => void): boolean {
  SFX.close();
  if (closeTopFocusScope()) return true;
  const modal = getActiveModal(
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );
  if (modal) {
    const closer = modal.querySelector<HTMLElement>(MODAL_CLOSE_SELECTOR);
    if (closer) {
      closer.click();
      return true;
    }
    // Dialog without an explicit closer (e.g. search before TvModalClose) —
    // fall through to onBack so App can dismiss it.
  }
  const handled = onBack ? onBack() : false;
  if (!handled) {
    if (onBackToNav) {
      onBackToNav();

      // Let React/App finish restoring the nav, then focus and center
      // the active orange item so the orange and white markers stay together.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(focusNavChrome);
      });
    } else {
      focusNavChrome();
    }
  }
  return true;
}

let modalityListenersCount = 0;
let modalityListenersCleanup: (() => void) | null = null;
let restoreListenersCount = 0;
let restoreListenersCleanup: (() => void) | null = null;

/**
 * When a popover/menu opens, move TV focus into its data-tv-focus-scope so
 * arrows stay in the menu instead of jumping to page content underneath.
 */
export function useTvFocusScope(open: boolean, rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      const root = rootRef.current;
      if (!root) return;
      const scope = root.matches("[data-tv-focus-scope]")
        ? root
        : root.querySelector<HTMLElement>("[data-tv-focus-scope]");
      if (!scope || !isVisible(scope)) return;
      const target =
        scope.querySelector<HTMLElement>("[data-tv-initial-focus]") ??
        getFocusable(scope)[0] ??
        null;
      if (target) focusElement(target);
    });
    return () => window.cancelAnimationFrame(id);
  }, [open, rootRef]);
}

export function useKeyboardNavigation(options: TVNavigationOptions = {}) {
  const {
    enabled = true,
    remoteBackEnabled = true,
    wrap = true,
    arrows = true,
    onBack,
    onBackToNav,
  } = options;
  const onBackRef = useRef(onBack);
  const onBackToNavRef = useRef(onBackToNav);
  const wrapRef = useRef(wrap);
  const arrowsRef = useRef(arrows);
  onBackRef.current = onBack;
  onBackToNavRef.current = onBackToNav;
  wrapRef.current = wrap;
  arrowsRef.current = arrows;
  const hasOnBackToNav = !!onBackToNav;

  useEffect(() => {
    navEnabled = enabled;
    notifyFocusChange();
    if (enabled) return;
    if (inputModality !== "keys") {
      clearTvFocusRing();
    }
    if (activeSearchEditEl) {
      activeSearchEditEl.removeAttribute("data-search-editing");
      activeSearchEditEl = null;
    }
    document.querySelectorAll<HTMLElement>('[data-search-nav-mode="true"]').forEach((field) => {
      clearSearchNavMode(field);
    });
  }, [enabled]);

  useEffect(() => {
    if (!remoteBackEnabled) return;
    const owner = {};
    const entry: RemoteBackEntry = {
      owner,
      onBack: () => runTvBack(onBackRef.current, onBackToNavRef.current),
      onBackToNav: hasOnBackToNav ? () => onBackToNavRef.current?.() : undefined,
      wrap,
    };
    remoteBackStack.push(entry);
    return () => {
      const idx = remoteBackStack.findIndex((item) => item.owner === owner);
      if (idx >= 0) remoteBackStack.splice(idx, 1);
    };
  }, [remoteBackEnabled, wrap, hasOnBackToNav]);

  // Focus styling needs input modality and focus tracking even when TV keyboard navigation is disabled.
  useEffect(() => {
    modalityListenersCount += 1;
    if (modalityListenersCount === 1) {
      let focusOutRaf = 0;
      const onPointerDown = (e: PointerEvent) => {
        if (!e.isTrusted) return;
        setPointerModality();
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!e.isTrusted) return;
        notePointerMove(e.screenX, e.screenY);
      };
      const onWheel = (e: WheelEvent) => {
        if (!e.isTrusted) return;
        setPointerModality();
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Tab") setKeysModality();
      };
      const onFocusIn = (e: FocusEvent) => {
        const field = e.target instanceof HTMLElement ? e.target : null;
        if (inputModality !== "keys" || !field) return;
        if (pointerShown()) return;
        if (field.matches("[data-tv-text-auto]") || activeSearchEditEl === field) {
          clearTvFocusRing();
          notifyFocusChange();
          return;
        }

        if (!navEnabled || !isSearchLikeField(field) || !field.closest("[data-tv-text-field]")) {
          if (field === lastFocusedEl && field.getAttribute("data-tv-focused") === "true") return;
          clearTvFocusRing(field);
          if (
            isVisible(field) &&
            field !== document.body &&
            field !== document.documentElement &&
            (!field.matches('[tabindex="-1"]') || field.hasAttribute("data-focusable"))
          ) {
            field.setAttribute("data-tv-focused", "true");
            lastFocusedEl = field;
            const r = getRect(field);
            if (r.width > 0 && r.height > 0) {
              lastFocusedRect = { cx: r.cx, cy: r.cy, zone: zoneOf(field) };
            }
          }
          reflectCardFocus();
          notifyFocusChange();
          return;
        }

        const visual = getSearchFocusVisual(field);
        const alreadyMarked =
          field.hasAttribute("data-search-nav-mode") &&
          field.hasAttribute("data-tv-focused") &&
          visual?.hasAttribute("data-tv-search-nav-focused");
        if (!alreadyMarked) focusElement(field, "nearest");
      };
      const onFocusOut = () => {
        if (inputModality !== "keys") return;
        if (focusOutRaf) window.cancelAnimationFrame(focusOutRaf);
        focusOutRaf = window.requestAnimationFrame(() => {
          focusOutRaf = 0;
          if (inputModality !== "keys") return;
          const active = document.activeElement;
          if (
            !(active instanceof HTMLElement) ||
            active === document.body ||
            active === document.documentElement
          ) {
            clearTvFocusRing();
            return;
          }
          reflectCardFocus();
          notifyFocusChange();
        });
      };

      window.addEventListener("pointerdown", onPointerDown, true);
      window.addEventListener("pointermove", onPointerMove, true);
      window.addEventListener("wheel", onWheel, { capture: true, passive: true });
      window.addEventListener("keydown", onKeyDown, true);
      window.addEventListener("focusin", onFocusIn, true);
      window.addEventListener("focusout", onFocusOut, true);
      window.addEventListener("focusin", reflectCardFocus, true);
      window.addEventListener("focusout", reflectCardFocus, true);

      modalityListenersCleanup = () => {
        if (focusOutRaf) {
          window.cancelAnimationFrame(focusOutRaf);
          focusOutRaf = 0;
        }
        window.removeEventListener("pointerdown", onPointerDown, true);
        window.removeEventListener("pointermove", onPointerMove, true);
        window.removeEventListener("wheel", onWheel, true);
        window.removeEventListener("keydown", onKeyDown, true);
        window.removeEventListener("focusin", onFocusIn, true);
        window.removeEventListener("focusout", onFocusOut, true);
        window.removeEventListener("focusin", reflectCardFocus, true);
        window.removeEventListener("focusout", reflectCardFocus, true);
      };
    }

    return () => {
      modalityListenersCount = Math.max(0, modalityListenersCount - 1);
      if (modalityListenersCount === 0) {
        modalityListenersCleanup?.();
        modalityListenersCleanup = null;
      }
    };
  }, []);

  // Restore visual TV focus cleanly when the window regains focus or returns from minimize.
  useEffect(() => {
    restoreListenersCount += 1;
    if (restoreListenersCount === 1) {
      let rafId = 0;
      let settleTimer = 0;

      const recoverFocus = () => {
        if (inputModality !== "keys" || (!navEnabled && !hasTvNavigationIntent) || isBigPictureActive()) {
          return;
        }
        if (lastFocusedEl?.isConnected && isVisible(lastFocusedEl)) {
          focusElement(lastFocusedEl, "none");
          return;
        }
        const root = getActiveModal(null) ?? getTopFocusScope() ?? document;
        const zoneCandidates = lastFocusedRect
          ? getFocusableInZone(lastFocusedRect.zone, root)
          : [];
        const pool = zoneCandidates.length > 0 ? zoneCandidates : getFocusable(root);
        const visiblePool = pool.filter((el) => isOnScreen(el, 0));
        const candidates = visiblePool.length > 0 ? visiblePool : pool;
        const target =
          (lastFocusedRect ? findNearestToPoint(lastFocusedRect, candidates) : null) ??
          getInitialFocus(candidates);
        if (target) focusElement(target, "none");
        else notifyFocusChange();
      };

      const handleWindowRestore = () => {
        restorePointerGuardUntil = performance.now() + WINDOW_RESTORE_POINTER_GUARD_MS;
        lastPointerMoveX = null;
        lastPointerMoveY = null;
        if (inputModality !== "keys" || (!navEnabled && !hasTvNavigationIntent) || isBigPictureActive()) {
          return;
        }
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(settleTimer);
        rafId = window.requestAnimationFrame(() => {
          recoverFocus();
          settleTimer = window.setTimeout(recoverFocus, 260);
        });
      };

      const onVisibilityChange = () => {
        if (document.visibilityState === "visible") handleWindowRestore();
      };

      window.addEventListener("focus", handleWindowRestore);
      document.addEventListener("visibilitychange", onVisibilityChange);

      let unlistenActivity: (() => void) | undefined;
      let cancelled = false;
      if ("__TAURI_INTERNALS__" in window) {
        void listen<{ focused: boolean; minimized: boolean }>(
          "harbor://window-activity",
          (event) => {
            if (event.payload.focused && !event.payload.minimized) {
              handleWindowRestore();
            }
          },
        )
          .then((raw) => {
            const safe = makeSafeTauriUnlisten(raw);
            if (cancelled) safe();
            else unlistenActivity = safe;
          })
          .catch(() => {});
      }

      restoreListenersCleanup = () => {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(settleTimer);
        window.removeEventListener("focus", handleWindowRestore);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        unlistenActivity?.();
      };
    }

    return () => {
      restoreListenersCount = Math.max(0, restoreListenersCount - 1);
      if (restoreListenersCount === 0) {
        restoreListenersCleanup?.();
        restoreListenersCleanup = null;
      }
    };
  }, []);

  // F6 is WebView2 pane-focus: on this frameless window it tears down the
  // renderer instead. Nothing binds F6, so swallow it before default handling.
  useEffect(() => {
    const swallowF6 = (e: KeyboardEvent) => {
      if (e.key !== "F6" || e.defaultPrevented) return;
      e.preventDefault();
    };
    window.addEventListener("keydown", swallowF6);
    return () => window.removeEventListener("keydown", swallowF6);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const runBack = () => runTvBack(onBackRef.current, onBackToNavRef.current);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isBindingCapture()) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      // These portals own their nearest-layer Back behavior. App's capture
      // listener mounts first, so even Escape must reach the owning surface.
      if (document.querySelector(CONTEXT_INPUT_SELECTOR)) {
        if (isBackKey(e) && e.key !== "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          dispatchTvNav("back", e.repeat);
        }
        return;
      }

      // Tab is native keyboard navigation, but does not call moveFocus().
      // Restore keyboard modality so its focus cues are not hidden after mouse use.
      if (e.key === "Tab") setKeysModality();
      reflectCardFocus();

      const target = e.target instanceof HTMLElement ? e.target : null;
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;

      const activeIsSearch = isSearchLikeField(active);
      const isEditingSearch = !!activeSearchEditEl && activeSearchEditEl === active;
      const isNavigatingSearch =
        activeIsSearch &&
        !!active?.hasAttribute("data-search-nav-mode") &&
        !e.isComposing &&
        e.key !== "Process" &&
        document.hasFocus();

      const isSearchOverlayAutoText =
        !!active &&
        active.matches("[data-tv-text-auto]") &&
        !!active.closest("[data-search-overlay]");

      /*
       * Search Overlay is a direct typing surface, not a TV navigation surface.
       * Keep the global Back/Escape behavior, but pass every other key directly
       * to the input, including arrows, text, Enter and Backspace.
       */
      if (isSearchOverlayAutoText) {
        clearSearchNavMode(active);
        activeSearchEditEl = active;
        active.removeAttribute("data-tv-focused");
        active.setAttribute("data-search-editing", "true");
        // Drop stale rings elsewhere, then ring this field's own container.
        clearSearchVisualFocus();
        markSearchEditingVisual(active);

        if (isBackKey(e)) {
          e.preventDefault();
          e.stopPropagation();
          active.removeAttribute("data-search-editing");
          activeSearchEditEl = null;
          runBack();
        } else if (e.key === "ArrowDown" && arrowsRef.current) {
          e.preventDefault();
          e.stopPropagation();
          moveFocus("down", wrapRef.current);
        }
        return;
      }

      if (e.key === "Escape" && isEditingSearch) {
        e.preventDefault();
        e.stopPropagation();
        SFX.close();
        exitSearchEditMode();
        return;
      }

      if (isBackKey(e)) {
        // Always swallow Back/Escape so WebView/OS never treat it as close-app.
        e.preventDefault();
        e.stopPropagation();
        // A held key repeats keydown. Once the first press closes the top layer
        // (e.g. player chat history), a repeat would fall through to leaving
        // the player. The player's own shortcut handler ignores repeats too.
        if (e.repeat) return;
        runBack();
        return;
      }

      const targetIsRange =
        target instanceof HTMLInputElement &&
        target.type === "range" &&
        !target.disabled &&
        document.activeElement === target;

      const targetIsSelect =
        target instanceof HTMLSelectElement &&
        !target.disabled &&
        document.activeElement === target;

      const dir = getDirection(e);

      if (dir && (targetIsRange || targetIsSelect)) {
        if (!arrowsRef.current) return;
        if (targetIsRange && (dir === "left" || dir === "right")) return;
        e.preventDefault();
        e.stopPropagation();
        moveFocus(dir, wrapRef.current);
        return;
      }

      if (dir && activeIsSearch && !isEditingSearch) {
        if (!arrowsRef.current) return;
        e.preventDefault();
        e.stopPropagation();
        moveFocus(dir, wrapRef.current);
        return;
      }

      if (!isNavigatingSearch && !shouldHandleGlobalKeyboardEvent(e)) return;
      if (isLocallyManaged(target)) return;
      if (activeIsSearch && isEditingSearch) return;
      if (isEditable(target) && !isSearchLikeField(target)) return;

      if (dir) {
        if (!arrowsRef.current) return;
        e.preventDefault();
        e.stopPropagation();
        moveFocus(dir, wrapRef.current);
        return;
      }

      const isCenter =
        CENTER_KEYCODES.has(e.keyCode) ||
        e.key === "Enter" ||
        e.code === "Enter" ||
        e.key === " " ||
        e.code === "Space";

      if (activeIsSearch && !isEditingSearch && !isCenter) {
        const wouldEditText =
          e.key.length === 1 ||
          e.key === "Backspace" ||
          e.key === "Delete" ||
          e.key === "Home" ||
          e.key === "End";

        if (wouldEditText) {
          e.preventDefault();
          e.stopPropagation();
        }
        return;
      }

      if (!isCenter) return;
      if (isLocallyManaged(target)) return;

      const currentActive =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!currentActive) return;

      if (isSearchLikeField(currentActive)) {
        e.preventDefault();
        e.stopPropagation();
        SFX.open();
        enterSearchEditMode(currentActive);
        return;
      }

      if (isEditable(currentActive) && !isSearchLikeField(currentActive)) return;

      const nativeClickable = currentActive.matches(
        'button, a[href], input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"]',
      );
      if (e.key === " " && nativeClickable) return;
      if (e.key === "Enter" && nativeClickable) return;

      e.preventDefault();
      e.stopPropagation();
      currentActive.click();
    };

    const onBeforeInput = (e: InputEvent) => {
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!active || !isSearchLikeField(active)) return;
      if (!active.hasAttribute("data-search-nav-mode")) return;

      e.preventDefault();
      e.stopPropagation();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isTrusted) return;
      setPointerModality();
      const pointerTarget = e.target instanceof HTMLElement ? e.target : null;
      const clickedTextField = pointerTarget?.closest<HTMLElement>("input, textarea");
      const clickedSearch =
        clickedTextField && isSearchLikeField(clickedTextField) ? clickedTextField : null;

      if (activeSearchEditEl && activeSearchEditEl !== clickedSearch) {
        activeSearchEditEl.removeAttribute("data-search-editing");
        setSearchNavMode(activeSearchEditEl);
        activeSearchEditEl = null;
      }

      clearTvFocusRing();

      // Mouse/touch on any supported search/text field enters editing mode
      // immediately without requiring Enter or Space.
      if (clickedSearch) {
        clearSearchNavMode(clickedSearch);

        window.requestAnimationFrame(() => {
          enterSearchEditMode(clickedSearch);
        });
        return;
      }

      // Clicking anywhere else exits TV navigation focus.
      window.requestAnimationFrame(() => {
        clearTvFocusRing();

        const focused =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;

        // Menus and embedded surfaces own focus; blurring their host can close
        // a menu before the pointer's click reaches the selected item.
        if (focused && !isEditable(focused) && !isLocallyManaged(focused)) focused.blur();
      });
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("beforeinput", onBeforeInput, true);
    window.addEventListener("pointerdown", onPointerDown, true);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("beforeinput", onBeforeInput, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      if (activeSearchEditEl) {
        activeSearchEditEl.removeAttribute("data-search-editing");
        activeSearchEditEl = null;
      }

      document.querySelectorAll<HTMLElement>('[data-search-nav-mode="true"]').forEach((field) => {
        clearSearchNavMode(field);
      });
    };
    // onBack/onBackToNav are mirrored into refs — omit them so unstable inline
    // callbacks (for example, in the player) do not rebind the capture listener.
  }, [enabled, wrap, arrows]);
}

const TV_NAV_KEY: Record<Dir | "back" | "prevTab" | "nextTab" | "options", string> = {
  up: "ArrowUp",
  down: "ArrowDown",
  left: "ArrowLeft",
  right: "ArrowRight",
  back: "Escape",
  prevTab: "PageUp",
  nextTab: "PageDown",
  options: "ContextMenu",
};

/**
 * Gamepad / remote entry point.
 * Direct movement keeps smooth HTPC behavior, while auxiliary buttons
 * dispatch synthetic key events.
 */
export function dispatchTvNav(
  action: Dir | "select" | "back" | "home" | "prevTab" | "nextTab" | "options",
  repeat = false,
): void {
  hasTvNavigationIntent = true;
  setKeysModality();
  hidePhysicalCursor();
  const hoverAnchor = hoveredEl;
  if (
    typeof window !== "undefined" &&
    (action === "up" ||
      action === "down" ||
      action === "left" ||
      action === "right" ||
      action === "home" ||
      action === "prevTab" ||
      action === "nextTab" ||
      action === "options")
  ) {
    window.dispatchEvent(new Event(POINTER_YIELD_EVENT));
  }
  const contextLayer = document.querySelector(CONTEXT_INPUT_SELECTOR);
  if (contextLayer) {
    hoveredEl = null;
    const active = document.activeElement;
    const sink = active instanceof HTMLElement ? active : window;
    const key = action === "select" ? "Enter" : action === "home" ? "Home" : TV_NAV_KEY[action];
    if (key) {
      const event = new KeyboardEvent("keydown", {
        key,
        code: key,
        bubbles: true,
        cancelable: true,
        repeat,
      });
      sink.dispatchEvent(event);
      // Synthetic Enter has no native button activation. Give the owning layer
      // first refusal, then activate its still-focused command exactly once.
      if (
        action === "select" &&
        !repeat &&
        !event.defaultPrevented &&
        active instanceof HTMLElement &&
        active.isConnected &&
        document.activeElement === active &&
        active.closest("[data-harbor-context-layer],[data-harbor-image-viewer]") &&
        !isEditable(active)
      )
        active.click();
    }
    return;
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("harbor:user-activity"));
  }

  const topPlayerScope = getTopPlayerScope();
  const bypassBpShell =
    topPlayerScope === "lookup-popup" ||
    topPlayerScope === "sub-popover" ||
    topPlayerScope === "controller-keyboard";

  if (isBigPictureActive() && !bypassBpShell) {
    hoveredEl = null;
    if (action === "home") {
      if (!repeat) resetBigPictureToHome();
      return;
    }
    if (action === "select") {
      const init = { key: "Enter", code: "Enter", bubbles: true, cancelable: true, repeat };
      window.dispatchEvent(new KeyboardEvent("keydown", init));
      window.dispatchEvent(
        new KeyboardEvent("keyup", { key: "Enter", code: "Enter", bubbles: true, cancelable: true }),
      );
      return;
    }
    if (action === "back") {
      const event = new KeyboardEvent("keydown", {
        key: "Escape",
        code: "Escape",
        bubbles: true,
        cancelable: true,
        repeat,
      });
      window.dispatchEvent(event);
      if (!event.defaultPrevented && !repeat) runBpBack();
      return;
    }
    const key = TV_NAV_KEY[action];
    if (key) {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true, repeat }),
      );
    }
    return;
  }

  if (action === "home") {
    const homeNav = document.querySelector('[data-harbor-nav="home"]');
    if (homeNav instanceof HTMLElement) homeNav.click();
    return;
  }

  if (action === "select") {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const target = hoveredEl ?? active;

    if (target && isSearchLikeField(target)) {
      SFX.open();
      enterSearchEditMode(target);
      return;
    }

    if (target && !isEditable(target)) {
      if (target !== active) focusElement(target, "none");
      else if ((navEnabled || inputModality === "keys") && !navOwnsFocus(target))
        focusElement(target, "none");
      target.click();
    }
    return;
  }

  const remoteBack = currentRemoteBackFns();

  if (action === "back") {
    const handled = remoteBack.onBack?.() ?? false;
    if (handled) return;
    if (remoteBack.onBackToNav) remoteBack.onBackToNav();
    else focusNavChrome();
    return;
  }

  const anchor = hoveredEl ?? hoverAnchor;
  const fromHover = !!anchor;
  if (anchor) {
    anchor.focus({ preventScroll: true });
    hoveredEl = null;
  }

  if ((action === "left" || action === "right") && !fromHover) {
    const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (isRangeInput(activeEl) && !activeEl.disabled) {
      if (stepRangeInput(activeEl, action)) {
        SFX.navigate(action, "light");
      }
      notifyFocusChange();
      return;
    }
    if (activeEl?.matches('[role="slider"][data-tv-slider-axis="horizontal"]')) {
      const key = TV_NAV_KEY[action];
      if (key) {
        const ev = new KeyboardEvent("keydown", {
          key,
          code: key,
          bubbles: true,
          cancelable: true,
          repeat,
        });
        activeEl.dispatchEvent(ev);
        if (ev.defaultPrevented) {
          SFX.navigate(action, "light");
          notifyFocusChange();
          return;
        }
      }
    }
  }

  if ((action === "up" || action === "down") && !fromHover) {
    const activeEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (activeEl?.matches('[role="slider"][data-tv-slider-axis="vertical"]')) {
      const key = TV_NAV_KEY[action];
      if (key) {
        const ev = new KeyboardEvent("keydown", {
          key,
          code: key,
          bubbles: true,
          cancelable: true,
          repeat,
        });
        activeEl.dispatchEvent(ev);
        if (ev.defaultPrevented) {
          SFX.navigate(action, "light");
          notifyFocusChange();
          return;
        }
      }
    }
  }

  if (action === "up" || action === "down" || action === "left" || action === "right") {
    suppressFocusScroll = fromHover;
    moveFocus(action, remoteBack.wrap ?? true);
    suppressFocusScroll = false;
    return;
  }

  const key = TV_NAV_KEY[action];
  if (key) {
    suppressFocusScroll = fromHover;
    if (action === "options") {
      closeHoverPreview("hard");
      const sink: EventTarget =
        document.activeElement instanceof HTMLElement ? document.activeElement : document;
      sink.dispatchEvent(
        new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true, repeat }),
      );
    } else {
      window.dispatchEvent(
        new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true, repeat }),
      );
    }
    suppressFocusScroll = false;
  }
}
