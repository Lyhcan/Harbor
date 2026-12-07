import {
  getTopPlayerScope,
  PLAYER_SCOPE_PRIORITY,
  type PlayerInputScopeKind,
} from "@/lib/player/input-scope";
import { DEFAULT_NAV_BINDINGS, type ResolvedNavBindings } from "./nav-bindings";
import type { GpButton } from "./protocol";

export type PlayerPadContext = {
  topScope?: PlayerInputScopeKind;
  bpSurfaceActive: boolean;
  bpDialogOpen: boolean;
  bpChromeUp?: boolean;
  desktopModalOpen: boolean;
  desktopPromptFocused: boolean;
};

export type PlayerPadRoutingDecision =
  | { kind: "bp-dialog-arrow"; dir: "up" | "down" | "left" | "right" }
  | { kind: "bp-dialog-select" }
  | { kind: "bp-dialog-back" }
  | {
      kind: "scope-ui";
      scope: Exclude<
        PlayerInputScopeKind,
        "player-idle" | "player-chrome" | "lookup-subtitle" | "subtitle-history"
      >;
    }
  | { kind: "subtitle-history" }
  | { kind: "lookup-subtitle" }
  | { kind: "player-chrome" }
  | { kind: "block" }
  | { kind: "passthrough"; allowPromptSelect: boolean };

const DPAD_DIRS: Partial<Record<GpButton, "up" | "down" | "left" | "right">> = {
  dup: "up",
  ddown: "down",
  dleft: "left",
  dright: "right",
};

export function readPlayerPadContext(bpSurfaceActive: boolean): PlayerPadContext {
  const topScope = getTopPlayerScope();
  if (typeof document === "undefined") {
    return {
      topScope,
      bpSurfaceActive,
      bpDialogOpen: false,
      bpChromeUp: false,
      desktopModalOpen: false,
      desktopPromptFocused: false,
    };
  }
  const bpDialogOpen =
    bpSurfaceActive &&
    document.querySelector(
      '[data-bp-player-surface] [data-bp-dialog], [data-bp-root][data-bp-overlay="true"]',
    ) !== null;
  const bpChromeUp =
    bpSurfaceActive &&
    !bpDialogOpen &&
    document.querySelector('[data-bp-player-surface][data-bp-player-chrome="up"]') !== null;
  const desktopModalOpen =
    !bpDialogOpen &&
    (PLAYER_SCOPE_PRIORITY[topScope] >= PLAYER_SCOPE_PRIORITY["player-menu"] ||
      document.querySelector('[role="dialog"][aria-modal="true"]') !== null);
  const active = document.activeElement;
  const desktopPromptFocused =
    !bpDialogOpen &&
    active instanceof HTMLElement &&
    active.closest("[data-ai-long-video-prompt]") !== null;
  return {
    topScope,
    bpSurfaceActive,
    bpDialogOpen,
    bpChromeUp,
    desktopModalOpen,
    desktopPromptFocused,
  };
}

export function resolvePlayerPadModalRouting(params: {
  button: GpButton;
  plain: boolean;
  isDefault: boolean;
  context: PlayerPadContext;
  navBindings?: ResolvedNavBindings;
}): PlayerPadRoutingDecision {
  const { button, plain, isDefault, context, navBindings = DEFAULT_NAV_BINDINGS } = params;
  const topScope = context.topScope ?? "player-idle";

  if (topScope === "controller-keyboard") {
    return { kind: "scope-ui", scope: "controller-keyboard" };
  }
  if (topScope === "sub-popover") {
    return { kind: "scope-ui", scope: "sub-popover" };
  }
  if (context.bpSurfaceActive && context.bpDialogOpen) {
    if (plain) {
      const dir = DPAD_DIRS[button];
      if (dir) return { kind: "bp-dialog-arrow", dir };
      if (button === navBindings.select) return { kind: "bp-dialog-select" };
      if (button === navBindings.back) return { kind: "bp-dialog-back" };
    }
    return { kind: "block" };
  }
  if (topScope === "modal-dialog" || topScope === "lookup-popup" || topScope === "player-menu") {
    return { kind: "scope-ui", scope: topScope };
  }
  if (context.desktopModalOpen) {
    // Fallback guard for any modal mounted directly without PlayerInputScope:
    // block BOTH custom and default playback bindings unconditionally.
    return { kind: "block" };
  }
  if (topScope === "subtitle-history") {
    return { kind: "subtitle-history" };
  }
  if (topScope === "lookup-subtitle") {
    return { kind: "lookup-subtitle" };
  }
  if (context.bpSurfaceActive && context.bpChromeUp) {
    if (plain && isDefault) {
      const dir = DPAD_DIRS[button];
      if (dir) return { kind: "bp-dialog-arrow", dir };
      if (button === navBindings.select) return { kind: "bp-dialog-select" };
      if (button === navBindings.back) return { kind: "bp-dialog-back" };
    }
  }
  if (topScope === "player-chrome") {
    return { kind: "player-chrome" };
  }
  return {
    kind: "passthrough",
    allowPromptSelect: context.desktopPromptFocused,
  };
}
