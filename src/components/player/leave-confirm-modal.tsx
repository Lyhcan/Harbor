import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import {
  closeLeaveConfirm,
  getLeaveConfirm,
  subscribeLeaveConfirm,
} from "@/lib/player/leave-confirm";
import { usePlayerMenuScope } from "@/lib/player/use-player-menu-scope";

export function LeaveConfirmModal() {
  const t = useT();
  const state = useSyncExternalStore(subscribeLeaveConfirm, getLeaveConfirm);
  const [remember, setRemember] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  usePlayerMenuScope({
    open: state.open,
    kind: "modal-dialog",
    containerRef: dialogRef,
    onClose: closeLeaveConfirm,
    keepChromeOpen: true,
    initialFocusSelector: "[data-leave-confirm-primary]",
  });

  useEffect(() => {
    if (state.open) setRemember(false);
  }, [state.open]);

  useEffect(() => {
    if (!state.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      const active = document.activeElement;
      if (
        active instanceof HTMLButtonElement ||
        (active instanceof HTMLInputElement && active.type === "checkbox")
      ) {
        if (dialogRef.current?.contains(active)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          active.click();
          return;
        }
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      const fn = state.onConfirm;
      closeLeaveConfirm();
      fn?.(remember);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [state.open, state.onConfirm, remember]);

  if (!state.open) return null;

  const leave = () => {
    const fn = state.onConfirm;
    closeLeaveConfirm();
    fn?.(remember);
  };

  return (
    <div
      className="absolute inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={closeLeaveConfirm}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("Leave the show?")}
        data-tv-focus-scope="true"
        className="mx-4 w-full max-w-md rounded-2xl border border-edge bg-surface p-7 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-[22px] font-bold text-ink">{t("Leave the show?")}</h2>
        <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">
          {t("We'll save your spot so you can pick up right where you left off.")}
        </p>
        <label className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2.5 text-[14px] text-ink-muted">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="h-[18px] w-[18px] cursor-pointer"
          />
          {t("Don't ask me again")}
        </label>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={closeLeaveConfirm}
            className="h-12 flex-1 rounded-xl bg-elevated text-[16px] font-semibold text-ink transition-colors hover:bg-raised"
          >
            {t("Keep watching")}
          </button>
          <button
            type="button"
            data-leave-confirm-primary=""
            onClick={leave}
            autoFocus
            className="h-12 flex-1 rounded-xl bg-ink text-[16px] font-semibold text-canvas transition-transform hover:scale-[1.02]"
          >
            {t("Leave")}
          </button>
        </div>
      </div>
    </div>
  );
}
