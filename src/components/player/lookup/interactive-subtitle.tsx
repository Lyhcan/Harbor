import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSettings } from "@/lib/settings";
import { aiExplainReady, explainWord } from "@/lib/mining/ai-explain";
import { useLookupLanguage } from "@/lib/mining/lookup-language";
import { setWordSelection } from "@/lib/player/word-selection";
import { playbackToSubTime, subToPlaybackTime } from "@/lib/player/sub-timing";
import {
  sanitizeSubLookupControllerPointerMode,
  sanitizeSubLookupEdgePrevLanding,
} from "@/lib/player/subtitle-history-config";
import {
  advanceLookupCueJumpHop,
  beginLookupCueJump,
  clearLookupCueJump,
  enterLookupNavSession,
  exitLookupNavSession,
  findNextSelectableCueTarget,
  firstWord,
  getLookupNavOwner,
  markLookupPlayTransition,
  nextWord,
  onLookupCommand,
  prevWord,
  resolveCueJumpArrival,
  setLookupPopupOpen,
  useLookupNavSession,
  wordLength,
  wordOnOtherLine,
  type WordPos,
} from "@/lib/player/lookup-nav";
import { registerPlayerScope } from "@/lib/player/input-scope";
import { LookupPopup } from "./lookup-popup";
import { LookupTextLine } from "./lookup-text-line";
import { useSubtitleLookup, type LookupControls } from "./use-subtitle-lookup";

export type SubtitleLiveCue = {
  text: string;
  startSec: number;
  endSec?: number;
  mediaRevision?: number;
  trackId?: string | null;
};

// Scripts written without spaces between words (CJK, kana, Thai, Lao, Khmer).
const NO_SPACE_CHAR =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\u3000-\u303f\uff00-\uffef]/u;

// Separator used when a subtitle's lines are joined into one sentence: none
// between two no-space scripts, a space otherwise. Decided from the text
// itself, so an English line is never glued even if the lookup language is
// still set to Japanese.
export function lineSeparator(prev: string, next: string): string {
  const a = prev.trimEnd().slice(-1);
  const b = next.trimStart().charAt(0);
  if (!a || !b) return "";
  return NO_SPACE_CHAR.test(a) && NO_SPACE_CHAR.test(b) ? "" : " ";
}

type Props = {
  lines: string[];
  textStyle: React.CSSProperties;
  boxStyle?: React.CSSProperties;
  controls: LookupControls;
  startSec: number;
  endSec?: number;
  // ASS/native mode: mpv draws the subtitle; this copy stays invisible until
  // hovered, then replaces mpv's rendering while the user reads/looks up.
  native: boolean;
  // Subtitles hidden by the user: invisible and not hoverable, shown only
  // while a word is picked from them with the keyboard or a controller.
  concealed?: boolean;
  // Live underlying cue state from the bridge, used to detect cue landing while
  // the visual text is held anti-flicker during an edge jump.
  live?: SubtitleLiveCue;
  // In use: hovered, its popup open or a word being picked from it.
  onEngagedChange?: (engaged: boolean) => void;
};

export function InteractiveSubtitle({
  lines,
  textStyle,
  boxStyle,
  controls,
  startSec,
  endSec,
  native,
  concealed = false,
  live,
  onEngagedChange,
}: Props) {
  const { settings } = useSettings();
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const lookupLanguage = useLookupLanguage(settings);
  const lookupLanguageRef = useRef(lookupLanguage);
  lookupLanguageRef.current = lookupLanguage;
  const lookupSession = useLookupNavSession();
  const lookup = useSubtitleLookup({
    lines,
    language: lookupLanguage,
    pauseOnHover: settings.subLookupPauseOnHover,
    controls,
    scanKey: settings.subLookupScanKey ?? "none",
    scanDelayMs: settings.subLookupScanDelayMs ?? 20,
    controllerPointerMode: sanitizeSubLookupControllerPointerMode(
      settings.subLookupControllerPointerMode,
    ),
    unknownWords: settings.subLookupAiUnknown && aiExplainReady(settings),
    suspendLineClose: lookupSession.active,
  });
  const markRef = useRef<HTMLSpanElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [hovering, setHovering] = useState(false);
  const stayOpen = settings.subLookupStayOpen;
  const rootRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef(controls);
  controlsRef.current = controls;

  // Picking words with the keyboard or a controller (see lookup-nav). The
  // position is kept apart from the dictionary hit: a word no dictionary
  // knows still gets highlighted, and the next step starts from it.
  const navRef = useRef<{ pos: WordPos; history: WordPos[] } | null>(null);
  const navOriginRef = useRef<{ mediaRevision?: number; trackId?: string | null } | null>(null);
  const [navPos, setNavPos] = useState<WordPos | null>(null);
  // In the mode the dictionary is still queried on every step (its match is
  // how far a Japanese word reaches), but the popup only shows on request.
  const [navPopup, setNavPopup] = useState(false);
  const hitRef = useRef(lookup.hit);
  hitRef.current = lookup.hit;
  const popupShownRef = useRef(false);
  const lookupAt = lookup.lookupAt;
  const plainClose = lookup.close;
  const setPinned = lookup.setPinned;
  const jumpDeadlineTimerRef = useRef<number | null>(null);
  const jumpSettleTimerRef = useRef<number | null>(null);
  const pendingLandRef = useRef<{ pos: WordPos; history: WordPos[] } | null>(null);

  const liveText = live?.text ?? lines.join("\n");
  const liveStartSec = live?.startSec ?? startSec;
  const liveMediaRevision = live?.mediaRevision;
  const liveTrackId = live?.trackId;
  const liveRef = useRef({ text: liveText, startSec: liveStartSec });
  liveRef.current = { text: liveText, startSec: liveStartSec };

  const clearJumpTimers = useCallback(() => {
    if (jumpDeadlineTimerRef.current != null) {
      window.clearTimeout(jumpDeadlineTimerRef.current);
      jumpDeadlineTimerRef.current = null;
    }
    if (jumpSettleTimerRef.current != null) {
      window.clearTimeout(jumpSettleTimerRef.current);
      jumpSettleTimerRef.current = null;
    }
  }, []);

  const exitNav = useCallback(() => {
    clearJumpTimers();
    pendingLandRef.current = null;
    navRef.current = null;
    navOriginRef.current = null;
    const { pausedByNav } = exitLookupNavSession();
    setNavPos(null);
    setNavPopup(false);
    plainClose();
    const c = controlsRef.current;
    if (pausedByNav && !c.isPlaying()) {
      markLookupPlayTransition();
      c.togglePlay();
    }
  }, [clearJumpTimers, plainClose]);

  const jumpToAdjacentCue = useCallback(
    (dir: 1 | -1, landing: "first" | "last") => {
      const nav = navRef.current;
      if (!nav) return;
      const c = controlsRef.current;
      const cues = c.getTrackCues?.() ?? null;
      const timing = c.subTiming();
      const existingPending = lookupSession.pendingJump;
      const baseText = existingPending ? existingPending.fromText : liveRef.current.text;
      const baseLines = existingPending ? existingPending.fromLines : lines;
      const baseStartSec = existingPending ? existingPending.fromStartSec : startSec;
      const baseEndSec = existingPending ? existingPending.fromEndSec : endSec;

      if (cues?.length && c.seekExact) {
        const fromSubSec =
          existingPending?.targetSubStartSec != null
            ? existingPending.targetSubStartSec
            : baseStartSec > 0
              ? baseStartSec
              : playbackToSubTime(c.getPlaybackPosition?.() ?? 0, timing);
        const found = findNextSelectableCueTarget(cues, fromSubSec, dir);
        if (!found) return;
        clearJumpTimers();
        pendingLandRef.current = null;
        beginLookupCueJump({
          dir,
          landing,
          fromText: baseText,
          fromLines: baseLines,
          fromStartSec: baseStartSec,
          fromEndSec: baseEndSec,
          fromNavPos: nav.pos,
          targetSubStartSec: found.cueStartSec,
        });
        setNavPopup(false);
        c.seekExact(subToPlaybackTime(found.targetSubSec, timing));
        return;
      }

      if (!c.subSeek) return;
      clearJumpTimers();
      pendingLandRef.current = null;
      beginLookupCueJump({
        dir,
        landing,
        fromText: baseText,
        fromLines: baseLines,
        fromStartSec: baseStartSec,
        fromEndSec: baseEndSec,
        fromNavPos: nav.pos,
      });
      setNavPopup(false);
      void c.subSeek(dir);
    },
    [clearJumpTimers, endSec, lines, lookupSession.pendingJump, startSec],
  );

  // Hiding the subtitles takes an open popup with them (not one opened from
  // the pick-a-word mode, which shows the line on purpose).
  useEffect(() => {
    if (concealed && !navRef.current) plainClose();
  }, [concealed, plainClose]);

  const releaseLocalNavOnly = useCallback(() => {
    clearJumpTimers();
    pendingLandRef.current = null;
    navRef.current = null;
    navOriginRef.current = null;
    setNavPos(null);
    setNavPopup(false);
    plainClose();
  }, [clearJumpTimers, plainClose]);

  // If Word lookup ownership transfers to SubtitleHistoryOverlay, release the
  // subtitle's local highlight without exiting the active lookup session.
  useEffect(() => {
    if (lookupSession.active && lookupSession.owner !== "subtitle" && navRef.current) {
      releaseLocalNavOnly();
    }
  }, [lookupSession.active, lookupSession.owner, releaseLocalNavOnly]);

  // Exit Word lookup cleanly if the media reloads or the user switches/disables the track.
  useEffect(() => {
    if (!navRef.current || !navOriginRef.current) return;
    if (
      navOriginRef.current.mediaRevision !== liveMediaRevision ||
      navOriginRef.current.trackId !== liveTrackId
    ) {
      exitNav();
    }
  }, [liveMediaRevision, liveTrackId, exitNav]);

  // In the mode, closing the popup (Escape, a click outside) only hides it;
  // leaving the mode is its own key.
  const closeLookup = useCallback(
    () => (navRef.current ? setNavPopup(false) : plainClose()),
    [plainClose],
  );

  useEffect(() => {
    const goTo = (pos: WordPos) => {
      if (!navRef.current) return;
      navRef.current.pos = pos;
      setNavPos(pos);
      setNavPopup(false);
      lookupAt(pos.line, pos.index);
      setPinned(true);
    };
    return onLookupCommand((cmd) => {
      const nav = navRef.current;
      if (cmd === "toggle") {
        if (lookupSession.active && getLookupNavOwner() !== "subtitle") return false;
        if (nav) {
          exitNav();
          return true;
        }
        const start = firstWord(lines);
        if (!start) return false;
        const c = controlsRef.current;
        const wasPlaying = c.isPlaying();
        if (wasPlaying) {
          markLookupPlayTransition();
          c.togglePlay();
        }
        navRef.current = { pos: start, history: [] };
        navOriginRef.current = { mediaRevision: liveMediaRevision, trackId: liveTrackId };
        enterLookupNavSession(wasPlaying, "subtitle");
        goTo(start);
        return true;
      }
      if (lookupSession.active && getLookupNavOwner() !== "subtitle") {
        return false;
      }
      if (cmd === "closePopup") {
        if (!nav && !popupShownRef.current) return false;
        closeLookup();
        return true;
      }
      if (!nav) {
        // Outside the mode, the leave key closes a popup the mouse or the
        // controller pointer opened.
        if (cmd !== "exit" || !popupShownRef.current) return false;
        plainClose();
        return true;
      }
      if (cmd === "exit") {
        exitNav();
        return true;
      }
      if (cmd === "popup") {
        if (lookupSession.pendingJump) return true;
        setNavPopup((open) => !open);
        return true;
      }
      if (cmd === "nextWord") {
        if (lookupSession.pendingJump) {
          if (settingsRef.current.subLookupEdgeWrap) {
            jumpToAdjacentCue(1, "first");
          }
          return true;
        }
        // How far the dictionary match reaches: a Japanese word ends there.
        const hit = hitRef.current;
        const matched =
          hit && hit.line === nav.pos.line && hit.start >= nav.pos.index
            ? hit.start + hit.length - nav.pos.index
            : 0;
        const next = nextWord(lines, nav.pos, matched);
        if (next) {
          nav.history.push(nav.pos);
          goTo(next);
        } else if (settingsRef.current.subLookupEdgeWrap) {
          jumpToAdjacentCue(1, "first");
        }
        return true;
      }
      if (cmd === "prevWord") {
        if (lookupSession.pendingJump) {
          if (settingsRef.current.subLookupEdgeWrap) {
            jumpToAdjacentCue(
              -1,
              sanitizeSubLookupEdgePrevLanding(settingsRef.current.subLookupEdgePrevLanding),
            );
          }
          return true;
        }
        const prev = nav.history.pop() ?? prevWord(lines, nav.pos);
        if (prev) {
          goTo(prev);
        } else if (settingsRef.current.subLookupEdgeWrap) {
          jumpToAdjacentCue(
            -1,
            sanitizeSubLookupEdgePrevLanding(settingsRef.current.subLookupEdgePrevLanding),
          );
        }
        return true;
      }
      if (cmd === "prevLine" || cmd === "nextLine") {
        if (lookupSession.pendingJump) return true;
        const other = wordOnOtherLine(lines, nav.pos, cmd === "nextLine" ? 1 : -1);
        if (other) {
          nav.history = [];
          goTo(other);
        }
        return true;
      }
      return false;
    });
  }, [
    lines,
    lookupAt,
    setPinned,
    exitNav,
    plainClose,
    closeLookup,
    jumpToAdjacentCue,
    lookupSession.active,
    lookupSession.pendingJump,
    liveMediaRevision,
    liveTrackId,
  ]);

  // Deterministic cue-jump arrival & consolidation while StageOverlays holds the previous frame.
  useEffect(() => {
    const pending = lookupSession.pendingJump;
    if (!pending || !navRef.current) {
      clearJumpTimers();
      return;
    }

    const token = pending.token;
    const evaluate = (settled: boolean) => {
      const currentLive = liveRef.current;
      const res = resolveCueJumpArrival({
        pending,
        token,
        text: currentLive.text,
        startSec: currentLive.startSec,
        langTag: lookupLanguageRef.current,
        nowMs: Date.now(),
        settled,
      });
      if (res.kind === "ignore-stale") return;
      if (res.kind === "timeout" || res.kind === "noop-limit") {
        clearJumpTimers();
        if (pending.hopCount > 0 && controlsRef.current.seekExact) {
          controlsRef.current.seekExact(
            subToPlaybackTime(pending.fromStartSec + 0.02, controlsRef.current.subTiming()),
          );
        }
        clearLookupCueJump(token);
        return;
      }
      if (res.kind === "skip-wordless") {
        clearJumpTimers();
        const advanced = advanceLookupCueJumpHop(token, {
          lastSkippedText: currentLive.text,
          lastSkippedStartSec: currentLive.startSec,
        });
        if (!advanced) {
          if (pending.hopCount > 0 && controlsRef.current.seekExact) {
            controlsRef.current.seekExact(
              subToPlaybackTime(pending.fromStartSec + 0.02, controlsRef.current.subTiming()),
            );
          }
          clearLookupCueJump(token);
          return;
        }
        void controlsRef.current.subSeek?.(pending.dir);
        return;
      }
      if (res.kind === "land") {
        clearJumpTimers();
        pendingLandRef.current = { pos: res.pos, history: res.history };
        clearLookupCueJump(token);
        return;
      }
      // Wait for sub-text/sub-start consolidation when start changed or text changed recently.
      const startMoved = Math.abs(currentLive.startSec - pending.fromStartSec) > 0.02;
      if (!settled && currentLive.text.trim() && startMoved && jumpSettleTimerRef.current == null) {
        jumpSettleTimerRef.current = window.setTimeout(() => {
          jumpSettleTimerRef.current = null;
          evaluate(true);
        }, 45);
      }
    };

    const remainingMs = Math.max(0, pending.deadlineMs - Date.now());
    jumpDeadlineTimerRef.current = window.setTimeout(() => {
      jumpDeadlineTimerRef.current = null;
      if (pending.hopCount > 0 && controlsRef.current.seekExact) {
        controlsRef.current.seekExact(
          subToPlaybackTime(pending.fromStartSec + 0.02, controlsRef.current.subTiming()),
        );
      }
      clearLookupCueJump(token);
    }, remainingMs);

    evaluate(false);

    return () => {
      clearJumpTimers();
    };
  }, [lookupSession.pendingJump, liveText, liveStartSec, clearJumpTimers]);

  // Apply landed word position & dictionary query right after the held cue clears and new lines render.
  const joinedLines = lines.join("\n");
  useLayoutEffect(() => {
    if (lookupSession.pendingJump || !pendingLandRef.current || !navRef.current) return;
    const { pos, history } = pendingLandRef.current;
    pendingLandRef.current = null;
    navRef.current = { pos, history };
    setNavPos(pos);
    setNavPopup(false);
    plainClose();
    lookupAt(pos.line, pos.index);
    setPinned(true);
  }, [lookupSession.pendingJump, joinedLines, plainClose, lookupAt, setPinned]);

  useEffect(() => {
    if (!navPos) return;
    return registerPlayerScope({
      kind: "lookup-subtitle",
      onDismiss: exitNav,
      keepChromeOpen: false,
    });
  }, [navPos, exitNav]);

  useEffect(
    () => () => {
      clearJumpTimers();
      if (navRef.current) {
        navRef.current = null;
        if (getLookupNavOwner() === "subtitle") {
          exitLookupNavSession();
        }
      }
    },
    [clearJumpTimers],
  );

  const navHit =
    navPos && lines[navPos.line] != null
      ? {
          line: navPos.line,
          start: navPos.index,
          length: wordLength(lines[navPos.line], navPos.index),
        }
      : null;
  const shownHit = lookup.hit ?? navHit;
  const revealed = concealed ? !!navPos : !native || hovering || lookup.open || !!navPos;
  const popupShown = lookup.open && (!navPos || navPopup);
  popupShownRef.current = popupShown;

  // With "keep open", the first click outside the subtitle and the popup only
  // dismisses it; that click is swallowed so it does not also toggle playback.
  useEffect(() => {
    if (!stayOpen || !popupShown) return;
    const inside = (target: EventTarget | null) =>
      target instanceof Element &&
      (!!target.closest(".hb-lookup-popup, [data-hb-word-audio-menu]") ||
        !!rootRef.current?.contains(target));
    const onDown = (e: PointerEvent) => {
      if (inside(e.target)) return;
      e.stopPropagation();
      // Closing unmounts this effect before the matching mousedown/click
      // arrive, so they are swallowed by listeners that outlive it.
      const swallow = (ev: Event) => {
        ev.stopPropagation();
        ev.preventDefault();
        if (ev.type === "click") done();
      };
      const done = () => {
        window.removeEventListener("mousedown", swallow, true);
        window.removeEventListener("click", swallow, true);
        window.clearTimeout(timer);
      };
      // A drag that ends elsewhere fires no click; stop waiting for it.
      const timer = window.setTimeout(done, 1000);
      window.addEventListener("mousedown", swallow, true);
      window.addEventListener("click", swallow, true);
      closeLookup();
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [stayOpen, popupShown, closeLookup]);

  useLayoutEffect(() => {
    setAnchor(popupShown && markRef.current ? markRef.current.getBoundingClientRect() : null);
  }, [popupShown, lookup.hit]);

  // Swap mpv's own subtitle for this copy while it is revealed.
  useEffect(() => {
    if (!native) return;
    controlsRef.current.setNativeSubVisible(!revealed);
  }, [native, revealed]);
  useEffect(
    () => () => {
      if (native) controlsRef.current.setNativeSubVisible(true);
    },
    [native],
  );

  const mining = useMemo(() => {
    const hit = lookup.hit;
    let sentence = "";
    let matchStart = 0;
    lines.forEach((line, i) => {
      if (i > 0) sentence += lineSeparator(lines[i - 1], line);
      if (hit && hit.line === i) matchStart = sentence.length + hit.start;
      sentence += line;
    });
    return {
      sentence,
      matchStart,
      matchLength: hit?.length ?? 0,
      title: controls.title,
      subStartSec: startSec,
      subEndSec: endSec,
      subTiming: controls.subTiming,
      mpvEngine: controls.mpvEngine,
    };
  }, [lines, lookup.hit, controls.title, controls.mpvEngine, controls.subTiming, startSec, endSec]);

  // A word highlighted in the pick-a-word mode, or shown in the popup, is the
  // selected word the immersion card hotkeys add to the card.
  const owner = useRef({}).current;
  const aiOn = settings.subLookupAiEnabled && aiExplainReady(settings);
  const selectedTerm = (navPos || popupShown) && lookup.hit ? lookup.result?.terms[0] : undefined;
  const selectedTarget = selectedTerm ? lookup.result?.word || selectedTerm.headword : "";
  useEffect(() => {
    if (!selectedTerm) {
      setWordSelection(owner, null);
      return;
    }
    const input = { target: selectedTarget, sentence: mining.sentence };
    setWordSelection(owner, {
      term: selectedTerm,
      sentence: mining.sentence,
      matchStart: mining.matchStart,
      matchLength: mining.matchLength,
      // Joins the popup's request or its cached answer when there is one.
      aiExplanation: aiOn
        ? () => explainWord(settingsRef.current, input).catch(() => "")
        : undefined,
    });
  }, [owner, selectedTerm, selectedTarget, mining, aiOn]);
  useEffect(() => () => setWordSelection(owner, null), [owner]);
  const engaged = hovering || lookup.open || !!navPos;
  useEffect(() => {
    if (!onEngagedChange) return;
    onEngagedChange(engaged);
    return () => onEngagedChange(false);
  }, [engaged, onEngagedChange]);
  useEffect(() => {
    setLookupPopupOpen(owner, popupShown);
    return () => setLookupPopupOpen(owner, false);
  }, [owner, popupShown]);

  const hiddenText: React.CSSProperties = { color: "transparent", textShadow: "none" };
  return (
    <div
      ref={rootRef}
      data-hb-subtitle
      className={`${concealed && !navPos ? "pointer-events-none" : "pointer-events-auto"} max-w-[80%] cursor-text`}
      style={revealed ? boxStyle : undefined}
      onPointerEnter={() => {
        lookup.cancelClose();
        setHovering(true);
      }}
      onPointerLeave={(e) => {
        setHovering(false);
        lookup.onPointerExit();
        if (!lookup.pinned && !stayOpen && !navRef.current)
          lookup.scheduleClose(!e.nativeEvent.isTrusted);
      }}
      onPointerMove={lookup.onPointerMove}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={lookup.onClick}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <div style={revealed ? textStyle : { ...textStyle, ...hiddenText }}>
        {lines.map((line, i) => (
          <LookupTextLine
            key={i}
            index={i}
            text={line}
            hit={shownHit}
            markRef={markRef}
            visible={revealed}
          />
        ))}
      </div>
      {popupShown && anchor && lookup.result && (
        <LookupPopup
          result={lookup.result}
          anchor={anchor}
          mining={mining}
          onEnter={() => {
            lookup.cancelClose();
            lookup.setPinned(true);
          }}
          onLeave={(fromPad) => {
            if (navRef.current) return;
            lookup.setPinned(false);
            if (!stayOpen) lookup.scheduleClose(fromPad);
          }}
        />
      )}
    </div>
  );
}
