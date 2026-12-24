#!/usr/bin/env python3
"""
align_subtitles.py — Convert narration text or word_timings JSON into 2–3 word
DualFontSubtitle segments with automatic Indonesian emotion keyword highlighting.

Usage:
  python scripts/align_subtitles.py --text "Di kedai kecil senyummu paling hangat dulu" --start-frame 0 --duration-frames 150
  python scripts/align_subtitles.py --timings tmp_vo/words.json --fps 30 --out episodes/eps-01/subtitles.json
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

# Indonesian emotional/visual keywords prioritized for golden serif italic (#f8cf4e)
EMOTION_KEYWORDS = {
    "hujan", "retak", "malam", "hangat", "dingin", "sunyi", "sepi", "hilang",
    "senyum", "senyummu", "air", "mata", "tangis", "menangis", "luka", "sakit",
    "rindu", "kenangan", "janji", "akhir", "awal", "kota", "bukit", "kedai",
    "kecil", "jauh", "dekat", "paling", "dulu", "kini", "sendiri", "diam",
    "diam-diam", "pulang", "pergi", "tunggu", "menunggu", "radio", "suara",
    "cahaya", "gelap", "bintang", "bulan", "pintu", "langkah", "waktu", "tahun",
    "dua", "hati", "sesak", "pecah", "meledak", "tenang", "takut", "harap",
    "harapan", "rahasia", "terakhir", "jalur", "stasiun", "jembatan",
}

DEFAULT_MAX_WORDS = 3
DEFAULT_FPS = 30


def normalize_word(word: str) -> str:
    return re.sub(r"[^a-z0-9\u00c0-\u024f-]", "", word.lower())


def pick_highlight_word(chunk: list[str]) -> list[str]:
    """Select at most 1 emotionally resonant word per 2–3 word segment."""
    for token in chunk:
        if normalize_word(token) in EMOTION_KEYWORDS:
            return [normalize_word(token)]
    # Fallback: highlight the final content word (skip ultra-short connectors)
    for token in reversed(chunk):
        norm = normalize_word(token)
        if len(norm) >= 4:
            return [norm]
    if chunk:
        return [normalize_word(chunk[-1])]
    return []


def chunk_items(items: list[Any], min_words: int = 2, max_words: int = DEFAULT_MAX_WORDS) -> list[list[Any]]:
    """Split a flat token/word-timing list into balanced 2–3 word subtitle chunks."""
    chunks: list[list[Any]] = []
    i = 0
    total = len(items)
    while i < total:
        remaining = total - i
        if remaining == 4 and max_words >= 3:
            # Split 4 cleanly as 2 + 2 rather than 3 + 1
            take = 2
        elif remaining <= max_words:
            take = remaining
        else:
            take = max_words
        if take < min_words and chunks and len(chunks[-1]) < max_words:
            chunks[-1].extend(items[i : i + take])
        else:
            chunks.append(items[i : i + take])
        i += take
    return chunks


def align_from_word_timings(
    word_timings: list[dict[str, Any]],
    fps: int = DEFAULT_FPS,
    offset_frame: int = 0,
) -> list[dict[str, Any]]:
    """Build DualFontSubtitle segments from [{word, start, end}] timestamps in seconds."""
    valid = [w for w in word_timings if str(w.get("word", "")).strip()]
    segments: list[dict[str, Any]] = []
    for chunk in chunk_items(valid):
        words = [str(w["word"]).strip() for w in chunk]
        start_s = float(chunk[0].get("start", 0.0))
        end_s = float(chunk[-1].get("end", start_s + 0.5))
        start_frame = max(0, int(round(start_s * fps)) - offset_frame)
        end_frame = max(start_frame + 6, int(round(end_s * fps)) - offset_frame)
        segments.append(
            {
                "startFrame": start_frame,
                "endFrame": end_frame,
                "text": " ".join(words),
                "highlightWords": pick_highlight_word(words),
            }
        )
    return segments


def estimate_from_text(
    text: str,
    start_frame: int = 0,
    duration_frames: int = 120,
) -> list[dict[str, Any]]:
    """Estimate evenly spaced 2–3 word segments weighted by character length."""
    words = [w for w in text.split() if w.strip()]
    if not words:
        return []
    chunks = chunk_items(words)
    weights = [max(1, sum(len(w) for w in ch)) for ch in chunks]
    total_weight = sum(weights)

    segments: list[dict[str, Any]] = []
    cursor = float(start_frame)
    end_limit = float(start_frame + max(1, duration_frames))
    for idx, (chunk, weight) in enumerate(zip(chunks, weights)):
        seg_len = (weight / total_weight) * duration_frames
        seg_start = int(round(cursor))
        seg_end = int(round(end_limit if idx == len(chunks) - 1 else cursor + seg_len))
        if seg_end <= seg_start:
            seg_end = seg_start + 1
        segments.append(
            {
                "startFrame": seg_start,
                "endFrame": seg_end,
                "text": " ".join(chunk),
                "highlightWords": pick_highlight_word(chunk),
            }
        )
        cursor += seg_len
    return segments


def main() -> None:
    parser = argparse.ArgumentParser(description="Align subtitles for DualFontSubtitle.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--text", type=str, help="Plain narration text to estimate timing for.")
    group.add_argument("--timings", type=Path, help="JSON file with [{word, start, end}] timings.")
    parser.add_argument("--fps", type=int, default=DEFAULT_FPS)
    parser.add_argument("--start-frame", type=int, default=0)
    parser.add_argument("--duration-frames", type=int, default=120)
    parser.add_argument("--offset-frame", type=int, default=0)
    parser.add_argument("--out", type=Path, help="Optional output JSON path.")
    args = parser.parse_args()

    if args.timings is not None:
        raw = json.loads(args.timings.read_text(encoding="utf-8"))
        words_data = raw["words"] if isinstance(raw, dict) and "words" in raw else raw
        segments = align_from_word_timings(words_data, fps=args.fps, offset_frame=args.offset_frame)
    else:
        segments = estimate_from_text(
            args.text,
            start_frame=args.start_frame,
            duration_frames=args.duration_frames,
        )

    payload = json.dumps(segments, indent=2, ensure_ascii=False)
    if args.out is not None:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(payload + "\n", encoding="utf-8")
        print(f"Wrote {len(segments)} subtitle segments -> {args.out}")
    else:
        print(payload)


if __name__ == "__main__":
    main()
