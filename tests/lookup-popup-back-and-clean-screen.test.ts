// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import {
  DEFAULT_CONTROLLER_LOOKUP_POPUP_BACK_ACTION,
  DEFAULT_CONTROLLER_LOOKUP_POPUP_QUICK_ACTION,
  sanitizeControllerLookupPopupBackAction,
  sanitizeControllerLookupPopupQuickAction,
} from "../src/lib/gamepad/lookup-popup-config.ts";
import {
  createLookupPopupBackController,
  LOOKUP_POPUP_BACK_HOLD_MS,
} from "../src/lib/gamepad/lookup-popup-back.ts";
import {
  __resetLookupPlayTransitionForTest,
  consumeLookupPlayTransition,
  hasPendingLookupPlayTransition,
  markLookupPlayTransition,
} from "../src/lib/player/lookup-nav.ts";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";

function createFakeTimers() {
  let nextId = 1;
  const tasks = new Map<number, () => void>();
  return {
    setTimeout(fn: () => void, _ms: number) {
      const id = nextId++;
      tasks.set(id, fn);
      return id;
    },
    clearTimeout(id: number) {
      tasks.delete(id);
    },
    flushAll() {
      const entries = [...tasks.entries()];
      tasks.clear();
      for (const [, fn] of entries) fn();
    },
    get pendingCount() {
      return tasks.size;
    },
  };
}

test("settings defaults and sanitizers cover clean screen and lookup popup actions", () => {
  assert.equal(DEFAULT.subLookupKeepScreenClean, true);
  assert.equal(DEFAULT.controllerLookupPopupBackAction, "close-popup-hold-exit");
  assert.equal(DEFAULT.controllerLookupPopupQuickAction, "audio");

  assert.equal(sanitizeControllerLookupPopupBackAction("invalid"), DEFAULT_CONTROLLER_LOOKUP_POPUP_BACK_ACTION);
  assert.equal(sanitizeControllerLookupPopupBackAction("exit-immediately"), "exit-immediately");
  assert.equal(sanitizeControllerLookupPopupQuickAction("invalid"), DEFAULT_CONTROLLER_LOOKUP_POPUP_QUICK_ACTION);
  assert.equal(sanitizeControllerLookupPopupQuickAction("anki"), "anki");
  assert.equal(sanitizeControllerLookupPopupQuickAction("ai"), "ai");
  assert.equal(sanitizeControllerLookupPopupQuickAction("off"), "off");

  const parsed = parseStoredSettings(
    JSON.stringify({
      subLookupKeepScreenClean: false,
      controllerLookupPopupBackAction: "exit-immediately",
      controllerLookupPopupQuickAction: "anki",
    }),
  ).settings;
  assert.equal(parsed.subLookupKeepScreenClean, false);
  assert.equal(parsed.controllerLookupPopupBackAction, "exit-immediately");
  assert.equal(parsed.controllerLookupPopupQuickAction, "anki");

  const fallbackParsed = parseStoredSettings(
    JSON.stringify({
      subLookupKeepScreenClean: "yes",
      controllerLookupPopupBackAction: "bogus",
      controllerLookupPopupQuickAction: 42,
    }),
  ).settings;
  assert.equal(fallbackParsed.subLookupKeepScreenClean, true);
  assert.equal(fallbackParsed.controllerLookupPopupBackAction, "close-popup-hold-exit");
  assert.equal(fallbackParsed.controllerLookupPopupQuickAction, "audio");
});

test("markLookupPlayTransition consumes independently per consumer and expires past TTL", () => {
  __resetLookupPlayTransitionForTest();
  assert.equal(hasPendingLookupPlayTransition(1000), false);
  assert.equal(consumeLookupPlayTransition("desktop", 1000), false);

  markLookupPlayTransition(1000);
  assert.equal(hasPendingLookupPlayTransition(1100), true);
  assert.equal(consumeLookupPlayTransition("desktop", 1100), true);
  // Desktop cannot double-consume the same transition, while BP still sees its own slot.
  assert.equal(consumeLookupPlayTransition("desktop", 1105), false);
  assert.equal(consumeLookupPlayTransition("bp", 1105), true);
  assert.equal(consumeLookupPlayTransition("bp", 1110), false);
  assert.equal(hasPendingLookupPlayTransition(1110), false);

  markLookupPlayTransition(2000);
  assert.equal(hasPendingLookupPlayTransition(4500), false);
  assert.equal(consumeLookupPlayTransition("desktop", 4500), false);
  __resetLookupPlayTransitionForTest();
});

test("createLookupPopupBackController handles sub-popover, tap, 340ms hold, immediate exit, and cancel", () => {
  assert.equal(LOOKUP_POPUP_BACK_HOLD_MS, 340);

  // 0. When sub-popover is on top, dismisses it immediately (0ms) without arming lookup hold.
  {
    const timers = createFakeTimers();
    const ctrl = createLookupPopupBackController(timers);
    const events: string[] = [];
    const handled = ctrl.onPress({
      padId: 0,
      topScope: "sub-popover",
      navActive: true,
      mode: "close-popup-hold-exit",
      onDismissSubPopover: () => events.push("dismiss-sub-popover"),
      onClosePopup: () => events.push("close-popup"),
      onExitWordLookup: () => events.push("exit-lookup"),
    });
    assert.equal(handled, true);
    assert.deepEqual(events, ["dismiss-sub-popover"]);
    assert.equal(timers.pendingCount, 0);
    assert.equal(ctrl.hasPending(0), false);
  }

  // 1. Tap in close-popup-hold-exit closes popup without exiting lookup.
  {
    const timers = createFakeTimers();
    const ctrl = createLookupPopupBackController(timers);
    const events: string[] = [];
    ctrl.onPress({
      padId: 0,
      topScope: "lookup-popup",
      navActive: true,
      mode: "close-popup-hold-exit",
      onDismissSubPopover: () => events.push("dismiss-sub-popover"),
      onClosePopup: () => events.push("close-popup"),
      onExitWordLookup: () => events.push("exit-lookup"),
    });
    assert.equal(ctrl.hasPending(0), true);
    assert.equal(ctrl.onRelease(0), true);
    assert.deepEqual(events, ["close-popup"]);
    assert.equal(timers.pendingCount, 0);
  }

  // 2. Hold >= 340ms exits lookup directly and suppresses popup-only close on release.
  {
    const timers = createFakeTimers();
    const ctrl = createLookupPopupBackController(timers);
    const events: string[] = [];
    ctrl.onPress({
      padId: 0,
      topScope: "lookup-popup",
      navActive: true,
      mode: "close-popup-hold-exit",
      onDismissSubPopover: () => events.push("dismiss-sub-popover"),
      onClosePopup: () => events.push("close-popup"),
      onExitWordLookup: () => events.push("exit-lookup"),
    });
    timers.flushAll();
    assert.deepEqual(events, ["exit-lookup"]);
    // The release after a fired hold is swallowed and never closes the popup again.
    assert.equal(ctrl.onRelease(0), true);
    assert.equal(ctrl.hasPending(0), false);
    assert.deepEqual(events, ["exit-lookup"]);
  }

  // 3. Immediate mode runs exit on press and leaves no timer.
  {
    const timers = createFakeTimers();
    const ctrl = createLookupPopupBackController(timers);
    const events: string[] = [];
    ctrl.onPress({
      padId: 0,
      topScope: "lookup-popup",
      navActive: true,
      mode: "exit-immediately",
      onDismissSubPopover: () => events.push("dismiss-sub-popover"),
      onClosePopup: () => events.push("close-popup"),
      onExitWordLookup: () => events.push("exit-lookup"),
    });
    assert.deepEqual(events, ["exit-lookup"]);
    assert.equal(timers.pendingCount, 0);
    assert.equal(ctrl.onRelease(0), false);
  }

  // 4. cancel() cancels hold cleanly so neither close nor exit fires (e.g., blur/disconnect/scope change).
  {
    const timers = createFakeTimers();
    const ctrl = createLookupPopupBackController(timers);
    const events: string[] = [];
    ctrl.onPress({
      padId: 0,
      topScope: "lookup-popup",
      navActive: true,
      mode: "close-popup-hold-exit",
      onDismissSubPopover: () => events.push("dismiss-sub-popover"),
      onClosePopup: () => events.push("close-popup"),
      onExitWordLookup: () => events.push("exit-lookup"),
    });
    ctrl.cancel();
    assert.equal(ctrl.hasPending(), false);
    assert.equal(timers.pendingCount, 0);
    assert.equal(ctrl.onRelease(0), false);
    assert.deepEqual(events, []);
  }
});
