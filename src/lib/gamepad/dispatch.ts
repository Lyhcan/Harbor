import { HOTKEY_MAP, type HotkeyId } from "@/lib/hotkeys";

// How a controller button reaches the action it is bound to. Every scope
// (Player, Global, Manga) dispatches directly by HotkeyId so remapping or
// clearing keyboard shortcuts never breaks controller bindings.

export const PLAYER_HOTKEY_EVENT = "harbor:player-hotkey";
export const GLOBAL_HOTKEY_EVENT = "harbor:global-hotkey";
export const MANGA_HOTKEY_EVENT = "harbor:manga-hotkey";

export type PlayerHotkeyDetail = { id: HotkeyId; repeat: boolean };
export type GlobalHotkeyDetail = { id: HotkeyId; repeat: boolean };
export type MangaHotkeyDetail = { id: HotkeyId; repeat: boolean };

export function runPadAction(id: HotkeyId, repeat = false): void {
  const def = HOTKEY_MAP[id];
  if (!def) return;
  if (def.scope === "Player") {
    window.dispatchEvent(
      new CustomEvent<PlayerHotkeyDetail>(PLAYER_HOTKEY_EVENT, { detail: { id, repeat } }),
    );
    return;
  }
  if (def.scope === "Manga") {
    window.dispatchEvent(
      new CustomEvent<MangaHotkeyDetail>(MANGA_HOTKEY_EVENT, { detail: { id, repeat } }),
    );
    return;
  }
  if (def.scope === "Global") {
    window.dispatchEvent(
      new CustomEvent<GlobalHotkeyDetail>(GLOBAL_HOTKEY_EVENT, { detail: { id, repeat } }),
    );
  }
}
