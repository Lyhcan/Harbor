export type ControllerTextField = HTMLInputElement | HTMLTextAreaElement;

const CONTROLLER_TEXT_INPUT_TYPES = new Set([
  "text",
  "search",
  "email",
  "url",
  "tel",
  "password",
  "number",
]);

export const OPEN_CONTROLLER_KEYBOARD_EVENT = "harbor:open-controller-keyboard";

export type OpenControllerKeyboardDetail = { field: ControllerTextField };

export function isControllerTextField(el: unknown): el is ControllerTextField {
  if (typeof HTMLTextAreaElement !== "undefined" && el instanceof HTMLTextAreaElement) return true;
  if (typeof HTMLInputElement !== "undefined" && el instanceof HTMLInputElement) {
    return CONTROLLER_TEXT_INPUT_TYPES.has(el.type);
  }
  return false;
}

export function openControllerKeyboard(field: ControllerTextField): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OpenControllerKeyboardDetail>(OPEN_CONTROLLER_KEYBOARD_EVENT, {
      detail: { field },
    }),
  );
}
