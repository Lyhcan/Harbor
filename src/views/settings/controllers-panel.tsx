import { useState } from "react";
import { useSubTabs } from "./sub-tabs";
import { fillStyle, SliderReset } from "@/components/slider";
import { DEFAULT } from "@/lib/settings/defaults";
import { Gamepad2, RotateCcw } from "./icons";
import { HOTKEYS, digitGroup } from "@/lib/hotkeys";
import { useSettings } from "@/lib/settings";
import { useT } from "@/lib/i18n";
import { useGamepads } from "@/lib/gamepad/store";
import { formatPadButton, padCustomized } from "@/lib/gamepad/bindings";
import { detectLayout, type Layout } from "@/lib/gamepad/layout";
import {
  countNavOverrides,
  isSecondaryWestReservedByNav,
  resolveNavBindings,
} from "@/lib/gamepad/nav-bindings";
import {
  type ControllerCardHoldAction,
  type ControllerCardSecondaryAction,
  type ControllerContinueTapAction,
  sanitizeControllerCardHoldAction,
  sanitizeControllerCardSecondaryAction,
  sanitizeControllerContinueTapAction,
} from "@/lib/gamepad/card-actions";
import {
  CONTROLLER_DEADZONE_MAX,
  CONTROLLER_DEADZONE_MIN,
  CONTROLLER_SCROLL_CURVE_MAX,
  CONTROLLER_SCROLL_CURVE_MIN,
  CONTROLLER_SCROLL_SPEED_MAX,
  CONTROLLER_SCROLL_SPEED_MIN,
  type ControllerStickRole,
} from "@/lib/gamepad/sticks";
import {
  DEFAULT_FOCUS_OUTLINE_THICKNESS,
  FOCUS_OUTLINE_THICKNESS_MAX,
  FOCUS_OUTLINE_THICKNESS_MIN,
  isLightSurface,
  resolveFocusPalette,
  sanitizeFocusOutlineColor,
  sanitizeFocusOutlineStyle,
  sanitizeFocusOutlineThickness,
  type FocusOutlineColor,
  type FocusOutlineStyle,
} from "@/lib/gamepad/focus-ring";
import { ROW_DESC, Section, Segmented, ToggleRow } from "./shared";
import { ModalButton, SettingRow, SettingsModal } from "./kit";
import { usePageActions } from "./page-actions";
import { ControllerPreview } from "./controllers-panel/controller-preview";
import { ControllerShortcutsSection } from "./controllers-panel/controller-shortcuts-section";
import { CursorSection } from "./controllers-panel/cursor-section";
import { NavButtonsSection } from "./controllers-panel/nav-buttons-section";

type Tab = "setup" | "mapping" | "shortcuts";

const CONTROLLER_KEYBOARD_SIZE_MIN = 60;
const CONTROLLER_KEYBOARD_SIZE_MAX = 140;
const CONTROLLER_KEYBOARD_SIZE_STEP = 5;

const STICK_ROLE_OPTIONS: ReadonlyArray<{ value: ControllerStickRole; label: string }> = [
  { value: "scroll", label: "Scroll" },
  { value: "navigate", label: "Move focus" },
  { value: "cursor", label: "Cursor" },
  { value: "off", label: "Off" },
];

const FOCUS_STYLE_OPTIONS: ReadonlyArray<{ value: FocusOutlineStyle; label: string }> = [
  { value: "double", label: "Double" },
  { value: "ring", label: "Ring" },
  { value: "glow", label: "Glow" },
];

const FOCUS_COLOR_OPTIONS: ReadonlyArray<{ value: FocusOutlineColor; label: string }> = [
  { value: "accent", label: "Theme accent" },
  { value: "high-contrast", label: "High contrast" },
];

const CONTINUE_TAP_OPTIONS: ReadonlyArray<{
  value: ControllerContinueTapAction;
  label: string;
}> = [
  { value: "play", label: "Play" },
  { value: "choose-source", label: "Choose source" },
  { value: "open-details", label: "Open details" },
];

const CARD_HOLD_OPTIONS: ReadonlyArray<{ value: ControllerCardHoldAction; label: string }> = [
  { value: "open-details", label: "Open details" },
  { value: "context-menu", label: "Context menu" },
  { value: "choose-source", label: "Choose source" },
  { value: "play", label: "Play" },
  { value: "off", label: "Off" },
];

const CARD_SECONDARY_OPTIONS: ReadonlyArray<{
  value: ControllerCardSecondaryAction;
  label: string;
}> = [
  { value: "context-menu", label: "Context menu" },
  { value: "open-details", label: "Open details" },
  { value: "choose-source", label: "Choose source" },
  { value: "play", label: "Play" },
  { value: "remove", label: "Remove" },
  { value: "off", label: "Off" },
];

export function ControllersPanel() {
  const [tab, setTab] = useState<Tab>("setup");
  const [resetKind, setResetKind] = useState<"nav" | "shortcuts" | null>(null);
  const t = useT();
  const { settings, update } = useSettings();
  const gamepads = useGamepads();
  const enabled = settings.controllerSupportEnabled;
  const layout: Layout = detectLayout(gamepads.map((p) => p.name)) ?? "xbox";
  const pad = settings.gamepadHotkeys ?? {};
  const nav = resolveNavBindings(settings.controllerNavBindings);
  const navOverrideCount = countNavOverrides(settings.controllerNavBindings);
  const customizedPadActions = HOTKEYS.filter(
    (h) => !digitGroup(h.id) && padCustomized(pad, h.id),
  ).length;
  const padOverrideCount =
    customizedPadActions > 0 ? customizedPadActions : Object.keys(pad).length > 0 ? 1 : 0;

  usePageActions(
    tab === "mapping" && navOverrideCount > 0
      ? [
          {
            id: "controllers-reset-nav",
            label: t("Reset navigation buttons"),
            tone: "danger",
            onSelect: () => setResetKind("nav"),
            icon: <RotateCcw size={18} strokeWidth={2.2} />,
          },
        ]
      : tab === "shortcuts" && padOverrideCount > 0
        ? [
            {
              id: "controllers-reset-shortcuts",
              label: t("Reset controller shortcuts ({n})", { n: padOverrideCount }),
              tone: "danger",
              onSelect: () => setResetKind("shortcuts"),
              icon: <RotateCcw size={18} strokeWidth={2.2} />,
            },
          ]
        : [],
    (tab === "mapping" && navOverrideCount > 0) || (tab === "shortcuts" && padOverrideCount > 0)
      ? "Resetting cannot be undone."
      : undefined,
  );

  useSubTabs(
    [
      { id: "setup", label: t("Setup") },
      { id: "mapping", label: t("Buttons & sticks"), count: navOverrideCount },
      { id: "shortcuts", label: t("Controller shortcuts"), count: padOverrideCount },
    ],
    tab,
    (id) => setTab(id as Tab),
  );

  const selectButtonLabel = formatPadButton(nav.select, layout);
  const westButtonLabel = formatPadButton("west", layout);
  const westReserved = isSecondaryWestReservedByNav(nav);

  return (
    <div key={tab} className="harbor-cascade flex flex-col gap-10">
      <SettingsModal
        open={resetKind !== null}
        onClose={() => setResetKind(null)}
        title={
          resetKind === "nav"
            ? t("Reset navigation buttons?")
            : t("Reset controller shortcuts?")
        }
        sub={
          resetKind === "nav"
            ? t("Select, Back, Home, tabs, and Options return to their defaults.")
            : t("Your {n} custom controller shortcuts will return to their defaults.", {
                n: padOverrideCount,
              })
        }
        actions={
          <>
            <ModalButton ghost onClick={() => setResetKind(null)}>
              {t("Keep my buttons")}
            </ModalButton>
            <ModalButton
              onClick={() => {
                if (resetKind === "nav") update({ controllerNavBindings: {} });
                else if (resetKind === "shortcuts") update({ gamepadHotkeys: {} });
                setResetKind(null);
              }}
            >
              {resetKind === "nav" ? t("Reset buttons") : t("Reset shortcuts")}
            </ModalButton>
          </>
        }
      >
        <p className={ROW_DESC}>{t("Your keyboard shortcuts stay untouched.")}</p>
      </SettingsModal>

      {tab === "setup" && (
        <>
          <Section
            title={t("Controller support")}
            subtitle={t(
              "Use a game controller to browse Harbor and control playback. Works with Xbox, PlayStation, Nintendo, and most USB or Bluetooth gamepads.",
            )}
          >
            <ToggleRow
              label={t("Enable controller")}
              sub={t(
                "When on, a connected controller moves focus around Harbor and drives the player. Turn it off to ignore all controllers.",
              )}
              value={enabled}
              onChange={(v) => update({ controllerSupportEnabled: v })}
            />
            {enabled && (
              <ToggleRow
                label={t("Keep controlling Harbor in the background")}
                sub={t(
                  "Off by default, so your controller only drives Harbor while it is the focused window. Leave it off if you play games with the same controller.",
                )}
                value={settings.controllerBackgroundInput}
                onChange={(v) => update({ controllerBackgroundInput: v })}
              />
            )}
          </Section>

          <ControllerPreview enabled={enabled} />

          {enabled && <CursorSection />}

          {enabled && (
            <Section
              title={t("On-screen keyboard")}
              subtitle={t("Adjust the controller keyboard shown when activating text fields.")}
            >
              <SliderRow
                label={t("On-screen keyboard size")}
                sub={t("Scale of the controller on-screen keyboard on screen.")}
                min={CONTROLLER_KEYBOARD_SIZE_MIN}
                max={CONTROLLER_KEYBOARD_SIZE_MAX}
                step={CONTROLLER_KEYBOARD_SIZE_STEP}
                value={settings.controllerKeyboardSize}
                display={`${settings.controllerKeyboardSize}%`}
                resetTo={DEFAULT.controllerKeyboardSize}
                onChange={(v) => update({ controllerKeyboardSize: v })}
              />
            </Section>
          )}

          <FocusOutlineSection />

          <Section
            title={t("Connected controllers")}
            subtitle={t(
              "Controllers Harbor can see right now. Connect one over USB or Bluetooth and it shows up here.",
            )}
          >
            {gamepads.length === 0 ? (
              <div className="flex items-start gap-2.5 rounded-[10px] bg-elevated px-4 py-3">
                <Gamepad2
                  size={18}
                  strokeWidth={1.9}
                  className="mt-[3px] shrink-0 text-ink-subtle"
                />
                <p className={`max-w-[66ch] ${ROW_DESC}`}>
                  {t("No controllers detected. Connect one over USB or Bluetooth.")}
                </p>
              </div>
            ) : (
              gamepads.map((padInfo) => (
                <SettingRow
                  key={padInfo.id}
                  label={padInfo.name}
                  icon={<Gamepad2 size={20} strokeWidth={1.9} />}
                >
                  <span className="flex items-center gap-2 text-[15.5px] leading-[22px] text-ink-muted">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-success" />
                    {t("Connected")}
                  </span>
                </SettingRow>
              ))
            )}
          </Section>
        </>
      )}
      {tab === "mapping" && (
        <>
          <NavButtonsSection layout={layout} />

          <Section
            title={t("Card actions")}
            subtitle={t(
              "Choose what controller buttons do on Continue Watching and catalog cards while browsing.",
            )}
          >
            <SettingRow
              wide
              label={t("Continue Watching quick press")}
              desc={t(
                "What a quick press on Select ({button}) does on a Continue Watching card.",
                { button: selectButtonLabel },
              )}
            >
              <Segmented
                value={sanitizeControllerContinueTapAction(
                  settings.controllerContinueCardTapAction,
                )}
                options={CONTINUE_TAP_OPTIONS}
                onChange={(v) => update({ controllerContinueCardTapAction: v })}
              />
            </SettingRow>
            <SettingRow
              wide
              label={t("Hold Select on cards")}
              desc={t(
                "What holding Select ({button}) on any card does. Set to Off for instant press on every card.",
                { button: selectButtonLabel },
              )}
            >
              <Segmented
                value={sanitizeControllerCardHoldAction(settings.controllerCardHoldAction)}
                options={CARD_HOLD_OPTIONS}
                onChange={(v) => update({ controllerCardHoldAction: v })}
              />
            </SettingRow>
            <SettingRow
              wide
              label={t("Secondary button on cards")}
              desc={
                westReserved
                  ? t(
                      "{button} is currently assigned to Select or Back, so navigation takes priority over card secondary actions.",
                      { button: westButtonLabel },
                    )
                  : t(
                      "What the secondary button ({button}) does when a card is focused while browsing.",
                      { button: westButtonLabel },
                    )
              }
            >
              <Segmented
                value={sanitizeControllerCardSecondaryAction(
                  settings.controllerCardSecondaryAction,
                )}
                options={CARD_SECONDARY_OPTIONS}
                onChange={(v) => update({ controllerCardSecondaryAction: v })}
              />
            </SettingRow>
          </Section>

          <Section
            title={t("Stick and timing")}
            subtitle={t(
              "Fine-tune how far you push the stick before it registers and how quickly held directions repeat.",
            )}
          >
            <SettingRow
              wide
              label={t("Left stick")}
              desc={t(
                "What the left stick does while browsing on desktop. In Big Picture it always moves focus when set to Scroll.",
              )}
            >
              <Segmented
                value={settings.controllerLeftStickRole}
                options={STICK_ROLE_OPTIONS}
                onChange={(v) => update({ controllerLeftStickRole: v })}
              />
            </SettingRow>
            <SettingRow
              wide
              label={t("Right stick")}
              desc={t("What the right stick does while browsing on desktop.")}
            >
              <Segmented
                value={settings.controllerRightStickRole}
                options={STICK_ROLE_OPTIONS}
                onChange={(v) => update({ controllerRightStickRole: v })}
              />
            </SettingRow>
            <SliderRow
              label={t("Scroll speed")}
              sub={t("Maximum speed when scrolling pages with an analog stick.")}
              min={CONTROLLER_SCROLL_SPEED_MIN}
              max={CONTROLLER_SCROLL_SPEED_MAX}
              step={50}
              value={settings.controllerScrollSpeed}
              display={t("{n} px/s", { n: settings.controllerScrollSpeed })}
              resetTo={DEFAULT.controllerScrollSpeed}
              onChange={(v) => update({ controllerScrollSpeed: v })}
            />
            <SliderRow
              label={t("Scroll curve")}
              sub={t(
                "How progressive stick scrolling feels. 1.0× is linear; higher values give finer control near the center.",
              )}
              min={CONTROLLER_SCROLL_CURVE_MIN}
              max={CONTROLLER_SCROLL_CURVE_MAX}
              step={0.1}
              value={settings.controllerScrollCurve}
              display={`${settings.controllerScrollCurve.toFixed(1)}×`}
              resetTo={DEFAULT.controllerScrollCurve}
              onChange={(v) => update({ controllerScrollCurve: Math.round(v * 10) / 10 })}
            />
            <SliderRow
              label={t("Deadzone")}
              sub={t(
                "How far you push the stick before Harbor reacts. Raise it if the focus drifts on its own.",
              )}
              min={CONTROLLER_DEADZONE_MIN}
              max={CONTROLLER_DEADZONE_MAX}
              step={0.01}
              value={settings.controllerDeadzone}
              display={`${Math.round(settings.controllerDeadzone * 100)}%`}
              resetTo={DEFAULT.controllerDeadzone}
              onChange={(v) => update({ controllerDeadzone: Math.round(v * 100) / 100 })}
            />
            <SliderRow
              label={t("Repeat speed")}
              sub={t("How fast a held direction keeps moving the focus.")}
              min={80}
              max={400}
              step={10}
              value={settings.controllerRepeatMs}
              display={t("{n} ms", { n: settings.controllerRepeatMs })}
              resetTo={DEFAULT.controllerRepeatMs}
              onChange={(v) => update({ controllerRepeatMs: v })}
            />
            <SliderRow
              label={t("Initial delay")}
              sub={t("How long you hold a direction before it starts repeating.")}
              min={200}
              max={700}
              step={20}
              value={settings.controllerInitialDelayMs}
              display={t("{n} ms", { n: settings.controllerInitialDelayMs })}
              resetTo={DEFAULT.controllerInitialDelayMs}
              onChange={(v) => update({ controllerInitialDelayMs: v })}
            />
          </Section>
        </>
      )}
      {tab === "shortcuts" && <ControllerShortcutsSection layout={layout} />}
    </div>
  );
}

function SliderRow({
  label,
  sub,
  min,
  max,
  step,
  value,
  display,
  resetTo,
  onChange,
}: {
  label: string;
  sub: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  resetTo?: number;
  onChange: (v: number) => void;
}) {
  return (
    <SettingRow wide label={label} desc={sub}>
      <div className="flex h-11 w-full max-w-[520px] items-center gap-4">
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="harbor-slider min-w-0 flex-1"
          style={fillStyle(value, min, max, step)}
        />
        <span className="w-[78px] shrink-0 text-end text-[15.5px] font-medium tabular-nums text-ink">
          {display}
        </span>
        {resetTo !== undefined && (
          <SliderReset show={value !== resetTo} onReset={() => onChange(resetTo)} />
        )}
      </div>
    </SettingRow>
  );
}

function FocusOutlineSection() {
  const t = useT();
  const { settings, update } = useSettings();
  const thickness = sanitizeFocusOutlineThickness(settings.controllerFocusOutlineThickness);
  const styleMode = sanitizeFocusOutlineStyle(settings.controllerFocusOutlineStyle);
  const colorMode = sanitizeFocusOutlineColor(settings.controllerFocusOutlineColor);
  const palette = resolveFocusPalette({
    colorMode,
    style: styleMode,
    thickness,
    lightSurface: isLightSurface(),
  });

  return (
    <Section
      title={t("Focus outline")}
      subtitle={t(
        "Customize the focus outline shown when navigating with a controller or keyboard.",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] bg-elevated px-5 py-4">
        <span className="text-[14.5px] font-medium text-ink-muted">
          {t("Focused item preview")}
        </span>
        <div
          aria-hidden="true"
          className="flex h-11 min-w-[148px] items-center justify-center rounded-xl bg-surface px-5 text-[14px] font-semibold text-ink"
          style={{
            border: `${palette.borderWidth}px solid ${palette.borderColor}`,
            boxShadow: palette.boxShadow,
          }}
        >
          {t("Select")}
        </div>
      </div>

      <SliderRow
        label={t("Focus outline thickness")}
        sub={t("Border thickness of the controller and keyboard focus outline.")}
        min={FOCUS_OUTLINE_THICKNESS_MIN}
        max={FOCUS_OUTLINE_THICKNESS_MAX}
        step={1}
        value={thickness}
        display={t("{n} px", { n: thickness })}
        resetTo={DEFAULT_FOCUS_OUTLINE_THICKNESS}
        onChange={(v) => update({ controllerFocusOutlineThickness: v })}
      />

      <SettingRow
        label={t("Focus outline style")}
        desc={t("Choose a double contrast halo, a clean ring, or a soft outer glow.")}
      >
        <Segmented
          value={styleMode}
          options={FOCUS_STYLE_OPTIONS}
          onChange={(v) => update({ controllerFocusOutlineStyle: v })}
        />
      </SettingRow>

      <SettingRow
        label={t("Focus outline color")}
        desc={t(
          "Follow your active theme accent color or force a high-contrast black and white outline.",
        )}
      >
        <Segmented
          value={colorMode}
          options={FOCUS_COLOR_OPTIONS}
          onChange={(v) => update({ controllerFocusOutlineColor: v })}
        />
      </SettingRow>
    </Section>
  );
}
