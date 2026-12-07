import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useBigPicture } from "@/lib/big-picture";
import {
  collectAncestorClipRects,
  computeClipInsets,
  isLightSurface,
  resolveCornerRadius,
  resolveFocusPalette,
  resolveFocusVisualTarget,
  sanitizeFocusOutlineColor,
  sanitizeFocusOutlineStyle,
  sanitizeFocusOutlineThickness,
} from "@/lib/gamepad/focus-ring";
import {
  POINTER_SHOWN_ATTR,
  pointerShown,
} from "@/lib/gamepad/pointer-target";
import {
  getActiveHoverPreviewPanel,
  subscribeHoverPreview,
} from "@/lib/hover-preview/store";
import {
  getTvFocusState,
  isVisible,
  subscribeTvFocusChange,
} from "@/lib/keyboard-navigation";
import { useSettings } from "@/lib/settings";
import { useTopPlayerScope } from "@/lib/player/input-scope";

const OVERLAY_Z_INDEX = 2147483640;
const TRANSITION_SETTLE_MS = 260;

function isNonInteractiveProgrammaticTarget(el: HTMLElement): boolean {
  if (el.matches("[data-harbor-player], [data-player-video-mount]")) return true;
  if (
    el.matches('[tabindex="-1"]:not([data-focusable="true"])') &&
    el.getAttribute("data-tv-focused") !== "true"
  ) {
    return true;
  }
  return false;
}

export function FocusRingOverlay() {
  const { settings } = useSettings();
  const bigPicture = useBigPicture();
  const topPlayerScope = useTopPlayerScope();
  const ringRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const lastVisualTargetRef = useRef<HTMLElement | null>(null);
  const settleUntilRef = useRef(0);
  const rafRef = useRef(0);
  const [navVersion, setNavVersion] = useState(0);

  const thickness = sanitizeFocusOutlineThickness(settings.controllerFocusOutlineThickness);
  const styleMode = sanitizeFocusOutlineStyle(settings.controllerFocusOutlineStyle);
  const colorMode = sanitizeFocusOutlineColor(settings.controllerFocusOutlineColor);

  const active =
    !bigPicture.active ||
    topPlayerScope === "subtitle-history" ||
    topPlayerScope === "player-menu" ||
    topPlayerScope === "lookup-popup" ||
    topPlayerScope === "sub-popover";

  useEffect(() => {
    const bump = () => setNavVersion((v) => v + 1);
    const unsubNav = subscribeTvFocusChange(bump);
    const unsubPreview = subscribeHoverPreview(bump);
    return () => {
      unsubNav();
      unsubPreview();
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!active) {
      delete document.documentElement.dataset.focusRingOverlay;
      return;
    }
    document.documentElement.dataset.focusRingOverlay = "on";
    return () => {
      delete document.documentElement.dataset.focusRingOverlay;
    };
  }, [active]);

  useEffect(() => {
    if (typeof document === "undefined" || typeof window === "undefined") return;
    const ringEl = ringRef.current;
    if (!ringEl) return;

    const hideRing = () => {
      ringEl.style.opacity = "0";
      ringEl.style.visibility = "hidden";
    };

    if (!active) {
      hideRing();
      return;
    }

    let cancelled = false;

    const measure = () => {
      rafRef.current = 0;
      if (cancelled) return;

      const { modality, focusedEl } = getTvFocusState();
      if (pointerShown() || modality !== "keys" || !focusedEl || !focusedEl.isConnected) {
        lastFocusedRef.current = null;
        lastVisualTargetRef.current = null;
        hideRing();
        return;
      }

      if (isNonInteractiveProgrammaticTarget(focusedEl)) {
        hideRing();
        return;
      }

      if (
        document.documentElement.hasAttribute("data-player-chrome-mounted") &&
        (topPlayerScope === "player-idle" || topPlayerScope === "lookup-subtitle")
      ) {
        hideRing();
        return;
      }

      if (
        topPlayerScope === "subtitle-history" &&
        !focusedEl.closest("[data-hb-subtitle-history]")
      ) {
        hideRing();
        return;
      }

      if (!isVisible(focusedEl)) {
        hideRing();
        if (performance.now() < settleUntilRef.current) {
          rafRef.current = window.requestAnimationFrame(measure);
        }
        return;
      }

      const previewPanel = getActiveHoverPreviewPanel(focusedEl);
      const visualTarget = previewPanel ?? resolveFocusVisualTarget(focusedEl);
      if (!visualTarget || !visualTarget.isConnected) {
        hideRing();
        return;
      }

      const rect = visualTarget.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) {
        hideRing();
        return;
      }

      const palette = resolveFocusPalette({
        colorMode,
        style: styleMode,
        thickness,
        lightSurface: isLightSurface(),
      });

      const pad = palette.outset + palette.borderWidth;
      const top = rect.top - pad;
      const left = rect.left - pad;
      const width = rect.width + pad * 2;
      const height = rect.height + pad * 2;
      const ringRect = {
        top,
        left,
        width,
        height,
        right: left + width,
        bottom: top + height,
      };

      const viewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      const clipRects = collectAncestorClipRects(visualTarget, viewport);
      const { clipPath, fullyClipped } = computeClipInsets(ringRect, clipRects, viewport);
      if (fullyClipped) {
        hideRing();
        return;
      }

      const borderRadius = resolveCornerRadius(focusedEl, visualTarget, pad);

      ringEl.style.visibility = "visible";
      ringEl.style.opacity = "1";
      ringEl.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      ringEl.style.width = `${width}px`;
      ringEl.style.height = `${height}px`;
      ringEl.style.borderRadius = borderRadius;
      ringEl.style.borderWidth = `${palette.borderWidth}px`;
      ringEl.style.borderStyle = "solid";
      ringEl.style.borderColor = palette.borderColor;
      ringEl.style.boxShadow = palette.boxShadow;
      ringEl.style.clipPath = clipPath ?? "none";

      if (performance.now() < settleUntilRef.current) {
        rafRef.current = window.requestAnimationFrame(measure);
      }
    };

    const scheduleMeasure = (settle = false) => {
      if (settle) {
        settleUntilRef.current = Math.max(
          settleUntilRef.current,
          performance.now() + TRANSITION_SETTLE_MS,
        );
      }
      if (!rafRef.current) {
        rafRef.current = window.requestAnimationFrame(measure);
      }
    };

    const { modality, focusedEl } = getTvFocusState();
    const isActiveTarget =
      modality === "keys" && !!focusedEl && focusedEl.isConnected;

    if (!isActiveTarget) {
      lastFocusedRef.current = null;
      lastVisualTargetRef.current = null;
      hideRing();
      return;
    }

    if (
      document.documentElement.hasAttribute("data-player-chrome-mounted") &&
      (topPlayerScope === "player-idle" || topPlayerScope === "lookup-subtitle")
    ) {
      hideRing();
      return;
    }

    if (
      topPlayerScope === "subtitle-history" &&
      !focusedEl.closest("[data-hb-subtitle-history]")
    ) {
      hideRing();
      return;
    }

    const previewPanel = getActiveHoverPreviewPanel(focusedEl);
    const initialVisualTarget = previewPanel ?? resolveFocusVisualTarget(focusedEl);
    const targetChanged =
      lastFocusedRef.current !== focusedEl || lastVisualTargetRef.current !== initialVisualTarget;
    lastFocusedRef.current = focusedEl;
    lastVisualTargetRef.current = initialVisualTarget;
    if (pointerShown()) {
      hideRing();
    } else {
      scheduleMeasure(targetChanged);
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => scheduleMeasure(false));
      resizeObserver.observe(focusedEl);
      if (initialVisualTarget && initialVisualTarget !== focusedEl) {
        resizeObserver.observe(initialVisualTarget);
      }
    }

    const onScrollOrResize = () => scheduleMeasure(false);
    window.addEventListener("scroll", onScrollOrResize, { capture: true, passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    const themeObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver((records) => {
            const chromeChanged = records.some(
              (r) =>
                r.attributeName === "data-player-chrome-visible" ||
                r.attributeName === POINTER_SHOWN_ATTR,
            );
            scheduleMeasure(chromeChanged);
          })
        : null;
    themeObserver?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [
        "data-theme-mode",
        "data-kids",
        "data-input-modality",
        "data-player-chrome-visible",
        POINTER_SHOWN_ATTR,
        "style",
      ],
    });

    return () => {
      cancelled = true;
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      resizeObserver?.disconnect();
      themeObserver?.disconnect();
      window.removeEventListener("scroll", onScrollOrResize, { capture: true });
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [active, topPlayerScope, navVersion, thickness, styleMode, colorMode]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={ringRef}
      data-harbor-focus-ring-overlay="true"
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        pointerEvents: "none",
        boxSizing: "border-box",
        zIndex: OVERLAY_Z_INDEX,
        opacity: 0,
        visibility: "hidden",
        willChange: "transform, width, height",
      }}
    />,
    document.body,
  );
}
