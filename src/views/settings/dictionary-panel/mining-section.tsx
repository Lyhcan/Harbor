import { open } from "@tauri-apps/plugin-dialog";
import { ChevronDown, ChevronUp, Loader2, Plus, RefreshCw, Trash2, Wand2 } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSettings, type AnkiFieldSource, type Settings } from "@/lib/settings";
import { useT } from "@/lib/i18n";
import {
  deleteDictionary,
  importDictionary,
  listDictionaries,
  setDictionaryEnabled,
  type DictionaryInfo,
} from "@/lib/mining/dictionary";
import {
  ANKI_FIELD_SOURCES,
  ankiDeckNames,
  ankiModelFields,
  ankiModelNames,
  guessFieldMap,
} from "@/lib/mining/anki";
import { isOpenRouterEndpoint, validateBodyJson } from "@/lib/mining/ai-explain";
import {
  AI_EXPLAIN_DEFAULT_PROMPT,
  AI_EXPLAIN_DEFAULT_SYSTEM_PROMPT,
} from "@/lib/settings/defaults";
import { POPUP_SIZE_MAX, POPUP_SIZE_MIN } from "@/lib/player/lookup-popup-size";
import { fetchEdgeNarrationVoices, type EdgeNarrationVoice } from "@/lib/ebook/narration";
import { WORD_AUDIO_SOURCE_NAMES } from "@/lib/mining/word-audio";
import {
  sanitizeControllerLookupPopupBackAction,
  sanitizeControllerLookupPopupQuickAction,
  type ControllerLookupPopupBackAction,
  type ControllerLookupPopupQuickAction,
} from "@/lib/gamepad/lookup-popup-config";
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
  SUB_HISTORY_MAX_LINES_MAX,
  SUB_HISTORY_MAX_LINES_MIN,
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
  sanitizeSubHistoryMaxLines,
  sanitizeSubHistoryOpacity,
  sanitizeSubHistoryOptionalColor,
  sanitizeSubHistoryScope,
  sanitizeSubHistorySpokenKeepSeen,
  sanitizeSubHistoryTriggerMode,
  sanitizeSubHistoryWidth,
  sanitizeSubLookupControllerPointerMode,
  sanitizeSubLookupEdgePrevLanding,
  type SubHistoryCorner,
  type SubHistoryHeaderMode,
  type SubHistoryHighlightShape,
  type SubHistoryHighlightStyle,
  type SubHistoryLayout,
  type SubHistoryLineClickAction,
  type SubHistoryScope,
  type SubHistoryTriggerMode,
  type SubLookupControllerPointerMode,
  type SubLookupEdgePrevLanding,
} from "@/lib/player/subtitle-history-config";
import { LOOKUP_LANGUAGE_OPTIONS } from "@/lib/mining/lookup-language";
import { ColorPopoverTrigger } from "../color-picker";
import {
  moveWordAudioSource,
  sanitizeWordAudioSources,
  wordAudioLanguage,
  type WordAudioSource,
  type WordAudioSourceType,
} from "@/lib/mining/word-audio-core";
import { Section, ToggleRow } from "../shared";
import { DictionaryDownloads } from "./dictionary-downloads";

const selectCls =
  "h-9 min-w-0 max-w-[240px] shrink-0 rounded-lg border border-edge bg-raised px-2.5 text-[12.5px] text-ink outline-none transition-colors focus:border-ink";
const inputCls =
  "h-9 min-w-0 rounded-lg border border-edge bg-raised px-2.5 text-[12.5px] text-ink outline-none transition-colors focus:border-ink";
const ghostBtn =
  "flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-edge-soft px-3 text-[12.5px] font-medium text-ink-muted transition-colors hover:border-edge hover:text-ink disabled:opacity-50";
const primaryBtn =
  "flex h-9 shrink-0 items-center gap-2 rounded-lg bg-ink px-4 text-[13px] font-semibold text-canvas transition-transform hover:scale-[1.02] active:scale-[0.97] disabled:opacity-60";

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-edge-soft bg-canvas/40 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[14px] font-medium text-ink">{label}</span>
        {sub && <span className="text-[12.5px] text-ink-subtle">{sub}</span>}
      </div>
      {children}
    </div>
  );
}

export function MiningSection() {
  return (
    <>
      <DictionarySection />
      <SubtitleHistorySection />
      <AiExplanationSection />
      <WordAudioSection />
      <AnkiSection />
      <ImmersionSection />
    </>
  );
}

function DictionarySection() {
  const { settings, update } = useSettings();
  const t = useT();
  const [dicts, setDicts] = useState<DictionaryInfo[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const refresh = useCallback(() => {
    listDictionaries()
      .then(setDicts)
      .catch((e) => setMsg(String(e)));
  }, []);
  useEffect(refresh, [refresh]);

  const pick = async () => {
    const picked = await open({
      multiple: true,
      filters: [{ name: "Yomitan dictionary", extensions: ["zip"] }],
    }).catch(() => null);
    const paths = Array.isArray(picked) ? picked : typeof picked === "string" ? [picked] : [];
    const results: string[] = [];
    for (const p of paths) {
      setBusy(p.split(/[\\/]/).pop() ?? p);
      try {
        results.push(await importDictionary(p));
      } catch (e) {
        results.push(`${p.split(/[\\/]/).pop()}: ${String(e)}`);
      }
    }
    setBusy(null);
    if (results.length) setMsg(results.join("\n"));
    refresh();
  };

  return (
    <Section
      title={t("Subtitle dictionary")}
      subtitle={t(
        "Hover a word in the subtitles to look it up in your Yomitan dictionaries, hear it and add it to Anki. Uses Manatan's dictionary engine.",
      )}
    >
      <ToggleRow
        label={t("Look up words in subtitles")}
        sub={t(
          "Works with Harbor's subtitles and with styled (ASS) subtitles drawn by mpv. Image subtitles (PGS) have no text to look up.",
        )}
        value={settings.subLookupEnabled}
        onChange={(v) => update({ subLookupEnabled: v })}
      />
      <ToggleRow
        label={t("Pause while the popup is open")}
        sub={t("Resumes when the popup closes.")}
        value={settings.subLookupPauseOnHover}
        onChange={(v) => update({ subLookupPauseOnHover: v })}
      />
      <ToggleRow
        label={t("Keep the screen clean during Word lookup")}
        sub={t(
          "Hides player controls during automatic Word lookup pauses and prevents controller navigation from waking them. Manual pauses are unaffected.",
        )}
        value={settings.subLookupKeepScreenClean}
        onChange={(v) => update({ subLookupKeepScreenClean: v })}
      />
      <Row
        label={t("Controller Back button in dictionary popup")}
        sub={t("Choose what B / Circle does while the dictionary popup is open during Word lookup.")}
      >
        <select
          value={sanitizeControllerLookupPopupBackAction(
            settings.controllerLookupPopupBackAction,
          )}
          onChange={(e) =>
            update({
              controllerLookupPopupBackAction: e.target
                .value as ControllerLookupPopupBackAction,
            })
          }
          className={selectCls}
        >
          <option value="close-popup-hold-exit">
            {t("Close popup (hold to exit Word lookup)")}
          </option>
          <option value="exit-immediately">{t("Exit Word lookup immediately")}</option>
        </select>
      </Row>
      <Row
        label={t("Controller quick action (Y / Triangle) in dictionary popup")}
        sub={t(
          "Runs on the currently focused term in the dictionary popup (or the first term if none is focused).",
        )}
      >
        <select
          value={sanitizeControllerLookupPopupQuickAction(
            settings.controllerLookupPopupQuickAction,
          )}
          onChange={(e) =>
            update({
              controllerLookupPopupQuickAction: e.target
                .value as ControllerLookupPopupQuickAction,
            })
          }
          className={selectCls}
        >
          <option value="audio">{t("Play word audio")}</option>
          <option value="anki">{t("Add to Anki")}</option>
          <option value="ai">{t("AI explain")}</option>
          <option value="off">{t("Off")}</option>
        </select>
      </Row>
      <ToggleRow
        label={t("Jump across lines at word edges")}
        sub={t(
          "When navigating words in Word lookup, stepping past the first or last word jumps to the previous or next subtitle line.",
        )}
        value={settings.subLookupEdgeWrap}
        onChange={(v) => update({ subLookupEdgeWrap: v })}
      />
      <Row
        label={t("When jumping to the previous line")}
        sub={t("Choose which word is highlighted after stepping backward across a subtitle edge.")}
      >
        <select
          disabled={!settings.subLookupEdgeWrap}
          value={sanitizeSubLookupEdgePrevLanding(settings.subLookupEdgePrevLanding)}
          onChange={(e) =>
            update({
              subLookupEdgePrevLanding: e.target.value as SubLookupEdgePrevLanding,
            })
          }
          className={`${selectCls} disabled:opacity-50`}
        >
          <option value="last">{t("Last word")}</option>
          <option value="first">{t("First word")}</option>
        </select>
      </Row>
      <ToggleRow
        label={t("Keep the popup open when the mouse leaves")}
        sub={t("The popup (and the pause) stays until you click outside it or press Escape.")}
        value={settings.subLookupStayOpen}
        onChange={(v) => update({ subLookupStayOpen: v })}
      />
      <Row
        label={t("Popup size")}
        sub={t(
          "Scales the whole popup: text, buttons and width. Bigger sizes help on a TV. The Bigger/Smaller dictionary popup hotkeys change it too.",
        )}
      >
        <RangeInput
          value={settings.subLookupPopupSize}
          min={POPUP_SIZE_MIN}
          max={POPUP_SIZE_MAX}
          suffix="%"
          onChange={(subLookupPopupSize) => update({ subLookupPopupSize })}
        />
      </Row>
      <Row
        label={t("Look up with")}
        sub={t(
          "Hover looks words up as the mouse passes over them. With a key, hold it while hovering (or press it on a word) and plain hovering does nothing. Clicking a word always looks it up.",
        )}
      >
        <select
          value={settings.subLookupScanKey ?? "none"}
          onChange={(e) =>
            update({ subLookupScanKey: e.target.value as typeof settings.subLookupScanKey })
          }
          className={selectCls}
        >
          <option value="none">{t("Hover")}</option>
          <option value="shift">{t("Hold Shift")}</option>
          <option value="ctrl">{t("Hold Ctrl")}</option>
          <option value="alt">{t("Hold Alt")}</option>
        </select>
      </Row>
      <Row
        label={t("Controller cursor lookup")}
        sub={t(
          "Choose how the controller's virtual pointer (right stick) triggers dictionary lookups over subtitles.",
        )}
      >
        <select
          value={sanitizeSubLookupControllerPointerMode(settings.subLookupControllerPointerMode)}
          onChange={(e) =>
            update({
              subLookupControllerPointerMode: e.target.value as SubLookupControllerPointerMode,
            })
          }
          className={selectCls}
        >
          <option value="click">{t("Click only (A)")}</option>
          <option value="match-mouse">{t("Follow mouse setting")}</option>
          <option value="hover">{t("Hover automatically")}</option>
        </select>
      </Row>
      {(settings.subLookupScanKey ?? "none") === "none" && (
        <TextRow
          label={t("Scan delay (in milliseconds)")}
          sub={t(
            "Wait before looking up the word under the mouse when no key is required. Lower is faster; higher avoids lookups while the mouse just passes over the subtitle.",
          )}
          value={String(settings.subLookupScanDelayMs ?? 20)}
          placeholder="20"
          narrow
          onCommit={(v) => {
            const n = Math.round(Number(v.trim()));
            update({
              subLookupScanDelayMs:
                Number.isFinite(n) && v.trim() ? Math.max(0, Math.min(1000, n)) : 20,
            });
          }}
        />
      )}
      <Row label={t("Subtitle font size")} sub={t("Same setting as Player → Subtitles.")}>
        <RangeInput
          value={settings.subFontSize}
          min={16}
          max={120}
          suffix="px"
          onChange={(n) => update({ subFontSize: n })}
        />
      </Row>
      <Row label={t("Subtitle height")} sub={t("Distance from the bottom of the video.")}>
        <RangeInput
          value={settings.subMarginY}
          min={0}
          max={100}
          suffix="%"
          onChange={(n) => update({ subMarginY: n })}
        />
      </Row>
      <Row label={t("Subtitle language")} sub={t("Picks the deinflection rules used for lookups.")}>
        <select
          value={settings.subLookupLanguage}
          onChange={(e) => update({ subLookupLanguage: e.target.value })}
          className={selectCls}
        >
          {LOOKUP_LANGUAGE_OPTIONS.map(([id, label]) => (
            <option key={id} value={id}>
              {t(label)}
            </option>
          ))}
        </select>
      </Row>
      <ToggleRow
        label={t("Detect from the subtitle track")}
        sub={t(
          "Lookups and word audio use the selected subtitle's language when it has one; otherwise the language above.",
        )}
        value={settings.subLookupLanguageFromTrack !== false}
        onChange={(v) => update({ subLookupLanguageFromTrack: v })}
      />

      <div className="flex flex-col gap-2">
        {dicts === null ? (
          <span className="text-[12.5px] text-ink-subtle">{t("Loading dictionaries…")}</span>
        ) : dicts.length === 0 ? (
          <span className="text-[12.5px] text-ink-subtle">
            {t("No dictionaries yet. Import Yomitan .zip files such as JMdict or Jitendex.")}
          </span>
        ) : (
          dicts.map((d) => (
            <div
              key={d.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-edge-soft bg-canvas/40 px-4 py-2.5"
            >
              <label className="flex min-w-0 items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={d.enabled}
                  onChange={(e) =>
                    setDictionaryEnabled(d.id, e.target.checked)
                      .then(refresh)
                      .catch((err) => setMsg(String(err)))
                  }
                />
                <span className="truncate text-[13.5px] text-ink">{d.name}</span>
              </label>
              <button
                type="button"
                title={t("Remove")}
                onClick={() =>
                  deleteDictionary(d.id)
                    .then(refresh)
                    .catch((err) => setMsg(String(err)))
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 size={14} strokeWidth={2.2} />
              </button>
            </div>
          ))
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={pick} disabled={!!busy} className={primaryBtn}>
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Plus size={14} strokeWidth={2.4} />
          )}
          {busy ? t("Importing {name}…", { name: busy }) : t("Import dictionary (.zip)")}
        </button>
      </div>
      <DictionaryDownloads installed={dicts?.map((d) => d.name) ?? []} onImported={refresh} />
      {msg && (
        <p className="whitespace-pre-wrap text-[12.5px] leading-relaxed text-ink-muted">{msg}</p>
      )}
    </Section>
  );
}

function SubtitleHistorySection() {
  const { settings, update } = useSettings();
  const t = useT();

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
  const maxLines = sanitizeSubHistoryMaxLines(settings.subHistoryMaxLines);
  const scope = sanitizeSubHistoryScope(settings.subHistoryScope);
  const lineClick = sanitizeSubHistoryLineClickAction(settings.subHistoryLineClickAction);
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
  const keepSeen = sanitizeSubHistorySpokenKeepSeen(settings.subHistorySpokenKeepSeen);
  const autoReturnSec = sanitizeSubHistoryAutoReturnSec(settings.subHistoryAutoReturnSec);
  const triggerMode = sanitizeSubHistoryTriggerMode(settings.subHistoryTriggerMode);
  const hideMainSub = sanitizeSubHistoryHideMainSub(settings.subHistoryHideMainSub);

  const resetDefaults = () => {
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
    <Section
      title={t("Subtitle history")}
      subtitle={t(
        "Review spoken or full-track subtitle lines inside the player, jump to any line, look up words, and mine Anki cards with matching audio and screenshots.",
      )}
    >
      <Row label={t("History layout")} sub={t("Where the subtitle history panel sits over the video.")}>
        <select
          value={layout}
          onChange={(e) => update({ subHistoryLayout: e.target.value as SubHistoryLayout })}
          className={selectCls}
        >
          <option value="right">{t("Right panel")}</option>
          <option value="left">{t("Left panel")}</option>
          <option value="above">{t("Above subtitles")}</option>
          <option value="corner">{t("Corner")}</option>
          <option value="custom">{t("Free (custom)")}</option>
        </select>
      </Row>

      {layout === "corner" && (
        <Row label={t("Corner position")} sub={t("Which corner the card anchors to.")}>
          <select
            value={corner}
            onChange={(e) => update({ subHistoryCorner: e.target.value as SubHistoryCorner })}
            className={selectCls}
          >
            <option value="top-right">{t("Top right")}</option>
            <option value="top-left">{t("Top left")}</option>
            <option value="bottom-right">{t("Bottom right")}</option>
            <option value="bottom-left">{t("Bottom left")}</option>
          </select>
        </Row>
      )}

      {layout === "custom" && (
        <>
          <Row label={t("Free position X")}>
            <RangeInput
              value={Math.round(customX * 100)}
              min={0}
              max={100}
              suffix="%"
              onChange={(n) => update({ subHistoryCustomX: Math.round(n) / 100 })}
            />
          </Row>
          <Row label={t("Free position Y")}>
            <RangeInput
              value={Math.round(customY * 100)}
              min={0}
              max={100}
              suffix="%"
              onChange={(n) => update({ subHistoryCustomY: Math.round(n) / 100 })}
            />
          </Row>
          <Row label={t("Free width")}>
            <RangeInput
              value={Math.round(customW * 100)}
              min={Math.round(SUB_HISTORY_CUSTOM_SIZE_MIN * 100)}
              max={Math.round(SUB_HISTORY_CUSTOM_SIZE_MAX * 100)}
              suffix="%"
              onChange={(n) => update({ subHistoryCustomW: Math.round(n) / 100 })}
            />
          </Row>
          <Row label={t("Free height")}>
            <RangeInput
              value={Math.round(customH * 100)}
              min={Math.round(SUB_HISTORY_CUSTOM_SIZE_MIN * 100)}
              max={Math.round(SUB_HISTORY_CUSTOM_SIZE_MAX * 100)}
              suffix="%"
              onChange={(n) => update({ subHistoryCustomH: Math.round(n) / 100 })}
            />
          </Row>
        </>
      )}

      <Row
        label={t("History header visibility")}
        sub={t("Always show top controls, reveal only on hover, or keep the panel completely clean.")}
      >
        <select
          value={headerMode}
          onChange={(e) => update({ subHistoryHeaderMode: e.target.value as SubHistoryHeaderMode })}
          className={selectCls}
        >
          <option value="always">{t("Always show")}</option>
          <option value="hover">{t("Show on hover")}</option>
          <option value="hidden">{t("Hidden (Clean)")}</option>
        </select>
      </Row>

      <ToggleRow
        label={t("Match Harbor theme")}
        sub={t("Adapt panel colors automatically to your active Harbor theme.")}
        value={matchTheme}
        onChange={(v) => update({ subHistoryMatchTheme: v })}
      />

      {!matchTheme && (
        <>
          <Row label={t("Background color")}>
            <ColorPopoverTrigger
              value={bgColor}
              onChange={(c) => update({ subHistoryBgColor: c })}
              label={bgColor.toUpperCase()}
              direction="down"
              portal
            />
          </Row>
          <Row label={t("History text color")}>
            <ColorPopoverTrigger
              value={textColor}
              onChange={(c) => update({ subHistoryTextColor: c })}
              label={textColor.toUpperCase()}
              direction="down"
              portal
            />
          </Row>
          <Row label={t("Accent color")}>
            <ColorPopoverTrigger
              value={accentColor}
              onChange={(c) => update({ subHistoryAccentColor: c })}
              label={accentColor.toUpperCase()}
              direction="down"
              portal
            />
          </Row>
        </>
      )}

      <Row label={t("History opacity")}>
        <RangeInput
          value={opacityPct}
          min={Math.round(SUB_HISTORY_OPACITY_MIN * 100)}
          max={Math.round(SUB_HISTORY_OPACITY_MAX * 100)}
          suffix="%"
          onChange={(n) => update({ subHistoryOpacity: Math.round(n) / 100 })}
        />
      </Row>
      <Row label={t("Background blur")}>
        <RangeInput
          value={blur}
          min={SUB_HISTORY_BLUR_MIN}
          max={SUB_HISTORY_BLUR_MAX}
          suffix="px"
          onChange={(n) => update({ subHistoryBlur: n })}
        />
      </Row>
      <Row label={t("History font size")}>
        <RangeInput
          value={fontSize}
          min={SUB_HISTORY_FONT_SIZE_MIN}
          max={SUB_HISTORY_FONT_SIZE_MAX}
          suffix="px"
          onChange={(n) => update({ subHistoryFontSize: n })}
        />
      </Row>
      <Row label={t("Panel width")}>
        <RangeInput
          value={width}
          min={SUB_HISTORY_WIDTH_MIN}
          max={SUB_HISTORY_WIDTH_MAX}
          suffix="px"
          onChange={(n) => update({ subHistoryWidth: n })}
        />
      </Row>
      <Row label={t("Max height")}>
        <RangeInput
          value={maxHeight}
          min={SUB_HISTORY_MAX_HEIGHT_MIN}
          max={SUB_HISTORY_MAX_HEIGHT_MAX}
          suffix="%"
          onChange={(n) => update({ subHistoryMaxHeight: n })}
        />
      </Row>
      <Row label={t("Max lines")}>
        <RangeInput
          value={maxLines}
          min={SUB_HISTORY_MAX_LINES_MIN}
          max={SUB_HISTORY_MAX_LINES_MAX}
          suffix=""
          onChange={(n) => update({ subHistoryMaxLines: n })}
        />
      </Row>

      <Row label={t("Current line highlight style")}>
        <select
          value={currentStyle}
          onChange={(e) =>
            update({ subHistoryCurrentStyle: e.target.value as SubHistoryHighlightStyle })
          }
          className={selectCls}
        >
          <option value="left-bar">{t("Left bar")}</option>
          <option value="text-marker">{t("Text highlight")}</option>
          <option value="text-accent">{t("Text color")}</option>
          <option value="underline">{t("Text underline")}</option>
          <option value="outline">{t("Row outline")}</option>
          <option value="soft-fill">{t("Row fill")}</option>
          <option value="bar-and-fill">{t("Bar + fill")}</option>
          <option value="outline-fill">{t("Outline + fill")}</option>
          <option value="off">{t("Off")}</option>
        </select>
      </Row>
      <Row label={t("Current line highlight shape")}>
        <select
          value={currentShape}
          onChange={(e) =>
            update({ subHistoryCurrentShape: e.target.value as SubHistoryHighlightShape })
          }
          className={selectCls}
        >
          <option value="sharp">{t("Sharp")}</option>
          <option value="subtle">{t("Subtle")}</option>
          <option value="rounded">{t("Rounded")}</option>
          <option value="pill">{t("Pill")}</option>
        </select>
      </Row>
      <Row label={t("Current line highlight color")}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ subHistoryCurrentColor: currentColor ? "" : accentColor })}
            className={ghostBtn}
          >
            {currentColor ? t("Use accent") : t("Following accent")}
          </button>
          <ColorPopoverTrigger
            value={currentColor || accentColor}
            onChange={(c) => update({ subHistoryCurrentColor: c })}
            label={currentColor ? currentColor.toUpperCase() : t("Custom")}
            highlighted={!!currentColor}
            direction="down"
            portal
          />
        </div>
      </Row>
      <Row label={t("Selection highlight style")}>
        <select
          value={focusStyle}
          onChange={(e) =>
            update({ subHistoryFocusStyle: e.target.value as SubHistoryHighlightStyle })
          }
          className={selectCls}
        >
          <option value="left-bar">{t("Left bar")}</option>
          <option value="text-marker">{t("Text highlight")}</option>
          <option value="text-accent">{t("Text color")}</option>
          <option value="underline">{t("Text underline")}</option>
          <option value="outline">{t("Row outline")}</option>
          <option value="soft-fill">{t("Row fill")}</option>
          <option value="bar-and-fill">{t("Bar + fill")}</option>
          <option value="outline-fill">{t("Outline + fill")}</option>
          <option value="off">{t("Off")}</option>
        </select>
      </Row>
      <Row label={t("Selection highlight shape")}>
        <select
          value={focusShape}
          onChange={(e) =>
            update({ subHistoryFocusShape: e.target.value as SubHistoryHighlightShape })
          }
          className={selectCls}
        >
          <option value="sharp">{t("Sharp")}</option>
          <option value="subtle">{t("Subtle")}</option>
          <option value="rounded">{t("Rounded")}</option>
          <option value="pill">{t("Pill")}</option>
        </select>
      </Row>
      <Row label={t("Selection highlight color")}>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => update({ subHistoryFocusColor: focusColor ? "" : accentColor })}
            className={ghostBtn}
          >
            {focusColor ? t("Use accent") : t("Following accent")}
          </button>
          <ColorPopoverTrigger
            value={focusColor || accentColor}
            onChange={(c) => update({ subHistoryFocusColor: c })}
            label={focusColor ? focusColor.toUpperCase() : t("Custom")}
            highlighted={!!focusColor}
            direction="down"
            portal
          />
        </div>
      </Row>

      <ToggleRow
        label={t("Show timestamps")}
        sub={t("Display the timestamp badge next to each subtitle line.")}
        value={settings.subHistoryShowTimestamps !== false}
        onChange={(v) => update({ subHistoryShowTimestamps: v })}
      />
      <ToggleRow
        label={t("Show secondary subtitle")}
        sub={t("Include the secondary subtitle text underneath each entry when available.")}
        value={settings.subHistoryShowSecondary !== false}
        onChange={(v) => update({ subHistoryShowSecondary: v })}
      />
      <ToggleRow
        label={t("Auto-scroll")}
        sub={t("Follow new subtitle lines automatically unless you scroll back.")}
        value={settings.subHistoryAutoScroll !== false}
        onChange={(v) => update({ subHistoryAutoScroll: v })}
      />
      <ToggleRow
        label={t("Keep reached lines on rewind")}
        sub={t("In Spoken so far mode, keep previously reached lines visible when you seek backward.")}
        value={keepSeen}
        onChange={(v) => update({ subHistorySpokenKeepSeen: v })}
      />
      <ToggleRow
        label={t("Hide main subtitle while History is open")}
        sub={t(
          "Automatically hide the centered subtitle on the video while Subtitle History is open, without stopping the history feed.",
        )}
        value={hideMainSub}
        onChange={(v) => update({ subHistoryHideMainSub: v })}
      />

      <Row
        label={t("Auto-return to current line")}
        sub={t(
          "Resume following the active line automatically after manual scrolling while video is playing.",
        )}
      >
        <select
          value={String(autoReturnSec)}
          onChange={(e) =>
            update({ subHistoryAutoReturnSec: sanitizeSubHistoryAutoReturnSec(Number(e.target.value)) })
          }
          className={selectCls}
        >
          {SUB_HISTORY_AUTO_RETURN_PRESETS.map((sec) => (
            <option key={sec} value={String(sec)}>
              {sec === 0 ? t("Off") : `${sec}s`}
            </option>
          ))}
        </select>
      </Row>

      <Row
        label={t("History shortcut mode")}
        sub={t("Choose whether Toggle subtitle history toggles open/closed or opens while held.")}
      >
        <select
          value={triggerMode}
          onChange={(e) => update({ subHistoryTriggerMode: e.target.value as SubHistoryTriggerMode })}
          className={selectCls}
        >
          <option value="toggle">{t("Toggle")}</option>
          <option value="hold">{t("Hold to peek (locks on interaction)")}</option>
        </select>
      </Row>

      <Row
        label={t("History scope")}
        sub={t("Show only lines spoken up to the current timestamp or the entire subtitle track.")}
      >
        <select
          value={scope}
          onChange={(e) => update({ subHistoryScope: e.target.value as SubHistoryScope })}
          className={selectCls}
        >
          <option value="spoken">{t("Spoken so far")}</option>
          <option value="full">{t("Full track")}</option>
        </select>
      </Row>

      <Row
        label={t("Line click action")}
        sub={t("What clicking or activating a line in Subtitle History does.")}
      >
        <select
          value={lineClick}
          onChange={(e) =>
            update({ subHistoryLineClickAction: e.target.value as SubHistoryLineClickAction })
          }
          className={selectCls}
        >
          <option value="seek">{t("Seek to line")}</option>
          <option value="lookup">{t("Word lookup")}</option>
          <option value="copy">{t("Copy text")}</option>
          <option value="off">{t("Off")}</option>
        </select>
      </Row>

      <div className="flex justify-end">
        <button type="button" onClick={resetDefaults} className={ghostBtn}>
          {t("Reset defaults")}
        </button>
      </div>
    </Section>
  );
}

function AiExplanationSection() {
  const { settings, update } = useSettings();
  const t = useT();
  const openRouter = isOpenRouterEndpoint(settings.aiExplainEndpoint);
  const bodyProblem = validateBodyJson(settings.aiExplainBodyJson);

  return (
    <Section
      title={t("AI Explanation")}
      subtitle={t(
        "Generate a contextual explanation of the looked-up word with your own AI provider. Requests go directly from this device to any OpenAI-compatible endpoint (OpenRouter, OpenAI, DeepSeek, Groq, a local server…).",
      )}
    >
      <ToggleRow
        label={t("AI explanation in the popup")}
        sub={t("Shows the explanation above the dictionary entries.")}
        value={settings.subLookupAiEnabled}
        onChange={(v) => update({ subLookupAiEnabled: v })}
      />
      <TextRow
        label={t("Custom endpoint")}
        sub={t("Full URL, used exactly as entered. No path is appended.")}
        value={settings.aiExplainEndpoint}
        placeholder="https://api.example.com/v1/chat/completions"
        onCommit={(v) => update({ aiExplainEndpoint: v.trim() })}
      />
      <TextRow
        label={t("API key")}
        sub={t("Stored on this device only.")}
        value={settings.aiExplainKey}
        secret
        onCommit={(v) => update({ aiExplainKey: v.trim() })}
      />
      <TextRow
        label={t("Model")}
        sub={t("Model ID sent to the provider.")}
        value={settings.aiExplainModel}
        placeholder="vendor/model"
        onCommit={(v) => update({ aiExplainModel: v.trim() })}
      />
      {openRouter && (
        <>
          <Row label={t("OpenRouter provider routing")}>
            <select
              value={settings.aiExplainRoutingMode}
              onChange={(e) =>
                update({ aiExplainRoutingMode: e.target.value as Settings["aiExplainRoutingMode"] })
              }
              className={selectCls}
            >
              <option value="">{t("Default")}</option>
              <option value="order">{t("Prioritize listed providers")}</option>
              <option value="only">{t("Only listed providers")}</option>
              <option value="ignore">{t("Ignore listed providers")}</option>
            </select>
          </Row>
          <TextRow
            label={t("OpenRouter provider slugs")}
            sub={t("Separated by commas or line breaks.")}
            value={settings.aiExplainRoutingSlugs}
            placeholder="deepinfra/turbo, fireworks"
            onCommit={(v) => update({ aiExplainRoutingSlugs: v })}
          />
          <ToggleRow
            label={t("Allow OpenRouter fallbacks")}
            value={settings.aiExplainAllowFallbacks}
            onChange={(v) => update({ aiExplainAllowFallbacks: v })}
          />
        </>
      )}
      <Row label={t("Thinking mode")}>
        <select
          value={settings.aiExplainThinkingMode}
          onChange={(e) =>
            update({ aiExplainThinkingMode: e.target.value as Settings["aiExplainThinkingMode"] })
          }
          className={selectCls}
        >
          <option value="">{t("Default")}</option>
          <option value="enabled">{t("Enabled")}</option>
          <option value="disabled">{t("Disabled")}</option>
        </select>
      </Row>
      <Row label={t("Thinking intensity")}>
        <select
          value={settings.aiExplainThinkingIntensity}
          onChange={(e) =>
            update({
              aiExplainThinkingIntensity: e.target.value as Settings["aiExplainThinkingIntensity"],
            })
          }
          className={selectCls}
        >
          <option value="">{t("Default")}</option>
          <option value="high">{t("High")}</option>
          <option value="max">{t("Max")}</option>
          <option value="custom">{t("Custom")}</option>
        </select>
      </Row>
      {settings.aiExplainThinkingIntensity === "custom" && (
        <TextRow
          label={t("Custom thinking value")}
          sub={t("A word, a token count, or a JSON object.")}
          value={settings.aiExplainThinkingValue}
          placeholder='medium, 2000, or {"max_tokens":2000}'
          onCommit={(v) => update({ aiExplainThinkingValue: v })}
        />
      )}
      <TextAreaRow
        label={t("Custom request body JSON")}
        sub={t("A JSON object merged over the generated request.")}
        value={settings.aiExplainBodyJson}
        placeholder='{"reasoning":{"max_tokens":2000}}'
        error={bodyProblem ? t(bodyProblem) : null}
        mono
        onCommit={(v) => update({ aiExplainBodyJson: v })}
      />
      <ToggleRow
        label={t("Auto generate on lookup")}
        sub={t("When off, the box appears without sending a request and you generate it manually.")}
        value={settings.subLookupAiAuto}
        onChange={(v) => update({ subLookupAiAuto: v })}
      />
      <ToggleRow
        label={t("Real time response")}
        sub={t("Stream the explanation into the popup as it is written.")}
        value={settings.aiExplainStream}
        onChange={(v) => update({ aiExplainStream: v })}
      />
      <ToggleRow
        label={t("Cancel unfinished requests")}
        sub={t(
          "Drop an explanation still being generated when the popup closes or another word is looked up.",
        )}
        value={settings.aiExplainCancelPending}
        onChange={(v) => update({ aiExplainCancelPending: v })}
      />
      <ToggleRow
        label={t("Fallback for unknown words")}
        sub={t(
          "Open the popup for words no dictionary contains, with only the AI explanation, so they can still go to Anki.",
        )}
        value={settings.subLookupAiUnknown}
        onChange={(v) => update({ subLookupAiUnknown: v })}
      />
      <TextRow
        label={t("Answer language")}
        sub={t(
          "The language the explanation is written in. Fills {answerLanguage} in the prompt.",
          {
            answerLanguage: "{{answerLanguage}}",
          },
        )}
        value={settings.aiExplainAnswerLanguage}
        placeholder="English"
        narrow
        onCommit={(v) => update({ aiExplainAnswerLanguage: v.trim() || "English" })}
      />
      <TextAreaRow
        label={t("Custom prompt")}
        sub={t(
          "Use {target} for the word, {sentence} for its context, and {answerLanguage} for the answer language.",
          {
            target: "{{target}}",
            sentence: "{{sentence}}",
            answerLanguage: "{{answerLanguage}}",
          },
        )}
        value={settings.aiExplainPrompt}
        placeholder={AI_EXPLAIN_DEFAULT_PROMPT}
        onCommit={(v) => update({ aiExplainPrompt: v })}
        onReset={() => update({ aiExplainPrompt: AI_EXPLAIN_DEFAULT_PROMPT })}
      />
      <TextAreaRow
        label={t("System prompt")}
        sub={t("Optional instructions sent before the user prompt. Leave empty to send none.")}
        value={settings.aiExplainSystemPrompt}
        onCommit={(v) => update({ aiExplainSystemPrompt: v })}
        onReset={() => update({ aiExplainSystemPrompt: AI_EXPLAIN_DEFAULT_SYSTEM_PROMPT })}
      />
      <TextRow
        label={t("Temperature")}
        sub={t("Between 0 and 2. Lower is more deterministic.")}
        value={String(settings.aiExplainTemperature)}
        placeholder="0.7"
        narrow
        onCommit={(v) => {
          const n = Number(v.trim().replace(",", "."));
          update({
            aiExplainTemperature:
              Number.isFinite(n) && v.trim() ? Math.max(0, Math.min(2, n)) : 0.7,
          });
        }}
      />
    </Section>
  );
}

// A text field that saves when it loses focus or Enter is pressed.
function TextRow({
  label,
  sub,
  value,
  placeholder,
  secret,
  narrow,
  onCommit,
}: {
  label: string;
  sub?: string;
  value: string;
  placeholder?: string;
  secret?: boolean;
  narrow?: boolean;
  onCommit: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <Row label={label} sub={sub}>
      <input
        type={secret ? "password" : "text"}
        value={draft}
        placeholder={placeholder}
        spellCheck={false}
        autoComplete="off"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== value && onCommit(draft)}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={`${inputCls} ${narrow ? "w-[90px]" : "w-full sm:w-[300px]"}`}
      />
    </Row>
  );
}

function TextAreaRow({
  label,
  sub,
  value,
  placeholder,
  error,
  mono,
  onCommit,
  onReset,
}: {
  label: string;
  sub?: string;
  value: string;
  placeholder?: string;
  error?: string | null;
  mono?: boolean;
  onCommit: (v: string) => void;
  onReset?: () => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  // Grow with the text so long prompts are readable without scrolling a
  // three-line box; past the cap the box scrolls instead.
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [draft]);
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-edge-soft bg-canvas/40 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[14px] font-medium text-ink">{label}</span>
          {sub && <span className="text-[12.5px] text-ink-subtle">{sub}</span>}
        </div>
        {onReset && (
          <button type="button" onClick={onReset} className={ghostBtn}>
            {t("Reset")}
          </button>
        )}
      </div>
      <textarea
        ref={ref}
        value={draft}
        rows={3}
        placeholder={placeholder}
        spellCheck={false}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== value && onCommit(draft)}
        className={`max-h-[60vh] w-full resize-y overflow-y-auto rounded-lg border bg-raised px-3 py-2 text-[12.5px] text-ink outline-none focus:border-ink ${
          error ? "border-danger" : "border-edge"
        } ${mono ? "font-mono" : ""}`}
      />
      {error && <span className="text-[12px] text-danger">{error}</span>}
    </div>
  );
}

// Every Edge voice by locale, the lookup language's locales first.
function groupEdgeVoices(voices: EdgeNarrationVoice[], iso: string) {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames(undefined, { type: "language" });
  } catch {
    names = null;
  }
  const byLocale = new Map<string, EdgeNarrationVoice[]>();
  for (const v of voices) {
    const list = byLocale.get(v.locale);
    if (list) list.push(v);
    else byLocale.set(v.locale, [v]);
  }
  const own = (locale: string) => locale.toLowerCase().startsWith(`${iso}-`);
  return Array.from(byLocale, ([locale, list]) => {
    let label = locale;
    try {
      const name = names?.of(locale);
      if (name && name !== locale) label = `${name} (${locale})`;
    } catch {
      /* keep the code */
    }
    return { locale, label, voices: list };
  }).sort(
    (a, b) => Number(own(b.locale)) - Number(own(a.locale)) || a.label.localeCompare(b.label),
  );
}

const WORD_AUDIO_DESCRIPTIONS: Record<WordAudioSourceType, string> = {
  local:
    "A local-audio-yomichan database (Forvo, NHK16, Shinmeikai8, JPod101). Pick android.db, or entries.db next to its *_files folders. The Flatpak build can only read android.db.",
  jpod101: "Recorded Japanese words from JapanesePod101.",
  languagepod101: "Recorded words from the LanguagePod101 sites, in about 35 languages.",
  jisho: "Recorded Japanese words from Jisho.org.",
  "lingua-libre": "Recordings shared on Wikimedia Commons by Lingua Libre speakers.",
  wiktionary: "Wiktionary recordings on Wikimedia Commons.",
  "edge-tts": "Microsoft Edge's online neural voices, the same ones the eBook narration uses.",
  custom: "An audio file at your own URL. {term}, {reading} and {language} are filled in.",
  "custom-json":
    "A URL that answers with a list of audio files, such as a local audio server. {term}, {reading} and {language} are filled in.",
};

function WordAudioSection() {
  const { settings, update } = useSettings();
  const t = useT();
  const sources = sanitizeWordAudioSources(settings.wordAudioSources);
  const save = (next: WordAudioSource[]) => update({ wordAudioSources: next });
  const patch = (i: number, p: Partial<WordAudioSource>) =>
    save(sources.map((s, j) => (j === i ? { ...s, ...p } : s)));
  const edgeOn = sources.some((s) => s.type === "edge-tts" && s.enabled);
  const [voices, setVoices] = useState<EdgeNarrationVoice[] | null>(null);
  useEffect(() => {
    if (!edgeOn || voices) return;
    fetchEdgeNarrationVoices()
      .then(setVoices)
      .catch(() => setVoices([]));
  }, [edgeOn, voices]);
  const iso = wordAudioLanguage(settings.subLookupLanguage || "japanese").iso;
  const voiceGroups = useMemo(() => groupEdgeVoices(voices ?? [], iso), [voices, iso]);
  const pick = async () => {
    const picked = await open({
      multiple: false,
      filters: [{ name: "Local audio database", extensions: ["db"] }],
    }).catch(() => null);
    if (typeof picked === "string") update({ localAudioDbPath: picked });
  };
  const arrowBtn =
    "flex h-5 w-6 items-center justify-center rounded text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink disabled:opacity-30";
  return (
    <Section
      title={t("Word audio")}
      subtitle={t(
        "Plays the looked-up word and adds it to Anki cards. Sources are tried from top to bottom, and pressing the audio button again plays the next voice. Online sources send the word to their site.",
      )}
    >
      {sources.map((s, i) => (
        <div key={s.type} className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="flex shrink-0 flex-col">
              <button
                type="button"
                title={t("Move up")}
                aria-label={t("Move up")}
                disabled={i === 0}
                onClick={() => save(moveWordAudioSource(sources, i, -1))}
                className={arrowBtn}
              >
                <ChevronUp size={14} strokeWidth={2.4} />
              </button>
              <button
                type="button"
                title={t("Move down")}
                aria-label={t("Move down")}
                disabled={i === sources.length - 1}
                onClick={() => save(moveWordAudioSource(sources, i, 1))}
                className={arrowBtn}
              >
                <ChevronDown size={14} strokeWidth={2.4} />
              </button>
            </div>
            <div className="min-w-0 flex-1">
              <ToggleRow
                label={t(WORD_AUDIO_SOURCE_NAMES[s.type])}
                sub={t(WORD_AUDIO_DESCRIPTIONS[s.type])}
                value={s.enabled}
                onChange={(v) => patch(i, { enabled: v })}
              />
            </div>
          </div>
          {s.enabled && s.type === "local" && (
            <div className="flex flex-wrap items-center gap-2 pl-4">
              <span
                className="min-w-0 flex-1 truncate font-mono text-[13px] text-ink"
                title={settings.localAudioDbPath}
              >
                {settings.localAudioDbPath || t("No database selected")}
              </span>
              <button type="button" onClick={pick} className={primaryBtn}>
                {t("Choose database")}
              </button>
              {settings.localAudioDbPath && (
                <button
                  type="button"
                  onClick={() => update({ localAudioDbPath: "" })}
                  className={ghostBtn}
                >
                  {t("Clear")}
                </button>
              )}
            </div>
          )}
          {s.enabled && s.type === "edge-tts" && (
            <>
              <Row label={t("Voice")} sub={t("Automatic picks a voice for the lookup language.")}>
                <select
                  value={s.voice ?? ""}
                  onChange={(e) => patch(i, { voice: e.target.value })}
                  className={selectCls}
                >
                  <option value="">{t("Automatic")}</option>
                  {voiceGroups.map((g) => (
                    <optgroup key={g.locale} label={g.label}>
                      {g.voices.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name || v.id}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Row>
              <Row label={t("Read")}>
                <select
                  value={s.speak ?? "reading"}
                  onChange={(e) =>
                    patch(i, { speak: e.target.value === "term" ? "term" : "reading" })
                  }
                  className={selectCls}
                >
                  <option value="reading">{t("The reading (kana), when there is one")}</option>
                  <option value="term">{t("The word as written")}</option>
                </select>
              </Row>
              <ToggleRow
                label={t("Only when no other source has audio")}
                sub={t(
                  "Synthesized speech is used only if no recorded voice is found for the word.",
                )}
                value={s.onlyAsFallback !== false}
                onChange={(v) => patch(i, { onlyAsFallback: v })}
              />
            </>
          )}
          {s.enabled && (s.type === "custom" || s.type === "custom-json") && (
            <TextRow
              label={t("URL")}
              value={s.url ?? ""}
              placeholder={
                s.type === "custom"
                  ? "https://example.com/audio?term={term}&reading={reading}"
                  : "http://localhost:5050/?term={term}&reading={reading}"
              }
              onCommit={(v) => patch(i, { url: v.trim() })}
            />
          )}
        </div>
      ))}
    </Section>
  );
}

function AnkiSection() {
  const { settings, update } = useSettings();
  const t = useT();
  const [decks, setDecks] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const connect = useCallback(async () => {
    setLoading(true);
    try {
      const [d, m] = await Promise.all([ankiDeckNames(settings), ankiModelNames(settings)]);
      setDecks(d);
      setModels(m);
      setStatus({ ok: true, text: t("Connected to Anki") });
    } catch (e) {
      setStatus({ ok: false, text: String(e) });
    } finally {
      setLoading(false);
    }
  }, [settings.ankiUrl]);

  useEffect(() => {
    if (!settings.ankiModel) {
      setFields([]);
      return;
    }
    ankiModelFields(settings, settings.ankiModel)
      .then(setFields)
      .catch(() => setFields([]));
  }, [settings.ankiModel, settings.ankiUrl, decks.length]);

  const setField = (field: string, src: AnkiFieldSource) =>
    update({ ankiFieldMap: { ...settings.ankiFieldMap, [field]: src } });

  const deckOptions =
    decks.includes(settings.ankiDeck) || !settings.ankiDeck ? decks : [settings.ankiDeck, ...decks];
  const modelOptions =
    models.includes(settings.ankiModel) || !settings.ankiModel
      ? models
      : [settings.ankiModel, ...models];

  return (
    <Section
      title={t("Anki")}
      subtitle={t(
        "Adds cards through AnkiConnect with the word, sentence, definitions, a screenshot, the sentence audio and the word audio. Anki must be open with the AnkiConnect add-on.",
      )}
    >
      <Row label={t("AnkiConnect address")}>
        <div className="flex min-w-0 items-center gap-2">
          <input
            value={settings.ankiUrl}
            onChange={(e) => update({ ankiUrl: e.target.value })}
            placeholder="http://127.0.0.1:8765"
            className={`${inputCls} w-[210px]`}
          />
          <button type="button" onClick={connect} disabled={loading} className={ghostBtn}>
            {loading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <RefreshCw size={13} strokeWidth={2.2} />
            )}
            {t("Connect")}
          </button>
        </div>
      </Row>
      {status && (
        <p className={`text-[12.5px] ${status.ok ? "text-success" : "text-danger"}`}>
          {status.text}
        </p>
      )}

      <Row label={t("Deck")}>
        <select
          value={settings.ankiDeck}
          onChange={(e) => update({ ankiDeck: e.target.value })}
          className={selectCls}
        >
          <option value="">{decks.length ? t("Choose…") : t("Connect first")}</option>
          {deckOptions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </Row>
      <Row label={t("Note type")}>
        <select
          value={settings.ankiModel}
          onChange={(e) => update({ ankiModel: e.target.value, ankiFieldMap: {} })}
          className={selectCls}
        >
          <option value="">{models.length ? t("Choose…") : t("Connect first")}</option>
          {modelOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </Row>

      {fields.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-edge-soft bg-canvas/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] font-semibold text-ink">{t("Fields")}</span>
            <button
              type="button"
              onClick={() => update({ ankiFieldMap: guessFieldMap(fields) })}
              className={ghostBtn}
            >
              <Wand2 size={13} strokeWidth={2.2} />
              {t("Auto-fill")}
            </button>
          </div>
          {fields.map((f) => (
            <div key={f} className="flex items-center justify-between gap-3">
              <span className="truncate text-[13px] text-ink-muted">{f}</span>
              <select
                value={settings.ankiFieldMap[f] ?? ""}
                onChange={(e) => setField(f, e.target.value as AnkiFieldSource)}
                className={selectCls}
              >
                {ANKI_FIELD_SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t(s.label)}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      <Row label={t("Tags")} sub={t("Separated by spaces.")}>
        <input
          value={settings.ankiTags}
          onChange={(e) => update({ ankiTags: e.target.value })}
          className={`${inputCls} w-[210px]`}
        />
      </Row>
      <Row
        label={t("Sentence audio padding")}
        sub={t("Seconds added before and after the subtitle line.")}
      >
        <input
          type="number"
          min={0}
          max={5}
          step={0.05}
          value={settings.ankiAudioPadSec}
          onChange={(e) =>
            update({ ankiAudioPadSec: Math.max(0, Math.min(5, Number(e.target.value) || 0)) })
          }
          className={`${inputCls} w-[90px]`}
        />
      </Row>
      <Row
        label={t("Animated clip format")}
        sub={t(
          "For fields set to the animated clip. AVIF is smallest; WebP and GIF play in older Anki versions. Falls back to WebP, then GIF, if an encoder is missing.",
        )}
      >
        <select
          value={settings.ankiClipFormat}
          onChange={(e) => update({ ankiClipFormat: e.target.value as "avif" | "webp" | "gif" })}
          className={selectCls}
        >
          <option value="avif">AVIF</option>
          <option value="webp">WebP</option>
          <option value="gif">GIF</option>
        </select>
      </Row>
      <Row
        label={t("Animated clip size")}
        sub={t("Width in pixels and frames per second. Clips stop after 12 seconds.")}
      >
        <div className="flex items-center gap-2">
          <select
            value={settings.ankiClipWidth}
            onChange={(e) => update({ ankiClipWidth: Number(e.target.value) })}
            className={selectCls}
          >
            {[320, 480, 640, 854].map((w) => (
              <option key={w} value={w}>
                {w}px
              </option>
            ))}
          </select>
          <select
            value={settings.ankiClipFps}
            onChange={(e) => update({ ankiClipFps: Number(e.target.value) })}
            className={selectCls}
          >
            {[8, 10, 12, 15, 24].map((f) => (
              <option key={f} value={f}>
                {f} fps
              </option>
            ))}
          </select>
        </div>
      </Row>
      <ToggleRow
        label={t("Allow duplicate cards")}
        sub={t("When off, words already in the deck are refused.")}
        value={settings.ankiAllowDuplicates}
        onChange={(v) => update({ ankiAllowDuplicates: v })}
      />
      <Row
        label={t("Cards of the word")}
        sub={t(
          "The Anki button shows how many notes the word already has. All decks also finds notes from other decks and note types, such as cards made with Yomitan, with a field that is exactly the word.",
        )}
      >
        <select
          value={settings.ankiNoteCount === "all" ? "all" : "deck"}
          onChange={(e) => update({ ankiNoteCount: e.target.value === "all" ? "all" : "deck" })}
          className={selectCls}
        >
          <option value="deck">{t("This deck")}</option>
          <option value="all">{t("This deck and all decks")}</option>
        </select>
      </Row>
    </Section>
  );
}

// Cards made from the player by hotkey, without looking a word up.
function ImmersionSection() {
  const { settings, update } = useSettings();
  const t = useT();
  const [decks, setDecks] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, m] = await Promise.all([ankiDeckNames(settings), ankiModelNames(settings)]);
      setDecks(d);
      setModels(m);
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }, [settings.ankiUrl]);
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!settings.immersionAudioModel) {
      setFields([]);
      return;
    }
    ankiModelFields(settings, settings.immersionAudioModel)
      .then(setFields)
      .catch(() => setFields([]));
  }, [settings.immersionAudioModel, settings.ankiUrl, models.length]);

  const withCurrent = (list: string[], current: string) =>
    !current || list.includes(current) ? list : [current, ...list];
  const sentenceAudioMapped = Object.values(settings.ankiFieldMap || {}).includes("sentence-audio");

  return (
    <Section
      title={t("Immersion")}
      subtitle={t(
        "Cards straight from the player, without looking a word up: from the subtitle on screen, or from a stretch you record with two presses of the same key (works without subtitles). Set the keys in Settings → Hotkeys → Immersion. mpv only.",
      )}
    >
      <Row
        label={t("Sentence cards")}
        sub={t(
          "Card from the subtitle, Update last card and the Record → card keys use the deck, note type and fields of the Anki section above. With a word selected in the subtitles (highlighted while picking a word, or in an open popup) every mapped field is filled, word and definitions included; without one only the sentence, sentence audio, screenshot or clip and title fields are.",
        )}
      >
        <span
          className={`text-[12.5px] ${sentenceAudioMapped && settings.ankiDeck ? "text-success" : "text-danger"}`}
        >
          {!settings.ankiDeck || !settings.ankiModel
            ? t("Pick a deck and note type above")
            : sentenceAudioMapped
              ? settings.ankiDeck
              : t("Map a field to Sentence audio above")}
        </span>
      </Row>

      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-semibold text-ink">{t("Audio cards")}</span>
        <button type="button" onClick={load} disabled={loading} className={ghostBtn}>
          {loading ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <RefreshCw size={13} strokeWidth={2.2} />
          )}
          {t("Refresh")}
        </button>
      </div>
      {error && <p className="text-[12.5px] text-danger">{error}</p>}
      <Row label={t("Audio card deck")}>
        <select
          value={settings.immersionAudioDeck}
          onChange={(e) => update({ immersionAudioDeck: e.target.value })}
          className={selectCls}
        >
          <option value="">{decks.length ? t("Choose…") : t("Connect first")}</option>
          {withCurrent(decks, settings.immersionAudioDeck).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </Row>
      <Row label={t("Audio card note type")}>
        <select
          value={settings.immersionAudioModel}
          onChange={(e) =>
            update({
              immersionAudioModel: e.target.value,
              immersionAudioField: "",
              immersionAudioSentenceField: "",
            })
          }
          className={selectCls}
        >
          <option value="">{models.length ? t("Choose…") : t("Connect first")}</option>
          {withCurrent(models, settings.immersionAudioModel).map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </Row>
      <Row label={t("Audio field")} sub={t("Gets the audio of the line or of the recording.")}>
        <select
          value={settings.immersionAudioField}
          onChange={(e) => update({ immersionAudioField: e.target.value })}
          className={selectCls}
        >
          <option value="">{fields.length ? t("Choose…") : t("Pick a note type first")}</option>
          {withCurrent(fields, settings.immersionAudioField).map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </Row>
      <Row
        label={t("Sentence field (optional)")}
        sub={t("Gets the subtitle text, when there is one.")}
      >
        <select
          value={settings.immersionAudioSentenceField}
          onChange={(e) => update({ immersionAudioSentenceField: e.target.value })}
          className={selectCls}
        >
          <option value="">{t("(empty)")}</option>
          {withCurrent(fields, settings.immersionAudioSentenceField).map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </Row>

      <Row
        label={t("Update last card window")}
        sub={t("Update last card only touches a card added this many minutes ago or less.")}
      >
        <RangeInput
          value={settings.immersionUpdateWindowMin}
          min={1}
          max={120}
          suffix=" min"
          onChange={(immersionUpdateWindowMin) => update({ immersionUpdateWindowMin })}
        />
      </Row>
      <Row
        label={t("Longest recording")}
        sub={t(
          "A recording longer than this is discarded. Animated clips still stop after 12 seconds.",
        )}
      >
        <RangeInput
          value={settings.immersionRecordMaxSec}
          min={10}
          max={300}
          suffix="s"
          onChange={(immersionRecordMaxSec) => update({ immersionRecordMaxSec })}
        />
      </Row>
    </Section>
  );
}

function RangeInput({
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex w-48 items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
        }}
        className="h-1 w-full appearance-none rounded-full bg-edge-soft accent-ink"
      />
      <span className="w-12 shrink-0 text-right text-[12px] tabular-nums text-ink-muted">
        {value}
        {suffix}
      </span>
    </div>
  );
}
