import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  aiSubtitlesAvailable,
  cancelAiSubtitlesJob,
  getAiSubtitlesActiveMediaInfo,
  listenAiSubtitlesPartialReady,
  listenAiSubtitlesProgress,
  listAiSubtitlesForMedia,
  openAiSubtitlesSaveFolder,
} from "../src/lib/ai-subtitles/client.ts";
import { DEFAULT_AI_SUBTITLES_SETTINGS } from "../src/lib/ai-subtitles/settings.ts";
import {
  enableSessionAuto,
  getSessionAutoSnapshot,
  isSessionAutoActiveFor,
  reconcileSessionAutoForNavigation,
  registerLinkedSeriesKeys,
  resetSessionAutoForTests,
  resolveBigPictureRouteNavigationTarget,
} from "../src/lib/ai-subtitles/session-auto.ts";
import {
  bindPad,
  DEFAULT_PAD_BINDINGS,
  modifierInUse,
  padAction,
  padChordsFor,
  padCustomized,
  resetPadFor,
  unbindPad,
} from "../src/lib/gamepad/bindings.ts";
import { resolvePlayerPadModalRouting } from "../src/lib/gamepad/routing.ts";
import { DEFAULT as DEFAULT_SETTINGS } from "../src/lib/settings/defaults.ts";
import { bpSettingsControls } from "../src/views/big-picture/bp-settings-catalog.ts";

test("Big Picture route target classification handles live, IPTV, series detail, and browsing routes", () => {
  assert.deepEqual(resolveBigPictureRouteNavigationTarget(undefined), { action: "other" });
  assert.deepEqual(resolveBigPictureRouteNavigationTarget({ kind: "live" }), { action: "live" });
  assert.deepEqual(resolveBigPictureRouteNavigationTarget({ kind: "sports" }), { action: "live" });
  assert.deepEqual(
    resolveBigPictureRouteNavigationTarget({ kind: "sports-event", channelId: "ch-1" }),
    { action: "live" },
  );
  assert.deepEqual(
    resolveBigPictureRouteNavigationTarget({
      kind: "detail",
      mediaType: "channel",
      metaId: "iptv:news",
    }),
    { action: "live" },
  );
  assert.deepEqual(
    resolveBigPictureRouteNavigationTarget({
      kind: "detail",
      mediaType: "series",
      metaId: "tt0903747",
    }),
    { action: "detail", metaId: "tt0903747" },
  );
  assert.deepEqual(resolveBigPictureRouteNavigationTarget({ kind: "home" }), { action: "other" });
});

test("Big Picture session auto-generate survives episode changes and linked anime entries, and stops on unrelated or live routes", () => {
  resetSessionAutoForTests();
  try {
    registerLinkedSeriesKeys(["mal:16498", "anilist:16498", "kitsu:7442"]);
    enableSessionAuto({
      canonicalKey: "mal:16498",
      candidateKeys: ["mal:16498", "anilist:16498"],
      displayTitle: "Attack on Titan",
    });

    const browsing = resolveBigPictureRouteNavigationTarget({ kind: "home" });
    reconcileSessionAutoForNavigation({ kind: browsing.action === "other" ? "other" : "meta" });
    assert.ok(getSessionAutoSnapshot(), "browsing within Big Picture keeps session mode active");

    const sequel = resolveBigPictureRouteNavigationTarget({
      kind: "detail",
      mediaType: "anime",
      metaId: "kitsu:7442",
    });
    assert.equal(sequel.action, "detail");
    reconcileSessionAutoForNavigation({
      kind: "meta",
      candidateKeys: sequel.action === "detail" ? [sequel.metaId] : [],
    });
    assert.ok(isSessionAutoActiveFor(["kitsu:7442"]));

    const otherShow = resolveBigPictureRouteNavigationTarget({
      kind: "detail",
      mediaType: "series",
      metaId: "tt0944947",
    });
    reconcileSessionAutoForNavigation({
      kind: "meta",
      candidateKeys: otherShow.action === "detail" ? [otherShow.metaId] : [],
    });
    assert.equal(getSessionAutoSnapshot(), null, "navigating to another show clears session mode");

    enableSessionAuto({
      canonicalKey: "tt0944947",
      candidateKeys: ["tt0944947"],
      displayTitle: "Other Show",
    });
    const live = resolveBigPictureRouteNavigationTarget({ kind: "live" });
    reconcileSessionAutoForNavigation({
      kind: "other",
      isLive: live.action === "live",
    });
    assert.equal(getSessionAutoSnapshot(), null, "live TV in Big Picture clears session mode");
  } finally {
    resetSessionAutoForTests();
  }
});

test("AI subtitle gamepad actions start unbound and rebind cleanly via chords without breaking defaults or lookup", () => {
  assert.deepEqual(padChordsFor({}, "playerAiSubtitlesToggle", "normal"), []);
  assert.deepEqual(padChordsFor({}, "playerAiSubtitlesRegenerate", "normal"), []);
  assert.deepEqual(padChordsFor({}, "playerAiSubtitlesToggle", "lookup"), []);
  assert.deepEqual(padChordsFor({}, "playerAiSubtitlesRegenerate", "lookup"), []);

  // Ensure default pad bindings never claim either AI action unexpectedly.
  for (const action of Object.values(DEFAULT_PAD_BINDINGS)) {
    assert.notEqual(action, "playerAiSubtitlesToggle");
    assert.notEqual(action, "playerAiSubtitlesRegenerate");
  }

  let pad = bindPad({}, "normal", "lt+north", "playerAiSubtitlesToggle");
  pad = bindPad(pad, "normal", "rb+west", "playerAiSubtitlesRegenerate");

  assert.equal(padAction(pad, "normal", "lt+north"), "playerAiSubtitlesToggle");
  assert.equal(padAction(pad, "normal", "rb+west"), "playerAiSubtitlesRegenerate");
  assert.ok(modifierInUse(pad, "normal", "lt"));
  assert.equal(padAction(pad, "normal", "south"), "playerPlayPause");
  assert.equal(padAction(pad, "lookup", "south"), "lookupOpenPopup");
  assert.ok(padCustomized(pad, "playerAiSubtitlesToggle"));
  assert.ok(padCustomized(pad, "playerAiSubtitlesRegenerate"));

  pad = unbindPad(pad, "normal", "lt+north");
  assert.deepEqual(padChordsFor(pad, "playerAiSubtitlesToggle", "normal"), []);
  assert.equal(padAction(pad, "normal", "rb+west"), "playerAiSubtitlesRegenerate");

  pad = resetPadFor(pad, "playerAiSubtitlesRegenerate");
  assert.deepEqual(padChordsFor(pad, "playerAiSubtitlesRegenerate", "normal"), []);
  assert.equal(padCustomized(pad, "playerAiSubtitlesToggle"), false);
  assert.equal(padCustomized(pad, "playerAiSubtitlesRegenerate"), false);
});

test("Player gamepad modal routing keeps Big Picture dialogs navigable and Desktop prompts/modals safe", () => {
  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "ddown",
      plain: true,
      isDefault: true,
      context: {
        bpSurfaceActive: true,
        bpDialogOpen: true,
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
        bpDialogOpen: true,
        desktopModalOpen: false,
        desktopPromptFocused: false,
      },
    }),
    { kind: "bp-dialog-select" },
  );

  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "east",
      plain: true,
      isDefault: true,
      context: {
        bpSurfaceActive: true,
        bpDialogOpen: true,
        desktopModalOpen: false,
        desktopPromptFocused: false,
      },
    }),
    { kind: "bp-dialog-back" },
  );

  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "north",
      plain: false,
      isDefault: false,
      context: {
        bpSurfaceActive: true,
        bpDialogOpen: true,
        desktopModalOpen: false,
        desktopPromptFocused: false,
      },
    }),
    { kind: "block" },
  );

  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "south",
      plain: true,
      isDefault: false,
      context: {
        bpSurfaceActive: false,
        bpDialogOpen: true,
        desktopModalOpen: true,
        desktopPromptFocused: false,
      },
    }),
    { kind: "block" },
  );

  assert.deepEqual(
    resolvePlayerPadModalRouting({
      button: "south",
      plain: true,
      isDefault: true,
      context: {
        bpSurfaceActive: false,
        bpDialogOpen: false,
        desktopModalOpen: false,
        desktopPromptFocused: true,
      },
    }),
    { kind: "passthrough", allowPromptSelect: true },
  );
});

test("Non-desktop environments degrade cleanly across AI subtitle client guards and Big Picture settings", async () => {
  assert.equal(aiSubtitlesAvailable(), false, "Node / non-Tauri runtime reports unavailable");
  assert.equal(await getAiSubtitlesActiveMediaInfo(), null);
  assert.deepEqual(
    await listAiSubtitlesForMedia(DEFAULT_AI_SUBTITLES_SETTINGS, {
      mediaKey: "tt0903747",
      title: "Example",
    }),
    { activeCacheKey: null, tracks: [] },
  );
  await cancelAiSubtitlesJob("scope-1");
  await openAiSubtitlesSaveFolder(DEFAULT_AI_SUBTITLES_SETTINGS);
  const unlistenProgress = await listenAiSubtitlesProgress(() => {});
  const unlistenPartial = await listenAiSubtitlesPartialReady(() => {});
  unlistenProgress();
  unlistenPartial();

  const controls = bpSettingsControls("subtitles", DEFAULT_SETTINGS, (k) => k, 0, false);
  const ids = controls.map((c) => c.id);
  assert.ok(ids.includes("subLang"));
  assert.ok(ids.includes("subSize"));
  assert.equal(ids.includes("aiSubtitlesEnabled"), false);
  assert.equal(ids.includes("aiAutoMode"), false);

  const catalogSrc = readFileSync("src/views/big-picture/bp-settings-catalog.ts", "utf8");
  assert.match(catalogSrc, /id:\s*"aiSubtitlesEnabled"/);
  assert.match(catalogSrc, /id:\s*"aiAutoMode"/);
  assert.match(catalogSrc, /value:\s*"missing",\s*label:\s*t\("When missing"\)/);
  assert.match(catalogSrc, /value:\s*"always",\s*label:\s*t\("Always"\)/);
});
