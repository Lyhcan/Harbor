import {
  getTopPlayerScope,
  getTopPlayerScopeContainer,
  type PlayerInputScopeKind,
} from "@/lib/player/input-scope";
import { getSubtitleHistoryUiState } from "@/lib/player/subtitle-history-ui";

export const GAMEPAD_SCROLL_EVENT = "harbor:gamepad-scroll";

const SCROLLABLE_OVERFLOW = /(auto|scroll|overlay)/;
const MODAL_SELECTORS =
  '.hb-lookup-popup, [data-harbor-context-layer], [role="dialog"][aria-modal="true"], [role="dialog"], [data-tv-focus-scope]:not([data-harbor-player])';

function isElementHidden(el: HTMLElement): boolean {
  if (!el.isConnected) return true;
  if (el.closest("[hidden], [inert], [aria-hidden='true'], [data-layer-inactive], .hidden")) {
    return true;
  }
  const style = getComputedStyle(el);
  return style.display === "none" || style.visibility === "hidden";
}

export function isVerticallyScrollable(el: HTMLElement | null): boolean {
  if (!el || !el.isConnected) return false;
  if (el.closest("[hidden], [inert], [data-layer-inactive], .hidden")) return false;
  if (el.scrollHeight <= el.clientHeight + 1) return false;

  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;

  if (el === document.scrollingElement) {
    return /(auto|scroll|overlay|visible)/.test(style.overflowY);
  }
  // Explicitly require scrollable overflowY so horizontal shelf rows with
  // overflow-y: hidden (even if scrollHeight slightly exceeds clientHeight)
  // are never captured as vertical scroll targets.
  return SCROLLABLE_OVERFLOW.test(style.overflowY);
}

function findScrollableAncestor(
  start: HTMLElement | null,
  boundary?: HTMLElement | null,
): HTMLElement | null {
  let el: HTMLElement | null = start;
  while (el && el !== document.documentElement) {
    if (el === document.body && !boundary) break;
    if (isVerticallyScrollable(el)) return el;
    if (boundary && el === boundary) break;
    el = el.parentElement;
  }
  return null;
}

function findScrollableDescendant(container: HTMLElement): HTMLElement | null {
  if (isVerticallyScrollable(container)) return container;
  let best: HTMLElement | null = null;
  let bestSlack = 0;
  for (const el of container.querySelectorAll<HTMLElement>("*")) {
    if (!isVerticallyScrollable(el)) continue;
    const slack = el.scrollHeight - el.clientHeight;
    if (slack > bestSlack) {
      bestSlack = slack;
      best = el;
    }
  }
  return best;
}

export function findActiveScrollModal(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const candidates = Array.from(document.querySelectorAll<HTMLElement>(MODAL_SELECTORS)).filter(
    (el) => !isElementHidden(el),
  );
  return candidates.length > 0 ? candidates[candidates.length - 1]! : null;
}

export type ResolveScrollTargetOptions = {
  pointerVisible: boolean;
  pointerHit?: HTMLElement | null;
  pointerX: number;
  pointerY: number;
  inPlayer: boolean;
  activeElement?: Element | null;
};

export function isHorizontallyScrollable(el: HTMLElement | null): boolean {
  if (!el || !el.isConnected) return false;
  if (el.closest("[hidden], [inert], [data-layer-inactive], .hidden")) return false;
  if (el.scrollWidth <= el.clientWidth + 1) return false;

  const style = getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden") return false;

  return SCROLLABLE_OVERFLOW.test(style.overflowX);
}

function findHorizontalScrollableAncestor(
  start: HTMLElement | null,
  boundary?: HTMLElement | null,
): HTMLElement | null {
  let el: HTMLElement | null = start;
  while (el && el !== document.documentElement) {
    if (el === document.body && !boundary) break;
    if (isHorizontallyScrollable(el)) return el;
    if (boundary && el === boundary) break;
    el = el.parentElement;
  }
  return null;
}

function isRangeOrTextControl(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return true;
  if (el instanceof HTMLInputElement) {
    const type = (el.getAttribute("type") || "text").toLowerCase();
    return type === "range" || !["button", "checkbox", "radio", "submit", "reset"].includes(type);
  }
  return false;
}

export function resolveHorizontalScrollTarget(opts: ResolveScrollTargetOptions): HTMLElement | null {
  if (typeof document === "undefined") return null;

  if (opts.pointerVisible) {
    const hit =
      opts.pointerHit && opts.pointerHit.isConnected
        ? opts.pointerHit
        : (document.elementFromPoint(opts.pointerX, opts.pointerY) as HTMLElement | null);
    if (hit) {
      const underPointer = findHorizontalScrollableAncestor(hit);
      if (underPointer) return underPointer;
    }
  }

  const modal = findActiveScrollModal();
  if (modal) {
    if (opts.activeElement instanceof HTMLElement && modal.contains(opts.activeElement)) {
      if (isRangeOrTextControl(opts.activeElement)) return null;
      const fromActive = findHorizontalScrollableAncestor(opts.activeElement, modal);
      if (fromActive) return fromActive;
    }
    if (opts.inPlayer) return null;
  }

  if (opts.inPlayer) return null;

  if (
    opts.activeElement instanceof HTMLElement &&
    opts.activeElement !== document.body &&
    opts.activeElement !== document.documentElement
  ) {
    if (isRangeOrTextControl(opts.activeElement)) return null;
    const fromFocus = findHorizontalScrollableAncestor(opts.activeElement);
    if (fromFocus) return fromFocus;
  }

  return null;
}

export function isSubtitleHistoryAnalogScrollAllowed(params: {
  inPlayer: boolean;
  historyOpen: boolean;
  topScope: PlayerInputScopeKind;
}): boolean {
  return (
    params.inPlayer &&
    params.historyOpen &&
    (params.topScope === "subtitle-history" ||
      params.topScope === "player-idle" ||
      params.topScope === "player-chrome")
  );
}

export function findVisibleSubtitleHistoryList(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  const el = document.querySelector<HTMLElement>("[data-hb-subtitle-history-list]");
  if (!el || isElementHidden(el) || !isVerticallyScrollable(el)) return null;
  return el;
}

export function resolveScrollTarget(opts: ResolveScrollTargetOptions): HTMLElement | null {
  if (typeof document === "undefined") return null;

  if (opts.inPlayer) {
    const scope = getTopPlayerScope();
    if (scope === "lookup-popup") {
      const scopedPopup = getTopPlayerScopeContainer();
      const popup =
        scopedPopup && !isElementHidden(scopedPopup)
          ? scopedPopup
          : Array.from(document.querySelectorAll<HTMLElement>(".hb-lookup-popup")).find(
              (el) => !isElementHidden(el),
            ) ?? null;
      if (popup && isVerticallyScrollable(popup)) return popup;
    }
    if (
      scope === "sub-popover" ||
      scope === "modal-dialog" ||
      scope === "player-menu" ||
      scope === "controller-keyboard"
    ) {
      const container = getTopPlayerScopeContainer();
      if (container && !isElementHidden(container)) {
        if (opts.activeElement instanceof HTMLElement && container.contains(opts.activeElement)) {
          const fromActive = findScrollableAncestor(opts.activeElement, container);
          if (fromActive) return fromActive;
        }
        const inScope = findScrollableDescendant(container);
        if (inScope) return inScope;
      }
      return null;
    }
    if (scope === "subtitle-history") {
      const popup =
        Array.from(document.querySelectorAll<HTMLElement>(".hb-lookup-popup")).find(
          (el) => !isElementHidden(el) && isVerticallyScrollable(el),
        ) ?? null;
      if (popup) return popup;
      const container = getTopPlayerScopeContainer();
      if (container && !isElementHidden(container)) {
        if (opts.activeElement instanceof HTMLElement && container.contains(opts.activeElement)) {
          const fromActive = findScrollableAncestor(opts.activeElement, container);
          if (fromActive) return fromActive;
        }
        const inScope = findScrollableDescendant(container);
        if (inScope) return inScope;
      }
      return findVisibleSubtitleHistoryList();
    }
  }

  if (opts.pointerVisible) {
    const hit =
      opts.pointerHit && opts.pointerHit.isConnected
        ? opts.pointerHit
        : (document.elementFromPoint(opts.pointerX, opts.pointerY) as HTMLElement | null);
    if (hit) {
      const underPointer = findScrollableAncestor(hit);
      if (underPointer) return underPointer;
    }
  }

  const modal = findActiveScrollModal();
  if (modal) {
    if (opts.activeElement instanceof HTMLElement && modal.contains(opts.activeElement)) {
      const fromActive = findScrollableAncestor(opts.activeElement, modal);
      if (fromActive) return fromActive;
    }
    const inModal = findScrollableDescendant(modal);
    if (inModal) return inModal;
    if (opts.inPlayer) return null;
  }

  // Respect the player during clean playback: without a visible cursor over a
  // scrollable area, an open scrollable modal/popup, or visible subtitle history,
  // never scroll behind it.
  if (opts.inPlayer) {
    if (
      isSubtitleHistoryAnalogScrollAllowed({
        inPlayer: true,
        historyOpen: getSubtitleHistoryUiState().open,
        topScope: getTopPlayerScope(),
      })
    ) {
      return findVisibleSubtitleHistoryList();
    }
    return null;
  }

  if (
    opts.activeElement instanceof HTMLElement &&
    opts.activeElement !== document.body &&
    opts.activeElement !== document.documentElement
  ) {
    const fromFocus = findScrollableAncestor(opts.activeElement);
    if (fromFocus) return fromFocus;
  }

  const activeMain = document.querySelector<HTMLElement>(".harbor-layer-active main");
  if (activeMain && !isElementHidden(activeMain)) {
    const mainScroller = findScrollableDescendant(activeMain);
    if (mainScroller) return mainScroller;
  }

  const root = document.scrollingElement;
  return root instanceof HTMLElement && isVerticallyScrollable(root) ? root : null;
}
