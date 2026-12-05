import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import ts from "typescript";

const secretStoreFile = fileURLToPath(new URL("../src/lib/secret-store.ts", import.meta.url));

function createSecretStoreHarness(rustEnabled = true) {
  const writes: Array<Record<string, string>> = [];
  const disk: Record<string, string> = {};
  const localWrites: Array<[string, string]> = [];
  const originalWindow = globalThis.window;
  const originalStorage = globalThis.localStorage;

  globalThis.window = {
    setTimeout: () => 1,
    clearTimeout: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  } as unknown as Window & typeof globalThis;

  globalThis.localStorage = {
    length: 0,
    key: () => null,
    getItem: () => null,
    setItem: (k: string, v: string) => {
      localWrites.push([k, v]);
    },
    removeItem: () => {},
    clear: () => {},
  } as unknown as Storage;

  const compiled = ts.transpileModule(readFileSync(secretStoreFile, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;

  const mod = { exports: {} as Record<string, unknown> };
  const req = (name: string) => {
    if (name === "@tauri-apps/api/core") {
      return {
        invoke: async (cmd: string, args?: { content?: string }) => {
          if (!rustEnabled) throw new Error("not desktop");
          if (cmd === "secrets_read") return JSON.stringify(disk);
          if (cmd === "secrets_write" && args?.content) {
            const parsed = JSON.parse(args.content) as Record<string, string>;
            writes.push(parsed);
            for (const k of Object.keys(disk)) delete disk[k];
            Object.assign(disk, parsed);
          }
          return null;
        },
      };
    }
    if (name === "./active-profile-id") {
      return { profilesForSessionAdoption: () => ["default"] };
    }
    if (name === "./settings/secret-fields") {
      return { SETTINGS_SECRETS_PREFIX: "harbor.settings-secrets.v1" };
    }
    throw new Error(`Unexpected import: ${name}`);
  };
  new Function("require", "module", "exports", compiled)(req, mod, mod.exports);

  return {
    api: mod.exports as {
      loadSecrets: () => Promise<void>;
      isVaultAvailable: () => boolean;
      getVaultSecret: (k: string) => string | null;
      setVaultSecret: (k: string, v: string | null) => Promise<boolean>;
    },
    writes,
    disk,
    localWrites,
    restore: () => {
      globalThis.window = originalWindow;
      globalThis.localStorage = originalStorage;
    },
  };
}

test("all 4 AI subtitle provider keys are stored separately in secrets.json and never touch localStorage", async () => {
  const h = createSecretStoreHarness(true);
  try {
    await h.api.loadSecrets();
    assert.equal(h.api.isVaultAvailable(), true);

    assert.equal(await h.api.setVaultSecret("harbor.ai-subtitles.key.openrouter.v1", "sk-or-1"), true);
    assert.equal(await h.api.setVaultSecret("harbor.ai-subtitles.key.groq.v1", "gsk_2"), true);
    assert.equal(await h.api.setVaultSecret("harbor.ai-subtitles.key.deepinfra.v1", "di_3"), true);
    assert.equal(await h.api.setVaultSecret("harbor.ai-subtitles.key.custom.v1", "custom_4"), true);

    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.openrouter.v1"), "sk-or-1");
    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.groq.v1"), "gsk_2");
    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.deepinfra.v1"), "di_3");
    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.custom.v1"), "custom_4");

    // Updating Custom key leaves OpenRouter key untouched
    assert.equal(await h.api.setVaultSecret("harbor.ai-subtitles.key.custom.v1", "custom_updated"), true);
    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.openrouter.v1"), "sk-or-1");
    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.custom.v1"), "custom_updated");

    // Never wrote anything to localStorage
    assert.equal(h.localWrites.length, 0);
    assert.equal(h.disk["harbor.ai-subtitles.key.openrouter.v1"], "sk-or-1");
    assert.equal(h.disk["harbor.ai-subtitles.key.custom.v1"], "custom_updated");
  } finally {
    h.restore();
  }
});

test("vault-only helpers refuse to fall back to localStorage when secrets.json is unavailable", async () => {
  const h = createSecretStoreHarness(false);
  try {
    await h.api.loadSecrets();
    assert.equal(h.api.isVaultAvailable(), false);
    assert.equal(await h.api.setVaultSecret("harbor.ai-subtitles.key.openrouter.v1", "sk-or-nope"), false);
    assert.equal(h.api.getVaultSecret("harbor.ai-subtitles.key.openrouter.v1"), null);
    assert.equal(h.localWrites.length, 0);
  } finally {
    h.restore();
  }
});
