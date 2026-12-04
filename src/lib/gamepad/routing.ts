import type { GpButton } from "./protocol";

export type PlayerPadContext = {
  bpSurfaceActive: boolean;
  bpDialogOpen: boolean;
  desktopModalOpen: boolean;
  desktopPromptFocused: boolean;
};

export type PlayerPadRoutingDecision =
  | { kind: "bp-dialog-arrow"; dir: "up" | "down" | "left" | "right" }
  | { kind: "bp-dialog-select" }
  | { kind: "bp-dialog-back" }
  | { kind: "block" }
  | { kind: "passthrough"; allowPromptSelect: boolean };

const DPAD_DIRS: Partial<Record<GpButton, "up" | "down" | "left" | "right">> = {
  dup: "up",
  ddown: "down",
  dleft: "left",
  dright: "right",
};

export function readPlayerPadContext(bpSurfaceActive: boolean): PlayerPadContext {
  if (typeof document === "undefined") {
    return {
      bpSurfaceActive,
      bpDialogOpen: false,
      desktopModalOpen: false,
      desktopPromptFocused: false,
    };
  }
  const bpDialogOpen =
    bpSurfaceActive &&
    document.querySelector(
      '[data-bp-player-surface] [data-bp-dialog], [data-bp-root][data-bp-overlay="true"]',
    ) !== null;
  const desktopModalOpen =
    !bpDialogOpen && document.querySelector('[role="dialog"][aria-modal="true"]') !== null;
  const active = document.activeElement;
  const desktopPromptFocused =
    !bpDialogOpen &&
    active instanceof HTMLElement &&
    active.closest("[data-ai-long-video-prompt]") !== null;
  return {
    bpSurfaceActive,
    bpDialogOpen,
    desktopModalOpen,
    desktopPromptFocused,
  };
}

export function resolvePlayerPadModalRouting(params: {
  button: GpButton;
  plain: boolean;
  isDefault: boolean;
  context: PlayerPadContext;
}): PlayerPadRoutingDecision {
  const { button, plain, isDefault, context } = params;
  if (context.bpSurfaceActive && context.bpDialogOpen) {
    if (plain) {
      const dir = DPAD_DIRS[button];
      if (dir) return { kind: "bp-dialog-arrow", dir };
      if (button === "south") return { kind: "bp-dialog-select" };
      if (button === "east") return { kind: "bp-dialog-back" };
    }
    return { kind: "block" };
  }
  if (context.desktopModalOpen && !isDefault) {
    return { kind: "block" };
  }
  return {
    kind: "passthrough",
    allowPromptSelect: context.desktopPromptFocused,
  };
}
