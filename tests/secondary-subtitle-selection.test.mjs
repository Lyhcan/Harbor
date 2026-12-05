import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import * as formats from "../src/lib/player/sub-format.ts";
import { pickBestTrack } from "../src/lib/subtitles/language.ts";

const source = readFileSync(
  new URL("../src/views/player/hooks/use-secondary-sub.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function select(choice, tracks, lang = "en") {
  const effects = [],
    picked = [];
  const dependencies = {
    react: { useEffect: (effect) => effects.push(effect), useRef: (current) => ({ current }) },
    "@/lib/player/secondary-sub": {
      clearSecondarySubChoice() {},
      resetSecondarySub() {
        return false;
      },
      useSecondarySubState: () => ({ choice, revision: 0 }),
    },
    "@/lib/player/sub-format": formats,
    "@/lib/player/sub-style": { applySecondarySubNative: async () => {} },
    "@/lib/player/subs-hidden": { useSubsHidden: () => false },
    "@/lib/subtitles/language": { pickBestTrack },
  };
  const module = { exports: {} };
  new Function("require", "module", "exports", compiled)(
    (id) => {
      assert.ok(id in dependencies, `Unexpected dependency ${id}`);
      return dependencies[id];
    },
    module,
    module.exports,
  );
  module.exports.useSecondarySub({
    bridgeRef: { current: { setSecondarySubtitleTrack: (id) => picked.push(id) } },
    snap: { subtitleTracks: tracks },
    sourceUrl: "fixture.mkv",
    lang,
  });
  effects.forEach((effect) => effect());
  return picked;
}

const track = (id, codec, extra = {}) => ({
  id,
  codec,
  lang: "en",
  label: id,
  kind: "subtitle",
  ...extra,
});
const primary = track("primary", "subrip", { selected: true });

test("automatic secondary selection skips the preferred bitmap and uses matching text", () => {
  assert.deepEqual(
    select("auto", [
      primary,
      track("bitmap", "hdmv_pgs_subtitle", { default: true }),
      track("text", "subrip"),
    ]),
    ["text"],
  );
});

test("bitmap-only language does not issue an unusable second-subtitle command", () => {
  assert.deepEqual(select("auto", [primary, track("bitmap", "dvd_subtitle")]), []);
});

test("explicit image selection is rejected and an existing image secondary is cleared", () => {
  const bitmap = track("bitmap", "hdmv_pgs_subtitle");
  assert.deepEqual(select("bitmap", [primary, bitmap]), []);
  assert.deepEqual(select("bitmap", [primary, { ...bitmap, secondary: true }]), [null]);
});

test("explicit text selection remains available without duplicating the primary", () => {
  assert.deepEqual(select("text", [primary, track("text", "ass")]), ["text"]);
  assert.deepEqual(select("primary", [primary, track("text", "subrip")]), []);
});

test("turning secondary subtitles off clears a previously selected track", () => {
  assert.deepEqual(select(null, [primary, track("text", "subrip", { secondary: true })]), [null]);
});

test("known bitmap formats are excluded while text and unknown tracks remain eligible", () => {
  for (const codec of [
    "PGS",
    "HDMV_PGS_SUBTITLE",
    "DVD_SUBTITLE",
    "DVB_SUBTITLE",
    "VOBSUB",
    "XSUB",
  ]) {
    assert.equal(formats.canBeSecondarySub(track("bitmap", codec)), false, codec);
  }
  for (const codec of ["SUBRIP", "WEBVTT", "ASS", "SSA", "MOV_TEXT", undefined]) {
    assert.equal(formats.canBeSecondarySub(track("text", codec)), true, codec);
  }
  assert.equal(formats.canBeSecondarySub(null), false);
});

function createSecondarySubHarness() {
  const storeSource = readFileSync(
    new URL("../src/lib/player/secondary-sub.ts", import.meta.url),
    "utf8",
  );
  const storeCompiled = ts.transpileModule(storeSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  let dirty = false;
  let unsubStore = null;
  let subscribed = false;
  const storeModule = { exports: {} };
  new Function("require", "module", "exports", storeCompiled)(
    (id) => {
      assert.equal(id, "react");
      return {
        useSyncExternalStore(subscribe, getSnapshot) {
          if (!subscribed) {
            subscribed = true;
            unsubStore = subscribe(() => {
              dirty = true;
            });
          }
          return getSnapshot();
        },
      };
    },
    storeModule,
    storeModule.exports,
  );
  const secondarySubStore = storeModule.exports;

  const refs = [];
  const effects = [];
  let refIndex = 0;
  let effectIndex = 0;
  let pending = [];

  const hookModule = { exports: {} };
  const dependencies = {
    react: {
      useRef(value) {
        return (refs[refIndex++] ??= { current: value });
      },
      useEffect(run, deps) {
        const index = effectIndex++;
        const previous = effects[index];
        if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) {
          pending.push(() => {
            previous?.cleanup?.();
            effects[index] = { deps, cleanup: run() };
          });
        }
      },
    },
    "@/lib/player/secondary-sub": secondarySubStore,
    "@/lib/player/sub-format": formats,
    "@/lib/subtitles/language": { pickBestTrack },
    "@/lib/player/subs-hidden": { useSubsHidden: () => false },
    "@/lib/player/sub-style": {
      applySecondarySubNative: async () => {},
      applySecondarySubPos: async () => {},
    },
  };
  new Function("require", "module", "exports", compiled)(
    (id) => {
      assert.ok(id in dependencies, `Unexpected dependency ${id}`);
      return dependencies[id];
    },
    hookModule,
    hookModule.exports,
  );

  const picked = [];
  let currentProps = {
    bridgeRef: { current: { setSecondarySubtitleTrack: (id) => picked.push(id) } },
    snap: { mediaRevision: 1, subtitleTracks: [] },
    sourceUrl: "fixture.mkv",
    lang: "",
    nativeReady: false,
    nativeRender: false,
    bridgeKey: "mpv|1",
    placement: "top",
    marginY: 4,
    liftPct: 0,
  };

  function runSingleRender() {
    refIndex = 0;
    effectIndex = 0;
    pending = [];
    hookModule.exports.useSecondarySub(currentProps);
    const toRun = pending;
    pending = [];
    toRun.forEach((fn) => fn());
  }

  function render(changes = {}) {
    currentProps = { ...currentProps, ...changes };
    let count = 0;
    do {
      dirty = false;
      runSingleRender();
      count += 1;
      assert.ok(count <= 20, "useSecondarySub entered an infinite re-render loop");
    } while (dirty);
  }

  function flushStore() {
    if (dirty) render();
  }

  function unmount() {
    effects.forEach((effect) => effect?.cleanup?.());
    unsubStore?.();
  }

  return {
    store: secondarySubStore,
    picked,
    render,
    flushStore,
    unmount,
  };
}

test("secondary-sub store keeps stable reference, increments revision on repeat clicks, and preserves revision on clear/reset", () => {
  let snapshot = null;
  let notifications = 0;
  const storeSource = readFileSync(
    new URL("../src/lib/player/secondary-sub.ts", import.meta.url),
    "utf8",
  );
  const storeCompiled = ts.transpileModule(storeSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const storeModule = { exports: {} };
  let unsub = null;
  new Function("require", "module", "exports", storeCompiled)(
    () => ({
      useSyncExternalStore(subscribe, getSnapshot) {
        if (!unsub) {
          unsub = subscribe(() => {
            notifications += 1;
          });
        }
        snapshot = getSnapshot();
        return snapshot;
      },
    }),
    storeModule,
    storeModule.exports,
  );
  const store = storeModule.exports;

  const first = store.useSecondarySubState();
  const second = store.useSecondarySubState();
  assert.strictEqual(first, second, "unchanged snapshot must keep referential identity");
  assert.deepEqual(first, { choice: "auto", revision: 0 });

  store.setSecondarySub(null);
  const afterFirstOff = store.useSecondarySubState();
  assert.deepEqual(afterFirstOff, { choice: null, revision: 1 });

  store.setSecondarySub(null);
  const afterSecondOff = store.useSecondarySubState();
  assert.deepEqual(afterSecondOff, { choice: null, revision: 2 });
  assert.equal(notifications, 2);

  store.setSecondarySub("es");
  assert.deepEqual(store.useSecondarySubState(), { choice: "es", revision: 3 });

  store.clearSecondarySubChoice();
  assert.deepEqual(store.useSecondarySubState(), { choice: null, revision: 3 });

  assert.equal(store.resetSecondarySub(), true);
  assert.deepEqual(store.useSecondarySubState(), { choice: "auto", revision: 3 });
  assert.equal(store.resetSecondarySub(), false);
  unsub?.();
});

test("clicking 2ND or X to turn off unlocks on the first click when appliedRef was already null and mpv has an active secondary track", () => {
  const h = createSecondarySubHarness();
  const initialTracks = [
    track("en", "subrip", { selected: true }),
    track("es", "subrip", { lang: "es" }),
  ];
  h.render({ lang: "", snap: { mediaRevision: 1, subtitleTracks: initialTracks } });
  assert.deepEqual(h.picked, []);

  // Simulate an external IPC secondary subtitle activation while Second subtitle language is Off.
  const externallyEnabled = [
    track("en", "subrip", { selected: true }),
    track("es", "subrip", { lang: "es", secondary: true }),
  ];
  h.render({ snap: { mediaRevision: 1, subtitleTracks: externallyEnabled } });
  assert.deepEqual(h.picked, [], "must not fight external IPC activation before a user click");

  // User clicks X / 2ND to turn off (setSecondarySub(null)): must send null on the 1st click.
  h.store.setSecondarySub(null);
  h.flushStore();
  assert.deepEqual(h.picked, [null]);

  // If mpv has not cleared secondary yet (or failed asynchronously), do not loop retries.
  h.render({ snap: { mediaRevision: 1, subtitleTracks: externallyEnabled } });
  assert.deepEqual(h.picked, [null]);

  // Another explicit click on X / 2ND retries once more.
  h.store.setSecondarySub(null);
  h.flushStore();
  assert.deepEqual(h.picked, [null, null]);
  h.unmount();
});

test("promoting a manually chosen 2ND track to primary clears choice so it never reactivates as a ghost", () => {
  const h = createSecondarySubHarness();
  const enPrimary = [
    track("en", "subrip", { selected: true }),
    track("es", "subrip", { lang: "es" }),
    track("fr", "subrip", { lang: "fr" }),
  ];
  h.render({ lang: "", snap: { mediaRevision: 1, subtitleTracks: enPrimary } });

  h.store.setSecondarySub("es");
  h.flushStore();
  assert.deepEqual(h.picked, ["es"]);

  // User promotes "es" to primary.
  h.render({
    snap: {
      mediaRevision: 1,
      subtitleTracks: [
        track("en", "subrip"),
        track("es", "subrip", { selected: true, secondary: true }),
        track("fr", "subrip", { lang: "fr" }),
      ],
    },
  });
  assert.deepEqual(h.picked, ["es", null]);
  assert.equal(h.store.useSecondarySubState().choice, null);

  // Switching primary to "fr" or Off must NOT bring "es" back as 2ND.
  h.render({
    snap: {
      mediaRevision: 1,
      subtitleTracks: [
        track("en", "subrip"),
        track("es", "subrip"),
        track("fr", "subrip", { lang: "fr", selected: true }),
      ],
    },
  });
  h.render({
    snap: {
      mediaRevision: 1,
      subtitleTracks: [
        track("en", "subrip"),
        track("es", "subrip"),
        track("fr", "subrip", { lang: "fr" }),
      ],
    },
  });
  assert.deepEqual(h.picked, ["es", null]);
  h.unmount();
});

test("secondary-sub resets on player unmount and on same-URL reload (mediaRevision change)", () => {
  const h = createSecondarySubHarness();
  const tracksList = [
    track("en", "subrip", { selected: true }),
    track("es", "subrip", { lang: "es" }),
  ];
  h.render({ lang: "", snap: { mediaRevision: 1, subtitleTracks: tracksList } });

  h.store.setSecondarySub("es");
  h.flushStore();
  assert.deepEqual(h.picked, ["es"]);
  assert.equal(h.store.useSecondarySubState().choice, "es");

  // Normal track-list updates on the same mediaRevision must keep manual choice.
  h.render({
    snap: {
      mediaRevision: 1,
      subtitleTracks: [
        track("en", "subrip", { selected: true }),
        track("es", "subrip", { lang: "es", secondary: true }),
      ],
    },
  });
  assert.equal(h.store.useSecondarySubState().choice, "es");

  // Reload source on the same URL increments mediaRevision -> resets choice to "auto" and clears 2ND.
  h.render({
    snap: {
      mediaRevision: 2,
      subtitleTracks: [
        track("en", "subrip", { selected: true }),
        track("es", "subrip", { lang: "es", secondary: true }),
      ],
    },
  });
  assert.equal(h.store.useSecondarySubState().choice, "auto");
  assert.deepEqual(h.picked, ["es", null]);

  // Set again and unmount -> resets to "auto".
  h.store.setSecondarySub("es");
  h.flushStore();
  assert.equal(h.store.useSecondarySubState().choice, "es");
  h.unmount();
  assert.equal(h.store.useSecondarySubState().choice, "auto");
});
