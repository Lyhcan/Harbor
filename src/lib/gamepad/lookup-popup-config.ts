export type ControllerLookupPopupBackAction = "close-popup-hold-exit" | "exit-immediately";
export type ControllerLookupPopupQuickAction = "audio" | "anki" | "ai" | "off";

export const DEFAULT_CONTROLLER_LOOKUP_POPUP_BACK_ACTION: ControllerLookupPopupBackAction =
  "close-popup-hold-exit";
export const DEFAULT_CONTROLLER_LOOKUP_POPUP_QUICK_ACTION: ControllerLookupPopupQuickAction =
  "audio";

const BACK_ACTIONS: ReadonlySet<string> = new Set([
  "close-popup-hold-exit",
  "exit-immediately",
]);

const QUICK_ACTIONS: ReadonlySet<string> = new Set(["audio", "anki", "ai", "off"]);

export function sanitizeControllerLookupPopupBackAction(
  value: unknown,
): ControllerLookupPopupBackAction {
  return typeof value === "string" && BACK_ACTIONS.has(value)
    ? (value as ControllerLookupPopupBackAction)
    : DEFAULT_CONTROLLER_LOOKUP_POPUP_BACK_ACTION;
}

export function sanitizeControllerLookupPopupQuickAction(
  value: unknown,
): ControllerLookupPopupQuickAction {
  return typeof value === "string" && QUICK_ACTIONS.has(value)
    ? (value as ControllerLookupPopupQuickAction)
    : DEFAULT_CONTROLLER_LOOKUP_POPUP_QUICK_ACTION;
}
