import type { GpButton } from "@/lib/gamepad/protocol";

type ActivePeek =
  | { kind: "keyboard"; keys: Set<string> }
  | { kind: "gamepad"; padId: number; buttons: Set<GpButton> };

export function createHistoryPeekController() {
  let active: ActivePeek | null = null;

  return {
    startKeyboardPeek(keys: string[], onOpen: () => void): void {
      const normalized = keys.filter(Boolean);
      if (normalized.length === 0) return;
      active = { kind: "keyboard", keys: new Set(normalized) };
      onOpen();
    },

    startGamepadPeek(padId: number, buttons: GpButton[], onOpen: () => void): void {
      if (buttons.length === 0) return;
      active = { kind: "gamepad", padId, buttons: new Set(buttons) };
      onOpen();
    },

    releaseKeyboard(keys: string[], onReleasePeek: () => void): boolean {
      if (!active || active.kind !== "keyboard") return false;
      const matched = keys.some((k) => k && active?.kind === "keyboard" && active.keys.has(k));
      if (!matched) return false;
      active = null;
      onReleasePeek();
      return true;
    },

    releaseGamepadButton(padId: number, button: GpButton, onReleasePeek: () => void): boolean {
      if (!active || active.kind !== "gamepad") return false;
      if (active.padId !== padId || !active.buttons.has(button)) return false;
      active = null;
      onReleasePeek();
      return true;
    },

    cancelPad(padId: number, onReleasePeek: () => void): boolean {
      if (!active || active.kind !== "gamepad" || active.padId !== padId) return false;
      active = null;
      onReleasePeek();
      return true;
    },

    cancelAll(onReleasePeek: () => void): boolean {
      if (!active) return false;
      active = null;
      onReleasePeek();
      return true;
    },

    clearWithoutRelease(): void {
      active = null;
    },

    isActive(): boolean {
      return active !== null;
    },
  };
}
