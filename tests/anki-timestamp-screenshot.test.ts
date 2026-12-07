// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import assert from "node:assert/strict";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import test from "node:test";
// @ts-expect-error Node test types are intentionally outside the browser-only tsconfig.
import { clearMocks, mockIPC } from "@tauri-apps/api/mocks";
import { DEFAULT } from "../src/lib/settings/defaults.ts";
import {
  addNoteFromLookup,
  captureAnkiScreenshot,
  resolveScreenshotAtSec,
  type MiningContext,
} from "../src/lib/mining/anki.ts";
import { getWordSelection, setWordSelection } from "../src/lib/player/word-selection.ts";

test("resolveScreenshotAtSec captures live frame within 0.5s of spoken range and midpoint for past lines", () => {
  // Live cue 10..15s while playhead is at 10.4s -> live capture (undefined).
  assert.equal(resolveScreenshotAtSec({ start: 10, end: 15 }, 10.4), undefined);
  // Within 0.5s tolerance around cue boundaries -> live capture.
  assert.equal(resolveScreenshotAtSec({ start: 10, end: 15 }, 9.6), undefined);
  assert.equal(resolveScreenshotAtSec({ start: 10, end: 15 }, 15.4), undefined);

  // Past cue 10..14s while playhead is at 45s -> midpoint 12s.
  assert.equal(resolveScreenshotAtSec({ start: 10, end: 14 }, 45), 12);
  // Open-ended cue falls back to start.
  assert.equal(resolveScreenshotAtSec({ start: 22, end: null }, 45), 22);
  assert.equal(resolveScreenshotAtSec({ start: null, end: null }, 45), undefined);
});

test("addNoteFromLookup passes atSec for past lines and falls back cleanly on error", async (t) => {
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: globalThis,
  });
  t.after(() => {
    clearMocks();
    if (prevWindow) Object.defineProperty(globalThis, "window", prevWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });

  const calls: Array<{ cmd: string; args: unknown }> = [];
  let failTimestampShot = false;
  mockIPC((cmd, args) => {
    calls.push({ cmd, args });
    if (cmd === "mpv_screenshot_data_url") {
      const payload = args as { atSec?: number } | undefined;
      if (failTimestampShot && payload?.atSec !== undefined) {
        throw new Error("helper failed");
      }
      return "data:image/jpeg;base64,ZmFrZQ==";
    }
    if (cmd === "anki_connect") {
      const { action } = args as { action: string };
      if (action === "canAddNotes") return [true];
      if (action === "storeMediaFile") return "harbor_shot.jpg";
      if (action === "addNote") return 42;
    }
    return null;
  });

  const ctx: MiningContext = {
    term: {
      headword: "学校",
      reading: "がっこう",
      furigana: [],
      glossary: [],
      frequencies: [],
      pitchAccents: [],
      forms: [],
      termTags: [],
      matchLen: 2,
    },
    sentence: "学校へ行く",
    matchStart: 0,
    matchLength: 2,
    title: "Test Show",
    subStartSec: 10,
    subEndSec: 14,
    subTiming: () => ({ subDelaySec: 1 }),
    mpvEngine: true,
    playbackPositionSec: 60,
  };

  const settings = {
    ...DEFAULT,
    ankiDeck: "Mining",
    ankiModel: "Basic",
    ankiFieldMap: { Front: "expression", Picture: "picture" } as typeof DEFAULT.ankiFieldMap,
  };

  const res = await addNoteFromLookup(settings, ctx);
  assert.equal(res.noteId, 42);
  assert.deepEqual(res.warnings, []);
  const shotCall = calls.find((c) => c.cmd === "mpv_screenshot_data_url");
  // subStartSec 10..14 with +1s delay -> playback 11..15 -> midpoint 13.
  assert.deepEqual(shotCall?.args, { atSec: 13 });

  // Fallback when timestamp screenshot throws.
  calls.length = 0;
  failTimestampShot = true;
  const warnings: string[] = [];
  const dataUrl = await captureAnkiScreenshot({ start: 10, end: 14 }, (w) => warnings.push(w), 60);
  assert.equal(dataUrl, "data:image/jpeg;base64,ZmFrZQ==");
  assert.equal(warnings.length, 1);
  assert.deepEqual(
    calls.map((c) => c.args),
    [{ atSec: 12 }, {}],
  );
});

test("WordSelection carries optional clipRange for past-line immersion mining", () => {
  const owner = {};
  setWordSelection(owner, {
    term: {
      headword: "食べる",
      reading: "たべる",
      furigana: [],
      glossary: [],
      frequencies: [],
      pitchAccents: [],
      forms: [],
      termTags: [],
      matchLen: 3,
    },
    sentence: "パンを食べる",
    matchStart: 3,
    matchLength: 3,
    clipRange: { start: 18.5, end: 21.0 },
  });
  assert.deepEqual(getWordSelection()?.clipRange, { start: 18.5, end: 21.0 });
  setWordSelection(owner, null);
  assert.equal(getWordSelection(), null);
});
