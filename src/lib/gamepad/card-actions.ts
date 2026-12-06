import { closeHoverPreview } from "@/lib/hover-preview/store";
import { dispatchTvNav } from "@/lib/keyboard-navigation";
import {
  DEFAULT_CONTROLLER_CARD_HOLD_ACTION,
  DEFAULT_CONTROLLER_CARD_SECONDARY_ACTION,
  DEFAULT_CONTROLLER_CONTINUE_TAP_ACTION,
  sanitizeControllerCardHoldAction,
  sanitizeControllerCardSecondaryAction,
  sanitizeControllerContinueTapAction,
  type CardActionDetail,
  type CardActionHostKind,
  type CardActionKind,
  type CardActionTrigger,
  type ControllerCardHoldAction,
  type ControllerCardSecondaryAction,
  type ControllerContinueTapAction,
} from "./card-actions-config";
import { POINTER_YIELD_EVENT } from "./pointer-target";

export {
  DEFAULT_CONTROLLER_CARD_HOLD_ACTION,
  DEFAULT_CONTROLLER_CARD_SECONDARY_ACTION,
  DEFAULT_CONTROLLER_CONTINUE_TAP_ACTION,
  sanitizeControllerCardHoldAction,
  sanitizeControllerCardSecondaryAction,
  sanitizeControllerContinueTapAction,
};
export type {
  CardActionDetail,
  CardActionHostKind,
  CardActionKind,
  CardActionTrigger,
  ControllerCardHoldAction,
  ControllerCardSecondaryAction,
  ControllerContinueTapAction,
};

export const CARD_HOLD_MS = 420;
export const CARD_HOLD_VISUAL_DELAY_MS = 110;
export const CARD_ACTION_EVENT = "harbor:card-action";
export const CARD_ACTION_HOST_ATTR = "data-card-action-host";
export const CARD_HOLDING_ATTR = "data-pad-holding";

export function findCardActionHost(el: Element | null): HTMLElement | null {
  return el instanceof HTMLElement ? el.closest<HTMLElement>(`[${CARD_ACTION_HOST_ATTR}]`) : null;
}

export function cardActionHostKind(el: HTMLElement | null): CardActionHostKind | null {
  const kind = el?.getAttribute(CARD_ACTION_HOST_ATTR);
  return kind === "continue" || kind === "media" ? kind : null;
}

/**
 * Triggers a configured card action on a focused card host, closing any active
 * hover preview first so expanded overlays never linger behind context menus
 * or navigation transitions.
 */
export function dispatchCardAction(
  host: HTMLElement,
  action: CardActionKind,
  trigger: CardActionTrigger,
): boolean {
  closeHoverPreview("hard");
  if (action === "context-menu") {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(POINTER_YIELD_EVENT));
    }
    if (document.activeElement !== host) {
      host.focus({ preventScroll: true });
    }
    dispatchTvNav("options");
    return true;
  }
  const event = new CustomEvent<CardActionDetail>(CARD_ACTION_EVENT, {
    bubbles: true,
    cancelable: true,
    detail: { action, trigger },
  });
  host.dispatchEvent(event);
  return event.defaultPrevented;
}

type PendingSouthPress = {
  host: HTMLElement;
  continueTapAction: ControllerContinueTapAction;
  onImmediateSelect: () => void;
  visualTimer: number | null;
  holdTimer: number | null;
  fired: boolean;
};

export type SouthCardPressParams = {
  padId: number;
  host: HTMLElement | null;
  holdAction: ControllerCardHoldAction;
  continueTapAction: ControllerContinueTapAction;
  onCardAction: (host: HTMLElement, action: CardActionKind, trigger: CardActionTrigger) => void;
  onImmediateSelect: () => void;
};

/**
 * Coordinates short-tap vs long-press on `[data-card-action-host]` elements.
 * Guarantees 0 ms activation latency everywhere else (and when hold is "off").
 */
export function createSouthCardPressController(opts?: {
  holdMs?: number;
  visualDelayMs?: number;
}) {
  const holdMs = opts?.holdMs ?? CARD_HOLD_MS;
  const visualDelayMs = opts?.visualDelayMs ?? CARD_HOLD_VISUAL_DELAY_MS;
  const pending = new Map<number, PendingSouthPress>();

  const clearEntry = (padId: number, entry: PendingSouthPress) => {
    if (entry.visualTimer !== null) window.clearTimeout(entry.visualTimer);
    if (entry.holdTimer !== null) window.clearTimeout(entry.holdTimer);
    entry.visualTimer = null;
    entry.holdTimer = null;
    entry.host.removeAttribute(CARD_HOLDING_ATTR);
    pending.delete(padId);
  };

  const cancel = (padId?: number) => {
    if (padId !== undefined) {
      const entry = pending.get(padId);
      if (entry) clearEntry(padId, entry);
      return;
    }
    for (const [id, entry] of [...pending.entries()]) {
      clearEntry(id, entry);
    }
  };

  const onPress = ({
    padId,
    host,
    holdAction,
    continueTapAction,
    onCardAction,
    onImmediateSelect,
  }: SouthCardPressParams) => {
    cancel(padId);
    if (!host) {
      onImmediateSelect();
      return;
    }
    if (holdAction === "off") {
      if (cardActionHostKind(host) === "continue") {
        onCardAction(host, continueTapAction, "tap");
      } else {
        onImmediateSelect();
      }
      return;
    }

    const entry: PendingSouthPress = {
      host,
      continueTapAction,
      onImmediateSelect,
      visualTimer: null,
      holdTimer: null,
      fired: false,
    };

    entry.visualTimer = window.setTimeout(() => {
      entry.visualTimer = null;
      if (pending.get(padId) !== entry) return;
      if (!entry.host.isConnected || document.activeElement !== entry.host) {
        cancel(padId);
        return;
      }
      entry.host.setAttribute(CARD_HOLDING_ATTR, "true");
    }, visualDelayMs);

    entry.holdTimer = window.setTimeout(() => {
      entry.holdTimer = null;
      if (pending.get(padId) !== entry) return;
      const stillFocused = entry.host.isConnected && document.activeElement === entry.host;
      entry.fired = true;
      clearEntry(padId, entry);
      if (stillFocused) {
        onCardAction(entry.host, holdAction, "hold");
      }
    }, holdMs);

    pending.set(padId, entry);
  };

  const onRelease = (
    padId: number,
    onCardAction: (host: HTMLElement, action: CardActionKind, trigger: CardActionTrigger) => void,
  ): boolean => {
    const entry = pending.get(padId);
    if (!entry) return false;
    const alreadyFired = entry.fired;
    const stillFocused = entry.host.isConnected && document.activeElement === entry.host;
    clearEntry(padId, entry);
    if (!alreadyFired && stillFocused) {
      if (cardActionHostKind(entry.host) === "continue") {
        onCardAction(entry.host, entry.continueTapAction, "tap");
      } else {
        entry.onImmediateSelect();
      }
    }
    return true;
  };

  const cancelIfFocusChanged = (activeEl: Element | null) => {
    const currentHost = findCardActionHost(activeEl);
    for (const [padId, entry] of [...pending.entries()]) {
      if (entry.host !== currentHost || !entry.host.isConnected) {
        clearEntry(padId, entry);
      }
    }
  };

  const hasPending = (padId?: number): boolean => {
    if (padId !== undefined) return pending.has(padId);
    return pending.size > 0;
  };

  return {
    onPress,
    onRelease,
    cancel,
    cancelIfFocusChanged,
    hasPending,
  };
}
