import {
  BookOpen,
  History,
  Minus,
  Plus,
  Search,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { effectiveBinding, formatBindingForDisplay } from "@/lib/hotkeys";
import { useT } from "@/lib/i18n";
import { aiExplainReady } from "@/lib/mining/ai-explain";
import {
  LOOKUP_LANGUAGE_OPTIONS,
  useDetectedTrackLanguage,
} from "@/lib/mining/lookup-language";
import { CONTROLLER_CONTEXT_ACTION_EVENT } from "@/lib/player/input-scope";
import {
  POPUP_SIZE_MAX,
  POPUP_SIZE_MIN,
  sanitizePopupSize,
  stepPopupSize,
} from "@/lib/player/lookup-popup-size";
import { sanitizeSubLookupEdgePrevLanding } from "@/lib/player/subtitle-history-config";
import {
  closeSubtitleHistory,
  onLanguageLearningMenuToggle,
  openHistoryCustomizeBar,
  openSubtitleHistory,
  setLanguageLearningMenuOpen,
  useLanguageLearningActions,
  useSubtitleHistoryUiState,
} from "@/lib/player/subtitle-history-ui";
import { watchOutsideMouseDown } from "@/lib/player/overlay-dismiss";
import { usePlayerMenuScope } from "@/lib/player/use-player-menu-scope";
import { useSettings } from "@/lib/settings";
import { useMenuSide } from "../menu-side";
import { withHotkey } from "./hotkey-label";
import { Tooltip } from "./tooltip";

const DETECT_FROM_TRACK = "__track__";

export function LanguageLearningButton({
  variant = "default",
  editing = false,
  previewState,
  onOpenChange,
  iconUrl,
}: {
  variant?: "default" | "stremio";
  editing?: boolean;
  previewState?: string;
  onOpenChange?: (open: boolean) => void;
  iconUrl?: string;
}) {
  const tr = useT();
  const { settings, update } = useSettings();
  const historyUi = useSubtitleHistoryUiState();
  const actions = useLanguageLearningActions();
  const detectedLang = useDetectedTrackLanguage();

  const [open, setOpen] = useState(false);
  const [openDown, setOpenDown] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { side, measure } = useMenuSide(wrap, 320);

  usePlayerMenuScope({
    open,
    kind: "player-menu",
    containerRef: menuRef,
    onClose: () => setOpen(false),
    keepChromeOpen: true,
  });

  useEffect(() => {
    setLanguageLearningMenuOpen(open);
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(
    () => () => {
      setLanguageLearningMenuOpen(false);
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    return watchOutsideMouseDown(onMouseDown);
  }, [open]);

  const toggleMenu = () => {
    if (open) {
      setOpen(false);
      return;
    }
    measure();
    const rect = wrap.current?.getBoundingClientRect();
    setOpenDown(rect ? rect.top < window.innerHeight * 0.45 : false);
    setOpen(true);
  };
  const toggleMenuRef = useRef(toggleMenu);
  toggleMenuRef.current = toggleMenu;

  useEffect(() => {
    if (editing) return;
    return onLanguageLearningMenuToggle(() => {
      toggleMenuRef.current();
      return true;
    });
  }, [editing]);

  useEffect(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const onContextAction = (e: Event) => {
      e.preventDefault();
      toggleMenuRef.current();
    };
    btn.addEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
    return () => btn.removeEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
  }, []);

  if (editing) {
    const mockActive = previewState === "active";
    const btnClass =
      variant === "stremio"
        ? `relative flex h-16 w-16 items-center justify-center rounded-xl transition-colors ${
            mockActive ? "bg-white/[0.12] text-accent" : "text-white/90"
          }`
        : `relative flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
            mockActive ? "bg-white/22 text-accent" : "text-white/85"
          }`;
    return (
      <div className="relative">
        <button type="button" aria-label={tr("Language Learning")} className={btnClass}>
          {iconUrl ? (
            <img
              src={iconUrl}
              alt=""
              width={22}
              height={22}
              draggable={false}
              className="pointer-events-none h-[22px] w-[22px] select-none object-contain"
            />
          ) : (
            <BookOpen size={20} strokeWidth={1.9} />
          )}
          {mockActive && (
            <span className="absolute end-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-accent" />
          )}
        </button>
      </div>
    );
  }

  const active = historyUi.open;
  const buttonClass =
    variant === "stremio"
      ? `pointer-events-auto relative flex h-16 w-16 items-center justify-center rounded-xl transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          open
            ? "bg-white/[0.12] text-white hover:bg-white/[0.18]"
            : active
              ? "text-accent hover:bg-white/[0.08]"
              : "text-white/90 hover:bg-white/[0.05]"
        }`
      : `relative flex h-12 w-12 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-90 motion-reduce:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          open
            ? "bg-white/22 text-white hover:bg-white/30"
            : active
              ? "text-accent hover:bg-white/15"
              : "text-white/85 hover:bg-white/10 hover:text-white"
        }`;

  const horizontalPos = side === "start" ? "start-0" : "end-0";
  const verticalPos = openDown ? "top-full mt-3" : "bottom-full mb-3";
  const historyKeyRaw = effectiveBinding("playerSubtitleHistory", settings.hotkeys ?? {});
  const historyKey = historyKeyRaw ? formatBindingForDisplay(historyKeyRaw) : "";
  const lookupKeyRaw = effectiveBinding("playerLookupMode", settings.hotkeys ?? {});
  const lookupKey = lookupKeyRaw ? formatBindingForDisplay(lookupKeyRaw) : "";
  const popupSize = sanitizePopupSize(settings.subLookupPopupSize, 100);
  const prevLanding = sanitizeSubLookupEdgePrevLanding(settings.subLookupEdgePrevLanding);
  const aiReady = aiExplainReady(settings) || settings.subLookupAiEnabled;
  const detectMode = settings.subLookupLanguageFromTrack !== false;
  const detectedLabel =
    LOOKUP_LANGUAGE_OPTIONS.find(([id]) => id === detectedLang)?.[1] ?? detectedLang;
  const langSelectValue = detectMode
    ? DETECT_FROM_TRACK
    : settings.subLookupLanguage || "japanese";

  return (
    <div ref={wrap} className="relative">
      <Tooltip label={withHotkey(tr("Language Learning"), "playerLanguageLearningMenu")}>
        <button
          ref={triggerRef}
          type="button"
          data-player-language-learning
          aria-label={tr("Language Learning")}
          aria-expanded={open}
          onClick={(e) => {
            if (e.detail > 0) e.currentTarget.blur();
            toggleMenu();
          }}
          onKeyDown={(e) => {
            if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
              e.preventDefault();
              e.stopPropagation();
              toggleMenu();
            }
          }}
          className={buttonClass}
        >
          {iconUrl ? (
            <img
              src={iconUrl}
              alt=""
              width={22}
              height={22}
              draggable={false}
              className="pointer-events-none h-[22px] w-[22px] select-none object-contain"
            />
          ) : (
            <BookOpen size={20} strokeWidth={1.9} className={active ? "text-accent" : undefined} />
          )}

          {active && (
            <span className="absolute end-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-accent" />
          )}
        </button>
      </Tooltip>

      {open && (
        <div
          ref={menuRef}
          data-tv-focus-scope="true"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onWheel={(e) => e.stopPropagation()}
          className={`pointer-events-auto absolute ${horizontalPos} ${verticalPos} z-50 max-h-[min(76vh,560px)] w-[320px] max-w-[calc(100vw-32px)] overflow-y-auto overscroll-contain rounded-xl border border-edge-soft bg-elevated/95 p-2 text-ink shadow-[0_18px_48px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl [scrollbar-width:thin] animate-menu-pop`}
        >
          <div className="flex items-center justify-between gap-2 px-2.5 pb-1.5 pt-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
              <BookOpen size={12} className="text-accent" />
              {tr("Language Learning")}
            </span>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col gap-1 border-t border-edge-soft/70 pt-1.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (historyUi.open) closeSubtitleHistory();
                  else openSubtitleHistory({ focus: false });
                }}
                className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 text-start text-[12.5px] font-medium text-ink transition-colors hover:bg-raised"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <History size={14} className={historyUi.open ? "text-accent" : "text-ink-muted"} />
                  <span className="truncate">{tr("Subtitle History")}</span>
                  {historyKey && (
                    <kbd className="shrink-0 rounded border border-edge-soft bg-canvas/70 px-1 py-0.5 text-[9.5px] font-semibold text-ink-subtle">
                      {historyKey}
                    </kbd>
                  )}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    historyUi.open ? "bg-accent/15 text-accent" : "bg-canvas/60 text-ink-subtle"
                  }`}
                >
                  {historyUi.open ? tr("On") : tr("Off")}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openHistoryCustomizeBar();
                }}
                className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-edge-soft px-2 text-[11.5px] font-semibold text-ink-muted transition-colors hover:border-edge hover:bg-raised hover:text-ink"
              >
                <SlidersHorizontal size={12} />
                <span>{tr("Customize")}</span>
              </button>
            </div>

            <MenuToggleRow
              label={tr("Hide main subtitle while History is open")}
              value={settings.subHistoryHideMainSub}
              onToggle={() =>
                update({ subHistoryHideMainSub: !settings.subHistoryHideMainSub })
              }
            />

            <button
              type="button"
              onClick={() => {
                setOpen(false);
                actions?.toggleWordLookup();
              }}
              className="flex h-9 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-start text-[12.5px] font-medium text-ink transition-colors hover:bg-raised"
            >
              <span className="flex min-w-0 items-center gap-2">
                <Search size={14} className="text-ink-muted" />
                <span className="truncate">{tr("Word lookup")}</span>
              </span>
              {lookupKey && (
                <kbd className="shrink-0 rounded border border-edge-soft bg-canvas/70 px-1.5 py-0.5 text-[10px] font-semibold text-ink-subtle">
                  {lookupKey}
                </kbd>
              )}
            </button>

            <MenuToggleRow
              label={tr("Look up words in subtitles")}
              value={settings.subLookupEnabled}
              onToggle={() => update({ subLookupEnabled: !settings.subLookupEnabled })}
            />
          </div>

          {/* Live Study Settings */}
          <div className="mt-1.5 flex flex-col gap-1 border-t border-edge-soft/70 pt-1.5">
            <MenuToggleRow
              label={tr("Pause while the popup is open")}
              value={settings.subLookupPauseOnHover}
              onToggle={() => update({ subLookupPauseOnHover: !settings.subLookupPauseOnHover })}
            />
            <MenuToggleRow
              label={tr("Keep popup open on mouse leave")}
              value={settings.subLookupStayOpen}
              onToggle={() => update({ subLookupStayOpen: !settings.subLookupStayOpen })}
            />
            <MenuToggleRow
              label={tr("Keep the screen clean during Word lookup")}
              value={settings.subLookupKeepScreenClean}
              onToggle={() =>
                update({ subLookupKeepScreenClean: !settings.subLookupKeepScreenClean })
              }
            />

            <div className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1 hover:bg-raised/60">
              <button
                type="button"
                onClick={() => update({ subLookupEdgeWrap: !settings.subLookupEdgeWrap })}
                className="flex min-w-0 flex-1 items-center justify-between gap-2 text-start text-[12px] text-ink"
              >
                <span className="truncate">{tr("Jump across lines at word edges")}</span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    settings.subLookupEdgeWrap
                      ? "bg-accent/15 text-accent"
                      : "bg-canvas/60 text-ink-subtle"
                  }`}
                >
                  {settings.subLookupEdgeWrap ? tr("On") : tr("Off")}
                </span>
              </button>
              <div className="flex shrink-0 items-center rounded-md bg-canvas/70 p-0.5 text-[10px] font-semibold">
                {(
                  [
                    ["last", "Last"],
                    ["first", "First"],
                  ] as const
                ).map(([id, lbl]) => (
                  <button
                    key={id}
                    type="button"
                    disabled={!settings.subLookupEdgeWrap}
                    onClick={() => update({ subLookupEdgePrevLanding: id })}
                    className={`rounded px-1.5 py-0.5 transition-colors disabled:opacity-40 ${
                      prevLanding === id
                        ? "bg-elevated text-ink ring-1 ring-edge-soft"
                        : "text-ink-muted hover:text-ink"
                    }`}
                  >
                    {tr(lbl)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex h-9 items-center justify-between gap-2 rounded-lg px-2.5 text-[12px] text-ink">
              <span className="truncate">{tr("Popup size")}</span>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={tr("Smaller")}
                  disabled={popupSize <= POPUP_SIZE_MIN}
                  onClick={() => update({ subLookupPopupSize: stepPopupSize(popupSize, -1) })}
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-canvas/70 text-ink-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-35"
                >
                  <Minus size={12} strokeWidth={2.4} />
                </button>
                <span className="min-w-[42px] text-center text-[11.5px] font-semibold tabular-nums">
                  {popupSize}%
                </span>
                <button
                  type="button"
                  aria-label={tr("Larger")}
                  disabled={popupSize >= POPUP_SIZE_MAX}
                  onClick={() => update({ subLookupPopupSize: stepPopupSize(popupSize, 1) })}
                  className="flex h-7 w-7 items-center justify-center rounded-md bg-canvas/70 text-ink-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-35"
                >
                  <Plus size={12} strokeWidth={2.4} />
                </button>
              </div>
            </div>

            <div className="flex h-9 items-center justify-between gap-2 rounded-lg px-2.5 text-[12px] text-ink">
              <span className="truncate">{tr("Lookup language")}</span>
              <select
                aria-label={tr("Lookup language")}
                value={langSelectValue}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === DETECT_FROM_TRACK) {
                    update({ subLookupLanguageFromTrack: true });
                  } else {
                    update({ subLookupLanguageFromTrack: false, subLookupLanguage: v });
                  }
                }}
                className="h-7 max-w-[162px] rounded-md border border-edge-soft bg-canvas/80 px-2 text-[11.5px] text-ink outline-none focus:border-accent"
              >
                <option value={DETECT_FROM_TRACK}>
                  {detectedLabel
                    ? tr("Detect from track ({lang})", { lang: tr(detectedLabel) })
                    : tr("Detect from track")}
                </option>
                {LOOKUP_LANGUAGE_OPTIONS.map(([id, label]) => (
                  <option key={id} value={id}>
                    {tr(label)}
                  </option>
                ))}
              </select>
            </div>

            {aiReady && (
              <>
                <MenuToggleRow
                  label={tr("AI explanation")}
                  value={settings.subLookupAiEnabled}
                  onToggle={() => update({ subLookupAiEnabled: !settings.subLookupAiEnabled })}
                />
                <MenuToggleRow
                  label={tr("Auto generate")}
                  value={settings.subLookupAiAuto}
                  onToggle={() => update({ subLookupAiAuto: !settings.subLookupAiAuto })}
                />
              </>
            )}
          </div>

          {/* Footer */}
          <div className="mt-1.5 border-t border-edge-soft/70 pt-1.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                actions?.openDictionarySettings();
              }}
              className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] font-medium text-ink-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <Settings2 size={13} />
              <span>{tr("Dictionary & Anki settings")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuToggleRow({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
}) {
  const tr = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={value}
      className="flex h-8 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-start text-[12px] text-ink transition-colors hover:bg-raised"
    >
      <span className="truncate">{label}</span>
      <span
        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
          value ? "bg-accent/15 text-accent" : "bg-canvas/60 text-ink-subtle"
        }`}
      >
        {value ? tr("On") : tr("Off")}
      </span>
    </button>
  );
}
