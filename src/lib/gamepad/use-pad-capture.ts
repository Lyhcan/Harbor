import { useEffect, useRef } from "react";
import { isBackKey } from "@/lib/keyboard-navigation/geometry";
import { setGamepadCapture } from "./capture";
import { PAD_BUTTONS, PAD_MODIFIERS } from "./bindings";
import { liveButtons, subscribeLive } from "./live";
import type { GpButton } from "./protocol";

const RELEASE_SAFETY_MS = 1500;
let pendingReleaseCleanup: (() => void) | null = null;

function clearPendingRelease(): void {
  pendingReleaseCleanup?.();
  pendingReleaseCleanup = null;
}

function anyButtonPressed(): boolean {
  const buttons = liveButtons();
  return PAD_BUTTONS.some((b) => !!buttons[b]);
}

/**
 * Keeps `setGamepadCapture(true)` active until all held gamepad buttons have
 * been released (with a safety timeout so a stuck input never locks the app).
 */
export function releaseGamepadCaptureAfterButtonsUp(): void {
  clearPendingRelease();
  if (!anyButtonPressed()) {
    setGamepadCapture(false);
    return;
  }
  let done = false;
  let timer = 0;
  let unsub = () => {};
  const finishRelease = () => {
    if (done) return;
    done = true;
    unsub();
    window.clearTimeout(timer);
    if (pendingReleaseCleanup === finishRelease) pendingReleaseCleanup = null;
    setGamepadCapture(false);
  };
  unsub = subscribeLive(() => {
    if (!anyButtonPressed()) finishRelease();
  });
  timer = window.setTimeout(finishRelease, RELEASE_SAFETY_MS);
  pendingReleaseCleanup = finishRelease;
}

export type PadCaptureOptions = {
  onCancel?: () => void;
  allowChords?: boolean;
};

/** While `active`, waits for a controller chord and hands it over, keeping the
 *  press from also acting on the app. A shoulder or trigger pressed and let go
 *  on its own is a chord by itself; held while another button goes down it
 *  becomes "modifier+button", the same rule the runtime applies. Pressing Esc
 *  on the keyboard cancels capture cleanly. */
export function usePadCapture(
  active: boolean,
  onChord: (chord: string) => void,
  options?: PadCaptureOptions,
): void {
  const onChordRef = useRef(onChord);
  onChordRef.current = onChord;
  const onCancelRef = useRef(options?.onCancel);
  onCancelRef.current = options?.onCancel;
  const allowChords = options?.allowChords ?? true;

  useEffect(() => {
    if (!active) return;
    clearPendingRelease();
    setGamepadCapture(true);
    let prev = liveButtons();
    // Held modifiers, and whether another button joined them.
    const mods = new Map<GpButton, boolean>();
    let finished = false;
    const finish = (chord: string) => {
      if (finished) return;
      finished = true;
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown, true);
      releaseGamepadCaptureAfterButtonsUp();
      onChordRef.current(chord);
    };
    const cancel = () => {
      if (finished) return;
      finished = true;
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown, true);
      clearPendingRelease();
      setGamepadCapture(false);
      onCancelRef.current?.();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isBackKey(e)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      cancel();
    };
    window.addEventListener("keydown", onKeyDown, true);
    const unsubscribe = subscribeLive(() => {
      const now = liveButtons();
      for (const b of PAD_BUTTONS) {
        const was = !!prev[b];
        const is = !!now[b];
        if (is && !was) {
          if (!allowChords) {
            finish(b);
            return;
          }
          const held = PAD_MODIFIERS.find((m) => m !== b && mods.has(m));
          if (held) {
            finish(`${held}+${b}`);
            return;
          }
          if (PAD_MODIFIERS.includes(b)) mods.set(b, false);
          else {
            finish(b);
            return;
          }
        } else if (!is && was && mods.has(b)) {
          mods.delete(b);
          finish(b);
          return;
        }
      }
      prev = now;
    });
    return () => {
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown, true);
      if (!finished) {
        clearPendingRelease();
        setGamepadCapture(false);
      }
    };
  }, [active, allowChords]);
}
