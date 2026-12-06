import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { TvModalClose } from "@/components/tv-modal-close";
import { pushBackHandler } from "@/lib/back-intercept";
import {
  captureFocusReturn,
  getFocusable,
  getTvFocusState,
  tvFocus,
} from "@/lib/keyboard-navigation";

const EXIT_MS = 190;

export function useModalExit(onClose: () => void, open = true) {
  const [closing, setClosing] = useState(false);
  const fired = useRef(false);
  const close = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    setClosing(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    fired.current = false;
    setClosing(false);
  }, [open]);

  useEffect(() => {
    if (!closing) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(onClose, reduce ? 0 : EXIT_MS);
    return () => window.clearTimeout(id);
  }, [closing, onClose]);

  return { closing, close };
}

export function useEscape(
  onDismiss: () => void,
  active = true,
  scope?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if ((e.target as Element | null)?.closest?.("[data-dropdown-menu]")) return;
      if (scope) {
        // A nested career profile must not dismiss the event behind it as well.
        const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
        if (dialogs[dialogs.length - 1] !== scope.current) return;
      }
      e.stopImmediatePropagation();
      onDismiss();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onDismiss, active, scope]);
}

export function ModalShell({
  closing,
  onDismiss,
  width = 640,
  labelledBy,
  backdropClassName,
  portalTarget,
  dismissOnBackdrop = true,
  children,
}: {
  closing: boolean;
  onDismiss: () => void;
  width?: number;
  labelledBy?: string;
  backdropClassName?: string;
  portalTarget?: Element;
  /**
   * Off for a dialog holding state a stray click must not destroy. The backdrop then
   * becomes a drag region instead, so the window can still be moved around the dialog.
   */
  dismissOnBackdrop?: boolean;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useEscape(onDismiss, true, dialogRef);

  useEffect(() => captureFocusReturn(), []);

  useEffect(() => {
    return pushBackHandler(() => {
      if ((document.activeElement as Element | null)?.closest?.("[data-dropdown-menu]")) {
        return false;
      }
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== dialogRef.current) return false;
      onDismiss();
      return true;
    });
  }, [onDismiss]);

  useEffect(() => {
    if (closing) return;
    const id = window.requestAnimationFrame(() => {
      const root = dialogRef.current;
      if (!root || !root.isConnected) return;
      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        root.contains(active) &&
        !active.matches('[tabindex="-1"]:not([data-focusable="true"])')
      )
        return;
      if (root.querySelector("[autofocus]")) return;
      if (getTvFocusState().modality !== "keys") return;
      const target =
        root.querySelector<HTMLElement>("[data-tv-initial-focus]") ??
        getFocusable(root)[0] ??
        null;
      if (target) tvFocus(target);
    });
    return () => window.cancelAnimationFrame(id);
  }, [closing]);

  return createPortal(
    <div
      className={`fixed inset-0 z-[240] grid place-items-center p-8 ${backdropClassName ?? ""} ${
        closing ? "animate-scrim-out" : "animate-scrim-in"
      }`}
      data-harbor-modal
      data-tauri-drag-region={dismissOnBackdrop ? undefined : ""}
      onMouseDown={(e) => {
        if (dismissOnBackdrop && e.target === e.currentTarget) onDismiss();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        data-tv-focus-scope={closing ? undefined : "true"}
        onMouseDown={(e) => e.stopPropagation()}
        style={{ width: `min(${width}px, 100%)` }}
        className={`flex max-h-[86vh] flex-col overflow-hidden rounded-md bg-surface ${
          closing ? "animate-dialog-out" : "animate-dialog-in"
        }`}
      >
        <TvModalClose onClose={onDismiss} label="Close" />
        {children}
      </div>
    </div>,
    portalTarget ?? document.body,
  );
}
