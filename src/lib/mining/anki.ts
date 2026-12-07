import { invoke } from "@tauri-apps/api/core";
import type { AnkiFieldSource, Settings } from "@/lib/settings";
import type { DictTerm } from "./dictionary";
import { aiTextToHtml } from "./ai-explain";
import { escapeHtml, termGlossaryHtml } from "./glossary-html";
import { firstWordAudio } from "./word-audio";
import { getPlaybackPosition } from "@/lib/player/playback-clock";
import { subToPlaybackTime, type SubTiming } from "@/lib/player/sub-timing";

export function ankiInvoke<T = unknown>(
  settings: Settings,
  action: string,
  params?: Record<string, unknown>,
): Promise<T> {
  return invoke<T>("anki_connect", {
    url: settings.ankiUrl || null,
    action,
    params: params ?? null,
  });
}

export const ankiDeckNames = (s: Settings) => ankiInvoke<string[]>(s, "deckNames");
export const ankiModelNames = (s: Settings) => ankiInvoke<string[]>(s, "modelNames");
export const ankiModelFields = (s: Settings, modelName: string) =>
  ankiInvoke<string[]>(s, "modelFieldNames", { modelName });

export const ANKI_FIELD_SOURCES: { id: AnkiFieldSource; label: string }[] = [
  { id: "", label: "(empty)" },
  { id: "expression", label: "Word" },
  { id: "reading", label: "Reading" },
  { id: "furigana", label: "Word with furigana" },
  { id: "glossary", label: "Definitions (all)" },
  { id: "glossary-first", label: "Definition (first dictionary)" },
  { id: "glossary-selected", label: "Definition (selected dictionary)" },
  { id: "sentence-plain", label: "Sentence" },
  { id: "sentence", label: "Sentence (word in bold)" },
  { id: "sentence-cloze", label: "Sentence (word as cloze)" },
  { id: "sentence-audio", label: "Sentence audio" },
  { id: "word-audio", label: "Word audio" },
  { id: "picture", label: "Screenshot" },
  { id: "clip", label: "Animated clip of the line (AVIF/WebP/GIF)" },
  { id: "frequency", label: "Frequency" },
  { id: "pitch", label: "Pitch accent" },
  { id: "title", label: "Title / episode" },
  { id: "ai-explanation", label: "AI explanation" },
  { id: "popup-selection", label: "Text selected in the popup (else first definition)" },
];

// Guess a field mapping from common note type field names (Lapis, JPMN, Kiku, basic).
export function guessFieldMap(fields: string[]): Record<string, AnkiFieldSource> {
  const rules: [RegExp, AnkiFieldSource][] = [
    [/^(expression|word|vocab|front|target ?word)$/i, "expression"],
    [/^(expression ?reading|reading|kana)$/i, "reading"],
    [/furigana/i, "furigana"],
    [/^(main ?definition|definition|meaning|glossary|back)$/i, "glossary"],
    [/^(sentence|context)$/i, "sentence"],
    [/sentence ?audio/i, "sentence-audio"],
    [/^(expression ?audio|word ?audio|audio)$/i, "word-audio"],
    [/^(picture|image|screenshot)$/i, "picture"],
    [/^(frequency|freq)/i, "frequency"],
    [/pitch/i, "pitch"],
    [/^(misc ?info|source|title|notes?)$/i, "title"],
    [/^(ai|ai ?explanation|explanation)$/i, "ai-explanation"],
    [/^(selection|selection ?text|popup ?selection)$/i, "popup-selection"],
  ];
  const out: Record<string, AnkiFieldSource> = {};
  const used = new Set<AnkiFieldSource>();
  for (const f of fields) {
    const hit = rules.find(([re, src]) => re.test(f.trim()) && !used.has(src));
    if (hit) {
      out[f] = hit[1];
      used.add(hit[1]);
    }
  }
  return out;
}

export type MiningContext = {
  term: DictTerm;
  sentence: string;
  // UTF-16 range of the looked-up word inside `sentence`.
  matchStart: number;
  matchLength: number;
  title: string;
  // The line's sub-start/sub-end as mpv reports them, in the subtitle's own
  // times (see subToPlaybackTime).
  subStartSec?: number;
  subEndSec?: number;
  subTiming?: () => SubTiming;
  // Exact stretch to cut, in playback time, instead of the subtitle line
  // (a recording made with the immersion hotkeys).
  audioRange?: { start: number; end: number; pad: number };
  mpvEngine: boolean;
  // Final AI explanation text ("" when unavailable); may generate it first.
  aiExplanation?: () => Promise<string>;
  // Text the user selected inside the popup when adding the note.
  popupSelection?: string;
  // Added from the AI explanation's own button: "Definition (selected
  // dictionary)" holds the explanation instead of the entry's definitions.
  definitionFromAi?: boolean;
  // Current playback position override (for deterministic testing).
  playbackPositionSec?: number;
};

export function furiganaAnki(term: DictTerm): string {
  if (!term.furigana?.length)
    return term.reading && term.reading !== term.headword
      ? `${term.headword}[${term.reading}]`
      : term.headword;
  return term.furigana
    .map(([text, rt]) => (rt && rt !== text ? ` ${text}[${rt}]` : text))
    .join("")
    .trim();
}

function markedSentence(ctx: MiningContext, cloze: boolean): string {
  const s = ctx.sentence;
  const a = Math.max(0, Math.min(s.length, ctx.matchStart));
  const b = Math.max(a, Math.min(s.length, ctx.matchStart + ctx.matchLength));
  const word = escapeHtml(s.slice(a, b));
  const mid = cloze ? `{{c1::${word}}}` : `<b>${word}</b>`;
  return escapeHtml(s.slice(0, a)) + mid + escapeHtml(s.slice(b));
}

export function stamp(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function storeMedia(
  settings: Settings,
  filename: string,
  base64: string,
): Promise<string> {
  return ankiInvoke<string>(settings, "storeMediaFile", { filename, data: base64 });
}

export function dataUrlBase64(url: string): string {
  const i = url.indexOf(",");
  return i >= 0 ? url.slice(i + 1) : url;
}

export const SCREENSHOT_AT_SEC_THRESHOLD_SEC = 0.5;

/** Picks a timestamp screenshot target (`atSec`) when the mined speech range
 *  differs from the live playhead by more than 0.5 s; returns undefined when
 *  the live video frame is already within the spoken line. */
export function resolveScreenshotAtSec(
  range: { start: number | null; end: number | null },
  currentPlaybackSec: number | null | undefined,
): number | undefined {
  if (
    range.start == null ||
    !Number.isFinite(range.start) ||
    currentPlaybackSec == null ||
    !Number.isFinite(currentPlaybackSec)
  ) {
    return undefined;
  }
  const start = Math.max(0, range.start);
  const end =
    range.end != null && Number.isFinite(range.end) && range.end > start ? range.end : start;
  if (
    currentPlaybackSec >= start - SCREENSHOT_AT_SEC_THRESHOLD_SEC &&
    currentPlaybackSec <= end + SCREENSHOT_AT_SEC_THRESHOLD_SEC
  ) {
    return undefined;
  }
  return Math.max(0, (start + end) / 2);
}

/** Captures an Anki screenshot data URL, seeking a helper mpv to the spoken
 *  line's midpoint when mining a past line, with fallback to the live frame. */
export async function captureAnkiScreenshot(
  range: { start: number | null; end: number | null },
  warn: (m: string) => void,
  currentPlaybackSec: number | null | undefined = getPlaybackPosition(),
): Promise<string> {
  const atSec = resolveScreenshotAtSec(range, currentPlaybackSec);
  if (atSec !== undefined) {
    try {
      return await invoke<string>("mpv_screenshot_data_url", { atSec });
    } catch {
      warn("Timestamp screenshot failed; used current frame instead");
    }
  }
  return invoke<string>("mpv_screenshot_data_url");
}

// mpv's sub-start/sub-end leave sub-delay and the frame-rate correction out,
// so a cut from them would miss the line. null lets the native side read the
// line itself.
function linePlaybackTime(
  settings: Settings,
  ctx: MiningContext,
): { start: number | null; end: number | null; pad: number } {
  if (ctx.audioRange) return ctx.audioRange;
  const timing = ctx.subTiming?.() ?? { subDelaySec: 0 };
  return {
    start: ctx.subStartSec != null ? subToPlaybackTime(ctx.subStartSec, timing) : null,
    end: ctx.subEndSec != null ? subToPlaybackTime(ctx.subEndSec, timing) : null,
    pad: settings.ankiAudioPadSec,
  };
}

async function aiExplanationField(ctx: MiningContext, warn: (m: string) => void): Promise<string> {
  if (!ctx.aiExplanation) {
    warn("AI explanation is off or has no key");
    return "";
  }
  const text = await ctx.aiExplanation();
  if (!text) warn("AI explanation failed");
  return aiTextToHtml(text);
}

async function fieldValue(
  settings: Settings,
  src: AnkiFieldSource,
  ctx: MiningContext,
  warn: (m: string) => void,
): Promise<string> {
  const t = ctx.term;
  // A word no dictionary knows (shown for the AI explanation) has no
  // definitions, so its definition fields take the explanation instead.
  const definitions = (firstOnly: boolean) =>
    t.synthetic ? aiExplanationField(ctx, warn) : termGlossaryHtml(t, firstOnly);
  switch (src) {
    case "expression":
      return escapeHtml(t.headword);
    case "reading":
      return escapeHtml(t.reading || t.headword);
    case "furigana":
      return escapeHtml(furiganaAnki(t));
    case "glossary":
      return definitions(false);
    case "glossary-first":
      return definitions(true);
    case "sentence-plain":
      return escapeHtml(ctx.sentence);
    case "sentence":
      return markedSentence(ctx, false);
    case "sentence-cloze":
      return markedSentence(ctx, true);
    case "frequency":
      return escapeHtml(t.frequencies.map((f) => `${f.dictionaryName}: ${f.value}`).join(", "));
    case "pitch":
      return escapeHtml(
        t.pitchAccents
          .flatMap((p) => p.pitches.map((x) => `[${x.position}]`))
          .filter((v, i, a) => a.indexOf(v) === i)
          .join(" "),
      );
    case "title":
      return escapeHtml(ctx.title);
    case "glossary-selected":
      return ctx.definitionFromAi ? aiExplanationField(ctx, warn) : definitions(false);
    case "ai-explanation":
      return aiExplanationField(ctx, warn);
    case "popup-selection":
      return ctx.popupSelection
        ? escapeHtml(ctx.popupSelection).replace(/\r?\n/g, "<br>")
        : definitions(true);
    case "picture": {
      if (!ctx.mpvEngine) {
        warn("Screenshot needs the mpv player");
        return "";
      }
      const line = linePlaybackTime(settings, ctx);
      const url = await captureAnkiScreenshot(line, warn, ctx.playbackPositionSec);
      const name = await storeMedia(settings, `harbor_${stamp()}.jpg`, dataUrlBase64(url));
      return `<img src="${escapeHtml(name)}">`;
    }
    case "clip": {
      const line = linePlaybackTime(settings, ctx);
      if (!ctx.mpvEngine) {
        warn("Animated clips need the mpv player");
        return "";
      }
      const clip = await invoke<{ dataBase64: string; ext: string; format: string }>(
        "mpv_sentence_clip",
        {
          start: line.start,
          end: line.end,
          padBefore: line.pad,
          padAfter: line.pad,
          format: settings.ankiClipFormat || "avif",
          width: settings.ankiClipWidth || 480,
          fps: settings.ankiClipFps || 12,
        },
      );
      if (clip.format !== (settings.ankiClipFormat || "avif"))
        warn(`Clip saved as ${clip.format.toUpperCase()} (no ${settings.ankiClipFormat} encoder)`);
      const name = await storeMedia(
        settings,
        `harbor_clip_${stamp()}.${clip.ext}`,
        clip.dataBase64,
      );
      return `<img src="${escapeHtml(name)}">`;
    }
    case "sentence-audio": {
      const line = linePlaybackTime(settings, ctx);
      if (!ctx.mpvEngine) {
        warn("Sentence audio needs the mpv player");
        return "";
      }
      const clip = await invoke<{ dataBase64: string; ext: string }>("mpv_sentence_audio", {
        start: line.start,
        end: line.end,
        padBefore: line.pad,
        padAfter: line.pad,
      });
      const name = await storeMedia(settings, `harbor_${stamp()}.${clip.ext}`, clip.dataBase64);
      return `[sound:${name}]`;
    }
    case "word-audio": {
      const audio = await firstWordAudio(settings, t.headword, t.reading);
      if (!audio) return "";
      const name = await storeMedia(
        settings,
        `harbor_word_${stamp()}.${audio.ext}`,
        audio.dataBase64,
      );
      return `[sound:${name}]`;
    }
    default:
      return "";
  }
}

const MEDIA_SOURCES = new Set<AnkiFieldSource>(["picture", "clip", "sentence-audio", "word-audio"]);

export type AddNoteResult = { noteId: number; warnings: string[] };

// Sources cheap and stable enough to identify a note by its first field.
const DUPLICATE_KEY_SOURCES = new Set<AnkiFieldSource>([
  "expression",
  "reading",
  "furigana",
  "glossary",
  "glossary-first",
  "sentence",
  "sentence-plain",
  "sentence-cloze",
  "title",
]);

const modelFieldsCache = new Map<string, Promise<string[]>>();

function cachedModelFields(settings: Settings, model: string): Promise<string[]> {
  const key = `${settings.ankiUrl}\u0000${model}`;
  let p = modelFieldsCache.get(key);
  if (!p) {
    p = ankiModelFields(settings, model).catch((e) => {
      modelFieldsCache.delete(key);
      throw e;
    });
    modelFieldsCache.set(key, p);
  }
  return p;
}

// Anki search text inside double quotes: escape quotes, backslashes and the
// `*` / `_` wildcards.
function ankiSearchText(value: string): string {
  return value.replace(/[\\"*_]/g, (c) => `\\${c}`);
}

/** Notes in any deck and of any note type with a field that is exactly the
 *  word, such as cards added by Yomitan or by hand. */
export function findWordNotesEverywhere(settings: Settings, term: DictTerm): Promise<number[]> {
  const word = term.headword.trim();
  if (!word) return Promise.resolve([]);
  return ankiInvoke<number[]>(settings, "findNotes", { query: `"*:${ankiSearchText(word)}"` });
}

/** Notes in the mining deck whose first field matches what this lookup would
 *  put there, the way Anki itself detects duplicates. [] when Anki is not
 *  reachable or the first field is not a text field. */
export async function findDuplicateNotes(
  settings: Settings,
  ctx: MiningContext,
): Promise<number[]> {
  if (!settings.ankiDeck || !settings.ankiModel) return [];
  const fields = await cachedModelFields(settings, settings.ankiModel);
  const first = fields[0];
  const src = first ? settings.ankiFieldMap?.[first] : undefined;
  if (!first || !src || !DUPLICATE_KEY_SOURCES.has(src)) return [];
  const value = await fieldValue(settings, src, ctx, () => {});
  if (!value.trim()) return [];
  const query = `"deck:${ankiSearchText(settings.ankiDeck)}" "note:${ankiSearchText(settings.ankiModel)}" "${ankiSearchText(first)}:${ankiSearchText(value)}"`;
  return ankiInvoke<number[]>(settings, "findNotes", { query });
}

/** Opens Anki's card browser on the given notes. */
export function openNotesInAnki(settings: Settings, noteIds: number[]): Promise<unknown> {
  return ankiInvoke(settings, "guiBrowse", { query: `nid:${noteIds.join(",")}` });
}

/** Every mapped field for this lookup, media included, without adding a
 *  note. Used to fill an existing card. */
export async function noteFieldsFromLookup(
  settings: Settings,
  ctx: MiningContext,
): Promise<{ fields: Record<string, string>; warnings: string[] }> {
  const warnings: string[] = [];
  const entries = Object.entries(settings.ankiFieldMap || {}).filter(([, src]) => !!src);
  const resolved = await Promise.all(
    entries.map(async ([field, src]) => {
      try {
        return [field, await fieldValue(settings, src, ctx, (m) => warnings.push(m))] as const;
      } catch (e) {
        warnings.push(`${field}: ${String(e)}`);
        return [field, ""] as const;
      }
    }),
  );
  return { fields: Object.fromEntries(resolved), warnings };
}

export async function addNoteFromLookup(
  settings: Settings,
  ctx: MiningContext,
): Promise<AddNoteResult> {
  if (!settings.ankiDeck || !settings.ankiModel)
    throw new Error("Pick an Anki deck and note type in Settings → Dictionary & Anki");
  const map = settings.ankiFieldMap || {};
  const entries = Object.entries(map).filter(([, src]) => !!src);
  if (!entries.length)
    throw new Error("Map at least one Anki field in Settings → Dictionary & Anki");

  const tags = settings.ankiTags.split(/[\s,]+/).filter(Boolean);
  const options = { allowDuplicate: settings.ankiAllowDuplicates, duplicateScope: "deck" };

  const warnings: string[] = [];
  const resolve = async (field: string, src: AnkiFieldSource) => {
    try {
      return [field, await fieldValue(settings, src, ctx, (m) => warnings.push(m))] as const;
    } catch (e) {
      warnings.push(`${field}: ${String(e)}`);
      return [field, ""] as const;
    }
  };
  const fields: Record<string, string> = Object.fromEntries(
    await Promise.all(
      entries.filter(([, src]) => !MEDIA_SOURCES.has(src)).map(([f, src]) => resolve(f, src)),
    ),
  );

  // Check for duplicates before capturing media so no media is left orphaned.
  if (!settings.ankiAllowDuplicates) {
    const [ok] = await ankiInvoke<boolean[]>(settings, "canAddNotes", {
      notes: [
        { deckName: settings.ankiDeck, modelName: settings.ankiModel, fields, tags, options },
      ],
    });
    if (!ok) throw new Error("Already in your deck (duplicate)");
  }

  for (const [field, value] of await Promise.all(
    entries.filter(([, src]) => MEDIA_SOURCES.has(src)).map(([f, src]) => resolve(f, src)),
  )) {
    fields[field] = value;
  }
  const noteId = await ankiInvoke<number>(settings, "addNote", {
    note: { deckName: settings.ankiDeck, modelName: settings.ankiModel, fields, tags, options },
  });
  return { noteId, warnings };
}
