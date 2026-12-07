import { useSyncExternalStore } from "react";

export type PlayerInputScopeKind =
  | "player-idle"
  | "player-chrome"
  | "lookup-subtitle"
  | "subtitle-history"
  | "player-menu"
  | "lookup-popup"
  | "modal-dialog"
  | "sub-popover"
  | "controller-keyboard";

export const PLAYER_SCOPE_PRIORITY: Record<PlayerInputScopeKind, number> = {
  "player-idle": 0,
  "player-chrome": 10,
  "lookup-subtitle": 20,
  "subtitle-history": 25,
  "player-menu": 30,
  "lookup-popup": 40,
  "modal-dialog": 50,
  "sub-popover": 60,
  "controller-keyboard": 70,
};

export const CONTROLLER_CONTEXT_ACTION_EVENT = "harbor:controller-context-action";

export type PlayerScopeSpec = {
  kind: PlayerInputScopeKind;
  container?: () => HTMLElement | null;
  onDismiss?: () => void;
  /** Whether holding this scope open should keep player controls visible. */
  keepChromeOpen?: boolean;
  /** Parent scope for sub-popovers (e.g. WordAudioMenu -> "lookup-popup"). */
  parentScope?: PlayerInputScopeKind;
  /** Whether holding this scope suppresses chrome wake under Keep the screen clean. */
  cleanScreen?: boolean;
};

export type PlayerScopeEntry = PlayerScopeSpec & {
  id: number;
};

let nextScopeId = 1;
const entries: PlayerScopeEntry[] = [];
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function compareEntries(a: PlayerScopeEntry, b: PlayerScopeEntry): number {
  const diff = PLAYER_SCOPE_PRIORITY[a.kind] - PLAYER_SCOPE_PRIORITY[b.kind];
  if (diff !== 0) return diff;
  return a.id - b.id;
}

export function registerPlayerScope(spec: PlayerScopeSpec): () => void {
  const entry: PlayerScopeEntry = { ...spec, id: nextScopeId++ };
  entries.push(entry);
  notify();
  return () => {
    const idx = entries.indexOf(entry);
    if (idx === -1) return;
    entries.splice(idx, 1);
    notify();
  };
}

export function getTopPlayerScopeEntry(): PlayerScopeEntry | null {
  if (entries.length === 0) return null;
  let top = entries[0]!;
  for (let i = 1; i < entries.length; i++) {
    const candidate = entries[i]!;
    if (compareEntries(candidate, top) > 0) top = candidate;
  }
  return top;
}

export function getTopPlayerScope(): PlayerInputScopeKind {
  return getTopPlayerScopeEntry()?.kind ?? "player-idle";
}

export function getTopPlayerScopeContainer(): HTMLElement | null {
  const top = getTopPlayerScopeEntry();
  const el = top?.container?.() ?? null;
  return el && el.isConnected ? el : null;
}

export function hasPlayerScope(kind: PlayerInputScopeKind): boolean {
  return entries.some((entry) => entry.kind === kind);
}

export function hasPlayerScopeAtOrAbove(kind: PlayerInputScopeKind): boolean {
  return PLAYER_SCOPE_PRIORITY[getTopPlayerScope()] >= PLAYER_SCOPE_PRIORITY[kind];
}

export function hasChromeHoldingPlayerScope(): boolean {
  return entries.some((entry) => entry.keepChromeOpen === true);
}

export function isLookupScopeTop(): boolean {
  const top = getTopPlayerScopeEntry();
  if (!top) return false;
  if (top.kind === "lookup-subtitle" || top.kind === "lookup-popup") return true;
  if (top.kind === "subtitle-history") return top.cleanScreen !== false;
  return top.kind === "sub-popover" && top.parentScope === "lookup-popup";
}

export function dismissTopPlayerScope(): boolean {
  const top = getTopPlayerScopeEntry();
  if (!top?.onDismiss) return false;
  top.onDismiss();
  return true;
}

export function subscribePlayerScope(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTopPlayerScope(): PlayerInputScopeKind {
  return useSyncExternalStore(
    subscribePlayerScope,
    getTopPlayerScope,
    () => "player-idle",
  );
}

export function __resetPlayerScopesForTest(): void {
  entries.length = 0;
  nextScopeId = 1;
  notify();
}
