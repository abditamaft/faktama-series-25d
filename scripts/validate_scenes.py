#!/usr/bin/env python3
"""
validate_scenes.py — Validate Faktama Series 2.5D scenes.json & cast.json integrity:
  1. Zero gaps / overlaps between shots
  2. Total shot span matches durationInFrames
  3. Parametric cast validation (inline `cast`, `--cast`, or sibling `cast.json`)
  4. Valid outfit / outfitOverride, 16 framingPresets, facing (incl. back), motionStyle, rimSide
  5. Dynamic `shot.npcs[]` validation (+ performance warning when len(npcs) > 6)
  6. Optional `splitScreen`, `lightingDimOut`, subtitles, and `audio.sfx` recipes

Usage:
  python scripts/validate_scenes.py src/data/demo_scenes.json
  python scripts/validate_scenes.py episodes/eps-01-hujan-dua-tahun/scenes.json
  python scripts/validate_scenes.py episodes/new-story/scenes.json --cast episodes/new-story/cast.json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

HEX_COLOR_RE = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$")

VALID_MOODS = {"golden_hour", "midnight_teal", "overcast_day"}
VALID_LOOKDEV = {"unified3d"}

VALID_SETS = {
    "golden_field",
    "midnight_void",
    "kamar_raka",
    "minimarket",
    "kedai_naya",
    "jembatan_stasiun",
    "toko_radio",
    "diegetic_insert",
}

DEFAULT_FALLBACK_CHARACTERS = {"raka", "naya"}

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
    "kaget_tertahan",
    "sendu",
    "menangis",
    "berkacak_pinggang",
}

VALID_FACINGS = {"front", "left", "right", "back"}

VALID_HELD_PROPS = {
    "none",
    "teacup",
    "radio",
    "sketchbook",
    "umbrella",
    "phone",
    "cold_coffee",
    "portable_radio",
    "umbrella_closed",
    "motor_key",
}

VALID_LEGACY_PROPS = VALID_HELD_PROPS | {
    "tea_cup",
    "coffee_cup",
    "flower_bouquet",
}

VALID_FRAMING_PRESETS = {
    "hero_waist_up",
    "thigh_up_opening",  # backward-compat alias for hero_waist_up
    "slow_push_in_crop",
    "close_up_chest",
    "full_body_establish",
    "back_view",
    "ots_left",
    "ots_right",
    "frame_in_frame",
    "prop_insert_macro",
    "mirror_reflection",
    "split_screen_era",
    "dutch_empty",
    "low_angle_power",
    "off_center_left",
    "off_center_right",
    "high_angle_top",
}

VALID_FACE_SHAPES = {"oval_taper_female", "soft_taper_male", "round_soft"}
VALID_EYE_STYLES = {"female_almond", "male_calm", "sharp_cool", "cheerful_round"}
VALID_EYE_LAYOUTS = {"tight_centered", "balanced"}

VALID_HAIR_STYLES = {
    "bob_layered",
    "ponytail",
    "long_straight",
    "wolf_cut",
    "comma",
    "short_textured",
    "bun",
    "hijab_layered",
    "hijab_simple",
}

VALID_HAIR_ACCESSORIES = {
    "none",
    "ribbon_clip",
    "hairpin",
    "glasses_round",
    "glasses_rect",
    "cap",
    "peci",
    "headband",
}

VALID_TOP_STYLES = {
    "blouse_collar",
    "crewneck_tee",
    "shirt_button",
    "sweater_knit",
    "hoodie",
    "kurta",
}

VALID_OUTER_STYLES = {
    "none",
    "cardigan",
    "field_jacket",
    "coat_long",
    "flannel_open",
    "denim_jacket",
    "blazer",
    "apron",
}

VALID_BOTTOM_STYLES = {"pleated_skirt", "trousers", "jeans", "shorts"}
VALID_SHOE_STYLES = {"sneakers", "loafers", "boots"}

VALID_MOTION_STYLES = {"calm", "walk_bob", "run_bob", "tremble", "impact_pop"}
VALID_RIM_SIDES = {"left", "right", "top", "both"}
VALID_ENDING_CARD_MODES = {"continue", "finale", "oneshot"}
VALID_ARM_POSES = {
    "default_calm",
    "hold_prop",
    "hands_down",
    "hands_chest",
    "hand_reach",
    "run_swing",
    "crossed",
    "hold_umbrella_radio",
}

VALID_NPC_ARCHETYPES = {
    "casual",
    "cashier",
    "office_worker",
    "student",
    "vendor",
    "neighbor_elder",
    "commuter",
}

VALID_NPC_HAIR_OR_HAT = {"short", "bob", "ponytail", "cap", "peci", "hijab_simple"}
VALID_NPC_ACTIONS = {"idle", "idle_talk", "walk_across", "seated_wait"}
VALID_NPC_LAYERS = {"behind_glass", "midground", "background"}

# Known procedural SFX recipes, imported from scripts/build_sfx.py so the
# validator and generator can never drift apart.
try:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from build_sfx import RECIPE_NAMES as VALID_SFX_RECIPES  # type: ignore
except Exception:  # pragma: no cover - build_sfx.py missing/broken
    VALID_SFX_RECIPES = []


def _is_number(val: Any) -> bool:
    return isinstance(val, (int, float)) and not isinstance(val, bool)


def _check_hex(val: Any, label: str, errors: list[str], optional: bool = False) -> None:
    if optional and val is None:
        return
    if not isinstance(val, str) or not HEX_COLOR_RE.match(val.strip()):
        errors.append(f"{label} invalid hex color {val!r}.")


def validate_outfit(
    outfit: Any, label: str, errors: list[str], partial: bool = False
) -> None:
    if not isinstance(outfit, dict):
        errors.append(f"{label} must be an object.")
        return

    style_checks = [
        ("topStyle", VALID_TOP_STYLES),
        ("outerStyle", VALID_OUTER_STYLES),
        ("bottomStyle", VALID_BOTTOM_STYLES),
        ("shoeStyle", VALID_SHOE_STYLES),
    ]
    for key, valid_set in style_checks:
        if key in outfit:
            if outfit[key] not in valid_set:
                errors.append(
                    f"{label}.{key} invalid '{outfit[key]}'. Valid: {sorted(valid_set)}."
                )
        elif not partial:
            errors.append(f"{label} missing required field '{key}'.")

    color_checks = [
        ("topColor", False),
        ("outerColor", False),
        ("bottomColor", False),
        ("shoeColor", False),
        ("scarfColor", True),
        ("bagStrapColor", True),
        ("accentColor", True),
    ]
    for key, is_opt in color_checks:
        if key in outfit:
            _check_hex(outfit[key], f"{label}.{key}", errors, optional=is_opt)
        elif not partial and not is_opt:
            errors.append(f"{label} missing required field '{key}'.")


def validate_cast(cast_map: dict[str, Any]) -> list[str]:
    errors: list[str] = []
    for key, cdef in cast_map.items():
        prefix = f"cast['{key}']"
        if not isinstance(cdef, dict):
            errors.append(f"{prefix} must be an object.")
            continue
        if cdef.get("id") != key:
            errors.append(f"{prefix}.id ({cdef.get('id')!r}) should match map key '{key}'.")
        if cdef.get("gender") not in {"male", "female"}:
            errors.append(f"{prefix}.gender invalid {cdef.get('gender')!r}.")
        _check_hex(cdef.get("skinTone"), f"{prefix}.skinTone", errors)
        if cdef.get("faceShape") not in VALID_FACE_SHAPES:
            errors.append(
                f"{prefix}.faceShape invalid {cdef.get('faceShape')!r}. "
                f"Valid: {sorted(VALID_FACE_SHAPES)}."
            )
        if cdef.get("eyeStyle") not in VALID_EYE_STYLES:
            errors.append(
                f"{prefix}.eyeStyle invalid {cdef.get('eyeStyle')!r}. "
                f"Valid: {sorted(VALID_EYE_STYLES)}."
            )
        if cdef.get("eyeLayout") not in VALID_EYE_LAYOUTS:
            errors.append(f"{prefix}.eyeLayout invalid {cdef.get('eyeLayout')!r}.")
        eye_colors = cdef.get("eyeColors")
        if not isinstance(eye_colors, dict):
            errors.append(f"{prefix}.eyeColors must be an object {{upper, lower}}.")
        else:
            _check_hex(eye_colors.get("upper"), f"{prefix}.eyeColors.upper", errors)
            _check_hex(eye_colors.get("lower"), f"{prefix}.eyeColors.lower", errors)

        hair = cdef.get("hair")
        if not isinstance(hair, dict):
            errors.append(f"{prefix}.hair must be an object.")
        else:
            if hair.get("style") not in VALID_HAIR_STYLES:
                errors.append(
                    f"{prefix}.hair.style invalid {hair.get('style')!r}. "
                    f"Valid: {sorted(VALID_HAIR_STYLES)}."
                )
            _check_hex(hair.get("color"), f"{prefix}.hair.color", errors)
            if hair.get("highlightColor") is not None:
                _check_hex(hair.get("highlightColor"), f"{prefix}.hair.highlightColor", errors)
            if hair.get("accessory") is not None and hair.get("accessory") not in VALID_HAIR_ACCESSORIES:
                errors.append(
                    f"{prefix}.hair.accessory invalid {hair.get('accessory')!r}. "
                    f"Valid: {sorted(VALID_HAIR_ACCESSORIES)}."
                )
            if hair.get("accessoryColor") is not None:
                _check_hex(hair.get("accessoryColor"), f"{prefix}.hair.accessoryColor", errors)

        validate_outfit(cdef.get("defaultOutfit"), f"{prefix}.defaultOutfit", errors)
        outfits = cdef.get("outfits")
        if outfits is not None:
            if not isinstance(outfits, dict):
                errors.append(f"{prefix}.outfits must be an object.")
            else:
                for ok, ov in outfits.items():
                    validate_outfit(ov, f"{prefix}.outfits['{ok}']", errors)

        default_prop = cdef.get("defaultHeldProp")
        if default_prop is not None and default_prop not in VALID_HELD_PROPS:
            errors.append(
                f"{prefix}.defaultHeldProp invalid {default_prop!r}. "
                f"Valid: {sorted(VALID_HELD_PROPS)}."
            )
    return errors


def _validate_character_list(
    chars: Any,
    sid: str,
    dur: int,
    cast_map: dict[str, Any] | None,
    errors: list[str],
    warnings: list[str],
) -> None:
    if not isinstance(chars, list):
        errors.append(f"[{sid}] characters must be a list.")
        return

    valid_ids = set(cast_map.keys()) if cast_map is not None else DEFAULT_FALLBACK_CHARACTERS

    for c_idx, char in enumerate(chars):
        if not isinstance(char, dict):
            errors.append(f"[{sid}] char[{c_idx}] must be an object.")
            continue
        cid = char.get("id")
        if cid not in valid_ids:
            errors.append(
                f"[{sid}] char[{c_idx}] unknown character id '{cid}'. "
                f"Valid: {sorted(valid_ids)}."
            )
        facing = char.get("facing")
        if facing is not None and facing not in VALID_FACINGS:
            errors.append(
                f"[{sid}] char '{cid}' invalid facing '{facing}'. "
                f"Valid: {sorted(VALID_FACINGS)}."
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

        outfit_key = char.get("outfit")
        if outfit_key is not None:
            if not isinstance(outfit_key, str):
                errors.append(f"[{sid}] char '{cid}' outfit must be a string.")
            elif cast_map and cid in cast_map and outfit_key != "default":
                known_outfits = cast_map[cid].get("outfits") or {}
                if outfit_key not in known_outfits:
                    errors.append(
                        f"[{sid}] char '{cid}' unknown outfit '{outfit_key}'. "
                        f"Available: {sorted(known_outfits.keys()) or ['default']}."
                    )

        outfit_override = char.get("outfitOverride")
        if outfit_override is not None:
            validate_outfit(
                outfit_override,
                f"[{sid}] char '{cid}'.outfitOverride",
                errors,
                partial=True,
            )

        face_shape = char.get("faceShape")
        if face_shape is not None and face_shape not in VALID_FACE_SHAPES:
            errors.append(f"[{sid}] char '{cid}' invalid faceShape '{face_shape}'.")
        eye_style = char.get("eyeStyle")
        if eye_style is not None and eye_style not in VALID_EYE_STYLES:
            errors.append(f"[{sid}] char '{cid}' invalid eyeStyle '{eye_style}'.")
        eye_layout = char.get("eyeLayout")
        if eye_layout is not None and eye_layout not in VALID_EYE_LAYOUTS:
            errors.append(f"[{sid}] char '{cid}' invalid eyeLayout '{eye_layout}'.")

        motion_style = char.get("motionStyle")
        if motion_style is not None and motion_style not in VALID_MOTION_STYLES:
            errors.append(
                f"[{sid}] char '{cid}' invalid motionStyle '{motion_style}'. "
                f"Valid: {sorted(VALID_MOTION_STYLES)}."
            )
        trig = char.get("motionTriggerFrame")
        if trig is not None and (not isinstance(trig, int) or trig < 0 or trig >= dur):
            errors.append(
                f"[{sid}] char '{cid}' motionTriggerFrame {trig!r} outside [0, {dur})."
            )
        rim_side = char.get("rimSide")
        if rim_side is not None and rim_side not in VALID_RIM_SIDES:
            errors.append(
                f"[{sid}] char '{cid}' invalid rimSide '{rim_side}'. "
                f"Valid: {sorted(VALID_RIM_SIDES)}."
            )
        arm_pose = char.get("armPose")
        if arm_pose is not None and arm_pose not in VALID_ARM_POSES:
            errors.append(
                f"[{sid}] char '{cid}' invalid armPose '{arm_pose}'. "
                f"Valid: {sorted(VALID_ARM_POSES)}."
            )
        tint_col = char.get("tintColor")
        if tint_col is not None:
            _check_hex(tint_col, f"[{sid}] char '{cid}'.tintColor", errors)
        auto_blink = char.get("autoBlink")
        if auto_blink is not None and not isinstance(auto_blink, bool):
            errors.append(f"[{sid}] char '{cid}' autoBlink must be boolean.")
        opacity = char.get("opacity")
        if opacity is not None and (not _is_number(opacity) or opacity < 0 or opacity > 1):
            errors.append(f"[{sid}] char '{cid}' opacity must be in [0, 1].")
        blur_px = char.get("blurPx")
        if blur_px is not None and (not _is_number(blur_px) or blur_px < 0):
            errors.append(f"[{sid}] char '{cid}' blurPx must be >= 0.")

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
            kf_arm = kf.get("armPose")
            if kf_arm is not None and kf_arm not in VALID_ARM_POSES:
                errors.append(f"[{sid}] char '{cid}' invalid keyframe armPose '{kf_arm}'.")
            kf_motion = kf.get("motionStyle")
            if kf_motion is not None and kf_motion not in VALID_MOTION_STYLES:
                errors.append(f"[{sid}] char '{cid}' invalid keyframe motionStyle '{kf_motion}'.")

        for rng in char.get("talkRanges", []) or []:
            if (
                not isinstance(rng, list)
                or len(rng) != 2
                or not all(isinstance(v, int) for v in rng)
                or rng[0] < 0
                or rng[1] <= rng[0]
                or rng[1] > dur
            ):
                errors.append(f"[{sid}] char '{cid}' invalid talkRanges item {rng!r} (dur {dur}).")
        move = char.get("moveTo")
        if move is not None:
            if not isinstance(move, dict) or not any(k in move for k in ("x", "z")):
                errors.append(f"[{sid}] char '{cid}' moveTo butuh minimal 'x' atau 'z'.")
            else:
                for key in ("x", "z"):
                    if key in move and not _is_number(move[key]):
                        errors.append(f"[{sid}] char '{cid}' moveTo.{key} harus angka.")
                end = move.get("endFrame")
                if end is not None and (not isinstance(end, int) or end <= 0 or end > dur):
                    errors.append(f"[{sid}] char '{cid}' moveTo.endFrame {end!r} di luar (0, {dur}].")
        elif char.get("motionStyle") in ("walk_bob", "run_bob") and not (
            (shot.get("setOptions") or {}).get("scrollSpeed")
        ):
            errors.append(
                f"[{sid}] char '{cid}' berjalan/berlari di tempat: beri moveTo atau setOptions.scrollSpeed."
            )
        tear = char.get("tearStartFrame")
        if tear is not None and (not isinstance(tear, int) or tear < 0 or tear >= dur):
            errors.append(f"[{sid}] char '{cid}' tearStartFrame {tear!r} outside [0, {dur}).")
        ghost = char.get("ghost")
        if ghost is not None and ghost != "gold":
            errors.append(f"[{sid}] char '{cid}' ghost must be \"gold\", got {ghost!r}.")


def _validate_npcs(
    npcs: Any,
    sid: str,
    errors: list[str],
    warnings: list[str],
) -> None:
    if npcs is None:
        return
    if not isinstance(npcs, list):
        errors.append(f"[{sid}] npcs must be a list.")
        return

    if len(npcs) > 6:
        warnings.append(
            f"[{sid}] PERFORMANCE WARNING: {len(npcs)} NPCs (> 6) in one shot — "
            f"keep <= 6 for RTX 3050 4GB VRAM budget."
        )

    for n_idx, npc in enumerate(npcs):
        if not isinstance(npc, dict):
            errors.append(f"[{sid}] npcs[{n_idx}] must be an object.")
            continue
        nid = npc.get("id", f"npc_{n_idx}")
        if not isinstance(npc.get("id"), str) or not npc["id"].strip():
            errors.append(f"[{sid}] npcs[{n_idx}] missing valid string 'id'.")
        if npc.get("archetype") not in VALID_NPC_ARCHETYPES:
            errors.append(
                f"[{sid}] npc '{nid}' invalid archetype {npc.get('archetype')!r}. "
                f"Valid: {sorted(VALID_NPC_ARCHETYPES)}."
            )
        if npc.get("gender") not in {"male", "female"}:
            errors.append(f"[{sid}] npc '{nid}' invalid gender {npc.get('gender')!r}.")
        if npc.get("hairOrHat") not in VALID_NPC_HAIR_OR_HAT:
            errors.append(
                f"[{sid}] npc '{nid}' invalid hairOrHat {npc.get('hairOrHat')!r}. "
                f"Valid: {sorted(VALID_NPC_HAIR_OR_HAT)}."
            )
        _check_hex(npc.get("outfitColor"), f"[{sid}] npc '{nid}'.outfitColor", errors)

        pos = npc.get("position")
        if (
            not isinstance(pos, list)
            or len(pos) != 3
            or not all(_is_number(v) for v in pos)
        ):
            errors.append(f"[{sid}] npc '{nid}' position must be [x, y, z] numbers.")

        if npc.get("facing") not in VALID_FACINGS:
            errors.append(
                f"[{sid}] npc '{nid}' invalid facing {npc.get('facing')!r}. "
                f"Valid: {sorted(VALID_FACINGS)}."
            )
        if npc.get("action") not in VALID_NPC_ACTIONS:
            errors.append(
                f"[{sid}] npc '{nid}' invalid action {npc.get('action')!r}. "
                f"Valid: {sorted(VALID_NPC_ACTIONS)}."
            )
        if not _is_number(npc.get("seed")):
            errors.append(f"[{sid}] npc '{nid}' missing numeric 'seed'.")
        layer = npc.get("layer")
        if layer is not None and layer not in VALID_NPC_LAYERS:
            errors.append(
                f"[{sid}] npc '{nid}' invalid layer {layer!r}. "
                f"Valid: {sorted(VALID_NPC_LAYERS)}."
            )
        held = npc.get("heldProp")
        if held is not None and held not in VALID_HELD_PROPS:
            errors.append(f"[{sid}] npc '{nid}' invalid heldProp '{held}'.")
        op = npc.get("opacity")
        if op is not None and (not _is_number(op) or op < 0 or op > 1):
            errors.append(f"[{sid}] npc '{nid}' opacity must be in [0, 1].")
        bl = npc.get("blurPx")
        if bl is not None and (not _is_number(bl) or bl < 0):
            errors.append(f"[{sid}] npc '{nid}' blurPx must be >= 0.")


def _validate_camera(cam: Any, sid: str, errors: list[str]) -> None:
    if cam is None:
        return
    if not isinstance(cam, dict):
        errors.append(f"[{sid}] camera must be an object.")
        return
    framing = cam.get("framingPreset")
    if framing is not None and framing not in VALID_FRAMING_PRESETS:
        errors.append(
            f"[{sid}] unknown camera.framingPreset '{framing}'. "
            f"Valid: {sorted(VALID_FRAMING_PRESETS)}."
        )


def _validate_fx(fx: Any, sid: str, dur: int, errors: list[str]) -> None:
    if fx is None:
        return
    if not isinstance(fx, dict):
        errors.append(f"[{sid}] fx must be an object.")
        return
    for key in ("fadeInFrames", "fadeOutFrames", "petalWipeFrames"):
        val = fx.get(key)
        if val is not None and (not isinstance(val, int) or val <= 0 or val > dur):
            errors.append(f"[{sid}] fx.{key} {val!r} outside (0, {dur}].")
    for flash in fx.get("flashes", []) or []:
        f = flash.get("frame")
        if not isinstance(f, int) or f < 0 or f >= dur:
            errors.append(f"[{sid}] fx.flashes frame {f!r} outside [0, {dur}).")
        if flash.get("color") is not None:
            _check_hex(flash.get("color"), f"[{sid}] fx.flashes.color", errors)
    noise = fx.get("staticNoise")
    if noise is not None:
        f = noise.get("startFrame") if isinstance(noise, dict) else None
        if not isinstance(f, int) or f < 0 or f >= dur:
            errors.append(f"[{sid}] fx.staticNoise.startFrame {f!r} outside [0, {dur}).")
    rings = fx.get("radioRings")
    if rings is not None:
        f = rings.get("startFrame")
        if not isinstance(f, int) or f < 0 or f >= dur:
            errors.append(f"[{sid}] fx.radioRings.startFrame {f!r} outside [0, {dur}).")
    if fx.get("grade") not in (None, "memory"):
        errors.append(f"[{sid}] fx.grade must be 'memory'.")


def validate_episode(
    data: dict[str, Any],
    allow_empty: bool = False,
    external_cast: dict[str, Any] | None = None,
) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []

    cast_map: dict[str, Any] | None = None
    if isinstance(data.get("cast"), dict):
        cast_map = data["cast"]
    elif external_cast is not None:
        cast_map = external_cast

    if cast_map is not None:
        errors.extend(validate_cast(cast_map))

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

        _validate_camera(shot.get("camera"), sid, errors)
        _validate_character_list(shot.get("characters", []), sid, dur, cast_map, errors, warnings)
        _validate_npcs(shot.get("npcs"), sid, errors, warnings)

        _validate_fx(shot.get("fx"), sid, dur, errors)

        dim = shot.get("lightingDimOut")
        if dim is not None:
            if not isinstance(dim, dict):
                errors.append(f"[{sid}] lightingDimOut must be an object.")
            else:
                sf = dim.get("startFrame")
                if not isinstance(sf, int) or sf < 0 or sf >= dur:
                    errors.append(
                        f"[{sid}] lightingDimOut.startFrame {sf!r} outside [0, {dur})."
                    )
                if dim.get("color") is not None:
                    _check_hex(dim.get("color"), f"[{sid}] lightingDimOut.color", errors)

        split = shot.get("splitScreen")
        if split is not None:
            if not isinstance(split, dict):
                errors.append(f"[{sid}] splitScreen must be an object.")
            else:
                for pane_key in ("left", "right"):
                    pane = split.get(pane_key)
                    p_label = f"{sid}.splitScreen.{pane_key}"
                    if not isinstance(pane, dict):
                        errors.append(f"[{p_label}] must be an object.")
                        continue
                    if pane.get("mood") not in VALID_MOODS:
                        errors.append(f"[{p_label}] unknown mood '{pane.get('mood')}'.")
                    if pane.get("setId") not in VALID_SETS:
                        errors.append(f"[{p_label}] unknown setId '{pane.get('setId')}'.")
                    _validate_camera(pane.get("camera"), p_label, errors)
                    _validate_character_list(
                        pane.get("characters", []), p_label, dur, cast_map, errors, warnings
                    )
                    _validate_npcs(pane.get("npcs"), p_label, errors, warnings)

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

    # rules/10: NO FLAT CUTAWAY pada episode unified3d
    lookdev = data.get("lookdev")
    if lookdev is not None and lookdev not in VALID_LOOKDEV:
        errors.append(f"Unknown lookdev {lookdev!r}. Valid: {sorted(VALID_LOOKDEV)}.")
    if lookdev == "unified3d":
        for shot in shots:
            panes = [shot] + [
                pane
                for key in ("left", "right")
                if isinstance(pane := (shot.get("splitScreen") or {}).get(key), dict)
            ]
            for pane in panes:
                if pane.get("setId") == "diegetic_insert" and (pane.get("setOptions") or {}).get("stage") != "3d":
                    errors.append(f"[{shot.get('id')}] insert datar dilarang (rules/10): pakai setOptions.stage='3d'.")

    ending_card = data.get("endingCard")
    if ending_card is not None:
        if not isinstance(ending_card, dict):
            errors.append("endingCard must be an object.")
        else:
            ec_mode = ending_card.get("mode")
            if ec_mode not in VALID_ENDING_CARD_MODES:
                errors.append(
                    f"endingCard.mode invalid {ec_mode!r}. "
                    f"Valid: {sorted(VALID_ENDING_CARD_MODES)}."
                )
            for str_key in ("teaserHighlight", "teaser", "label"):
                if ending_card.get(str_key) is not None and not isinstance(
                    ending_card.get(str_key), str
                ):
                    errors.append(f"endingCard.{str_key} must be a string.")
            next_ep = ending_card.get("nextEpisode")
            if next_ep is not None and (
                not isinstance(next_ep, int) or isinstance(next_ep, bool) or next_ep <= 0
            ):
                errors.append("endingCard.nextEpisode must be a positive int.")
            if (
                ec_mode == "continue"
                and not (ending_card.get("label") or "").strip()
                and next_ep is None
            ):
                warnings.append(
                    "endingCard mode 'continue' sebaiknya mengisi 'nextEpisode' atau 'label' "
                    "(mis. 'BERSAMBUNG KE EPISODE 2')."
                )
            ec_start = ending_card.get("startFrame")
            ec_end = ending_card.get("endFrame")
            if ec_start is not None and (
                not isinstance(ec_start, int)
                or isinstance(ec_start, bool)
                or ec_start < 0
                or (total_frames and ec_start >= total_frames)
            ):
                errors.append(
                    f"endingCard.startFrame {ec_start!r} outside [0, {total_frames})."
                )
            if ec_end is not None and (
                not isinstance(ec_end, int)
                or isinstance(ec_end, bool)
                or ec_end <= 0
                or (total_frames and ec_end > total_frames)
            ):
                errors.append(
                    f"endingCard.endFrame {ec_end!r} outside (0, {total_frames}]."
                )
            if (
                isinstance(ec_start, int)
                and isinstance(ec_end, int)
                and ec_end <= ec_start
            ):
                errors.append(
                    f"endingCard.endFrame ({ec_end}) must be > startFrame ({ec_start})."
                )
            for fade_key in ("fadeInFrames", "fadeOutFrames"):
                fval = ending_card.get(fade_key)
                if fval is not None and (
                    not isinstance(fval, int) or isinstance(fval, bool) or fval < 0
                ):
                    errors.append(f"endingCard.{fade_key} must be an integer >= 0.")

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
                not _is_number(duration_sec) or duration_sec <= 0
            ):
                errors.append(
                    f"audio.sfx '{sfx.get('id', '?')}' durationSec {duration_sec!r} "
                    f"harus angka positif (detik)."
                )
            for key in ("fadeInFrames", "fadeOutFrames"):
                val = sfx.get(key)
                if val is not None and (not isinstance(val, int) or val < 0):
                    errors.append(f"audio.sfx '{sfx.get('id', '?')}' {key} harus integer >= 0.")
            duck = sfx.get("duck")
            if duck is not None and (not _is_number(duck) or duck < 0 or duck > 1):
                errors.append(f"audio.sfx '{sfx.get('id', '?')}' duck harus dalam [0, 1].")
            params = sfx.get("params")
            if params is not None and not isinstance(params, dict):
                errors.append(
                    f"audio.sfx '{sfx.get('id', '?')}' params harus object, got {params!r}."
                )

    return errors, warnings


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Validate Faktama Series 2.5D scenes.json and optional cast.json."
    )
    parser.add_argument("scene_file", type=Path, help="Path to scenes.json file.")
    parser.add_argument(
        "--cast",
        type=Path,
        default=None,
        help="Optional path to cast.json (defaults to sibling cast.json if present).",
    )
    parser.add_argument(
        "--allow-empty",
        action="store_true",
        help="Allow 0 shots when validating template/scaffold JSON.",
    )
    args = parser.parse_args()

    if not args.scene_file.exists():
        print(f"ERROR: file not found: {args.scene_file}", file=sys.stderr)
        sys.exit(2)

    external_cast: dict[str, Any] | None = None
    cast_path = args.cast
    if cast_path is None:
        sibling = args.scene_file.parent / "cast.json"
        if sibling.exists():
            cast_path = sibling
    if cast_path is not None:
        if not cast_path.exists():
            print(f"ERROR: cast file not found: {cast_path}", file=sys.stderr)
            sys.exit(2)
        external_cast = json.loads(cast_path.read_text(encoding="utf-8"))

    data = json.loads(args.scene_file.read_text(encoding="utf-8"))
    errors, warnings = validate_episode(
        data, allow_empty=args.allow_empty, external_cast=external_cast
    )

    for w in warnings:
        print(f"WARN: {w}")
    if errors:
        for e in errors:
            print(f"ERROR: {e}", file=sys.stderr)
        print(f"\nFAILED: {len(errors)} error(s) in {args.scene_file}", file=sys.stderr)
        sys.exit(1)

    cast_note = f", cast={cast_path.name}" if cast_path else ""
    print(
        f"OK: {args.scene_file} ({len(data.get('shots', []))} shots, "
        f"{data.get('durationInFrames')} frames{cast_note})"
    )


if __name__ == "__main__":
    main()
