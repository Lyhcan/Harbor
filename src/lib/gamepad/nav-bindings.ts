import { PAD_BUTTONS } from "./bindings";
import type { NavAction } from "./mapping";
import type { GpButton } from "./protocol";

export type RemappableNavAction = "select" | "back" | "home" | "prevTab" | "nextTab" | "options";

/** Stored in `settings.controllerNavBindings`: action → GpButton or "" (unbound for optional actions). */
export type NavButtonOverrides = Partial<Record<RemappableNavAction, GpButton | "">>;

export type ResolvedNavBindings = {
  select: GpButton;
  back: GpButton;
  home: GpButton | "";
  prevTab: GpButton | "";
  nextTab: GpButton | "";
  options: GpButton | "";
};

export const PROTECTED_DPAD_BUTTONS: ReadonlySet<GpButton> = new Set([
  "dup",
  "ddown",
  "dleft",
  "dright",
]);

export const REQUIRED_NAV_ACTIONS: ReadonlySet<RemappableNavAction> = new Set(["select", "back"]);

export const REMAPPABLE_NAV_ACTIONS: readonly RemappableNavAction[] = [
  "select",
  "back",
  "home",
  "prevTab",
  "nextTab",
  "options",
];

export const DEFAULT_NAV_BINDINGS: Readonly<ResolvedNavBindings> = {
  select: "south",
  back: "east",
  home: "back",
  prevTab: "lb",
  nextTab: "rb",
  options: "north",
};

const VALID_BUTTONS = new Set<string>(PAD_BUTTONS);

function isAssignableNavButton(value: unknown): value is GpButton {
  return (
    typeof value === "string" &&
    VALID_BUTTONS.has(value) &&
    !PROTECTED_DPAD_BUTTONS.has(value as GpButton)
  );
}

/**
 * Sanitizes persisted navigation button overrides, guaranteeing `select` and
 * `back` always have distinct, non-empty, non-D-pad buttons.
 */
export function sanitizeControllerNavBindings(raw: unknown): NavButtonOverrides {
  if (!raw || typeof raw !== "object") return {};
  const input = raw as Record<string, unknown>;
  const resolved: ResolvedNavBindings = { ...DEFAULT_NAV_BINDINGS };

  // First apply required actions so they have priority over optional ones.
  if (isAssignableNavButton(input.select)) resolved.select = input.select;
  if (isAssignableNavButton(input.back)) resolved.back = input.back;

  if (resolved.select === resolved.back) {
    resolved.select = DEFAULT_NAV_BINDINGS.select;
    resolved.back =
      resolved.select === DEFAULT_NAV_BINDINGS.back
        ? DEFAULT_NAV_BINDINGS.select
        : DEFAULT_NAV_BINDINGS.back;
  }

  for (const action of ["home", "prevTab", "nextTab", "options"] as const) {
    const val = input[action];
    if (val === "") {
      resolved[action] = "";
    } else if (isAssignableNavButton(val)) {
      if (val !== resolved.select && val !== resolved.back) {
        resolved[action] = val;
      }
    }
    if (resolved[action] === resolved.select || resolved[action] === resolved.back) {
      resolved[action] = "";
    }
  }

  // Deduplicate optional actions against each other in declaration order.
  const used = new Set<GpButton>([resolved.select, resolved.back]);
  for (const action of ["home", "prevTab", "nextTab", "options"] as const) {
    const btn = resolved[action];
    if (!btn) continue;
    if (used.has(btn)) resolved[action] = "";
    else used.add(btn);
  }

  const out: NavButtonOverrides = {};
  for (const action of REMAPPABLE_NAV_ACTIONS) {
    if (resolved[action] !== DEFAULT_NAV_BINDINGS[action]) {
      out[action] = resolved[action];
    }
  }
  return out;
}

export function resolveNavBindings(overrides?: NavButtonOverrides): ResolvedNavBindings {
  const clean = sanitizeControllerNavBindings(overrides);
  return {
    select: (clean.select && isAssignableNavButton(clean.select)
      ? clean.select
      : DEFAULT_NAV_BINDINGS.select) as GpButton,
    back: (clean.back && isAssignableNavButton(clean.back)
      ? clean.back
      : DEFAULT_NAV_BINDINGS.back) as GpButton,
    home: clean.home !== undefined ? clean.home : DEFAULT_NAV_BINDINGS.home,
    prevTab: clean.prevTab !== undefined ? clean.prevTab : DEFAULT_NAV_BINDINGS.prevTab,
    nextTab: clean.nextTab !== undefined ? clean.nextTab : DEFAULT_NAV_BINDINGS.nextTab,
    options: clean.options !== undefined ? clean.options : DEFAULT_NAV_BINDINGS.options,
  };
}

export function resolveNavAction(
  button: GpButton,
  overrides?: NavButtonOverrides | ResolvedNavBindings,
): NavAction | null {
  if (button === "dup") return "up";
  if (button === "ddown") return "down";
  if (button === "dleft") return "left";
  if (button === "dright") return "right";

  const nav =
    overrides &&
    typeof overrides.select === "string" &&
    typeof overrides.back === "string" &&
    "home" in overrides &&
    "prevTab" in overrides &&
    "nextTab" in overrides &&
    "options" in overrides &&
    overrides.select !== "" &&
    overrides.back !== ""
      ? (overrides as ResolvedNavBindings)
      : resolveNavBindings(overrides as NavButtonOverrides | undefined);

  if (button === nav.select) return "select";
  if (button === nav.back) return "back";
  if (nav.home && button === nav.home) return "home";
  if (nav.prevTab && button === nav.prevTab) return "prevTab";
  if (nav.nextTab && button === nav.nextTab) return "nextTab";
  if (nav.options && button === nav.options) return "options";
  // Preserve Guide as secondary Home shortcut when not assigned elsewhere.
  if (button === "guide") return "home";
  return null;
}

export type RebindNavResult =
  | { ok: true; next: NavButtonOverrides; swappedWith?: RemappableNavAction }
  | { ok: false; reason: "dpad" | "reserved-required"; conflictAction?: "select" | "back" };

/**
 * Rebinds a navigation action to `button` with anti-lockout guards:
 * - D-pad is inviolable.
 * - `Select ↔ Back` performs an atomic swap.
 * - Optional actions cannot steal the button from `Select` or `Back`.
 */
export function rebindNavAction(
  overrides: NavButtonOverrides | undefined,
  action: RemappableNavAction,
  button: GpButton,
): RebindNavResult {
  if (PROTECTED_DPAD_BUTTONS.has(button)) {
    return { ok: false, reason: "dpad" };
  }
  const current = resolveNavBindings(overrides);
  if (current[action] === button) {
    return { ok: true, next: sanitizeControllerNavBindings(overrides) };
  }

  const holder = REMAPPABLE_NAV_ACTIONS.find((a) => a !== action && current[a] === button);
  if (!REQUIRED_NAV_ACTIONS.has(action) && (holder === "select" || holder === "back")) {
    return { ok: false, reason: "reserved-required", conflictAction: holder };
  }

  const updated: ResolvedNavBindings = { ...current };
  const previous = current[action];
  updated[action] = button;
  let swappedWith: RemappableNavAction | undefined;
  if (holder) {
    if (holder === "select" || holder === "back") {
      // Guard above guarantees `action` is also required, so `previous` is always a GpButton.
      updated[holder] = previous as GpButton;
    } else {
      updated[holder] = previous;
    }
    swappedWith = holder;
  }

  const out: NavButtonOverrides = {};
  for (const key of REMAPPABLE_NAV_ACTIONS) {
    if (updated[key] !== DEFAULT_NAV_BINDINGS[key]) {
      out[key] = updated[key];
    }
  }
  return { ok: true, next: sanitizeControllerNavBindings(out), swappedWith };
}

export function clearNavAction(
  overrides: NavButtonOverrides | undefined,
  action: RemappableNavAction,
): NavButtonOverrides {
  if (action === "select" || action === "back") {
    return sanitizeControllerNavBindings(overrides);
  }
  const current = resolveNavBindings(overrides);
  current[action] = "";
  const out: NavButtonOverrides = {};
  for (const key of REMAPPABLE_NAV_ACTIONS) {
    if (current[key] !== DEFAULT_NAV_BINDINGS[key]) {
      out[key] = current[key];
    }
  }
  return sanitizeControllerNavBindings(out);
}

export function resetNavAction(
  overrides: NavButtonOverrides | undefined,
  action: RemappableNavAction,
): NavButtonOverrides {
  const defBtn = DEFAULT_NAV_BINDINGS[action] as GpButton;
  const result = rebindNavAction(overrides, action, defBtn);
  if (result.ok) return result.next;
  return sanitizeControllerNavBindings(overrides);
}

export function countNavOverrides(overrides?: NavButtonOverrides): number {
  const clean = sanitizeControllerNavBindings(overrides);
  return Object.keys(clean).length;
}

export function isBrowseChordProtectedByNav(
  chord: string,
  overrides?: NavButtonOverrides,
): { protected: true; reason: "dpad" | "select" | "back" } | { protected: false } {
  if (!chord || chord.includes("+")) return { protected: false };
  const btn = chord as GpButton;
  if (PROTECTED_DPAD_BUTTONS.has(btn)) return { protected: true, reason: "dpad" };
  const nav = resolveNavBindings(overrides);
  if (btn === nav.select) return { protected: true, reason: "select" };
  if (btn === nav.back) return { protected: true, reason: "back" };
  return { protected: false };
}

/**
 * True when `west` (X / Square) is serving as `Select` or `Back`, so secondary
 * card actions and context-menu triggers on `west` must yield to navigation.
 */
export function isSecondaryWestReservedByNav(
  overrides?: NavButtonOverrides | ResolvedNavBindings,
): boolean {
  const nav =
    overrides &&
    typeof overrides.select === "string" &&
    typeof overrides.back === "string" &&
    overrides.select !== "" &&
    overrides.back !== ""
      ? (overrides as ResolvedNavBindings)
      : resolveNavBindings(overrides as NavButtonOverrides | undefined);
  return nav.select === "west" || nav.back === "west";
}
