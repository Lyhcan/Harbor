import type { ControllerLookupPopupBackAction } from "./lookup-popup-config";
import type { PlayerInputScopeKind } from "@/lib/player/input-scope";

export const LOOKUP_POPUP_BACK_HOLD_MS = 340;

type TimerHandle = ReturnType<typeof setTimeout>;
type BackTimerApi = {
  setTimeout: (fn: () => void, ms: number) => TimerHandle;
  clearTimeout: (id: TimerHandle) => void;
};

type PendingBackPress = {
  timer: TimerHandle | null;
  firedHold: boolean;
  onClosePopup: () => void;
};

export function createLookupPopupBackController(
  timers: BackTimerApi = {
    setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
    clearTimeout: (id) => globalThis.clearTimeout(id),
  },
) {
  const pending = new Map<number, PendingBackPress>();

  const clearEntry = (padId: number) => {
    const entry = pending.get(padId);
    if (!entry) return null;
    if (entry.timer !== null) {
      timers.clearTimeout(entry.timer);
    }
    pending.delete(padId);
    return entry;
  };

  return {
    onPress(opts: {
      padId: number;
      topScope: PlayerInputScopeKind;
      navActive: boolean;
      mode: ControllerLookupPopupBackAction;
      onDismissSubPopover: () => void;
      onClosePopup: () => void;
      onExitWordLookup: () => void;
    }): boolean {
      clearEntry(opts.padId);

      if (opts.topScope === "sub-popover") {
        opts.onDismissSubPopover();
        return true;
      }

      if (opts.topScope !== "lookup-popup") {
        return false;
      }

      if (!opts.navActive) {
        opts.onClosePopup();
        return true;
      }

      if (opts.mode === "exit-immediately") {
        opts.onExitWordLookup();
        return true;
      }

      const entry: PendingBackPress = {
        timer: null,
        firedHold: false,
        onClosePopup: opts.onClosePopup,
      };
      entry.timer = timers.setTimeout(() => {
        const current = pending.get(opts.padId);
        if (!current || current !== entry) return;
        current.timer = null;
        current.firedHold = true;
        opts.onExitWordLookup();
      }, LOOKUP_POPUP_BACK_HOLD_MS);
      pending.set(opts.padId, entry);
      return true;
    },

    onRelease(padId: number): boolean {
      const entry = clearEntry(padId);
      if (!entry) return false;
      if (!entry.firedHold) {
        entry.onClosePopup();
      }
      return true;
    },

    cancel(padId?: number): void {
      if (padId !== undefined) {
        clearEntry(padId);
        return;
      }
      for (const id of [...pending.keys()]) {
        clearEntry(id);
      }
    },

    hasPending(padId?: number): boolean {
      if (padId !== undefined) return pending.has(padId);
      return pending.size > 0;
    },
  };
}
