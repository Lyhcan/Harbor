import { useSyncExternalStore } from "react";
import type { SubtitleHistoryCustomizeBarRect } from "./subtitle-history-layout";
import { closePictureBar } from "./picture-bar";
import { closeStyleBar } from "./sub-presets";
import { setSubsSuppressedByHistory } from "./subs-hidden";

export type SubtitleHistoryFocusMode = "list" | "lookup";

export type SubtitleHistoryUiState = {
  open: boolean;
  focused: boolean;
  mode: SubtitleHistoryFocusMode;
  /** When true, Back (B/Esc) from focused list mode returns to passive open instead of closing. */
  returnToPassiveOnBack: boolean;
  /** Whether lookup mode was entered from list mode (so Back exits lookup back to list). */
  lookupFromList: boolean;
  /** Optional initial entry ID to focus when opening via line-click "lookup" or handoff. */
  targetEntryId: string | null;
  customizeOpen: boolean;
  /** True while opened via Hold-to-peek before latching. */
  peeking: boolean;
  /** True once user interacted during a peek so releasing the key keeps it open. */
  latched: boolean;
};

export type SubtitleHistoryCommand =
  | "prevLine"
  | "nextLine"
  | "pageUp"
  | "pageDown"
  | "jumpCurrent"
  | "copyFocused"
  | "openCustomize"
  | "activate"
  | "toggleLookup"
  | "seekFocused"
  | "toggleScope"
  | "back";

export type LanguageLearningPlayerActions = {
  openDictionarySettings: () => void;
  toggleWordLookup: () => void;
  hasSubtitleTrack: boolean;
};

const INITIAL_STATE: SubtitleHistoryUiState = {
  open: false,
  focused: false,
  mode: "list",
  returnToPassiveOnBack: false,
  lookupFromList: false,
  targetEntryId: null,
  customizeOpen: false,
  peeking: false,
  latched: false,
};

let state: SubtitleHistoryUiState = { ...INITIAL_STATE };
let customizeBarRect: SubtitleHistoryCustomizeBarRect | null = null;
let learningMenuOpen = false;
let playerActions: LanguageLearningPlayerActions | null = null;

const stateListeners = new Set<() => void>();
const customizeRectListeners = new Set<() => void>();
const commandListeners = new Set<(cmd: SubtitleHistoryCommand) => boolean>();
const learningMenuToggleListeners = new Set<() => boolean>();
const learningMenuOpenListeners = new Set<() => void>();
const playerActionsListeners = new Set<() => void>();

function notifyState(): void {
  for (const listener of stateListeners) listener();
}

function setState(next: SubtitleHistoryUiState): void {
  if (
    next.open === state.open &&
    next.focused === state.focused &&
    next.mode === state.mode &&
    next.returnToPassiveOnBack === state.returnToPassiveOnBack &&
    next.lookupFromList === state.lookupFromList &&
    next.targetEntryId === state.targetEntryId &&
    next.customizeOpen === state.customizeOpen &&
    next.peeking === state.peeking &&
    next.latched === state.latched
  ) {
    return;
  }
  state = next;
  notifyState();
}

export function getSubtitleHistoryUiState(): SubtitleHistoryUiState {
  return state;
}

export function useSubtitleHistoryUiState(): SubtitleHistoryUiState {
  return useSyncExternalStore(
    (cb) => {
      stateListeners.add(cb);
      return () => stateListeners.delete(cb);
    },
    () => state,
    () => INITIAL_STATE,
  );
}

export function openSubtitleHistory(opts?: {
  focus?: boolean;
  mode?: SubtitleHistoryFocusMode;
  returnToPassiveOnBack?: boolean;
  lookupFromList?: boolean;
  entryId?: string | null;
  peeking?: boolean;
  latched?: boolean;
}): void {
  const focus = opts?.focus ?? false;
  const peeking = opts?.peeking ?? false;
  setState({
    ...state,
    open: true,
    focused: focus,
    mode: focus ? (opts?.mode ?? "list") : "list",
    returnToPassiveOnBack: focus ? (opts?.returnToPassiveOnBack ?? false) : false,
    lookupFromList: focus && opts?.mode === "lookup" ? (opts?.lookupFromList ?? false) : false,
    targetEntryId: opts?.entryId !== undefined ? opts.entryId : state.targetEntryId,
    peeking,
    latched: peeking ? (opts?.latched ?? false) : false,
  });
}

export function focusSubtitleHistory(opts?: {
  mode?: SubtitleHistoryFocusMode;
  returnToPassiveOnBack?: boolean;
  lookupFromList?: boolean;
  entryId?: string | null;
}): void {
  setState({
    ...state,
    open: true,
    focused: true,
    mode: opts?.mode ?? state.mode,
    returnToPassiveOnBack: opts?.returnToPassiveOnBack ?? state.returnToPassiveOnBack,
    lookupFromList:
      (opts?.mode ?? state.mode) === "lookup"
        ? (opts?.lookupFromList ?? state.lookupFromList)
        : false,
    targetEntryId: opts?.entryId !== undefined ? opts.entryId : state.targetEntryId,
    latched: state.peeking ? true : state.latched,
  });
}

export function latchSubtitleHistory(): boolean {
  if (!state.open || !state.peeking || state.latched) return false;
  setState({ ...state, latched: true });
  return true;
}

export function releasePeekSubtitleHistory(): boolean {
  if (!state.open || !state.peeking || state.latched) return false;
  closeSubtitleHistory();
  return true;
}

export function unfocusSubtitleHistory(): void {
  if (!state.open) return;
  setState({
    ...state,
    open: true,
    focused: false,
    mode: "list",
    returnToPassiveOnBack: false,
    lookupFromList: false,
    targetEntryId: null,
  });
}

export function setSubtitleHistoryMode(
  mode: SubtitleHistoryFocusMode,
  opts?: { lookupFromList?: boolean; entryId?: string | null },
): void {
  if (!state.open) return;
  setState({
    ...state,
    mode,
    lookupFromList: mode === "lookup" ? (opts?.lookupFromList ?? state.lookupFromList) : false,
    targetEntryId: opts?.entryId !== undefined ? opts.entryId : state.targetEntryId,
    latched: state.peeking && mode === "lookup" ? true : state.latched,
  });
}

export function clearSubtitleHistoryTargetEntry(): void {
  if (state.targetEntryId == null) return;
  setState({ ...state, targetEntryId: null });
}

export function closeSubtitleHistory(): void {
  reportHistoryCustomizeBarRect(null);
  setState({ ...INITIAL_STATE });
}

export function openHistoryCustomizeBar(): void {
  closeStyleBar();
  closePictureBar();
  setState({
    ...state,
    open: true,
    customizeOpen: true,
    latched: state.peeking ? true : state.latched,
  });
}

export function closeHistoryCustomizeBar(): void {
  reportHistoryCustomizeBarRect(null);
  if (!state.customizeOpen) return;
  setState({ ...state, customizeOpen: false });
}

export function toggleHistoryCustomizeBar(): void {
  if (state.customizeOpen) closeHistoryCustomizeBar();
  else openHistoryCustomizeBar();
}

export function reportHistoryCustomizeBarRect(
  rect: SubtitleHistoryCustomizeBarRect | null,
): void {
  if (
    rect === null &&
    customizeBarRect === null
  ) {
    return;
  }
  if (
    rect !== null &&
    customizeBarRect !== null &&
    rect.left === customizeBarRect.left &&
    rect.right === customizeBarRect.right &&
    rect.top === customizeBarRect.top &&
    rect.bottom === customizeBarRect.bottom
  ) {
    return;
  }
  customizeBarRect = rect;
  for (const listener of customizeRectListeners) listener();
}

export function getHistoryCustomizeBarRect(): SubtitleHistoryCustomizeBarRect | null {
  return customizeBarRect;
}

export function useHistoryCustomizeBarRect(): SubtitleHistoryCustomizeBarRect | null {
  return useSyncExternalStore(
    (cb) => {
      customizeRectListeners.add(cb);
      return () => customizeRectListeners.delete(cb);
    },
    () => customizeBarRect,
    () => null,
  );
}

export function resetSubtitleHistoryUi(): void {
  learningMenuOpen = false;
  playerActions = null;
  setSubsSuppressedByHistory(false);
  reportHistoryCustomizeBarRect(null);
  setState({ ...INITIAL_STATE });
  for (const listener of learningMenuOpenListeners) listener();
  for (const listener of playerActionsListeners) listener();
}

export function onSubtitleHistoryCommand(
  fn: (cmd: SubtitleHistoryCommand) => boolean,
): () => void {
  commandListeners.add(fn);
  return () => {
    commandListeners.delete(fn);
  };
}

export function sendSubtitleHistoryCommand(cmd: SubtitleHistoryCommand): boolean {
  let handled = false;
  for (const listener of commandListeners) {
    handled = listener(cmd) || handled;
  }
  return handled;
}

export function onLanguageLearningMenuToggle(fn: () => boolean): () => void {
  learningMenuToggleListeners.add(fn);
  return () => {
    learningMenuToggleListeners.delete(fn);
  };
}

export function triggerLanguageLearningMenuToggle(): boolean {
  let handled = false;
  for (const listener of learningMenuToggleListeners) {
    if (listener()) {
      handled = true;
      break;
    }
  }
  return handled;
}

export function setLanguageLearningMenuOpen(open: boolean): void {
  if (learningMenuOpen === open) return;
  learningMenuOpen = open;
  for (const listener of learningMenuOpenListeners) listener();
}

export function isLanguageLearningMenuOpen(): boolean {
  return learningMenuOpen;
}

export function useLanguageLearningMenuOpen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      learningMenuOpenListeners.add(cb);
      return () => learningMenuOpenListeners.delete(cb);
    },
    () => learningMenuOpen,
    () => false,
  );
}

export function publishLanguageLearningActions(
  actions: LanguageLearningPlayerActions | null,
): void {
  playerActions = actions;
  for (const listener of playerActionsListeners) listener();
}

export function useLanguageLearningActions(): LanguageLearningPlayerActions | null {
  return useSyncExternalStore(
    (cb) => {
      playerActionsListeners.add(cb);
      return () => playerActionsListeners.delete(cb);
    },
    () => playerActions,
    () => null,
  );
}
