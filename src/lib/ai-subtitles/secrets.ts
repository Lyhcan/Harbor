import {
  flushSecrets,
  getVaultSecret,
  isVaultAvailable,
  loadSecrets,
  setVaultSecret,
} from "@/lib/secret-store";
import type { AiSubtitlesProvider } from "./settings";

export const AI_SUBTITLES_SECRET_KEYS: Record<AiSubtitlesProvider, string> = {
  openrouter: "harbor.ai-subtitles.key.openrouter.v1",
  groq: "harbor.ai-subtitles.key.groq.v1",
  deepinfra: "harbor.ai-subtitles.key.deepinfra.v1",
  custom: "harbor.ai-subtitles.key.custom.v1",
};

export type AiSubtitlesKeyMap = Record<AiSubtitlesProvider, string>;

export const EMPTY_AI_SUBTITLES_KEYS: AiSubtitlesKeyMap = {
  openrouter: "",
  groq: "",
  deepinfra: "",
  custom: "",
};

export function aiSubtitlesSecretKeyFor(provider: AiSubtitlesProvider): string {
  return AI_SUBTITLES_SECRET_KEYS[provider];
}

export async function loadAiSubtitlesApiKeys(): Promise<AiSubtitlesKeyMap> {
  try {
    await loadSecrets();
  } catch {
    return { ...EMPTY_AI_SUBTITLES_KEYS };
  }
  if (!isVaultAvailable()) return { ...EMPTY_AI_SUBTITLES_KEYS };
  return {
    openrouter: getVaultSecret(AI_SUBTITLES_SECRET_KEYS.openrouter)?.trim() ?? "",
    groq: getVaultSecret(AI_SUBTITLES_SECRET_KEYS.groq)?.trim() ?? "",
    deepinfra: getVaultSecret(AI_SUBTITLES_SECRET_KEYS.deepinfra)?.trim() ?? "",
    custom: getVaultSecret(AI_SUBTITLES_SECRET_KEYS.custom)?.trim() ?? "",
  };
}

export function readAiSubtitlesApiKey(provider: AiSubtitlesProvider): string {
  return getVaultSecret(AI_SUBTITLES_SECRET_KEYS[provider])?.trim() ?? "";
}

export async function saveAiSubtitlesApiKey(
  provider: AiSubtitlesProvider,
  rawKey: string,
): Promise<void> {
  await loadSecrets();
  const trimmed = rawKey.trim();
  if (trimmed.length > 4096) {
    throw new Error("API key is too long.");
  }
  const ok = await setVaultSecret(AI_SUBTITLES_SECRET_KEYS[provider], trimmed || null);
  if (!ok) {
    throw new Error("Harbor's secure key vault is unavailable on this platform.");
  }
  await flushSecrets();
}
