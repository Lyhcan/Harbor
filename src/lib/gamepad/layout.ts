export type Layout = "xbox" | "ps" | "nintendo";

const SONY = /dualsense|dualshock|playstation|\bps[2-5]\b|vendor:\s*0*54c|\bsony\b/i;
const NINTENDO = /nintendo|pro controller|joy-con|joycon|switch|vendor:\s*0*57e|\b057e\b/i;

export function detectLayout(names: readonly string[]): Layout | null {
  for (const name of names) if (SONY.test(name)) return "ps";
  for (const name of names) if (NINTENDO.test(name)) return "nintendo";
  return names.length > 0 ? "xbox" : null;
}

export function formatModifierList(layout: Layout): string {
  if (layout === "ps") return "L1, R1, L2 or R2";
  if (layout === "nintendo") return "L, R, ZL or ZR";
  return "LB, RB, LT or RT";
}
