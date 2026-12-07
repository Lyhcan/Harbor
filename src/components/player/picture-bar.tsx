import { RotateCcw, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings";
import { useT } from "@/lib/i18n";
import { CONTROLLER_CONTEXT_ACTION_EVENT } from "@/lib/player/input-scope";
import { PICTURE_DIALS, closePictureBar, usePictureBarOpen } from "@/lib/player/picture-bar";
import { usePlayerMenuScope } from "@/lib/player/use-player-menu-scope";

const IDLE_MS = 12000;

export function PictureBar() {
  const t = useT();
  const open = usePictureBarOpen();
  const { settings, update } = useSettings();
  const tweaks = settings.mpvTweaks ?? {};
  const barRef = useRef<HTMLDivElement>(null);

  usePlayerMenuScope({
    open,
    kind: "player-menu",
    containerRef: barRef,
    onClose: closePictureBar,
    keepChromeOpen: false,
  });

  useEffect(() => {
    if (!open) return;
    let timer = window.setTimeout(() => {
      if (!barRef.current?.contains(document.activeElement)) closePictureBar();
    }, IDLE_MS);
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (!barRef.current?.contains(document.activeElement)) closePictureBar();
      }, IDLE_MS);
    };
    window.addEventListener("pointermove", bump);
    window.addEventListener("pointerdown", bump);
    window.addEventListener("keydown", bump);
    window.addEventListener("focusin", bump);
    window.addEventListener("harbor:controller-activity", bump);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", bump);
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
      window.removeEventListener("focusin", bump);
      window.removeEventListener("harbor:controller-activity", bump);
    };
  }, [open]);

  const setValueRef = useRef<(key: string, n: number) => void>(() => {});

  useEffect(() => {
    const bar = barRef.current;
    if (!open || !bar) return;
    const onContextAction = (e: Event) => {
      const target = e.target;
      if (target instanceof HTMLInputElement && target.dataset.pictureDial) {
        e.preventDefault();
        setValueRef.current(target.dataset.pictureDial, 0);
      }
    };
    bar.addEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
    return () => bar.removeEventListener(CONTROLLER_CONTEXT_ACTION_EVENT, onContextAction);
  }, [open]);

  if (!open) return null;

  const valueOf = (key: string): number => {
    const raw = tweaks[key];
    const n = raw != null && raw !== "" ? parseFloat(raw) : 0;
    return Number.isFinite(n) ? n : 0;
  };

  const setValue = (key: string, n: number) => {
    const next = { ...tweaks };
    if (n === 0) delete next[key];
    else next[key] = String(n);
    update({ mpvTweaks: next });
  };
  setValueRef.current = setValue;

  const resetAll = () => {
    const next = { ...tweaks };
    for (const d of PICTURE_DIALS) delete next[d.key];
    update({ mpvTweaks: next });
  };

  const anyActive = PICTURE_DIALS.some((d) => valueOf(d.key) !== 0);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center px-7 pt-[68px] animate-in fade-in slide-in-from-top-2 duration-200">
      <div
        ref={barRef}
        role="toolbar"
        aria-label={t("Picture adjustments")}
        data-tv-focus-scope="true"
        className="pointer-events-auto flex max-w-[calc(100vw-56px)] flex-wrap items-center justify-center gap-4 rounded-md bg-elevated px-4 py-3 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)]"
      >
        {PICTURE_DIALS.map((dial) => {
          const value = valueOf(dial.key);
          const dialLabel = t(dial.label);
          const inputId = `picture-bar-dial-${dial.key}`;
          return (
            <div key={dial.key} className="flex min-w-[168px] flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={inputId} className="text-[12.5px] font-semibold text-ink-muted">
                  {dialLabel}
                </label>
                <div className="flex items-center gap-1">
                  <span className="tabular-nums text-[12px] text-ink-subtle">{value}</span>
                  {value !== 0 && (
                    <button
                      type="button"
                      onClick={() => setValue(dial.key, 0)}
                      title={t("Reset {label}", { label: dialLabel })}
                      aria-label={t("Reset {label}", { label: dialLabel })}
                      className="grid h-5 w-5 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-raised hover:text-ink"
                    >
                      <RotateCcw size={11} strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </div>
              <input
                id={inputId}
                type="range"
                data-picture-dial={dial.key}
                min={dial.min}
                max={dial.max}
                step={1}
                value={value}
                onChange={(e) => setValue(dial.key, Number(e.target.value))}
                onDoubleClick={() => setValue(dial.key, 0)}
                onKeyDown={(e) => {
                  if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
                    e.preventDefault();
                    e.stopPropagation();
                    setValue(dial.key, 0);
                  }
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-raised accent-ink"
              />
            </div>
          );
        })}

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={resetAll}
            disabled={!anyActive}
            title={t("Reset picture")}
            aria-label={t("Reset picture")}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-raised hover:text-ink disabled:cursor-default disabled:opacity-35"
          >
            <RotateCcw size={15} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={closePictureBar}
            title={t("Close")}
            aria-label={t("Close")}
            className="grid h-9 w-9 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-raised hover:text-ink"
          >
            <X size={15} strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}
