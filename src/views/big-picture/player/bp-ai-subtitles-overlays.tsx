import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
} from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Check, Loader2, Sparkles, X } from "lucide-react";
import { useAiSubtitlesHandle } from "@/components/player/subtitle-menu/ai-subtitles-store";
import { useT } from "@/lib/i18n";
import { SFX } from "@/lib/sfx";
import { pushBpBack } from "../bp-back";
import { useBpT } from "../bp-i18n";
import { ensureBigPictureTokens } from "../bp-tokens";
import { currentBpFocus, setBpFocus, type BpDir } from "../use-bp-focus";
import { useBpPlayer } from "./bp-player-context";
import { blockSpaceActivate, bpSurfaceVars } from "./bp-up-next";

export function BpAiSubtitlesPill() {
  const tr = useT();
  const handle = useAiSubtitlesHandle();
  const { phase } = useBpPlayer();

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

  const controlsVisible = phase !== "down";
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
  let barClass = "bg-[var(--bp-touch)]";
  let toneClass = isMinimal
    ? "border-transparent bg-transparent text-white/95 shadow-none"
    : "border-[var(--bp-edge-2)] bg-[var(--bp-void)]/88 text-ink shadow-[0_12px_36px_-10px_rgba(0,0,0,0.85)]";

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
        : "border-amber-400/40 bg-[var(--bp-void)]/88 text-amber-100 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.85)]";
    } else {
      label = tr("AI Formatting…");
      progressPct = 100;
    }
  } else if (isError && job) {
    label = tr("AI subtitles failed");
    toneClass = isMinimal
      ? "border-transparent bg-transparent text-red-200 shadow-none"
      : "border-red-400/40 bg-[var(--bp-void)]/88 text-red-100 shadow-[0_12px_36px_-10px_rgba(0,0,0,0.85)]";
  } else if (readyBanner) {
    label = tr("AI subtitles ready");
    toneClass = isMinimal
      ? "border-transparent bg-transparent text-white/95 shadow-none"
      : "border-[var(--bp-edge-2)] bg-[var(--bp-void)]/88 text-ink shadow-[0_12px_36px_-10px_rgba(0,0,0,0.85)]";
  }

  return (
    <div
      style={{ opacity: appliedOpacity }}
      className="pointer-events-none absolute top-[calc(var(--bp-safe-y,0px)+clamp(20px,2.8vh,38px))] end-[var(--bp-gutter)] z-30 transition-opacity duration-[var(--bp-dur-fast)] motion-reduce:transition-none"
    >
      <div
        role="status"
        aria-live="polite"
        className={`relative flex items-center gap-[clamp(8px,0.8vw,14px)] overflow-hidden ${
          isMinimal
            ? "rounded-md px-2 py-1 text-[clamp(14px,1.9vh,22px)] font-bold tracking-wide drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
            : "rounded-full border px-[clamp(14px,1.4vw,24px)] py-[clamp(8px,1vh,14px)] text-[clamp(13px,1.8vh,21px)] font-bold tracking-wide"
        } ${toneClass}`}
      >
        {isRunning && job ? (
          job.stage === "extracting" ? (
            <Sparkles
              size={20}
              className="shrink-0 animate-pulse text-[var(--bp-touch)] motion-reduce:animate-none"
            />
          ) : (
            <Loader2
              size={20}
              className={`shrink-0 animate-spin motion-reduce:animate-none ${
                job.stage === "rate_limited" ? "text-amber-300" : "text-[var(--bp-touch)]"
              }`}
            />
          )
        ) : isError ? (
          <AlertTriangle size={20} className="shrink-0 text-red-400" />
        ) : (
          <Check size={20} strokeWidth={2.8} className="shrink-0 text-[var(--bp-touch)]" />
        )}

        <span className="tabular-nums whitespace-nowrap">{label}</span>

        {isRunning && !isMinimal && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/15">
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

const BTN_H = "clamp(54px, 6.2vh, 76px)";
const BTN_CLS =
  "flex shrink-0 items-center justify-center gap-[clamp(8px,0.75vw,14px)] rounded-[var(--bp-r-md)] border border-[var(--bp-edge-2)] font-bold text-ink";
const BTN_STYLE: CSSProperties = {
  height: BTN_H,
  paddingInline: "clamp(20px, 2vw, 38px)",
  fontSize: "clamp(15px, 2.05vh, 23px)",
};

export function BpAiSubtitlesLongVideoPrompt() {
  const t = useBpT();
  const handle = useAiSubtitlesHandle();
  const state = handle?.state;
  const actions = handle?.actions;
  const prompt = state?.longVideoPrompt ?? null;
  const visible = Boolean(
    state && actions && state.enabled && state.available && !state.isLive && prompt,
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const notNowRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => ensureBigPictureTokens(), []);

  const dismiss = useCallback(() => {
    SFX.close();
    actions?.dismissLongVideo();
  }, [actions]);

  const confirm = useCallback(() => {
    SFX.click();
    actions?.confirmLongVideo();
  }, [actions]);

  useEffect(() => {
    if (!visible) return;
    return pushBpBack(() => {
      dismiss();
      return true;
    });
  }, [visible, dismiss]);

  const step = useCallback((dir: BpDir): boolean => {
    const root = rootRef.current;
    if (!root) return false;
    const cells = Array.from(root.querySelectorAll<HTMLElement>("[data-bp-focusable]"));
    if (cells.length === 0) return false;
    if (dir === "up" || dir === "down") return true;
    const rtl = getComputedStyle(root).direction === "rtl";
    const forward = rtl ? dir === "left" : dir === "right";
    const at = cells.findIndex((el) => el.dataset.bpFocus === "true");
    const want = at < 0 ? 0 : at + (forward ? 1 : -1);
    const next = cells[Math.min(cells.length - 1, Math.max(0, want))];
    if (next && next !== cells[at]) setBpFocus(next, { dir });
    return true;
  }, []);

  useEffect(() => {
    if (!visible) return;
    const dirs: Record<string, BpDir> = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
    };
    const onKey = (e: KeyboardEvent) => {
      const dir = dirs[e.key];
      if (dir) {
        e.preventDefault();
        e.stopImmediatePropagation();
        step(dir);
        return;
      }
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopImmediatePropagation();
        const el = currentBpFocus(rootRef.current);
        if (el) {
          el.click();
        }
        return;
      }
      if (e.key === "Escape" || e.key === "Backspace") {
        e.preventDefault();
        e.stopImmediatePropagation();
        dismiss();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [visible, step, dismiss]);

  useEffect(() => {
    if (!visible) return;
    const prev = currentBpFocus(document.querySelector<HTMLElement>("[data-bp-player-surface]"));
    const target =
      notNowRef.current ?? rootRef.current?.querySelector<HTMLElement>("[data-bp-focusable]");
    if (target) setBpFocus(target, { silent: true });
    return () => {
      if (prev?.isConnected && !prev.closest("[inert]")) {
        setBpFocus(prev, { silent: true });
      }
    };
  }, [visible]);

  if (!visible || !prompt || !actions) {
    return null;
  }

  return createPortal(
    <div
      ref={rootRef}
      data-bp-root
      data-bp-overlay="true"
      data-ai-long-video-prompt="true"
      style={{
        ...bpSurfaceVars(),
        background: "color-mix(in oklab, var(--bp-void) 86%, transparent)",
      }}
      role="dialog"
      aria-modal="true"
      aria-label={t("Long video ({minutes} min)", { minutes: prompt.durationMinutes })}
      className="fixed inset-0 z-[940] grid place-items-center px-[var(--bp-gutter)] text-ink"
    >
      <div
        data-bp-dialog
        className="relative flex w-[clamp(420px,42vw,700px)] max-w-full flex-col gap-[clamp(14px,1.8vh,26px)] p-[clamp(24px,2.8vh,44px)] [animation:bp-rise_var(--bp-dur)_var(--bp-ease)_backwards] motion-reduce:[animation:none]"
        style={{
          borderRadius: "var(--bp-r-lg)",
          border: "1px solid var(--bp-edge-2)",
          background: "var(--bp-panel-2)",
          boxShadow: "0 40px 120px -30px rgba(0, 0, 0, 0.92)",
        }}
      >
        <div className="flex items-center gap-[clamp(10px,0.9vw,16px)] text-amber-200">
          <AlertTriangle size={28} strokeWidth={2.2} className="shrink-0 text-amber-300" />
          <h2 className="font-display text-[clamp(24px,3.2vh,38px)] font-semibold leading-[1.1] tracking-[-0.015em] text-ink">
            {t("Long video ({minutes} min)", { minutes: prompt.durationMinutes })}
          </h2>
        </div>

        <p className="text-[clamp(15px,2.05vh,22px)] leading-relaxed text-ink-muted">
          {t("Automatic AI subtitle generation paused to protect your API credits.")}
        </p>

        <div className="flex flex-wrap items-center gap-[clamp(10px,1vw,18px)] pt-[clamp(4px,0.5vh,8px)]">
          <button
            ref={notNowRef}
            type="button"
            data-bp-focusable
            data-bp-chip
            data-bp-autofocus="true"
            onKeyDown={blockSpaceActivate}
            onClick={dismiss}
            className={`${BTN_CLS} bg-[var(--bp-on)]`}
            style={BTN_STYLE}
          >
            <X size={20} strokeWidth={2.4} />
            {t("Not now")}
          </button>
          <button
            type="button"
            data-bp-focusable
            data-bp-chip
            onKeyDown={blockSpaceActivate}
            onClick={confirm}
            className={BTN_CLS}
            style={BTN_STYLE}
          >
            <Sparkles size={20} strokeWidth={2.2} />
            {t("Generate now")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
