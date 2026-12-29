#!/usr/bin/env python3
"""
radio_voice_fx.py - OPTIONAL "voice from the radio" colouring for Naya's lines.

Writes a COPY of the narration (default: <name>_radio.mp3 next to it) where only
the Naya clips are band-limited. Timing and duration are untouched, so subtitles
and SFX stay frame-locked. The original narasi.mp3 is never modified.

Usage (needs ffmpeg in PATH):
  python scripts/radio_voice_fx.py episodes/eps-01-hujan-dua-tahun
  python scripts/radio_voice_fx.py episodes/eps-01-hujan-dua-tahun --dry-run

To use the result, point audio.vo.src in scenes.json to "vo/narasi_radio.mp3".
"""
import argparse
import json
import os
import subprocess
import sys

FPS = 30
# Semua klip Naya memakai pola "NN_naya_*" (mis. 03_naya_sapa, 09_naya_bel)
NAYA_CLIP_TAG = "_naya_"
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def naya_ranges(words, pad=0.06):
    """[(start_sec, end_sec)] per Naya clip, from word-level timings."""
    spans = {}
    for word in words:
        clip = word.get("clip")
        if clip and NAYA_CLIP_TAG in clip:
            lo, hi = spans.get(clip, (word["startFrame"], word["endFrame"]))
            spans[clip] = (min(lo, word["startFrame"]), max(hi, word["endFrame"]))
    return sorted((max(0.0, a / FPS - pad), b / FPS + pad) for a, b in spans.values())


def filter_graph(ranges):
    enable = "+".join("between(t,%.3f,%.3f)" % r for r in ranges)
    return ",".join(
        "%s:enable='%s'" % (f, enable)
        for f in (
            "highpass=f=320",
            "lowpass=f=3300",
            "equalizer=f=1500:t=q:w=1.2:g=4",
        )
    )


def main():
    parser = argparse.ArgumentParser(description="Radio colouring for Naya's VO lines.")
    parser.add_argument("episode_dir", help="e.g. episodes/eps-01-hujan-dua-tahun")
    parser.add_argument("--input", default=os.path.join(REPO_ROOT, "public", "vo", "narasi.mp3"))
    parser.add_argument("--output", default=None)
    parser.add_argument("--dry-run", action="store_true", help="only print the ffmpeg command")
    args = parser.parse_args()

    with open(os.path.join(args.episode_dir, "word_timings.json"), encoding="utf-8") as fh:
        ranges = naya_ranges(json.load(fh)["words"])
    if not ranges:
        print("ERROR: tidak ada klip Naya di word_timings.json")
        return 1
    output = args.output or os.path.splitext(args.input)[0] + "_radio.mp3"
    if os.path.abspath(output) == os.path.abspath(args.input):
        print("ERROR: output tidak boleh menimpa file VO asli")
        return 1
    cmd = ["ffmpeg", "-y", "-i", args.input, "-af", filter_graph(ranges),
           "-c:a", "libmp3lame", "-b:a", "192k", output]
    print("Rentang suara Naya (detik):", ", ".join("%.2f-%.2f" % r for r in ranges))
    if args.dry_run:
        print(subprocess.list2cmdline(cmd))
        return 0
    if not os.path.exists(args.input):
        print("ERROR: file VO tidak ditemukan: %s" % args.input)
        return 2
    try:
        subprocess.run(cmd, check=True)
    except (OSError, subprocess.CalledProcessError) as exc:
        print("ERROR: ffmpeg gagal: %s" % exc)
        return 1
    print("OK:", output)
    return 0


if __name__ == "__main__":
    sys.exit(main())
