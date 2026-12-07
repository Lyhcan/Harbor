import { BookOpen, History, Search, Settings2, SlidersHorizontal } from "lucide-react";
import { useT } from "@/lib/i18n";
import { aiExplainReady } from "@/lib/mining/ai-explain";
import {
  LOOKUP_LANGUAGE_OPTIONS,
  useDetectedTrackLanguage,
} from "@/lib/mining/lookup-language";
import {
  POPUP_SIZE_MAX,
  POPUP_SIZE_MIN,
  sanitizePopupSize,
  stepPopupSize,
} from "@/lib/player/lookup-popup-size";
import { sanitizeSubLookupEdgePrevLanding } from "@/lib/player/subtitle-history-config";
import {
  closeSubtitleHistory,
  openHistoryCustomizeBar,
  openSubtitleHistory,
  useLanguageLearningActions,
  useSubtitleHistoryUiState,
} from "@/lib/player/subtitle-history-ui";
import { useSettings } from "@/lib/settings";
import { useBpT } from "../bp-i18n";
import { useBpPlayer } from "./bp-player-context";

const CHIP =
  "flex min-h-[clamp(56px,6.8vh,78px)] items-center justify-between gap-3 rounded-[var(--bp-r-md)] px-[clamp(16px,1.6vw,26px)] text-[clamp(14px,1.95vh,22px)] font-semibold outline-none transition-colors";

export function BpPlayerLanguageLearning() {
  const t = useBpT();
  const tr = useT();
  const { closePanel } = useBpPlayer();
  const { settings, update } = useSettings();
  const historyUi = useSubtitleHistoryUiState();
  const actions = useLanguageLearningActions();
  const detectedLang = useDetectedTrackLanguage();

  const popupSize = sanitizePopupSize(settings.subLookupPopupSize, 100);
  const prevLanding = sanitizeSubLookupEdgePrevLanding(settings.subLookupEdgePrevLanding);
  const aiReady = aiExplainReady(settings) || settings.subLookupAiEnabled;
  const detectMode = settings.subLookupLanguageFromTrack !== false;
  const detectedLabel =
    LOOKUP_LANGUAGE_OPTIONS.find(([id]) => id === detectedLang)?.[1] ?? detectedLang;

  return (
    <div
      data-bp-dialog
      className="flex h-full flex-col justify-center gap-[clamp(14px,2vh,26px)] px-[var(--bp-gutter)]"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpen size={28} className="text-accent" />
          <h2 className="font-display text-[clamp(24px,3.8vh,48px)] font-semibold text-ink">
            {t("Language Learning")}
          </h2>
        </div>
      </div>

      <div
        data-bp-scroll-y
        className="grid max-h-[64vh] grid-cols-1 gap-[clamp(8px,1vw,14px)] overflow-y-auto pr-1 md:grid-cols-2"
      >
        <button
          type="button"
          data-bp-focusable
          data-bp-chip
          data-bp-autofocus="true"
          onClick={() => {
            closePanel();
            if (historyUi.open) {
              closeSubtitleHistory();
            } else {
              openSubtitleHistory({ focus: true, mode: "list", returnToPassiveOnBack: false });
            }
          }}
          className={`${CHIP} ${
            historyUi.open
              ? "bg-[var(--bp-on)] text-ink"
              : "border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink"
          }`}
        >
          <span className="flex items-center gap-2.5">
            <History size={20} />
            <span>{tr("Subtitle History")}</span>
          </span>
          <span className="text-[0.85em] opacity-80">{historyUi.open ? tr("On") : tr("Off")}</span>
        </button>

        <button
          type="button"
          data-bp-focusable
          data-bp-chip
          onClick={() => {
            closePanel();
            openHistoryCustomizeBar();
          }}
          className={`${CHIP} border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink`}
        >
          <span className="flex items-center gap-2.5">
            <SlidersHorizontal size={20} />
            <span>{tr("Customize")}</span>
          </span>
        </button>

        <BpToggleChip
          label={tr("Hide main subtitle while History is open")}
          on={settings.subHistoryHideMainSub}
          onToggle={() =>
            update({ subHistoryHideMainSub: !settings.subHistoryHideMainSub })
          }
        />

        <button
          type="button"
          data-bp-focusable
          data-bp-chip
          onClick={() => {
            closePanel();
            actions?.toggleWordLookup();
          }}
          className={`${CHIP} border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink`}
        >
          <span className="flex items-center gap-2.5">
            <Search size={20} />
            <span>{tr("Word lookup")}</span>
          </span>
        </button>

        <BpToggleChip
          label={tr("Look up words in subtitles")}
          on={settings.subLookupEnabled}
          onToggle={() => update({ subLookupEnabled: !settings.subLookupEnabled })}
        />

        <BpToggleChip
          label={tr("Pause while the popup is open")}
          on={settings.subLookupPauseOnHover}
          onToggle={() => update({ subLookupPauseOnHover: !settings.subLookupPauseOnHover })}
        />

        <BpToggleChip
          label={tr("Keep popup open on mouse leave")}
          on={settings.subLookupStayOpen}
          onToggle={() => update({ subLookupStayOpen: !settings.subLookupStayOpen })}
        />

        <BpToggleChip
          label={tr("Keep the screen clean during Word lookup")}
          on={settings.subLookupKeepScreenClean}
          onToggle={() =>
            update({ subLookupKeepScreenClean: !settings.subLookupKeepScreenClean })
          }
        />

        <BpToggleChip
          label={`${tr("Jump across lines at word edges")} (${prevLanding === "last" ? tr("Last") : tr("First")})`}
          on={settings.subLookupEdgeWrap}
          onToggle={() => update({ subLookupEdgeWrap: !settings.subLookupEdgeWrap })}
        />

        <button
          type="button"
          data-bp-focusable
          data-bp-chip
          onClick={() =>
            update({ subLookupEdgePrevLanding: prevLanding === "last" ? "first" : "last" })
          }
          className={`${CHIP} border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink`}
        >
          <span>{tr("When jumping to the previous line")}</span>
          <span className="text-accent">
            {prevLanding === "last" ? tr("Last word") : tr("First word")}
          </span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-bp-focusable
            data-bp-chip
            disabled={popupSize <= POPUP_SIZE_MIN}
            onClick={() => update({ subLookupPopupSize: stepPopupSize(popupSize, -1) })}
            className={`${CHIP} flex-1 justify-center border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink disabled:opacity-40`}
          >
            {tr("Popup size")} −
          </button>
          <span className="min-w-[74px] text-center text-[clamp(15px,2vh,22px)] font-bold tabular-nums text-ink">
            {popupSize}%
          </span>
          <button
            type="button"
            data-bp-focusable
            data-bp-chip
            disabled={popupSize >= POPUP_SIZE_MAX}
            onClick={() => update({ subLookupPopupSize: stepPopupSize(popupSize, 1) })}
            className={`${CHIP} flex-1 justify-center border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink disabled:opacity-40`}
          >
            +
          </button>
        </div>

        <button
          type="button"
          data-bp-focusable
          data-bp-chip
          onClick={() => update({ subLookupLanguageFromTrack: !detectMode })}
          className={`${CHIP} border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink`}
        >
          <span>{tr("Lookup language")}</span>
          <span className="text-[0.85em] text-accent">
            {detectMode
              ? detectedLabel
                ? tr("Detect from track ({lang})", { lang: tr(detectedLabel) })
                : tr("Detect from track")
              : tr(
                  LOOKUP_LANGUAGE_OPTIONS.find(([id]) => id === settings.subLookupLanguage)?.[1] ??
                    settings.subLookupLanguage,
                )}
          </span>
        </button>

        {aiReady && (
          <>
            <BpToggleChip
              label={tr("AI explanation")}
              on={settings.subLookupAiEnabled}
              onToggle={() => update({ subLookupAiEnabled: !settings.subLookupAiEnabled })}
            />
            <BpToggleChip
              label={tr("Auto generate")}
              on={settings.subLookupAiAuto}
              onToggle={() => update({ subLookupAiAuto: !settings.subLookupAiAuto })}
            />
          </>
        )}

        <button
          type="button"
          data-bp-focusable
          data-bp-chip
          onClick={() => {
            closePanel();
            actions?.openDictionarySettings();
          }}
          className={`${CHIP} border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink`}
        >
          <span className="flex items-center gap-2.5">
            <Settings2 size={20} />
            <span>{tr("Dictionary & Anki settings")}</span>
          </span>
        </button>
      </div>
    </div>
  );
}

function BpToggleChip({
  label,
  on,
  onToggle,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  const tr = useT();
  return (
    <button
      type="button"
      data-bp-focusable
      data-bp-chip
      aria-pressed={on}
      onClick={onToggle}
      className={`${CHIP} ${
        on
          ? "bg-[var(--bp-on)] text-ink"
          : "border border-[var(--bp-edge)] bg-[var(--bp-panel)] text-ink-subtle"
      }`}
    >
      <span className="truncate">{label}</span>
      <span className="shrink-0 text-[0.85em]">{on ? tr("On") : tr("Off")}</span>
    </button>
  );
}
