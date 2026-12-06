// Finger movement on a controller touchpad, turned into how far the
// controller cursor should move: like a laptop touchpad, only the movement
// counts, not where the finger is. gamepad-runner takes it every frame.

const lastByPad = new Map<number, { x: number; y: number }>();
let dx = 0;
let dy = 0;

/** A touchpad report, in 0..1 of the pad's width and height. */
export function pushTouch(x: number, y: number, touching: boolean, padId = 0): void {
  if (!touching) {
    lastByPad.delete(padId);
    return;
  }
  const prev = lastByPad.get(padId);
  if (prev) {
    dx += x - prev.x;
    dy += y - prev.y;
  }
  lastByPad.set(padId, { x, y });
}

/** The movement since the last call, in pad widths and heights. */
export function takeTouchDelta(): { x: number; y: number } {
  const d = { x: dx, y: dy };
  dx = 0;
  dy = 0;
  return d;
}

export function resetTouch(padId?: number): void {
  if (padId !== undefined) {
    lastByPad.delete(padId);
    return;
  }
  lastByPad.clear();
  dx = 0;
  dy = 0;
}
