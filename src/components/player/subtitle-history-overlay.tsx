import { defaultRangeExtractor, useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowDown,
  ArrowUp,
  Check,
  History,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { GAMEPAD_SCROLL_EVENT } from "@/lib/gamepad/scroll-target";
import { useAiSubtitlesHandle } from "@/components/player/subtitle-menu/ai-subtitles-store";
import { useT } from "@/lib/i18n";
import { aiExplainReady, explainWord } from "@/lib/mining/ai-explain";
import { miningAvailable } from "@/lib/mining/dictionary";
import { useLookupLanguage } from "@/lib/mining/lookup-language";
import type { PlayerBridge, PlayerSnapshot } from "@/lib/player/bridge";
import { usePlayerControlsInset } from "@/lib/player/controls-inset";
import { registerPlayerScope } from "@/lib/player/input-scope";
import {
  enterLookupNavSession,
  exitLookupNavSession,
  firstWord,
  getLookupNavOwner,
  landingWordForLines,
  markLookupPlayTransition,
  nextWord,
  onLookupCommand,
  prevWord,
  setLookupPopupOpen,
  useLookupNavSession,
  wordLength,
  wordOnOtherLine,
  type WordPos,
} from "@/lib/player/lookup-nav";
import { setSubsSuppressedByHistory } from "@/lib/player/subs-hidden";
import { useSubtitleBottomClearance } from "@/lib/player/subtitle-bounds";
import {
  computeRowScrollAdjustment,
  shouldAutoFollowSubtitleHistory,
  shouldAutoReturnSubtitleHistory,
  useSubtitleHistoryCollector,
  useSubtitleHistoryView,
  type SubtitleHistoryEntry,
  type SubtitleHistoryStore,
} from "@/lib/player/subtitle-history";
import {
  DEFAULT_SUB_HISTORY_ACCENT_COLOR,
  DEFAULT_SUB_HISTORY_BG_COLOR,
  DEFAULT_SUB_HISTORY_CURRENT_SHAPE,
  DEFAULT_SUB_HISTORY_CURRENT_STYLE,
  DEFAULT_SUB_HISTORY_CUSTOM_H,
  DEFAULT_SUB_HISTORY_CUSTOM_W,
  DEFAULT_SUB_HISTORY_CUSTOM_X,
  DEFAULT_SUB_HISTORY_CUSTOM_Y,
  DEFAULT_SUB_HISTORY_FOCUS_SHAPE,
  DEFAULT_SUB_HISTORY_FOCUS_STYLE,
  DEFAULT_SUB_HISTORY_TEXT_COLOR,
  highlightShapeRadiusPx,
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
  sanitizeSubHistoryMaxLines,
  sanitizeSubHistoryOpacity,
  sanitizeSubHistoryOptionalColor,
  sanitizeSubHistoryScope,
  sanitizeSubHistorySpokenKeepSeen,
  sanitizeSubHistoryWidth,
  sanitizeSubLookupControllerPointerMode,
  sanitizeSubLookupEdgePrevLanding,
  type SubHistoryHighlightShape,
  type SubHistoryHighlightStyle,
  type SubHistoryLineClickAction,
} from "@/lib/player/subtitle-history-config";
import { computeSubtitleHistoryLayout } from "@/lib/player/subtitle-history-layout";
import {
  clearSubtitleHistoryTargetEntry,
  closeSubtitleHistory,
  latchSubtitleHistory,
  onSubtitleHistoryCommand,
  openHistoryCustomizeBar,
  setSubtitleHistoryMode,
  unfocusSubtitleHistory,
  useHistoryCustomizeBarRect,
  useSubtitleHistoryUiState,
} from "@/lib/player/subtitle-history-ui";
import { setWordSelection } from "@/lib/player/word-selection";
import { useSettings } from "@/lib/settings";
import { lineSeparator } from "./lookup/interactive-subtitle";
import { LookupPopup } from "./lookup/lookup-popup";
import { LookupTextLine } from "./lookup/lookup-text-line";
import {
  useSubtitleLookup,
  type LookupControls,
  type LookupHit,
} from "./lookup/use-subtitle-lookup";

const EMPTY_LINES: string[] = [];
const VIEWPORT_MARGIN = 12;
const CUSTOM_MIN_W = 220;
const CUSTOM_MIN_H = 120;

type HighlightSpec = {
  style: SubHistoryHighlightStyle;
  shape: SubHistoryHighlightShape;
  color: string;
};

type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

type DragRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type InteractionState =
  | {
      kind: "move";
      startX: number;
      startY: number;
      origin: DragRect;
    }
  | {
      kind: "resize";
      dir: ResizeDir;
      startX: number;
      startY: number;
      origin: DragRect;
    };

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function formatTimestamp(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function findNextSelectableEntry(
  entries: SubtitleHistoryEntry[],
  fromIndex: number,
  dir: 1 | -1,
): number {
  for (let i = fromIndex + dir; i >= 0 && i < entries.length; i += dir) {
    if (firstWord(entries[i]!.lines)) return i;
  }
  return -1;
}

function effectiveClipRange(entry: SubtitleHistoryEntry): { start: number; end: number } {
  const start = Math.max(0, entry.playbackStartSec);
  const end =
    entry.playbackEndSec != null && entry.playbackEndSec > start + 0.15
      ? entry.playbackEndSec
      : start + 2.5;
  return { start, end };
}

function resolveColorHex(optionalColor: string, accentHex: string): string {
  return optionalColor || accentHex;
}

function softTint(color: string, pct: number): string {
  return `color-mix(in srgb, ${color} ${pct}%, transparent)`;
}

function isRowFillStyle(style: SubHistoryHighlightStyle): boolean {
  return (
    style === "outline" ||
    style === "soft-fill" ||
    style === "bar-and-fill" ||
    style === "outline-fill"
  );
}

function isInlineTextStyle(style: SubHistoryHighlightStyle): boolean {
  return style === "text-marker" || style === "text-accent" || style === "underline";
}

function hasLeftBarStyle(style: SubHistoryHighlightStyle): boolean {
  return style === "left-bar" || style === "bar-and-fill";
}

function buildRowVisualStyle(params: {
  isCurrent: boolean;
  isFocused: boolean;
  current: HighlightSpec;
  focus: HighlightSpec;
  accentHex: string;
  multiline: boolean;
}): {
  rowStyle: CSSProperties;
  leftBarColor: string | null;
  inlineStyle: CSSProperties | undefined;
} {
  const { isCurrent, isFocused, current, focus, accentHex, multiline } = params;
  const currentActive = isCurrent && current.style !== "off";
  const focusActive = isFocused && focus.style !== "off";

  const currentColor = resolveColorHex(current.color, accentHex);
  const focusColor = resolveColorHex(focus.color, accentHex);

  let background: string | undefined;
  let borderRadius = highlightShapeRadiusPx(
    focusActive ? focus.shape : current.shape,
    multiline,
  );
  let boxShadow: string | undefined;
  let leftBarColor: string | null = null;
  let inlineStyle: CSSProperties | undefined;

  if (currentActive) {
    if (hasLeftBarStyle(current.style)) {
      leftBarColor = currentColor;
    }
    if (current.style === "soft-fill" || current.style === "bar-and-fill") {
      background = softTint(currentColor, current.color ? 14 : 11);
      borderRadius = highlightShapeRadiusPx(current.shape, multiline);
    } else if (current.style === "outline") {
      boxShadow = `inset 0 0 0 1px ${softTint(currentColor, 78)}`;
      borderRadius = highlightShapeRadiusPx(current.shape, multiline);
    } else if (current.style === "outline-fill") {
      background = softTint(currentColor, 14);
      boxShadow = `inset 0 0 0 1px ${softTint(currentColor, 82)}`;
      borderRadius = highlightShapeRadiusPx(current.shape, multiline);
    } else if (isInlineTextStyle(current.style)) {
      inlineStyle = applyInlineHighlight({}, current.style, current.shape, currentColor, multiline);
    }
  }

  if (focusActive) {
    if (hasLeftBarStyle(focus.style)) {
      leftBarColor = focusColor;
    }
    if (isRowFillStyle(focus.style)) {
      borderRadius = highlightShapeRadiusPx(focus.shape, multiline);
    }
    if (focus.style === "soft-fill" || focus.style === "bar-and-fill") {
      background = softTint(focusColor, 18);
    } else if (focus.style === "outline") {
      boxShadow = `inset 0 0 0 1.5px ${focusColor}`;
    } else if (focus.style === "outline-fill") {
      background = softTint(focusColor, 18);
      boxShadow = `inset 0 0 0 1.5px ${focusColor}`;
    } else if (isInlineTextStyle(focus.style)) {
      inlineStyle = applyInlineHighlight(
        inlineStyle ?? {},
        focus.style,
        focus.shape,
        focusColor,
        multiline,
      );
    }
  }

  const rowStyle: CSSProperties = {
    borderRadius,
    ...(background ? { background } : {}),
    ...(boxShadow ? { boxShadow } : {}),
  };

  return { rowStyle, leftBarColor, inlineStyle };
}

function applyInlineHighlight(
  base: CSSProperties,
  style: SubHistoryHighlightStyle,
  shape: SubHistoryHighlightShape,
  color: string,
  multiline: boolean,
): CSSProperties {
  const next: CSSProperties = { ...base };
  if (style === "text-marker") {
    next.background = softTint(color, 26);
    next.borderRadius = highlightShapeRadiusPx(shape, multiline);
    next.padding = "0.06em 0.28em";
    next.boxDecorationBreak = "clone";
    next.WebkitBoxDecorationBreak = "clone";
  } else if (style === "text-accent") {
    next.color = color;
    next.fontWeight = 600;
  } else if (style === "underline") {
    next.textDecorationLine = "underline";
    next.textDecorationColor = color;
    next.textDecorationThickness = "2px";
    next.textUnderlineOffset = "3px";
  }
  return next;
}

function scanModifierHeld(
  scanKey: "none" | "shift" | "ctrl" | "alt",
  e: { shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey?: boolean },
): boolean {
  if (scanKey === "shift") return e.shiftKey;
  if (scanKey === "ctrl") return e.ctrlKey || !!e.metaKey;
  if (scanKey === "alt") return e.altKey;
  return false;
}

function computeInteractionRect(
  interaction: InteractionState,
  clientX: number,
  clientY: number,
  vw: number,
  vh: number,
): DragRect {
  const dx = clientX - interaction.startX;
  const dy = clientY - interaction.startY;
  const o = interaction.origin;
  const maxW = Math.max(CUSTOM_MIN_W, vw - VIEWPORT_MARGIN * 2);
  const maxH = Math.max(CUSTOM_MIN_H, vh - VIEWPORT_MARGIN * 2);

  if (interaction.kind === "move") {
    const width = clamp(o.width, CUSTOM_MIN_W, maxW);
    const height = clamp(o.height, CUSTOM_MIN_H, maxH);
    const left = clamp(o.left + dx, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vw - width - VIEWPORT_MARGIN));
    const top = clamp(o.top + dy, VIEWPORT_MARGIN, Math.max(VIEWPORT_MARGIN, vh - height - VIEWPORT_MARGIN));
    return { left: Math.round(left), top: Math.round(top), width: Math.round(width), height: Math.round(height) };
  }

  let left = o.left;
  let right = o.left + o.width;
  let top = o.top;
  let bottom = o.top + o.height;
  const dir = interaction.dir;

  if (dir.includes("e")) {
    right = clamp(right + dx, left + CUSTOM_MIN_W, vw - VIEWPORT_MARGIN);
  }
  if (dir.includes("w")) {
    left = clamp(left + dx, VIEWPORT_MARGIN, right - CUSTOM_MIN_W);
  }
  if (dir.includes("s")) {
    bottom = clamp(bottom + dy, top + CUSTOM_MIN_H, vh - VIEWPORT_MARGIN);
  }
  if (dir.includes("n")) {
    top = clamp(top + dy, VIEWPORT_MARGIN, bottom - CUSTOM_MIN_H);
  }

  return {
    left: Math.round(left),
    top: Math.round(top),
    width: Math.round(right - left),
    height: Math.round(bottom - top),
  };
}

export function SubtitleHistoryOverlay({
  bridgeRef,
  snap,
  lookupControls,
  seekTo,
  chromeVisible,
  tenFoot = false,
  subAssNative,
  topLeftOccupied = false,
  topRightOccupied = false,
  bottomLeftOccupied = false,
  bottomRightOccupied = false,
  mainSubtitleHidden = false,
  enabled = true,
}: {
  bridgeRef: RefObject<PlayerBridge | null>;
  snap: PlayerSnapshot;
  lookupControls?: LookupControls;
  seekTo: (sec: number) => void;
  chromeVisible: boolean;
  tenFoot?: boolean;
  subAssNative: boolean;
  topLeftOccupied?: boolean;
  topRightOccupied?: boolean;
  bottomLeftOccupied?: boolean;
  bottomRightOccupied?: boolean;
  mainSubtitleHidden?: boolean;
  enabled?: boolean;
}) {
  const { settings } = useSettings();
  const ui = useSubtitleHistoryUiState();
  const store = useSubtitleHistoryCollector(bridgeRef, snap, enabled);
  const hideMainSub = sanitizeSubHistoryHideMainSub(settings.subHistoryHideMainSub);

  useEffect(() => {
    setSubsSuppressedByHistory(enabled && ui.open && hideMainSub);
    return () => setSubsSuppressedByHistory(false);
  }, [enabled, ui.open, hideMainSub]);

  if (!enabled || !ui.open) return null;

  return (
    <SubtitleHistoryPanel
      store={store}
      snap={snap}
      lookupControls={lookupControls}
      seekTo={seekTo}
      chromeVisible={chromeVisible}
      tenFoot={tenFoot}
      subAssNative={subAssNative}
      topLeftOccupied={topLeftOccupied}
      topRightOccupied={topRightOccupied}
      bottomLeftOccupied={bottomLeftOccupied}
      bottomRightOccupied={bottomRightOccupied}
      mainSubtitleHidden={mainSubtitleHidden}
    />
  );
}

type SubtitleHistoryRowProps = {
  entry: SubtitleHistoryEntry;
  index: number;
  isCurrent: boolean;
  isFocused: boolean;
  isCopied: boolean;
  entryHit: LookupHit | null;
  markRef: RefObject<HTMLSpanElement | null>;
  showTimestamps: boolean;
  showSecondary: boolean;
  fontSize: number;
  lineClickAction: SubHistoryLineClickAction;
  currentHighlight: HighlightSpec;
  focusHighlight: HighlightSpec;
  accentHex: string;
  accentSoft: string;
  mutedColor: string;
  highlightBg: string;
  subtleSurfaceBg: string;
  floatingTextShadow?: string;
  measureElement: (node: HTMLElement | null) => void;
  onRowClick: (entry: SubtitleHistoryEntry, e: ReactPointerEvent | React.MouseEvent) => void;
  onSeekTimestamp: (sec: number) => void;
  seekTitle: string;
  copiedLabel: string;
};

const SubtitleHistoryRow = memo(function SubtitleHistoryRow({
  entry,
  index,
  isCurrent,
  isFocused,
  isCopied,
  entryHit,
  markRef,
  showTimestamps,
  showSecondary,
  fontSize,
  lineClickAction,
  currentHighlight,
  focusHighlight,
  accentHex,
  accentSoft,
  mutedColor,
  highlightBg,
  subtleSurfaceBg,
  floatingTextShadow,
  measureElement,
  onRowClick,
  onSeekTimestamp,
  seekTitle,
  copiedLabel,
}: SubtitleHistoryRowProps) {
  const multiline = entry.lines.length > 1 || (showSecondary && !!entry.secondaryText);
  const { rowStyle, leftBarColor, inlineStyle } = buildRowVisualStyle({
    isCurrent,
    isFocused,
    current: currentHighlight,
    focus: focusHighlight,
    accentHex,
    multiline,
  });
  const isClickable = lineClickAction !== "off";

  return (
    <div
      ref={measureElement}
      data-index={index}
      data-hb-history-row={entry.id}
      onClick={(e) => onRowClick(entry, e)}
      className={`group relative flex items-start gap-2.5 px-2.5 py-1.5 ${
        isClickable ? "cursor-pointer" : "cursor-text"
      }`}
      style={{
        ...rowStyle,
        ...(floatingTextShadow ? { textShadow: floatingTextShadow } : {}),
      }}
    >
      {leftBarColor && (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-1 left-0.5 top-1 w-[3px] rounded-full"
          style={{ background: leftBarColor }}
        />
      )}

      {showTimestamps && (
        <button
          type="button"
          tabIndex={-1}
          title={seekTitle}
          onClick={(e) => {
            e.stopPropagation();
            onSeekTimestamp(entry.playbackStartSec);
          }}
          className="mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums opacity-80 hover:opacity-100"
          style={{
            background: isCurrent ? accentSoft : subtleSurfaceBg,
            color: isCurrent ? accentHex : mutedColor,
          }}
        >
          {formatTimestamp(entry.playbackStartSec)}
        </button>
      )}

      <div className="min-w-0 flex-1 leading-snug" style={{ fontSize: `${fontSize}px` }}>
        <div className="break-words font-medium">
          {entry.lines.map((line, i) => (
            <LookupTextLine
              key={i}
              entryId={entry.id}
              index={i}
              text={line}
              hit={entryHit}
              markRef={markRef}
              visible
              highlightBg={highlightBg}
              inlineStyle={inlineStyle}
            />
          ))}
        </div>
        {showSecondary && entry.secondaryText && (
          <div
            className="mt-0.5 flex items-baseline gap-1.5 break-words"
            style={{
              fontSize: `${Math.max(10, Math.round(fontSize * 0.82))}px`,
              color: mutedColor,
            }}
          >
            <span className="shrink-0 text-[9px] font-bold uppercase tracking-wider opacity-70">
              2ND
            </span>
            <span>{entry.secondaryText}</span>
          </div>
        )}
      </div>

      {isCopied && (
        <span
          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
          style={{ background: accentSoft, color: accentHex }}
        >
          <Check size={10} strokeWidth={2.6} />
          {copiedLabel}
        </span>
      )}
    </div>
  );
});

function SubtitleHistoryPanel({
  store,
  snap,
  lookupControls,
  seekTo,
  chromeVisible,
  tenFoot,
  subAssNative,
  topLeftOccupied,
  topRightOccupied,
  bottomLeftOccupied,
  bottomRightOccupied,
  mainSubtitleHidden,
}: {
  store: SubtitleHistoryStore;
  snap: PlayerSnapshot;
  lookupControls?: LookupControls;
  seekTo: (sec: number) => void;
  chromeVisible: boolean;
  tenFoot: boolean;
  subAssNative: boolean;
  topLeftOccupied: boolean;
  topRightOccupied: boolean;
  bottomLeftOccupied: boolean;
  bottomRightOccupied: boolean;
  mainSubtitleHidden: boolean;
}) {
  "use no memo";
  const t = useT();
  const { settings, update } = useSettings();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const ui = useSubtitleHistoryUiState();
  const customizeBarRect = useHistoryCustomizeBarRect();
  const lookupSession = useLookupNavSession();
  const lookupLanguage = useLookupLanguage(settings);
  const lookupLanguageRef = useRef(lookupLanguage);
  lookupLanguageRef.current = lookupLanguage;

  const scope = sanitizeSubHistoryScope(settings.subHistoryScope);
  const maxLines = sanitizeSubHistoryMaxLines(settings.subHistoryMaxLines);
  const keepSeen = sanitizeSubHistorySpokenKeepSeen(settings.subHistorySpokenKeepSeen);
  const layoutKind = sanitizeSubHistoryLayout(settings.subHistoryLayout);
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
  const opacity = sanitizeSubHistoryOpacity(settings.subHistoryOpacity);
  const blur = sanitizeSubHistoryBlur(settings.subHistoryBlur);
  const fontSize = sanitizeSubHistoryFontSize(settings.subHistoryFontSize);
  const width = sanitizeSubHistoryWidth(settings.subHistoryWidth);
  const maxHeightPct = sanitizeSubHistoryMaxHeight(settings.subHistoryMaxHeight);
  const showTimestamps = settings.subHistoryShowTimestamps !== false;
  const showSecondary = settings.subHistoryShowSecondary !== false;
  const autoScroll = settings.subHistoryAutoScroll !== false;
  const autoReturnSec = sanitizeSubHistoryAutoReturnSec(settings.subHistoryAutoReturnSec);
  const lineClickAction = sanitizeSubHistoryLineClickAction(settings.subHistoryLineClickAction);
  const headerMode = sanitizeSubHistoryHeaderMode(settings.subHistoryHeaderMode);
  const currentHighlight = useMemo<HighlightSpec>(
    () => ({
      style: sanitizeSubHistoryHighlightStyle(
        settings.subHistoryCurrentStyle,
        DEFAULT_SUB_HISTORY_CURRENT_STYLE,
      ),
      shape: sanitizeSubHistoryHighlightShape(
        settings.subHistoryCurrentShape,
        DEFAULT_SUB_HISTORY_CURRENT_SHAPE,
      ),
      color: sanitizeSubHistoryOptionalColor(settings.subHistoryCurrentColor),
    }),
    [
      settings.subHistoryCurrentStyle,
      settings.subHistoryCurrentShape,
      settings.subHistoryCurrentColor,
    ],
  );
  const focusHighlight = useMemo<HighlightSpec>(
    () => ({
      style: sanitizeSubHistoryHighlightStyle(
        settings.subHistoryFocusStyle,
        DEFAULT_SUB_HISTORY_FOCUS_STYLE,
      ),
      shape: sanitizeSubHistoryHighlightShape(
        settings.subHistoryFocusShape,
        DEFAULT_SUB_HISTORY_FOCUS_SHAPE,
      ),
      color: sanitizeSubHistoryOptionalColor(settings.subHistoryFocusColor),
    }),
    [
      settings.subHistoryFocusStyle,
      settings.subHistoryFocusShape,
      settings.subHistoryFocusColor,
    ],
  );
  const stayOpen = settings.subLookupStayOpen;

  const { entries, activeEntryIdx, activeEntryId, hasFullTrack, totalCount } =
    useSubtitleHistoryView(store, {
      scope,
      maxLines,
      keepSeen,
      active: true,
    });
  const entriesRef = useRef(entries);
  entriesRef.current = entries;
  const activeEntryIdxRef = useRef(activeEntryIdx);
  activeEntryIdxRef.current = activeEntryIdx;
  const activeEntryIdRef = useRef(activeEntryId);
  activeEntryIdRef.current = activeEntryId;

  const entryIndexById = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 0; i < entries.length; i++) {
      map.set(entries[i]!.id, i);
    }
    return map;
  }, [entries]);
  const entryIndexByIdRef = useRef(entryIndexById);
  entryIndexByIdRef.current = entryIndexById;

  const aiHandle = useAiSubtitlesHandle();
  const aiState = aiHandle?.state;
  const aiPillActive = Boolean(
    aiState &&
      aiState.enabled &&
      aiState.available &&
      !aiState.isLive &&
      aiState.progressIndicatorVisibility !== "hidden" &&
      (aiState.progressIndicatorVisibility !== "controls" || chromeVisible) &&
      (aiState.job != null || aiState.readyBanner != null),
  );

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Keep controlsInsetFraction + subtitleBottomClearancePx live for presets.
  const controlsInsetFraction = usePlayerControlsInset();
  const subtitleBottomClearancePx = useSubtitleBottomClearance();
  const effectiveLayoutGeo = useMemo(
    () =>
      computeSubtitleHistoryLayout({
        layout: layoutKind,
        corner,
        width,
        maxHeightPct,
        customX,
        customY,
        customW,
        customH,
        viewportWidth: viewport.w,
        viewportHeight: viewport.h,
        chromeVisible,
        tenFoot,
        controlsInsetFraction,
        customizeBarOpen: ui.customizeOpen,
        customizeBarRect,
        topLeftOccupied,
        topRightOccupied,
        aiPillActive,
        bottomLeftOccupied,
        bottomRightOccupied,
        subtitleBottomClearancePx,
        subMarginY: settings.subMarginY,
        subFontSize: settings.subFontSize,
        subSecondaryPlacement: settings.subSecondaryPlacement === "bottom" ? "bottom" : "top",
        hasSecondarySub: !!snap.secondarySubText,
        subAssNative,
        mainSubtitleHidden,
      }),
    [
      layoutKind,
      corner,
      width,
      maxHeightPct,
      customX,
      customY,
      customW,
      customH,
      viewport.w,
      viewport.h,
      chromeVisible,
      tenFoot,
      controlsInsetFraction,
      ui.customizeOpen,
      customizeBarRect,
      topLeftOccupied,
      topRightOccupied,
      aiPillActive,
      bottomLeftOccupied,
      bottomRightOccupied,
      subtitleBottomClearancePx,
      settings.subMarginY,
      settings.subFontSize,
      settings.subSecondaryPlacement,
      snap.secondarySubText,
      subAssNative,
      mainSubtitleHidden,
    ],
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);

  const [panelWidth, setPanelWidth] = useState<number>(effectiveLayoutGeo.style.width);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    setPanelWidth(el.clientWidth || effectiveLayoutGeo.style.width);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((items) => {
      const w = items[0]?.contentRect.width;
      if (w && w > 0) setPanelWidth(Math.round(w));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [effectiveLayoutGeo.style.width]);

  const [dragRect, setDragRect] = useState<DragRect | null>(null);
  const interactionRef = useRef<InteractionState | null>(null);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const [panelHovered, setPanelHovered] = useState(false);

  const [focusedEntryId, setFocusedEntryId] = useState<string | null>(() => {
    if (ui.targetEntryId && entryIndexById.has(ui.targetEntryId)) return ui.targetEntryId;
    if (activeEntryId) return activeEntryId;
    return entries[entries.length - 1]?.id ?? null;
  });
  const focusedEntryIdRef = useRef(focusedEntryId);
  focusedEntryIdRef.current = focusedEntryId;

  const [hoverEntryId, setHoverEntryId] = useState<string | null>(null);
  const [navState, setNavState] = useState<{
    entryId: string;
    pos: WordPos;
    history: WordPos[];
  } | null>(null);
  const navStateRef = useRef(navState);
  navStateRef.current = navState;
  const [navPopup, setNavPopup] = useState(false);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [panelRect, setPanelRect] = useState<DOMRect | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [followPaused, setFollowPaused] = useState(false);
  const followPausedRef = useRef(followPaused);
  followPausedRef.current = followPaused;
  const uiModeRef = useRef(ui.mode);
  uiModeRef.current = ui.mode;
  const [positioned, setPositioned] = useState(() => entries.length === 0);

  const programmaticScrollUntilRef = useRef(0);
  const lastManualInteractionAtRef = useRef(0);
  const framingRafsRef = useRef<number[]>([]);
  const lastScrollTopRef = useRef(0);
  const lastClientHeightRef = useRef(0);
  const lastInitialScopeRef = useRef<string | null>(null);

  const cancelPendingFraming = useCallback(() => {
    if (framingRafsRef.current.length === 0) return;
    for (const id of framingRafsRef.current) cancelAnimationFrame(id);
    framingRafsRef.current = [];
  }, []);

  useEffect(() => cancelPendingFraming, [cancelPendingFraming]);

  const markManualInteraction = useCallback(() => {
    cancelPendingFraming();
    latchSubtitleHistory();
    lastManualInteractionAtRef.current = performance.now();
    if (!followPausedRef.current) {
      followPausedRef.current = true;
      setFollowPaused(true);
    }
  }, [cancelPendingFraming]);

  const lookupAllowed = !!lookupControls && settings.subLookupEnabled && miningAvailable();
  const fallbackControls = useMemo<LookupControls>(
    () =>
      lookupControls ?? {
        isPlaying: () => false,
        togglePlay: () => {},
        setNativeSubVisible: () => {},
        title: "",
        mpvEngine: false,
        subTiming: () => ({ subDelaySec: 0 }),
      },
    [lookupControls],
  );
  const controlsRef = useRef(fallbackControls);
  controlsRef.current = fallbackControls;

  const targetLookupEntryId = navState?.entryId ?? hoverEntryId ?? focusedEntryId ?? activeEntryId;
  const activeLookupEntry = useMemo(
    () => entries.find((e) => e.id === targetLookupEntryId) ?? entries[entries.length - 1] ?? null,
    [entries, targetLookupEntryId],
  );

  const resolveEntryLines = useCallback(
    (entryId?: string) => {
      if (!entryId) return activeLookupEntry?.lines ?? EMPTY_LINES;
      return entriesRef.current.find((e) => e.id === entryId)?.lines ?? EMPTY_LINES;
    },
    [activeLookupEntry],
  );

  const lookup = useSubtitleLookup({
    lines: activeLookupEntry?.lines ?? EMPTY_LINES,
    language: lookupLanguage,
    pauseOnHover: settings.subLookupPauseOnHover,
    controls: fallbackControls,
    scanKey: settings.subLookupScanKey ?? "none",
    scanDelayMs: settings.subLookupScanDelayMs ?? 20,
    controllerPointerMode: sanitizeSubLookupControllerPointerMode(
      settings.subLookupControllerPointerMode,
    ),
    unknownWords: settings.subLookupAiUnknown && aiExplainReady(settings),
    suspendLineClose: true,
    containerRef: listRef,
    resolveLines: resolveEntryLines,
    onHitEntry: (entryId) => {
      if (entryId) setHoverEntryId(entryId);
    },
  });

  const hitRef = useRef(lookup.hit);
  hitRef.current = lookup.hit;
  const lookupAt = lookup.lookupAt;
  const plainClose = lookup.close;
  const setPinned = lookup.setPinned;
  const popupShown =
    lookup.open && (!navState || navPopup) && (hoverEntryId != null || navState != null);
  const popupShownRef = useRef(popupShown);
  popupShownRef.current = popupShown;

  const stopLookupNavInHistory = useCallback(
    (resumePlay: boolean) => {
      setNavState(null);
      setNavPopup(false);
      plainClose();
      if (getLookupNavOwner() === "history") {
        const { pausedByNav } = exitLookupNavSession();
        if (resumePlay && pausedByNav && !controlsRef.current.isPlaying()) {
          markLookupPlayTransition();
          controlsRef.current.togglePlay();
        }
      }
    },
    [plainClose],
  );

  // Ensure lookup/pause state cleans up on unmount (when History closes).
  useEffect(() => () => plainClose(), [plainClose]);

  const enterHistoryLookupOnEntry = useCallback(
    (entry: SubtitleHistoryEntry, landing: "first" | "last" = "first", fromList = false) => {
      const landed = landingWordForLines(entry.lines, landing, lookupLanguageRef.current);
      if (!landed) return false;
      const c = controlsRef.current;
      const wasPlaying = c.isPlaying();
      if (!lookupSession.active) {
        if (wasPlaying) {
          markLookupPlayTransition();
          c.togglePlay();
        }
        enterLookupNavSession(wasPlaying, "history");
      }
      setFocusedEntryId(entry.id);
      setHoverEntryId(entry.id);
      setNavState({ entryId: entry.id, pos: landed.pos, history: landed.history });
      setNavPopup(false);
      lookupAt(landed.pos.line, landed.pos.index, entry.lines, entry.id);
      setPinned(true);
      setSubtitleHistoryMode("lookup", { lookupFromList: fromList, entryId: null });
      return true;
    },
    [lookupSession.active, lookupAt, setPinned],
  );

  // Sync focus & lookup transition when focused state or mode changes.
  useEffect(() => {
    if (!ui.focused) {
      if (navStateRef.current || getLookupNavOwner() === "history") {
        stopLookupNavInHistory(true);
      }
      return;
    }

    const list = entriesRef.current;
    const requested = ui.targetEntryId
      ? list.find((e) => e.id === ui.targetEntryId)
      : undefined;
    if (ui.targetEntryId) clearSubtitleHistoryTargetEntry();

    const currentFollowedEntry =
      !requested && !followPausedRef.current && activeEntryIdRef.current
        ? list.find((e) => e.id === activeEntryIdRef.current)
        : undefined;
    const fallbackIdx = activeEntryIdxRef.current >= 0 ? activeEntryIdxRef.current : list.length - 1;
    const targetEntry =
      requested ??
      currentFollowedEntry ??
      list.find((e) => e.id === focusedEntryIdRef.current) ??
      (fallbackIdx >= 0 ? list[fallbackIdx] : undefined);

    if (targetEntry) {
      setFocusedEntryId((cur) => {
        if (requested) return requested.id;
        if (currentFollowedEntry) return currentFollowedEntry.id;
        return cur ?? targetEntry.id;
      });
    }

    if (ui.mode === "lookup") {
      if (!navStateRef.current) {
        const startEntry =
          (targetEntry && firstWord(targetEntry.lines) ? targetEntry : undefined) ??
          list
            .slice()
            .reverse()
            .find((e) => firstWord(e.lines) != null);
        if (startEntry) {
          enterHistoryLookupOnEntry(startEntry, "first", ui.lookupFromList);
        } else {
          setSubtitleHistoryMode("list");
        }
      }
    } else if (navStateRef.current) {
      stopLookupNavInHistory(true);
    }
  }, [
    ui.focused,
    ui.mode,
    ui.targetEntryId,
    ui.lookupFromList,
    enterHistoryLookupOnEntry,
    stopLookupNavInHistory,
  ]);

  // If Word lookup ownership shifts back to live subtitles, clear History's local highlight.
  useEffect(() => {
    if (lookupSession.active && lookupSession.owner !== "history" && navStateRef.current) {
      setNavState(null);
      setNavPopup(false);
      plainClose();
    }
  }, [lookupSession.active, lookupSession.owner, plainClose]);

  const handleBack = useCallback(() => {
    if (ui.mode === "lookup") {
      stopLookupNavInHistory(true);
      if (ui.lookupFromList) {
        setSubtitleHistoryMode("list");
        return;
      }
    }
    if (ui.returnToPassiveOnBack) {
      unfocusSubtitleHistory();
    } else {
      closeSubtitleHistory();
    }
  }, [ui.mode, ui.lookupFromList, ui.returnToPassiveOnBack, stopLookupNavInHistory]);

  // Register exclusive PlayerInputScope ("subtitle-history", priority 25) ONLY while focused.
  useEffect(() => {
    if (!ui.focused) return;
    return registerPlayerScope({
      kind: "subtitle-history",
      container: () => listRef.current,
      onDismiss: handleBack,
      keepChromeOpen: false,
      cleanScreen: true,
    });
  }, [ui.focused, handleBack]);

  // Virtualizer setup: keeps DOM ~20 rows even for 3,000+ line tracks.
  const focusedIdx = focusedEntryId ? (entryIndexById.get(focusedEntryId) ?? -1) : -1;
  const navEntryIdx = navState ? (entryIndexById.get(navState.entryId) ?? -1) : -1;
  const hoverEntryIdx = hoverEntryId ? (entryIndexById.get(hoverEntryId) ?? -1) : -1;

  const getItemKey = useCallback(
    (index: number) => entriesRef.current[index]?.id ?? index,
    [],
  );

  const rangeExtractor = useCallback(
    (range: Parameters<typeof defaultRangeExtractor>[0]) => {
      const visible = defaultRangeExtractor(range);
      const pinnedIndices = [focusedIdx, navEntryIdx, hoverEntryIdx].filter(
        (idx) => idx >= 0 && idx < entriesRef.current.length && !visible.includes(idx),
      );
      if (pinnedIndices.length === 0) return visible;
      const merged = new Set([...visible, ...pinnedIndices]);
      return Array.from(merged).sort((a, b) => a - b);
    },
    [focusedIdx, navEntryIdx, hoverEntryIdx],
  );

  const estimatedRowHeight = useMemo(
    () => Math.max(32, Math.round(fontSize * 1.65) + (showSecondary ? Math.round(fontSize * 1.15) : 0)),
    [fontSize, showSecondary],
  );

  const rowVirtualizer = useVirtualizer<HTMLDivElement, HTMLElement>({
    count: entries.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => estimatedRowHeight,
    getItemKey,
    rangeExtractor,
    overscan: 8,
    paddingStart: 8,
    paddingEnd: 16,
    scrollPaddingStart: 10,
    scrollPaddingEnd: 12,
  });

  useLayoutEffect(() => {
    rowVirtualizer.measure();
  }, [rowVirtualizer, estimatedRowHeight, panelWidth]);

  const scrollIndexNow = useCallback(
    (idx: number, align: "auto" | "center" | "end" | "start" = "auto") => {
      if (idx < 0 || idx >= entriesRef.current.length) return;
      cancelPendingFraming();
      programmaticScrollUntilRef.current = performance.now() + 260;
      rowVirtualizer.scrollToIndex(idx, { align, behavior: "auto" });

      const verifyPass = (remainingPasses: number) => {
        const raf = requestAnimationFrame(() => {
          framingRafsRef.current = framingRafsRef.current.filter((id) => id !== raf);
          const listEl = listRef.current;
          if (!listEl) return;
          programmaticScrollUntilRef.current = Math.max(
            programmaticScrollUntilRef.current,
            performance.now() + 220,
          );
          const rowEl = listEl.querySelector<HTMLElement>(`[data-index="${idx}"]`);
          if (!rowEl) {
            rowVirtualizer.scrollToIndex(idx, { align, behavior: "auto" });
          } else {
            const listRect = listEl.getBoundingClientRect();
            const rowRect = rowEl.getBoundingClientRect();
            const delta = computeRowScrollAdjustment({
              listTop: listRect.top,
              listBottom: listRect.bottom,
              rowTop: rowRect.top,
              rowBottom: rowRect.bottom,
              marginTop: 10,
              marginBottom: 12,
            });
            if (delta !== 0) {
              listEl.scrollTop += delta;
            }
          }
          lastScrollTopRef.current = listEl.scrollTop;
          lastClientHeightRef.current = listEl.clientHeight;
          if (remainingPasses > 1) {
            verifyPass(remainingPasses - 1);
          }
        });
        framingRafsRef.current.push(raf);
      };
      verifyPass(2);
    },
    [rowVirtualizer, cancelPendingFraming],
  );
  const scrollIndexNowRef = useRef(scrollIndexNow);
  scrollIndexNowRef.current = scrollIndexNow;

  // Instant pre-paint positioning on open and on Spoken <-> Full switch (zero top flash / zero animation).
  useLayoutEffect(() => {
    if (entries.length === 0) {
      setPositioned(true);
      return;
    }
    if (lastInitialScopeRef.current === scope && positioned) return;
    lastInitialScopeRef.current = scope;

    const targetIdx =
      ui.targetEntryId && entryIndexById.has(ui.targetEntryId)
        ? entryIndexById.get(ui.targetEntryId)!
        : focusedEntryId && entryIndexById.has(focusedEntryId) && ui.focused
          ? entryIndexById.get(focusedEntryId)!
          : activeEntryIdx >= 0
            ? activeEntryIdx
            : entries.length - 1;

    const align: "center" | "end" =
      scope === "spoken" && targetIdx >= entries.length - 2 ? "end" : "center";
    followPausedRef.current = false;
    setFollowPaused(false);
    scrollIndexNow(targetIdx, align);
    setPositioned(true);
  }, [
    entries.length,
    scope,
    positioned,
    ui.targetEntryId,
    ui.focused,
    entryIndexById,
    focusedEntryId,
    activeEntryIdx,
    scrollIndexNow,
  ]);

  // Frame the active word-lookup row when Word lookup mode moves between words/lines.
  useLayoutEffect(() => {
    if (!ui.focused || ui.mode !== "lookup" || !navState) return;
    const idx = entryIndexByIdRef.current.get(navState.entryId);
    if (idx == null || idx < 0) return;
    scrollIndexNow(idx, "auto");
  }, [ui.focused, ui.mode, navState?.entryId, navState?.pos, scrollIndexNow]);

  // Auto-follow active subtitle line in both Spoken and Full modes (passive or focused list) unless paused.
  useEffect(() => {
    if (
      !shouldAutoFollowSubtitleHistory({
        autoScroll,
        followPaused,
        mode: ui.mode,
        popupShown,
        positioned,
      })
    ) {
      return;
    }
    if (activeEntryIdx < 0) return;
    if (uiFocusedRef.current && ui.mode === "list" && activeEntryId) {
      setFocusedEntryId(activeEntryId);
    }
    const align: "center" | "end" =
      scope === "spoken" && activeEntryIdx >= entries.length - 2 ? "end" : "center";
    scrollIndexNow(activeEntryIdx, align);
  }, [
    autoScroll,
    followPaused,
    ui.mode,
    popupShown,
    positioned,
    activeEntryIdx,
    activeEntryId,
    entries.length,
    scope,
    scrollIndexNow,
  ]);

  // Smart Auto-return to current line after X seconds of inactivity while video is playing.
  useEffect(() => {
    if (
      !shouldAutoReturnSubtitleHistory({
        autoScroll,
        autoReturnSec,
        followPaused,
        playing: snap.status === "playing",
        popupShown,
        mode: ui.mode,
      })
    ) {
      return;
    }
    const enteredAt = performance.now();
    let timer = 0;
    const scheduleCheck = () => {
      const lastAt = Math.max(enteredAt, lastManualInteractionAtRef.current);
      const remaining = autoReturnSec * 1000 - (performance.now() - lastAt);
      if (remaining > 50) {
        timer = window.setTimeout(scheduleCheck, Math.ceil(remaining));
        return;
      }
      followPausedRef.current = false;
      setFollowPaused(false);
      const idx = activeEntryIdxRef.current;
      if (idx >= 0) {
        const currentEntry = entriesRef.current[idx];
        if (uiFocusedRef.current && uiModeRef.current === "list" && currentEntry) {
          setFocusedEntryId(currentEntry.id);
        }
        const align: "center" | "end" =
          scopeRef.current === "spoken" && idx >= entriesRef.current.length - 2 ? "end" : "center";
        scrollIndexNowRef.current(idx, align);
      }
    };
    scheduleCheck();
    return () => window.clearTimeout(timer);
  }, [autoScroll, autoReturnSec, followPaused, snap.status, popupShown, ui.mode]);

  // Track analog stick scrolling from gamepad-runner without extra React re-renders.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    lastClientHeightRef.current = el.clientHeight;
    lastScrollTopRef.current = el.scrollTop;
    const onGamepadScroll = () => {
      lastScrollTopRef.current = el.scrollTop;
      markManualInteraction();
    };
    el.addEventListener(GAMEPAD_SCROLL_EVENT, onGamepadScroll);
    return () => el.removeEventListener(GAMEPAD_SCROLL_EVENT, onGamepadScroll);
  }, [markManualInteraction]);

  const copyEntryText = useCallback((entry: SubtitleHistoryEntry) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(entry.text).catch(() => {});
    }
    setCopiedId(entry.id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === entry.id ? null : cur));
    }, 1400);
  }, []);

  const runEntryClickAction = useCallback(
    (entry: SubtitleHistoryEntry) => {
      if (lineClickAction === "seek") {
        seekTo(entry.playbackStartSec);
      } else if (lineClickAction === "lookup") {
        if (!lookupAllowed) {
          seekTo(entry.playbackStartSec);
          return;
        }
        enterHistoryLookupOnEntry(entry, "first", ui.focused);
      } else if (lineClickAction === "copy") {
        copyEntryText(entry);
      }
    },
    [lineClickAction, seekTo, lookupAllowed, enterHistoryLookupOnEntry, ui.focused, copyEntryText],
  );

  const handleRowClick = useCallback(
    (entry: SubtitleHistoryEntry, e: ReactPointerEvent | React.MouseEvent) => {
      e.stopPropagation();
      latchSubtitleHistory();
      setFocusedEntryId(entry.id);
      const scanKey = settingsRef.current.subLookupScanKey ?? "none";
      const scanOverride = scanKey !== "none" && scanModifierHeld(scanKey, e);

      if (scanOverride && lookupAllowed) {
        const hitWord = lookup.onClick(e as React.MouseEvent);
        if (hitWord && navStateRef.current) {
          setNavState(null);
          setNavPopup(false);
        }
        return;
      }
      if (lineClickAction === "seek") {
        seekTo(entry.playbackStartSec);
        return;
      }
      if (lineClickAction === "copy") {
        copyEntryText(entry);
        return;
      }
      if (lineClickAction === "lookup") {
        if (lookupAllowed) {
          const hitWord = lookup.onClick(e as React.MouseEvent);
          if (hitWord) {
            if (navStateRef.current) {
              setNavState(null);
              setNavPopup(false);
            }
          } else {
            enterHistoryLookupOnEntry(entry, "first", ui.focused);
          }
        } else {
          seekTo(entry.playbackStartSec);
        }
        return;
      }
      // lineClickAction === "off": still allow explicit click-to-lookup on a word.
      if (lookupAllowed) {
        const hitWord = lookup.onClick(e as React.MouseEvent);
        if (hitWord && navStateRef.current) {
          setNavState(null);
          setNavPopup(false);
        }
      }
    },
    [
      lookupAllowed,
      lookup,
      lineClickAction,
      seekTo,
      copyEntryText,
      enterHistoryLookupOnEntry,
      ui.focused,
    ],
  );

  const handleTimestampSeek = useCallback(
    (sec: number) => {
      latchSubtitleHistory();
      seekTo(sec);
    },
    [seekTo],
  );

  // List-mode & shared history command handler (refs keep listener stable across D-pad moves).
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const hasFullTrackRef = useRef(hasFullTrack);
  hasFullTrackRef.current = hasFullTrack;
  const lookupAllowedRef = useRef(lookupAllowed);
  lookupAllowedRef.current = lookupAllowed;
  const uiFocusedRef = useRef(ui.focused);
  uiFocusedRef.current = ui.focused;

  useEffect(() => {
    return onSubtitleHistoryCommand((cmd) => {
      const currentEntries = entriesRef.current;
      if (cmd === "back") {
        handleBack();
        return true;
      }
      latchSubtitleHistory();

      if (cmd === "openCustomize") {
        openHistoryCustomizeBar();
        return true;
      }
      if (cmd === "toggleScope") {
        if (hasFullTrackRef.current) {
          update({ subHistoryScope: scopeRef.current === "spoken" ? "full" : "spoken" });
        }
        return true;
      }
      if (cmd === "jumpCurrent") {
        followPausedRef.current = false;
        setFollowPaused(false);
        const targetIdx = activeEntryIdxRef.current;
        if (targetIdx >= 0 && currentEntries[targetIdx]) {
          setFocusedEntryId(currentEntries[targetIdx]!.id);
          scrollIndexNow(
            targetIdx,
            scopeRef.current === "spoken" && targetIdx >= currentEntries.length - 2
              ? "end"
              : "center",
          );
        }
        return true;
      }
      if (cmd === "copyFocused") {
        const targetId =
          navStateRef.current?.entryId ?? focusedEntryIdRef.current ?? activeEntryIdRef.current;
        const entry = currentEntries.find((e) => e.id === targetId);
        if (entry) copyEntryText(entry);
        return true;
      }
      if (cmd === "seekFocused") {
        const targetId =
          navStateRef.current?.entryId ?? focusedEntryIdRef.current ?? activeEntryIdRef.current;
        const entry = currentEntries.find((e) => e.id === targetId);
        if (entry) seekTo(entry.playbackStartSec);
        return true;
      }
      if (cmd === "toggleLookup") {
        if (!lookupAllowedRef.current) return false;
        const targetId =
          focusedEntryIdRef.current ??
          activeEntryIdRef.current ??
          currentEntries[currentEntries.length - 1]?.id;
        const entry =
          currentEntries.find((e) => e.id === targetId) ??
          currentEntries
            .slice()
            .reverse()
            .find((e) => firstWord(e.lines) != null);
        if (!entry) return false;
        return enterHistoryLookupOnEntry(entry, "first", uiFocusedRef.current);
      }
      if (cmd === "prevLine" || cmd === "nextLine" || cmd === "pageUp" || cmd === "pageDown") {
        if (currentEntries.length === 0) return true;
        markManualInteraction();
        const curIdx = focusedEntryIdRef.current
          ? (entryIndexByIdRef.current.get(focusedEntryIdRef.current) ?? -1)
          : -1;
        const baseIdx =
          curIdx >= 0
            ? curIdx
            : activeEntryIdxRef.current >= 0
              ? activeEntryIdxRef.current
              : currentEntries.length - 1;
        const delta =
          cmd === "prevLine" ? -1 : cmd === "nextLine" ? 1 : cmd === "pageUp" ? -8 : 8;
        const nextIdx = clamp(baseIdx + delta, 0, currentEntries.length - 1);
        setFocusedEntryId(currentEntries[nextIdx]!.id);
        scrollIndexNow(nextIdx, "auto");
        return true;
      }
      if (cmd === "activate") {
        const entry =
          currentEntries.find((e) => e.id === focusedEntryIdRef.current) ??
          (activeEntryIdxRef.current >= 0
            ? currentEntries[activeEntryIdxRef.current]
            : undefined);
        if (entry) runEntryClickAction(entry);
        return true;
      }
      return false;
    });
  }, [
    update,
    enterHistoryLookupOnEntry,
    runEntryClickAction,
    copyEntryText,
    seekTo,
    handleBack,
    scrollIndexNow,
    markManualInteraction,
  ]);

  // Word-lookup navigation inside History when owner === "history".
  useEffect(() => {
    if (!ui.focused || ui.mode !== "lookup") return;

    const moveToPos = (entry: SubtitleHistoryEntry, pos: WordPos, history: WordPos[]) => {
      setFocusedEntryId(entry.id);
      setHoverEntryId(entry.id);
      setNavState({ entryId: entry.id, pos, history });
      setNavPopup(false);
      lookupAt(pos.line, pos.index, entry.lines, entry.id);
      setPinned(true);
    };

    return onLookupCommand((cmd) => {
      if (getLookupNavOwner() !== "history") return false;
      const cur = navStateRef.current;
      if (cmd === "closePopup") {
        if (!cur && !popupShownRef.current) return false;
        if (cur) setNavPopup(false);
        else plainClose();
        return true;
      }
      if (cmd === "exit") {
        handleBack();
        return true;
      }
      if (cmd === "toggle") {
        handleBack();
        return true;
      }
      if (!cur) return false;
      latchSubtitleHistory();
      const currentEntries = entriesRef.current;
      const entryIdx = entryIndexByIdRef.current.get(cur.entryId) ?? -1;
      if (entryIdx < 0) return false;
      const entry = currentEntries[entryIdx]!;

      if (cmd === "popup") {
        setNavPopup((open) => !open);
        return true;
      }
      if (cmd === "nextWord") {
        const hit = hitRef.current;
        const matched =
          hit && hit.line === cur.pos.line && hit.start >= cur.pos.index
            ? hit.start + hit.length - cur.pos.index
            : 0;
        const next = nextWord(entry.lines, cur.pos, matched);
        if (next) {
          moveToPos(entry, next, [...cur.history, cur.pos]);
          return true;
        }
        if (settingsRef.current.subLookupEdgeWrap) {
          const nextIdx = findNextSelectableEntry(currentEntries, entryIdx, 1);
          if (nextIdx >= 0) {
            const nextEntry = currentEntries[nextIdx]!;
            const landed = landingWordForLines(
              nextEntry.lines,
              "first",
              lookupLanguageRef.current,
            );
            if (landed) moveToPos(nextEntry, landed.pos, landed.history);
          }
        }
        return true;
      }
      if (cmd === "prevWord") {
        const stack = cur.history.slice();
        const prev = stack.pop() ?? prevWord(entry.lines, cur.pos);
        if (prev) {
          moveToPos(entry, prev, stack);
          return true;
        }
        if (settingsRef.current.subLookupEdgeWrap) {
          const prevIdx = findNextSelectableEntry(currentEntries, entryIdx, -1);
          if (prevIdx >= 0) {
            const prevEntry = currentEntries[prevIdx]!;
            const landing = sanitizeSubLookupEdgePrevLanding(
              settingsRef.current.subLookupEdgePrevLanding,
            );
            const landed = landingWordForLines(
              prevEntry.lines,
              landing,
              lookupLanguageRef.current,
            );
            if (landed) moveToPos(prevEntry, landed.pos, landed.history);
          }
        }
        return true;
      }
      if (cmd === "prevLine" || cmd === "nextLine") {
        const dir = cmd === "nextLine" ? 1 : -1;
        const other = wordOnOtherLine(entry.lines, cur.pos, dir);
        if (other) {
          moveToPos(entry, other, []);
          return true;
        }
        const adjIdx = findNextSelectableEntry(currentEntries, entryIdx, dir);
        if (adjIdx >= 0) {
          const adjEntry = currentEntries[adjIdx]!;
          const landing = dir === -1 ? "last" : "first";
          const landed = landingWordForLines(
            adjEntry.lines,
            landing,
            lookupLanguageRef.current,
          );
          if (landed) moveToPos(adjEntry, landed.pos, landed.history);
        }
        return true;
      }
      return false;
    });
  }, [ui.focused, ui.mode, lookupAt, setPinned, plainClose, handleBack]);

  // "Keep the popup open when the mouse leaves": dismiss on first click outside.
  useEffect(() => {
    if (!stayOpen || !popupShown) return;
    const inside = (target: EventTarget | null) =>
      target instanceof Element &&
      (!!target.closest(".hb-lookup-popup, [data-hb-word-audio-menu]") ||
        !!rootRef.current?.contains(target));
    const onDown = (e: PointerEvent) => {
      if (inside(e.target)) return;
      e.stopPropagation();
      const swallow = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
        if (ev.type === "click") done();
      };
      const done = () => {
        window.removeEventListener("mousedown", swallow, true);
        window.removeEventListener("click", swallow, true);
        window.clearTimeout(timer);
      };
      const timer = window.setTimeout(done, 1000);
      window.addEventListener("mousedown", swallow, true);
      window.addEventListener("click", swallow, true);
      if (navStateRef.current) setNavPopup(false);
      else plainClose();
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [stayOpen, popupShown, plainClose]);

  useLayoutEffect(() => {
    if (!popupShown) {
      setAnchor(null);
      setPanelRect(null);
      return;
    }
    setAnchor(markRef.current ? markRef.current.getBoundingClientRect() : null);
    setPanelRect(rootRef.current ? rootRef.current.getBoundingClientRect() : null);
  }, [popupShown, lookup.hit, navState?.entryId, hoverEntryId]);

  const owner = useRef({}).current;
  const miningEntry = activeLookupEntry;
  const mining = useMemo(() => {
    const lines = miningEntry?.lines ?? EMPTY_LINES;
    const hit = lookup.hit;
    let sentence = "";
    let matchStart = 0;
    lines.forEach((line, i) => {
      if (i > 0) sentence += lineSeparator(lines[i - 1]!, line);
      if (hit && hit.line === i) matchStart = sentence.length + hit.start;
      sentence += line;
    });
    return {
      sentence,
      matchStart,
      matchLength: hit?.length ?? 0,
      title: fallbackControls.title,
      subStartSec: miningEntry?.rawStartSec,
      subEndSec: miningEntry?.rawEndSec,
      subTiming: fallbackControls.subTiming,
      mpvEngine: fallbackControls.mpvEngine,
    };
  }, [
    miningEntry,
    lookup.hit,
    fallbackControls.title,
    fallbackControls.subTiming,
    fallbackControls.mpvEngine,
  ]);

  const aiOn = settings.subLookupAiEnabled && aiExplainReady(settings);
  const selectedTerm = (navState || popupShown) && lookup.hit ? lookup.result?.terms[0] : undefined;
  const selectedTarget = selectedTerm ? lookup.result?.word || selectedTerm.headword : "";
  useEffect(() => {
    if (!selectedTerm || !miningEntry) {
      setWordSelection(owner, null);
      return;
    }
    const input = { target: selectedTarget, sentence: mining.sentence };
    setWordSelection(owner, {
      term: selectedTerm,
      sentence: mining.sentence,
      matchStart: mining.matchStart,
      matchLength: mining.matchLength,
      clipRange: effectiveClipRange(miningEntry),
      aiExplanation: aiOn
        ? () => explainWord(settingsRef.current, input).catch(() => "")
        : undefined,
    });
  }, [owner, selectedTerm, selectedTarget, mining, miningEntry, aiOn]);
  useEffect(() => () => setWordSelection(owner, null), [owner]);

  useEffect(() => {
    setLookupPopupOpen(owner, popupShown);
    return () => setLookupPopupOpen(owner, false);
  }, [owner, popupShown]);

  // Free Drag & 8-way Resize pointer lifecycle.
  const startDrag = useCallback((e: ReactPointerEvent, kind: "move" | "resize", dir?: ResizeDir) => {
    if (e.button !== 0 || !rootRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    latchSubtitleHistory();
    const r = rootRef.current.getBoundingClientRect();
    const origin: DragRect = {
      left: Math.round(r.left),
      top: Math.round(r.top),
      width: Math.round(r.width),
      height: Math.round(r.height),
    };
    interactionRef.current =
      kind === "move"
        ? { kind: "move", startX: e.clientX, startY: e.clientY, origin }
        : { kind: "resize", dir: dir!, startX: e.clientX, startY: e.clientY, origin };
    setDragRect(origin);
  }, []);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const active = interactionRef.current;
      if (!active) return;
      const vp = viewportRef.current;
      setDragRect(computeInteractionRect(active, e.clientX, e.clientY, vp.w, vp.h));
    };
    const onUp = (e: PointerEvent) => {
      const active = interactionRef.current;
      if (!active) return;
      interactionRef.current = null;
      const vp = viewportRef.current;
      const finalRect = computeInteractionRect(active, e.clientX, e.clientY, vp.w, vp.h);
      setDragRect(null);
      const vw = Math.max(320, vp.w);
      const vh = Math.max(240, vp.h);
      update({
        subHistoryLayout: "custom",
        subHistoryCustomX: sanitizeSubHistoryCustomCoord(
          finalRect.left / vw,
          DEFAULT_SUB_HISTORY_CUSTOM_X,
        ),
        subHistoryCustomY: sanitizeSubHistoryCustomCoord(
          finalRect.top / vh,
          DEFAULT_SUB_HISTORY_CUSTOM_Y,
        ),
        subHistoryCustomW: sanitizeSubHistoryCustomSize(
          finalRect.width / vw,
          DEFAULT_SUB_HISTORY_CUSTOM_W,
        ),
        subHistoryCustomH: sanitizeSubHistoryCustomSize(
          finalRect.height / vh,
          DEFAULT_SUB_HISTORY_CUSTOM_H,
        ),
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [update]);

  const navHit = useMemo(() => {
    if (!navState) return null;
    const entry = entries.find((e) => e.id === navState.entryId);
    const line = entry?.lines[navState.pos.line];
    if (line == null) return null;
    return {
      line: navState.pos.line,
      start: navState.pos.index,
      length: wordLength(line, navState.pos.index),
    };
  }, [navState, entries]);

  const fullyTransparent = opacity === 0 && blur === 0;
  const surfaceStyle: CSSProperties = fullyTransparent
    ? {
        background: "transparent",
        borderColor: "transparent",
        boxShadow: "none",
        color: matchTheme ? "var(--color-ink)" : textColor,
      }
    : matchTheme
      ? {
          background: `color-mix(in srgb, var(--color-surface) ${Math.round(opacity * 100)}%, transparent)`,
          borderColor: "var(--color-edge-soft)",
          color: "var(--color-ink)",
        }
      : {
          background: `color-mix(in srgb, ${bgColor} ${Math.round(opacity * 100)}%, transparent)`,
          borderColor: `color-mix(in srgb, ${textColor} 16%, transparent)`,
          color: textColor,
        };
  const mutedColor = matchTheme
    ? "var(--color-ink-muted)"
    : `color-mix(in srgb, ${textColor} 64%, transparent)`;
  const subtleSurfaceBg = matchTheme
    ? "color-mix(in srgb, var(--color-ink) 8%, transparent)"
    : `color-mix(in srgb, ${textColor} 10%, transparent)`;
  const accentHex = matchTheme ? "var(--color-accent)" : accentColor;
  const accentSoft = matchTheme
    ? "var(--color-accent-soft)"
    : `color-mix(in srgb, ${accentColor} 20%, transparent)`;
  const highlightBg = matchTheme
    ? "color-mix(in srgb, var(--color-accent) 42%, transparent)"
    : `color-mix(in srgb, ${accentColor} 42%, transparent)`;
  const floatingTextShadow = fullyTransparent
    ? "0 1px 3px rgba(0,0,0,0.92), 0 0 8px rgba(0,0,0,0.72)"
    : undefined;

  const currentBoxStyle: CSSProperties = dragRect
    ? {
        left: dragRect.left,
        top: dragRect.top,
        width: dragRect.width,
        height: dragRect.height,
        maxHeight: dragRect.height,
      }
    : effectiveLayoutGeo.style;

  const headerTier: "wide" | "medium" | "narrow" =
    panelWidth >= 440 ? "wide" : panelWidth >= 320 ? "medium" : "narrow";
  const countText =
    scope === "spoken" && hasFullTrack && totalCount > entries.length
      ? `${entries.length}/${totalCount}`
      : String(entries.length);
  const modeLabel = ui.mode === "lookup" ? t("Word lookup") : t("Focused");
  const showHoverHeader = headerMode === "hover" && (panelHovered || ui.focused || ui.customizeOpen);

  // Determine direction for "Back to current" button.
  const virtualItems = rowVirtualizer.getVirtualItems();
  const activeBelowViewport =
    activeEntryIdx >= 0 &&
    virtualItems.length > 0 &&
    activeEntryIdx > virtualItems[virtualItems.length - 1]!.index;
  const activeAboveViewport =
    activeEntryIdx >= 0 &&
    virtualItems.length > 0 &&
    activeEntryIdx < virtualItems[0]!.index;
  const showBackToCurrent = followPaused && entries.length > 0 && activeEntryIdx >= 0;

  const headerElement =
    headerMode === "hidden" ? null : (
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          startDrag(e, "move");
        }}
        className={
          headerMode === "hover"
            ? `absolute inset-x-0 top-0 z-20 flex flex-col gap-1.5 border-b px-3 py-2 backdrop-blur-xl transition-opacity duration-150 ${
                showHoverHeader ? "opacity-100" : "pointer-events-none opacity-0"
              }`
            : "flex shrink-0 cursor-grab flex-col gap-1.5 border-b px-3 py-2 active:cursor-grabbing"
        }
        style={{
          background:
            headerMode === "hover"
              ? matchTheme
                ? "color-mix(in srgb, var(--color-elevated) 92%, transparent)"
                : `color-mix(in srgb, ${bgColor} 92%, transparent)`
              : undefined,
          borderColor: matchTheme
            ? "var(--color-edge-soft)"
            : `color-mix(in srgb, ${textColor} 12%, transparent)`,
        }}
      >
        <div className="flex min-w-0 items-center justify-between gap-2 overflow-hidden">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
            {headerTier === "narrow" ? (
              <History size={13} className="shrink-0 opacity-80" />
            ) : (
              <span className="min-w-0 truncate text-[11px] font-bold uppercase tracking-[0.12em]">
                {t("Subtitle History")}
              </span>
            )}
            <span
              className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
              style={{ background: subtleSurfaceBg, color: mutedColor }}
            >
              {countText}
            </span>
            {headerTier === "wide" && ui.focused && (
              <span
                className="shrink-0 truncate rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider"
                style={{ background: accentSoft, color: accentHex }}
              >
                {modeLabel}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {headerTier === "wide" && hasFullTrack && (
              <ScopeSwitcher
                scope={scope}
                subtleSurfaceBg={subtleSurfaceBg}
                accentSoft={accentSoft}
                accentHex={accentHex}
                mutedColor={mutedColor}
                spokenLabel={t("Spoken")}
                fullLabel={t("Full")}
                onSelect={(next) => {
                  latchSubtitleHistory();
                  update({ subHistoryScope: next });
                }}
              />
            )}

            <button
              type="button"
              onClick={() => {
                latchSubtitleHistory();
                openHistoryCustomizeBar();
              }}
              title={t("Customize")}
              aria-label={t("Customize")}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium opacity-80 transition-opacity hover:opacity-100"
              style={{
                background: ui.customizeOpen ? accentSoft : "transparent",
                color: ui.customizeOpen ? accentHex : mutedColor,
              }}
            >
              <SlidersHorizontal size={12} strokeWidth={2.2} />
              {headerTier === "wide" && <span>{t("Customize")}</span>}
            </button>

            <button
              type="button"
              aria-label={t("Close")}
              title={t("Close")}
              onClick={() => {
                stopLookupNavInHistory(true);
                closeSubtitleHistory();
              }}
              className="flex h-7 w-7 items-center justify-center rounded-md opacity-75 transition-opacity hover:opacity-100"
              style={{ color: mutedColor }}
            >
              <X size={14} strokeWidth={2.3} />
            </button>
          </div>
        </div>

        {headerTier !== "wide" && (hasFullTrack || ui.focused) && (
          <div className="flex min-w-0 items-center justify-between gap-2 overflow-hidden">
            {hasFullTrack ? (
              <ScopeSwitcher
                scope={scope}
                subtleSurfaceBg={subtleSurfaceBg}
                accentSoft={accentSoft}
                accentHex={accentHex}
                mutedColor={mutedColor}
                spokenLabel={t("Spoken")}
                fullLabel={t("Full")}
                onSelect={(next) => {
                  latchSubtitleHistory();
                  update({ subHistoryScope: next });
                }}
              />
            ) : (
              <span />
            )}
            {ui.focused && (
              <span
                className="min-w-0 truncate rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider"
                style={{ background: accentSoft, color: accentHex }}
              >
                {modeLabel}
              </span>
            )}
          </div>
        )}
      </div>
    );

  return (
    <aside
      ref={rootRef}
      data-hb-subtitle-history=""
      aria-label={t("Subtitle History")}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        latchSubtitleHistory();
        openHistoryCustomizeBar();
      }}
      onPointerDown={(e) => {
        if (e.altKey && e.button === 0 && !(e.target as HTMLElement).closest("button")) {
          startDrag(e, "move");
        }
      }}
      onPointerEnter={() => setPanelHovered(true)}
      onPointerLeave={() => setPanelHovered(false)}
      className={`pointer-events-auto absolute z-[15] flex flex-col overflow-hidden rounded-xl border ${
        fullyTransparent ? "" : "shadow-[0_18px_50px_-14px_rgba(0,0,0,0.68)]"
      } ${
        dragRect
          ? "transition-none select-none"
          : "transition-[top,bottom,left,right,width,height,max-height] duration-200 ease-out motion-reduce:transition-none"
      }`}
      style={{
        ...currentBoxStyle,
        ...surfaceStyle,
        ...(blur > 0
          ? { backdropFilter: `blur(${blur}px)`, WebkitBackdropFilter: `blur(${blur}px)` }
          : {}),
      }}
    >
      {/* Discreet top-edge move handle for Hover / Clean modes */}
      {(headerMode === "hidden" || (headerMode === "hover" && !showHoverHeader)) && (
        <div
          onPointerDown={(e) => startDrag(e, "move")}
          title={t("Drag to move")}
          className="group/grip absolute inset-x-8 top-1.5 z-20 flex h-2.5 cursor-grab items-center justify-center active:cursor-grabbing"
        >
          <span className="h-1 w-8 rounded-full bg-white/30 opacity-0 transition-opacity group-hover/grip:opacity-100" />
        </div>
      )}

      {headerElement}

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={listRef}
          data-hb-subtitle-history-list=""
          onWheel={markManualInteraction}
          onTouchMove={markManualInteraction}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientHeight !== lastClientHeightRef.current) {
              lastClientHeightRef.current = el.clientHeight;
              lastScrollTopRef.current = el.scrollTop;
              return;
            }
            if (performance.now() <= programmaticScrollUntilRef.current) {
              lastScrollTopRef.current = el.scrollTop;
              return;
            }
            if (Math.abs(el.scrollTop - lastScrollTopRef.current) < 1) return;
            lastScrollTopRef.current = el.scrollTop;
            markManualInteraction();
          }}
          onPointerMove={lookupAllowed ? lookup.onPointerMove : undefined}
          onPointerLeave={(e) => {
            lookup.onPointerExit();
            if (!lookup.pinned && !stayOpen && !navStateRef.current) {
              lookup.scheduleClose(!e.nativeEvent.isTrusted);
            }
          }}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-0 [scrollbar-width:thin]"
          style={{
            ...(effectiveLayoutGeo.topFadeMask
              ? {
                  maskImage:
                    "linear-gradient(to bottom, transparent 0px, black 16px, black 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0px, black 16px, black 100%)",
                }
              : {}),
            visibility: positioned ? "visible" : "hidden",
          }}
        >
          {entries.length === 0 ? (
            <div className="px-2 py-6 text-center text-[12.5px]" style={{ color: mutedColor }}>
              {t("No subtitle lines collected yet.")}
            </div>
          ) : (
            <div
              className="relative w-full"
              style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
            >
              {virtualItems.map((virtualRow) => {
                const entry = entries[virtualRow.index];
                if (!entry) return null;
                const isCurrent = entry.id === activeEntryId;
                const isFocused = ui.focused && entry.id === focusedEntryId;
                const isLookupTarget =
                  (navState && navState.entryId === entry.id) ||
                  (!navState && hoverEntryId === entry.id && lookup.hit != null);
                const entryHit = isLookupTarget
                  ? (lookup.hit ?? (navState?.entryId === entry.id ? navHit : null))
                  : null;

                return (
                  <div
                    key={virtualRow.key}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <SubtitleHistoryRow
                      entry={entry}
                      index={virtualRow.index}
                      isCurrent={isCurrent}
                      isFocused={isFocused}
                      isCopied={copiedId === entry.id}
                      entryHit={entryHit}
                      markRef={markRef}
                      showTimestamps={showTimestamps}
                      showSecondary={showSecondary}
                      fontSize={fontSize}
                      lineClickAction={lineClickAction}
                      currentHighlight={currentHighlight}
                      focusHighlight={focusHighlight}
                      accentHex={accentHex}
                      accentSoft={accentSoft}
                      mutedColor={mutedColor}
                      highlightBg={highlightBg}
                      subtleSurfaceBg={subtleSurfaceBg}
                      floatingTextShadow={floatingTextShadow}
                      measureElement={rowVirtualizer.measureElement}
                      onRowClick={handleRowClick}
                      onSeekTimestamp={handleTimestampSeek}
                      seekTitle={t("Seek to line")}
                      copiedLabel={t("Copied")}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {showBackToCurrent && (
          <button
            type="button"
            onClick={() => {
              latchSubtitleHistory();
              followPausedRef.current = false;
              setFollowPaused(false);
              if (activeEntryIdx >= 0) {
                const currentEntry = entries[activeEntryIdx];
                if (ui.focused && ui.mode === "list" && currentEntry) {
                  setFocusedEntryId(currentEntry.id);
                }
                const align: "center" | "end" =
                  scope === "spoken" && activeEntryIdx >= entries.length - 2 ? "end" : "center";
                scrollIndexNow(activeEntryIdx, align);
              }
            }}
            className="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold shadow-lg backdrop-blur-md transition-transform hover:scale-105"
            style={{
              background: matchTheme ? "var(--color-elevated)" : bgColor,
              borderColor: accentHex,
              color: accentHex,
            }}
          >
            {activeAboveViewport && !activeBelowViewport ? (
              <ArrowUp size={11} strokeWidth={2.5} />
            ) : (
              <ArrowDown size={11} strokeWidth={2.5} />
            )}
            {t("Back to current")}
          </button>
        )}
      </div>

      {/* 8-way resize handles */}
      <div
        onPointerDown={(e) => startDrag(e, "resize", "n")}
        className="absolute inset-x-3 top-0 z-30 h-1.5 cursor-ns-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "s")}
        className="absolute inset-x-3 bottom-0 z-30 h-1.5 cursor-ns-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "w")}
        className="absolute inset-y-3 left-0 z-30 w-1.5 cursor-ew-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "e")}
        className="absolute inset-y-3 right-0 z-30 w-1.5 cursor-ew-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "nw")}
        className="absolute left-0 top-0 z-40 h-3 w-3 cursor-nwse-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "ne")}
        className="absolute right-0 top-0 z-40 h-3 w-3 cursor-nesw-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "sw")}
        className="absolute bottom-0 left-0 z-40 h-3 w-3 cursor-nesw-resize"
      />
      <div
        onPointerDown={(e) => startDrag(e, "resize", "se")}
        className="group/se absolute bottom-0 right-0 z-40 flex h-3.5 w-3.5 cursor-nwse-resize items-end justify-end p-0.5"
      >
        <span className="h-1.5 w-1.5 rounded-br-sm border-b-2 border-r-2 border-white/40 opacity-0 transition-opacity group-hover/se:opacity-100" />
      </div>

      {popupShown && anchor && lookup.result && (
        <LookupPopup
          result={lookup.result}
          anchor={anchor}
          mining={mining}
          preferredSide={
            dragRect
              ? dragRect.left + dragRect.width / 2 > viewport.w / 2
                ? "left"
                : "right"
              : effectiveLayoutGeo.popupPreferredSide
          }
          panelRect={panelRect}
          onEnter={() => {
            lookup.cancelClose();
            lookup.setPinned(true);
          }}
          onLeave={(fromPad) => {
            if (navStateRef.current) return;
            lookup.setPinned(false);
            if (!stayOpen) lookup.scheduleClose(fromPad);
          }}
        />
      )}
    </aside>
  );
}

function ScopeSwitcher({
  scope,
  subtleSurfaceBg,
  accentSoft,
  accentHex,
  mutedColor,
  spokenLabel,
  fullLabel,
  onSelect,
}: {
  scope: "spoken" | "full";
  subtleSurfaceBg: string;
  accentSoft: string;
  accentHex: string;
  mutedColor: string;
  spokenLabel: string;
  fullLabel: string;
  onSelect: (next: "spoken" | "full") => void;
}) {
  return (
    <div
      className="flex shrink-0 items-center rounded-md p-0.5 text-[10px] font-semibold"
      style={{ background: subtleSurfaceBg }}
    >
      <button
        type="button"
        onClick={() => onSelect("spoken")}
        className="rounded px-1.5 py-0.5 transition-colors"
        style={scope === "spoken" ? { background: accentSoft, color: accentHex } : { color: mutedColor }}
      >
        {spokenLabel}
      </button>
      <button
        type="button"
        onClick={() => onSelect("full")}
        className="rounded px-1.5 py-0.5 transition-colors"
        style={scope === "full" ? { background: accentSoft, color: accentHex } : { color: mutedColor }}
      >
        {fullLabel}
      </button>
    </div>
  );
}
