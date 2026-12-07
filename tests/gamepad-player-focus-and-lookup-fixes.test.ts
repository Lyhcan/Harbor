// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import ts from "typescript";
import * as React from "react";
import * as jsx from "react/jsx-runtime";
import { createRoot } from "react-dom/client";
import { JSDOM } from "jsdom";
import {
  DEFAULT_PAD_BINDINGS,
  bindPad,
  effectivePadBindings,
  padAction,
  padChordsFor,
  padCustomized,
  padModeOf,
  resetPadFor,
  unbindPad,
} from "../src/lib/gamepad/bindings.ts";
import {
  GLOBAL_HOTKEY_EVENT,
  PLAYER_HOTKEY_EVENT,
  runPadAction,
} from "../src/lib/gamepad/dispatch.ts";
import { NAV_BUTTON } from "../src/lib/gamepad/mapping.ts";
import { resolvePlayerPadModalRouting, type PlayerPadContext } from "../src/lib/gamepad/routing.ts";
import { getNavFocusTarget } from "../src/lib/keyboard-navigation.ts";
import { HOTKEY_MAP } from "../src/lib/hotkeys.ts";
import { __resetPlayerScopesForTest, dismissTopPlayerScope, getTopPlayerScope, hasChromeHoldingPlayerScope, registerPlayerScope } from "../src/lib/player/input-scope.ts";
import { sendLookupCommand, isLookupNavActive, setLookupNavActive } from "../src/lib/player/lookup-nav.ts";
import { setSubsHidden } from "../src/lib/player/subs-hidden.ts";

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

test("NAV_BUTTON moves Home from start to back (Xbox View) while preserving guide", () => {
  assert.equal(NAV_BUTTON.back, "home");
  assert.equal(NAV_BUTTON.guide, "home");
  assert.equal(NAV_BUTTON.start, undefined);
});

test("PadMode separates browse/Global start from player/normal start and keeps rebinding independent", () => {
  assert.equal(padModeOf("Global"), "browse");
  assert.equal(padModeOf("Manga"), "browse");
  assert.equal(padModeOf("Player"), "normal");
  assert.equal(padModeOf("Word lookup"), "lookup");

  assert.equal(DEFAULT_PAD_BINDINGS.start, "playerFocusControls");
  assert.equal(DEFAULT_PAD_BINDINGS["browse:start"], "globalFocusNav");
  assert.equal(padAction(undefined, "normal", "start"), "playerFocusControls");
  assert.equal(padAction(undefined, "browse", "start"), "globalFocusNav");
  assert.deepEqual(padChordsFor(undefined, "playerFocusControls", "normal"), ["start"]);
  assert.deepEqual(padChordsFor(undefined, "globalFocusNav", "browse"), ["start"]);

  // Rebinding globalFocusNav in browse mode leaves playerFocusControls on start untouched.
  let pad = bindPad({}, "browse", "rstick", "globalFocusNav");
  pad = unbindPad(pad, "browse", "start");
  assert.equal(padAction(pad, "browse", "rstick"), "globalFocusNav");
  assert.equal(padAction(pad, "browse", "start"), null);
  assert.equal(padAction(pad, "normal", "start"), "playerFocusControls");
  assert.equal(padCustomized(pad, "globalFocusNav"), true);
  assert.equal(padCustomized(pad, "playerFocusControls"), false);

  // Legacy unprefixed Global overrides stay scoped to browse mode without clobbering player start.
  const legacyEff = effectivePadBindings({ start: "globalSettingsOpen" });
  assert.equal(legacyEff.get("browse:start"), "globalSettingsOpen");
  assert.equal(legacyEff.get("start"), "playerFocusControls");

  pad = resetPadFor(pad, "globalFocusNav");
  assert.equal(padAction(pad, "browse", "start"), "globalFocusNav");
  assert.equal(padCustomized(pad, "globalFocusNav"), false);
});

test("runPadAction dispatches custom events for globalFocusNav and playerFocusControls", () => {
  const dom = new JSDOM("<!doctype html><html><body></body></html>");
  const prevWindow = (globalThis as Record<string, unknown>).window;
  const prevCustomEvent = (globalThis as Record<string, unknown>).CustomEvent;
  Object.assign(globalThis, {
    window: dom.window,
    CustomEvent: dom.window.CustomEvent,
  });
  try {
    const seen: string[] = [];
    dom.window.addEventListener(GLOBAL_HOTKEY_EVENT, (ev: Event) => {
      seen.push(`global:${(ev as CustomEvent<{ id: string }>).detail.id}`);
    });
    dom.window.addEventListener(PLAYER_HOTKEY_EVENT, (ev: Event) => {
      seen.push(`player:${(ev as CustomEvent<{ id: string }>).detail.id}`);
    });
    assert.equal(HOTKEY_MAP.globalFocusNav.scope, "Global");
    assert.equal(HOTKEY_MAP.playerFocusControls.scope, "Player");
    runPadAction("globalFocusNav", false);
    runPadAction("playerFocusControls", false);
    assert.deepEqual(seen, ["global:globalFocusNav", "player:playerFocusControls"]);
  } finally {
    Object.assign(globalThis, {
      window: prevWindow,
      CustomEvent: prevCustomEvent,
    });
    dom.window.close();
  }
});

test("App handleTvBack focuses TopDock on all root tabs while preserving local back and inner-page back", () => {
  const appSource = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  const match = appSource.match(/const handleTvBack = useCallback\(\(\) => \{([\s\S]*?)\n  \}, \[/);
  assert.ok(match, "expected handleTvBack in src/App.tsx");
  assert.equal(match[1].includes('topKind !== "home"'), false);

  let consumed = false;
  let wentBack = 0;
  let canGoBack = false;
  const consumeBack = () => consumed;
  const goBack = () => {
    wentBack++;
  };
  const handleTvBack = new Function(
    "consumeBack",
    "canGoBack",
    "goBack",
    `${match[1]}`,
  ) as (cb: () => boolean, cgb: boolean, gb: () => void) => boolean;

  // Root tab (e.g. Discover / Catalogs) with no active overlay -> returns false so TopDock gets focus.
  assert.equal(handleTvBack(consumeBack, canGoBack, goBack), false);
  assert.equal(wentBack, 0);

  // Expanded banner / modal handler consumes Back -> returns true without leaving tab.
  consumed = true;
  assert.equal(handleTvBack(consumeBack, canGoBack, goBack), true);
  assert.equal(wentBack, 0);

  // Internal detail / picker / settings route -> calls goBack() and returns true.
  consumed = false;
  canGoBack = true;
  assert.equal(handleTvBack(consumeBack, canGoBack, goBack), true);
  assert.equal(wentBack, 1);
});

test("Crunchy player CSS no longer paints [role='slider'] solid accent while keeping progress fill", () => {
  const css = readFileSync(new URL("../src/index.css", import.meta.url), "utf8");
  assert.equal(css.includes('html[data-theme-card="crunch"] [data-harbor-player] [role="slider"]'), false);
  assert.equal(css.includes('html[data-theme-card="crunch"] [data-harbor-player] .player-progress-fill'), true);
});

test("Player keeps D-pad and Play/Pause in passthrough when paused unless player-chrome is explicitly focused", () => {
  __resetPlayerScopesForTest();
  // Even when paused and visual bar is visible, topScope stays player-idle until Menu (start) is pressed.
  assert.equal(getTopPlayerScope(), "player-idle");
  for (const button of ["south", "dup", "ddown", "dleft", "dright"] as const) {
    assert.deepEqual(
      resolvePlayerPadModalRouting({
        button,
        plain: true,
        isDefault: false,
        context: makeCtx({ topScope: "player-idle" }),
      }),
      { kind: "passthrough", allowPromptSelect: false },
    );
  }

  let dismissed = false;
  const off = registerPlayerScope({
    kind: "player-chrome",
    keepChromeOpen: true,
    onDismiss: () => {
      dismissed = true;
    },
  });
  assert.equal(getTopPlayerScope(), "player-chrome");
  assert.equal(hasChromeHoldingPlayerScope(), true);
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "dleft",
      plain: true,
      isDefault: false,
      context: makeCtx({ topScope: "player-chrome" }),
    }),
    { kind: "player-chrome" },
  );
  assert.equal(dismissTopPlayerScope(), true);
  assert.equal(dismissed, true);
  off();
  __resetPlayerScopesForTest();
});

test("Hidden subtitles stay concealed normally, reveal during Word lookup, and conceal again on exit", async () => {
  const dom = new JSDOM("<!doctype html><html><body><div id='app'></div></body></html>", {
    url: "https://harbor.local/",
    pretendToBeVisual: true,
  });
  const prev = new Map<string, PropertyDescriptor | undefined>();
  const setGlobal = (key: string, value: unknown) => {
    if (!prev.has(key)) prev.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  setGlobal("window", dom.window);
  setGlobal("document", dom.window.document);
  setGlobal("Element", dom.window.Element);
  setGlobal("HTMLElement", dom.window.HTMLElement);
  setGlobal("Node", dom.window.Node);
  setGlobal("CustomEvent", dom.window.CustomEvent);
  setGlobal("IS_REACT_ACT_ENVIRONMENT", true);

  let playing = true;
  let toggleCount = 0;
  const dependencies: Record<string, unknown> = {
    react: React,
    "react/jsx-runtime": jsx,
    "@/lib/settings": {
      useSettings: () => ({
        settings: {
          subLookupEnabled: true,
          subLookupPauseOnHover: true,
          subLookupScanKey: "none",
          subLookupScanDelayMs: 20,
          subLookupAiEnabled: false,
          subLookupAiUnknown: false,
          subLookupStayOpen: false,
          subFontSize: 36,
          subFontColor: "#FFFFFF",
          subAlignX: "center",
          subStyle: "shadow",
          subMarginY: 8,
          subLiftAboveControls: true,
          subOpacity: 1,
        },
      }),
    },
    "@/lib/profiles": { useActiveKid: () => null },
    "@/lib/player/controls-inset": { useSubtitleLiftCover: () => 0 },
    "@/lib/mining/dictionary": {
      miningAvailable: () => true,
      codePointsToUtf16: (_t: string, _i: number, len: number) => len,
      lookupDictionary: async () => ({ terms: [], kanji: [] }),
    },
    "@/lib/mining/ai-explain": { aiExplainReady: () => false, explainWord: async () => "" },
    "@/lib/mining/lookup-language": { useLookupLanguage: () => "english" },
    "@/lib/player/word-selection": { setWordSelection: () => {} },
    "@/lib/player/subtitle-history-config": await import("../src/lib/player/subtitle-history-config.ts"),
    "@/lib/player/subtitle-bounds": await import("../src/lib/player/subtitle-bounds.ts"),
    "@/lib/player/sub-timing": await import("../src/lib/player/sub-timing.ts"),
    "@/lib/player/lookup-nav": await import("../src/lib/player/lookup-nav.ts"),
    "@/lib/player/input-scope": await import("../src/lib/player/input-scope.ts"),
    "./lookup-popup": { LookupPopup: () => null },
    "@/lib/player/subs-hidden": await import("../src/lib/player/subs-hidden.ts"),
    "@/lib/i18n": { useT: () => (k: string) => k },
    "@/lib/player/captions-popout-state": { useCaptionsPopoutOpen: () => false },
    "@/components/player/ai-subtitles-long-video-prompt": { AiSubtitlesLongVideoPrompt: () => null },
    "@/components/player/ai-subtitles-pill": { AiSubtitlesPill: () => null },
    "@/components/player/anime4k-indicator": { Anime4kIndicator: () => null },
    "@/components/player/svp-indicator": { SvpIndicator: () => null },
    "@/components/player/stats-overlay": { StatsOverlay: () => null },
    "@/components/player/shortcuts-overlay": { ShortcutsOverlay: () => null },
    "@/components/player/subtitle-offset-indicator": { SubtitleOffsetIndicator: () => null },
    "@/components/player/subtitle-history-customize-bar": { SubtitleHistoryCustomizeBar: () => null },
    "@/components/player/subtitle-history-overlay": { SubtitleHistoryOverlay: () => null },
    "@/components/player/sub-style-bar": { SubStyleBar: () => null },
    "@/components/player/picture-bar": { PictureBar: () => null },
    "@/components/player/sub-sync-bar": { SubSyncBar: () => null },
    "@/components/player/volume-indicator": { VolumeIndicator: () => null },
    "@/components/player/action-indicator": { ActionIndicator: () => null },
    "@/components/player/speed-indicator": { SpeedIndicator: () => null },
    "@/components/player/content-advisory-toast": { ContentAdvisoryToast: () => null },
    "@/components/player/content-advisory-prompt": { ContentAdvisoryPrompt: () => null },
  };
  const cache = new Map<string, any>();
  const load = (path: string): any => {
    if (cache.has(path)) return cache.get(path);
    const mod = { exports: {} };
    const code = ts.transpileModule(
      readFileSync(new URL(`../${path}`, import.meta.url), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
        },
      },
    ).outputText;
    new Function("require", "module", "exports", code)(
      (id: string) => {
        if (id === "./lookup/interactive-subtitle") {
          return load("src/components/player/lookup/interactive-subtitle.tsx");
        }
        if (id === "./lookup-text-line") {
          return load("src/components/player/lookup/lookup-text-line.tsx");
        }
        if (id === "./use-subtitle-lookup") {
          return load("src/components/player/lookup/use-subtitle-lookup.ts");
        }
        if (id === "@/components/player/subtitle-overlay") {
          return load("src/components/player/subtitle-overlay.tsx");
        }
        assert.ok(id in dependencies, `Unexpected dependency ${id}`);
        return dependencies[id];
      },
      mod,
      mod.exports,
    );
    cache.set(path, mod.exports);
    return mod.exports;
  };

  const { StageOverlays } = load("src/views/player/stage-overlays.tsx");
  const root = createRoot(document.getElementById("app")!);
  setSubsHidden(true);
  setLookupNavActive(false);

  try {
    await React.act(async () => {
      root.render(
        jsx.jsx(StageOverlays, {
          snap: {
            status: "playing",
            positionSec: 12,
            durationSec: 120,
            volume: 1,
            muted: false,
            rate: 1,
            audioTracks: [],
            subtitleTracks: [{ id: "1", label: "English", kind: "subtitle", selected: true }],
            chapters: [],
            subText: "Hello world",
            subStartSec: 10,
            subEndSec: 14,
            secondarySubText: "",
            subDelaySec: 0,
            audioDelaySec: 0,
            bufferedSec: 0,
            downloadedFraction: 0,
            firstFrameReady: true,
            videoWidth: 1920,
            videoHeight: 1080,
          },
          engine: "mpv",
          pipMode: false,
          tenFoot: false,
          subShowInPip: false,
          subAssNative: false,
          showStats: false,
          showShortcuts: false,
          onCloseShortcuts: () => {},
          subtitleOffsetSec: null,
          holdSpeedActive: false,
          volumeIndicator: { visible: false, volume: 1, muted: false },
          volumeHudPosition: "top",
          speedIndicator: { visible: false, rate: 1 },
          speedHudPosition: "top",
          actionIndicator: { visible: false, icon: "play", title: "", value: "" },
          subDropToast: null,
          contentAdvisory: { categories: [], playKey: "k", imdbId: null },
          contentAdvisoryPosition: "top-start",
          onSubDelay: () => {},
          chromeVisible: false,
          lookupControls: {
            isPlaying: () => playing,
            togglePlay: () => {
              playing = !playing;
              toggleCount++;
            },
            setNativeSubVisible: () => {},
            title: "Test",
            mpvEngine: true,
            subTiming: () => ({ subDelaySec: 0 }),
          },
        }),
      );
    });

    const subHost = document.querySelector<HTMLElement>("[data-hb-subtitle]");
    assert.ok(subHost, "InteractiveSubtitle must stay mounted even while subtitles are hidden");
    const textBox = subHost.firstElementChild as HTMLElement;
    assert.equal(textBox.style.color, "transparent");
    assert.ok(subHost.className.includes("pointer-events-none"));

    await React.act(async () => {
      assert.equal(sendLookupCommand("toggle"), true);
    });
    assert.equal(isLookupNavActive(), true);
    assert.equal(playing, false);
    assert.equal(textBox.style.color, "rgb(255, 255, 255)");
    assert.ok(subHost.className.includes("pointer-events-auto"));

    await React.act(async () => {
      assert.equal(sendLookupCommand("exit"), true);
    });
    assert.equal(isLookupNavActive(), false);
    assert.equal(playing, true);
    assert.equal(toggleCount, 2);
    assert.equal(textBox.style.color, "transparent");
    assert.ok(subHost.className.includes("pointer-events-none"));
  } finally {
    await React.act(async () => {
      root.unmount();
    });
    setSubsHidden(false);
    setLookupNavActive(false);
    __resetPlayerScopesForTest();
    for (const [key, desc] of prev) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
});

test("getNavFocusTarget ignores content <aside> panels on Discover and focuses active TopDock or sidebar nav", () => {
  const dom = new JSDOM(
    `<!doctype html><html><body>
      <header data-tv-top-chrome>
        <button id="top-home">Home</button>
        <button id="top-discover" data-active="">Discover</button>
      </header>
      <main>
        <aside id="discover-side-panel">
          <button id="banner-play">Play</button>
        </aside>
      </main>
    </body></html>`,
    { url: "https://harbor.local/", pretendToBeVisual: true },
  );
  const prev = new Map<string, PropertyDescriptor | undefined>();
  const setGlobal = (key: string, value: unknown) => {
    if (!prev.has(key)) prev.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  };
  setGlobal("window", dom.window);
  setGlobal("document", dom.window.document);
  setGlobal("Element", dom.window.Element);
  setGlobal("HTMLElement", dom.window.HTMLElement);
  setGlobal("Node", dom.window.Node);
  setGlobal("getComputedStyle", dom.window.getComputedStyle.bind(dom.window));

  const markBox = (el: HTMLElement, left: number, top: number) => {
    const rect = {
      left,
      top,
      right: left + 100,
      bottom: top + 36,
      width: 100,
      height: 36,
      x: left,
      y: top,
      toJSON() {},
    };
    Object.defineProperty(el, "getBoundingClientRect", { configurable: true, value: () => rect });
    Object.defineProperty(el, "getClientRects", { configurable: true, value: () => [rect] });
  };

  try {
    const topHome = document.getElementById("top-home")!;
    const topDiscover = document.getElementById("top-discover")!;
    const bannerPlay = document.getElementById("banner-play")!;
    markBox(topHome, 20, 12);
    markBox(topDiscover, 140, 12);
    markBox(bannerPlay, 700, 180);

    // On TopDock themes (Crunchy, etc.), Discover's content <aside> must never steal nav focus.
    assert.equal(getNavFocusTarget(), topDiscover);

    // On sidebar themes (Sidebar, Dracula, Forest, Nord, Siderail, Stremio), a real [data-harbor-sidebar] wins.
    const sidebar = document.createElement("aside");
    sidebar.setAttribute("data-harbor-sidebar", "");
    const sideDiscover = document.createElement("button");
    sideDiscover.id = "side-discover";
    sideDiscover.setAttribute("data-active", "");
    sideDiscover.textContent = "Discover";
    sidebar.appendChild(sideDiscover);
    document.body.prepend(sidebar);
    markBox(sideDiscover, 12, 120);

    assert.equal(getNavFocusTarget(), sideDiscover);
  } finally {
    for (const [key, desc] of prev) {
      if (desc) Object.defineProperty(globalThis, key, desc);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  }
});
