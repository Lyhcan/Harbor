import { useEffect } from "react";
import { showHarborError } from "./error-view";
import { GLOBAL_HOTKEY_EVENT, type GlobalHotkeyDetail } from "@/lib/gamepad/dispatch";
import { effectiveBinding, eventToBinding } from "@/lib/hotkeys";
import { useSettings } from "@/lib/settings";

export function DevErrorTrigger() {
  const { settings } = useSettings();
  const triggerKey = effectiveBinding("globalTestError", settings.hotkeys ?? {});
  useEffect(() => {
    const triggerError = () => {
      showHarborError({
        code: "404",
        title: "404",
        message:
          "We couldn't find what you were looking for. The wire got snipped: either the page moved, the addon's offline, or something glitched on our end.",
        detail: "Triggered manually from the test error shortcut",
      });
    };
    const onKey = (e: KeyboardEvent) => {
      if (triggerKey && eventToBinding(e) === triggerKey) {
        e.preventDefault();
        triggerError();
      }
    };
    const onPad = (ev: Event) => {
      const { id, repeat } = (ev as CustomEvent<GlobalHotkeyDetail>).detail;
      if (id === "globalTestError" && !repeat) triggerError();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(GLOBAL_HOTKEY_EVENT, onPad);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(GLOBAL_HOTKEY_EVENT, onPad);
    };
  }, [triggerKey]);
  return null;
}
