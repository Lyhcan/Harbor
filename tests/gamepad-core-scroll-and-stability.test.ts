// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import { readFileSync } from "node:fs";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  computeAnalogCursorVector,
  computeAnalogScrollVelocity,
  effectiveStickRole,
  resolveDominantStickDir,
  stepSubpixelScroll,
} from "../src/lib/gamepad/sticks.ts";
import { isVerticallyScrollable, resolveScrollTarget } from "../src/lib/gamepad/scroll-target.ts";
import {
  liveAxes,
  liveButtons,
  resetLiveGamepad,
  setLiveAxis,
  setLiveButton,
} from "../src/lib/gamepad/live.ts";
import { pushTouch, resetTouch, takeTouchDelta } from "../src/lib/gamepad/touchpad.ts";
import {
  selectSkippedWebPadIndices,
  startWebGamepadSource,
  type GamepadShape,
} from "../src/lib/gamepad/web-source.ts";
import { resolvePlayerPadModalRouting } from "../src/lib/gamepad/routing.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import {
  enterBigPicture,
  exitBigPicture,
  getBigPictureState,
  pushBigPicture,
} from "../src/lib/big-picture.tsx";
import { dispatchTvNav } from "../src/lib/keyboard-navigation.ts";
import { bpSettingsControls } from "../src/views/big-picture/bp-settings-catalog.ts";

function withDom(
  html: string,
  fn: (dom: JSDOM) => void | Promise<void>,
  opts?: { userAgent?: string },
): void | Promise<void> {
  const dom = new JSDOM(html, { url: "https://harbor.local/" });
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const prevDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const prevNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const prevHTMLElement = Object.getOwnPropertyDescriptor(globalThis, "HTMLElement");
  const prevKeyboardEvent = Object.getOwnPropertyDescriptor(globalThis, "KeyboardEvent");
  const prevEvent = Object.getOwnPropertyDescriptor(globalThis, "Event");
  const prevGetComputedStyle = Object.getOwnPropertyDescriptor(globalThis, "getComputedStyle");
  const prevRaf = Object.getOwnPropertyDescriptor(globalThis, "requestAnimationFrame");
  const prevCancelRaf = Object.getOwnPropertyDescriptor(globalThis, "cancelAnimationFrame");

  const navProxy = opts?.userAgent
    ? { userAgent: opts.userAgent, getGamepads: () => [] }
    : dom.window.navigator;

  const setGlobal = (key: string, value: unknown) => {
    Object.defineProperty(globalThis, key, {
      value,
      configurable: true,
      writable: true,
    });
  };
  const restoreGlobal = (key: string, desc: PropertyDescriptor | undefined) => {
    if (desc) Object.defineProperty(globalThis, key, desc);
    else delete (globalThis as Record<string, unknown>)[key];
  };

  setGlobal("window", dom.window);
  setGlobal("document", dom.window.document);
  setGlobal("navigator", navProxy);
  setGlobal("HTMLElement", dom.window.HTMLElement);
  setGlobal("KeyboardEvent", dom.window.KeyboardEvent);
  setGlobal("Event", dom.window.Event);
  setGlobal("getComputedStyle", dom.window.getComputedStyle.bind(dom.window));

  const restore = () => {
    restoreGlobal("window", prevWindow);
    restoreGlobal("document", prevDocument);
    restoreGlobal("navigator", prevNavigator);
    restoreGlobal("HTMLElement", prevHTMLElement);
    restoreGlobal("KeyboardEvent", prevKeyboardEvent);
    restoreGlobal("Event", prevEvent);
    restoreGlobal("getComputedStyle", prevGetComputedStyle);
    restoreGlobal("requestAnimationFrame", prevRaf);
    restoreGlobal("cancelAnimationFrame", prevCancelRaf);
    dom.window.close();
  };

  try {
    const res = fn(dom);
    if (res && typeof (res as Promise<void>).then === "function") {
      return (res as Promise<void>).finally(restore);
    }
    restore();
  } catch (err) {
    restore();
    throw err;
  }
}

function makeShape(
  id: string,
  mapping = "standard",
  buttons = 17,
  axes = 4,
): GamepadShape {
  return {
    id,
    mapping,
    buttons: Array.from({ length: buttons }, () => ({ pressed: false, touched: false, value: 0 })),
    axes: Array.from({ length: axes }, () => 0),
  };
}

test("dominant stick direction locks onto dominant axis and never stalls at deadzone 0%", () => {
  // Deadzone 0% at rest (0, 0) or -0 must return null (strict comparison prevents 0 <= -0 trap).
  assert.equal(resolveDominantStickDir(0, 0, 0, null), null);
  assert.equal(resolveDominantStickDir(-0, 0, 0, null), null);
  assert.equal(resolveDominantStickDir(0.002, -0.002, 0, null), null);

  // Diagonal push with stronger vertical component fires only vertical, never horizontal.
  assert.equal(resolveDominantStickDir(-0.28, 0.82, 0.2, null), "down");
  assert.equal(resolveDominantStickDir(0.25, -0.8, 0.2, null), "up");

  // Hysteresis keeps the locked axis until orthogonal component clearly exceeds 1.15x.
  assert.equal(resolveDominantStickDir(0.68, 0.65, 0.2, "down"), "down");
  assert.equal(resolveDominantStickDir(0.85, 0.65, 0.2, "down"), "right");
});

test("analog scroll math rescales post-deadzone, applies curve, and accumulates sub-pixels", () => {
  // Deadzone 0% at rest returns exact 0 velocity.
  assert.equal(computeAnalogScrollVelocity(0, 0, 1000, 1.6), 0);
  assert.equal(computeAnalogScrollVelocity(-0, 0, 1000, 1.6), 0);

  // Small deflection just past deadzone rescales smoothly instead of jumping.
  const gentle = computeAnalogScrollVelocity(0.38, 0.35, 1000, 1.6);
  const full = computeAnalogScrollVelocity(1.0, 0.35, 1000, 1.6);
  assert.ok(gentle > 0 && gentle < 50, `expected gentle start, got ${gentle}`);
  assert.equal(Math.round(full), 1000);

  // Sub-pixel accumulator carries fractional movement across 120Hz frames.
  let rem = 0;
  let totalPx = 0;
  for (let i = 0; i < 120; i++) {
    const step = stepSubpixelScroll(rem, 45, 1 / 120);
    rem = step.nextRemainder;
    totalPx += step.deltaPx;
  }
  assert.equal(totalPx, 45);

  // Reversing direction clears stale remainder cleanly.
  const reversed = stepSubpixelScroll(0.9, -100, 0.004);
  assert.equal(reversed.deltaPx, 0);
  assert.ok(reversed.nextRemainder < 0);

  // Cursor vector at deadzone 0% stays 0 at rest and scales radially past deadzone.
  assert.deepEqual(computeAnalogCursorVector(0, 0, 0), { x: 0, y: 0 });
  const c = computeAnalogCursorVector(0.6, 0, 0.2);
  assert.ok(Math.abs(c.x - 0.5) < 1e-9 && Math.abs(c.y) < 1e-9);
});

test("effectiveStickRole enforces navigate for left stick Scroll in Big Picture only", () => {
  assert.equal(effectiveStickRole("left", "scroll", false), "scroll");
  assert.equal(effectiveStickRole("left", "scroll", true), "navigate");
  assert.equal(effectiveStickRole("right", "scroll", true), "scroll");
  assert.equal(effectiveStickRole("right", "cursor", true), "cursor");
});

test("scroll-target rejects horizontal overflow-y-hidden rows, prefers modals, and respects clean playback", () => {
  withDom(
    `<!doctype html><html><body>
      <div class="harbor-layer-active">
        <main id="page" style="overflow-y: auto">
          <div id="shelf" style="overflow-x: auto; overflow-y: hidden">
            <button id="card">Movie</button>
          </div>
        </main>
      </div>
      <div id="modal" role="dialog" aria-modal="true" style="overflow-y: auto">
        <button id="modal-btn">Item</button>
      </div>
    </body></html>`,
    () => {
      const page = document.getElementById("page")!;
      const shelf = document.getElementById("shelf")!;
      const card = document.getElementById("card")!;
      const modal = document.getElementById("modal")!;
      const modalBtn = document.getElementById("modal-btn")!;

      Object.defineProperty(page, "clientHeight", { value: 600, configurable: true });
      Object.defineProperty(page, "scrollHeight", { value: 2400, configurable: true });
      Object.defineProperty(shelf, "clientHeight", { value: 300, configurable: true });
      Object.defineProperty(shelf, "scrollHeight", { value: 320, configurable: true });
      Object.defineProperty(modal, "clientHeight", { value: 400, configurable: true });
      Object.defineProperty(modal, "scrollHeight", { value: 900, configurable: true });

      assert.equal(isVerticallyScrollable(shelf), false, "overflow-y: hidden shelf must not match");
      assert.equal(isVerticallyScrollable(page), true);
      assert.equal(isVerticallyScrollable(modal), true);

      // Modal takes priority over background page.
      assert.equal(
        resolveScrollTarget({
          pointerVisible: false,
          pointerX: 0,
          pointerY: 0,
          inPlayer: false,
          activeElement: modalBtn,
        }),
        modal,
      );

      // Clean video playback with no modal and no pointer over scrollable area returns null.
      modal.setAttribute("hidden", "");
      assert.equal(
        resolveScrollTarget({
          pointerVisible: false,
          pointerX: 0,
          pointerY: 0,
          inPlayer: true,
          activeElement: card,
        }),
        null,
      );

      // Normal desktop browsing skips the overflow-y-hidden shelf and picks the active page scroller.
      assert.equal(
        resolveScrollTarget({
          pointerVisible: false,
          pointerX: 0,
          pointerY: 0,
          inPlayer: false,
          activeElement: card,
        }),
        page,
      );
    },
  );
});

test("live.ts and touchpad.ts isolate state per padId and propagate exact 0.0", () => {
  resetLiveGamepad();
  resetTouch();
  try {
    setLiveAxis("ly", 0.85, 0);
    setLiveAxis("ly", 0.0, 1);
    assert.equal(liveAxes().ly, 0.85, "pad 1 at rest must not cancel pad 0");

    setLiveButton("south", true, 0);
    setLiveButton("west", true, 1);
    resetLiveGamepad(1);
    assert.equal(liveAxes().ly, 0.85, "disconnecting pad 1 must keep pad 0 axes");
    assert.equal(liveButtons().south, true, "disconnecting pad 1 must keep pad 0 buttons");
    assert.equal(liveButtons().west, undefined);

    // Exact 0 must bypass the 0.004 noise filter so deadzone 0% returns cleanly to rest.
    setLiveAxis("lx", 0.003, 0);
    setLiveAxis("lx", 0, 0);
    assert.equal(liveAxes().lx, 0);

    // Touchpad deltas are tracked per padId so lifting pad 1 does not reset pad 0.
    pushTouch(0.2, 0.2, true, 0);
    pushTouch(0.5, 0.5, true, 1);
    pushTouch(0.5, 0.5, false, 1);
    pushTouch(0.4, 0.3, true, 0);
    const d = takeTouchDelta();
    assert.ok(Math.abs(d.x - 0.2) < 1e-9 && Math.abs(d.y - 0.1) < 1e-9);
  } finally {
    resetLiveGamepad();
    resetTouch();
  }
});

test("Windows deduplication catches 3rd-party XInput WGI pads while preserving Sony, Nintendo, and multi-pad", () => {
  // 3rd-party XInput pad under Windows Chromium WGI without "xinput" or "045e" in id.
  const gamesir = makeShape("GameSir-G7 SE (STANDARD GAMEPAD Vendor: 3537 Product: 1012)", "standard");
  const skipped = selectSkippedWebPadIndices([gamesir], [{ id: 0, name: "Xbox Controller" }]);
  assert.deepEqual([...skipped], [0]);

  // DualSense stays active in WebView when HID touchpad mode is off, skipped when HID is on.
  const dualsense = makeShape(
    "DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)",
    "standard",
  );
  assert.deepEqual([...selectSkippedWebPadIndices([dualsense], [])], []);
  assert.deepEqual(
    [...selectSkippedWebPadIndices([dualsense], [{ id: 5000, name: "DualSense", hid: true }])],
    [0],
  );

  // Switch Pro stays active even if one XInput controller is held natively by gilrs.
  const switchPro = makeShape(
    "Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)",
    "standard",
  );
  assert.deepEqual(
    [...selectSkippedWebPadIndices([switchPro], [{ id: 0, name: "Xbox Controller" }])],
    [],
  );

  // Explicit Xbox + Switch Pro + 3rd-party XInput with 2 native gilrs pads: skips Xbox + 3rd-party, keeps Switch Pro.
  const xbox = makeShape("Xbox 360 Controller (XInput STANDARD GAMEPAD)", "standard");
  const eightBitDo = makeShape("8BitDo Ultimate Wireless (STANDARD GAMEPAD Vendor: 2dc8 Product: 3106)");
  assert.deepEqual(
    [
      ...selectSkippedWebPadIndices(
        [xbox, switchPro, eightBitDo],
        [
          { id: 0, name: "Xbox Controller" },
          { id: 1, name: "Xbox Controller" },
        ],
      ),
    ],
    [0, 2],
  );
});

test("startWebGamepadSource releases buttons and zeroes axes on disconnect and focus loss", () => {
  withDom(
    "<!doctype html><html><body></body></html>",
    (dom) => {
      let allowed = true;
      let padConnected = true;
      const events: string[] = [];
      let rafQueue: FrameRequestCallback[] = [];
      Object.defineProperty(globalThis, "requestAnimationFrame", {
        value: (cb: FrameRequestCallback) => {
          rafQueue.push(cb);
          return rafQueue.length;
        },
        configurable: true,
        writable: true,
      });
      Object.defineProperty(globalThis, "cancelAnimationFrame", {
        value: () => {},
        configurable: true,
        writable: true,
      });

      const activePad = {
        id: "DirectInput Pad (STANDARD GAMEPAD Vendor: 1234 Product: 5678)",
        index: 0,
        mapping: "standard",
        get connected() {
          return padConnected;
        },
        buttons: Array.from({ length: 17 }, (_, i) => ({
          pressed: i === 0,
          touched: i === 0,
          value: i === 0 ? 1 : 0,
        })),
        axes: [0.75, -0.5, 0, 0],
      } as unknown as Gamepad;

      Object.defineProperty(globalThis.navigator, "getGamepads", {
        value: () => [padConnected ? activePad : null],
        configurable: true,
      });

      const stop = startWebGamepadSource({
        onButton: (id, btn, down) => events.push(`btn:${id}:${btn}:${down}`),
        onAxis: (id, axis, val) => events.push(`axis:${id}:${axis}:${val}`),
        onDisconnect: (id) => events.push(`disc:${id}`),
        onPads: () => {},
        inputAllowed: () => allowed,
        getNativePads: () => [],
      });

      const flush = () => {
        const q = rafQueue;
        rafQueue = [];
        for (const cb of q) cb(16);
      };

      flush();
      assert.ok(events.includes("btn:1000:south:true"));
      assert.ok(events.includes("axis:1000:lx:0.75"));

      // Losing window focus releases held buttons and zeroes active axes.
      events.length = 0;
      allowed = false;
      flush();
      assert.ok(events.includes("btn:1000:south:false"));
      assert.ok(events.includes("axis:1000:lx:0"));
      assert.ok(events.includes("axis:1000:ly:0"));

      // Re-focusing and then disconnecting emits clean release + disconnect.
      allowed = true;
      flush();
      events.length = 0;
      padConnected = false;
      dom.window.dispatchEvent(new dom.window.Event("gamepaddisconnected"));
      assert.ok(events.includes("btn:1000:south:false"));
      assert.ok(events.includes("axis:1000:lx:0"));
      assert.ok(events.includes("disc:1000"));
      stop();
    },
    { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" },
  );
});

test("parseStoredSettings sanitizes stick roles, scroll settings, cursor speed, and deadzone down to 0%", () => {
  const { settings } = parseStoredSettings(
    JSON.stringify({
      controllerDeadzone: 0,
      controllerLeftStickRole: "navigate",
      controllerRightStickRole: "scroll",
      controllerScrollSpeed: 1520,
      controllerScrollCurve: 2.34,
      controllerCursorSpeed: 1400,
    }),
  );
  assert.equal(settings.controllerDeadzone, 0);
  assert.equal(settings.controllerLeftStickRole, "navigate");
  assert.equal(settings.controllerRightStickRole, "scroll");
  assert.equal(settings.controllerScrollSpeed, 1500);
  assert.equal(settings.controllerScrollCurve, 2.3);
  assert.equal(settings.controllerCursorSpeed, 1400);

  const fallback = parseStoredSettings(
    JSON.stringify({
      controllerDeadzone: -0.5,
      controllerLeftStickRole: "bogus",
      controllerScrollSpeed: 9999,
      controllerScrollCurve: 0.1,
      controllerCursorSpeed: 10,
    }),
  ).settings;
  assert.equal(fallback.controllerDeadzone, 0);
  assert.equal(fallback.controllerLeftStickRole, "scroll");
  assert.equal(fallback.controllerScrollSpeed, 2400);
  assert.equal(fallback.controllerScrollCurve, 1.0);
  assert.equal(fallback.controllerCursorSpeed, 300);
});

test("Big Picture base routing, ten-foot player chrome routing, and Controller navigation setting", () => {
  withDom(
    `<!doctype html><html><body>
      <button data-harbor-nav="home">Desktop Home</button>
      <div data-bp-player-surface data-bp-player-chrome="up"></div>
    </body></html>`,
    (dom) => {
      let desktopHomeClicked = false;
      document
        .querySelector('[data-harbor-nav="home"]')!
        .addEventListener("click", () => {
          desktopHomeClicked = true;
        });

      const receivedKeys: string[] = [];
      dom.window.addEventListener("keydown", (e) => receivedKeys.push((e as KeyboardEvent).key));

      enterBigPicture();
      pushBigPicture({ kind: "settings" });
      assert.equal(getBigPictureState().stack.length, 2);

      dispatchTvNav("down");
      dispatchTvNav("select");
      dispatchTvNav("back");
      dispatchTvNav("home");

      assert.deepEqual(receivedKeys, ["ArrowDown", "Enter", "Escape"]);
      assert.equal(desktopHomeClicked, false, "Big Picture Home must never click Desktop nav");
      assert.deepEqual(getBigPictureState().stack, [{ kind: "home" }]);

      exitBigPicture();
    },
  );

  // Ten-foot player chrome routing reacts to bpChromeUp without needing Desktop data-player-chrome-visible.
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "ddown",
      plain: true,
      isDefault: true,
      context: {
        bpSurfaceActive: true,
        bpDialogOpen: false,
        bpChromeUp: true,
        desktopModalOpen: false,
        desktopPromptFocused: false,
      },
    }),
    { kind: "bp-dialog-arrow", dir: "down" },
  );
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "south",
      plain: true,
      isDefault: true,
      context: {
        bpSurfaceActive: true,
        bpDialogOpen: false,
        bpChromeUp: true,
        desktopModalOpen: false,
        desktopPromptFocused: false,
      },
    }),
    { kind: "bp-dialog-select" },
  );

  // Controller navigation in Big Picture reads and writes controllerSupportEnabled (not tvNavigation).
  const controls = bpSettingsControls(
    "interface",
    { ...DEFAULT, controllerSupportEnabled: false, tvNavigation: true },
    (k) => k,
    0,
    false,
  );
  const ctrl = controls.find((c) => c.id === "controller");
  assert.ok(ctrl && ctrl.kind === "options");
  assert.equal(ctrl.value, "off");

  const commitSrc = readFileSync("src/views/big-picture/bp-settings-commit.ts", "utf8");
  assert.match(commitSrc, /if \(id === "controller"\)\s*\{\s*update\(\{\s*controllerSupportEnabled:\s*on\s*\}\)/);
});

test("use-gamepad clears transient state on blur/visibilitychange and gamepad-runner avoids useLiveGamepad", () => {
  const useGamepadSrc = readFileSync("src/lib/gamepad/use-gamepad.ts", "utf8");
  assert.match(useGamepadSrc, /addEventListener\("blur",\s*onFocusLoss\)/);
  assert.match(useGamepadSrc, /addEventListener\("visibilitychange",\s*onVisibilityChange\)/);
  assert.match(useGamepadSrc, /seedList\(\)\.finally/);

  const runnerSrc = readFileSync("src/components/gamepad-runner.tsx", "utf8");
  assert.doesNotMatch(runnerSrc, /useLiveGamepad/);
  assert.match(runnerSrc, /effectiveStickRole/);
});
