// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  __resetPlayerScopesForTest,
  dismissTopPlayerScope,
  getTopPlayerScope,
  getTopPlayerScopeContainer,
  hasChromeHoldingPlayerScope,
  hasPlayerScope,
  hasPlayerScopeAtOrAbove,
  isLookupScopeTop,
  PLAYER_SCOPE_PRIORITY,
  registerPlayerScope,
  subscribePlayerScope,
} from "../src/lib/player/input-scope.ts";
import {
  clearTvFocus,
  markTvKeysModality,
  moveFocus,
} from "../src/lib/keyboard-navigation.ts";

function setupDom(html = "<!doctype html><html><body></body></html>") {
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
  setGlobal("Element", dom.window.Element);
  setGlobal("HTMLElement", dom.window.HTMLElement);
  setGlobal("Node", dom.window.Node);
  setGlobal("getComputedStyle", dom.window.getComputedStyle.bind(dom.window));
  // JSDOM does not implement scrollIntoView; focus moves call it.
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  setGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
  setGlobal("cancelAnimationFrame", () => {});
  return () => {
    clearTvFocus();
    __resetPlayerScopesForTest();
    for (const [key, desc] of prev) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  };
}

function setRect(el: HTMLElement, rect: { left: number; top: number; width: number; height: number }) {
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      left: rect.left,
      top: rect.top,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      width: rect.width,
      height: rect.height,
      x: rect.left,
      y: rect.top,
      toJSON() {},
    }),
  });
  // JSDOM reports no client rects, which keyboard navigation reads as hidden.
  Object.defineProperty(el, "getClientRects", {
    configurable: true,
    value: () => [el.getBoundingClientRect()],
  });
}

test("PLAYER_SCOPE_PRIORITY defines strict layered precedence", () => {
  assert.ok(PLAYER_SCOPE_PRIORITY["controller-keyboard"] > PLAYER_SCOPE_PRIORITY["sub-popover"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["sub-popover"] > PLAYER_SCOPE_PRIORITY["modal-dialog"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["modal-dialog"] > PLAYER_SCOPE_PRIORITY["lookup-popup"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["lookup-popup"] > PLAYER_SCOPE_PRIORITY["player-menu"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["player-menu"] > PLAYER_SCOPE_PRIORITY["lookup-subtitle"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["lookup-subtitle"] > PLAYER_SCOPE_PRIORITY["player-chrome"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["player-chrome"] > PLAYER_SCOPE_PRIORITY["player-idle"]);
});

test("player input scope stack tracks LIFO, priority, notifications, and dismisses top only", () => {
  __resetPlayerScopesForTest();
  const seen: string[] = [];
  const unsub = subscribePlayerScope(() => {
    seen.push(getTopPlayerScope());
  });

  try {
    assert.equal(getTopPlayerScope(), "player-idle");
    assert.equal(hasChromeHoldingPlayerScope(), false);

    const dismissed: string[] = [];
    const chromeOff = registerPlayerScope({
      kind: "player-chrome",
      onDismiss: () => dismissed.push("chrome"),
    });
    assert.equal(getTopPlayerScope(), "player-chrome");

    const lookupOff = registerPlayerScope({
      kind: "lookup-subtitle",
      onDismiss: () => dismissed.push("lookup-subtitle"),
    });
    assert.equal(getTopPlayerScope(), "lookup-subtitle");
    assert.equal(isLookupScopeTop(), true);

    const menu1Off = registerPlayerScope({
      kind: "player-menu",
      keepChromeOpen: true,
      onDismiss: () => dismissed.push("menu-1"),
    });
    const menu2Off = registerPlayerScope({
      kind: "player-menu",
      keepChromeOpen: true,
      onDismiss: () => dismissed.push("menu-2"),
    });
    assert.equal(getTopPlayerScope(), "player-menu");
    assert.equal(hasChromeHoldingPlayerScope(), true);
    assert.equal(hasPlayerScopeAtOrAbove("player-menu"), true);
    assert.equal(hasPlayerScope("lookup-subtitle"), true);

    const popupOff = registerPlayerScope({
      kind: "lookup-popup",
      onDismiss: () => dismissed.push("lookup-popup"),
    });
    assert.equal(getTopPlayerScope(), "lookup-popup");
    assert.equal(isLookupScopeTop(), true);

    const subPopoverOff = registerPlayerScope({
      kind: "sub-popover",
      onDismiss: () => dismissed.push("sub-popover"),
    });
    assert.equal(getTopPlayerScope(), "sub-popover");

    // Dismissing calls only the highest-priority / newest entry.
    assert.equal(dismissTopPlayerScope(), true);
    assert.deepEqual(dismissed, ["sub-popover"]);

    subPopoverOff();
    assert.equal(getTopPlayerScope(), "lookup-popup");

    // Registering lower-priority scope does not preempt lookup-popup.
    const modalOff = registerPlayerScope({
      kind: "modal-dialog",
      onDismiss: () => dismissed.push("modal"),
    });
    assert.equal(getTopPlayerScope(), "modal-dialog");

    modalOff();
    assert.equal(getTopPlayerScope(), "lookup-popup");
    popupOff();

    // Between two player-menu entries, newest (LIFO) dismisses first.
    assert.equal(dismissTopPlayerScope(), true);
    assert.deepEqual(dismissed, ["sub-popover", "menu-2"]);
    menu2Off();
    assert.equal(dismissTopPlayerScope(), true);
    assert.deepEqual(dismissed, ["sub-popover", "menu-2", "menu-1"]);

    menu1Off();
    lookupOff();
    chromeOff();
    assert.equal(getTopPlayerScope(), "player-idle");
    assert.equal(dismissTopPlayerScope(), false);
    assert.ok(seen.includes("sub-popover"));
    assert.equal(seen[seen.length - 1], "player-idle");
  } finally {
    unsub();
    __resetPlayerScopesForTest();
  }
});

test("moveFocus stays trapped inside active player-menu scope and scrolls on vertical edges", () => {
  const cleanup = setupDom(`
    <!doctype html>
    <html>
      <body>
        <button id="bg-btn">Background Play</button>
        <div id="menu-scope" data-tv-focus-scope="true" style="overflow-y:auto;height:100px;">
          <button id="m1">Item 1</button>
          <button id="m2">Item 2</button>
        </div>
      </body>
    </html>
  `);
  try {
    const bg = document.getElementById("bg-btn")!;
    const scope = document.getElementById("menu-scope")!;
    const m1 = document.getElementById("m1")!;
    const m2 = document.getElementById("m2")!;
    setRect(bg, { left: 20, top: 20, width: 120, height: 32 });
    setRect(scope, { left: 200, top: 100, width: 220, height: 100 });
    setRect(m1, { left: 210, top: 110, width: 180, height: 32 });
    setRect(m2, { left: 210, top: 150, width: 180, height: 32 });

    Object.defineProperty(scope, "clientHeight", { configurable: true, value: 100 });
    Object.defineProperty(scope, "scrollHeight", { configurable: true, value: 260 });
    scope.scrollTop = 40;
    Object.defineProperty(scope, "scrollBy", {
      configurable: true,
      value: (opts: ScrollToOptions) => {
        scope.scrollTop += opts.top ?? 0;
      },
    });

    const off = registerPlayerScope({
      kind: "player-menu",
      container: () => scope,
    });
    assert.equal(getTopPlayerScopeContainer(), scope);

    markTvKeysModality();
    m1.focus();
    assert.equal(document.activeElement, m1);

    // Moving left cannot escape into #bg-btn because player-menu traps focus.
    moveFocus("left");
    assert.notEqual(document.activeElement, bg);

    // Moving down moves m1 -> m2.
    moveFocus("down");
    assert.equal(document.activeElement, m2);

    // Moving down past the last item scrolls the scope downward instead of wrapping or escaping.
    const beforeDown = scope.scrollTop;
    moveFocus("down");
    assert.ok(scope.scrollTop > beforeDown);

    // Moving up back to m1, then pressing up at top scrolls the scope upward.
    moveFocus("up");
    assert.equal(document.activeElement, m1);
    const beforeUp = scope.scrollTop;
    moveFocus("up");
    assert.ok(scope.scrollTop < beforeUp);

    off();
  } finally {
    cleanup();
  }
});
