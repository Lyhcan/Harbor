import { RotateCcw, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { CONTROLLER_CONTEXT_ACTION_EVENT } from "@/lib/player/input-scope";
import { usePictureBarOpen } from "@/lib/player/picture-bar";
import { useStyleBarOpen } from "@/lib/player/sub-presets";
import {
  DEFAULT_SUB_HISTORY_ACCENT_COLOR,
  DEFAULT_SUB_HISTORY_AUTO_RETURN_SEC,
  DEFAULT_SUB_HISTORY_AUTO_SCROLL,
  DEFAULT_SUB_HISTORY_BG_COLOR,
  DEFAULT_SUB_HISTORY_BLUR,
  DEFAULT_SUB_HISTORY_CORNER,
  DEFAULT_SUB_HISTORY_CURRENT_COLOR,
  DEFAULT_SUB_HISTORY_CURRENT_SHAPE,
  DEFAULT_SUB_HISTORY_CURRENT_STYLE,
  DEFAULT_SUB_HISTORY_CUSTOM_H,
  DEFAULT_SUB_HISTORY_CUSTOM_W,
  DEFAULT_SUB_HISTORY_CUSTOM_X,
  DEFAULT_SUB_HISTORY_CUSTOM_Y,
  DEFAULT_SUB_HISTORY_FOCUS_COLOR,
  DEFAULT_SUB_HISTORY_FOCUS_SHAPE,
  DEFAULT_SUB_HISTORY_FOCUS_STYLE,
  DEFAULT_SUB_HISTORY_FONT_SIZE,
  DEFAULT_SUB_HISTORY_HEADER_MODE,
  DEFAULT_SUB_HISTORY_HIDE_MAIN_SUB,
  DEFAULT_SUB_HISTORY_LAYOUT,
  DEFAULT_SUB_HISTORY_LINE_CLICK_ACTION,
  DEFAULT_SUB_HISTORY_MATCH_THEME,
  DEFAULT_SUB_HISTORY_MAX_HEIGHT,
  DEFAULT_SUB_HISTORY_MAX_LINES,
  DEFAULT_SUB_HISTORY_OPACITY,
  DEFAULT_SUB_HISTORY_SCOPE,
  DEFAULT_SUB_HISTORY_SHOW_SECONDARY,
  DEFAULT_SUB_HISTORY_SHOW_TIMESTAMPS,
  DEFAULT_SUB_HISTORY_SPOKEN_KEEP_SEEN,
  DEFAULT_SUB_HISTORY_TEXT_COLOR,
  DEFAULT_SUB_HISTORY_TRIGGER_MODE,
  DEFAULT_SUB_HISTORY_WIDTH,
  SUB_HISTORY_AUTO_RETURN_PRESETS,
  SUB_HISTORY_BLUR_MAX,
  SUB_HISTORY_BLUR_MIN,
  SUB_HISTORY_CUSTOM_SIZE_MAX,
  SUB_HISTORY_CUSTOM_SIZE_MIN,
  SUB_HISTORY_FONT_SIZE_MAX,
  SUB_HISTORY_FONT_SIZE_MIN,
  SUB_HISTORY_MAX_HEIGHT_MAX,
  SUB_HISTORY_MAX_HEIGHT_MIN,
  SUB_HISTORY_OPACITY_MAX,
  SUB_HISTORY_OPACITY_MIN,
  SUB_HISTORY_WIDTH_MAX,
  SUB_HISTORY_WIDTH_MIN,
  sanitizeSubHistoryAutoReturnSec,
  sanitizeSubHistoryBlur,
  sanitizeSubHistoryColor,
  sanitizeSubHistoryCorner,
  sanitizeSubHistoryCustomCoord,
  sanitizeSubHistoryCustomSize,
  sanitizeSubHistoryFontSize,
  sanitizeSubHistoryHeaderMode,
  sanitizeSubHistoryHideMainSub,
  sanitizeSubHistoryHighlightShape,
  sanitizeSubHistoryHighlightStyle,
  sanitizeSubHistoryLayout,
  sanitizeSubHistoryLineClickAction,
  sanitizeSubHistoryMaxHeight,
  sanitizeSubHistoryOpacity,
  sanitizeSubHistoryOptionalColor,
  sanitizeSubHistoryScope,
  sanitizeSubHistorySpokenKeepSeen,
  sanitizeSubHistoryTriggerMode,
  sanitizeSubHistoryWidth,
  type SubHistoryCorner,
  type SubHistoryHeaderMode,
  type SubHistoryHighlightShape,
  type SubHistoryHighlightStyle,
  type SubHistoryLayout,
  type SubHistoryLineClickAction,
  type SubHistoryScope,
  type SubHistoryTriggerMode,
} from "@/lib/player/subtitle-history-config";
import {
  closeHistoryCustomizeBar,
  reportHistoryCustomizeBarRect,
  useSubtitleHistoryUiState,
} from "@/lib/player/subtitle-history-ui";
import { usePlayerMenuScope } from "@/lib/player/use-player-menu-scope";
import { useSettings } from "@/lib/settings";
import { ColorPopoverTrigger } from "@/views/settings/color-picker";

type CustomizeTab = "layout" | "appearance" | "highlights" | "behavior";

const LAYOUT_OPTIONS: ReadonlyArray<{ id: SubHistoryLayout; label: string }> = [
  { id: "right", label: "Right" },
  { id: "left", label: "Left" },
  { id: "above", label: "Above subs" },
  { id: "corner", label: "Corner" },
  { id: "custom", label: "Free" },
];

const CORNER_OPTIONS: ReadonlyArray<{ id: SubHistoryCorner; label: string }> = [
  { id: "top-right", label: "Top right" },
  { id: "top-left", label: "Top left" },
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom-left", label: "Bottom left" },
];

const HEADER_OPTIONS: ReadonlyArray<{ id: SubHistoryHeaderMode; label: string }> = [
  { id: "always", label: "Always show" },
  { id: "hover", label: "On hover" },
  { id: "hidden", label: "Clean" },
];

const HIGHLIGHT_STYLE_OPTIONS: ReadonlyArray<{ id: SubHistoryHighlightStyle; label: string }> = [
  { id: "left-bar", label: "Left bar" },
  { id: "text-marker", label: "Text highlight" },
  { id: "text-accent", label: "Text color" },
  { id: "underline", label: "Text underline" },
  { id: "outline", label: "Row outline" },
  { id: "soft-fill", label: "Row fill" },
  { id: "bar-and-fill", label: "Bar + fill" },
  { id: "outline-fill", label: "Outline + fill" },
  { id: "off", label: "Off" },
];

const HIGHLIGHT_SHAPE_OPTIONS: ReadonlyArray<{ id: SubHistoryHighlightShape; label: string }> = [
  { id: "sharp", label: "Sharp" },
  { id: "subtle", label: "Subtle" },
  { id: "rounded", label: "Rounded" },
  { id: "pill", label: "Pill" },
];

const SCOPE_OPTIONS: ReadonlyArray<{ id: SubHistoryScope; label: string }> = [
  { id: "spoken", label: "Spoken so far" },
  { id: "full", label: "Full track" },
];

const CLICK_OPTIONS: ReadonlyArray<{ id: SubHistoryLineClickAction; label: string }> = [
  { id: "seek", label: "Seek" },
  { id: "lookup", label: "Lookup" },
  { id: "copy", label: "Copy" },
  { id: "off", label: "Off" },
];

const TRIGGER_OPTIONS: ReadonlyArray<{ id: SubHistoryTriggerMode; label: string }> = [
  { id: "toggle", label: "Toggle" },
  { id: "hold", label: "Hold to peek" },
];

const DIAL_DEFAULTS: Record<string, () => Record<string, number>> = {
  width: () => ({ subHistoryWidth: DEFAULT_SUB_HISTORY_WIDTH }),
  maxHeight: () => ({ subHistoryMaxHeight: DEFAULT_SUB_HISTORY_MAX_HEIGHT }),
  customX: () => ({ subHistoryCustomX: DEFAULT_SUB_HISTORY_CUSTOM_X }),
  customY: () => ({ subHistoryCustomY: DEFAULT_SUB_HISTORY_CUSTOM_Y }),
  customW: () => ({ subHistoryCustomW: DEFAULT_SUB_HISTORY_CUSTOM_W }),
  customH: () => ({ subHistoryCustomH: DEFAULT_SUB_HISTORY_CUSTOM_H }),
  opacity: () => ({ subHistoryOpacity: DEFAULT_SUB_HISTORY_OPACITY }),
  blur: () => ({ subHistoryBlur: DEFAULT_SUB_HISTORY_BLUR }),
  fontSize: () => ({ subHistoryFontSize: DEFAULT_SUB_HISTORY_FONT_SIZE }),
};

export function SubtitleHistoryCustomizeBar() {
  const t = useT();
  const ui = useSubtitleHistoryUiState();
  const open = ui.customizeOpen;
  const styleBarOpen = useStyleBarOpen();
  const pictureBarOpen = usePictureBarOpen();
  const { settings, update } = useSettings();
  const [tab, setTab] = useState<CustomizeTab>("layout");
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && (styleBarOpen || pictureBarOpen)) {
      closeHistoryCustomizeBar();
    }
  }, [open, styleBarOpen, pictureBarOpen]);

  usePlayerMenuScope({
    open,
    kind: "player-menu",
    containerRef: barRef,
    onClose: closeHistoryCustomizeBar,
    keepChromeOpen: false,
  });

  // Measure real Customize bar bounds so the History panel never sits behind it.
  useLayoutEffect(() => {
    if (!open || !barRef.current) {
      reportHistoryCustomizeBarRect(null);
      return;
    }
    const el = barRef.current;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) {
        reportHistoryCustomizeBarRect(null);
        return;
      }
      reportHistoryCustomizeBarRect({
        left: Math.round(r.left),
        right: Math.round(r.right),
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
      });
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      reportHistoryCustomizeBarRect(null);
    };
  }, [open, tab, settings.subHistoryLayout]);

  const updateRef = useRef(update);
  updateRef.current = update;

  useEffect(() => {
    const bar = barRef.current;
    if (!open || !bar) return;
    const onContextAction = (e: Event) => {
      const target = e.target;
      if (target instanceof HTMLInputElement && target.dataset.historyDial) {
        const patcher = DIAL_DEFAULTS[target.dataset.historyDial];
        if (patcher) {
          e.preventDefault();
          updateRef.current(patcher());
        }
      }
    };
    bar.addEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
    return () => bar.removeEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
  }, [open]);

  if (!open) return null;

  const layout = sanitizeSubHistoryLayout(settings.subHistoryLayout);
  const corner = sanitizeSubHistoryCorner(settings.subHistoryCorner);
  const customX = sanitizeSubHistoryCustomCoord(
    settings.subHistoryCustomX,
    DEFAULT_SUB_HISTORY_CUSTOM_X,
  );
  const customY = sanitizeSubHistoryCustomCoord(
    settings.subHistoryCustomY,
    DEFAULT_SUB_HISTORY_CUSTOM_Y,
  );
  const customW = sanitizeSubHistoryCustomSize(
    settings.subHistoryCustomW,
    DEFAULT_SUB_HISTORY_CUSTOM_W,
  );
  const customH = sanitizeSubHistoryCustomSize(
    settings.subHistoryCustomH,
    DEFAULT_SUB_HISTORY_CUSTOM_H,
  );
  const matchTheme = settings.subHistoryMatchTheme !== false;
  const bgColor = sanitizeSubHistoryColor(settings.subHistoryBgColor, DEFAULT_SUB_HISTORY_BG_COLOR);
  const textColor = sanitizeSubHistoryColor(
    settings.subHistoryTextColor,
    DEFAULT_SUB_HISTORY_TEXT_COLOR,
  );
  const accentColor = sanitizeSubHistoryColor(
    settings.subHistoryAccentColor,
    DEFAULT_SUB_HISTORY_ACCENT_COLOR,
  );
  const opacityPct = Math.round(sanitizeSubHistoryOpacity(settings.subHistoryOpacity) * 100);
  const blur = sanitizeSubHistoryBlur(settings.subHistoryBlur);
  const fontSize = sanitizeSubHistoryFontSize(settings.subHistoryFontSize);
  const width = sanitizeSubHistoryWidth(settings.subHistoryWidth);
  const maxHeight = sanitizeSubHistoryMaxHeight(settings.subHistoryMaxHeight);
  const headerMode = sanitizeSubHistoryHeaderMode(settings.subHistoryHeaderMode);
  const currentStyle = sanitizeSubHistoryHighlightStyle(
    settings.subHistoryCurrentStyle,
    DEFAULT_SUB_HISTORY_CURRENT_STYLE,
  );
  const currentShape = sanitizeSubHistoryHighlightShape(
    settings.subHistoryCurrentShape,
    DEFAULT_SUB_HISTORY_CURRENT_SHAPE,
  );
  const currentColor = sanitizeSubHistoryOptionalColor(settings.subHistoryCurrentColor);
  const focusStyle = sanitizeSubHistoryHighlightStyle(
    settings.subHistoryFocusStyle,
    DEFAULT_SUB_HISTORY_FOCUS_STYLE,
  );
  const focusShape = sanitizeSubHistoryHighlightShape(
    settings.subHistoryFocusShape,
    DEFAULT_SUB_HISTORY_FOCUS_SHAPE,
  );
  const focusColor = sanitizeSubHistoryOptionalColor(settings.subHistoryFocusColor);
  const showTimestamps = settings.subHistoryShowTimestamps !== false;
  const showSecondary = settings.subHistoryShowSecondary !== false;
  const autoScroll = settings.subHistoryAutoScroll !== false;
  const keepSeen = sanitizeSubHistorySpokenKeepSeen(settings.subHistorySpokenKeepSeen);
  const autoReturnSec = sanitizeSubHistoryAutoReturnSec(settings.subHistoryAutoReturnSec);
  const hideMainSub = sanitizeSubHistoryHideMainSub(settings.subHistoryHideMainSub);
  const triggerMode = sanitizeSubHistoryTriggerMode(settings.subHistoryTriggerMode);
  const scope = sanitizeSubHistoryScope(settings.subHistoryScope);
  const lineClick = sanitizeSubHistoryLineClickAction(settings.subHistoryLineClickAction);

  const selectLayout = (next: SubHistoryLayout) => {
    if (next === "custom" && layout !== "custom") {
      const panel = document.querySelector<HTMLElement>("[data-hb-subtitle-history]");
      if (panel && window.innerWidth > 0 && window.innerHeight > 0) {
        const r = panel.getBoundingClientRect();
        update({
          subHistoryLayout: "custom",
          subHistoryCustomX: sanitizeSubHistoryCustomCoord(
            r.left / window.innerWidth,
            DEFAULT_SUB_HISTORY_CUSTOM_X,
          ),
          subHistoryCustomY: sanitizeSubHistoryCustomCoord(
            r.top / window.innerHeight,
            DEFAULT_SUB_HISTORY_CUSTOM_Y,
          ),
          subHistoryCustomW: sanitizeSubHistoryCustomSize(
            r.width / window.innerWidth,
            DEFAULT_SUB_HISTORY_CUSTOM_W,
          ),
          subHistoryCustomH: sanitizeSubHistoryCustomSize(
            r.height / window.innerHeight,
            DEFAULT_SUB_HISTORY_CUSTOM_H,
          ),
        });
        return;
      }
    }
    update({ subHistoryLayout: next });
  };

  const resetAll = () => {
    update({
      subHistoryLayout: DEFAULT_SUB_HISTORY_LAYOUT,
      subHistoryCorner: DEFAULT_SUB_HISTORY_CORNER,
      subHistoryCustomX: DEFAULT_SUB_HISTORY_CUSTOM_X,
      subHistoryCustomY: DEFAULT_SUB_HISTORY_CUSTOM_Y,
      subHistoryCustomW: DEFAULT_SUB_HISTORY_CUSTOM_W,
      subHistoryCustomH: DEFAULT_SUB_HISTORY_CUSTOM_H,
      subHistoryMatchTheme: DEFAULT_SUB_HISTORY_MATCH_THEME,
      subHistoryBgColor: DEFAULT_SUB_HISTORY_BG_COLOR,
      subHistoryTextColor: DEFAULT_SUB_HISTORY_TEXT_COLOR,
      subHistoryAccentColor: DEFAULT_SUB_HISTORY_ACCENT_COLOR,
      subHistoryOpacity: DEFAULT_SUB_HISTORY_OPACITY,
      subHistoryBlur: DEFAULT_SUB_HISTORY_BLUR,
      subHistoryFontSize: DEFAULT_SUB_HISTORY_FONT_SIZE,
      subHistoryWidth: DEFAULT_SUB_HISTORY_WIDTH,
      subHistoryMaxHeight: DEFAULT_SUB_HISTORY_MAX_HEIGHT,
      subHistoryMaxLines: DEFAULT_SUB_HISTORY_MAX_LINES,
      subHistoryShowTimestamps: DEFAULT_SUB_HISTORY_SHOW_TIMESTAMPS,
      subHistoryShowSecondary: DEFAULT_SUB_HISTORY_SHOW_SECONDARY,
      subHistoryAutoScroll: DEFAULT_SUB_HISTORY_AUTO_SCROLL,
      subHistoryScope: DEFAULT_SUB_HISTORY_SCOPE,
      subHistoryLineClickAction: DEFAULT_SUB_HISTORY_LINE_CLICK_ACTION,
      subHistoryCurrentStyle: DEFAULT_SUB_HISTORY_CURRENT_STYLE,
      subHistoryCurrentShape: DEFAULT_SUB_HISTORY_CURRENT_SHAPE,
      subHistoryCurrentColor: DEFAULT_SUB_HISTORY_CURRENT_COLOR,
      subHistoryFocusStyle: DEFAULT_SUB_HISTORY_FOCUS_STYLE,
      subHistoryFocusShape: DEFAULT_SUB_HISTORY_FOCUS_SHAPE,
      subHistoryFocusColor: DEFAULT_SUB_HISTORY_FOCUS_COLOR,
      subHistoryHeaderMode: DEFAULT_SUB_HISTORY_HEADER_MODE,
      subHistorySpokenKeepSeen: DEFAULT_SUB_HISTORY_SPOKEN_KEEP_SEEN,
      subHistoryAutoReturnSec: DEFAULT_SUB_HISTORY_AUTO_RETURN_SEC,
      subHistoryTriggerMode: DEFAULT_SUB_HISTORY_TRIGGER_MODE,
      subHistoryHideMainSub: DEFAULT_SUB_HISTORY_HIDE_MAIN_SUB,
    });
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center px-7 pt-[68px] animate-sub-bar-drop">
      <div
        ref={barRef}
        role="toolbar"
        aria-label={t("Customize subtitle history")}
        data-tv-focus-scope="true"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="pointer-events-auto flex max-w-[calc(100vw-56px)] flex-col gap-2.5 rounded-xl border border-edge-soft bg-elevated/95 px-3.5 py-2.5 text-ink shadow-[0_14px_40px_-14px_rgba(0,0,0,0.75)] backdrop-blur-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-raised p-0.5">
            {(
              [
                ["layout", "Layout"],
                ["appearance", "Appearance"],
                ["highlights", "Highlights"],
                ["behavior", "Behavior"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`h-8 rounded-md px-3 text-[12.5px] font-semibold transition-colors ${
                  tab === id
                    ? "bg-elevated text-ink shadow-sm ring-1 ring-edge-soft"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {t(label)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={resetAll}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-edge-soft px-2.5 text-[12px] font-medium text-ink-muted transition-colors hover:border-edge hover:text-ink"
            >
              <RotateCcw size={12} strokeWidth={2.2} />
              <span>{t("Reset defaults")}</span>
            </button>
            <button
              type="button"
              onClick={closeHistoryCustomizeBar}
              aria-label={t("Done")}
              title={t("Done")}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-raised hover:text-ink"
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>
        </div>

        {tab === "layout" && (
          <div className="flex flex-wrap items-center gap-4">
            <SegmentedGroup
              label={t("Layout")}
              value={layout}
              options={LAYOUT_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
              onChange={selectLayout}
            />
            {layout === "corner" && (
              <SegmentedGroup
                label={t("Corner")}
                value={corner}
                options={CORNER_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
                onChange={(v) => update({ subHistoryCorner: v })}
              />
            )}
            {layout === "custom" ? (
              <>
                <DialSlider
                  dial="customX"
                  label={t("Position X")}
                  value={Math.round(customX * 100)}
                  min={0}
                  max={100}
                  step={1}
                  suffix="%"
                  onChange={(n) => update({ subHistoryCustomX: Math.round(n) / 100 })}
                />
                <DialSlider
                  dial="customY"
                  label={t("Position Y")}
                  value={Math.round(customY * 100)}
                  min={0}
                  max={100}
                  step={1}
                  suffix="%"
                  onChange={(n) => update({ subHistoryCustomY: Math.round(n) / 100 })}
                />
                <DialSlider
                  dial="customW"
                  label={t("Width")}
                  value={Math.round(customW * 100)}
                  min={Math.round(SUB_HISTORY_CUSTOM_SIZE_MIN * 100)}
                  max={Math.round(SUB_HISTORY_CUSTOM_SIZE_MAX * 100)}
                  step={1}
                  suffix="%"
                  onChange={(n) => update({ subHistoryCustomW: Math.round(n) / 100 })}
                />
                <DialSlider
                  dial="customH"
                  label={t("Height")}
                  value={Math.round(customH * 100)}
                  min={Math.round(SUB_HISTORY_CUSTOM_SIZE_MIN * 100)}
                  max={Math.round(SUB_HISTORY_CUSTOM_SIZE_MAX * 100)}
                  step={1}
                  suffix="%"
                  onChange={(n) => update({ subHistoryCustomH: Math.round(n) / 100 })}
                />
                <button
                  type="button"
                  onClick={() =>
                    update({
                      subHistoryCustomX: Math.max(0, Math.round(((1 - customW) / 2) * 100) / 100),
                      subHistoryCustomY: Math.max(0, Math.round(((1 - customH) / 2) * 100) / 100),
                    })
                  }
                  className="h-8 rounded-lg border border-edge-soft px-2.5 text-[12px] font-medium text-ink-muted transition-colors hover:border-edge hover:text-ink"
                >
                  {t("Center")}
                </button>
              </>
            ) : (
              <>
                <DialSlider
                  dial="width"
                  label={t("Width")}
                  value={width}
                  min={SUB_HISTORY_WIDTH_MIN}
                  max={SUB_HISTORY_WIDTH_MAX}
                  step={10}
                  suffix="px"
                  onChange={(n) => update({ subHistoryWidth: n })}
                />
                <DialSlider
                  dial="maxHeight"
                  label={t("Max height")}
                  value={maxHeight}
                  min={SUB_HISTORY_MAX_HEIGHT_MIN}
                  max={SUB_HISTORY_MAX_HEIGHT_MAX}
                  step={5}
                  suffix="%"
                  onChange={(n) => update({ subHistoryMaxHeight: n })}
                />
              </>
            )}
          </div>
        )}

        {tab === "appearance" && (
          <div className="flex flex-wrap items-center gap-4">
            <ToggleChip
              label={t("Match Harbor theme")}
              on={matchTheme}
              onToggle={() => update({ subHistoryMatchTheme: !matchTheme })}
            />
            {!matchTheme && (
              <div className="flex flex-wrap items-center gap-2">
                <ColorPopoverTrigger
                  value={bgColor}
                  onChange={(c) => update({ subHistoryBgColor: c })}
                  label={t("Background")}
                  direction="down"
                  portal
                  playerScope
                />
                <ColorPopoverTrigger
                  value={textColor}
                  onChange={(c) => update({ subHistoryTextColor: c })}
                  label={t("Text")}
                  direction="down"
                  portal
                  playerScope
                />
                <ColorPopoverTrigger
                  value={accentColor}
                  onChange={(c) => update({ subHistoryAccentColor: c })}
                  label={t("Accent")}
                  direction="down"
                  portal
                  playerScope
                />
              </div>
            )}
            <DialSlider
              dial="opacity"
              label={t("Opacity")}
              value={opacityPct}
              min={Math.round(SUB_HISTORY_OPACITY_MIN * 100)}
              max={Math.round(SUB_HISTORY_OPACITY_MAX * 100)}
              step={2}
              suffix="%"
              onChange={(n) => update({ subHistoryOpacity: Math.round(n) / 100 })}
            />
            <DialSlider
              dial="blur"
              label={t("Blur")}
              value={blur}
              min={SUB_HISTORY_BLUR_MIN}
              max={SUB_HISTORY_BLUR_MAX}
              step={1}
              suffix="px"
              onChange={(n) => update({ subHistoryBlur: n })}
            />
            <DialSlider
              dial="fontSize"
              label={t("Font size")}
              value={fontSize}
              min={SUB_HISTORY_FONT_SIZE_MIN}
              max={SUB_HISTORY_FONT_SIZE_MAX}
              step={1}
              suffix="px"
              onChange={(n) => update({ subHistoryFontSize: n })}
            />
            <SegmentedGroup
              label={t("Header")}
              value={headerMode}
              options={HEADER_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
              onChange={(v) => update({ subHistoryHeaderMode: v })}
            />
          </div>
        )}

        {tab === "highlights" && (
          <div className="flex flex-col gap-2">
            <HighlightEditorRow
              title={t("Current line")}
              style={currentStyle}
              shape={currentShape}
              color={currentColor}
              fallbackColor={accentColor}
              onStyleChange={(v) => update({ subHistoryCurrentStyle: v })}
              onShapeChange={(v) => update({ subHistoryCurrentShape: v })}
              onColorChange={(v) => update({ subHistoryCurrentColor: v })}
            />
            <HighlightEditorRow
              title={t("Selection / focus")}
              style={focusStyle}
              shape={focusShape}
              color={focusColor}
              fallbackColor={accentColor}
              onStyleChange={(v) => update({ subHistoryFocusStyle: v })}
              onShapeChange={(v) => update({ subHistoryFocusShape: v })}
              onColorChange={(v) => update({ subHistoryFocusColor: v })}
            />
          </div>
        )}

        {tab === "behavior" && (
          <div className="flex flex-wrap items-center gap-3">
            <ToggleChip
              label={t("Show timestamps")}
              on={showTimestamps}
              onToggle={() => update({ subHistoryShowTimestamps: !showTimestamps })}
            />
            <ToggleChip
              label={t("Show secondary subtitle")}
              on={showSecondary}
              onToggle={() => update({ subHistoryShowSecondary: !showSecondary })}
            />
            <ToggleChip
              label={t("Auto-scroll")}
              on={autoScroll}
              onToggle={() => update({ subHistoryAutoScroll: !autoScroll })}
            />
            <ToggleChip
              label={t("Keep reached lines")}
              on={keepSeen}
              onToggle={() => update({ subHistorySpokenKeepSeen: !keepSeen })}
            />
            <ToggleChip
              label={t("Hide main subtitle")}
              on={hideMainSub}
              onToggle={() => update({ subHistoryHideMainSub: !hideMainSub })}
            />
            <div className="flex items-center gap-2">
              <span className="text-[11.5px] font-semibold text-ink-muted">{t("Auto-return")}</span>
              <select
                aria-label={t("Auto-return")}
                value={String(autoReturnSec)}
                onChange={(e) =>
                  update({ subHistoryAutoReturnSec: sanitizeSubHistoryAutoReturnSec(Number(e.target.value)) })
                }
                className="h-8 rounded-lg border border-edge-soft bg-raised px-2 text-[12px] font-medium text-ink outline-none focus:border-accent"
              >
                {SUB_HISTORY_AUTO_RETURN_PRESETS.map((sec) => (
                  <option key={sec} value={String(sec)}>
                    {sec === 0 ? t("Off") : `${sec}s`}
                  </option>
                ))}
              </select>
            </div>
            <SegmentedGroup
              label={t("Shortcut")}
              value={triggerMode}
              options={TRIGGER_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
              onChange={(v) => update({ subHistoryTriggerMode: v })}
            />
            <SegmentedGroup
              label={t("Scope")}
              value={scope}
              options={SCOPE_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
              onChange={(v) => update({ subHistoryScope: v })}
            />
            <SegmentedGroup
              label={t("Line click")}
              value={lineClick}
              options={CLICK_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
              onChange={(v) => update({ subHistoryLineClickAction: v })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function HighlightEditorRow({
  title,
  style,
  shape,
  color,
  fallbackColor,
  onStyleChange,
  onShapeChange,
  onColorChange,
}: {
  title: string;
  style: SubHistoryHighlightStyle;
  shape: SubHistoryHighlightShape;
  color: string;
  fallbackColor: string;
  onStyleChange: (v: SubHistoryHighlightStyle) => void;
  onShapeChange: (v: SubHistoryHighlightShape) => void;
  onColorChange: (v: string) => void;
}) {
  const t = useT();
  const useAccent = !color;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-edge-soft/60 bg-raised/50 px-2.5 py-1.5">
      <span className="min-w-[118px] text-[12px] font-semibold text-ink">{title}</span>
      <select
        aria-label={title}
        value={style}
        onChange={(e) => onStyleChange(e.target.value as SubHistoryHighlightStyle)}
        className="h-8 rounded-lg border border-edge-soft bg-raised px-2 text-[12px] font-medium text-ink outline-none focus:border-accent"
      >
        {HIGHLIGHT_STYLE_OPTIONS.map((o) => (
          <option key={o.id} value={o.id}>
            {t(o.label)}
          </option>
        ))}
      </select>
      <SegmentedGroup
        label={t("Shape")}
        value={shape}
        options={HIGHLIGHT_SHAPE_OPTIONS.map((o) => ({ id: o.id, label: t(o.label) }))}
        onChange={onShapeChange}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onColorChange(useAccent ? fallbackColor : "")}
          className={`h-8 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors ${
            useAccent
              ? "border-accent/40 bg-accent/15 text-ink"
              : "border-edge-soft bg-raised text-ink-muted hover:text-ink"
          }`}
        >
          {t("Accent")}
        </button>
        <ColorPopoverTrigger
          value={color || fallbackColor}
          onChange={onColorChange}
          label={color ? color.toUpperCase() : t("Custom")}
          highlighted={!useAccent}
          direction="down"
          portal
          playerScope
        />
      </div>
    </div>
  );
}

function SegmentedGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: ReadonlyArray<{ id: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[11.5px] font-semibold text-ink-muted">{label}</span>
      <div className="flex items-center rounded-lg bg-raised p-0.5">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={value === opt.id}
            className={`h-8 rounded-md px-2.5 text-[12px] font-medium transition-colors ${
              value === opt.id
                ? "bg-elevated text-ink ring-1 ring-edge-soft"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function ToggleChip({
  label,
  on,
  onToggle,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={on}
      className={`flex h-9 items-center gap-2 rounded-lg border px-3 text-[12px] font-semibold transition-colors ${
        on
          ? "border-accent/40 bg-accent/15 text-ink"
          : "border-edge-soft bg-raised text-ink-muted hover:text-ink"
      }`}
    >
      <span
        aria-hidden
        className={`h-2 w-2 rounded-full ${on ? "bg-accent" : "bg-ink-subtle/40"}`}
      />
      {label}
    </button>
  );
}

function DialSlider({
  dial,
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  dial: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (n: number) => void;
}) {
  const inputId = `history-customize-${dial}`;
  return (
    <div className="flex min-w-[138px] flex-col gap-1">
      <div className="flex items-center justify-between gap-2 text-[11.5px]">
        <label htmlFor={inputId} className="font-semibold text-ink-muted">
          {label}
        </label>
        <span className="tabular-nums text-ink-subtle">
          {value}
          {suffix}
        </span>
      </div>
      <input
        id={inputId}
        type="range"
        data-history-dial={dial}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(n);
        }}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-raised accent-ink"
      />
    </div>
  );
}
