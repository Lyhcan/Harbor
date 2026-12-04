import { useSyncExternalStore } from "react";
import type { BigPictureRoute } from "@/lib/big-picture";

export type AiSubtitlesSessionAutoState = {
  primaryKey: string;
  linkedKeys: ReadonlyArray<string>;
  title: string;
};

let activeSession: {
  primaryKey: string;
  linkedKeys: Set<string>;
  title: string;
} | null = null;
let cachedSnapshot: AiSubtitlesSessionAutoState | null = null;
const equivalenceMap = new Map<string, Set<string>>();
const listeners = new Set<() => void>();

function notify(): void {
  cachedSnapshot = activeSession
    ? {
        primaryKey: activeSession.primaryKey,
        linkedKeys: Array.from(activeSession.linkedKeys),
        title: activeSession.title,
      }
    : null;
  listeners.forEach((listener) => listener());
}

function collectEquivalenceKeys(keys: ReadonlyArray<string>): Set<string> {
  const out = new Set<string>();
  for (const raw of keys) {
    const key = raw.trim();
    if (!key) continue;
    out.add(key);
    const group = equivalenceMap.get(key);
    if (group) {
      group.forEach((member) => out.add(member));
    }
  }
  return out;
}

export function registerLinkedSeriesKeys(keys: ReadonlyArray<string | null | undefined>): void {
  const clean = Array.from(
    new Set(keys.map((k) => (typeof k === "string" ? k.trim() : "")).filter(Boolean)),
  );
  if (clean.length < 2) return;

  const merged = collectEquivalenceKeys(clean);
  merged.forEach((key) => {
    equivalenceMap.set(key, merged);
  });

  if (activeSession) {
    let touchesSession = merged.has(activeSession.primaryKey);
    if (!touchesSession) {
      for (const key of merged) {
        if (activeSession.linkedKeys.has(key)) {
          touchesSession = true;
          break;
        }
      }
    }
    if (touchesSession) {
      let changed = false;
      merged.forEach((key) => {
        if (!activeSession!.linkedKeys.has(key)) {
          activeSession!.linkedKeys.add(key);
          changed = true;
        }
      });
      if (changed) notify();
    }
  }
}

export function enableSessionAuto(params: {
  canonicalKey: string;
  candidateKeys: ReadonlyArray<string>;
  displayTitle: string;
}): void {
  const cleanPrimary = params.canonicalKey.trim();
  if (!cleanPrimary) return;
  const linked = collectEquivalenceKeys([cleanPrimary, ...params.candidateKeys]);
  linked.add(cleanPrimary);
  activeSession = {
    primaryKey: cleanPrimary,
    linkedKeys: linked,
    title: params.displayTitle.trim() || cleanPrimary,
  };
  notify();
}

export function disableSessionAuto(): void {
  if (!activeSession) return;
  activeSession = null;
  notify();
}

export function isSessionAutoActiveFor(candidateKeys: ReadonlyArray<string>): boolean {
  if (!activeSession) return false;
  for (const raw of candidateKeys) {
    const key = raw.trim();
    if (!key) continue;
    if (activeSession.linkedKeys.has(key)) return true;
    const group = equivalenceMap.get(key);
    if (group) {
      if (group.has(activeSession.primaryKey)) return true;
      for (const member of group) {
        if (activeSession.linkedKeys.has(member)) return true;
      }
    }
  }
  return false;
}

export function reconcileSessionAutoForNavigation(params: {
  kind: "player" | "picker" | "meta" | "other";
  candidateKeys?: ReadonlyArray<string>;
  isLive?: boolean;
}): void {
  if (!activeSession) return;
  if (params.isLive) {
    disableSessionAuto();
    return;
  }
  if (params.kind === "other") {
    return;
  }
  const keys = params.candidateKeys ?? [];
  if (keys.length === 0) {
    if (params.kind === "player") {
      disableSessionAuto();
    }
    return;
  }
  if (!isSessionAutoActiveFor(keys)) {
    disableSessionAuto();
  }
}

export function getSessionAutoSnapshot(): AiSubtitlesSessionAutoState | null {
  return cachedSnapshot;
}

export function useAiSubtitlesSessionAuto(): AiSubtitlesSessionAutoState | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => cachedSnapshot,
    () => null,
  );
}

export function resolveBigPictureRouteNavigationTarget(
  route: BigPictureRoute | undefined,
): { action: "live" } | { action: "detail"; metaId: string } | { action: "other" } {
  if (!route) return { action: "other" };
  if (route.kind === "live" || route.kind === "sports" || route.kind === "sports-event") {
    return { action: "live" };
  }
  if (route.kind === "detail") {
    if (route.metaId.startsWith("iptv:")) {
      return { action: "live" };
    }
    return { action: "detail", metaId: route.metaId };
  }
  return { action: "other" };
}

export function resetSessionAutoForTests(): void {
  activeSession = null;
  cachedSnapshot = null;
  equivalenceMap.clear();
  listeners.clear();
}
