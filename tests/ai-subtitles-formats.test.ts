import assert from "node:assert/strict";
import test from "node:test";
import {
  ESTIMATED_TIMING_WARNING,
  cleanSegments,
  exportSubtitles,
  formatTranscript,
  limitCue,
  mergeChunks,
  normalizeTranscript,
  repairWords,
} from "../src/lib/ai-subtitles/formats.ts";
import {
  canBreakBetween,
  joinTimedWords,
  splitCueText,
  textSize,
  wrapText,
} from "../src/lib/ai-subtitles/text.ts";

test("repairWords fixes up to 10% unfinished words and rejects above 10%", () => {
  const tenWords = Array.from({ length: 10 }, (_, idx) => ({
    start: idx * 0.5,
    end: idx === 9 ? idx * 0.5 : idx * 0.5 + 0.35,
    word: `w${idx}`,
  }));
  const repaired = repairWords(tenWords);
  assert.equal((repaired[9].end as number) > (repaired[9].start as number), true);

  const mostlyBroken = [
    { start: 0, end: 0.4, word: "Hello" },
    { start: 0.4, end: 0.4, word: "world" },
  ];
  const untouched = repairWords(mostlyBroken);
  assert.equal(untouched[1].end, 0.4);

  const fallback = normalizeTranscript({
    text: "Hello world",
    language: "en",
    segments: [{ start: 0, end: 1.5, text: "Hello world" }],
    words: mostlyBroken,
  });
  assert.equal(fallback.words.length, 0);
  assert.equal(fallback.segments.length, 1);
  assert.equal(fallback.warnings.length, 1);
});

test("mergeChunks stitches 1.5s overlaps by midpoint ownership and deduplicates boundaries", () => {
  const merged = mergeChunks([
    {
      offset: 0,
      duration: 10,
      transcript: {
        text: "First chunk",
        language: "en",
        segments: [
          { start: 0.5, end: 3.0, text: "First" },
          { start: 8.8, end: 9.8, text: "overlap" },
        ],
        words: [
          { start: 0.5, end: 1.0, text: "First" },
          { start: 8.8, end: 9.8, text: "overlap" },
        ],
        warnings: [],
      },
    },
    {
      offset: 8.5,
      duration: 10,
      transcript: {
        text: "Second chunk",
        language: "en",
        segments: [
          { start: 0.3, end: 1.3, text: "Overlap" },
          { start: 2.0, end: 4.0, text: "second" },
        ],
        words: [],
        warnings: ["Word timing missing on part 2"],
      },
    },
  ]);

  assert.equal(merged.words.length, 1);
  assert.equal(merged.words[0].text, "First");
  assert.deepEqual(
    merged.segments.map((s) => s.text),
    ["First", "Overlap", "second"],
  );
  assert.equal(merged.wordFallbacks?.length, 2);
  assert.deepEqual(merged.warnings, ["Word timing missing on part 2"]);
});

test("Unicode/CJK segmentation handles Japanese, Thai, Latin words, punctuation, and emoji", () => {
  assert.equal(textSize("こんにちは世界"), 7);
  assert.equal(textSize("Hello, world!"), 2);
  assert.equal(textSize("Tokyo2026です"), 3); // "Tokyo2026" (1) + "で" + "す"
  assert.equal(textSize("สวัสดี"), 4); // Thai base consonants/clusters (combining marks stay attached)
  assert.equal(textSize("「"), 0);
  assert.equal(canBreakBetween("「", "日本"), false);
  assert.equal(canBreakBetween("日本", "。"), false);
  assert.equal(canBreakBetween("日本", "語"), true);

  // No artificial spaces between CJK words, spaces kept for Latin boundaries
  assert.equal(
    joinTimedWords([{ text: "今日" }, { text: "は" }, { text: "AI" }, { text: "です" }]),
    "今日はAIです",
  );
  assert.equal(
    joinTimedWords([{ text: "Hello" }, { text: "world" }, { text: "!" }]),
    "Hello world !",
  );

  // Emoji ZWJ sequence stays intact when splitting
  const emojiSplit = splitCueText("👨‍👩‍👧‍👦abc", 2);
  assert.deepEqual(emojiSplit, ["👨‍👩‍👧‍👦abc"]);

  // Wrap respects opening/closing punctuation in CJK
  const wrapped = wrapText("「こんにちは」世界です", 4);
  assert.equal(wrapped.includes("\n"), true);
  assert.equal(wrapped.startsWith("「"), true);
});

test("formatTranscript supports all 3 cueBreaks modes, abbreviations, limitCue, and exports SRT/VTT", () => {
  const transcript = {
    text: "Dr. Smith went home. Wait, really?!",
    language: "en",
    segments: [{ start: 0, end: 8, text: "Dr. Smith went home. Wait, really?!" }],
    words: [
      { start: 0.0, end: 0.4, text: "Dr." },
      { start: 0.45, end: 0.9, text: "Smith" },
      { start: 0.95, end: 1.3, text: "went" },
      { start: 1.35, end: 1.8, text: "home." },
      { start: 2.0, end: 2.5, text: "Wait," },
      { start: 3.7, end: 4.5, text: "really?!" },
    ],
    warnings: [],
  };

  // 1. provider mode preserves provider segments
  const providerCues = formatTranscript(transcript, {
    cueBreaks: "provider",
    wordsPerLine: 4,
    maxLineLength: 0,
    wordTimestamps: true,
  });
  assert.equal(providerCues.length, 1);
  assert.equal(providerCues[0].text, "Dr. Smith went home. Wait, really?!");

  // 2. speech mode does NOT break at "Dr." abbreviation, DOES break at "home." and >1s pause
  const speechCues = formatTranscript(transcript, {
    cueBreaks: "speech",
    wordsPerLine: 10,
    maxLineLength: 8,
    wordTimestamps: true,
  });
  assert.equal(speechCues.length, 3);
  assert.equal(speechCues[0].text, "Dr. Smith went home.");
  assert.equal(speechCues[1].text, "Wait,");
  assert.equal(speechCues[2].text, "really?!");

  // 3. words mode splits strictly by wordsPerLine (and on silence gaps > 1s)
  const wordCues = formatTranscript(transcript, {
    cueBreaks: "words",
    wordsPerLine: 2,
    maxLineLength: 0,
    wordTimestamps: true,
  });
  assert.deepEqual(
    wordCues.map((c) => c.text),
    ["Dr. Smith", "went home.", "Wait,", "really?!"],
  );

  const continuousWordCues = formatTranscript(
    {
      ...transcript,
      words: [
        { start: 0.0, end: 0.4, text: "One" },
        { start: 0.45, end: 0.8, text: "two" },
        { start: 0.85, end: 1.2, text: "three" },
        { start: 1.25, end: 1.6, text: "four" },
      ],
    },
    {
      cueBreaks: "words",
      wordsPerLine: 2,
      maxLineLength: 0,
      wordTimestamps: true,
    },
  );
  assert.deepEqual(
    continuousWordCues.map((c) => c.text),
    ["One two", "three four"],
  );

  // limitCue proportional split & warning
  const warnings: string[] = [];
  const limited = limitCue({ start: 0, end: 4, text: "one two three four" }, 2, warnings);
  assert.equal(limited.length, 2);
  assert.equal(limited[0].start, 0);
  assert.equal(limited[1].end, 4);
  assert.equal(warnings[0], ESTIMATED_TIMING_WARNING);

  // Export SRT & VTT escaping -->
  const srt = exportSubtitles([{ start: 1.25, end: 3.5, text: "a --> b" }], "srt");
  assert.match(srt, /^1\n00:00:01,250 --> 00:00:03,500\na → b\n$/);

  const vtt = exportSubtitles([{ start: 1.25, end: 3.5, text: "a --> b" }], "vtt");
  assert.match(vtt, /^WEBVTT\n\n1\n00:00:01\.250 --> 00:00:03\.500\na → b\n$/);

  assert.throws(() => cleanSegments([{ start: 2, end: 1, text: "bad" }]));
});
