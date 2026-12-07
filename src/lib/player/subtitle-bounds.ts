import { useSyncExternalStore } from "react";

const clearances = new Map<symbol, number>();
const listeners = new Set<() => void>();
let current = 0;

function publish(): void {
  let next = 0;
  for (const value of clearances.values()) {
    if (Number.isFinite(value) && value > next) next = value;
  }
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Reports how many CSS pixels from the bottom of the stage are occupied by a visible subtitle block. */
export function reportSubtitleBottomClearance(key: symbol, clearancePx: number): void {
  const sanitized = Number.isFinite(clearancePx) ? Math.max(0, Math.round(clearancePx)) : 0;
  if (sanitized <= 0) {
    if (clearances.delete(key)) publish();
    return;
  }
  if (clearances.get(key) === sanitized) return;
  clearances.set(key, sanitized);
  publish();
}

export function clearSubtitleBottomClearance(key: symbol): void {
  if (clearances.delete(key)) publish();
}

export function getSubtitleBottomClearance(): number {
  return current;
}

export function useSubtitleBottomClearance(): number {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => 0,
  );
}

export function __resetSubtitleBottomClearanceForTest(): void {
  clearances.clear();
  if (current !== 0) {
    current = 0;
    for (const listener of listeners) listener();
  }
}
