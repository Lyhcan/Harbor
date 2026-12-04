import { AlertTriangle, Check, Languages, Loader2, RotateCw, Sparkles, X } from "lucide-react";
import {
  useAiSubtitlesHandle,
  type AiSubtitlesMenuState,
  type AiSubtitlesMenuTrack,
} from "@/components/player/subtitle-menu/ai-subtitles-store";
import {
  formatAutomationBadgeKey,
  resolveSmartMenuAutomationUi,
} from "@/lib/ai-subtitles/automation";
import type { AiSubtitlesSeriesMode } from "@/lib/ai-subtitles/settings";
import type { TrackInfo } from "@/lib/player/bridge";
import { trackLanguageName } from "@/lib/subtitles/language";
import { useBpT } from "../bp-i18n";
import {
  Chip,
  LABEL,
  MUTED,
  NOTE,
  ROW_FIX,
  Row,
  SPIN,
  SubLine,
  type BpSubT,
} from "./bp-subtitle-parts";

const SERIES_MODE_OPTIONS: ReadonlyArray<{ id: AiSubtitlesSeriesMode; label: string }> = [
  { id: "inherit", label: "Follow global default" },
  { id: "always", label: "Always" },
  { id: "missing", label: "When missing" },
  { id: "never", label: "Never" },
];

function shortModelName(model: string): string {
  const last = model.split("/").pop() ?? model;
  return last.split(":")[0] || last;
}

function trackBadgeLabel(track: AiSubtitlesMenuTrack, t: BpSubT): string {
  if (track.isPartial) {
    return t("AI · {percent}%", { percent: track.percent });
  }
  return "AI";
}

function jobStageText(job: AiSubtitlesMenuState["job"], t: BpSubT): string {
  if (!job) return "";
  if (job.stage === "extracting") {
    return job.resumingFromPartial
      ? t("Resuming ({done}/{total})…", {
          done: job.resumedChunks,
          total: job.totalChunks,
        })
      : t("Extracting audio…");
  }
  if (job.stage === "transcribing") {
    const current = Math.min(job.totalChunks, job.completedChunks + 1);
    return t("Transcribing part {current}/{total} ({percent}%)…", {
      current,
      total: job.totalChunks,
      percent: job.percent,
    });
  }
  if (job.stage === "rate_limited") {
    const part = job.retryPart ?? Math.min(job.totalChunks, job.completedChunks + 1);
    const wait = job.retryWaitSeconds ?? 0;
    return job.totalChunks > 0
      ? t("Rate limited — retrying part {current}/{total} in {seconds}s…", {
          current: part,
          total: job.totalChunks,
          seconds: wait,
        })
      : t("Rate limited — retrying in {seconds}s…", { seconds: wait });
  }
  if (job.stage === "formatting") {
    return t("Formatting subtitles…");
  }
  return job.message;
}

export function BpSubtitleAiSection({
  tracks,
  selectedId,
  secondaryId,
}: {
  tracks: TrackInfo[];
  selectedId: string | null;
  secondaryId: string | null;
}) {
  const t = useBpT();
  const handle = useAiSubtitlesHandle();

  if (!handle || !handle.state.enabled || !handle.state.available || handle.state.isLive) {
    return null;
  }

  const { state, actions } = handle;
  const { job } = state;
  const isRunning =
    job != null &&
    (job.stage === "extracting" ||
      job.stage === "transcribing" ||
      job.stage === "rate_limited" ||
      job.stage === "formatting");

  const activePartial = state.tracks.find((item) => item.isPartial && item.matchesActiveKey);
  const activeComplete = state.tracks.find((item) => !item.isPartial && item.matchesActiveKey);
  const smartAutoUi = resolveSmartMenuAutomationUi({
    canUseSession: state.canUseSessionAuto,
    seriesMode: state.seriesMode,
    sessionActive: state.sessionAutoActive,
    globalAutoMode: state.globalAutoMode,
  });

  const blockedReason = state.missingKeyProvider
    ? t("Set your {provider} API key in Settings → Languages → Subtitle generation.", {
        provider: state.missingKeyProvider,
      })
    : state.preflightError;

  const summary = [
    state.providerName,
    shortModelName(state.model),
    state.hasMultipleAudioTracks && state.audioTrackLabel ? state.audioTrackLabel : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-[clamp(8px,0.9vh,14px)] rounded-[var(--bp-r-md)] border border-[var(--bp-edge)] bg-[var(--bp-panel-2)] px-[clamp(16px,1.5vw,28px)] py-[clamp(14px,1.6vh,22px)]">
      <div className="flex flex-wrap items-center justify-between gap-[clamp(8px,0.8vw,16px)]">
        <span className="inline-flex items-center gap-[clamp(8px,0.7vw,12px)] text-[clamp(14px,1.9vh,22px)] font-bold uppercase tracking-[0.14em] text-ink">
          <Sparkles size={20} strokeWidth={2.2} className="text-[var(--bp-touch)]" />
          {t("AI Subtitles")}
        </span>
        <span className={`line-clamp-1 ${MUTED}`}>{summary}</span>
      </div>

      {blockedReason ? (
        <p className={NOTE}>
          <AlertTriangle size={20} strokeWidth={2.2} className="shrink-0 text-amber-300" />
          <span>{blockedReason}</span>
        </p>
      ) : (
        <Row>
          <span className={LABEL}>{t("AI Subtitles")}</span>
          {isRunning ? (
            <Chip
              label={t("Cancel")}
              icon={<X size={19} strokeWidth={2.4} />}
              onPress={() => actions.cancel()}
            />
          ) : activePartial ? (
            <>
              <Chip
                label={
                  activePartial.totalChunks > 0
                    ? t("Resume AI generation ({done}/{total})", {
                        done: activePartial.completedChunks,
                        total: activePartial.totalChunks,
                      })
                    : t("Resume AI generation")
                }
                icon={<Sparkles size={19} strokeWidth={2.2} />}
                on
                onPress={() => actions.generate()}
              />
              <Chip
                label={t("Regenerate")}
                icon={<RotateCw size={19} strokeWidth={2.2} />}
                onPress={() => actions.regenerate()}
              />
            </>
          ) : activeComplete ? (
            <Chip
              label={t("Regenerate")}
              icon={<RotateCw size={19} strokeWidth={2.2} />}
              onPress={() => actions.regenerate()}
            />
          ) : (
            <Chip
              label={t("Generate AI subtitles")}
              icon={<Sparkles size={19} strokeWidth={2.2} />}
              on
              onPress={() => actions.generate()}
            />
          )}
        </Row>
      )}

      {isRunning && job && (
        <div className="flex flex-col gap-[clamp(6px,0.8vh,10px)]">
          <div className="flex items-center gap-[clamp(8px,0.8vw,14px)] text-[clamp(13px,1.75vh,20px)] font-medium text-ink-muted">
            <Loader2
              size={20}
              strokeWidth={2.2}
              className={`shrink-0 ${SPIN} ${
                job.stage === "rate_limited" ? "text-amber-300" : "text-[var(--bp-touch)]"
              }`}
            />
            <span
              className={`min-w-0 flex-1 truncate ${
                job.stage === "rate_limited" ? "text-amber-200" : ""
              }`}
            >
              {jobStageText(job, t)}
            </span>
            {job.totalChunks > 0 && (
              <span className="shrink-0 font-bold tabular-nums text-ink">{job.percent}%</span>
            )}
          </div>
          <div className="h-[clamp(6px,0.8vh,10px)] w-full overflow-hidden rounded-full bg-[var(--bp-edge-2)]">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                job.stage === "rate_limited" ? "bg-amber-400" : "bg-[var(--bp-touch)]"
              }`}
              style={{ width: `${Math.max(4, job.percent)}%` }}
            />
          </div>
        </div>
      )}

      {job?.stage === "error" && job.error && (
        <div className="flex flex-col gap-[clamp(6px,0.8vh,10px)] rounded-[var(--bp-r-sm)] border border-red-400/30 bg-red-950/75 px-[clamp(14px,1.4vw,24px)] py-[clamp(10px,1.2vh,16px)]">
          <p className="flex items-start gap-[clamp(8px,0.8vw,14px)] text-[clamp(13px,1.75vh,20px)] font-medium text-red-100">
            <AlertTriangle size={20} strokeWidth={2.2} className="mt-0.5 shrink-0 text-red-300" />
            <span className="min-w-0 flex-1 break-words">{job.error}</span>
          </p>
          <div data-bp-row data-bp-scroll-x style={ROW_FIX} className="flex items-center">
            <Chip
              label={t("Dismiss")}
              icon={<X size={19} strokeWidth={2.4} />}
              onPress={() => actions.dismissError()}
            />
          </div>
        </div>
      )}

      {state.seriesKey != null && (
        <>
          <Row>
            <span className={LABEL}>{t("Auto-generate")}</span>
            {SERIES_MODE_OPTIONS.map((opt) => (
              <Chip
                key={opt.id}
                label={t(opt.label)}
                on={state.seriesMode === opt.id}
                onPress={() => actions.setSeriesMode(opt.id)}
              />
            ))}
          </Row>

          {smartAutoUi.showSessionToggle ? (
            <Row>
              <Chip
                label={`${t("Auto-generate for this session")} · ${
                  state.sessionAutoActive ? t("On") : t("Off")
                }`}
                on={state.sessionAutoActive}
                onPress={() => actions.setSessionAuto(!state.sessionAutoActive)}
              />
            </Row>
          ) : (
            smartAutoUi.statusBadge && (
              <p className={NOTE}>{t(formatAutomationBadgeKey(smartAutoUi.statusBadge))}</p>
            )
          )}

          {state.autoStatusText && <p className={NOTE}>{t(state.autoStatusText)}</p>}
        </>
      )}

      {state.tracks.length > 0 && (
        <div className="flex flex-col gap-[clamp(6px,0.8vh,10px)] border-t border-[var(--bp-edge)] pt-[clamp(8px,1vh,14px)]">
          {state.tracks.map((item) => {
            const loadedTrack = tracks.find(
              (track) =>
                track.originalUrl === item.injectedUrl || track.url === item.injectedUrl,
            );
            const isSelected = loadedTrack != null && loadedTrack.id === selectedId;
            const isSecondary =
              loadedTrack != null &&
              (loadedTrack.secondary === true || loadedTrack.id === secondaryId);
            const langDisplay = item.language
              ? trackLanguageName(item.language) || item.language.toUpperCase()
              : t("Auto-detect");
            const badges = [trackBadgeLabel(item, t)];
            if (!item.exactRelease) {
              badges.push(t("Other release · Auto-Sync recommended"));
            }
            const detailParts = [
              state.providerName,
              state.hasMultipleAudioTracks && item.audioTrackLabel ? item.audioTrackLabel : "",
            ].filter(Boolean);

            return (
              <SubLine
                key={`${item.key}:${item.isPartial ? "partial" : "complete"}`}
                title={`${langDisplay} · ${shortModelName(item.model)}`}
                detail={detailParts.join(" · ")}
                badges={badges}
                icon={
                  isSelected ? (
                    <Check size={22} strokeWidth={3} />
                  ) : (
                    <Sparkles size={21} strokeWidth={2.2} />
                  )
                }
                on={isSelected}
                onPress={() => actions.selectTrack(item.key, item.isPartial, false)}
                side={
                  !isSelected ? (
                    <Chip
                      label={t("2nd")}
                      icon={<Languages size={19} strokeWidth={2.2} />}
                      on={isSecondary}
                      onPress={() => actions.selectTrack(item.key, item.isPartial, true)}
                    />
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
