import { useMemo, useState } from "react";
import { Gamepad2, RotateCcw, X } from "../icons";
import {
  HOTKEYS,
  HOTKEY_MAP,
  digitGroup,
  type HotkeyDef,
  type HotkeyId,
  type HotkeyScope,
} from "@/lib/hotkeys";
import {
  bindPad,
  formatPadChord,
  padAction,
  padChordsFor,
  padCustomized,
  padModeOf,
  resetPadFor,
  unbindPad,
} from "@/lib/gamepad/bindings";
import { formatModifierList, type Layout } from "@/lib/gamepad/layout";
import { isBrowseChordProtectedByNav } from "@/lib/gamepad/nav-bindings";
import { useGamepads } from "@/lib/gamepad/store";
import { usePadCapture } from "@/lib/gamepad/use-pad-capture";
import { useT } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { SettingRow } from "../kit";
import { ROW_DESC, Section } from "../shared";
import { SButton, SSection } from "../ui";
import {
  ShortcutFilterBar,
  matchesShortcutFilter,
  type ShortcutScopeFilter,
} from "../shortcut-filter-bar";

const BADGE =
  "inline-flex h-[22px] shrink-0 items-center rounded-[6px] px-2 text-[13px] font-bold uppercase leading-[17px] tracking-[0.72px]";

const QUIET_ACTION =
  "flex h-11 shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[15.5px] font-semibold text-ink-subtle transition-colors hover:bg-elevated hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

const BINDING_CAPTURING =
  "flex h-11 min-w-[152px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[8px] border border-accent bg-accent-soft px-4 text-[15.5px] font-semibold text-accent";

const PAD_CHIP =
  "group flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-edge-soft bg-elevated pl-3 pr-1.5 text-[14px] font-semibold text-ink";

const ALL_CONTROLLER_HOTKEYS = HOTKEYS.filter((def) => !digitGroup(def.id));

export function ControllerShortcutsSection({ layout }: { layout: Layout }) {
  const t = useT();
  const { settings, update } = useSettings();
  const pad = settings.gamepadHotkeys ?? {};
  const navOverrides = settings.controllerNavBindings ?? {};
  const pads = useGamepads();
  const [query, setQuery] = useState("");
  const [scopeFilter, setScopeFilter] = useState<ShortcutScopeFilter>("All");
  const [capturing, setCapturing] = useState<HotkeyId | null>(null);
  const [conflict, setConflict] = useState<{
    target: HotkeyId;
    existing: HotkeyId;
    chord: string;
  } | null>(null);
  const [protectedWarn, setProtectedWarn] = useState<{
    target: HotkeyId;
    message: string;
  } | null>(null);

  const modifiers = formatModifierList(layout);

  usePadCapture(
    capturing != null,
    (chord) => {
      const target = capturing;
      setCapturing(null);
      if (!target) return;
      const mode = padModeOf(HOTKEY_MAP[target].scope);
      if (mode === "browse") {
        const check = isBrowseChordProtectedByNav(chord, navOverrides);
        if (check.protected) {
          const btnName = formatPadChord(chord, layout);
          const role =
            check.reason === "dpad"
              ? t("Move focus")
              : check.reason === "select"
                ? t("Select")
                : t("Back");
          setProtectedWarn({
            target,
            message: t(
              "{key} is reserved for {role} while browsing. Use a combination with {mods} or pick another button.",
              { key: btnName, role, mods: modifiers },
            ),
          });
          return;
        }
      }
      setProtectedWarn(null);
      const existing = padAction(pad, mode, chord);
      if (existing === target) return;
      if (existing) {
        setConflict({ target, existing, chord });
        return;
      }
      update({ gamepadHotkeys: bindPad(pad, mode, chord, target) });
    },
    {
      allowChords: true,
      onCancel: () => setCapturing(null),
    },
  );

  const scopeCounts = useMemo(() => {
    const counts: Record<ShortcutScopeFilter, number> = {
      All: 0,
      Global: 0,
      Player: 0,
      "Word lookup": 0,
      Manga: 0,
    };
    for (const def of ALL_CONTROLLER_HOTKEYS) {
      const chords = padChordsFor(pad, def.id, padModeOf(def.scope));
      const matches = matchesShortcutFilter({
        def,
        translatedTexts: [t(def.label), t(def.description), t(def.group ?? "Other")],
        formattedBindings: chords.map((c) => formatPadChord(c, layout)),
        query,
        scope: "All",
      });
      if (!matches) continue;
      counts.All++;
      counts[def.shownIn ?? def.scope]++;
    }
    return counts;
  }, [pad, layout, query, t]);

  const grouped = useMemo(() => {
    const scopes: Record<HotkeyScope, HotkeyDef[]> = {
      Global: [],
      Player: [],
      "Word lookup": [],
      Manga: [],
    };
    for (const def of ALL_CONTROLLER_HOTKEYS) {
      const chords = padChordsFor(pad, def.id, padModeOf(def.scope));
      if (
        !matchesShortcutFilter({
          def,
          translatedTexts: [t(def.label), t(def.description), t(def.group ?? "Other")],
          formattedBindings: chords.map((c) => formatPadChord(c, layout)),
          query,
          scope: scopeFilter,
        })
      ) {
        continue;
      }
      scopes[def.shownIn ?? def.scope].push(def);
    }
    return scopes;
  }, [pad, layout, query, scopeFilter, t]);

  const totalMatches = (Object.values(grouped) as HotkeyDef[][]).reduce(
    (sum, list) => sum + list.length,
    0,
  );

  return (
    <div className="flex flex-col gap-10">
      <Section
        title={t("Controller shortcuts")}
        subtitle={t(
          "Bind controller buttons and combinations independently of your keyboard shortcuts. Clearing a keyboard key never disables your controller.",
        )}
      >
        <p className={`max-w-[70ch] ${ROW_DESC}`}>
          {t(
            "Press a controller button, or hold {mods} and press another for a combination. A shoulder or trigger used in a combination does its own job when you let go of it. Press Esc to cancel.",
            { mods: modifiers },
          )}
        </p>
        {(!settings.controllerSupportEnabled || pads.length === 0) && (
          <p className={`max-w-[70ch] ${ROW_DESC}`}>
            {t(
              "To bind controller buttons, connect a controller and turn on controller support under Setup.",
            )}
          </p>
        )}
        <ShortcutFilterBar
          query={query}
          onQueryChange={setQuery}
          scope={scopeFilter}
          onScopeChange={setScopeFilter}
          placeholder={t("Search controller shortcuts or buttons…")}
          scopeCounts={scopeCounts}
        />
      </Section>

      {totalMatches === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[12px] border border-dashed border-edge-soft bg-surface/40 px-6 py-10 text-center">
          <p className={ROW_DESC}>{t("No shortcuts match your filter.")}</p>
          <SButton
            onClick={() => {
              setQuery("");
              setScopeFilter("All");
            }}
          >
            {t("Clear filters")}
          </SButton>
        </div>
      ) : (
        (Object.keys(grouped) as HotkeyScope[]).map((scope) => {
          const defs = grouped[scope];
          if (defs.length === 0) return null;
          const subgroups = new Map<string, HotkeyDef[]>();
          for (const d of defs) {
            const g = d.group ?? "Other";
            const arr = subgroups.get(g) ?? [];
            arr.push(d);
            subgroups.set(g, arr);
          }
          return (
            <Section
              key={scope}
              title={t(scope)}
              subtitle={
                scope === "Player"
                  ? t("Inside the playback view.")
                  : scope === "Word lookup"
                    ? t(
                        "While picking a word in the subtitles with the Pick a word in the subtitles shortcut. These buttons take over only then, so they can reuse the player's.",
                      )
                    : scope === "Manga"
                      ? t("In the manga reader.")
                      : t("Anywhere in Harbor.")
              }
            >
              {Array.from(subgroups.entries()).map(([groupName, items]) => (
                <SSection key={groupName} label={t(groupName)}>
                  {items.map((def) => {
                    const mode = padModeOf(def.scope);
                    const chords = padChordsFor(pad, def.id, mode);
                    const isCustom = padCustomized(pad, def.id);
                    const isCapturing = capturing === def.id;
                    const rowConflict =
                      conflict?.target === def.id
                        ? t("{key} is used for {action}.", {
                            key: formatPadChord(conflict.chord, layout),
                            action: t(HOTKEY_MAP[conflict.existing].label),
                          })
                        : undefined;
                    const rowProtected =
                      protectedWarn?.target === def.id ? protectedWarn.message : undefined;
                    const actionLabel = t(def.label);

                    return (
                      <SettingRow
                        key={def.id}
                        label={
                          <span className="inline-flex min-w-0 flex-wrap items-center gap-2">
                            <span className="min-w-0">{actionLabel}</span>
                            {isCustom && !isCapturing && (
                              <span className={`${BADGE} bg-accent-soft text-accent`}>
                                {t("Custom")}
                              </span>
                            )}
                          </span>
                        }
                        desc={t(def.description)}
                        warn={rowProtected ?? rowConflict}
                      >
                        <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
                          {chords.map((chord) => (
                            <span key={chord} className={PAD_CHIP}>
                              <Gamepad2 size={15} strokeWidth={2.2} className="text-ink-subtle" />
                              {formatPadChord(chord, layout)}
                              <button
                                type="button"
                                onClick={() =>
                                  update({ gamepadHotkeys: unbindPad(pad, mode, chord) })
                                }
                                aria-label={t("Remove {key} from {name}", {
                                  key: formatPadChord(chord, layout),
                                  name: actionLabel,
                                })}
                                className="flex h-7 w-7 items-center justify-center rounded-[6px] text-ink-subtle transition-colors hover:bg-raised hover:text-ink"
                              >
                                <X size={14} strokeWidth={2.4} />
                              </button>
                            </span>
                          ))}
                          {rowConflict && !isCapturing && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!conflict) return;
                                update({
                                  gamepadHotkeys: bindPad(pad, mode, conflict.chord, def.id),
                                });
                                setConflict(null);
                              }}
                              className={QUIET_ACTION}
                            >
                              {t("Use it here")}
                            </button>
                          )}
                          {isCapturing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setCapturing(null);
                                  setConflict(null);
                                  setProtectedWarn(null);
                                }}
                                className={QUIET_ACTION}
                              >
                                {t("Cancel")}
                              </button>
                              <span className={BINDING_CAPTURING}>
                                <Gamepad2 size={18} strokeWidth={2.2} />
                                {t("Press a button…")}
                              </span>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConflict(null);
                                setProtectedWarn(null);
                                setCapturing(def.id);
                              }}
                              aria-label={t("Add a controller button for {name}", {
                                name: actionLabel,
                              })}
                              className={QUIET_ACTION}
                            >
                              <Gamepad2 size={17} strokeWidth={2.2} />
                              {chords.length ? "+" : t("Bind")}
                            </button>
                          )}
                          {isCustom && !isCapturing && (
                            <button
                              type="button"
                              onClick={() => {
                                setConflict(null);
                                setProtectedWarn(null);
                                update({ gamepadHotkeys: resetPadFor(pad, def.id) });
                              }}
                              className={QUIET_ACTION}
                            >
                              <RotateCcw size={17} strokeWidth={2.2} />
                              {t("Default")}
                            </button>
                          )}
                        </div>
                      </SettingRow>
                    );
                  })}
                </SSection>
              ))}
            </Section>
          );
        })
      )}
    </div>
  );
}
