import {
  AlertTriangle,
  Check,
  FolderOpen,
  Loader2,
  RotateCw,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAiSubtitlesHandle } from "@/components/player/subtitle-menu/ai-subtitles-store";
import {
  formatAutomationBadgeKey,
  resolveSmartMenuAutomationUi,
} from "@/lib/ai-subtitles/automation";
import { resolveAiQuickToggleAction } from "@/lib/ai-subtitles/progressive";
import type { AiSubtitlesCueBreaks, AiSubtitlesSeriesMode } from "@/lib/ai-subtitles/settings";
import { useT } from "@/lib/i18n";
import { CONTROLLER_CONTEXT_ACTION_EVENT } from "@/lib/player/input-scope";
import { watchOutsideMouseDown } from "@/lib/player/overlay-dismiss";
import { usePlayerMenuScope } from "@/lib/player/use-player-menu-scope";
import { useMenuSide } from "../menu-side";
import { Tooltip } from "./tooltip";

const CUE_BREAK_OPTIONS: ReadonlyArray<{ id: AiSubtitlesCueBreaks; label: string }> = [
  { id: "speech", label: "Speech pauses" },
  { id: "words", label: "Word count" },
  { id: "provider", label: "Provider segments" },
];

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

export function AiSubtitlesButton({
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
  const handle = useAiSubtitlesHandle();
  const [open, setOpen] = useState(false);
  const [openDown, setOpenDown] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { side, measure } = useMenuSide(wrap, 300);

  usePlayerMenuScope({
    open,
    kind: "player-menu",
    containerRef: menuRef,
    onClose: () => setOpen(false),
    keepChromeOpen: true,
  });

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    return watchOutsideMouseDown(onMouseDown);
  }, [open]);

  if (editing) {
    const mockGenerating = previewState === "generating";
    const mockRateLimited = previewState === "rate_limited";
    const mockActive = previewState === "active";
    const btnClass =
      variant === "stremio"
        ? `flex h-16 w-16 items-center justify-center rounded-xl transition-colors ${
            mockActive
              ? "bg-white/[0.12] text-accent"
              : mockRateLimited
                ? "bg-amber-400/15 text-amber-300"
                : "text-white/90"
          }`
        : `relative flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
            mockActive
              ? "bg-white/22 text-accent"
              : mockRateLimited
                ? "bg-amber-400/20 text-amber-200"
                : "text-white/85"
          }`;
    return (
      <div className="relative">
        <button type="button" aria-label={tr("AI subtitles")} className={btnClass}>
          {iconUrl ? (
            <img
              src={iconUrl}
              alt=""
              width={22}
              height={22}
              draggable={false}
              className="pointer-events-none h-[22px] w-[22px] select-none object-contain"
            />
          ) : mockGenerating ? (
            <Loader2 size={20} strokeWidth={2} className="animate-spin text-accent" />
          ) : (
            <Sparkles size={20} strokeWidth={1.9} />
          )}
          {mockActive && (
            <span className="absolute end-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-accent" />
          )}
        </button>
      </div>
    );
  }

  if (
    !handle ||
    !handle.state.enabled ||
    !handle.state.available ||
    !handle.state.showPlayerButton ||
    handle.state.isLive
  ) {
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
  const isRateLimited = job?.stage === "rate_limited";
  const isActive = state.activeAiTrackVisible;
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

  const openMenu = () => {
    measure();
    const rect = wrap.current?.getBoundingClientRect();
    setOpenDown(rect ? rect.top < window.innerHeight * 0.45 : false);
    setOpen(true);
  };
  const openMenuRef = useRef(openMenu);
  openMenuRef.current = openMenu;

  useEffect(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const onContextAction = (e: Event) => {
      e.preventDefault();
      openMenuRef.current();
    };
    btn.addEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
    return () => btn.removeEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
  }, []);

  const handleLeftClick = () => {
    const decision = resolveAiQuickToggleAction({
      source: "button",
      isRunning,
      blockedReason,
      hasReadyTrack: state.hasReadyTrack,
      activeAiTrackVisible: state.activeAiTrackVisible,
    });
    if (decision.kind === "open-menu" || decision.kind === "blocked") {
      if (open) setOpen(false);
      else openMenu();
      return;
    }
    actions.toggleOrGenerate();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (open) setOpen(false);
    else openMenu();
  };

  const tooltipLabel = isRateLimited
    ? tr("AI Retry {seconds}s", { seconds: job?.retryWaitSeconds ?? 0 })
    : isRunning
      ? tr("AI subtitles ({percent}%) — click for options", { percent: job?.percent ?? 0 })
      : isActive
        ? tr("AI subtitles: On (right-click for options)")
        : state.hasReadyTrack
          ? tr("AI subtitles: Off (click to enable)")
          : state.canResumePartial
            ? tr("Resume AI subtitles (right-click for options)")
            : tr("Generate AI subtitles (right-click for options)");

  const buttonClass =
    variant === "stremio"
      ? `pointer-events-auto relative flex h-16 w-16 items-center justify-center rounded-xl transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          open
            ? "bg-white/[0.12] text-white hover:bg-white/[0.18]"
            : isRateLimited
              ? "bg-amber-400/15 text-amber-200 hover:bg-amber-400/25"
              : isActive
                ? "text-accent hover:bg-white/[0.08]"
                : "text-white/90 hover:bg-white/[0.05]"
        }`
      : `relative flex h-12 w-12 items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-90 motion-reduce:active:scale-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          open
            ? "bg-white/22 text-white hover:bg-white/30"
            : isRateLimited
              ? "bg-amber-400/20 text-amber-200 hover:bg-amber-400/30"
              : isActive
                ? "text-accent hover:bg-white/15"
                : "text-white/85 hover:bg-white/10 hover:text-white"
        }`;

  const horizontalPos = side === "start" ? "start-0" : "end-0";
  const verticalPos = openDown ? "top-full mt-3" : "bottom-full mb-3";

  return (
    <div ref={wrap} className="relative">
      <Tooltip label={tooltipLabel}>
        <button
          ref={triggerRef}
          type="button"
          data-player-ai-subtitles
          aria-label={tr("AI subtitles")}
          aria-expanded={open}
          onClick={(e) => {
            if (e.detail > 0) e.currentTarget.blur();
            handleLeftClick();
          }}
          onContextMenu={(e) => {
            e.currentTarget.blur();
            handleContextMenu(e);
          }}
          onKeyDown={(e) => {
            if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
              e.preventDefault();
              e.stopPropagation();
              if (open) setOpen(false);
              else openMenu();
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
          ) : isRunning ? (
            <Loader2
              size={20}
              strokeWidth={2.1}
              className={`animate-spin motion-reduce:animate-none ${
                isRateLimited ? "text-amber-300" : "text-accent"
              }`}
            />
          ) : (
            <Sparkles
              size={20}
              strokeWidth={1.9}
              className={isActive ? "text-accent" : undefined}
            />
          )}

          {isRunning && job && job.totalChunks > 0 && (
            <span
              className={`absolute bottom-1 rounded-full px-1 text-[9px] font-bold tabular-nums leading-tight ${
                isRateLimited ? "bg-amber-500/85 text-black" : "bg-canvas/90 text-accent"
              }`}
            >
              {job.percent}%
            </span>
          )}

          {!isRunning && isActive && (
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
          className={`pointer-events-auto absolute ${horizontalPos} ${verticalPos} z-50 w-[300px] max-w-[calc(100vw-32px)] overflow-hidden rounded-xl border border-edge-soft bg-elevated/95 p-2 text-ink shadow-[0_18px_48px_-16px_rgba(0,0,0,0.8)] backdrop-blur-xl animate-menu-pop`}
        >
          <div className="px-2.5 pb-1.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
                <Sparkles size={12} className="text-accent" />
                {tr("AI subtitles")}
              </span>
              <span className="truncate text-[10.5px] text-ink-subtle">
                {state.providerName} · {shortModelName(state.model)}
              </span>
            </div>

            {isRunning && job && (
              <div className="mt-2 flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="truncate">
                    {isRateLimited
                      ? tr("AI Retry {seconds}s", { seconds: job.retryWaitSeconds ?? 0 })
                      : job.totalChunks > 0
                        ? tr("Part {current}/{total}", {
                            current: Math.min(job.totalChunks, job.completedChunks + 1),
                            total: job.totalChunks,
                          })
                        : tr("Extracting audio…")}
                  </span>
                  {job.totalChunks > 0 && (
                    <span className="shrink-0 font-semibold tabular-nums text-ink">
                      {job.percent}%
                    </span>
                  )}
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-canvas/70">
                  <div
                    className={`h-full transition-[width] duration-300 ${
                      isRateLimited ? "bg-amber-400" : "bg-accent"
                    }`}
                    style={{ width: `${Math.max(4, job.percent)}%` }}
                  />
                </div>
              </div>
            )}

            {blockedReason && (
              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-400/10 px-2 py-1.5 text-[11px] leading-snug text-amber-200 ring-1 ring-amber-400/20">
                <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-300" />
                <span>{blockedReason}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-0.5 border-t border-edge-soft/70 pt-1.5">
            {state.hasReadyTrack && !isRunning && (
              <button
                type="button"
                onClick={() => {
                  actions.toggleOrGenerate();
                  setOpen(false);
                }}
                className="flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-start text-[12.5px] font-medium text-ink transition-colors hover:bg-raised"
              >
                <span>
                  {isActive ? tr("Turn AI subtitles off") : tr("Turn AI subtitles on")}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isActive ? "bg-accent/15 text-accent" : "bg-canvas/60 text-ink-subtle"
                  }`}
                >
                  {isActive ? tr("On") : tr("Off")}
                </span>
              </button>
            )}

            {isRunning ? (
              <button
                type="button"
                onClick={() => {
                  actions.cancel();
                  setOpen(false);
                }}
                className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12.5px] font-semibold text-danger transition-colors hover:bg-danger/15"
              >
                <X size={14} />
                <span>{tr("Cancel generation")}</span>
              </button>
            ) : (
              !blockedReason && (
                <>
                  {(!state.hasReadyTrack || state.canResumePartial) && (
                    <button
                      type="button"
                      onClick={() => {
                        actions.generate();
                        setOpen(false);
                      }}
                      className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent/15"
                    >
                      <Sparkles size={14} />
                      <span>
                        {state.canResumePartial
                          ? tr("Resume AI generation")
                          : tr("Generate AI subtitles")}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      actions.regenerate();
                      setOpen(false);
                    }}
                    className="flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12.5px] text-ink transition-colors hover:bg-raised"
                  >
                    <RotateCw size={13} className="text-ink-muted" />
                    <span>{tr("Regenerate from scratch")}</span>
                  </button>
                </>
              )
            )}
          </div>

          <div className="mt-1.5 border-t border-edge-soft/70 pt-1.5">
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
              {tr("Subtitle break style")}
            </div>
            <div className="flex flex-col gap-0.5">
              {CUE_BREAK_OPTIONS.map((opt) => {
                const selected = state.cueBreaks === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      actions.setCueBreaks(opt.id);
                    }}
                    className={`flex h-8 w-full items-center justify-between rounded-lg px-2.5 text-start text-[12px] transition-colors ${
                      selected
                        ? "bg-raised font-medium text-ink ring-1 ring-edge"
                        : "text-ink-muted hover:bg-raised/60 hover:text-ink"
                    }`}
                  >
                    <span>{tr(opt.label)}</span>
                    {selected && <Check size={12} className="text-accent" />}
                  </button>
                );
              })}
            </div>
          </div>

          {!state.isLive && state.seriesKey != null && (
            <div className="mt-1.5 border-t border-edge-soft/70 pt-1.5">
              <div className="flex items-center justify-between gap-2 px-2.5 pb-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-subtle">
                  {tr("Automation")}
                </span>
                {state.seriesTitle && (
                  <span className="max-w-[160px] truncate text-[10.5px] text-ink-subtle">
                    {state.seriesTitle}
                  </span>
                )}
              </div>

              <div className="px-2 pb-1">
                <select
                  aria-label={tr("Automation rule for this title")}
                  value={state.seriesMode}
                  onChange={(e) =>
                    actions.setSeriesMode(e.target.value as AiSubtitlesSeriesMode)
                  }
                  className="h-8 w-full rounded-lg border border-edge-soft bg-canvas/80 px-2 text-[12px] text-ink outline-none transition-colors focus:border-accent"
                >
                  {SERIES_MODE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {tr(opt.label)}
                    </option>
                  ))}
                </select>
              </div>

              {smartAutoUi.showSessionToggle ? (
                <button
                  type="button"
                  onClick={() => actions.setSessionAuto(!state.sessionAutoActive)}
                  className="flex h-8 w-full items-center justify-between rounded-lg px-2.5 text-start text-[12px] font-medium text-ink transition-colors hover:bg-raised"
                >
                  <span className="truncate">{tr("Auto-generate for this session")}</span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      state.sessionAutoActive
                        ? "bg-accent/15 text-accent"
                        : "bg-canvas/60 text-ink-subtle"
                    }`}
                  >
                    {state.sessionAutoActive ? tr("On") : tr("Off")}
                  </span>
                </button>
              ) : (
                smartAutoUi.statusBadge && (
                  <div className="px-2.5 py-1 text-[11px] font-medium text-ink-muted">
                    {tr(formatAutomationBadgeKey(smartAutoUi.statusBadge))}
                  </div>
                )
              )}

              {state.autoStatusText && (
                <div className="px-2.5 pb-0.5 text-[10.5px] text-ink-subtle">
                  {tr(state.autoStatusText)}
                </div>
              )}
            </div>
          )}

          <div className="mt-1.5 flex flex-col gap-0.5 border-t border-edge-soft/70 pt-1.5">
            <button
              type="button"
              onClick={() => {
                actions.openSaveFolder();
                setOpen(false);
              }}
              className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] text-ink-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <FolderOpen size={13} />
              <span>{tr("Open save folder")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                actions.openSettings();
              }}
              className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-start text-[12px] text-ink-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <Settings2 size={13} />
              <span>{tr("Subtitle generation settings")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
