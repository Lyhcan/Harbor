import { useEffect, useRef, type RefObject } from "react";
import type { PlayerBridge, PlayerSnapshot, TrackInfo } from "@/lib/player/bridge";
import {
  clearSecondarySubChoice,
  resetSecondarySub,
  useSecondarySubState,
} from "@/lib/player/secondary-sub";
import { pickBestTrack } from "@/lib/subtitles/language";
import { canBeSecondarySub } from "@/lib/player/sub-format";
import { applySecondarySubNative, applySecondarySubPos } from "@/lib/player/sub-style";
import { useEffectiveSubsHidden } from "@/lib/player/subs-hidden";
import type { Settings } from "@/lib/settings";

function autoPick(tracks: TrackInfo[], lang: string, primaryId: string | null): string | null {
  if (!lang.trim()) return null;
  const pool = tracks.filter((t) => t.id !== primaryId && canBeSecondarySub(t));
  return pickBestTrack(pool, [lang])?.id ?? null;
}

export function useSecondarySub({
  bridgeRef,
  snap,
  sourceUrl,
  lang,
  nativeReady,
  nativeRender,
  bridgeKey,
  placement,
  marginY,
  liftPct,
}: {
  bridgeRef: RefObject<PlayerBridge | null>;
  snap: PlayerSnapshot;
  sourceUrl: string;
  lang: string;
  nativeReady: boolean;
  nativeRender: boolean;
  bridgeKey: string | number;
  placement: Settings["subSecondaryPlacement"];
  marginY: number;
  liftPct: number;
}): void {
  const { choice, revision } = useSecondarySubState();
  const appliedRef = useRef<{ target: string | null; revision: number } | undefined>(undefined);
  const pendingResetRef = useRef(false);
  const liftPctRef = useRef(liftPct);
  liftPctRef.current = liftPct;
  const hidden = useEffectiveSubsHidden();

  useEffect(() => {
    if (!nativeReady) return;
    void applySecondarySubNative(nativeRender && !hidden, placement, marginY, liftPctRef.current);
    return () => {
      void applySecondarySubNative(false, placement, marginY);
    };
  }, [nativeReady, nativeRender, hidden, bridgeKey, sourceUrl, placement, marginY]);

  useEffect(() => {
    if (!nativeReady || !nativeRender || placement === "top") return;
    void applySecondarySubPos(placement, marginY, liftPct);
  }, [liftPct]);

  useEffect(() => {
    appliedRef.current = undefined;
    if (resetSecondarySub()) {
      pendingResetRef.current = true;
    }
    return () => {
      appliedRef.current = undefined;
      pendingResetRef.current = false;
      resetSecondarySub();
    };
  }, [sourceUrl, bridgeKey, snap.mediaRevision]);

  useEffect(() => {
    if (pendingResetRef.current) {
      pendingResetRef.current = false;
      return;
    }
    const bridge = bridgeRef.current;
    if (!bridge) return;
    const primaryId = snap.subtitleTracks.find((t) => t.selected)?.id ?? null;
    const currentId = snap.subtitleTracks.find((t) => t.secondary)?.id ?? null;
    if (choice !== "auto" && choice !== null && choice === primaryId) {
      clearSecondarySubChoice();
    }
    const wanted = choice === "auto" ? autoPick(snap.subtitleTracks, lang, primaryId) : choice;
    // Gate on the resolved track, not just the id, so an explicit choice from any
    // caller is held to the same text-only rule the automatic pick is.
    const wantedTrack = snap.subtitleTracks.find((t) => t.id === wanted) ?? null;
    const target =
      wantedTrack && wantedTrack.id !== primaryId && canBeSecondarySub(wantedTrack)
        ? wantedTrack.id
        : null;
    if (target === currentId) {
      appliedRef.current = { target, revision };
      return;
    }
    if (appliedRef.current?.target === target && appliedRef.current.revision === revision) {
      return;
    }
    appliedRef.current = { target, revision };
    bridge.setSecondarySubtitleTrack(target);
  }, [
    bridgeRef,
    bridgeKey,
    choice,
    lang,
    revision,
    snap.mediaRevision,
    snap.subtitleTracks,
    sourceUrl,
  ]);
}
