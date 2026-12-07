// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
import {
  __resetPlayerScopesForTest,
  dismissTopPlayerScope,
  getTopPlayerScope,
  isLookupScopeTop,
  PLAYER_SCOPE_PRIORITY,
  registerPlayerScope,
} from "../src/lib/player/input-scope.ts";
import { resolvePlayerPadModalRouting, type PlayerPadContext } from "../src/lib/gamepad/routing.ts";
import {
  __resetLookupNavSessionForTest,
  enterLookupNavSession,
  exitLookupNavSession,
  getLookupNavOwner,
  getLookupNavSession,
  setLookupNavOwner,
} from "../src/lib/player/lookup-nav.ts";
import {
  closeHistoryCustomizeBar,
  closeSubtitleHistory,
  focusSubtitleHistory,
  getSubtitleHistoryUiState,
  latchSubtitleHistory,
  openHistoryCustomizeBar,
  openSubtitleHistory,
  releasePeekSubtitleHistory,
  resetSubtitleHistoryUi,
  setSubtitleHistoryMode,
  unfocusSubtitleHistory,
} from "../src/lib/player/subtitle-history-ui.ts";
import { createHistoryPeekController } from "../src/lib/player/subtitle-history-trigger.ts";
import {
  isEffectiveSubsHidden,
  isSubsHidden,
  setSubsHidden,
  setSubsSuppressedByHistory,
} from "../src/lib/player/subs-hidden.ts";
import { shouldPointerMoveLookup } from "../src/components/player/lookup/use-subtitle-lookup.ts";
import {
  shouldAutoFollowSubtitleHistory,
  shouldAutoReturnSubtitleHistory,
} from "../src/lib/player/subtitle-history.ts";
import { isSubtitleHistoryAnalogScrollAllowed } from "../src/lib/gamepad/scroll-target.ts";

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

test("subtitle-history scope priority sits between lookup-subtitle and player-menu", () => {
  __resetPlayerScopesForTest();
  assert.ok(PLAYER_SCOPE_PRIORITY["lookup-subtitle"] < PLAYER_SCOPE_PRIORITY["subtitle-history"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["subtitle-history"] < PLAYER_SCOPE_PRIORITY["player-menu"]);
  assert.ok(PLAYER_SCOPE_PRIORITY["player-menu"] < PLAYER_SCOPE_PRIORITY["lookup-popup"]);

  const relSub = registerPlayerScope({ kind: "lookup-subtitle" });
  assert.equal(getTopPlayerScope(), "lookup-subtitle");
  assert.equal(isLookupScopeTop(), true);

  const relHistoryList = registerPlayerScope({ kind: "subtitle-history", cleanScreen: false });
  assert.equal(getTopPlayerScope(), "subtitle-history");
  assert.equal(isLookupScopeTop(), false);

  const relHistoryLookup = registerPlayerScope({ kind: "subtitle-history", cleanScreen: true });
  assert.equal(getTopPlayerScope(), "subtitle-history");
  assert.equal(isLookupScopeTop(), true);

  const relMenu = registerPlayerScope({ kind: "player-menu" });
  assert.equal(getTopPlayerScope(), "player-menu");

  relMenu();
  assert.equal(getTopPlayerScope(), "subtitle-history");
  relHistoryLookup();
  assert.equal(getTopPlayerScope(), "subtitle-history");
  assert.equal(isLookupScopeTop(), false);
  relHistoryList();
  assert.equal(getTopPlayerScope(), "lookup-subtitle");
  relSub();
  assert.equal(getTopPlayerScope(), "player-idle");
});

test("dismissTopPlayerScope closes sub-popover color picker without dismissing player-menu Customize bar", () => {
  __resetPlayerScopesForTest();
  let menuDismissed = 0;
  let popoverDismissed = 0;

  const relMenu = registerPlayerScope({
    kind: "player-menu",
    onDismiss: () => {
      menuDismissed += 1;
    },
  });
  const relPopover = registerPlayerScope({
    kind: "sub-popover",
    parentScope: "player-menu",
    onDismiss: () => {
      popoverDismissed += 1;
    },
  });

  assert.equal(getTopPlayerScope(), "sub-popover");
  assert.equal(dismissTopPlayerScope(), true);
  assert.equal(popoverDismissed, 1);
  assert.equal(menuDismissed, 0);

  relPopover();
  assert.equal(getTopPlayerScope(), "player-menu");
  assert.equal(dismissTopPlayerScope(), true);
  assert.equal(menuDismissed, 1);
  relMenu();
});

test("resolvePlayerPadModalRouting routes to subtitle-history before lookup-subtitle", () => {
  const res = resolvePlayerPadModalRouting({
    button: "dup",
    plain: true,
    isDefault: true,
    context: makeCtx({ topScope: "subtitle-history" }),
    navBindings: [],
  });
  assert.deepEqual(res, { kind: "subtitle-history" });

  // player-menu / sub-popover above history must take precedence as scope-ui.
  const menuOverHistory = resolvePlayerPadModalRouting({
    button: "dup",
    plain: true,
    isDefault: true,
    context: makeCtx({ topScope: "sub-popover", desktopModalOpen: true }),
    navBindings: [],
  });
  assert.deepEqual(menuOverHistory, { kind: "scope-ui", scope: "sub-popover" });
});

test("lookup-nav owner transitions cleanly between subtitle and history while preserving pausedByNav", () => {
  __resetLookupNavSessionForTest();

  enterLookupNavSession(true, "subtitle");
  assert.equal(getLookupNavSession().active, true);
  assert.equal(getLookupNavSession().pausedByNav, true);
  assert.equal(getLookupNavOwner(), "subtitle");

  setLookupNavOwner("history");
  assert.equal(getLookupNavOwner(), "history");
  assert.equal(getLookupNavSession().active, true);
  assert.equal(getLookupNavSession().pausedByNav, true);

  exitLookupNavSession();
  assert.equal(getLookupNavSession().active, false);
  assert.equal(getLookupNavSession().pausedByNav, false);
  assert.equal(getLookupNavOwner(), "subtitle");
});

test("subtitle-history-ui state store covers passive open, gamepad focus/back, list->lookup, and customize bar", () => {
  resetSubtitleHistoryUi();
  assert.equal(getSubtitleHistoryUiState().open, false);

  // Opening from Language Learning menu: passive open.
  openSubtitleHistory({ focus: false });
  assert.deepEqual(getSubtitleHistoryUiState(), {
    open: true,
    focused: false,
    mode: "list",
    returnToPassiveOnBack: false,
    lookupFromList: false,
    targetEntryId: null,
    customizeOpen: false,
    peeking: false,
    latched: false,
  });

  // Triggering hotkey from gamepad while passively open focuses with returnToPassiveOnBack.
  focusSubtitleHistory({ mode: "list", returnToPassiveOnBack: true });
  assert.equal(getSubtitleHistoryUiState().focused, true);
  assert.equal(getSubtitleHistoryUiState().returnToPassiveOnBack, true);

  // Entering Word lookup from list marks lookupFromList so Back returns to list.
  setSubtitleHistoryMode("lookup", { lookupFromList: true, entryId: "entry-42" });
  assert.equal(getSubtitleHistoryUiState().mode, "lookup");
  assert.equal(getSubtitleHistoryUiState().lookupFromList, true);
  assert.equal(getSubtitleHistoryUiState().targetEntryId, "entry-42");

  // Unfocus returns cleanly to passive open.
  unfocusSubtitleHistory();
  assert.equal(getSubtitleHistoryUiState().open, true);
  assert.equal(getSubtitleHistoryUiState().focused, false);
  assert.equal(getSubtitleHistoryUiState().returnToPassiveOnBack, false);
  assert.equal(getSubtitleHistoryUiState().targetEntryId, null);

  // Customize bar opens history automatically if closed, and closes cleanly on its own.
  closeSubtitleHistory();
  openHistoryCustomizeBar();
  assert.equal(getSubtitleHistoryUiState().open, true);
  assert.equal(getSubtitleHistoryUiState().customizeOpen, true);
  closeHistoryCustomizeBar();
  assert.equal(getSubtitleHistoryUiState().open, true);
  assert.equal(getSubtitleHistoryUiState().customizeOpen, false);

  resetSubtitleHistoryUi();
});

test("Hold-to-peek opens peeking, closes on release, and locks open once latched", () => {
  resetSubtitleHistoryUi();
  const peek = createHistoryPeekController();

  // Case 1: Hold and release without interacting -> closes immediately.
  peek.startGamepadPeek(0, ["lb", "north"], () => {
    openSubtitleHistory({ focus: true, mode: "list", peeking: true, latched: false });
  });
  assert.equal(getSubtitleHistoryUiState().open, true);
  assert.equal(getSubtitleHistoryUiState().peeking, true);
  assert.equal(getSubtitleHistoryUiState().latched, false);

  assert.equal(peek.releaseGamepadButton(0, "lb", releasePeekSubtitleHistory), true);
  assert.equal(getSubtitleHistoryUiState().open, false);

  // Case 2: Hold, enter Word lookup (latches), then release key -> stays open!
  peek.startKeyboardPeek(["KeyH"], () => {
    openSubtitleHistory({ focus: false, mode: "list", peeking: true, latched: false });
  });
  assert.equal(getSubtitleHistoryUiState().open, true);
  assert.equal(latchSubtitleHistory(), true);
  assert.equal(getSubtitleHistoryUiState().latched, true);

  assert.equal(peek.releaseKeyboard(["KeyH"], releasePeekSubtitleHistory), true);
  assert.equal(getSubtitleHistoryUiState().open, true);

  resetSubtitleHistoryUi();
});

test("History subtitle suppression hides effective display without modifying manual Toggle subtitles state", () => {
  setSubsHidden(false);
  setSubsSuppressedByHistory(false);
  assert.equal(isEffectiveSubsHidden(), false);

  setSubsSuppressedByHistory(true);
  assert.equal(isSubsHidden(), false);
  assert.equal(isEffectiveSubsHidden(), true);

  setSubsSuppressedByHistory(false);
  assert.equal(isEffectiveSubsHidden(), false);
});

test("shouldPointerMoveLookup honors controllerPointerMode independently of physical mouse scanKey", () => {
  const noMods = { shiftKey: false, ctrlKey: false, altKey: false };
  const shiftMod = { shiftKey: true, ctrlKey: false, altKey: false };

  // Controller cursor: click mode never triggers on pointermove.
  assert.equal(
    shouldPointerMoveLookup({
      fromPad: true,
      scanKey: "none",
      controllerPointerMode: "click",
      modifiers: noMods,
    }),
    false,
  );
  // Controller cursor: hover mode triggers even if mouse requires Shift.
  assert.equal(
    shouldPointerMoveLookup({
      fromPad: true,
      scanKey: "shift",
      controllerPointerMode: "hover",
      modifiers: noMods,
    }),
    true,
  );
  // Controller cursor: match-mouse mirrors scanKey === "none".
  assert.equal(
    shouldPointerMoveLookup({
      fromPad: true,
      scanKey: "none",
      controllerPointerMode: "match-mouse",
      modifiers: noMods,
    }),
    true,
  );
  assert.equal(
    shouldPointerMoveLookup({
      fromPad: true,
      scanKey: "shift",
      controllerPointerMode: "match-mouse",
      modifiers: noMods,
    }),
    false,
  );
  // Physical mouse obeys scanKey.
  assert.equal(
    shouldPointerMoveLookup({
      fromPad: false,
      scanKey: "shift",
      controllerPointerMode: "click",
      modifiers: shiftMod,
    }),
    true,
  );
});

test("auto-follow and auto-return work in passive and focused list mode, and pause only for lookup/popup/pause", () => {
  assert.equal(
    shouldAutoFollowSubtitleHistory({
      autoScroll: true,
      followPaused: false,
      mode: "list",
      popupShown: false,
      positioned: true,
    }),
    true,
  );
  assert.equal(
    shouldAutoFollowSubtitleHistory({
      autoScroll: true,
      followPaused: false,
      mode: "lookup",
      popupShown: false,
      positioned: true,
    }),
    false,
  );

  // Auto-return runs in focused list mode when playing and no popup is shown.
  assert.equal(
    shouldAutoReturnSubtitleHistory({
      autoScroll: true,
      autoReturnSec: 8,
      followPaused: true,
      playing: true,
      popupShown: false,
      mode: "list",
    }),
    true,
  );
  // Blocked in lookup mode, with popup open, when paused, when autoReturnSec===0, or autoScroll===false.
  assert.equal(
    shouldAutoReturnSubtitleHistory({
      autoScroll: true,
      autoReturnSec: 8,
      followPaused: true,
      playing: true,
      popupShown: false,
      mode: "lookup",
    }),
    false,
  );
  assert.equal(
    shouldAutoReturnSubtitleHistory({
      autoScroll: true,
      autoReturnSec: 8,
      followPaused: true,
      playing: true,
      popupShown: true,
      mode: "list",
    }),
    false,
  );
  assert.equal(
    shouldAutoReturnSubtitleHistory({
      autoScroll: true,
      autoReturnSec: 8,
      followPaused: true,
      playing: false,
      popupShown: false,
      mode: "list",
    }),
    false,
  );
  assert.equal(
    shouldAutoReturnSubtitleHistory({
      autoScroll: true,
      autoReturnSec: 0,
      followPaused: true,
      playing: true,
      popupShown: false,
      mode: "list",
    }),
    false,
  );
  assert.equal(
    shouldAutoReturnSubtitleHistory({
      autoScroll: false,
      autoReturnSec: 8,
      followPaused: true,
      playing: true,
      popupShown: false,
      mode: "list",
    }),
    false,
  );
});

test("isSubtitleHistoryAnalogScrollAllowed enables stick scroll for open history (passive or focused) unless blocked by overlays", () => {
  for (const topScope of ["subtitle-history", "player-idle", "player-chrome"] as const) {
    assert.equal(
      isSubtitleHistoryAnalogScrollAllowed({ inPlayer: true, historyOpen: true, topScope }),
      true,
    );
    assert.equal(
      isSubtitleHistoryAnalogScrollAllowed({ inPlayer: true, historyOpen: false, topScope }),
      false,
    );
  }
  for (const blockedScope of [
    "lookup-popup",
    "player-menu",
    "sub-popover",
    "modal-dialog",
    "controller-keyboard",
    "lookup-subtitle",
  ] as const) {
    assert.equal(
      isSubtitleHistoryAnalogScrollAllowed({
        inPlayer: true,
        historyOpen: true,
        topScope: blockedScope,
      }),
      false,
    );
  }
  assert.equal(
    isSubtitleHistoryAnalogScrollAllowed({
      inPlayer: false,
      historyOpen: true,
      topScope: "subtitle-history",
    }),
    false,
  );
});
