// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import { readFileSync } from "node:fs";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import * as React from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import {
  computeClipInsets,
  DEFAULT_FOCUS_OUTLINE_COLOR,
  DEFAULT_FOCUS_OUTLINE_STYLE,
  DEFAULT_FOCUS_OUTLINE_THICKNESS,
  resolveCornerRadius,
  resolveFocusPalette,
  resolveFocusVisualTarget,
  sanitizeFocusOutlineColor,
  sanitizeFocusOutlineStyle,
  sanitizeFocusOutlineThickness,
} from "../src/lib/gamepad/focus-ring.ts";
import {
  findBest,
  findClosestByX,
  findNearestToPoint,
  FOCUSABLE_SELECTOR,
  hasHiddenAncestor,
  stepRangeInput,
} from "../src/lib/keyboard-navigation/geometry.ts";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";

function withDom<T>(html: string, fn: (dom: JSDOM) => T): T {
  const dom = new JSDOM(html, { url: "https://harbor.local/" });
  const keys = [
    "window",
    "document",
    "HTMLElement",
    "HTMLInputElement",
    "Event",
    "KeyboardEvent",
    "getComputedStyle",
  ] as const;
  const prev = new Map<string, PropertyDescriptor | undefined>();
  for (const key of keys) {
    prev.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  }
  const setGlobal = (key: string, value: unknown) => {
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
  setGlobal("Event", dom.window.Event);
  setGlobal("KeyboardEvent", dom.window.KeyboardEvent);
  setGlobal("getComputedStyle", dom.window.getComputedStyle.bind(dom.window));

  try {
    return fn(dom);
  } finally {
    for (const key of keys) {
      const desc = prev.get(key);
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
}

function setRect(el: HTMLElement, rect: { left: number; top: number; width: number; height: number }) {
  const full = {
    x: rect.left,
    y: rect.top,
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    right: rect.left + rect.width,
    bottom: rect.top + rect.height,
    toJSON() {
      return this;
    },
  };
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => full,
  });
}

test("focus outline settings defaults and sanitizers clamp valid values", () => {
  assert.equal(DEFAULT.controllerFocusOutlineThickness, DEFAULT_FOCUS_OUTLINE_THICKNESS);
  assert.equal(DEFAULT.controllerFocusOutlineStyle, DEFAULT_FOCUS_OUTLINE_STYLE);
  assert.equal(DEFAULT.controllerFocusOutlineColor, DEFAULT_FOCUS_OUTLINE_COLOR);

  assert.equal(sanitizeFocusOutlineThickness(1), 2);
  assert.equal(sanitizeFocusOutlineThickness(9), 5);
  assert.equal(sanitizeFocusOutlineThickness(3.6), 4);
  assert.equal(sanitizeFocusOutlineThickness("bad"), 3);

  assert.equal(sanitizeFocusOutlineStyle("glow"), "glow");
  assert.equal(sanitizeFocusOutlineStyle("unknown"), "double");

  assert.equal(sanitizeFocusOutlineColor("high-contrast"), "high-contrast");
  assert.equal(sanitizeFocusOutlineColor("invalid"), "accent");

  const { settings: parsed } = parseStoredSettings(
    JSON.stringify({
      controllerFocusOutlineThickness: 99,
      controllerFocusOutlineStyle: "ring",
      controllerFocusOutlineColor: "high-contrast",
    }),
  );
  assert.equal(parsed.controllerFocusOutlineThickness, 5);
  assert.equal(parsed.controllerFocusOutlineStyle, "ring");
  assert.equal(parsed.controllerFocusOutlineColor, "high-contrast");
});

test("resolveFocusPalette builds adaptive contrast halos for dark and light surfaces", () => {
  const darkDouble = resolveFocusPalette({
    colorMode: "accent",
    style: "double",
    thickness: 3,
    lightSurface: false,
  });
  assert.equal(darkDouble.borderColor, "var(--color-accent)");
  assert.equal(darkDouble.borderWidth, 3);
  assert.match(darkDouble.boxShadow, /rgba\(0, 0, 0, 0\.90\)/);
  assert.match(darkDouble.boxShadow, /rgba\(255, 255, 255, 0\.24\)/);

  const lightDouble = resolveFocusPalette({
    colorMode: "accent",
    style: "double",
    thickness: 4,
    lightSurface: true,
  });
  assert.equal(lightDouble.borderColor, "var(--color-accent)");
  assert.match(lightDouble.boxShadow, /rgba\(255, 255, 255, 0\.94\)/);
  assert.match(lightDouble.boxShadow, /rgba\(15, 23, 42, 0\.42\)/);

  const darkContrast = resolveFocusPalette({
    colorMode: "high-contrast",
    style: "ring",
    thickness: 2,
    lightSurface: false,
  });
  assert.equal(darkContrast.borderColor, "#ffffff");

  const lightContrastGlow = resolveFocusPalette({
    colorMode: "high-contrast",
    style: "glow",
    thickness: 5,
    lightSurface: true,
  });
  assert.equal(lightContrastGlow.borderColor, "#0f172a");
  assert.match(lightContrastGlow.boxShadow, /26px/);
});

test("computeClipInsets clips smoothly against scroll containers and detects offscreen", () => {
  const viewport = { width: 1280, height: 720 };

  const inside = computeClipInsets(
    { top: 120, right: 320, bottom: 260, left: 120, width: 200, height: 140 },
    [{ top: 80, right: 1280, bottom: 720, left: 0, width: 1280, height: 640 }],
    viewport,
  );
  assert.deepEqual(inside, { clipPath: null, fullyClipped: false });

  const partial = computeClipInsets(
    { top: 64, right: 320, bottom: 260, left: 120, width: 200, height: 196 },
    [{ top: 80, right: 1280, bottom: 720, left: 0, width: 1280, height: 640 }],
    viewport,
  );
  assert.equal(partial.fullyClipped, false);
  assert.equal(partial.clipPath, "inset(16px 0px 0px 0px)");

  const hidden = computeClipInsets(
    { top: 10, right: 320, bottom: 75, left: 120, width: 200, height: 65 },
    [{ top: 80, right: 1280, bottom: 720, left: 0, width: 1280, height: 640 }],
    viewport,
  );
  assert.deepEqual(hidden, { clipPath: null, fullyClipped: true });
});

test("resolveFocusVisualTarget and resolveCornerRadius target poster artwork and frames cleanly", () =>
  withDom(
    `
      <div id="card" data-media-card="true">
        <div class="harbor-poster" style="border-radius: 12px"></div>
        <span>Title</span>
      </div>
      <button id="customBtn"><span data-tv-focus-frame style="border-radius: 999px">Inner</span></button>
      <div data-search-overlay="true">
        <div data-tv-text-field><input id="overlayInput" data-tv-text-auto="true" data-search-editing="true" /></div>
      </div>
    `,
    () => {
      const card = document.getElementById("card")!;
      const poster = card.querySelector<HTMLElement>(".harbor-poster")!;
      assert.equal(resolveFocusVisualTarget(card), poster);
      assert.equal(resolveCornerRadius(card, poster, 5), "17px 17px 17px 17px");

      const customBtn = document.getElementById("customBtn")!;
      const frame = customBtn.querySelector<HTMLElement>("[data-tv-focus-frame]")!;
      assert.equal(resolveFocusVisualTarget(customBtn), frame);
      assert.equal(resolveCornerRadius(customBtn, frame, 5), "9999px 9999px 9999px 9999px");

      const overlayInput = document.getElementById("overlayInput")!;
      assert.equal(resolveFocusVisualTarget(overlayInput), null);
    },
  ));

test("findBest normalized overlap prevents wide banners from stealing vertical focus from closer controls", () =>
  withDom(
    `
      <button id="episodeBtn">Ep 1</button>
      <button id="playHero">Play</button>
      <button id="backBtn">Back</button>
    `,
    () => {
      const episodeBtn = document.getElementById("episodeBtn")!;
      const playHero = document.getElementById("playHero")!;
      const backBtn = document.getElementById("backBtn")!;

      setRect(episodeBtn, { left: 100, top: 680, width: 220, height: 110 });
      setRect(playHero, { left: 96, top: 520, width: 180, height: 48 });
      setRect(backBtn, { left: 40, top: 32, width: 920, height: 40 });

      const winner = findBest(episodeBtn, [playHero, backBtn], "up");
      assert.equal(winner, playHero);
    },
  ));

test("findClosestByX enforces strict vertical direction and bounded bandSlack across Hero and Topbar", () =>
  withDom(
    `
      <header data-tv-top-chrome><button id="topNav">Home</button></header>
      <section data-tv-hero-zone><button id="heroCta">Watch</button></section>
      <section><button id="row1Card">Movie 1</button></section>
    `,
    () => {
      const topNav = document.getElementById("topNav")!;
      const heroCta = document.getElementById("heroCta")!;
      const row1Card = document.getElementById("row1Card")!;

      setRect(topNav, { left: 220, top: 18, width: 100, height: 36 });
      setRect(heroCta, { left: 90, top: 440, width: 180, height: 140 });
      setRect(row1Card, { left: 90, top: 640, width: 160, height: 220 });

      // Home Hero Down should only go down to Row 1, never backward up to Topbar
      assert.equal(findClosestByX(heroCta, [topNav], "down"), null);
      assert.equal(findClosestByX(heroCta, [topNav, row1Card], "down"), row1Card);
      // Series Detail going Up from Row 1 picks Play CTA before Topbar
      assert.equal(findClosestByX(row1Card, [heroCta, topNav], "up"), heroCta);
    },
  ));

test("findNearestToPoint recovers nearest visible element instead of resetting to all[0]", () =>
  withDom(
    `
      <button id="topBtn">Top</button>
      <button id="midBtn">Middle</button>
      <button id="farBtn">Far</button>
    `,
    () => {
      const topBtn = document.getElementById("topBtn")!;
      const midBtn = document.getElementById("midBtn")!;
      const farBtn = document.getElementById("farBtn")!;

      setRect(topBtn, { left: 80, top: 40, width: 120, height: 40 });
      setRect(midBtn, { left: 320, top: 420, width: 140, height: 40 });
      setRect(farBtn, { left: 860, top: 620, width: 140, height: 40 });

      const target = findNearestToPoint({ cx: 360, cy: 430 }, [topBtn, midBtn, farBtn]);
      assert.equal(target, midBtn);
    },
  ));

test("stepRangeInput uses native HTMLInputElement value setter, dispatches input+change, clamps, and honors RTL", () =>
  withDom(`<input id="slider" type="range" min="0" max="10" step="2" value="4" />`, () => {
    const input = document.getElementById("slider") as HTMLInputElement;
    const seenEvents: string[] = [];
    let setterCalls = 0;
    const origDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!;
    Object.defineProperty(HTMLInputElement.prototype, "value", {
      configurable: true,
      get() {
        return origDesc.get!.call(this);
      },
      set(v: string) {
        setterCalls += 1;
        return origDesc.set!.call(this, v);
      },
    });
    try {
      input.addEventListener("input", () => seenEvents.push(`input:${input.value}`));
      input.addEventListener("change", () => seenEvents.push(`change:${input.value}`));

      assert.equal(stepRangeInput(input, "right"), true);
      assert.equal(input.value, "6");
      assert.ok(setterCalls >= 1);
      assert.deepEqual(seenEvents, ["input:6", "change:6"]);

      // RTL flips direction semantics
      input.style.direction = "rtl";
      assert.equal(stepRangeInput(input, "right"), true);
      assert.equal(input.value, "4");

      // Bounds stop and return false
      input.style.direction = "ltr";
      input.value = "0";
      assert.equal(stepRangeInput(input, "left"), false);
    } finally {
      Object.defineProperty(HTMLInputElement.prototype, "value", origDesc);
    }
  }));

test("FOCUSABLE_SELECTOR excludes tabindex=-1 and hasHiddenAncestor detects opacity 0 and collapsed 0fr", () =>
  withDom(
    `
      <div id="root">
        <button id="backdrop" tabindex="-1">Close</button>
        <button id="realBtn">Open</button>
        <div id="customOpt" data-focusable="true">Item</div>
        <div id="collapsed" style="overflow: hidden; height: 0px;">
          <button id="hiddenFilter">Filter</button>
        </div>
        <div id="faded" style="opacity: 0;">
          <button id="fadedBtn">Hidden</button>
        </div>
      </div>
    `,
    () => {
      const matched = Array.from(document.querySelectorAll(FOCUSABLE_SELECTOR)).map((el) => el.id);
      assert.equal(matched.includes("backdrop"), false);
      assert.equal(matched.includes("realBtn"), true);
      assert.equal(matched.includes("customOpt"), true);

      const collapsed = document.getElementById("collapsed")!;
      setRect(collapsed, { left: 0, top: 0, width: 300, height: 0 });
      assert.equal(hasHiddenAncestor(document.getElementById("hiddenFilter")!), true);
      assert.equal(hasHiddenAncestor(document.getElementById("fadedBtn")!), true);
      assert.equal(hasHiddenAncestor(document.getElementById("realBtn")!), false);
    },
  ));

test("Marco 2 spatial-nav, overlay, chrome, dropdown, modal, and settings contracts hold in source", () => {
  const navSrc = readFileSync("src/lib/keyboard-navigation.ts", "utf8");
  const overlaySrc = readFileSync("src/components/focus-ring-overlay.tsx", "utf8");
  const modalSrc = readFileSync("src/components/modal-shell.tsx", "utf8");
  const topbarSrc = readFileSync("src/chrome/topbar.tsx", "utf8");
  const hybridSrc = readFileSync("src/chrome/hybrid-title-bar.tsx", "utf8");
  const floatingBackSrc = readFileSync("src/chrome/floating-back.tsx", "utf8");
  const dockSrc = readFileSync("src/chrome/minui-dock.tsx", "utf8");
  const floatingTopSrc = readFileSync("src/chrome/minui-dock/floating-top.tsx", "utf8");
  const winCtlBtnSrc = readFileSync("src/chrome/window-control-button.tsx", "utf8");
  const addonsSrc = readFileSync("src/views/addons.tsx", "utf8");
  const searchSrc = readFileSync("src/components/search/search-overlay.tsx", "utf8");
  const navArrowSrc = readFileSync("src/components/nav-arrow.tsx", "utf8");
  const rowSrc = readFileSync("src/components/row.tsx", "utf8");
  const arcPickerSrc = readFileSync("src/views/detail/series-episodes/season-arc-picker.tsx", "utf8");
  const sortCtrlSrc = readFileSync("src/views/detail/episode-grid-controls.tsx", "utf8");
  const cinemetaSrc = readFileSync("src/views/detail/cinemeta-episodes.tsx", "utf8");
  const animePickerSrc = readFileSync(
    "src/views/detail/anime-episodes/anime-season-picker.tsx",
    "utf8",
  );
  const controllersPanelSrc = readFileSync("src/views/settings/controllers-panel.tsx", "utf8");
  const settingsNavSrc = readFileSync("src/views/settings/nav.tsx", "utf8");

  assert.match(navSrc, /if \(!e\.isTrusted\) return;/);
  assert.match(navSrc, /harbor:\/\/window-activity/);
  assert.match(navSrc, /WINDOW_RESTORE_POINTER_GUARD_MS/);
  assert.match(navSrc, /dispatchTvNav[\s\S]*?setKeysModality\(\)/);
  assert.match(navSrc, /resolveActiveScroller/);
  assert.match(navSrc, /\.harbor-layer-active main/);

  assert.match(overlaySrc, /document\.documentElement\.dataset\.focusRingOverlay = "on"/);
  assert.match(overlaySrc, /ResizeObserver/);
  assert.match(overlaySrc, /createPortal\(/);

  assert.match(modalSrc, /data-tv-focus-scope=\{closing \? undefined : "true"\}/);
  assert.match(modalSrc, /root\.querySelector\("\[autofocus\]"\)/);
  assert.match(modalSrc, /pushBackHandler\(/);
  assert.match(modalSrc, /<TvModalClose/);

  assert.match(topbarSrc, /data-tv-top-chrome/);
  assert.match(hybridSrc, /data-tv-top-chrome/);
  assert.match(floatingBackSrc, /data-tv-top-chrome/);
  assert.match(floatingTopSrc, /data-tv-top-chrome/);
  assert.match(dockSrc, /data-tv-bottom-chrome/);
  assert.match(winCtlBtnSrc, /data-tv-skip="true"/);

  assert.match(searchSrc, /data-tv-skip="true"/);
  assert.match(addonsSrc, /inert=\{!filtersOpen\}/);
  assert.match(addonsSrc, /data-tv-skip=\{!filtersOpen \? "true" : undefined\}/);
  assert.match(navArrowSrc, /data-tv-skip="true"/);
  assert.match(rowSrc, /data-tv-skip="true"/);

  for (const dropdownSrc of [arcPickerSrc, sortCtrlSrc, cinemetaSrc, animePickerSrc]) {
    assert.match(dropdownSrc, /data-tv-focus-scope="true"/);
    assert.match(dropdownSrc, /useTvFocusScope\(/);
    assert.match(dropdownSrc, /pushBackHandler\(/);
    assert.match(dropdownSrc, /advanceFocus\(/);
  }

  assert.match(controllersPanelSrc, /title=\{t\("Focus outline"\)\}/);
  assert.match(controllersPanelSrc, /controllerFocusOutlineThickness/);
  assert.match(controllersPanelSrc, /controllerFocusOutlineStyle/);
  assert.match(controllersPanelSrc, /controllerFocusOutlineColor/);
  assert.match(settingsNavSrc, /label: "Focus outline thickness"/);
  assert.match(settingsNavSrc, /label: "Focus outline style"/);
  assert.match(settingsNavSrc, /label: "Focus outline color"/);

  const indexCssSrc = readFileSync("src/index.css", "utf8");
  const kawaiiSrc = readFileSync("src/lib/theme-kawaii.ts", "utf8");
  const hoverPreviewSrc = readFileSync("src/components/hover-preview.tsx", "utf8");
  const useGamepadSrc = readFileSync("src/lib/gamepad/use-gamepad.ts", "utf8");

  assert.match(hoverPreviewSrc, /pushBackHandler\(\(\) => \{\s*closeHoverPreview\("hard"\);/);
  assert.match(hoverPreviewSrc, /if \(scene && scene\.pos && !scene\.exiting\) setHoverPreviewPanel\(panelRef\.current\)/);
  assert.match(hoverPreviewSrc, /data-hover-preview-panel="true"/);

  assert.match(indexCssSrc, /html\[data-gamepad-cursor-hide="on"\][\s\S]*?cursor:\s*none !important/);
  assert.doesNotMatch(indexCssSrc, /html\[data-gamepad-cursor-hide="on"\]\s*body[\s\S]*?pointer-events:\s*none/);
  assert.match(
    indexCssSrc,
    /html\[data-gamepad-cursor-hide="on"\]:not\(\[data-gamepad-pointer\]\)\s+button\.group:not\(\[data-no-card-ring\]\):hover\s+\.harbor-card-ring::after/,
  );
  assert.match(
    kawaiiSrc,
    /html:not\(\[data-focus-ring-overlay="on"\]\)\s*\[data-focused-card\]:is\(:focus-visible,\s*\[data-tv-focused="true"\]\)\s*\.harbor-poster/,
  );
  assert.match(useGamepadSrc, /hidePhysicalCursor\(\)/);
  assert.match(useGamepadSrc, /showPhysicalCursor\(\)/);
});

test("Desktop mode with tvNavigation=false still renders FocusRingOverlay on controller/Tab focus and routes B (Back) stack", async () => {
  const dom = new JSDOM(
    `<!doctype html><html><body><div id="root"></div><main><button id="btn1">One</button><button id="btn2">Two</button><h1 id="heading" tabindex="-1" class="hset-title">Settings</h1></main></body></html>`,
    { url: "https://harbor.local/", pretendToBeVisual: true },
  );

  const rafQueue = new Map<number, FrameRequestCallback>();
  let nextRafId = 1;
  const mockRaf = (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  const mockCancelRaf = (id: number) => {
    rafQueue.delete(id);
  };
  const flushRaf = () => {
    const pending = [...rafQueue.entries()];
    rafQueue.clear();
    for (const [, cb] of pending) cb(Date.now());
  };

  class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  class MockMutationObserver {
    observe() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }

  const globals: Record<string, unknown> = {
    window: dom.window,
    document: dom.window.document,
    Element: dom.window.Element,
    Node: dom.window.Node,
    HTMLElement: dom.window.HTMLElement,
    HTMLInputElement: dom.window.HTMLInputElement,
    HTMLSelectElement: dom.window.HTMLSelectElement,
    HTMLTextAreaElement: dom.window.HTMLTextAreaElement,
    Event: dom.window.Event,
    KeyboardEvent: dom.window.KeyboardEvent,
    CustomEvent: dom.window.CustomEvent,
    FocusEvent: dom.window.FocusEvent,
    MouseEvent: dom.window.MouseEvent,
    PointerEvent: dom.window.PointerEvent ?? dom.window.MouseEvent,
    ResizeObserver: MockResizeObserver,
    MutationObserver: MockMutationObserver,
    localStorage: dom.window.localStorage,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    requestAnimationFrame: mockRaf,
    cancelAnimationFrame: mockCancelRaf,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  Object.defineProperty(dom.window, "requestAnimationFrame", {
    configurable: true,
    value: mockRaf,
  });
  Object.defineProperty(dom.window, "cancelAnimationFrame", {
    configurable: true,
    value: mockCancelRaf,
  });
  Object.defineProperty(dom.window, "ResizeObserver", {
    configurable: true,
    value: MockResizeObserver,
  });
  Object.defineProperty(dom.window, "MutationObserver", {
    configurable: true,
    value: MockMutationObserver,
  });
  Object.defineProperty(dom.window.HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: () => {},
  });
  const capturedPointerDown: Array<(e: Event) => void> = [];
  const origWinAddListener = dom.window.addEventListener.bind(dom.window);
  dom.window.addEventListener = ((
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) => {
    if (type === "pointerdown" && typeof listener === "function") {
      capturedPointerDown.push(listener as (e: Event) => void);
    }
    return origWinAddListener(type, listener, options);
  }) as typeof dom.window.addEventListener;

  const prev = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries(globals)) {
    prev.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true,
    });
  }

  const mountBox = (el: HTMLElement, rect: { left: number; top: number; width: number; height: number }) => {
    setRect(el, rect);
    Object.defineProperty(el, "getClientRects", {
      configurable: true,
      value: () => [
        {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          right: rect.left + rect.width,
          bottom: rect.top + rect.height,
        },
      ],
    });
  };

  try {
    dom.window.localStorage.setItem(
      "harbor.settings",
      JSON.stringify({
        tvNavigation: false,
        controllerSupportEnabled: true,
        controllerFocusOutlineThickness: 2,
        controllerFocusOutlineStyle: "ring",
        controllerFocusOutlineColor: "accent",
      }),
    );

    const { SettingsProvider } = await import("../src/lib/settings.tsx");
    const { FocusRingOverlay } = await import("../src/components/focus-ring-overlay.tsx");
    const { dispatchTvNav, getTvFocusState, useKeyboardNavigation } = await import(
      "../src/lib/keyboard-navigation.ts"
    );

    const btn1 = document.getElementById("btn1")!;
    const btn2 = document.getElementById("btn2")!;
    const heading = document.getElementById("heading")!;
    mountBox(btn1, { left: 40, top: 120, width: 140, height: 44 });
    mountBox(btn2, { left: 40, top: 200, width: 140, height: 44 });
    mountBox(heading, { left: 40, top: 40, width: 220, height: 32 });

    let outerBackCount = 0;
    let innerBackCount = 0;

    function InnerBack({ active }: { active: boolean }) {
      useKeyboardNavigation({
        enabled: false,
        remoteBackEnabled: active,
        onBack: () => {
          innerBackCount += 1;
          return true;
        },
      });
      return null;
    }

    function Harness({ mountInner }: { mountInner: boolean }) {
      useKeyboardNavigation({
        enabled: false,
        remoteBackEnabled: true,
        wrap: false,
        onBack: () => {
          outerBackCount += 1;
          return true;
        },
      });
      return React.createElement(
        SettingsProvider,
        null,
        React.createElement(FocusRingOverlay, null),
        mountInner ? React.createElement(InnerBack, { active: true }) : null,
      );
    }

    const root = createRoot(document.getElementById("root")!);
    try {
      await act(async () => {
        root.render(React.createElement(Harness, { mountInner: false }));
      });
      await act(async () => {
        flushRaf();
      });

      assert.equal(document.documentElement.dataset.focusRingOverlay, "on");
      assert.equal(getTvFocusState().navEnabled, false);

      // Keyboard ArrowDown and Escape must NOT be hijacked when enabled=false.
      const arrowEvt = new dom.window.KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      });
      const escEvt = new dom.window.KeyboardEvent("keydown", {
        key: "Escape",
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        btn1.dispatchEvent(arrowEvt);
        btn1.dispatchEvent(escEvt);
      });
      assert.equal(arrowEvt.defaultPrevented, false);
      assert.equal(escEvt.defaultPrevented, false);

      // Controller D-pad navigation activates keys modality and renders the overlay ring.
      await act(async () => {
        dispatchTvNav("down");
      });
      await act(async () => {
        flushRaf();
      });

      const ringEl = document.querySelector<HTMLElement>('[data-harbor-focus-ring-overlay="true"]');
      assert.ok(ringEl, "FocusRingOverlay portal element must exist");
      assert.equal(document.documentElement.getAttribute("data-input-modality"), "keys");
      assert.equal(document.activeElement, btn1);
      assert.equal(btn1.getAttribute("data-tv-focused"), "true");
      assert.equal(ringEl.style.visibility, "visible");
      assert.equal(ringEl.style.opacity, "1");
      assert.notEqual(ringEl.style.width, "0px");

      // Native focusin (e.g. Tab, PlayPicker, ControllerKeyboard) moves the ring to btn2.
      await act(async () => {
        btn2.focus();
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(btn1.hasAttribute("data-tv-focused"), false);
      assert.equal(btn2.getAttribute("data-tv-focused"), "true");
      assert.equal(ringEl.style.visibility, "visible");
      assert.equal(ringEl.style.opacity, "1");

      // Non-interactive programmatic heading[tabindex="-1"] must NOT display a ring.
      await act(async () => {
        heading.focus();
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(ringEl.style.visibility, "hidden");
      assert.equal(ringEl.style.opacity, "0");

      // Controller B (Back) stack works even with enabled=false, and nested hooks restore cleanly.
      act(() => {
        dispatchTvNav("back");
      });
      assert.equal(outerBackCount, 1);

      await act(async () => {
        root.render(React.createElement(Harness, { mountInner: true }));
      });
      act(() => {
        dispatchTvNav("back");
      });
      assert.equal(innerBackCount, 1);
      assert.equal(outerBackCount, 1);

      await act(async () => {
        root.render(React.createElement(Harness, { mountInner: false }));
      });
      act(() => {
        dispatchTvNav("back");
      });
      assert.equal(outerBackCount, 2);

      // Re-focus btn1 via controller, then verify trusted pointerdown hides the ring.
      await act(async () => {
        dispatchTvNav("down");
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(ringEl.style.visibility, "visible");

      // Untrusted pointerdown must be ignored; trusted pointerdown hides the ring.
      await act(async () => {
        window.dispatchEvent(new dom.window.Event("pointerdown", { bubbles: true, cancelable: true }));
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(document.documentElement.getAttribute("data-input-modality"), "keys");
      assert.equal(ringEl.style.visibility, "visible");

      assert.ok(capturedPointerDown.length >= 1, "pointerdown listener must be registered");
      await act(async () => {
        for (const fn of capturedPointerDown) {
          fn({ isTrusted: true, target: document.body } as unknown as Event);
        }
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(document.documentElement.getAttribute("data-input-modality"), "pointer");
      assert.equal(ringEl.style.visibility, "hidden");
      assert.equal(ringEl.style.opacity, "0");
    } finally {
      await act(async () => {
        root.unmount();
      });
    }
  } finally {
    for (const [key] of Object.entries(globals)) {
      const desc = prev.get(key);
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
});

test("FocusRingOverlay frames open HoverPreview, B closes only preview, virtual cursor suppresses duplicate ring, and physical mouse wakes cleanly", async () => {
  const dom = new JSDOM(
    `<!doctype html><html><body>
      <div id="root"></div>
      <main>
        <button id="card1" data-media-card="true"><div id="poster1" class="harbor-poster" data-preview-anchor="true"></div></button>
        <button id="card2" data-media-card="true"><div id="poster2" class="harbor-poster" data-preview-anchor="true"></div></button>
      </main>
      <div id="previewPanel" data-hover-preview-panel="true"></div>
    </body></html>`,
    { url: "https://harbor.local/", pretendToBeVisual: true },
  );

  const rafQueue = new Map<number, FrameRequestCallback>();
  let nextRafId = 1;
  const mockRaf = (cb: FrameRequestCallback) => {
    const id = nextRafId++;
    rafQueue.set(id, cb);
    return id;
  };
  const mockCancelRaf = (id: number) => {
    rafQueue.delete(id);
  };
  const flushRaf = () => {
    const pending = [...rafQueue.entries()];
    rafQueue.clear();
    for (const [, cb] of pending) cb(Date.now());
  };

  let nextTimerId = 1;
  const timers = new Map<number, () => void>();
  const mockSetTimeout = ((fn: () => void) => {
    const id = nextTimerId++;
    timers.set(id, fn);
    return id;
  }) as unknown as typeof window.setTimeout;
  const mockClearTimeout = ((id: number) => {
    timers.delete(id);
  }) as unknown as typeof window.clearTimeout;
  const flushTimers = () => {
    const pending = [...timers.entries()];
    timers.clear();
    for (const [, fn] of pending) fn();
  };

  class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  class MockMutationObserver {
    observe() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }

  const capturedListeners = new Map<string, Array<(e: Event) => void>>();
  const origWinAddListener = dom.window.addEventListener.bind(dom.window);
  dom.window.addEventListener = ((
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) => {
    if (typeof listener === "function") {
      const list = capturedListeners.get(type) ?? [];
      list.push(listener as (e: Event) => void);
      capturedListeners.set(type, list);
    }
    return origWinAddListener(type, listener, options);
  }) as typeof dom.window.addEventListener;

  Object.defineProperty(dom.window, "requestAnimationFrame", { configurable: true, value: mockRaf });
  Object.defineProperty(dom.window, "cancelAnimationFrame", { configurable: true, value: mockCancelRaf });
  Object.defineProperty(dom.window, "setTimeout", { configurable: true, value: mockSetTimeout });
  Object.defineProperty(dom.window, "clearTimeout", { configurable: true, value: mockClearTimeout });
  Object.defineProperty(dom.window, "ResizeObserver", { configurable: true, value: MockResizeObserver });
  Object.defineProperty(dom.window, "MutationObserver", { configurable: true, value: MockMutationObserver });
  Object.defineProperty(dom.window.HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: () => {},
  });

  const globals: Record<string, unknown> = {
    window: dom.window,
    document: dom.window.document,
    Element: dom.window.Element,
    Node: dom.window.Node,
    HTMLElement: dom.window.HTMLElement,
    HTMLInputElement: dom.window.HTMLInputElement,
    HTMLSelectElement: dom.window.HTMLSelectElement,
    HTMLTextAreaElement: dom.window.HTMLTextAreaElement,
    Event: dom.window.Event,
    KeyboardEvent: dom.window.KeyboardEvent,
    CustomEvent: dom.window.CustomEvent,
    FocusEvent: dom.window.FocusEvent,
    MouseEvent: dom.window.MouseEvent,
    PointerEvent: dom.window.PointerEvent ?? dom.window.MouseEvent,
    ResizeObserver: MockResizeObserver,
    MutationObserver: MockMutationObserver,
    localStorage: dom.window.localStorage,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    requestAnimationFrame: mockRaf,
    cancelAnimationFrame: mockCancelRaf,
    setTimeout: mockSetTimeout,
    clearTimeout: mockClearTimeout,
    IS_REACT_ACT_ENVIRONMENT: true,
  };

  const prev = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries(globals)) {
    prev.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true,
    });
  }

  const mountBox = (el: HTMLElement, rect: { left: number; top: number; width: number; height: number }) => {
    setRect(el, rect);
    Object.defineProperty(el, "getClientRects", {
      configurable: true,
      value: () => [
        {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
          right: rect.left + rect.width,
          bottom: rect.top + rect.height,
        },
      ],
    });
  };

  try {
    dom.window.localStorage.setItem(
      "harbor.settings",
      JSON.stringify({
        tvNavigation: false,
        controllerSupportEnabled: true,
        controllerFocusOutlineThickness: 2,
        controllerFocusOutlineStyle: "ring",
        controllerFocusOutlineColor: "accent",
      }),
    );

    const { SettingsProvider } = await import("../src/lib/settings.tsx");
    const { FocusRingOverlay } = await import("../src/components/focus-ring-overlay.tsx");
    const { dispatchTvNav, tvHover, useKeyboardNavigation } = await import(
      "../src/lib/keyboard-navigation.ts"
    );
    const { consumeBack, pushBackHandler } = await import("../src/lib/back-intercept.ts");
    const {
      PHYSICAL_CURSOR_HIDE_ATTR,
      POINTER_SHOWN_ATTR,
      POINTER_YIELD_EVENT,
      hidePhysicalCursor,
    } = await import("../src/lib/gamepad/pointer-target.ts");
    const {
      closeHoverPreview,
      getHoverPreviewSnapshot,
      hoverPreviewEnter,
      setHoverPreviewGates,
      setHoverPreviewPanel,
      subscribeHoverPreview,
    } = await import("../src/lib/hover-preview/store.ts");

    const card1 = document.getElementById("card1")!;
    const poster1 = document.getElementById("poster1")!;
    const card2 = document.getElementById("card2")!;
    const poster2 = document.getElementById("poster2")!;
    const previewPanel = document.getElementById("previewPanel")!;
    mountBox(card1, { left: 40, top: 140, width: 150, height: 260 });
    mountBox(poster1, { left: 40, top: 140, width: 150, height: 225 });
    mountBox(card2, { left: 220, top: 140, width: 150, height: 260 });
    mountBox(poster2, { left: 220, top: 140, width: 150, height: 225 });
    mountBox(previewPanel, { left: 30, top: 110, width: 368, height: 340 });

    let pageBackCount = 0;

    function PreviewBackBridge() {
      const snap = React.useSyncExternalStore(subscribeHoverPreview, getHoverPreviewSnapshot);
      const previewOpen = snap.status === "open";
      React.useEffect(() => {
        if (!previewOpen) return;
        return pushBackHandler(() => {
          closeHoverPreview("hard");
          return true;
        });
      }, [previewOpen]);
      return null;
    }

    function Harness() {
      useKeyboardNavigation({
        enabled: false,
        remoteBackEnabled: true,
        wrap: false,
        onBack: () => {
          if (consumeBack()) return true;
          pageBackCount += 1;
          return true;
        },
      });
      return React.createElement(
        SettingsProvider,
        null,
        React.createElement(FocusRingOverlay, null),
        React.createElement(PreviewBackBridge, null),
      );
    }

    const root = createRoot(document.getElementById("root")!);
    try {
      await act(async () => {
        root.render(React.createElement(Harness, null));
      });
      await act(async () => {
        flushRaf();
      });

      // 1) Keyboard Tab activates keys modality WITHOUT hiding physical mouse cursor.
      act(() => {
        card1.focus();
        for (const fn of capturedListeners.get("keydown") ?? []) {
          fn(new dom.window.KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
        }
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(document.documentElement.getAttribute("data-input-modality"), "keys");
      assert.equal(document.documentElement.hasAttribute(PHYSICAL_CURSOR_HIDE_ATTR), false);

      // 2) Controller navigation hides physical mouse cursor and frames poster1 (width = 150 + 8 = 158px).
      await act(async () => {
        dispatchTvNav("down");
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(document.documentElement.getAttribute(PHYSICAL_CURSOR_HIDE_ATTR), "on");
      const ringEl = document.querySelector<HTMLElement>('[data-harbor-focus-ring-overlay="true"]')!;
      assert.equal(ringEl.style.visibility, "visible");
      assert.equal(ringEl.style.width, "158px");

      // 3) Opening HoverPreview on card1 makes FocusRingOverlay frame previewPanel (width = 368 + 8 = 376px).
      setHoverPreviewGates({
        enabled: true,
        finePointer: true,
        viewClear: true,
        searchClosed: true,
        menuClosed: true,
      });
      await act(async () => {
        hoverPreviewEnter(
          { id: "tt1234567", type: "movie", name: "Whalefall", description: "Whalefall synopsis" },
          poster1,
          0,
        );
        flushTimers();
        flushTimers();
        setHoverPreviewPanel(previewPanel);
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(getHoverPreviewSnapshot().status, "open");
      assert.equal(ringEl.style.visibility, "visible");
      assert.equal(ringEl.style.width, "376px");

      // 4) Pressing controller B (Back) closes ONLY HoverPreview, keeps card1 focused, and returns ring to poster1.
      await act(async () => {
        dispatchTvNav("back");
        setHoverPreviewPanel(null);
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(getHoverPreviewSnapshot().status, "idle");
      assert.equal(pageBackCount, 0);
      assert.equal(document.activeElement, card1);
      assert.equal(ringEl.style.visibility, "visible");
      assert.equal(ringEl.style.width, "158px");

      // 5) Virtual pointer shown hides FocusRingOverlay and blocks data-tv-focused marking on focusin.
      document.documentElement.setAttribute(POINTER_SHOWN_ATTR, "");
      await act(async () => {
        tvHover(card1);
        card1.focus();
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(card1.hasAttribute("data-tv-focused"), false);
      assert.equal(ringEl.style.visibility, "hidden");
      assert.equal(ringEl.style.opacity, "0");

      // 6) D-pad right yields virtual pointer (POINTER_YIELD_EVENT) and still moves from card1 to card2.
      let yieldCount = 0;
      const onYield = () => {
        yieldCount += 1;
        document.documentElement.removeAttribute(POINTER_SHOWN_ATTR);
      };
      window.addEventListener(POINTER_YIELD_EVENT, onYield);
      try {
        await act(async () => {
          dispatchTvNav("right");
        });
        await act(async () => {
          flushRaf();
        });
      } finally {
        window.removeEventListener(POINTER_YIELD_EVENT, onYield);
      }
      assert.equal(yieldCount, 1);
      assert.equal(document.activeElement, card2);
      assert.equal(card2.getAttribute("data-tv-focused"), "true");
      assert.equal(ringEl.style.visibility, "visible");

      // 7) Physical mouse jitter (< 4px) keeps cursor hidden; >= 4px wakes physical cursor & hides FocusRingOverlay.
      await act(async () => {
        for (const fn of capturedListeners.get("pointermove") ?? []) {
          fn({ isTrusted: true, screenX: 100, screenY: 100 } as unknown as Event);
          fn({ isTrusted: true, screenX: 101, screenY: 101 } as unknown as Event);
        }
      });
      assert.equal(document.documentElement.getAttribute(PHYSICAL_CURSOR_HIDE_ATTR), "on");

      await act(async () => {
        for (const fn of capturedListeners.get("pointermove") ?? []) {
          fn({ isTrusted: true, screenX: 120, screenY: 120 } as unknown as Event);
        }
      });
      await act(async () => {
        flushRaf();
      });
      assert.equal(document.documentElement.hasAttribute(PHYSICAL_CURSOR_HIDE_ATTR), false);
      assert.equal(document.documentElement.getAttribute("data-input-modality"), "pointer");
      assert.equal(ringEl.style.visibility, "hidden");

      // 8) Even when modality is already "pointer", hiding cursor via controller stick and clicking mouse wakes it.
      hidePhysicalCursor();
      assert.equal(document.documentElement.getAttribute(PHYSICAL_CURSOR_HIDE_ATTR), "on");
      await act(async () => {
        for (const fn of capturedListeners.get("pointerdown") ?? []) {
          fn({ isTrusted: true, target: document.body } as unknown as Event);
        }
      });
      assert.equal(document.documentElement.hasAttribute(PHYSICAL_CURSOR_HIDE_ATTR), false);
    } finally {
      closeHoverPreview("hard");
      setHoverPreviewPanel(null);
      await act(async () => {
        root.unmount();
      });
    }
  } finally {
    for (const [key] of Object.entries(globals)) {
      const desc = prev.get(key);
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
});
