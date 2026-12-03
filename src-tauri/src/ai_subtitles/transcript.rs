use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashSet;

const MAX_ITEMS: usize = 100_000;
const MAX_TIMESTAMP_SECONDS: f64 = 172_800.0; // 48 hours
const MAX_TEXT_CHARS: usize = 20_000;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimedEntry {
    pub start: f64,
    pub end: f64,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NormalizedTranscript {
    pub text: String,
    pub language: Option<String>,
    pub segments: Vec<TimedEntry>,
    pub words: Vec<TimedEntry>,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MergedTranscript {
    pub text: String,
    pub language: Option<String>,
    pub segments: Vec<TimedEntry>,
    pub words: Vec<TimedEntry>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub word_fallbacks: Option<Vec<TimedEntry>>,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChunkTranscriptPart {
    pub offset: f64,
    pub duration: f64,
    pub transcript: NormalizedTranscript,
}

fn clean_text(raw: &str) -> String {
    let normalized = raw.replace('\r', "");
    let mut out = String::with_capacity(normalized.len());
    for line in normalized.split('\n') {
        let trimmed_line = line.trim();
        if trimmed_line.is_empty() {
            continue;
        }
        if !out.is_empty() {
            out.push('\n');
        }
        out.push_str(trimmed_line);
    }
    out.trim().to_string()
}

fn round_millis(seconds: f64) -> f64 {
    (seconds * 1000.0).round() / 1000.0
}

#[derive(Debug, Clone)]
struct RawEntry {
    start: Option<f64>,
    end: Option<f64>,
    end_invalid_type: bool,
    text: Option<String>,
}

fn extract_raw_entry(item: &Value) -> RawEntry {
    let obj = match item.as_object() {
        Some(map) => map,
        None => {
            return RawEntry {
                start: None,
                end: None,
                end_invalid_type: false,
                text: None,
            }
        }
    };

    let text = obj
        .get("text")
        .and_then(Value::as_str)
        .or_else(|| obj.get("word").and_then(Value::as_str))
        .map(str::to_string);

    if let Some(ts) = obj.get("timestamp").and_then(Value::as_array) {
        if ts.len() == 2 {
            let start = ts[0].as_f64();
            let end_val = &ts[1];
            let end = end_val.as_f64();
            let end_invalid_type = !end_val.is_null() && end.is_none();
            return RawEntry {
                start,
                end,
                end_invalid_type,
                text,
            };
        }
    }

    let start = obj.get("start").and_then(Value::as_f64);
    let end_val = obj.get("end");
    let end = end_val.and_then(Value::as_f64);
    let end_invalid_type = matches!(end_val, Some(v) if !v.is_null() && v.as_f64().is_none());

    RawEntry {
        start,
        end,
        end_invalid_type,
        text,
    }
}

fn repair_words(items: Vec<RawEntry>) -> Vec<RawEntry> {
    let mut repaired_count = 0usize;
    let len = items.len();
    let mut repaired = Vec::with_capacity(len);
    for idx in 0..len {
        let entry = &items[idx];
        let Some(start) = entry.start.filter(|v| v.is_finite()) else {
            repaired.push(entry.clone());
            continue;
        };
        if let Some(end) = entry.end {
            if end.is_finite() && end > start {
                repaired.push(entry.clone());
                continue;
            }
        }
        if entry.end_invalid_type {
            repaired.push(entry.clone());
            continue;
        }
        repaired_count += 1;
        let next_start = items
            .get(idx + 1)
            .and_then(|next| next.start)
            .filter(|v| v.is_finite());
        let fixed_end = match next_start {
            Some(next) if next > start + 0.01 => next.min(start + 0.5),
            _ => start + 0.2,
        };
        repaired.push(RawEntry {
            start: Some(start),
            end: Some(fixed_end),
            end_invalid_type: false,
            text: entry.text.clone(),
        });
    }
    if repaired_count * 10 <= len {
        repaired
    } else {
        items
    }
}

fn clean_entries(items: &[RawEntry]) -> Result<Vec<TimedEntry>, String> {
    if items.len() > MAX_ITEMS {
        return Err("Too many subtitle entries.".to_string());
    }
    let mut out = Vec::with_capacity(items.len());
    for (idx, item) in items.iter().enumerate() {
        let n = idx + 1;
        let (Some(start), Some(end), Some(raw_text)) = (item.start, item.end, item.text.as_deref())
        else {
            return Err(format!(
                "Subtitle entry {n}: provider did not supply numeric timestamps and text"
            ));
        };
        if !start.is_finite() || !end.is_finite() {
            return Err(format!(
                "Subtitle entry {n}: start and end must be finite numbers in seconds"
            ));
        }
        if start < 0.0 {
            return Err(format!("Subtitle entry {n}: start must not be negative"));
        }
        if end <= start {
            return Err(format!("Subtitle entry {n}: end must be greater than start"));
        }
        if end > MAX_TIMESTAMP_SECONDS {
            return Err(format!(
                "Subtitle entry {n}: end exceeds the 48-hour limit; timestamps must be in seconds"
            ));
        }
        let start = round_millis(start);
        let end = round_millis(end);
        if end <= start {
            return Err(format!(
                "Subtitle entry {n}: duration is below one millisecond after rounding"
            ));
        }
        let text = clean_text(raw_text);
        let char_count = text.chars().count();
        if char_count == 0 || char_count > MAX_TEXT_CHARS {
            return Err(format!(
                "Subtitle entry {n}: subtitle text must contain 1 to {MAX_TEXT_CHARS} characters"
            ));
        }
        out.push(TimedEntry { start, end, text });
    }

    out.sort_by(|a, b| {
        a.start
            .total_cmp(&b.start)
            .then_with(|| a.end.total_cmp(&b.end))
    });

    let mut seen = HashSet::with_capacity(out.len());
    out.retain(|item| seen.insert(format!("{}|{}|{}", item.start, item.end, item.text)));
    Ok(out)
}

fn parse_array_field(items: &Value, is_words: bool) -> Result<Vec<TimedEntry>, String> {
    let arr = items
        .as_array()
        .ok_or_else(|| "expected an array".to_string())?;
    if arr.len() > MAX_ITEMS {
        return Err("too many subtitle entries".to_string());
    }
    let mut raw: Vec<RawEntry> = arr
        .iter()
        .map(extract_raw_entry)
        .filter(|entry| match entry.text.as_deref() {
            Some(t) => !t.trim().is_empty(),
            None => true,
        })
        .collect();
    if is_words {
        raw = repair_words(raw);
    }
    clean_entries(&raw)
}

pub fn parse_chat_transcript(response: &Value) -> Result<Value, String> {
    let choice = response
        .get("choices")
        .and_then(Value::as_array)
        .and_then(|arr| arr.first())
        .ok_or_else(|| "The chat model did not return a transcription choice.".to_string())?;

    if choice.get("finish_reason").and_then(Value::as_str) == Some("length") {
        return Err(
            "Chat transcription was truncated by max tokens. Use a shorter audio clip.".to_string(),
        );
    }

    let message = choice
        .get("message")
        .and_then(Value::as_object)
        .ok_or_else(|| "The chat model did not return a transcription message.".to_string())?;

    if let Some(refusal) = message.get("refusal") {
        if !refusal.is_null() && refusal.as_str().map(|s| !s.trim().is_empty()).unwrap_or(true) {
            return Err("The chat model refused to transcribe this audio.".to_string());
        }
    }

    let text = match message.get("content") {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Array(parts)) => parts
            .iter()
            .filter_map(|part| {
                let obj = part.as_object()?;
                if obj.get("type").and_then(Value::as_str) == Some("text") {
                    obj.get("text").and_then(Value::as_str)
                } else {
                    None
                }
            })
            .collect::<Vec<_>>()
            .join("\n"),
        _ => String::new(),
    };

    let trimmed = text.trim();
    if trimmed.is_empty() {
        return Err("The chat model returned an empty transcription.".to_string());
    }

    let unwrapped = strip_markdown_json_fence(trimmed);
    let parsed: Value = match serde_json::from_str::<Value>(unwrapped) {
        Ok(val) if val.is_object() => val,
        _ => {
            return Err("The chat model returned plain text without valid JSON timestamps. Choose a timestamp-capable model.".to_string());
        }
    };

    for key in ["segments", "words"] {
        if let Some(field) = parsed.get(key) {
            if !field.is_null() && !field.is_array() {
                return Err(format!(
                    "The chat model returned an invalid \"{key}\" timestamp field."
                ));
            }
        }
    }

    Ok(parsed)
}

fn strip_markdown_json_fence(input: &str) -> &str {
    let trimmed = input.trim();
    if !trimmed.starts_with("```") || !trimmed.ends_with("```") {
        return trimmed;
    }
    let after_open = trimmed.trim_start_matches("```");
    let body = if let Some(rest) = after_open.strip_prefix("json") {
        rest
    } else if let Some(rest) = after_open.strip_prefix("JSON") {
        rest
    } else {
        after_open
    };
    body.strip_suffix("```").unwrap_or(body).trim()
}

pub fn normalize_transcript(response: &Value) -> Result<NormalizedTranscript, String> {
    let obj = response
        .as_object()
        .ok_or_else(|| "Provider returned an invalid transcription object.".to_string())?;

    let mut text = obj
        .get("text")
        .and_then(Value::as_str)
        .unwrap_or("")
        .trim()
        .to_string();
    let language = obj
        .get("language")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string);

    let mut segments = Vec::new();
    let mut words = Vec::new();
    let mut warnings = Vec::new();
    let mut errors: Vec<(&str, String)> = Vec::new();

    if let Some(raw_words) = obj.get("words").filter(|v| !v.is_null()) {
        match parse_array_field(raw_words, true) {
            Ok(parsed) => words = parsed,
            Err(err) => errors.push(("words", err)),
        }
    }

    if let Some(raw_segments) = obj.get("segments").filter(|v| !v.is_null()) {
        match parse_array_field(raw_segments, false) {
            Ok(parsed) => segments = parsed,
            Err(err) => errors.push(("segments", err)),
        }

        // Some OpenAI/DeepInfra responses nest word timings inside each segment.
        if words.is_empty() {
            if let Some(seg_arr) = raw_segments.as_array() {
                let mut nested_words = Vec::new();
                for seg in seg_arr {
                    if let Some(seg_words) = seg.get("words").and_then(Value::as_array) {
                        nested_words.extend(seg_words.iter().cloned());
                    }
                }
                if !nested_words.is_empty() {
                    if let Ok(parsed) = parse_array_field(&Value::Array(nested_words), true) {
                        words = parsed;
                    }
                }
            }
        }
    } else if let Some(raw_chunks) = obj.get("chunks").filter(|v| !v.is_null()) {
        // DeepInfra ASR models can return `chunks: [{ text, timestamp: [start, end] }]`.
        match parse_array_field(raw_chunks, false) {
            Ok(parsed) => segments = parsed,
            Err(err) => errors.push(("chunks", err)),
        }
    }

    if segments.is_empty() && words.is_empty() {
        if !errors.is_empty() {
            let detail = errors
                .iter()
                .map(|(k, msg)| format!("{k}: {msg}"))
                .collect::<Vec<_>>()
                .join("; ");
            return Err(format!(
                "Invalid provider timestamps ({detail}). Use a model/endpoint returning real timestamps (for example Audio Transcriptions with verbose_json)."
            ));
        }
        return Err("Provider returned text without real timestamps. Synchronized subtitles require a model and response format that include timestamps.".to_string());
    }

    for (key, _) in &errors {
        if *key == "words" {
            warnings.push(
                "Invalid word timestamps; falling back to segment timestamps returned by the provider."
                    .to_string(),
            );
        } else {
            warnings.push(
                "Invalid segment timestamps; falling back to word timestamps returned by the provider."
                    .to_string(),
            );
        }
    }

    if text.is_empty() {
        text = if !segments.is_empty() {
            segments
                .iter()
                .map(|s| s.text.as_str())
                .collect::<Vec<_>>()
                .join(" ")
        } else {
            words
                .iter()
                .map(|w| w.text.as_str())
                .collect::<Vec<_>>()
                .join(" ")
        };
    }

    Ok(NormalizedTranscript {
        text,
        language,
        segments,
        words,
        warnings,
    })
}

pub fn clean_timed_entries(items: &[TimedEntry]) -> Result<Vec<TimedEntry>, String> {
    let raw: Vec<RawEntry> = items
        .iter()
        .map(|item| RawEntry {
            start: Some(item.start),
            end: Some(item.end),
            end_invalid_type: false,
            text: Some(item.text.clone()),
        })
        .collect();
    clean_entries(&raw)
}

pub fn merge_chunks(parts: &[ChunkTranscriptPart]) -> Result<MergedTranscript, String> {
    let mut ordered: Vec<&ChunkTranscriptPart> = parts.iter().collect();
    ordered.sort_by(|a, b| a.offset.total_cmp(&b.offset));

    let mut words: Vec<TimedEntry> = Vec::new();
    let mut segments: Vec<TimedEntry> = Vec::new();
    let mut word_fallbacks: Vec<TimedEntry> = Vec::new();
    let mut text = String::new();
    let mut language: Option<String> = None;
    let mut warnings: Vec<String> = Vec::new();
    let mut seen_warnings: HashSet<String> = HashSet::new();
    let mut cutoff = 0.0f64;

    for (i, part) in ordered.iter().enumerate() {
        let offset = part.offset;
        let duration = part.duration;
        let transcript = &part.transcript;
        let right = if i + 1 < ordered.len() {
            let next_offset = ordered[i + 1].offset;
            if next_offset < offset + duration {
                (offset + duration + next_offset) / 2.0
            } else {
                // Non-adjacent runs (e.g. Phase 2 backfill + Phase 1 priority): keep each run intact.
                offset + duration
            }
        } else {
            f64::INFINITY
        };

        for is_words in [true, false] {
            let items: &[TimedEntry] = if is_words {
                &transcript.words
            } else if transcript.segments.is_empty() {
                &transcript.words
            } else {
                &transcript.segments
            };
            let target = if is_words { &mut words } else { &mut segments };

            for item in items {
                let start = offset + item.start;
                let end = (offset + item.end).min(offset + duration);
                let midpoint = (start + end) / 2.0;
                // Midpoint ownership avoids repeated words in the 1.5s chunk overlap.
                if midpoint < cutoff || midpoint >= right || end <= start {
                    continue;
                }
                if let Some(prev) = target.last() {
                    if prev.text.to_lowercase() == item.text.to_lowercase() && start < prev.end {
                        continue;
                    }
                }
                let shifted = TimedEntry {
                    start,
                    end,
                    text: item.text.clone(),
                };
                if !is_words && transcript.words.is_empty() {
                    word_fallbacks.push(shifted.clone());
                }
                target.push(shifted);
            }
        }

        cutoff = right;
        if !transcript.text.is_empty() {
            if !text.is_empty() {
                text.push('\n');
            }
            text.push_str(&transcript.text);
        }
        if language.is_none() {
            if let Some(lang) = transcript.language.as_ref().filter(|s| !s.is_empty()) {
                language = Some(lang.clone());
            }
        }
        for w in &transcript.warnings {
            if seen_warnings.insert(w.clone()) {
                warnings.push(w.clone());
            }
        }
    }

    let cleaned_words = clean_timed_entries(&words)?;
    let cleaned_segments = clean_timed_entries(&segments)?;
    let cleaned_fallbacks = if !word_fallbacks.is_empty() && !cleaned_words.is_empty() {
        Some(clean_timed_entries(&word_fallbacks)?)
    } else {
        None
    };

    Ok(MergedTranscript {
        text,
        language,
        segments: cleaned_segments,
        words: cleaned_words,
        word_fallbacks: cleaned_fallbacks,
        warnings,
    })
}
