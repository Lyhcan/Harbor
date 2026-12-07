// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import { resolvePlayerPadModalRouting, type PlayerPadContext } from "../src/lib/gamepad/routing.ts";
import { resolveScrollTarget } from "../src/lib/gamepad/scroll-target.ts";
import type { GpButton } from "../src/lib/gamepad/protocol.ts";
import { __resetPlayerScopesForTest, registerPlayerScope } from "../src/lib/player/input-scope.ts";

function makeCtx(overrides: Partial<PlayerPadContext> = {}): PlayerPadContext {
  return {
    topScope: "player-idle",
    bpSurfaceActive: false,
    bpDialogOpen: false,
    bpChromeUp: false,
    desktopModalOpen: false,
    desktopPromptFocused: false,
    ...overrides,
  };
}

const LEAK_CANDIDATE_BUTTONS: readonly GpButton[] = [
  "dup",
  "ddown",
  "dleft",
  "dright",
  "south",
  "east",
  "west",
  "north",
  "lb",
  "rb",
  "lt",
  "rt",
  "start",
  "select",
];

test("resolvePlayerPadModalRouting traps both default and custom bindings during UI scopes", () => {
  const blockingScopes = [
    "controller-keyboard",
    "sub-popover",
    "modal-dialog",
    "lookup-popup",
    "player-menu",
  ] as const;

  for (const scope of blockingScopes) {
    for (const isDefault of [true, false]) {
      for (const plain of [true, false]) {
        for (const button of LEAK_CANDIDATE_BUTTONS) {
          const decision = resolvePlayerPadModalRouting({
            button,
            plain,
            isDefault,
            context: makeCtx({ topScope: scope, desktopModalOpen: true }),
          });
          assert.deepEqual(
            decision,
            { kind: "scope-ui", scope },
            `Expected ${button} (plain=${plain}, isDefault=${isDefault}) in ${scope} to stay trapped`,
          );
        }
      }
    }
  }
});

test("resolvePlayerPadModalRouting blocks desktopModalOpen fallback regardless of isDefault", () => {
  for (const isDefault of [true, false]) {
    for (const button of ["lt", "rt", "lb", "rb", "west", "north", "dleft"] as const) {
      const decision = resolvePlayerPadModalRouting({
        button,
        plain: true,
        isDefault,
        context: makeCtx({ topScope: "player-idle", desktopModalOpen: true }),
      });
      assert.deepEqual(decision, { kind: "block" });
    }
  }
});

test("resolvePlayerPadModalRouting routes lookup-subtitle and player-chrome without fallback playback leak", () => {
  for (const button of ["lt", "rt", "lb", "rb", "west", "north", "south", "east"] as const) {
    assert.deepEqual(
      resolvePlayerPadModalRouting({
        button,
        plain: true,
        isDefault: false,
        context: makeCtx({ topScope: "lookup-subtitle" }),
      }),
      { kind: "lookup-subtitle" },
    );
    assert.deepEqual(
      resolvePlayerPadModalRouting({
        button,
        plain: true,
        isDefault: false,
        context: makeCtx({ topScope: "player-chrome" }),
      }),
      { kind: "player-chrome" },
    );
  }
});

test("resolvePlayerPadModalRouting keeps sub-popover and controller-keyboard above Big Picture dialogs", () => {
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "west",
      plain: true,
      isDefault: false,
      context: makeCtx({ topScope: "sub-popover", bpSurfaceActive: true, bpDialogOpen: true }),
    }),
    { kind: "scope-ui", scope: "sub-popover" },
  );
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "south",
      plain: true,
      isDefault: true,
      context: makeCtx({ topScope: "bp-dialog" as never, bpSurfaceActive: true, bpDialogOpen: true }),
    }),
    { kind: "bp-dialog-select" },
  );
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "lt",
      plain: true,
      isDefault: false,
      context: makeCtx({ bpSurfaceActive: true, bpDialogOpen: true }),
    }),
    { kind: "block" },
  );
});

test("resolveScrollTarget locks onto top player scope and refuses to scroll video backdrop in player-idle", () => {
  const dom = new JSDOM(`
    <!doctype html>
    <html>
      <body>
        <main id="outer-page" style="overflow-y:auto;">
          <div id="harbor-player" data-harbor-player="true">
            <div id="menu-drawer" data-tv-focus-scope="true" style="overflow-y:auto;">
              <div style="height:800px">Menu items</div>
            </div>
          </div>
          <div id="popup-host" class="hb-lookup-popup" style="overflow-y:auto;">
            <div style="height:600px">Definitions</div>
          </div>
        </main>
      </body>
    </html>
  `);

  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevDoc = (globalThis as Record<string, unknown>).document;
  const prevEl = (globalThis as Record<string, unknown>).Element;
  const prevHtmlEl = (globalThis as Record<string, unknown>).HTMLElement;
  const prevGetComputedStyle = (globalThis as Record<string, unknown>).getComputedStyle;

  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    Element: dom.window.Element,
    HTMLElement: dom.window.HTMLElement,
    getComputedStyle: (el: Element) => {
      const style = dom.window.getComputedStyle(el);
      if (el.id === "menu-drawer" || el.id === "popup-host" || el.id === "outer-page") {
        return new Proxy(style, {
          get(target, prop) {
            if (prop === "overflowY") return "auto";
            const v = Reflect.get(target, prop);
            return typeof v === "function" ? v.bind(target) : v;
          },
        });
      }
      return style;
    },
  });

  try {
    for (const id of ["menu-drawer", "popup-host", "outer-page"]) {
      const el = dom.window.document.getElementById(id)!;
      Object.defineProperty(el, "clientHeight", { configurable: true, value: 200 });
      Object.defineProperty(el, "scrollHeight", { configurable: true, value: 800 });
    }

    const harborPlayer = dom.window.document.getElementById("harbor-player")!;
    const menuEl = dom.window.document.getElementById("menu-drawer")!;
    const popupEl = dom.window.document.getElementById("popup-host")!;

    // When menu/popup overlays are hidden (player-idle), controller stick scroll must not scroll outer page.
    __resetPlayerScopesForTest();
    menuEl.setAttribute("hidden", "");
    popupEl.setAttribute("hidden", "");
    assert.equal(
      resolveScrollTarget({
        inPlayer: true,
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        activeElement: harborPlayer,
      }),
      null,
    );

    menuEl.removeAttribute("hidden");
    const offMenu = registerPlayerScope({ kind: "player-menu", container: () => menuEl });
    assert.equal(
      resolveScrollTarget({
        inPlayer: true,
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        activeElement: dom.window.document.body,
      }),
      menuEl,
    );

    popupEl.removeAttribute("hidden");
    const offPopup = registerPlayerScope({ kind: "lookup-popup", container: () => popupEl });
    assert.equal(
      resolveScrollTarget({
        inPlayer: true,
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        activeElement: menuEl,
      }),
      popupEl,
    );

    offPopup();
    popupEl.setAttribute("hidden", "");
    assert.equal(
      resolveScrollTarget({
        inPlayer: true,
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        activeElement: dom.window.document.body,
      }),
      menuEl,
    );
    offMenu();
  } finally {
    __resetPlayerScopesForTest();
    Object.assign(globalThis, {
      window: prevWindow,
      document: prevDoc,
      Element: prevEl,
      HTMLElement: prevHtmlEl,
      getComputedStyle: prevGetComputedStyle,
    });
    dom.window.close();
  }
});
