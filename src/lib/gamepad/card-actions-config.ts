export type ControllerContinueTapAction = "play" | "choose-source" | "open-details";
export type ControllerCardHoldAction =
  | "open-details"
  | "context-menu"
  | "choose-source"
  | "play"
  | "off";
export type ControllerCardSecondaryAction =
  | "context-menu"
  | "open-details"
  | "choose-source"
  | "play"
  | "remove"
  | "off";

export type CardActionKind = "play" | "choose-source" | "open-details" | "context-menu" | "remove";
export type CardActionTrigger = "tap" | "hold" | "secondary";
export type CardActionHostKind = "continue" | "media";
export type CardActionDetail = { action: CardActionKind; trigger: CardActionTrigger };

export const DEFAULT_CONTROLLER_CONTINUE_TAP_ACTION: ControllerContinueTapAction = "play";
export const DEFAULT_CONTROLLER_CARD_HOLD_ACTION: ControllerCardHoldAction = "open-details";
export const DEFAULT_CONTROLLER_CARD_SECONDARY_ACTION: ControllerCardSecondaryAction =
  "context-menu";

const CONTINUE_TAP_ACTIONS: ReadonlySet<string> = new Set([
  "play",
  "choose-source",
  "open-details",
]);
const CARD_HOLD_ACTIONS: ReadonlySet<string> = new Set([
  "open-details",
  "context-menu",
  "choose-source",
  "play",
  "off",
]);
const CARD_SECONDARY_ACTIONS: ReadonlySet<string> = new Set([
  "context-menu",
  "open-details",
  "choose-source",
  "play",
  "remove",
  "off",
]);

export function sanitizeControllerContinueTapAction(
  value: unknown,
): ControllerContinueTapAction {
  return typeof value === "string" && CONTINUE_TAP_ACTIONS.has(value)
    ? (value as ControllerContinueTapAction)
    : DEFAULT_CONTROLLER_CONTINUE_TAP_ACTION;
}

export function sanitizeControllerCardHoldAction(value: unknown): ControllerCardHoldAction {
  return typeof value === "string" && CARD_HOLD_ACTIONS.has(value)
    ? (value as ControllerCardHoldAction)
    : DEFAULT_CONTROLLER_CARD_HOLD_ACTION;
}

export function sanitizeControllerCardSecondaryAction(
  value: unknown,
): ControllerCardSecondaryAction {
  return typeof value === "string" && CARD_SECONDARY_ACTIONS.has(value)
    ? (value as ControllerCardSecondaryAction)
    : DEFAULT_CONTROLLER_CARD_SECONDARY_ACTION;
}
