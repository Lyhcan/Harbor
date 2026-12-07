import { useState } from "react";
import { Gamepad2, RotateCcw, X } from "../icons";
import { formatPadButton } from "@/lib/gamepad/bindings";
import type { Layout } from "@/lib/gamepad/layout";
import {
  DEFAULT_NAV_BINDINGS,
  REMAPPABLE_NAV_ACTIONS,
  REQUIRED_NAV_ACTIONS,
  clearNavAction,
  rebindNavAction,
  resetNavAction,
  resolveNavBindings,
  type RemappableNavAction,
} from "@/lib/gamepad/nav-bindings";
import type { GpButton } from "@/lib/gamepad/protocol";
import { usePadCapture } from "@/lib/gamepad/use-pad-capture";
import { useT } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { SettingRow } from "../kit";
import { ROW_DESC, Section } from "../shared";

const BADGE =
  "inline-flex h-[22px] shrink-0 items-center rounded-[6px] px-2 text-[13px] font-bold uppercase leading-[17px] tracking-[0.72px]";

const QUIET_ACTION =
  "flex h-11 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[15.5px] font-semibold text-ink-subtle transition-colors hover:bg-elevated hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const BINDING_CHIP =
  "flex h-11 min-w-[128px] shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] border border-edge-soft bg-elevated px-4 text-[15.5px] font-semibold text-ink-muted";

const BINDING_BUTTON =
  "harbor-press-pop flex h-11 min-w-[128px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border border-edge-soft bg-elevated px-4 text-[15.5px] font-semibold text-ink transition-colors hover:border-edge hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const BINDING_CAPTURING =
  "flex h-11 min-w-[152px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border border-accent bg-accent-soft px-4 text-[15.5px] font-semibold text-accent";

const NAV_META: Record<
  RemappableNavAction,
  { label: string; desc: string }
> = {
  select: {
    label: "Select",
    desc: "Activate the focused item or open the on-screen keyboard on text fields. Cannot be left empty.",
  },
  back: {
    label: "Back",
    desc: "Close menus and overlays, or return to the navigation bar. Cannot be left empty.",
  },
  home: {
    label: "Home / Top",
    desc: "Jump back to Home while browsing. Guide stays available as a secondary shortcut.",
  },
  prevTab: {
    label: "Previous tab",
    desc: "Switch to the previous tab or page section where supported.",
  },
  nextTab: {
    label: "Next tab",
    desc: "Switch to the next tab or page section where supported.",
  },
  options: {
    label: "Context menu / Options",
    desc: "Open context options for the focused item while browsing.",
  },
};

export function NavButtonsSection({ layout }: { layout: Layout }) {
  const t = useT();
  const { settings, update } = useSettings();
  const overrides = settings.controllerNavBindings ?? {};
  const resolved = resolveNavBindings(overrides);
  const [capturing, setCapturing] = useState<RemappableNavAction | null>(null);
  const [notice, setNotice] = useState<{
    action: RemappableNavAction;
    message: string;
    tone: "warn" | "info";
  } | null>(null);

  usePadCapture(
    capturing != null,
    (chord) => {
      const target = capturing;
      setCapturing(null);
      if (!target) return;
      const btn = chord as GpButton;
      const result = rebindNavAction(overrides, target, btn);
      if (!result.ok) {
        if (result.reason === "dpad") {
          setNotice({
            action: target,
            tone: "warn",
            message: t("The D-pad is reserved for moving focus and cannot be reassigned."),
          });
        } else {
          const requiredLabel = t(NAV_META[result.conflictAction ?? "select"].label);
          setNotice({
            action: target,
            tone: "warn",
            message: t(
              "{key} is currently bound to {action}. Rebind {action} first so Select and Back always stay assigned.",
              {
                key: formatPadButton(btn, layout),
                action: requiredLabel,
              },
            ),
          });
        }
        return;
      }
      update({ controllerNavBindings: result.next });
      if (result.swappedWith) {
        setNotice({
          action: target,
          tone: "info",
          message: t("Swapped buttons with {action} so both actions stay bound.", {
            action: t(NAV_META[result.swappedWith].label),
          }),
        });
      } else {
        setNotice(null);
      }
    },
    {
      allowChords: false,
      onCancel: () => setCapturing(null),
    },
  );

  return (
    <Section
      title={t("Navigation buttons")}
      subtitle={t(
        "Remap the base buttons used to navigate Harbor. The D-pad always moves focus, and Select and Back can never be left unbound (rebinding one to the other swaps them automatically).",
      )}
    >
      <SettingRow
        label={t("Move focus")}
        desc={t("Always assigned to the D-pad so focus navigation can never be locked out.")}
      >
        <span className={BINDING_CHIP}>D-pad · {t("Fixed")}</span>
      </SettingRow>

      {REMAPPABLE_NAV_ACTIONS.map((action) => {
        const meta = NAV_META[action];
        const current = resolved[action];
        const isRequired = REQUIRED_NAV_ACTIONS.has(action);
        const isCustom = current !== DEFAULT_NAV_BINDINGS[action];
        const isCapturing = capturing === action;
        const rowNotice = notice?.action === action ? notice : null;

        return (
          <SettingRow
            key={action}
            label={
              <span className="inline-flex min-w-0 flex-wrap items-center gap-2">
                <span className="min-w-0">{t(meta.label)}</span>
                {isCustom && !isCapturing && (
                  <span className={`${BADGE} bg-accent-soft text-accent`}>{t("Custom")}</span>
                )}
              </span>
            }
            desc={t(meta.desc)}
            warn={rowNotice?.tone === "warn" ? rowNotice.message : undefined}
          >
            {rowNotice?.tone === "info" && !isCapturing && (
              <span className={`max-w-[34ch] text-end ${ROW_DESC}`}>{rowNotice.message}</span>
            )}
            {isCapturing && (
              <button
                type="button"
                onClick={() => {
                  setCapturing(null);
                  setNotice(null);
                }}
                className={QUIET_ACTION}
              >
                {t("Cancel")}
              </button>
            )}
            {isCustom && !isCapturing && (
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  update({ controllerNavBindings: resetNavAction(overrides, action) });
                }}
                className={QUIET_ACTION}
              >
                <RotateCcw size={17} strokeWidth={2.2} />
                {t("Default")}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setCapturing(action);
              }}
              aria-label={t("Change the controller button for {name}", { name: t(meta.label) })}
              className={isCapturing ? BINDING_CAPTURING : BINDING_BUTTON}
            >
              <Gamepad2 size={17} strokeWidth={2.2} />
              {isCapturing ? (
                t("Press a button…")
              ) : current ? (
                formatPadButton(current, layout)
              ) : (
                <span className="text-ink-subtle">{t("Not set")}</span>
              )}
            </button>
            {!isRequired && current && !isCapturing && (
              <button
                type="button"
                onClick={() => {
                  setNotice(null);
                  update({ controllerNavBindings: clearNavAction(overrides, action) });
                }}
                aria-label={t("Clear the controller button for {name}", { name: t(meta.label) })}
                title={t("Clear")}
                className={QUIET_ACTION}
              >
                <X size={17} strokeWidth={2.2} />
              </button>
            )}
          </SettingRow>
        );
      })}
    </Section>
  );
}
