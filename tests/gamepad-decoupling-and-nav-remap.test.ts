// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import { JSDOM } from "jsdom";
import {
  GLOBAL_HOTKEY_EVENT,
  MANGA_HOTKEY_EVENT,
  PLAYER_HOTKEY_EVENT,
  runPadAction,
} from "../src/lib/gamepad/dispatch.ts";
import { formatPadButton, formatPadChord } from "../src/lib/gamepad/bindings.ts";
import { detectLayout, formatModifierList } from "../src/lib/gamepad/layout.ts";
import { resetLiveGamepad, setLiveButton } from "../src/lib/gamepad/live.ts";
import { isGamepadCaptured, setGamepadCapture } from "../src/lib/gamepad/capture.ts";
import {
  clearNavAction,
  countNavOverrides,
  DEFAULT_NAV_BINDINGS,
  isBrowseChordProtectedByNav,
  isSecondaryWestReservedByNav,
  rebindNavAction,
  resetNavAction,
  resolveNavBindings,
  sanitizeControllerNavBindings,
} from "../src/lib/gamepad/nav-bindings.ts";
import { resolvePlayerPadModalRouting } from "../src/lib/gamepad/routing.ts";
import { releaseGamepadCaptureAfterButtonsUp } from "../src/lib/gamepad/use-pad-capture.ts";
import {
  findShiftStepConflict,
  hasExactBindingInScope,
  HOTKEY_MAP,
  SHIFT_STEP_HOTKEYS,
} from "../src/lib/hotkeys.ts";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import { parseStoredSettings } from "../src/lib/settings/load.ts";
import { classifyControllerToastKind } from "../src/views/big-picture/bp-controller-toast.tsx";

function withDom(fn: (dom: JSDOM) => void): void {
  const dom = new JSDOM("<!doctype html><html><body></body></html>", {
    url: "https://harbor.local/",
  });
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

test("runPadAction dispatches Player, Global, and Manga custom events directly with zero KeyboardEvent synthesis", () => {
  withDom((dom) => {
    const events: string[] = [];
    let keydownCount = 0;

    dom.window.addEventListener(PLAYER_HOTKEY_EVENT, (ev: Event) => {
      const detail = (ev as CustomEvent<{ id: string; repeat: boolean }>).detail;
      events.push(`player:${detail.id}:${detail.repeat}`);
    });
    dom.window.addEventListener(GLOBAL_HOTKEY_EVENT, (ev: Event) => {
      const detail = (ev as CustomEvent<{ id: string }>).detail;
      events.push(`global:${detail.id}`);
    });
    dom.window.addEventListener(MANGA_HOTKEY_EVENT, (ev: Event) => {
      const detail = (ev as CustomEvent<{ id: string }>).detail;
      events.push(`manga:${detail.id}`);
    });
    dom.window.addEventListener("keydown", () => {
      keydownCount += 1;
    });

    assert.equal(HOTKEY_MAP.playerPlayPause.scope, "Player");
    assert.equal(HOTKEY_MAP.globalSearchOverlay.scope, "Global");
    assert.equal(HOTKEY_MAP.mangaFullscreen.scope, "Manga");

    runPadAction("playerPlayPause", false);
    runPadAction("playerSeekForward10", true);
    runPadAction("globalSearchOverlay", false);
    runPadAction("globalSettingsOpen", false);
    runPadAction("mangaFullscreen", false);

    assert.deepEqual(events, [
      "player:playerPlayPause:false",
      "player:playerSeekForward10:true",
      "global:globalSearchOverlay",
      "global:globalSettingsOpen",
      "manga:mangaFullscreen",
    ]);
    assert.equal(keydownCount, 0);
  });
});

test("nav-bindings enforces anti-lockout guards, atomic Select/Back swap, and secondary X safety", () => {
  assert.deepEqual(resolveNavBindings(undefined), DEFAULT_NAV_BINDINGS);

  // D-pad is strictly protected and never reassignable.
  const dpadAttempt = rebindNavAction({}, "select", "dup");
  assert.equal(dpadAttempt.ok, false);
  if (!dpadAttempt.ok) assert.equal(dpadAttempt.reason, "dpad");

  // Select and Back swap atomically when one is rebound onto the other.
  const swapRes = rebindNavAction({}, "select", "east");
  assert.equal(swapRes.ok, true);
  if (swapRes.ok) {
    assert.equal(swapRes.swappedWith, "back");
    assert.equal(swapRes.next.select, "east");
    assert.equal(swapRes.next.back, "south");
    assert.equal(countNavOverrides(swapRes.next), 2);
  }

  // Optional nav actions cannot steal Select or Back.
  const stealSelect = rebindNavAction({}, "home", "south");
  assert.equal(stealSelect.ok, false);
  if (!stealSelect.ok) {
    assert.equal(stealSelect.reason, "reserved-required");
    assert.equal(stealSelect.conflictAction, "select");
  }

  // Select/Back cannot be cleared; optional actions can be cleared and reset.
  const clearedSelect = clearNavAction({ select: "east", back: "south" }, "select");
  assert.equal(resolveNavBindings(clearedSelect).select, "east");

  const clearedHome = clearNavAction({}, "home");
  assert.equal(resolveNavBindings(clearedHome).home, "");
  assert.equal(countNavOverrides(clearedHome), 1);

  const resetHome = resetNavAction(clearedHome, "home");
  assert.equal(resolveNavBindings(resetHome).home, "back");
  assert.equal(countNavOverrides(resetHome), 0);

  // Remapping west to Select or Back reserves secondary X button on cards.
  assert.equal(isSecondaryWestReservedByNav(undefined), false);
  const selectWest = rebindNavAction({}, "select", "west");
  assert.equal(selectWest.ok, true);
  if (selectWest.ok) {
    assert.equal(isSecondaryWestReservedByNav(selectWest.next), true);
    // Single-button Global/Manga shortcuts colliding with D-pad/Select/Back are blocked; modifier chords are allowed.
    assert.deepEqual(isBrowseChordProtectedByNav("west", selectWest.next), {
      protected: true,
      reason: "select",
    });
    assert.deepEqual(isBrowseChordProtectedByNav("east", selectWest.next), {
      protected: true,
      reason: "back",
    });
    assert.deepEqual(isBrowseChordProtectedByNav("lb+west", selectWest.next), {
      protected: false,
    });
  }

  // Corrupted persisted objects are sanitized safely without duplicate buttons or D-pad leakage.
  const corrupted = sanitizeControllerNavBindings({
    select: "dup" as unknown as "south",
    back: "north",
    home: "north", // Duplicate of back -> dropped
    prevTab: "",
    nextTab: "bogus" as unknown as "rb",
  });
  const resolved = resolveNavBindings(corrupted);
  assert.equal(resolved.select, DEFAULT_NAV_BINDINGS.select);
  assert.equal(resolved.back, "north");
  assert.notEqual(resolved.select, "dup");
  assert.notEqual(resolved.select, resolved.back);
  assert.equal(resolved.prevTab, "");
  assert.equal(resolved.nextTab, DEFAULT_NAV_BINDINGS.nextTab);

  // Stored settings persist controllerNavBindings cleanly alongside existing defaults.
  const { settings: parsed } = parseStoredSettings(
    JSON.stringify({
      controllerNavBindings: { select: "east", back: "south", options: "" },
      controllerKeyboardSize: 120,
    }),
  );
  assert.deepEqual(parsed.controllerNavBindings, {
    select: "east",
    back: "south",
    options: "",
  });
  assert.equal(parsed.controllerKeyboardSize, 120);
  assert.equal(DEFAULT.controllerKeyboardSize, 100);
});

test("resolvePlayerPadModalRouting honors remapped navigation Select and Back buttons", () => {
  const swapped = resolveNavBindings({ select: "west", back: "north" });
  const ctx = {
    topScope: "player-idle" as const,
    bpSurfaceActive: true,
    bpDialogOpen: true,
    bpChromeUp: false,
    desktopModalOpen: false,
    desktopPromptFocused: false,
  };
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "west",
      plain: true,
      isDefault: true,
      context: ctx,
      navBindings: swapped,
    }),
    { kind: "bp-dialog-select" },
  );
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "north",
      plain: true,
      isDefault: true,
      context: ctx,
      navBindings: swapped,
    }),
    { kind: "bp-dialog-back" },
  );
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "south",
      plain: true,
      isDefault: true,
      context: ctx,
      navBindings: swapped,
    }),
    { kind: "block" },
  );
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "east",
      plain: true,
      isDefault: true,
      context: ctx,
      navBindings: swapped,
    }),
    { kind: "block" },
  );
});

test("Nintendo layout detection, labels, modifier hints, and BP toast controller classification", () => {
  assert.equal(detectLayout(["Nintendo Switch Pro Controller (Vendor: 057e Product: 2009)"]), "nintendo");
  assert.equal(detectLayout(["Wireless Controller (Vendor: 054c Product: 0ce6)"]), "ps");
  assert.equal(detectLayout(["Xbox Wireless Controller"]), "xbox");
  assert.equal(detectLayout([]), null);

  assert.equal(formatPadButton("south", "nintendo"), "B");
  assert.equal(formatPadButton("east", "nintendo"), "A");
  assert.equal(formatPadButton("north", "nintendo"), "X");
  assert.equal(formatPadButton("west", "nintendo"), "Y");
  assert.equal(formatPadButton("lb", "nintendo"), "L");
  assert.equal(formatPadButton("lt", "nintendo"), "ZL");
  assert.equal(formatPadChord("lt+south", "nintendo"), "ZL + B");

  assert.equal(formatModifierList("xbox"), "LB, RB, LT or RT");
  assert.equal(formatModifierList("ps"), "L1, R1, L2 or R2");
  assert.equal(formatModifierList("nintendo"), "L, R, ZL or ZR");

  assert.equal(classifyControllerToastKind("DualSense Wireless Controller (Vendor: 054c Product: 0ce6)"), "dualsense");
  assert.equal(classifyControllerToastKind("DualShock 4 Wireless Controller (054c:09cc)"), "dualshock4");
  assert.equal(classifyControllerToastKind("Xbox Series X Controller (045e)"), "xbox");
  assert.equal(classifyControllerToastKind("Pro Controller (057e)"), "nintendo");
  assert.equal(classifyControllerToastKind("8BitDo Ultimate"), "generic");
});

test("findShiftStepConflict detects conflicts between Shift+key bindings and Shift-step actions", () => {
  assert.equal(SHIFT_STEP_HOTKEYS.has("playerVolumeUp"), true);
  assert.equal(SHIFT_STEP_HOTKEYS.has("playerSubDelayUp"), true);
  assert.equal(
    hasExactBindingInScope("shift+ArrowUp", {}, "Player"),
    false,
  );
  // Default volume up is ArrowUp -> shift+ArrowUp is a conflict with playerVolumeUp.
  assert.equal(findShiftStepConflict("playerNextEpisode", "shift+ArrowUp", {}), "playerVolumeUp");
  // Conversely, binding playerVolumeUp to k when something in Player uses shift+k warns too.
  assert.equal(
    findShiftStepConflict("playerVolumeUp", "k", { playerStats: "shift+k" }),
    "playerStats",
  );
});

test("releaseGamepadCaptureAfterButtonsUp keeps capture latched until held buttons are released", () => {
  withDom(() => {
    resetLiveGamepad();
    setGamepadCapture(false);
    try {
      setLiveButton("south", true, 0);
      setGamepadCapture(true);
      releaseGamepadCaptureAfterButtonsUp();
      assert.equal(isGamepadCaptured(), true);

      setLiveButton("south", false, 0);
      assert.equal(isGamepadCaptured(), false);
    } finally {
      setGamepadCapture(false);
      resetLiveGamepad();
    }
  });
});
