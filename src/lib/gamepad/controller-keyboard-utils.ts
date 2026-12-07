import type { ControllerTextField } from "./keyboard-events";

export type KeyboardLanguage = "English" | "العربية";
export type KeyboardLayerMode = "letters" | "symbols";

export const KEYBOARD_NUMBER_ROW = "1234567890";

export const KEYBOARD_LETTER_ROWS: Record<KeyboardLanguage, readonly string[]> = {
  English: ["qwertyuiop", "asdfghjkl", "zxcvbnm"],
  العربية: ["ضصثقفغعهخحجد", "شسيبلاتنمكط", "ئءؤرلاىةوزظ"],
};

export const KEYBOARD_SYMBOL_ROWS: readonly string[] = [
  "@./:-_?&+=",
  "#!$%*()[]~",
  ",;'\"\\|<>{}`",
];

const NO_SELECTION_INPUT_TYPES = new Set(["number", "email", "date", "time", "month", "week"]);

export function getKeyboardRows(opts: {
  language: KeyboardLanguage;
  mode: KeyboardLayerMode;
  shifted: boolean;
}): string[] {
  if (opts.mode === "symbols") return [...KEYBOARD_SYMBOL_ROWS];
  const base = KEYBOARD_LETTER_ROWS[opts.language];
  if (opts.language === "English" && opts.shifted) {
    return base.map((row) => row.toUpperCase());
  }
  return [...base];
}

export function isSearchField(el: ControllerTextField | null | undefined): boolean {
  if (!el) return false;
  if (el.type === "search") return true;
  if (el.getAttribute("role") === "searchbox") return true;
  if (el.getAttribute("enterkeyhint")?.toLowerCase() === "search") return true;
  return el.closest("[data-search-overlay], [data-harbor-search]") !== null;
}

export function supportsTextSelection(el: ControllerTextField): boolean {
  if (typeof HTMLTextAreaElement !== "undefined" && el instanceof HTMLTextAreaElement) {
    return true;
  }
  if (typeof HTMLInputElement !== "undefined" && el instanceof HTMLInputElement) {
    return !NO_SELECTION_INPUT_TYPES.has((el.type || "text").toLowerCase());
  }
  return false;
}

export function typeInto(input: ControllerTextField, key: string): void {
  if (key === "Enter") {
    input.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, bubbles: true }));
    return;
  }
  const canSelect = supportsTextSelection(input);
  let start = input.value.length;
  let end = start;
  if (canSelect) {
    try {
      start = input.selectionStart ?? input.value.length;
      end = input.selectionEnd ?? start;
    } catch {
      start = input.value.length;
      end = start;
    }
  }
  const value =
    key === "Backspace"
      ? start === end
        ? input.value.slice(0, Math.max(0, start - 1)) + input.value.slice(end)
        : input.value.slice(0, start) + input.value.slice(end)
      : input.value.slice(0, start) + key + input.value.slice(end);
  const proto =
    typeof HTMLInputElement !== "undefined" && input instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : HTMLTextAreaElement.prototype;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  if (canSelect) {
    const caret =
      key === "Backspace"
        ? start === end
          ? Math.max(0, start - 1)
          : start
        : start + key.length;
    try {
      input.setSelectionRange(caret, caret);
    } catch {
      // Ignore inputs whose type rejects setSelectionRange at runtime.
    }
  }
}
