import type { AiSubtitlesCueBreaks, AiSubtitlesExportFormat } from "./settings";
import { canBreakBetween, joinTimedWords, splitCueText, textSize, wrapText } from "./text";

export type TimedEntry = {
  start: number;
  end: number;
  text: string;
};

export type RawWordInput = {
  start?: unknown;
  end?: unknown;
  text?: unknown;
  word?: unknown;
};

export type NormalizedTranscript = {
  text: string;
  language?: string | null;
  segments: TimedEntry[];
  words: TimedEntry[];
  warnings: string[];
};

export type MergedTranscript = {
  text: string;
  language?: string | null;
  segments: TimedEntry[];
  words: TimedEntry[];
  wordFallbacks?: TimedEntry[] | null;
  warnings: string[];
};

export type ChunkTranscriptPart = {
  offset: number;
  duration: number;
  transcript: NormalizedTranscript;
};

export type FormatTranscriptOptions = {
  cueBreaks: AiSubtitlesCueBreaks;
  wordsPerLine: number;
  maxLineLength: number;
  wordTimestamps?: boolean;
};

const MAX_ITEMS = 100_000;
const MAX_TIMESTAMP_SECONDS = 172_800; // 48 hours
const MAX_TEXT_CHARS = 20_000;

export const ESTIMATED_TIMING_WARNING =
  "Word timestamps are unavailable for some text. Subtitle boundaries were estimated within the original segment to respect the word limit.";

const SENTENCE_END = /[.!?…。！？]+["'”’»)\]」』）】〉》〕］｝]*$/u;
const CLAUSE_END = /[,;:，、；：]["'”’»)\]」』）】〉》〕］｝]*$/u;
const ABBREVIATION = /^(?:(?:mr|mrs|ms|dr|sr|sra|st|vs|etc|prof|jr|no)\.|(?:\p{L}\.)+)$/iu;

export function cleanSegments(items: ReadonlyArray<RawWordInput>): TimedEntry[] {
  if (!Array.isArray(items) || items.length > MAX_ITEMS) {
    throw new Error("Invalid subtitle segments");
  }
  const seen = new Set<string>();
  return items
    .map((item, index) => {
      const fail = (detail: string): never => {
        throw new Error(`Subtitle entry ${index + 1}: ${detail}`);
      };
      const rawText = item?.text ?? item?.word;
      if (
        typeof item?.start !== "number" ||
        typeof item?.end !== "number" ||
        typeof rawText !== "string"
      ) {
        fail("provider did not supply numeric timestamps and text");
      }
      const startNum = item.start as number;
      const endNum = item.end as number;
      if (!Number.isFinite(startNum) || !Number.isFinite(endNum)) {
        fail("start and end must be finite numbers in seconds");
      }
      if (startNum < 0) {
        fail("start must not be negative");
      }
      if (endNum <= startNum) {
        fail("end must be greater than start");
      }
      if (endNum > MAX_TIMESTAMP_SECONDS) {
        fail("end exceeds the supported 48-hour limit; timestamps must be in seconds");
      }
      const start = Math.round(startNum * 1000) / 1000;
      const end = Math.round(endNum * 1000) / 1000;
      const text = (rawText as string)
        .replace(/\r/g, "")
        .replace(/\n[ \t]*\n+/g, "\n")
        .trim();
      if (end <= start) {
        fail("duration is below one millisecond after rounding");
      }
      if (!text || text.length > MAX_TEXT_CHARS) {
        fail("subtitle text must contain 1 to 20000 characters");
      }
      return { start, end, text };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end)
    .filter((item) => {
      const key = `${item.start}|${item.end}|${item.text}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

export function repairWords(items: ReadonlyArray<RawWordInput>): RawWordInput[] {
  let repaired = 0;
  const result = items.map((item, index) => {
    if (typeof item?.start !== "number" || !Number.isFinite(item.start)) return item;
    if (typeof item.end === "number" && Number.isFinite(item.end) && item.end > item.start) {
      return item;
    }
    if (item.end != null && typeof item.end !== "number") return item;
    repaired += 1;
    const next = items[index + 1]?.start;
    return {
      ...item,
      end:
        typeof next === "number" && Number.isFinite(next) && next > item.start + 0.01
          ? Math.min(next, item.start + 0.5)
          : item.start + 0.2,
    };
  });
  return repaired * 10 <= items.length ? result : [...items];
}

export function normalizeTranscript(response: unknown): NormalizedTranscript {
  if (!response || typeof response !== "object" || Array.isArray(response)) {
    throw new Error("Invalid provider transcription object");
  }
  const obj = response as Record<string, unknown>;
  const result: NormalizedTranscript = {
    words: [],
    segments: [],
    text: typeof obj.text === "string" ? obj.text : "",
    language: typeof obj.language === "string" ? obj.language : "",
    warnings: [],
  };
  const errors: Array<{ key: "words" | "segments"; message: string }> = [];
  for (const key of ["words", "segments"] as const) {
    const items = obj[key];
    if (Array.isArray(items) && items.length > MAX_ITEMS) {
      throw new Error(`Too many subtitle ${key}`);
    }
    try {
      if (items == null) continue;
      if (!Array.isArray(items)) throw new Error("expected an array");
      const nonempty = (items as RawWordInput[]).filter((item) => {
        const text = item?.text ?? item?.word;
        return typeof text !== "string" || text.trim().length > 0;
      });
      result[key] = cleanSegments(key === "words" ? repairWords(nonempty) : nonempty);
    } catch (error) {
      errors.push({
        key,
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
  if (errors.length && !result.words.length && !result.segments.length) {
    throw new Error(
      `Invalid provider timestamps: ${errors.map((error) => `${error.key}: ${error.message}`).join("; ")}. Use a model/endpoint returning timestamped segments (Audio Transcriptions: verbose_json).`,
    );
  }
  for (const { key } of errors) {
    result.warnings.push(
      key === "words"
        ? "Invalid word timestamps; using the segment timestamps returned by the provider."
        : "Invalid segment timestamps; using the word timestamps returned by the provider.",
    );
  }
  return result;
}

export function mergeChunks(parts: ReadonlyArray<ChunkTranscriptPart>): MergedTranscript {
  const ordered = [...parts].sort((a, b) => a.offset - b.offset);
  const words: TimedEntry[] = [];
  const segments: TimedEntry[] = [];
  const wordFallbacks: TimedEntry[] = [];
  let text = "";
  let language = "";
  const warnings: string[] = [];
  let cutoff = 0;

  for (let i = 0; i < ordered.length; i++) {
    const { offset, duration, transcript } = ordered[i];
    const right =
      i + 1 < ordered.length ? (offset + duration + ordered[i + 1].offset) / 2 : Infinity;
    for (const key of ["words", "segments"] as const) {
      const target = key === "words" ? words : segments;
      // Word-only replies still need complete captions when segment mode is selected later.
      const items =
        key === "segments" && !transcript.segments.length ? transcript.words : transcript[key];
      for (const item of items) {
        const start = offset + item.start;
        const end = Math.min(offset + item.end, offset + duration);
        const midpoint = (start + end) / 2;
        // Midpoint ownership avoids repeated words in the chunk overlap.
        if (midpoint < cutoff || midpoint >= right || end <= start) continue;
        const previous = target.at(-1);
        if (
          previous &&
          previous.text.toLocaleLowerCase() === item.text.toLocaleLowerCase() &&
          start < previous.end
        ) {
          continue;
        }
        const shifted: TimedEntry = { start, end, text: item.text };
        target.push(shifted);
        if (key === "segments" && !transcript.words.length) {
          wordFallbacks.push(shifted);
        }
      }
    }
    cutoff = right;
    text += (text ? "\n" : "") + (transcript.text || "");
    if (!language && transcript.language) language = transcript.language;
    if (transcript.warnings?.length) warnings.push(...transcript.warnings);
  }

  const cleanedWords = cleanSegments(words);
  const cleanedSegments = cleanSegments(segments);
  const cleanedFallbacks =
    wordFallbacks.length && cleanedWords.length ? cleanSegments(wordFallbacks) : undefined;

  return {
    words: cleanedWords,
    segments: cleanedSegments,
    ...(cleanedFallbacks ? { wordFallbacks: cleanedFallbacks } : {}),
    text,
    language: language || null,
    warnings: [...new Set(warnings)],
  };
}

export function limitCue(item: TimedEntry, limit: number, warnings: string[]): TimedEntry[] {
  if (textSize(item.text) <= limit) return [item];
  const parts = splitCueText(item.text, limit);
  if (parts.length < 2) return [item];
  // Original segment endpoints remain exact; only internal boundaries are estimated.
  const start = Math.round(item.start * 1000);
  const end = Math.round(item.end * 1000);
  if (end - start < parts.length) {
    throw new Error(
      "The word limit would create subtitles shorter than one millisecond. Increase Words per subtitle cue.",
    );
  }
  if (!warnings.includes(ESTIMATED_TIMING_WARNING)) {
    warnings.push(ESTIMATED_TIMING_WARNING);
  }
  const weights = parts.map(textSize);
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = start;
  let used = 0;
  return parts.map((text, index) => {
    used += weights[index];
    const ratio = total > 0 ? used / total : (index + 1) / parts.length;
    const next =
      index === parts.length - 1
        ? end
        : Math.max(
            cursor + 1,
            Math.min(end - (parts.length - index - 1), start + Math.round((end - start) * ratio)),
          );
    const cue: TimedEntry = { start: cursor / 1000, end: next / 1000, text };
    cursor = next;
    return cue;
  });
}

export function formatTranscript(
  transcript: MergedTranscript,
  options: FormatTranscriptOptions,
  warnings: string[] = [],
): TimedEntry[] {
  if (options.cueBreaks === "provider") {
    const source = transcript.segments.length ? transcript.segments : transcript.words;
    if (!source.length) {
      throw new Error(
        "This model returned text without usable timestamps. Choose a timestamp-capable model.",
      );
    }
    return cleanSegments(source).map((item) => ({
      ...item,
      text: wrapText(item.text, options.maxLineLength),
    }));
  }

  let segments: TimedEntry[];
  const useWords =
    (options.wordTimestamps !== false || !transcript.segments.length) &&
    transcript.words.length > 0;

  if (useWords) {
    segments = [];
    let group: Array<TimedEntry & { isWord?: boolean }> = [];
    let size = 0;
    const flush = () => {
      if (group.length) {
        segments.push({
          start: group[0].start,
          end: group.at(-1)!.end,
          text: joinTimedWords(group),
        });
      }
      group = [];
      size = 0;
    };

    let fallbacks = transcript.wordFallbacks ?? undefined;
    if (fallbacks === undefined) {
      const words = transcript.words;
      let cursor = 0;
      fallbacks = transcript.segments.filter((segment) => {
        while (cursor < words.length && words[cursor].end <= segment.start) cursor += 1;
        return cursor === words.length || words[cursor].start >= segment.end;
      });
    }

    type TimelineItem = TimedEntry & { isWord?: boolean };
    const timeline: TimelineItem[] = [
      ...transcript.words.flatMap((word) =>
        limitCue(word, options.wordsPerLine, warnings).map((part) => ({ ...part, isWord: true })),
      ),
      ...cleanSegments(fallbacks).flatMap((item) =>
        limitCue(item, options.wordsPerLine, warnings),
      ),
    ].sort((a, b) => a.start - b.start || a.end - b.end);

    const speech = options.cueBreaks !== "words";
    const limit = options.wordsPerLine;

    for (const [index, word] of timeline.entries()) {
      if (!word.isWord) {
        flush();
        segments.push({ start: word.start, end: word.end, text: word.text });
        continue;
      }
      const gap = group.length ? word.start - group.at(-1)!.end : 0;
      const weight = textSize(word.text);
      if (
        group.length &&
        canBreakBetween(group.at(-1)!.text, word.text) &&
        (size + weight > limit || gap > 1 || (speech && gap >= 0.35 && size * 2 >= limit))
      ) {
        flush();
      }
      group.push(word);
      size += weight;
      if (!speech) continue;
      const text = joinTimedWords(group);
      const next = timeline[index + 1];
      if (next?.isWord && !canBreakBetween("", next.text)) continue;
      if (
        SENTENCE_END.test(text)
          ? !ABBREVIATION.test(word.text)
          : CLAUSE_END.test(text) && size >= limit * 0.6
      ) {
        flush();
      }
    }
    flush();
  } else {
    segments = transcript.segments.flatMap((item) =>
      limitCue(item, options.wordsPerLine, warnings),
    );
  }

  if (!segments.length) {
    throw new Error(
      "This model returned text without usable timestamps. Choose a timestamp-capable model.",
    );
  }

  return cleanSegments(segments).map((item, index, all) => ({
    ...item,
    end: all[index + 1]
      ? Math.min(item.end, Math.max(item.start + 0.001, all[index + 1].start))
      : item.end,
    text: wrapText(item.text, options.maxLineLength),
  }));
}

export function timestamp(seconds: number, vtt = false): string {
  let ms = Math.round(seconds * 1000);
  const hours = Math.floor(ms / 3_600_000);
  ms %= 3_600_000;
  const minutes = Math.floor(ms / 60_000);
  ms %= 60_000;
  const secs = Math.floor(ms / 1000);
  ms %= 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}${vtt ? "." : ","}${String(ms).padStart(3, "0")}`;
}

export function exportSubtitles(
  segments: ReadonlyArray<TimedEntry>,
  format: AiSubtitlesExportFormat = "srt",
): string {
  const vtt = format === "vtt";
  return (
    (vtt ? "WEBVTT\n\n" : "") +
    cleanSegments(segments)
      .map(
        (item, i) =>
          `${i + 1}\n${timestamp(item.start, vtt)} --> ${timestamp(item.end, vtt)}\n${item.text.replace(/-->/g, "→")}\n`,
      )
      .join("\n")
  );
}
