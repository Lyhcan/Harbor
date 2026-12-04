import { AlertTriangle, Sparkles, X } from "lucide-react";
import { useEffect } from "react";
import { useAiSubtitlesHandle } from "@/components/player/subtitle-menu/ai-subtitles-store";
import { useT } from "@/lib/i18n";

export function AiSubtitlesLongVideoPrompt({
  topRightOccupied = false,
}: {
  topRightOccupied?: boolean;
}) {
  const tr = useT();
  const handle = useAiSubtitlesHandle();
  const state = handle?.state;
  const actions = handle?.actions;
  const prompt = state?.longVideoPrompt ?? null;
  const visible = Boolean(state && actions && state.enabled && state.available && !state.isLive && prompt);

  useEffect(() => {
    if (!visible || !actions) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        actions.dismissLongVideo();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [visible, actions]);

  if (!visible || !prompt || !actions) {
    return null;
  }

  return (
    <div
      data-ai-long-video-prompt="true"
      className={`pointer-events-none absolute end-5 z-30 transition-[top] duration-200 ${
        topRightOccupied ? "top-28" : "top-16"
      }`}
    >
      <div
        role="region"
        aria-label={tr("Long video ({minutes} min)", { minutes: prompt.durationMinutes })}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-auto w-[300px] max-w-[calc(100vw-32px)] rounded-xl border border-amber-400/30 bg-canvas/90 p-3 text-ink shadow-[0_14px_38px_-14px_rgba(0,0,0,0.85)] backdrop-blur-md animate-menu-pop"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-amber-200">
            <AlertTriangle size={14} className="shrink-0 text-amber-300" />
            <span>
              {tr("Long video ({minutes} min)", { minutes: prompt.durationMinutes })}
            </span>
          </div>
          <button
            type="button"
            aria-label={tr("Not now")}
            onClick={(e) => {
              e.stopPropagation();
              actions.dismissLongVideo();
            }}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-white/10 hover:text-ink"
          >
            <X size={12} />
          </button>
        </div>

        <p className="mt-1 text-[11.5px] leading-snug text-ink-muted">
          {tr("Automatic AI subtitle generation paused to protect your API credits.")}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onKeyDown={(e) => {
              if (e.key === " ") e.preventDefault();
            }}
            onClick={(e) => {
              e.currentTarget.blur();
              e.stopPropagation();
              actions.confirmLongVideo();
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 text-[12px] font-semibold text-canvas transition-[filter] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Sparkles size={12} />
            <span>{tr("Generate now")}</span>
          </button>
          <button
            type="button"
            onKeyDown={(e) => {
              if (e.key === " ") e.preventDefault();
            }}
            onClick={(e) => {
              e.currentTarget.blur();
              e.stopPropagation();
              actions.dismissLongVideo();
            }}
            className="inline-flex h-8 items-center rounded-lg px-2.5 text-[12px] font-medium text-ink-muted transition-colors hover:bg-white/10 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
          >
            {tr("Not now")}
          </button>
        </div>
      </div>
    </div>
  );
}
