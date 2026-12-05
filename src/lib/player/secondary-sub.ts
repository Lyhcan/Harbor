import { useSyncExternalStore } from "react";

export type SecondarySubChoice = string | null | "auto";

export type SecondarySubState = {
  readonly choice: SecondarySubChoice;
  readonly revision: number;
};

const INITIAL_STATE: SecondarySubState = { choice: "auto", revision: 0 };

let state: SecondarySubState = INITIAL_STATE;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setSecondarySub(id: string | null): void {
  state = { choice: id, revision: state.revision + 1 };
  notify();
}

export function clearSecondarySubChoice(): void {
  if (state.choice === null) return;
  state = { choice: null, revision: state.revision };
  notify();
}

export function resetSecondarySub(): boolean {
  if (state.choice === "auto") return false;
  state = { choice: "auto", revision: state.revision };
  notify();
  return true;
}

export function useSecondarySubState(): SecondarySubState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL_STATE,
  );
}

export function useSecondarySubChoice(): SecondarySubChoice {
  return useSyncExternalStore(
    subscribe,
    () => state.choice,
    (): SecondarySubChoice => "auto",
  );
}
