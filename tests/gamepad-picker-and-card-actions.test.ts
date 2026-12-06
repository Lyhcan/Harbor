// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  CARD_ACTION_EVENT,
  CARD_ACTION_HOST_ATTR,
  CARD_HOLD_MS,
  CARD_HOLD_VISUAL_DELAY_MS,
  CARD_HOLDING_ATTR,
  createSouthCardPressController,
  DEFAULT_CONTROLLER_CARD_HOLD_ACTION,
  DEFAULT_CONTROLLER_CARD_SECONDARY_ACTION,
  DEFAULT_CONTROLLER_CONTINUE_TAP_ACTION,
  dispatchCardAction,
  sanitizeControllerCardHoldAction,
  sanitizeControllerCardSecondaryAction,
  sanitizeControllerContinueTapAction,
  type CardActionDetail,
} from "../src/lib/gamepad/card-actions.ts";
import {
  isHorizontallyScrollable,
  resolveHorizontalScrollTarget,
} from "../src/lib/gamepad/scroll-target.ts";
import { resolveAnalogScrollAxis } from "../src/lib/gamepad/sticks.ts";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";

function setupDom(html = "<!doctype html><html><body><div id='root'></div></body></html>") {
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
  setGlobal("navigator", dom.window.navigator);
  setGlobal("localStorage", dom.window.localStorage);
  setGlobal("HTMLElement", dom.window.HTMLElement);
  setGlobal("HTMLButtonElement", dom.window.HTMLButtonElement);
  setGlobal("HTMLInputElement", dom.window.HTMLInputElement);
  setGlobal("HTMLTextAreaElement", dom.window.HTMLTextAreaElement);
  setGlobal("HTMLSelectElement", dom.window.HTMLSelectElement);
  setGlobal("Element", dom.window.Element);
  setGlobal("Node", dom.window.Node);
  setGlobal("Event", dom.window.Event);
  setGlobal("CustomEvent", dom.window.CustomEvent);
  setGlobal("KeyboardEvent", dom.window.KeyboardEvent);
  setGlobal("MouseEvent", dom.window.MouseEvent);
  setGlobal("getComputedStyle", dom.window.getComputedStyle.bind(dom.window));
  setGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  Object.defineProperty(dom.window, "matchMedia", {
    configurable: true,
    value: () => ({
      matches: false,
      media: "",
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });

  if (!dom.window.ResizeObserver) {
    Object.defineProperty(dom.window, "ResizeObserver", {
      configurable: true,
      value: class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    });
  }
  setGlobal("ResizeObserver", dom.window.ResizeObserver);

  const restore = () => {
    for (const [key, desc] of prev.entries()) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  };

  return { dom, restore };
}

function setScrollMetrics(
  el: HTMLElement,
  metrics: { scrollWidth?: number; clientWidth?: number; scrollHeight?: number; clientHeight?: number },
) {
  for (const [k, v] of Object.entries(metrics)) {
    Object.defineProperty(el, k, { configurable: true, value: v });
  }
}

test("card-action sanitizers and parseStoredSettings apply defaults and validate values", () => {
  assert.equal(
    sanitizeControllerContinueTapAction("choose-source"),
    "choose-source",
  );
  assert.equal(sanitizeControllerContinueTapAction("invalid"), DEFAULT_CONTROLLER_CONTINUE_TAP_ACTION);

  assert.equal(sanitizeControllerCardHoldAction("off"), "off");
  assert.equal(sanitizeControllerCardHoldAction("context-menu"), "context-menu");
  assert.equal(sanitizeControllerCardHoldAction("remove"), DEFAULT_CONTROLLER_CARD_HOLD_ACTION);

  assert.equal(sanitizeControllerCardSecondaryAction("remove"), "remove");
  assert.equal(sanitizeControllerCardSecondaryAction("off"), "off");
  assert.equal(
    sanitizeControllerCardSecondaryAction("nope"),
    DEFAULT_CONTROLLER_CARD_SECONDARY_ACTION,
  );

  const parsed = parseStoredSettings(
    JSON.stringify({
      controllerContinueCardTapAction: "open-details",
      controllerCardHoldAction: "play",
      controllerCardSecondaryAction: "remove",
    }),
  );
  assert.equal(parsed.settings.controllerContinueCardTapAction, "open-details");
  assert.equal(parsed.settings.controllerCardHoldAction, "play");
  assert.equal(parsed.settings.controllerCardSecondaryAction, "remove");

  const fallback = parseStoredSettings(
    JSON.stringify({
      controllerContinueCardTapAction: "bad",
      controllerCardHoldAction: 123,
      controllerCardSecondaryAction: null,
    }),
  );
  assert.equal(
    fallback.settings.controllerContinueCardTapAction,
    DEFAULT.controllerContinueCardTapAction,
  );
  assert.equal(fallback.settings.controllerCardHoldAction, DEFAULT.controllerCardHoldAction);
  assert.equal(
    fallback.settings.controllerCardSecondaryAction,
    DEFAULT.controllerCardSecondaryAction,
  );
});

test("createSouthCardPressController enforces zero latency outside cards and when hold is off", () => {
  const { dom, restore } = setupDom(
    `<!doctype html><html><body>
      <button id="plain">Plain</button>
      <button id="cw" ${CARD_ACTION_HOST_ATTR}="continue">Continue</button>
      <button id="poster" ${CARD_ACTION_HOST_ATTR}="media">Poster</button>
    </body></html>`,
  );
  try {
    const controller = createSouthCardPressController({ holdMs: 420, visualDelayMs: 110 });
    const cw = dom.window.document.getElementById("cw") as HTMLButtonElement;
    const poster = dom.window.document.getElementById("poster") as HTMLButtonElement;

    // 1) Non-card focus fires immediately on press.
    let immediateCalls = 0;
    let actionCalls: Array<{ action: string; trigger: string }> = [];
    controller.onPress({
      padId: 0,
      host: null,
      holdAction: "open-details",
      continueTapAction: "play",
      onCardAction: (_h, action, trigger) => actionCalls.push({ action, trigger }),
      onImmediateSelect: () => {
        immediateCalls++;
      },
    });
    assert.equal(immediateCalls, 1);
    assert.equal(actionCalls.length, 0);
    assert.equal(controller.hasPending(0), false);

    // 2) ContinueCard with hold === "off" fires controllerContinueCardTapAction immediately (0 ms)
    // and NEVER falls through to mouse onClick (onImmediateSelect).
    cw.focus();
    immediateCalls = 0;
    actionCalls = [];
    controller.onPress({
      padId: 0,
      host: cw,
      holdAction: "off",
      continueTapAction: "play",
      onCardAction: (_h, action, trigger) => actionCalls.push({ action, trigger }),
      onImmediateSelect: () => {
        immediateCalls++;
      },
    });
    assert.equal(immediateCalls, 0);
    assert.deepEqual(actionCalls, [{ action: "play", trigger: "tap" }]);
    assert.equal(controller.hasPending(0), false);

    // 3) Catalog card with hold === "off" fires normal select immediately (0 ms).
    poster.focus();
    immediateCalls = 0;
    actionCalls = [];
    controller.onPress({
      padId: 0,
      host: poster,
      holdAction: "off",
      continueTapAction: "play",
      onCardAction: (_h, action, trigger) => actionCalls.push({ action, trigger }),
      onImmediateSelect: () => {
        immediateCalls++;
      },
    });
    assert.equal(immediateCalls, 1);
    assert.equal(actionCalls.length, 0);
  } finally {
    restore();
  }
});

test("createSouthCardPressController handles short-tap, long-press hold, visual cue, and cancellations", async () => {
  const { dom, restore } = setupDom(
    `<!doctype html><html><body>
      <button id="cw" ${CARD_ACTION_HOST_ATTR}="continue">Continue</button>
      <button id="other" ${CARD_ACTION_HOST_ATTR}="media">Other</button>
    </body></html>`,
  );
  try {
    const controller = createSouthCardPressController({ holdMs: 80, visualDelayMs: 25 });
    const cw = dom.window.document.getElementById("cw") as HTMLButtonElement;
    const other = dom.window.document.getElementById("other") as HTMLButtonElement;

    // 1) Short tap before holdMs fires continueTapAction on release.
    cw.focus();
    const events: Array<{ action: string; trigger: string }> = [];
    let selects = 0;
    controller.onPress({
      padId: 0,
      host: cw,
      holdAction: "open-details",
      continueTapAction: "choose-source",
      onCardAction: (_h, action, trigger) => events.push({ action, trigger }),
      onImmediateSelect: () => {
        selects++;
      },
    });
    assert.equal(controller.hasPending(0), true);
    assert.equal(events.length, 0);
    const handledRelease = controller.onRelease(0, (_h, action, trigger) =>
      events.push({ action, trigger }),
    );
    assert.equal(handledRelease, true);
    assert.deepEqual(events, [{ action: "choose-source", trigger: "tap" }]);
    assert.equal(selects, 0);

    // 2) Long press sets data-pad-holding="true", then fires holdAction and clears attribute;
    // subsequent release does NOT fire tap.
    events.length = 0;
    controller.onPress({
      padId: 0,
      host: cw,
      holdAction: "open-details",
      continueTapAction: "play",
      onCardAction: (_h, action, trigger) => events.push({ action, trigger }),
      onImmediateSelect: () => {
        selects++;
      },
    });
    await new Promise((r) => setTimeout(r, 40));
    assert.equal(cw.getAttribute(CARD_HOLDING_ATTR), "true");
    await new Promise((r) => setTimeout(r, 65));
    assert.equal(cw.hasAttribute(CARD_HOLDING_ATTR), false);
    assert.deepEqual(events, [{ action: "open-details", trigger: "hold" }]);
    controller.onRelease(0, (_h, action, trigger) => events.push({ action, trigger }));
    assert.equal(events.length, 1);

    // 3) Focus change cancels hold without firing tap or hold.
    events.length = 0;
    controller.onPress({
      padId: 0,
      host: cw,
      holdAction: "open-details",
      continueTapAction: "play",
      onCardAction: (_h, action, trigger) => events.push({ action, trigger }),
      onImmediateSelect: () => {
        selects++;
      },
    });
    await new Promise((r) => setTimeout(r, 35));
    assert.equal(cw.getAttribute(CARD_HOLDING_ATTR), "true");
    other.focus();
    controller.cancelIfFocusChanged(dom.window.document.activeElement);
    assert.equal(controller.hasPending(0), false);
    assert.equal(cw.hasAttribute(CARD_HOLDING_ATTR), false);
    await new Promise((r) => setTimeout(r, 70));
    assert.equal(events.length, 0);
    assert.equal(selects, 0);

    // Verify exported default timing constants are within expected ~400-450ms range.
    assert.ok(CARD_HOLD_MS >= 400 && CARD_HOLD_MS <= 450);
    assert.ok(CARD_HOLD_VISUAL_DELAY_MS > 0 && CARD_HOLD_VISUAL_DELAY_MS < CARD_HOLD_MS);
  } finally {
    restore();
  }
});

test("dispatchTvNav('options') dispatches ContextMenu on activeElement and closes hover preview", async () => {
  const { dom, restore } = setupDom(
    `<!doctype html><html><body><button id="card">Card</button></body></html>`,
  );
  try {
    const { dispatchTvNav } = await import("../src/lib/keyboard-navigation.ts");
    const { getHoverPreviewSnapshot, hoverPreviewEnter, setHoverPreviewGates } = await import(
      "../src/lib/hover-preview/store.ts"
    );
    const card = dom.window.document.getElementById("card") as HTMLButtonElement;
    card.focus();

    setHoverPreviewGates({
      enabled: true,
      finePointer: true,
      viewClear: true,
      searchClosed: true,
      menuClosed: true,
    });
    hoverPreviewEnter({ id: "tt0000001", type: "movie", name: "Test" }, card, 0);

    const seenOnDoc: Array<{ key: string; target: EventTarget | null }> = [];
    dom.window.document.addEventListener("keydown", (e) => {
      if (e.key === "ContextMenu") seenOnDoc.push({ key: e.key, target: e.target });
    });

    dispatchTvNav("options");
    assert.equal(seenOnDoc.length, 1);
    assert.equal(seenOnDoc[0]!.target, card);
    assert.equal(getHoverPreviewSnapshot().status, "idle");

    // Also verify dispatchCardAction for secondary X triggers custom event and context-menu cleanly.
    const seenCardActions: CardActionDetail[] = [];
    card.addEventListener(CARD_ACTION_EVENT, (e) => {
      e.preventDefault();
      seenCardActions.push((e as CustomEvent<CardActionDetail>).detail);
    });
    const prevented = dispatchCardAction(card, "remove", "secondary");
    assert.equal(prevented, true);
    assert.deepEqual(seenCardActions, [{ action: "remove", trigger: "secondary" }]);
  } finally {
    restore();
  }
});

test("StremioRow, CopyLinkButton, and SourceDrawer render sibling buttons with zero nested buttons", async () => {
  const { dom, restore } = setupDom();
  try {
    dom.window.localStorage.setItem("harbor.settings", JSON.stringify({}));
    const { SettingsProvider } = await import("../src/lib/settings.tsx");
    const { StremioRow } = await import("../src/views/play-picker/stremio-row.tsx");
    const { SourceDrawer } = await import("../src/views/play-picker/source-drawer.tsx");
    const { CopyLinkButton } = await import("../src/components/player/copy-link-button.tsx");

    const sampleStream = {
      id: "torrentio-1",
      addonId: "torrentio",
      addonName: "Torrentio",
      name: "Torrentio 1080p",
      title: "Movie.2025.1080p.WEB-DL.mkv",
      rawTitle: "Movie.2025.1080p.WEB-DL.mkv",
      filename: "Movie.2025.1080p.WEB-DL.mkv",
      url: "https://example.test/stream.mkv",
      resolution: "1080p",
      source: "WEB-DL",
      codec: "HEVC",
      hdrFormat: null,
      audio: { codec: "DD+", channels: 6 },
      audioLanguages: ["eng"],
      edition: null,
      remux: false,
      repackIteration: 0,
      cached: {},
      inLibrary: {},
      suspect: [],
      size: 2_500_000_000,
      seeders: 40,
      tier: "1080p",
      score: 100,
      badges: [],
    } as never;

    const rootEl = dom.window.document.getElementById("root")!;
    const root = createRoot(rootEl);
    let played = 0;

    await act(async () => {
      root.render(
        React.createElement(
          SettingsProvider,
          null,
          React.createElement(StremioRow, {
            stream: sampleStream,
            failed: false,
            addonLogo: null,
            initialFocus: true,
            onPlay: () => {
              played++;
            },
          }),
          React.createElement(SourceDrawer, {
            open: true,
            onToggle: () => {},
            count: 1,
            addonCount: 1,
            usedAddons: [{ id: "torrentio", name: "Torrentio", logo: null }],
            streams: [sampleStream],
            debrids: [],
            getAddonLogo: () => null,
            onPlay: () => {
              played++;
            },
            resolvingId: null,
            showName: "Movie",
          }),
          React.createElement(CopyLinkButton, { url: "https://example.test/direct.mkv" }),
        ),
      );
    });

    const buttons = [...rootEl.querySelectorAll("button")];
    assert.ok(buttons.length >= 4);
    for (const btn of buttons) {
      assert.equal(
        btn.querySelector("button"),
        null,
        "Buttons must never contain nested <button> elements",
      );
      assert.equal(btn.querySelector('[role="button"]'), null);
    }

    const playButtons = [...rootEl.querySelectorAll<HTMLButtonElement>("[data-source-play-button]")];
    const copyButtons = [...rootEl.querySelectorAll<HTMLButtonElement>("[data-copy-link-button]")];
    assert.equal(playButtons.length, 2);
    assert.equal(copyButtons.length, 3);
    assert.notEqual(playButtons[0], copyButtons[0]);
    assert.equal(playButtons[0]!.hasAttribute("data-tv-initial-focus"), true);

    await act(async () => {
      playButtons[0]!.click();
    });
    assert.equal(played, 1);

    await act(async () => {
      root.unmount();
    });
  } finally {
    restore();
  }
});

test("resolveAnalogScrollAxis enforces vertical dominance and hysteresis", () => {
  assert.deepEqual(resolveAnalogScrollAxis(0.1, 0.2, 0.3, null), { axis: null, raw: 0 });

  // Vertical scrolling with moderate horizontal thumb wobble stays locked to "y".
  assert.deepEqual(resolveAnalogScrollAxis(0.45, 0.6, 0.2, null), { axis: "y", raw: 0.6 });
  assert.deepEqual(resolveAnalogScrollAxis(0.7, 0.55, 0.2, "y"), { axis: "y", raw: 0.55 });

  // Clear horizontal push (> 1.25x from rest, > 1.5x from "y") selects "x".
  assert.deepEqual(resolveAnalogScrollAxis(0.8, 0.3, 0.2, null), { axis: "x", raw: 0.8 });
  assert.deepEqual(resolveAnalogScrollAxis(-0.85, 0.4, 0.2, "y"), { axis: "x", raw: -0.85 });

  // Once locked to "x", stays on "x" until |y| > |x| * 1.35.
  assert.deepEqual(resolveAnalogScrollAxis(0.6, 0.65, 0.2, "x"), { axis: "x", raw: 0.6 });
  assert.deepEqual(resolveAnalogScrollAxis(0.4, 0.7, 0.2, "x"), { axis: "y", raw: 0.7 });
});

test("isHorizontallyScrollable and resolveHorizontalScrollTarget resolve pointer and focused row tracks", () => {
  const { dom, restore } = setupDom(
    `<!doctype html><html><body>
      <main>
        <div id="track" class="harbor-row-track" style="overflow-x: auto; overflow-y: hidden;">
          <button id="card">Card</button>
          <input id="slider" type="range" min="0" max="100" value="50" />
        </div>
        <div id="non-scroll" style="overflow-x: hidden;">
          <button id="plain-btn">Plain</button>
        </div>
      </main>
    </body></html>`,
  );
  try {
    const track = dom.window.document.getElementById("track") as HTMLElement;
    const card = dom.window.document.getElementById("card") as HTMLButtonElement;
    const slider = dom.window.document.getElementById("slider") as HTMLInputElement;
    const nonScroll = dom.window.document.getElementById("non-scroll") as HTMLElement;
    const plainBtn = dom.window.document.getElementById("plain-btn") as HTMLButtonElement;

    setScrollMetrics(track, { scrollWidth: 1600, clientWidth: 800 });
    setScrollMetrics(nonScroll, { scrollWidth: 1600, clientWidth: 800 });

    assert.equal(isHorizontallyScrollable(track), true);
    assert.equal(isHorizontallyScrollable(nonScroll), false);

    // 1) Virtual pointer over card in row resolves the horizontal track.
    assert.equal(
      resolveHorizontalScrollTarget({
        pointerVisible: true,
        pointerHit: card,
        pointerX: 100,
        pointerY: 100,
        inPlayer: false,
        activeElement: null,
      }),
      track,
    );

    // 2) Focused card in row without virtual pointer also resolves the horizontal track.
    card.focus();
    assert.equal(
      resolveHorizontalScrollTarget({
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        inPlayer: false,
        activeElement: dom.window.document.activeElement,
      }),
      track,
    );

    // 3) Range inputs and player background are never hijacked.
    slider.focus();
    assert.equal(
      resolveHorizontalScrollTarget({
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        inPlayer: false,
        activeElement: dom.window.document.activeElement,
      }),
      null,
    );
    card.focus();
    assert.equal(
      resolveHorizontalScrollTarget({
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        inPlayer: true,
        activeElement: dom.window.document.activeElement,
      }),
      null,
    );
    plainBtn.focus();
    assert.equal(
      resolveHorizontalScrollTarget({
        pointerVisible: false,
        pointerX: 0,
        pointerY: 0,
        inPlayer: false,
        activeElement: dom.window.document.activeElement,
      }),
      null,
    );
  } finally {
    restore();
  }
});
