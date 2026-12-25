#!/usr/bin/env python3
"""
transcribe_vo.py — Local faster-whisper word-level VO transcriber & script aligner.

Uses `faster-whisper` (CPU int8, language="id", word_timestamps=True) with the
episode `naskah.txt` as `initial_prompt`, then aligns exact script spellings
(e.g. "Raka", "Naya", "Jalur Tiga", "24 Desember 2023", "24 Desember 2026")
onto real audio timestamps using difflib sequence matching (with Indonesian
number-to-word expansion for matching accuracy).

Usage:
  python scripts/transcribe_vo.py \
    --audio public/vo/narasi.mp3 \
    --script episodes/eps-01-hujan-dua-tahun/naskah.txt \
    --out episodes/eps-01-hujan-dua-tahun/word_timings.json
"""

from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from pathlib import Path
from typing import Any

KLIP_HEADER_RE = re.compile(r"^Klip\s+(\S+)(?:\s*\(frame\s*(\d+)[–-](\d+)\))?", re.IGNORECASE)

UNITS = [
    "nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan",
]


def _int_to_id_words(n: int) -> list[str]:
    if n < 0:
        return [str(n)]
    if n < 10:
        return [UNITS[n]]
    if n == 10:
        return ["sepuluh"]
    if n == 11:
        return ["sebelas"]
    if n < 20:
        return [UNITS[n - 10], "belas"]
    if n < 100:
        out = [UNITS[n // 10], "puluh"]
        if n % 10:
            out.append(UNITS[n % 10])
        return out
    if n < 200:
        out = ["seratus"]
        if n % 100:
            out.extend(_int_to_id_words(n % 100))
        return out
    if n < 1000:
        out = [UNITS[n // 100], "ratus"]
        if n % 100:
            out.extend(_int_to_id_words(n % 100))
        return out
    if n < 2000:
        out = ["seribu"]
        if n % 1000:
            out.extend(_int_to_id_words(n % 1000))
        return out
    if n < 10000:
        out = [UNITS[n // 1000], "ribu"]
        if n % 1000:
            out.extend(_int_to_id_words(n % 1000))
        return out
    return [str(n)]


def normalize_token(raw: str) -> str:
    return re.sub(r"[^a-z0-9]", "", raw.lower())


def expand_for_match(raw: str) -> list[str]:
    norm = normalize_token(raw)
    if not norm:
        return []
    if norm.isdigit():
        try:
            val = int(norm)
            if 0 <= val <= 9999:
                return _int_to_id_words(val)
        except ValueError:
            pass
    return [norm]


def parse_script_words(script_path: Path) -> list[dict[str, Any]]:
    """Extract spoken narration words (skipping title/header & Klip metadata lines)."""
    lines = script_path.read_text(encoding="utf-8").splitlines()
    entries: list[dict[str, Any]] = []
    current_clip: str | None = None
    in_clips = False

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        m = KLIP_HEADER_RE.match(stripped)
        if m:
            in_clips = True
            current_clip = m.group(1)
            continue
        if not in_clips:
            # Skip Episode title/header lines before first "Klip ..."
            continue
        for token in stripped.split():
            if normalize_token(token):
                entries.append({"word": token, "clip": current_clip})

    # Fallback if a script has no "Klip ..." headers
    if not entries:
        for line in lines:
            for token in line.strip().split():
                if normalize_token(token):
                    entries.append({"word": token, "clip": None})

    return entries


def align_script_to_asr(
    script_entries: list[dict[str, Any]],
    asr_words: list[dict[str, Any]],
    audio_duration: float,
    fps: int,
) -> list[dict[str, Any]]:
    """Map exact naskah.txt words onto ASR word timestamps via difflib."""
    ref_expanded: list[str] = []
    ref_to_script_idx: list[int] = []
    for s_idx, ent in enumerate(script_entries):
        exp = expand_for_match(ent["word"])
        if not exp:
            exp = [normalize_token(ent["word"]) or ent["word"].lower()]
        for tok in exp:
            ref_expanded.append(tok)
            ref_to_script_idx.append(s_idx)

    asr_expanded: list[str] = []
    asr_to_raw_idx: list[int] = []
    for a_idx, aw in enumerate(asr_words):
        exp = expand_for_match(aw["word"])
        if not exp:
            continue
        for tok in exp:
            asr_expanded.append(tok)
            asr_to_raw_idx.append(a_idx)

    sm = difflib.SequenceMatcher(None, ref_expanded, asr_expanded, autojunk=False)
    matched_starts: dict[int, float] = {}
    matched_ends: dict[int, float] = {}
    matched_confs: dict[int, list[float]] = {}

    for block in sm.get_matching_blocks():
        for k in range(block.size):
            r_idx = block.a + k
            a_exp_idx = block.b + k
            s_idx = ref_to_script_idx[r_idx]
            aw = asr_words[asr_to_raw_idx[a_exp_idx]]
            st = float(aw["start"])
            en = float(aw["end"])
            if s_idx not in matched_starts or st < matched_starts[s_idx]:
                matched_starts[s_idx] = st
            if s_idx not in matched_ends or en > matched_ends[s_idx]:
                matched_ends[s_idx] = en
            matched_confs.setdefault(s_idx, []).append(float(aw.get("probability", 1.0)))

    # Also align small "replace" spans where spelling slightly differs (e.g. compound words / ASR typo)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag != "replace":
            continue
        if i2 <= i1 or j2 <= j1:
            continue
        span_start = float(asr_words[asr_to_raw_idx[j1]]["start"])
        span_end = float(asr_words[asr_to_raw_idx[j2 - 1]]["end"])
        s_indices = sorted(set(ref_to_script_idx[i1:i2]))
        unmatched = [si for si in s_indices if si not in matched_starts]
        if unmatched and span_end > span_start:
            step = (span_end - span_start) / len(unmatched)
            for pos, si in enumerate(unmatched):
                matched_starts[si] = span_start + pos * step
                matched_ends[si] = span_start + (pos + 1) * step

    # Interpolate any remaining unmatched script words cleanly between neighbors
    n = len(script_entries)
    results: list[dict[str, Any]] = []
    anchors = sorted(matched_starts.keys())

    def get_times(idx: int) -> tuple[float, float]:
        if idx in matched_starts:
            return matched_starts[idx], max(matched_ends[idx], matched_starts[idx] + 0.04)
        prev_a = max((a for a in anchors if a < idx), default=None)
        next_a = min((a for a in anchors if a > idx), default=None)
        t0 = matched_ends[prev_a] if prev_a is not None else 0.0
        t1 = matched_starts[next_a] if next_a is not None else audio_duration
        if t1 <= t0:
            t1 = t0 + 0.25
        span_lo = (prev_a + 1) if prev_a is not None else 0
        span_hi = next_a if next_a is not None else n
        count = max(1, span_hi - span_lo)
        pos = idx - span_lo
        step = (t1 - t0) / count
        st = t0 + pos * step
        return st, st + max(0.05, step)

    for idx, ent in enumerate(script_entries):
        st, en = get_times(idx)
        st = max(0.0, min(audio_duration, st))
        en = max(st + 0.04, min(audio_duration, en))
        sf = int(round(st * fps))
        ef = max(sf + 1, int(round(en * fps)))
        confs = matched_confs.get(idx)
        results.append(
            {
                "word": ent["word"],
                "start": round(st, 3),
                "end": round(en, 3),
                "startFrame": sf,
                "endFrame": ef,
                "clip": ent["clip"],
                "matched": idx in matched_starts,
                "probability": round(sum(confs) / len(confs), 3) if confs else None,
            }
        )

    # Guarantee monotonic non-overlapping frame ordering gently when tight
    for i in range(1, len(results)):
        if results[i]["start"] < results[i - 1]["start"]:
            results[i]["start"] = results[i - 1]["start"]
            results[i]["startFrame"] = results[i - 1]["startFrame"]
        if results[i]["end"] < results[i]["start"] + 0.04:
            results[i]["end"] = round(min(audio_duration, results[i]["start"] + 0.05), 3)
            results[i]["endFrame"] = max(results[i]["startFrame"] + 1, int(round(results[i]["end"] * fps)))

    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Transcribe VO with faster-whisper and align to naskah.txt.")
    parser.add_argument("--audio", type=Path, required=True, help="Path to VO audio file (e.g. public/vo/narasi.mp3).")
    parser.add_argument("--script", type=Path, required=True, help="Path to naskah.txt.")
    parser.add_argument("--out", type=Path, required=True, help="Output JSON path (word_timings.json).")
    parser.add_argument("--model", type=str, default="small", help="faster-whisper model size (default: small).")
    parser.add_argument("--language", type=str, default="id")
    parser.add_argument("--device", type=str, default="cpu")
    parser.add_argument("--compute-type", type=str, default="int8")
    parser.add_argument("--fps", type=int, default=30)
    args = parser.parse_args()

    if not args.audio.exists():
        print(f"ERROR: audio not found: {args.audio}", file=sys.stderr)
        sys.exit(2)
    if not args.script.exists():
        print(f"ERROR: script not found: {args.script}", file=sys.stderr)
        sys.exit(2)

    from faster_whisper import WhisperModel  # type: ignore

    script_entries = parse_script_words(args.script)
    prompt_text = " ".join(e["word"] for e in script_entries)
    # Trim prompt sensibly for Whisper's 224-token prompt window (keep proper nouns & key phrases)
    initial_prompt = prompt_text[:900]

    print(f"Loading faster-whisper '{args.model}' ({args.device}/{args.compute_type})...")
    model = WhisperModel(args.model, device=args.device, compute_type=args.compute_type)

    print(f"Transcribing {args.audio} (language={args.language}, word_timestamps=True)...")
    segments_gen, info = model.transcribe(
        str(args.audio),
        language=args.language,
        word_timestamps=True,
        initial_prompt=initial_prompt,
        vad_filter=False,
        beam_size=5,
        condition_on_previous_text=True,
    )

    asr_segments: list[dict[str, Any]] = []
    asr_words: list[dict[str, Any]] = []
    for seg in segments_gen:
        asr_segments.append(
            {
                "start": round(float(seg.start), 3),
                "end": round(float(seg.end), 3),
                "text": seg.text.strip(),
            }
        )
        for w in seg.words or []:
            word_txt = (w.word or "").strip()
            if word_txt:
                asr_words.append(
                    {
                        "word": word_txt,
                        "start": float(w.start),
                        "end": float(w.end),
                        "probability": float(getattr(w, "probability", 1.0)),
                    }
                )

    duration = float(getattr(info, "duration", 0.0) or (asr_words[-1]["end"] if asr_words else 0.0))
    aligned_words = align_script_to_asr(script_entries, asr_words, duration, args.fps)
    matched_count = sum(1 for w in aligned_words if w["matched"])

    payload = {
        "audio": str(args.audio).replace("\\", "/"),
        "script": str(args.script).replace("\\", "/"),
        "model": args.model,
        "language": args.language,
        "duration": round(duration, 3),
        "fps": args.fps,
        "rawAsrWordCount": len(asr_words),
        "scriptWordCount": len(aligned_words),
        "matchedWordCount": matched_count,
        "words": aligned_words,
        "segments": asr_segments,
    }

    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"OK: {args.out} — {matched_count}/{len(aligned_words)} script words matched "
        f"(raw ASR={len(asr_words)}, duration={duration:.2f}s)"
    )


if __name__ == "__main__":
    main()
