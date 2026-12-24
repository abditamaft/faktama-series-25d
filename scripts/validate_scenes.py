#!/usr/bin/env python3
"""
validate_scenes.py — Validate Faktama Series 2.5D scenes.json integrity:
  1. Zero gaps / overlaps between shots
  2. Total shot span matches durationInFrames (totalFrames)
  3. Valid character IDs, set IDs, moods, expressions, heldProps, and framing presets
  4. Safe-check optional audio configuration schema

Usage:
  python scripts/validate_scenes.py src/data/demo_scenes.json
  python scripts/validate_scenes.py episodes/eps-01-hujan-dua-tahun/scenes.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

VALID_MOODS = {"golden_hour", "midnight_teal"}

VALID_SETS = {
    "golden_field",
    "midnight_void",
    "kamar_raka",
    "minimarket",
    "kedai_naya",
    "jembatan_stasiun",
}

VALID_CHARACTERS = {"raka", "naya"}

VALID_EXPRESSIONS = {
    "senyum",
    "merem_tenang",
    "tertawa",
    "merem",
    "datar",
    "sedih",
    "kaget",
    "marah",
    "bicara_O",
    "menangis",
    "berkacak_pinggang",
}

VALID_HELD_PROPS = {"none", "teacup", "radio", "sketchbook", "umbrella"}

VALID_LEGACY_PROPS = VALID_HELD_PROPS | {"tea_cup", "coffee_cup", "flower_bouquet", "phone"}

VALID_FRAMING_PRESETS = {
    "hero_waist_up",
    "thigh_up_opening",
    "slow_push_in_crop",
    "close_up_chest",
    "full_body_establish",
}

VALID_FACE_SHAPES = {"oval_taper_female", "soft_taper_male"}

# Known procedural SFX recipes, imported from scripts/build_sfx.py so the
# validator and generator can never drift apart.
try:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from build_sfx import RECIPE_NAMES as VALID_SFX_RECIPES  # type: ignore
except Exception:  # pragma: no cover - build_sfx.py missing/broken
    VALID_SFX_RECIPES = []
VALID_EYE_LAYOUTS = {"tight_centered", "balanced"}


def validate_episode(data: dict[str, Any], allow_empty: bool = False) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []

    total_frames = data.get("durationInFrames")
    if not isinstance(total_frames, int) or total_frames <= 0:
        errors.append(f"Invalid durationInFrames: {total_frames!r} (must be positive int).")
        total_frames = 0

    shots = data.get("shots")
    if not isinstance(shots, list):
        errors.append("Missing or invalid 'shots' array.")
        return errors, warnings

    if len(shots) == 0:
        if allow_empty:
            warnings.append("Episode has 0 shots (template/scaffold mode).")
            return errors, warnings
        errors.append("Episode has 0 shots.")
        return errors, warnings

    sorted_shots = sorted(shots, key=lambda s: int(s.get("startFrame", 0)))
    expected_start = 0

    for idx, shot in enumerate(sorted_shots):
        sid = str(shot.get("id", f"shot_{idx}"))
        start = shot.get("startFrame")
        dur = shot.get("durationInFrames")

        if not isinstance(start, int) or not isinstance(dur, int) or dur <= 0:
            errors.append(f"[{sid}] invalid startFrame={start!r} or durationInFrames={dur!r}.")
            continue

        if start > expected_start:
            errors.append(
                f"[{sid}] frame GAP detected: expected startFrame {expected_start}, got {start}."
            )
        elif start < expected_start:
            errors.append(
                f"[{sid}] frame OVERLAP detected: expected startFrame {expected_start}, got {start}."
            )
        expected_start = start + dur

        mood = shot.get("mood")
        if mood not in VALID_MOODS:
            errors.append(f"[{sid}] unknown mood '{mood}'. Valid: {sorted(VALID_MOODS)}.")

        set_id = shot.get("setId")
        if set_id not in VALID_SETS:
            errors.append(f"[{sid}] unknown setId '{set_id}'. Valid: {sorted(VALID_SETS)}.")

        cam = shot.get("camera") or {}
        framing = cam.get("framingPreset")
        if framing is not None and framing not in VALID_FRAMING_PRESETS:
            errors.append(
                f"[{sid}] unknown camera.framingPreset '{framing}'. "
                f"Valid: {sorted(VALID_FRAMING_PRESETS)}."
            )

        chars = shot.get("characters", [])
        if not isinstance(chars, list):
            errors.append(f"[{sid}] characters must be a list.")
        else:
            for c_idx, char in enumerate(chars):
                cid = char.get("id")
                if cid not in VALID_CHARACTERS:
                    errors.append(
                        f"[{sid}] char[{c_idx}] unknown character id '{cid}'. "
                        f"Valid: {sorted(VALID_CHARACTERS)}."
                    )
                expr = char.get("expression")
                if expr not in VALID_EXPRESSIONS:
                    errors.append(f"[{sid}] char '{cid}' unknown expression '{expr}'.")
                if expr == "merem":
                    warnings.append(
                        f"[{sid}] char '{cid}' uses legacy 'merem' — prefer 'merem_tenang' or 'tertawa'."
                    )
                held = char.get("heldProp")
                if held is not None and held not in VALID_HELD_PROPS:
                    errors.append(
                        f"[{sid}] char '{cid}' invalid heldProp '{held}'. "
                        f"Valid: {sorted(VALID_HELD_PROPS)}."
                    )
                legacy_prop = char.get("prop")
                if legacy_prop is not None and legacy_prop not in VALID_LEGACY_PROPS:
                    errors.append(f"[{sid}] char '{cid}' invalid prop '{legacy_prop}'.")
                face_shape = char.get("faceShape")
                if face_shape is not None and face_shape not in VALID_FACE_SHAPES:
                    errors.append(f"[{sid}] char '{cid}' invalid faceShape '{face_shape}'.")
                eye_layout = char.get("eyeLayout")
                if eye_layout is not None and eye_layout not in VALID_EYE_LAYOUTS:
                    errors.append(f"[{sid}] char '{cid}' invalid eyeLayout '{eye_layout}'.")

                for kf in char.get("expressionKeyframes", []) or []:
                    kf_frame = kf.get("frame")
                    kf_expr = kf.get("expression")
                    if not isinstance(kf_frame, int) or kf_frame < 0 or kf_frame >= dur:
                        errors.append(
                            f"[{sid}] char '{cid}' keyframe frame {kf_frame!r} outside [0, {dur})."
                        )
                    if kf_expr not in VALID_EXPRESSIONS:
                        errors.append(f"[{sid}] char '{cid}' invalid keyframe expression '{kf_expr}'.")
                    kf_held = kf.get("heldProp")
                    if kf_held is not None and kf_held not in VALID_HELD_PROPS:
                        errors.append(f"[{sid}] char '{cid}' invalid keyframe heldProp '{kf_held}'.")

        for sub_idx, seg in enumerate(shot.get("subtitles", []) or []):
            s0 = seg.get("startFrame")
            s1 = seg.get("endFrame")
            if not isinstance(s0, int) or not isinstance(s1, int) or s0 < 0 or s1 <= s0 or s1 > dur:
                errors.append(
                    f"[{sid}] subtitle[{sub_idx}] invalid range [{s0!r}, {s1!r}) for shot duration {dur}."
                )

    if total_frames and expected_start != total_frames:
        errors.append(
            f"Total shot frames ({expected_start}) != durationInFrames ({total_frames})."
        )

    audio = data.get("audio")
    if isinstance(audio, dict):
        for sfx in audio.get("sfx", []) or []:
            if not isinstance(sfx, dict):
                errors.append(f"audio.sfx item must be an object, got {sfx!r}.")
                continue
            sf = sfx.get("frame")
            if not isinstance(sf, int) or sf < 0 or (total_frames and sf >= total_frames):
                errors.append(
                    f"audio.sfx '{sfx.get('id', '?')}' frame {sf!r} outside [0, {total_frames})."
                )
            recipe = sfx.get("recipe")
            if recipe is not None:
                if not isinstance(recipe, str) or recipe not in VALID_SFX_RECIPES:
                    errors.append(
                        f"audio.sfx '{sfx.get('id', '?')}' recipe {recipe!r} tidak dikenal "
                        f"di scripts/build_sfx.py. Tambahkan fungsi resep baru '{recipe}' "
                        f"ke scripts/build_sfx.py lalu commit sekalian, atau pakai salah "
                        f"satu resep yang ada: {sorted(VALID_SFX_RECIPES)}."
                    )
                src = str(sfx.get("src", ""))
                if src and not src.lower().endswith(".wav"):
                    warnings.append(
                        f"audio.sfx '{sfx.get('id', '?')}' memakai recipe '{recipe}' tetapi "
                        f"src '{src}' bukan .wav; build_sfx.py akan men-generate file .wav, "
                        f"samakan src-nya agar AudioTrackLayer memutar file yang benar."
                    )
            duration_sec = sfx.get("durationSec")
            if duration_sec is not None and (
                not isinstance(duration_sec, (int, float))
                or isinstance(duration_sec, bool)
                or duration_sec <= 0
            ):
                errors.append(
                    f"audio.sfx '{sfx.get('id', '?')}' durationSec {duration_sec!r} "
                    f"harus angka positif (detik)."
                )
            params = sfx.get("params")
            if params is not None and not isinstance(params, dict):
                errors.append(
                    f"audio.sfx '{sfx.get('id', '?')}' params harus object, got {params!r}."
                )

    return errors, warnings


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate Faktama Series 2.5D scenes.json.")
    parser.add_argument("scene_file", type=Path, help="Path to scenes.json file.")
    parser.add_argument(
        "--allow-empty",
        action="store_true",
        help="Allow 0 shots when validating template/scaffold JSON.",
    )
    args = parser.parse_args()

    if not args.scene_file.exists():
        print(f"ERROR: file not found: {args.scene_file}", file=sys.stderr)
        sys.exit(2)

    data = json.loads(args.scene_file.read_text(encoding="utf-8"))
    errors, warnings = validate_episode(data, allow_empty=args.allow_empty)

    for w in warnings:
        print(f"WARN: {w}")
    if errors:
        for e in errors:
            print(f"ERROR: {e}", file=sys.stderr)
        print(f"\nFAILED: {len(errors)} error(s) in {args.scene_file}", file=sys.stderr)
        sys.exit(1)

    print(f"OK: {args.scene_file} ({len(data.get('shots', []))} shots, {data.get('durationInFrames')} frames)")


if __name__ == "__main__":
    main()
