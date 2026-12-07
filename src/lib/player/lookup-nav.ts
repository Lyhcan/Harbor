import { useSyncExternalStore } from "react";
import type { HotkeyId } from "@/lib/hotkeys";
import { subCueSeekTarget } from "@/lib/player/sub-seek";
import type { SubCue } from "@/lib/subtitles/parser";

// Picking a word in the subtitles without the mouse: a mode the keyboard and
// the controller enter, during which their Lookup bindings drive the subtitle
// and its dictionary popup instead of the player.

export type LookupCommand =
  | "toggle"
  | "exit"
  | "closePopup"
  | "nextWord"
  | "prevWord"
  | "prevLine"
  | "nextLine"
  | "popup"
  | "anki"
  | "ai"
  | "audio"
  | "scrollDown"
  | "scrollUp";

/** The Lookup-scope hotkeys and the command each one sends. */
export const LOOKUP_ACTIONS: ReadonlyArray<readonly [HotkeyId, LookupCommand]> = [
  ["lookupNextWord", "nextWord"],
  ["lookupPrevWord", "prevWord"],
  ["lookupPrevLine", "prevLine"],
  ["lookupNextLine", "nextLine"],
  ["lookupOpenPopup", "popup"],
  ["lookupAddAnki", "anki"],
  ["lookupAiExplain", "ai"],
  ["lookupWordAudio", "audio"],
  ["lookupScrollDown", "scrollDown"],
  ["lookupScrollUp", "scrollUp"],
  ["lookupExit", "exit"],
];

export type PendingCueJump = {
  token: number;
  dir: 1 | -1;
  landing: "first" | "last";
  fromText: string;
  fromLines: string[];
  fromStartSec: number;
  fromEndSec?: number;
  fromNavPos: WordPos;
  targetSubStartSec?: number;
  lastSkippedText?: string;
  lastSkippedStartSec?: number;
  hopCount: number;
  deadlineMs: number;
};

export type LookupNavOwner = "subtitle" | "history";

export type LookupNavSession = {
  active: boolean;
  owner: LookupNavOwner;
  pausedByNav: boolean;
  pendingJump: PendingCueJump | null;
};

export const MAX_WORDLESS_CUE_HOPS = 5;
export const CUE_JUMP_DEADLINE_MS = 650;

let active = false;
let owner: LookupNavOwner = "subtitle";
let pausedByNav = false;
let pendingJump: PendingCueJump | null = null;
let jumpToken = 0;
let sessionSnapshot: LookupNavSession = {
  active: false,
  owner: "subtitle",
  pausedByNav: false,
  pendingJump: null,
};

const stateListeners = new Set<() => void>();
const engagementListeners = new Set<() => void>();
const commandListeners = new Set<(cmd: LookupCommand, amount: number) => boolean>();

function syncSessionSnapshot(): void {
  sessionSnapshot = { active, owner, pausedByNav, pendingJump };
}

function notifyState(): void {
  syncSessionSnapshot();
  for (const l of stateListeners) l();
}

function notifyEngagement(): void {
  for (const l of engagementListeners) l();
}

export function getLookupNavSession(): LookupNavSession {
  return sessionSnapshot;
}

export function useLookupNavSession(): LookupNavSession {
  return useSyncExternalStore(
    (cb) => {
      stateListeners.add(cb);
      return () => stateListeners.delete(cb);
    },
    () => sessionSnapshot,
    () => sessionSnapshot,
  );
}

export function enterLookupNavSession(
  pausedByLookup: boolean,
  nextOwner: LookupNavOwner = "subtitle",
): void {
  if (active && owner === nextOwner && pausedByNav === pausedByLookup && pendingJump === null) {
    return;
  }
  active = true;
  owner = nextOwner;
  pausedByNav = pausedByLookup;
  pendingJump = null;
  notifyState();
  notifyEngagement();
}

export function setLookupNavOwner(nextOwner: LookupNavOwner): void {
  if (!active || owner === nextOwner) {
    owner = nextOwner;
    return;
  }
  owner = nextOwner;
  pendingJump = null;
  notifyState();
}

export function getLookupNavOwner(): LookupNavOwner {
  return owner;
}

export function exitLookupNavSession(): { pausedByNav: boolean } {
  const wasPaused = pausedByNav;
  if (!active && !pausedByNav && !pendingJump && owner === "subtitle") {
    return { pausedByNav: false };
  }
  active = false;
  owner = "subtitle";
  pausedByNav = false;
  pendingJump = null;
  notifyState();
  notifyEngagement();
  return { pausedByNav: wasPaused };
}

export function beginLookupCueJump(
  params: Omit<PendingCueJump, "token" | "hopCount" | "deadlineMs"> & {
    hopCount?: number;
    nowMs?: number;
    deadlineMs?: number;
  },
): PendingCueJump {
  const now = params.nowMs ?? Date.now();
  const token = ++jumpToken;
  const next: PendingCueJump = {
    token,
    dir: params.dir,
    landing: params.landing,
    fromText: params.fromText,
    fromLines: params.fromLines,
    fromStartSec: params.fromStartSec,
    fromEndSec: params.fromEndSec,
    fromNavPos: params.fromNavPos,
    targetSubStartSec: params.targetSubStartSec,
    hopCount: params.hopCount ?? 0,
    deadlineMs: params.deadlineMs ?? now + CUE_JUMP_DEADLINE_MS,
  };
  pendingJump = next;
  notifyState();
  return next;
}

export function advanceLookupCueJumpHop(
  token: number,
  updates?: {
    targetSubStartSec?: number;
    lastSkippedText?: string;
    lastSkippedStartSec?: number;
    nowMs?: number;
  },
): PendingCueJump | null {
  if (!pendingJump || pendingJump.token !== token) return null;
  if (pendingJump.hopCount >= MAX_WORDLESS_CUE_HOPS) return null;
  const now = updates?.nowMs ?? Date.now();
  const next: PendingCueJump = {
    ...pendingJump,
    hopCount: pendingJump.hopCount + 1,
    targetSubStartSec: updates?.targetSubStartSec ?? pendingJump.targetSubStartSec,
    lastSkippedText: updates?.lastSkippedText ?? pendingJump.lastSkippedText,
    lastSkippedStartSec: updates?.lastSkippedStartSec ?? pendingJump.lastSkippedStartSec,
    deadlineMs: now + CUE_JUMP_DEADLINE_MS,
  };
  pendingJump = next;
  notifyState();
  return next;
}

export function clearLookupCueJump(token?: number): void {
  if (!pendingJump) return;
  if (token != null && pendingJump.token !== token) return;
  pendingJump = null;
  notifyState();
}

export function __resetLookupNavSessionForTest(): void {
  active = false;
  owner = "subtitle";
  pausedByNav = false;
  pendingJump = null;
  jumpToken = 0;
  notifyState();
  notifyEngagement();
}

export function setLookupNavActive(on: boolean): void {
  if (on) {
    if (active) return;
    active = true;
    notifyState();
    notifyEngagement();
    return;
  }
  if (!active && !pausedByNav && !pendingJump && owner === "subtitle") return;
  active = false;
  owner = "subtitle";
  pausedByNav = false;
  pendingJump = null;
  notifyState();
  notifyEngagement();
}

export function isLookupNavActive(): boolean {
  return active;
}

// Subtitles with their dictionary popup on screen, however it was opened (the
// mouse, the controller pointer or the mode), so the Leave word lookup key
// can close it instead of doing its player job.
const openPopups = new Set<object>();

export function setLookupPopupOpen(owner: object, open: boolean): void {
  const wasOpen = openPopups.size > 0;
  if (open) openPopups.add(owner);
  else openPopups.delete(owner);
  const nowOpen = openPopups.size > 0;
  if (wasOpen !== nowOpen) notifyEngagement();
}

export function isLookupPopupOpen(): boolean {
  return openPopups.size > 0;
}

export function isLookupEngaged(): boolean {
  return active || openPopups.size > 0;
}

export function subscribeLookupEngagement(cb: () => void): () => void {
  engagementListeners.add(cb);
  return () => {
    engagementListeners.delete(cb);
  };
}

export type LookupTransitionConsumer = "desktop" | "bp";

const LOOKUP_PLAY_TRANSITION_TTL_MS = 1500;
let lookupPlayTransitionToken = 0;
let lookupPlayTransitionAt = 0;
const consumedLookupTransitions: Record<LookupTransitionConsumer, number> = {
  desktop: 0,
  bp: 0,
};

/** Marks a togglePlay() triggered by Word lookup so chrome hooks keep the screen clean. */
export function markLookupPlayTransition(now = Date.now()): number {
  lookupPlayTransitionToken += 1;
  lookupPlayTransitionAt = now;
  return lookupPlayTransitionToken;
}

/** Consumes the active Word lookup play transition once per consumer within TTL. */
export function consumeLookupPlayTransition(
  consumer: LookupTransitionConsumer = "desktop",
  now = Date.now(),
): boolean {
  if (lookupPlayTransitionToken === 0) return false;
  if (now - lookupPlayTransitionAt > LOOKUP_PLAY_TRANSITION_TTL_MS) return false;
  if (consumedLookupTransitions[consumer] === lookupPlayTransitionToken) return false;
  consumedLookupTransitions[consumer] = lookupPlayTransitionToken;
  return true;
}

export function hasPendingLookupPlayTransition(now = Date.now()): boolean {
  if (lookupPlayTransitionToken === 0) return false;
  if (now - lookupPlayTransitionAt > LOOKUP_PLAY_TRANSITION_TTL_MS) return false;
  return (
    consumedLookupTransitions.desktop !== lookupPlayTransitionToken ||
    consumedLookupTransitions.bp !== lookupPlayTransitionToken
  );
}

export function __resetLookupPlayTransitionForTest(): void {
  lookupPlayTransitionToken = 0;
  lookupPlayTransitionAt = 0;
  consumedLookupTransitions.desktop = 0;
  consumedLookupTransitions.bp = 0;
}

export function useLookupNavActive(): boolean {
  return useSyncExternalStore(
    (cb) => {
      stateListeners.add(cb);
      return () => stateListeners.delete(cb);
    },
    () => active,
    () => false,
  );
}

/** Sends a command to the subtitle and popup on screen. Returns whether one
 *  handled it, false when there is no subtitle to pick from. `amount` scales
 *  the scroll commands (an analog stick sends less than a full step). */
export function sendLookupCommand(cmd: LookupCommand, amount = 1): boolean {
  let handled = false;
  for (const l of commandListeners) handled = l(cmd, amount) || handled;
  return handled;
}

export function onLookupCommand(fn: (cmd: LookupCommand, amount: number) => boolean): () => void {
  commandListeners.add(fn);
  return () => {
    commandListeners.delete(fn);
  };
}

// ---------- moving between words ----------

export type WordPos = { line: number; index: number };

const WORD = /[\p{L}\p{M}\p{N}]/u;
// Letters glued inside a word in spaced scripts: "don't", "well-known".
const JOINER = /['’-]/;
const NO_SPACE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\u30fc\uff70]/u;

const isWord = (c: string | undefined) => !!c && WORD.test(c);
const isNoSpace = (c: string | undefined) => !!c && NO_SPACE.test(c);

function firstInLine(text: string, from = 0): number {
  for (let i = from; i < text.length; i++) if (isWord(text[i])) return i;
  return -1;
}

/** The first word of the subtitle, or of the line `line` onwards. */
export function firstWord(lines: string[], line = 0): WordPos | null {
  for (let l = line; l < lines.length; l++) {
    const i = firstInLine(lines[l] ?? "");
    if (i >= 0) return { line: l, index: i };
  }
  return null;
}

/** The word after the one at `pos`. `matched` is how many UTF-16 units the
 *  dictionary matched there, which is how far a word reaches in Japanese or
 *  Chinese; in spaced scripts the word simply runs to the next space. */
export function nextWord(lines: string[], pos: WordPos, matched = 0): WordPos | null {
  const text = lines[pos.line] ?? "";
  let i = pos.index;
  if (isNoSpace(text[i])) {
    i += Math.max(1, matched);
  } else {
    while (
      i < text.length &&
      (isWord(text[i]) || (JOINER.test(text[i]) && isWord(text[i + 1]))) &&
      !isNoSpace(text[i])
    )
      i++;
    if (i === pos.index) i++;
  }
  const same = firstInLine(text, i);
  if (same >= 0) return { line: pos.line, index: same };
  return firstWord(lines, pos.line + 1);
}

/** The word before `pos`, starting from its first letter. */
export function prevWord(lines: string[], pos: WordPos): WordPos | null {
  let line = pos.line;
  let i = pos.index - 1;
  while (line >= 0) {
    const text = lines[line] ?? "";
    while (i >= 0 && !isWord(text[i])) i--;
    if (i >= 0) {
      if (isNoSpace(text[i])) return { line, index: i };
      while (
        i > 0 &&
        !isNoSpace(text[i - 1]) &&
        (isWord(text[i - 1]) || (JOINER.test(text[i - 1]) && isWord(text[i - 2])))
      )
        i--;
      return { line, index: i };
    }
    line--;
    i = (lines[line] ?? "").length - 1;
  }
  return null;
}

/** First word of the line above (-1) or below (1); null at either end. */
export function wordOnOtherLine(lines: string[], pos: WordPos, dir: 1 | -1): WordPos | null {
  for (let l = pos.line + dir; l >= 0 && l < lines.length; l += dir) {
    const i = firstInLine(lines[l] ?? "");
    if (i >= 0) return { line: l, index: i };
  }
  return null;
}

/** UTF-16 length of the word at `pos`, for highlighting it when no
 *  dictionary entry matched. */
export function wordLength(text: string, index: number): number {
  if (isNoSpace(text[index])) return 1;
  let i = index;
  while (
    i < text.length &&
    (isWord(text[i]) || (JOINER.test(text[i]) && isWord(text[i + 1]))) &&
    !isNoSpace(text[i])
  )
    i++;
  return Math.max(1, i - index);
}

export type WordSegmenterLike = {
  segment(input: string): Iterable<{ segment: string; index: number; isWordLike?: boolean }>;
};

export type WordSegmenterCtor = new (
  locale?: string,
  options?: { granularity?: "grapheme" | "word" | "sentence" },
) => WordSegmenterLike;

const HARBOR_LANGUAGE_TAGS: Record<string, string> = {
  japanese: "ja",
  chinese: "zh",
  korean: "ko",
  thai: "th",
  lao: "lo",
  khmer: "km",
  english: "en",
  spanish: "es",
  portuguese: "pt",
  french: "fr",
  german: "de",
  italian: "it",
  dutch: "nl",
  swedish: "sv",
  norwegian: "no",
  danish: "da",
  finnish: "fi",
  polish: "pl",
  czech: "cs",
  romanian: "ro",
  hungarian: "hu",
  greek: "el",
  turkish: "tr",
  latin: "la",
  russian: "ru",
  ukrainian: "uk",
  arabic: "ar",
};

const THAI_SCRIPT = /\p{Script=Thai}/u;
const LAO_SCRIPT = /\p{Script=Lao}/u;
const KHMER_SCRIPT = /\p{Script=Khmer}/u;
const KANA_OR_HAN = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

export function normalizeSegmenterLangTag(langTag?: string, text = ""): string {
  const raw = (langTag ?? "").trim();
  const lower = raw.toLowerCase();
  if (lower && HARBOR_LANGUAGE_TAGS[lower]) return HARBOR_LANGUAGE_TAGS[lower];
  if (raw && /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(raw)) return raw;
  if (THAI_SCRIPT.test(text)) return "th";
  if (LAO_SCRIPT.test(text)) return "lo";
  if (KHMER_SCRIPT.test(text)) return "km";
  if (KANA_OR_HAN.test(text)) return "ja";
  return "en";
}

function scanSpacedRunStarts(slice: string, baseOffset: number): number[] {
  const starts: number[] = [];
  let i = 0;
  while (i < slice.length) {
    while (i < slice.length && !isWord(slice[i])) i++;
    if (i >= slice.length) break;
    starts.push(baseOffset + i);
    while (
      i < slice.length &&
      (isWord(slice[i]) || (JOINER.test(slice[i]) && isWord(slice[i + 1])))
    ) {
      i++;
    }
  }
  return starts;
}

function scanNoSpaceFallbackStarts(slice: string, baseOffset: number): number[] {
  const starts: number[] = [];
  for (let i = 0; i < slice.length; ) {
    const code = slice.codePointAt(i);
    const width = code != null && code > 0xffff ? 2 : 1;
    const ch = slice.slice(i, i + width);
    if (isWord(ch)) starts.push(baseOffset + i);
    i += width;
  }
  return starts;
}

function defaultSegmenterCtor(): WordSegmenterCtor | null {
  const intlObj = typeof Intl !== "undefined" ? (Intl as { Segmenter?: unknown }) : undefined;
  return typeof intlObj?.Segmenter === "function"
    ? (intlObj.Segmenter as WordSegmenterCtor)
    : null;
}

/** Word start offsets (UTF-16) in `text`. For no-space runs (Japanese/CJK/Thai),
 *  uses Intl.Segmenter word granularity when available so multi-character words
 *  resolve to their start offset instead of the trailing character. */
export function segmentLineWordStarts(
  text: string,
  langTag?: string,
  segmenterCtor: WordSegmenterCtor | null | undefined = undefined,
): number[] {
  if (!text) return [];
  const ctor = segmenterCtor === undefined ? defaultSegmenterCtor() : segmenterCtor;
  let segmenter: WordSegmenterLike | null = null;
  if (ctor && NO_SPACE.test(text)) {
    try {
      segmenter = new ctor(normalizeSegmenterLangTag(langTag, text), { granularity: "word" });
    } catch {
      segmenter = null;
    }
  }

  const starts: number[] = [];
  let i = 0;
  while (i < text.length) {
    if (!isWord(text[i])) {
      i++;
      continue;
    }
    const noSpaceRun = isNoSpace(text[i]);
    const runStart = i;
    if (noSpaceRun) {
      while (i < text.length && isNoSpace(text[i])) i++;
      const slice = text.slice(runStart, i);
      if (segmenter) {
        let pushed = false;
        for (const seg of segmenter.segment(slice)) {
          if (seg.isWordLike !== false && WORD.test(seg.segment)) {
            starts.push(runStart + seg.index);
            pushed = true;
          }
        }
        if (!pushed) starts.push(...scanNoSpaceFallbackStarts(slice, runStart));
      } else {
        starts.push(...scanNoSpaceFallbackStarts(slice, runStart));
      }
    } else {
      while (
        i < text.length &&
        !isNoSpace(text[i]) &&
        (isWord(text[i]) || (JOINER.test(text[i]) && isWord(text[i + 1])))
      ) {
        i++;
      }
      starts.push(...scanSpacedRunStarts(text.slice(runStart, i), runStart));
    }
  }
  return starts;
}

/** All selectable word positions in reading order across `lines`. */
export function subtitleWordPositions(
  lines: string[],
  langTag?: string,
  segmenterCtor: WordSegmenterCtor | null | undefined = undefined,
): WordPos[] {
  const out: WordPos[] = [];
  for (let line = 0; line < lines.length; line++) {
    const starts = segmentLineWordStarts(lines[line] ?? "", langTag, segmenterCtor);
    for (const index of starts) out.push({ line, index });
  }
  return out;
}

/** The last selectable word of `lines`, landing on its start offset (including
 *  segmented Japanese/CJK words via Intl.Segmenter). */
export function lastWord(
  lines: string[],
  langTag?: string,
  segmenterCtor: WordSegmenterCtor | null | undefined = undefined,
): WordPos | null {
  for (let line = lines.length - 1; line >= 0; line--) {
    const starts = segmentLineWordStarts(lines[line] ?? "", langTag, segmenterCtor);
    if (starts.length > 0) return { line, index: starts[starts.length - 1]! };
  }
  return null;
}

/** Landing word and pre-populated `nav.history` when arriving at a subtitle
 *  line after jumping across a word edge. */
export function landingWordForLines(
  lines: string[],
  landing: "first" | "last",
  langTag?: string,
  segmenterCtor: WordSegmenterCtor | null | undefined = undefined,
): { pos: WordPos; history: WordPos[] } | null {
  if (landing === "first") {
    const pos = firstWord(lines);
    return pos ? { pos, history: [] } : null;
  }
  const positions = subtitleWordPositions(lines, langTag, segmenterCtor);
  if (positions.length === 0) return null;
  return {
    pos: positions[positions.length - 1]!,
    history: positions.slice(0, -1),
  };
}

function cueTextAtStart(cues: SubCue[], startSec: number): { text: string; endSec: number } {
  const matching = cues.filter(
    (c) => Math.abs(c.start - startSec) <= 0.01 || (c.start <= startSec + 0.01 && startSec < c.end),
  );
  const exact = cues.filter((c) => Math.abs(c.start - startSec) <= 0.01);
  const group = exact.length > 0 ? exact : matching;
  const text = group.map((c) => c.text).join("\n");
  const endSec = group.reduce((max, c) => Math.max(max, c.end), startSec);
  return { text, endSec };
}

/** Finds the next (dir 1) or previous (dir -1) cue with at least one selectable
 *  word, skipping up to `maxHops` wordless cues ("...", "♪", "—"). Returns
 *  `targetSubSec` nudged slightly inside the cue so paused seeks don't fall just
 *  before `cue.start`. */
export function findNextSelectableCueTarget(
  cues: SubCue[],
  fromSubSec: number,
  dir: 1 | -1,
  maxHops = MAX_WORDLESS_CUE_HOPS,
): { targetSubSec: number; cueStartSec: number; cueEndSec: number; skippedWordless: number } | null {
  if (!cues.length) return null;
  let cursor = fromSubSec;
  const seenStarts = new Set<number>();
  for (let skipped = 0; skipped <= maxHops; skipped++) {
    const start = subCueSeekTarget(cues, cursor, dir);
    if (start == null || seenStarts.has(start)) return null;
    seenStarts.add(start);
    const { text, endSec } = cueTextAtStart(cues, start);
    if (firstWord(text.split("\n")) != null) {
      const duration = Math.max(0, endSec - start);
      const insideOffset = duration > 0 ? Math.min(0.04, duration * 0.25) : 0;
      return {
        targetSubSec: start + insideOffset,
        cueStartSec: start,
        cueEndSec: endSec,
        skippedWordless: skipped,
      };
    }
    if (dir === 1) {
      cursor = start;
    } else {
      cursor = endSec > start ? start : start - 0.001;
    }
  }
  return null;
}

export type CueJumpArrivalResolution =
  | { kind: "ignore-stale" }
  | { kind: "timeout" }
  | { kind: "wait" }
  | { kind: "land"; pos: WordPos; history: WordPos[] }
  | { kind: "skip-wordless"; nextHopCount: number }
  | { kind: "noop-limit" };

export function resolveCueJumpArrival(params: {
  pending: PendingCueJump;
  token: number;
  text: string;
  startSec: number;
  langTag?: string;
  nowMs: number;
  settled?: boolean;
  segmenterCtor?: WordSegmenterCtor | null;
}): CueJumpArrivalResolution {
  const { pending, token, text, startSec, langTag, nowMs, settled = false, segmenterCtor } = params;
  if (pending.token !== token) return { kind: "ignore-stale" };
  if (nowMs >= pending.deadlineMs) return { kind: "timeout" };
  if (!text.trim()) return { kind: "wait" };

  const sameText = text === pending.fromText;
  const sameStart = Math.abs(startSec - pending.fromStartSec) <= 0.02;
  if (sameText && sameStart) return { kind: "wait" };
  if (
    pending.lastSkippedText != null &&
    pending.lastSkippedStartSec != null &&
    text === pending.lastSkippedText &&
    Math.abs(startSec - pending.lastSkippedStartSec) <= 0.02
  ) {
    return { kind: "wait" };
  }
  // On embedded mpv tracks, sub-start can emit slightly before sub-text updates;
  // wait until settled unless text already changed.
  if (sameText && !settled) return { kind: "wait" };

  const lines = text.split("\n");
  const landed = landingWordForLines(lines, pending.landing, langTag, segmenterCtor);
  if (landed) {
    return { kind: "land", pos: landed.pos, history: landed.history };
  }
  if (pending.hopCount < MAX_WORDLESS_CUE_HOPS) {
    return { kind: "skip-wordless", nextHopCount: pending.hopCount + 1 };
  }
  return { kind: "noop-limit" };
}
