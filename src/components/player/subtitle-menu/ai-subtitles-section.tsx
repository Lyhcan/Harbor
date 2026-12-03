import { AlertTriangle, Check, Languages, Loader2, RotateCw, Sparkles, X } from "lucide-react";
import {
  formatAutomationBadgeKey,
  resolveSmartMenuAutomationUi,
} from "@/lib/ai-subtitles/automation";
import type { AiSubtitlesSeriesMode } from "@/lib/ai-subtitles/settings";
import { useT } from "@/lib/i18n";
import type { TrackInfo } from "@/lib/player/bridge";
import { trackLanguageName } from "@/lib/subtitles/language";
import { useAiSubtitlesHandle, type AiSubtitlesMenuTrack } from "./ai-subtitles-store";

const SERIES_MODE_OPTIONS: ReadonlyArray<{ id: AiSubtitlesSeriesMode; label: string }> = [
  { id: "inherit", label: "Follow global default" },
  { id: "always", label: "Always auto-generate" },
  { id: "missing", label: "Auto-generate if missing" },
  { id: "never", label: "Never auto-generate" },
];

function shortModelName(model: string): string {
  const last = model.split("/").pop() ?? model;
  return last.split(":")[0] || last;
}

function trackBadgeLabel(track: AiSubtitlesMenuTrack, tr: ReturnType<typeof useT>): string {
  if (track.isPartial) {
    return tr("AI · {percent}%", { percent: track.percent });
  }
  return "AI";
}

function jobStageText(
  job: NonNullable<ReturnType<typeof useAiSubtitlesHandle>>["state"]["job"],
  tr: ReturnType<typeof useT>,
): string {
  if (!job) return "";
  if (job.stage === "extracting") {
    return job.resumingFromPartial
      ? tr("Resuming ({done}/{total})…", {
          done: job.resumedChunks,
          total: job.totalChunks,
        })
      : tr("Extracting audio…");
  }
  if (job.stage === "transcribing") {
    const current = Math.min(job.totalChunks, job.completedChunks + 1);
    return tr("Transcribing part {current}/{total} ({percent}%)…", {
      current,
      total: job.totalChunks,
      percent: job.percent,
    });
  }
  if (job.stage === "rate_limited") {
    const part = job.retryPart ?? Math.min(job.totalChunks, job.completedChunks + 1);
    const wait = job.retryWaitSeconds ?? 0;
    return job.totalChunks > 0
      ? tr("Rate limited — retrying part {current}/{total} in {seconds}s…", {
          current: part,
          total: job.totalChunks,
          seconds: wait,
        })
      : tr("Rate limited — retrying in {seconds}s…", { seconds: wait });
  }
  if (job.stage === "formatting") {
    return tr("Formatting subtitles…");
  }
  return job.message;
}

export function AiSubtitlesSection({
  tracks,
  selectedId,
  secondaryId,
}: {
  tracks: TrackInfo[];
  selectedId: string | null;
  secondaryId: string | null;
}) {
  const tr = useT();
  const handle = useAiSubtitlesHandle();

  if (!handle || !handle.state.enabled || !handle.state.available) {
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

  const activePartial = state.tracks.find((t) => t.isPartial && t.matchesActiveKey);
  const activeComplete = state.tracks.find((t) => !t.isPartial && t.matchesActiveKey);
  const smartAutoUi = resolveSmartMenuAutomationUi({
    canUseSession: state.canUseSessionAuto,
    seriesMode: state.seriesMode,
    sessionActive: state.sessionAutoActive,
    globalAutoMode: state.globalAutoMode,
  });

  const blockedReason = state.isLive
    ? tr("Unavailable for live streams")
    : state.missingKeyProvider
      ? tr("Set your {provider} API key in Settings → Languages → Subtitle generation.", {
          provider: state.missingKeyProvider,
        })
      : state.preflightError;

  return (
    <div className="mx-2 mt-2 rounded-xl border border-edge-soft bg-canvas/45 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[0.12em] text-ink">
          <Sparkles size={13} className="text-accent" />
          {tr("AI Subtitles")}
        </span>
        <span className="truncate text-[11px] text-ink-subtle">
          {state.providerName} · {shortModelName(state.model)}
          {state.hasMultipleAudioTracks && state.audioTrackLabel
            ? ` · ${state.audioTrackLabel}`
            : ""}
        </span>

        {!blockedReason && (
          <div className="ms-auto flex items-center gap-1.5">
            {isRunning ? (
              <button
                type="button"
                onClick={() => actions.cancel()}
                className="flex items-center gap-1 rounded-full bg-danger/15 px-2.5 py-1 text-[11.5px] font-semibold text-danger ring-1 ring-danger/30 transition-colors hover:bg-danger/25"
              >
                <X size={12} />
                {tr("Cancel")}
              </button>
            ) : activePartial ? (
              <>
                <button
                  type="button"
                  onClick={() => actions.generate()}
                  className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11.5px] font-semibold text-canvas transition-[filter] hover:brightness-110"
                >
                  <Sparkles size={12} />
                  {activePartial.totalChunks > 0
                    ? tr("Resume AI generation ({done}/{total})", {
                        done: activePartial.completedChunks,
                        total: activePartial.totalChunks,
                      })
                    : tr("Resume AI generation")}
                </button>
                <button
                  type="button"
                  onClick={() => actions.regenerate()}
                  title={tr("Regenerate")}
                  className="flex items-center gap-1 rounded-full bg-elevated px-2.5 py-1 text-[11.5px] font-medium text-ink-muted ring-1 ring-edge-soft transition-colors hover:bg-raised hover:text-ink"
                >
                  <RotateCw size={11} />
                  {tr("Regenerate")}
                </button>
              </>
            ) : activeComplete ? (
              <button
                type="button"
                onClick={() => actions.regenerate()}
                className="flex items-center gap-1.5 rounded-full bg-elevated px-2.5 py-1 text-[11.5px] font-semibold text-ink ring-1 ring-edge-soft transition-colors hover:bg-raised"
              >
                <RotateCw size={11} />
                {tr("Regenerate")}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => actions.generate()}
                className="flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11.5px] font-semibold text-canvas transition-[filter] hover:brightness-110"
              >
                <Sparkles size={12} />
                {tr("Generate AI subtitles")}
              </button>
            )}
          </div>
        )}
      </div>

      {blockedReason && (
        <p className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-snug text-ink-muted">
          <AlertTriangle size={13} className="mt-0.5 shrink-0 text-amber-300" />
          <span>{blockedReason}</span>
        </p>
      )}

      {isRunning && job && (
        <div className="mt-2 flex flex-col gap-1">
          <div className="flex items-center gap-2 text-[11.5px] text-ink-muted">
            <Loader2
              size={12}
              className={`shrink-0 animate-spin motion-reduce:animate-none ${
                job.stage === "rate_limited" ? "text-amber-300" : "text-accent"
              }`}
            />
            <span
              className={`min-w-0 flex-1 truncate ${
                job.stage === "rate_limited" ? "text-amber-200" : ""
              }`}
            >
              {jobStageText(job, tr)}
            </span>
            {job.totalChunks > 0 && (
              <span className="shrink-0 tabular-nums text-[11px] font-semibold text-ink">
                {job.percent}%
              </span>
            )}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${Math.max(4, job.percent)}%` }}
            />
          </div>
        </div>
      )}

      {job?.stage === "error" && job.error && (
        <div className="mt-2 flex items-start gap-2 rounded-lg bg-danger/10 px-2.5 py-1.5 text-[11.5px] text-danger ring-1 ring-danger/25">
          <span className="min-w-0 flex-1 break-words">{job.error}</span>
          <button
            type="button"
            onClick={() => actions.dismissError()}
            aria-label={tr("Dismiss")}
            className="shrink-0 rounded p-0.5 hover:bg-danger/20"
          >
            <X size={11} />
          </button>
        </div>
      )}

      {!state.isLive && state.seriesKey != null && (
        <div className="mt-2 flex flex-col gap-1.5 border-t border-edge-soft/70 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label={tr("Automation rule for this title")}
              value={state.seriesMode}
              onChange={(e) => actions.setSeriesMode(e.target.value as AiSubtitlesSeriesMode)}
              className="h-7 min-w-[165px] flex-1 rounded-lg border border-edge-soft bg-elevated px-2 text-[11.5px] text-ink outline-none transition-colors focus:border-accent"
            >
              {SERIES_MODE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {tr(opt.label)}
                </option>
              ))}
            </select>

            {smartAutoUi.showSessionToggle ? (
              <button
                type="button"
                onClick={() => actions.setSessionAuto(!state.sessionAutoActive)}
                className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors ${
                  state.sessionAutoActive
                    ? "bg-accent/15 text-accent ring-1 ring-accent/35"
                    : "bg-elevated text-ink-muted ring-1 ring-edge-soft hover:bg-raised hover:text-ink"
                }`}
              >
                <span>{tr("Auto-generate for this session")}</span>
                <span className="text-[10px] font-bold uppercase">
                  {state.sessionAutoActive ? tr("On") : tr("Off")}
                </span>
              </button>
            ) : (
              smartAutoUi.statusBadge && (
                <span className="rounded-md bg-elevated/90 px-2 py-1 text-[11px] font-medium text-ink-muted ring-1 ring-edge-soft">
                  {tr(formatAutomationBadgeKey(smartAutoUi.statusBadge))}
                </span>
              )
            )}
          </div>

          {state.autoStatusText && (
            <p className="text-[11px] text-ink-subtle">{tr(state.autoStatusText)}</p>
          )}
        </div>
      )}

      {state.tracks.length > 0 && (
        <div className="mt-2 flex flex-col gap-1 border-t border-edge-soft/70 pt-2">
          {state.tracks.map((item) => {
            const loadedTrack = tracks.find(
              (t) => t.originalUrl === item.injectedUrl || t.url === item.injectedUrl,
            );
            const isSelected = loadedTrack != null && loadedTrack.id === selectedId;
            const isSecondary =
              loadedTrack != null &&
              (loadedTrack.secondary === true || loadedTrack.id === secondaryId);
            const langDisplay = item.language
              ? trackLanguageName(item.language) || item.language.toUpperCase()
              : tr("Auto-detect");

            return (
              <div
                key={`${item.key}:${item.isPartial ? "partial" : "complete"}`}
                className={`group/ai flex items-center gap-1.5 rounded-lg px-2 py-1.5 transition-colors ${
                  isSelected || isSecondary ? "bg-raised ring-1 ring-edge" : "hover:bg-raised/60"
                }`}
              >
                <button
                  type="button"
                  onClick={() => actions.selectTrack(item.key, item.isPartial, false)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-start"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                      isSelected ? "bg-accent text-canvas" : "bg-elevated text-ink-subtle"
                    }`}
                    aria-hidden
                  >
                    {isSelected ? <Check size={9} strokeWidth={3} /> : null}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-px text-[9.5px] font-bold uppercase tracking-[0.08em] ${
                        item.isPartial
                          ? "bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/30"
                          : "bg-accent/15 text-accent ring-1 ring-accent/30"
                      }`}
                    >
                      {trackBadgeLabel(item, tr)}
                    </span>
                    <span className="truncate text-[12px] font-medium text-ink">
                      {langDisplay} · {shortModelName(item.model)}
                    </span>
                    {state.hasMultipleAudioTracks && item.audioTrackLabel && (
                      <span className="truncate text-[10.5px] text-ink-subtle">
                        · {item.audioTrackLabel}
                      </span>
                    )}
                    {!item.exactRelease && (
                      <span className="rounded bg-amber-400/10 px-1.5 py-px text-[9.5px] font-medium text-amber-200 ring-1 ring-amber-400/25">
                        {tr("Other release · Auto-Sync recommended")}
                      </span>
                    )}
                  </div>
                </button>

                {!isSelected && (
                  <button
                    type="button"
                    onClick={() => actions.selectTrack(item.key, item.isPartial, true)}
                    aria-pressed={isSecondary}
                    title={
                      isSecondary
                        ? tr("Stop showing as second subtitle")
                        : tr("Show as second subtitle")
                    }
                    className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] transition-colors ${
                      isSecondary
                        ? "bg-elevated text-ink ring-1 ring-edge"
                        : "text-ink-subtle hover:bg-elevated hover:text-ink"
                    }`}
                  >
                    <Languages size={11} strokeWidth={2.4} />
                    {tr("2nd")}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
