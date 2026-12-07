// Whether the controller pointer is on screen and resting on a subtitle that
// can be looked up, or on its dictionary popup. There A clicks like the mouse
// and the left stick scrolls, so neither also does its player job.

export const POINTER_SHOWN_ATTR = "data-gamepad-pointer";
/** Sent when the left stick takes over in the player: the pointer steps aside. */
export const POINTER_YIELD_EVENT = "harbor:gamepad-pointer-yield";
export const PHYSICAL_CURSOR_HIDE_ATTR = "data-gamepad-cursor-hide";
const ON_LOOKUP =
  "[data-hb-subtitle][data-gamepad-hover], [data-hb-subtitle-history][data-gamepad-hover], .hb-lookup-popup[data-gamepad-hover]";

export function hidePhysicalCursor(): void {
  if (typeof document === "undefined") return;
  if (document.documentElement.getAttribute(PHYSICAL_CURSOR_HIDE_ATTR) !== "on") {
    document.documentElement.setAttribute(PHYSICAL_CURSOR_HIDE_ATTR, "on");
  }
}

export function showPhysicalCursor(): void {
  if (typeof document === "undefined") return;
  if (document.documentElement.hasAttribute(PHYSICAL_CURSOR_HIDE_ATTR)) {
    document.documentElement.removeAttribute(PHYSICAL_CURSOR_HIDE_ATTR);
  }
}

export function isLookupTarget(el: Element): boolean {
  return (
    el.hasAttribute("data-hb-subtitle") ||
    el.hasAttribute("data-hb-subtitle-history") ||
    el.classList.contains("hb-lookup-popup")
  );
}

export function pointerShown(): boolean {
  return document.documentElement.hasAttribute(POINTER_SHOWN_ATTR);
}

export function pointerOnLookup(): boolean {
  return pointerShown() && !!document.querySelector(ON_LOOKUP);
}
