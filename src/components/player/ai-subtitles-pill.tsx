import { AlertTriangle, Check, Loader2, Sparkles, X } from "lucide-react";
import { useEffect } from "react";
import { useAiSubtitlesHandle } from "@/components/player/subtitle-menu/ai-subtitles-store";
import { useT } from "@/lib/i18n";

export function AiSubtitlesPill({
  topRightOccupied = false,
  controlsVisible = true,
}: {
  topRightOccupied?: boolean;
  controlsVisible?: boolean;
}) {
  const tr = useT();
  const handle = useAiSubtitlesHandle();

  const state = handle?.state;
  const actions = handle?.actions;
  const job = state?.job ?? null;
  const readyBanner = state?.readyBanner ?? null;

  const isRunning =
    job != null &&
    (job.stage === "extracting" ||
      job.stage === "transcribing" ||
      job.stage === "rate_limited" ||
      job.stage === "formatting");
  const isError = job?.stage === "error";

  useEffect(() => {
    if (!isError || !actions) return;
    const id = window.setTimeout(() => actions.dismissError(), 6000);
    return () => window.clearTimeout(id);
  }, [isError, job?.error, actions]);

  if (!state || !actions || !state.enabled || !state.available || state.isLive) {
    return null;
  }
  if (state.progressIndicatorVisibility === "hidden") {
    return null;
  }
  if (!isRunning && !isError && !readyBanner) {
    return null;
  }

  const isMinimal = state.progressIndicatorStyle === "minimal";
  const hiddenByControls =
    state.progressIndicatorVisibility === "controls" && !controlsVisible;
  const configuredOpacity = Math.min(
    1,
    Math.max(0.25, (state.progressIndicatorOpacity ?? 100) / 100),
  );
  const appliedOpacity = hiddenByControls ? 0 : configuredOpacity;

  let label = "";
  let progressPct = 0;
  let barClass = "bg-accent";
  let toneClass = isMinimal
    ? "border-transparent bg-transparent text-white/90 shadow-none"
    : "border-edge-soft bg-canvas/85 text-ink/90 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.65)] backdrop-blur-md";

  if (isRunning && job) {
    progressPct = Math.max(4, Math.min(100, job.percent));
    if (job.stage === "extracting") {
      label =
        job.resumingFromPartial && job.totalChunks > 0
          ? tr("AI Resuming {done}/{total}", {
              done: job.resumedChunks,
              total: job.totalChunks,
            })
          : tr("AI Extracting…");
    } else if (job.stage === "transcribing") {
      label =
        job.totalChunks > 0
          ? tr("AI {percent}% ({done}/{total})", {
              percent: job.percent,
              done: job.completedChunks,
              total: job.totalChunks,
            })
          : tr("AI {percent}%", { percent: job.percent });
    } else if (job.stage === "rate_limited") {
      label = tr("AI Retry {seconds}s", { seconds: job.retryWaitSeconds ?? 0 });
      barClass = "bg-amber-400";
      toneClass = isMinimal
        ? "border-transparent bg-transparent text-amber-200 shadow-none"
        : "border-amber-400/35 bg-canvas/85 text-amber-100 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.65)] backdrop-blur-md";
    } else {
      label = tr("AI Formatting…");
      progressPct = 100;
    }
  } else if (isError && job) {
    label = tr("AI subtitles failed");
    toneClass = isMinimal
      ? "border-transparent bg-transparent text-red-200 shadow-none"
      : "border-danger/35 bg-canvas/85 text-red-100 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.65)] backdrop-blur-md";
  } else if (readyBanner) {
    label = tr("AI subtitles ready");
    toneClass = isMinimal
      ? "border-transparent bg-transparent text-white/95 shadow-none"
      : "border-accent/35 bg-canvas/85 text-ink shadow-[0_8px_24px_-12px_rgba(0,0,0,0.65)] backdrop-blur-md";
  }

  return (
    <div
      style={{ opacity: appliedOpacity }}
      className={`pointer-events-none absolute end-5 z-30 transition-[top,opacity] duration-200 ${
        topRightOccupied ? "top-28" : "top-16"
      }`}
    >
      <div
        role="status"
        aria-live="polite"
        title={isError && job?.error ? job.error : undefined}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className={`${hiddenByControls ? "pointer-events-none" : "pointer-events-auto"} group relative flex items-center gap-2 overflow-hidden transition-all duration-200 ${
          isMinimal
            ? "rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.92)]"
            : "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold tracking-wide"
        } ${toneClass}`}
      >
        {isRunning && job ? (
          job.stage === "extracting" ? (
            <Sparkles size={13} className="shrink-0 animate-pulse text-accent motion-reduce:animate-none" />
          ) : (
            <Loader2
              size={13}
              className={`shrink-0 animate-spin motion-reduce:animate-none ${
                job.stage === "rate_limited" ? "text-amber-300" : "text-accent"
              }`}
            />
          )
        ) : isError ? (
          <AlertTriangle size={13} className="shrink-0 text-danger" />
        ) : (
          <Check size={13} strokeWidth={2.6} className="shrink-0 text-accent" />
        )}

        <span className="tabular-nums whitespace-nowrap">{label}</span>

        {isRunning && (
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              actions.cancel();
            }}
            className={`inline-flex max-w-0 items-center gap-1 overflow-hidden whitespace-nowrap rounded-full px-0 py-0.5 text-[10.5px] font-semibold opacity-0 transition-all duration-200 group-hover:ms-0.5 group-hover:max-w-[84px] group-hover:px-2 group-hover:opacity-100 ${
              isMinimal
                ? "bg-black/55 text-red-200 hover:bg-danger/70 hover:text-white"
                : "bg-danger/20 text-red-200 hover:bg-danger/35"
            }`}
          >
            <X size={11} />
            {tr("Cancel")}
          </button>
        )}

        {isError && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={tr("Dismiss")}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              actions.dismissError();
            }}
            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-red-200/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={11} />
          </button>
        )}

        {isRunning && !isMinimal && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
            <div
              className={`h-full transition-[width] duration-300 ${barClass}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
