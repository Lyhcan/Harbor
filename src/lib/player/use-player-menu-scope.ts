import { useEffect, useRef, type RefObject } from "react";
import {
  captureFocusReturn,
  focusFirstInScope,
  getTvFocusState,
} from "@/lib/keyboard-navigation";
import { pointerShown } from "@/lib/gamepad/pointer-target";
import {
  getTopPlayerScopeContainer,
  getTopPlayerScopeEntry,
  registerPlayerScope,
  type PlayerInputScopeKind,
} from "@/lib/player/input-scope";
import { noteOverlayDismiss } from "@/lib/player/overlay-dismiss";

export type UsePlayerMenuScopeOptions = {
  open: boolean;
  kind: Extract<
    PlayerInputScopeKind,
    "player-menu" | "modal-dialog" | "sub-popover" | "lookup-popup"
  >;
  containerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  keepChromeOpen?: boolean;
  parentScope?: PlayerInputScopeKind;
  autoFocus?: boolean | (() => boolean);
  initialFocusSelector?: string;
  restoreFocus?: boolean;
};

const BACK_KEYS = new Set(["Escape", "Esc", "BrowserBack", "GoBack", "Back"]);

export function usePlayerMenuScope({
  open,
  kind,
  containerRef,
  onClose,
  keepChromeOpen,
  parentScope,
  autoFocus,
  initialFocusSelector,
  restoreFocus = true,
}: UsePlayerMenuScopeOptions): void {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const autoFocusRef = useRef(autoFocus);
  autoFocusRef.current = autoFocus;

  useEffect(() => {
    if (!open || typeof window === "undefined") return;

    const container = containerRef.current;
    const hadScopeAttr = container?.hasAttribute("data-tv-focus-scope") ?? false;
    if (container) container.setAttribute("data-tv-focus-scope", "true");

    const restore = restoreFocus ? captureFocusReturn() : null;
    const holdChrome = keepChromeOpen ?? (kind === "player-menu" || kind === "modal-dialog");

    const dismiss = () => {
      noteOverlayDismiss();
      onCloseRef.current();
    };
    const unregister = registerPlayerScope({
      kind,
      container: () => containerRef.current,
      onDismiss: dismiss,
      keepChromeOpen: holdChrome,
      parentScope,
    });

    let rafId = 0;
    const shouldAutoFocus = () => {
      const opt = autoFocusRef.current;
      if (typeof opt === "function") return opt();
      if (typeof opt === "boolean") return opt;
      return getTvFocusState().modality === "keys" && !pointerShown();
    };

    if (shouldAutoFocus()) {
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = containerRef.current;
        if (!el || !el.isConnected) return;
        const top = getTopPlayerScopeEntry();
        if (!top || top.onDismiss !== dismiss) return;
        if (el.contains(document.activeElement)) return;
        focusFirstInScope(el, initialFocusSelector);
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (!BACK_KEYS.has(e.key)) return;
      const top = getTopPlayerScopeEntry();
      if (!top || top.onDismiss !== dismiss) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      dismiss();
    };
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown, true);
      unregister();
      if (container && !hadScopeAttr) {
        container.removeAttribute("data-tv-focus-scope");
      }
      if (restore && getTvFocusState().modality === "keys" && !pointerShown()) {
        queueMicrotask(() => {
          const active = document.activeElement;
          const nextContainer = getTopPlayerScopeContainer();
          const movedToHigherScope =
            nextContainer &&
            active instanceof HTMLElement &&
            active !== document.body &&
            nextContainer.contains(active);
          if (!movedToHigherScope) restore();
        });
      }
    };
  }, [
    open,
    kind,
    containerRef,
    keepChromeOpen,
    parentScope,
    initialFocusSelector,
    restoreFocus,
  ]);
}
