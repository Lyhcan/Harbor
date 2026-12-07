// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import { consumeBack, pushBackHandler } from "../src/lib/back-intercept.ts";
import {
  getKeyboardRows,
  isSearchField,
  KEYBOARD_NUMBER_ROW,
  KEYBOARD_SYMBOL_ROWS,
  supportsTextSelection,
  typeInto,
} from "../src/lib/gamepad/controller-keyboard-utils.ts";
import {
  isControllerTextField,
  OPEN_CONTROLLER_KEYBOARD_EVENT,
  openControllerKeyboard,
  type OpenControllerKeyboardDetail,
} from "../src/lib/gamepad/keyboard-events.ts";

function withDom(html: string, fn: (dom: JSDOM) => void): void {
  const dom = new JSDOM(html, { url: "https://harbor.local/" });
  const prev = new Map<string, PropertyDescriptor | undefined>();
  const setGlobal = (key: string, value: unknown) => {
    if (!prev.has(key)) prev.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true,
    });
  };
  setGlobal("window", dom.window);
  setGlobal("document", dom.window.document);
  setGlobal("HTMLElement", dom.window.HTMLElement);
  setGlobal("HTMLInputElement", dom.window.HTMLInputElement);
  setGlobal("HTMLTextAreaElement", dom.window.HTMLTextAreaElement);
  setGlobal("Event", dom.window.Event);
  setGlobal("CustomEvent", dom.window.CustomEvent);
  setGlobal("KeyboardEvent", dom.window.KeyboardEvent);
  try {
    fn(dom);
  } finally {
    for (const [key, desc] of prev.entries()) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
}

test("ControllerKeyboard layout layers toggle Shift and ?123 symbols cleanly", () => {
  assert.equal(KEYBOARD_NUMBER_ROW, "1234567890");
  const lower = getKeyboardRows({ language: "English", mode: "letters", shifted: false });
  assert.deepEqual(lower, ["qwertyuiop", "asdfghjkl", "zxcvbnm"]);

  const upper = getKeyboardRows({ language: "English", mode: "letters", shifted: true });
  assert.deepEqual(upper, ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]);

  const symbols = getKeyboardRows({ language: "English", mode: "symbols", shifted: false });
  assert.deepEqual(symbols, KEYBOARD_SYMBOL_ROWS);
  const allSymbols = symbols.join("");
  for (const ch of ["@", ".", "/", ":", "-", "_", "?", "&", "=", "+", "#", "!"]) {
    assert.ok(allSymbols.includes(ch), `expected symbol ${ch} in symbols layer`);
  }
});

test("typeInto works on text, search, number, and email inputs without InvalidStateError", () => {
  withDom("<!doctype html><html><body></body></html>", (dom) => {
    for (const type of ["text", "search", "number", "email"] as const) {
      const input = dom.window.document.createElement("input");
      input.type = type;
      dom.window.document.body.appendChild(input);

      assert.equal(supportsTextSelection(input), type === "text" || type === "search");
      assert.doesNotThrow(() => {
        if (type === "number") {
          typeInto(input, "4");
          typeInto(input, "2");
          typeInto(input, "Backspace");
        } else {
          typeInto(input, "a");
          typeInto(input, "b");
          typeInto(input, "Backspace");
        }
      });
      assert.equal(input.value, type === "number" ? "4" : "a");
    }
  });
});

test("isSearchField, isControllerTextField, and openControllerKeyboard target SearchOverlay and text fields", () => {
  withDom(
    `<!doctype html><html><body>
      <div data-search-overlay="true">
        <input id="search-input" type="text" enterkeyhint="search" />
      </div>
      <input id="plain-input" type="text" />
      <input id="checkbox-input" type="checkbox" />
    </body></html>`,
    (dom) => {
      const searchInput = dom.window.document.getElementById("search-input") as HTMLInputElement;
      const plainInput = dom.window.document.getElementById("plain-input") as HTMLInputElement;
      const checkboxInput = dom.window.document.getElementById("checkbox-input") as HTMLInputElement;

      assert.equal(isControllerTextField(searchInput), true);
      assert.equal(isControllerTextField(plainInput), true);
      assert.equal(isControllerTextField(checkboxInput), false);

      assert.equal(isSearchField(searchInput), true);
      assert.equal(isSearchField(plainInput), false);

      let received: OpenControllerKeyboardDetail | null = null;
      dom.window.addEventListener(OPEN_CONTROLLER_KEYBOARD_EVENT, (ev: Event) => {
        received = (ev as CustomEvent<OpenControllerKeyboardDetail>).detail;
      });
      openControllerKeyboard(searchInput);
      assert.equal(received?.field, searchInput);
    },
  );
});

test("Back intercept closes ControllerKeyboard first while keeping SearchOverlay open", () => {
  const closed: string[] = [];
  let keyboardOpen = true;
  let overlayOpen = true;
  const offOverlay = pushBackHandler(() => {
    if (!overlayOpen) return false;
    overlayOpen = false;
    closed.push("overlay");
    return true;
  });
  const offKeyboard = pushBackHandler(() => {
    if (!keyboardOpen) return false;
    keyboardOpen = false;
    closed.push("keyboard");
    return true;
  });
  try {
    assert.equal(consumeBack(), true);
    assert.deepEqual(closed, ["keyboard"]);
    assert.equal(overlayOpen, true);
    assert.equal(consumeBack(), true);
    assert.deepEqual(closed, ["keyboard", "overlay"]);
  } finally {
    offKeyboard();
    offOverlay();
  }
});

test("SearchOverlay and EmptyState wire D-pad keyboard isolation, search hint, and genre Back stack", () => {
  const overlaySrc = readFileSync(
    new URL("../src/components/search/search-overlay.tsx", import.meta.url),
    "utf8",
  );
  const emptySrc = readFileSync(
    new URL("../src/components/search/empty-state.tsx", import.meta.url),
    "utf8",
  );
  const runnerSrc = readFileSync(
    new URL("../src/components/gamepad-runner.tsx", import.meta.url),
    "utf8",
  );
  const useGamepadSrc = readFileSync(
    new URL("../src/lib/gamepad/use-gamepad.ts", import.meta.url),
    "utf8",
  );

  assert.ok(overlaySrc.includes('enterKeyHint="search"'));
  assert.ok(overlaySrc.includes("[data-controller-keyboard]"));
  assert.ok(overlaySrc.includes('getTvFocusState().modality === "keys"'));
  assert.ok(emptySrc.includes("pushBackHandler"));
  assert.ok(emptySrc.includes('type="button"'));
  assert.ok(runnerSrc.includes('"controller-keyboard"'));
  assert.ok(runnerSrc.includes("resolveNavBindings"));
  assert.ok(useGamepadSrc.includes("isBrowseChordProtectedByNav"));
  assert.ok(useGamepadSrc.includes("isSecondaryWestReservedByNav"));
});
