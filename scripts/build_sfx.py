#!/usr/bin/env python3
"""
build_sfx.py - Reusable Procedural SFX & Ambience Engine for Faktama Series 2.5D.

Pure Python stdlib only (wave, math, random, struct, json, argparse, os).
Reads `audio.sfx` cues from a scenes.json and procedurally generates the
referenced .wav files (44.1kHz mono 16-bit) under public/audio/sfx/.

Usage:
  python scripts/build_sfx.py episodes/eps-01-hujan-dua-tahun/scenes.json
  python scripts/build_sfx.py episodes/eps-01-hujan-dua-tahun/scenes.json --force
  python scripts/build_sfx.py --self-test
  python scripts/build_sfx.py --list-recipes

Each sfx cue may carry optional metadata:
  {"id": "rain_loop", "src": "audio/sfx/rain_loop.wav", "frame": 0,
   "volume": 0.35, "recipe": "rain_ambience", "durationSec": 12,
   "params": {"intensity": "medium", "seed": 7}}

NOTE: BGM is NEVER generated here. BGM is always supplied manually by the
project owner as an external .mp3 in public/audio/bgm/.
Generated .wav files are local build artifacts and must not be committed.
"""

import argparse
import json
import math
import os
import random
import struct
import wave

SAMPLE_RATE = 44100
REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX_DIR = os.path.join(REPO_ROOT, "public", "audio", "sfx")


# --------------------------------------------------------------------------
# Small DSP helpers (all recipes return a list of float samples in [-1, 1])
# --------------------------------------------------------------------------

def _seed_for(name, params):
    seed = params.get("seed", 1)
    try:
        seed = int(seed)
    except (TypeError, ValueError):
        seed = sum(ord(c) for c in str(seed))
    return seed * 1000003 + sum(ord(c) * (i + 1) for i, c in enumerate(name))


def _pitch(params):
    try:
        p = float(params.get("pitch", 1.0))
    except (TypeError, ValueError):
        p = 1.0
    return min(4.0, max(0.25, p))


def _intensity(params, default=0.6):
    v = params.get("intensity", default)
    if isinstance(v, str):
        return {"light": 0.35, "soft": 0.35, "medium": 0.6, "normal": 0.6,
                "heavy": 0.95, "strong": 0.95}.get(v.lower(), default)
    try:
        return min(1.0, max(0.05, float(v)))
    except (TypeError, ValueError):
        return default


def _blank(duration):
    return [0.0] * max(1, int(duration * SAMPLE_RATE))


def _add_tone(buf, start, dur, freq, amp, decay=4.0, freq_end=None, phase=0.0):
    n0 = int(start * SAMPLE_RATE)
    n = int(dur * SAMPLE_RATE)
    f1 = freq_end if freq_end is not None else freq
    ph = phase
    for i in range(n):
        idx = n0 + i
        if idx < 0 or idx >= len(buf):
            continue
        t = i / SAMPLE_RATE
        frac = i / max(1, n)
        f = freq + (f1 - freq) * frac
        ph += 2.0 * math.pi * f / SAMPLE_RATE
        env = math.exp(-decay * t / max(0.01, dur)) if decay else 1.0
        attack = min(1.0, i / (0.003 * SAMPLE_RATE))
        buf[idx] += amp * attack * env * math.sin(ph)


def _add_noise(buf, rng, start, dur, amp, lowpass=0.2, decay=0.0, highpass=False):
    n0 = int(start * SAMPLE_RATE)
    n = int(dur * SAMPLE_RATE)
    lp = 0.0
    prev = 0.0
    a = min(1.0, max(0.001, lowpass))
    for i in range(n):
        idx = n0 + i
        if idx < 0 or idx >= len(buf):
            continue
        white = rng.uniform(-1.0, 1.0)
        lp += a * (white - lp)
        sample = (lp - prev) if highpass else lp
        prev = lp
        t = i / SAMPLE_RATE
        env = math.exp(-decay * t / max(0.01, dur)) if decay else 1.0
        attack = min(1.0, i / (0.002 * SAMPLE_RATE))
        release = min(1.0, (n - i) / (0.01 * SAMPLE_RATE))
        buf[idx] += amp * attack * release * env * sample


def _filtered_noise(duration, rng, lowpass, amp=1.0):
    buf = _blank(duration)
    _add_noise(buf, rng, 0.0, duration, amp, lowpass=lowpass)
    return buf


def _loop_crossfade(buf, fade_sec=0.25):
    """Blend tail into head so ambience loops without a click."""
    n = min(int(fade_sec * SAMPLE_RATE), len(buf) // 2)
    if n <= 0:
        return buf
    out = list(buf)
    for i in range(n):
        w = i / n
        out[i] = buf[i] * w + buf[len(buf) - n + i] * (1.0 - w)
    return out[:len(buf) - n] if len(buf) > 2 * n else out


def _lowpass(buf, cutoff_hz, passes=1):
    """One-pole low-pass (6 dB/oct per pass)."""
    a = 1.0 - math.exp(-2.0 * math.pi * cutoff_hz / SAMPLE_RATE)
    out = buf
    for _ in range(passes):
        y = 0.0
        nxt = []
        append = nxt.append
        for x in out:
            y += a * (x - y)
            append(y)
        out = nxt
    return out


def _highpass(buf, cutoff_hz):
    low = _lowpass(buf, cutoff_hz)
    return [x - l for x, l in zip(buf, low)]


def _white(n, rng):
    rnd = rng.random
    return [rnd() * 2.0 - 1.0 for _ in range(n)]


def _resonator(buf, freq, q):
    """Two-pole band-pass resonator (metal / wood body colour)."""
    w0 = 2.0 * math.pi * freq / SAMPLE_RATE
    alpha = math.sin(w0) / (2.0 * q)
    a0 = 1.0 + alpha
    b0, a1, a2 = alpha / a0, -2.0 * math.cos(w0) / a0, (1.0 - alpha) / a0
    x1 = x2 = y1 = y2 = 0.0
    out = []
    for x in buf:
        y = b0 * (x - x2) - a1 * y1 - a2 * y2
        x2, x1, y2, y1 = x1, x, y1, y
        out.append(y)
    return out


def _reverb(buf, mix=0.2, decay=0.72):
    """Small Schroeder reverb: 4 feedback combs + 2 all-pass diffusers."""
    wet = [0.0] * len(buf)
    for delay in (1116, 1277, 1422, 1557):
        line = [0.0] * delay
        k = 0
        for i, x in enumerate(buf):
            y = line[k]
            line[k] = x + y * decay
            wet[i] += y * 0.25
            k = (k + 1) % delay
    for delay in (556, 225):
        line = [0.0] * delay
        k = 0
        for i, x in enumerate(wet):
            d = line[k]
            y = d - 0.5 * x
            line[k] = x + 0.5 * d
            wet[i] = y
            k = (k + 1) % delay
    return [(1.0 - mix) * x + mix * w * 1.6 for x, w in zip(buf, wet)]


def _level_rms(buf, rms=0.12, ceiling=0.9):
    """Loudness-style levelling so ambience sits predictably under narration."""
    if not buf:
        return buf
    current = math.sqrt(sum(x * x for x in buf) / len(buf)) or 1.0
    gain = rms / current
    return [max(-ceiling, min(ceiling, x * gain)) for x in buf]


def _finish(buf, peak=0.85, fade_in=0.005, fade_out=0.02):
    if not buf:
        return buf
    mx = max(abs(s) for s in buf) or 1.0
    gain = peak / mx  # normalize so every recipe lands at a consistent level
    out = [s * gain for s in buf]
    fi = min(len(out), int(fade_in * SAMPLE_RATE))
    fo = min(len(out), int(fade_out * SAMPLE_RATE))
    for i in range(fi):
        out[i] *= i / max(1, fi)
    for i in range(fo):
        out[len(out) - 1 - i] *= i / max(1, fo)
    return out


def _write_wav(path, samples):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    frames = b"".join(
        struct.pack("<h", int(max(-1.0, min(1.0, s)) * 32767)) for s in samples
    )
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(frames)


# --------------------------------------------------------------------------
# Ambience recipes (loopable)
# --------------------------------------------------------------------------

RAIN_PROFILES = {
    # body low-pass, low bed low-pass, droplets/sec, droplet pitch range, RMS
    "light_indoor": (850.0, 260.0, 5.0, (520.0, 1100.0), 0.085),
    "exterior_soft": (2100.0, 420.0, 20.0, (800.0, 2000.0), 0.115),
    "bridge_night": (1700.0, 340.0, 26.0, (650.0, 1800.0), 0.130),
}


def rain_ambience(duration, params, rng):
    """Warm rain: double low-passed body (no white-noise hiss) + soft droplets."""
    inten = _intensity(params)
    profile = str(params.get("profile") or (
        "light_indoor" if inten <= 0.45 else "exterior_soft" if inten <= 0.75 else "bridge_night"))
    cutoff, bed_cut, drops_per_sec, (lo, hi), rms = RAIN_PROFILES.get(
        profile, RAIN_PROFILES["exterior_soft"])
    n = len(_blank(duration + 0.25))  # the loop crossfade trims these 0.25 s
    body = _highpass(_lowpass(_white(n, rng), cutoff, passes=2), 190.0)
    bed = _lowpass(_white(n, rng), bed_cut, passes=2)
    step = 2.0 * math.pi / SAMPLE_RATE
    buf = [(b * 1.0 + d * 1.15) * (0.9 + 0.1 * math.sin(step * 0.11 * i))
           for i, (b, d) in enumerate(zip(body, bed))]
    for _ in range(int(duration * drops_per_sec)):  # soft, low-pitched droplets
        t = rng.uniform(0, max(0.01, duration - 0.06))
        f = rng.uniform(lo, hi) * _pitch(params)
        _add_tone(buf, t, rng.uniform(0.018, 0.045), f, rng.uniform(0.02, 0.075),
                  decay=7.0, freq_end=f * 0.62)
    if profile == "bridge_night":
        for _ in range(int(duration / 1.7)):  # fat drips from the canopy
            t = rng.uniform(0, max(0.01, duration - 0.2))
            _add_tone(buf, t, 0.11, rng.uniform(380.0, 620.0), 0.09,
                      decay=6.0, freq_end=rng.uniform(760.0, 980.0))
    buf = _lowpass(buf, cutoff * 1.7)
    return _level_rms(_loop_crossfade(buf), rms=rms)


def wind_night(duration, params, rng):
    inten = _intensity(params, 0.5)
    buf = _lowpass(_white(len(_blank(duration + 0.25)), rng), 420.0, passes=2)
    out = []
    for i, s_ in enumerate(buf):
        t = i / SAMPLE_RATE
        lfo = 0.55 + 0.45 * math.sin(2 * math.pi * 0.07 * t + 1.3 * math.sin(2 * math.pi * 0.023 * t))
        out.append(s_ * lfo)
    return _level_rms(_loop_crossfade(out), rms=0.06 + 0.08 * inten)


def thunder_rumble(duration, params, rng):
    inten = _intensity(params, 0.8)
    distance = min(1.0, max(0.0, float(params.get("distance", 0.0))))
    buf = _blank(duration)
    _add_noise(buf, rng, 0.0, 0.25, 0.7 * inten * (1.0 - 0.7 * distance), lowpass=0.5, decay=6.0)
    brown = 0.0
    for i in range(len(buf)):
        t = i / SAMPLE_RATE
        brown += 0.02 * (rng.uniform(-1, 1) - brown)
        swell = 0.6 + 0.4 * math.sin(2 * math.pi * 0.35 * t)
        env = math.exp(-1.6 * t / max(0.1, duration)) * min(1.0, t / (0.02 + 0.5 * distance))
        buf[i] += brown * 2.4 * inten * swell * env
    _add_tone(buf, 0.02, duration * 0.7, 55 * _pitch(params), 0.25 * inten,
              decay=2.0, freq_end=38)
    if distance > 0:
        buf = _lowpass(buf, 900.0 - 620.0 * distance, passes=2)
    return _finish(buf, peak=0.9, fade_out=0.3)


# --------------------------------------------------------------------------
# Action / prop recipes
# --------------------------------------------------------------------------

def _crackle(buf, rng, count, amp, start=0.0, end=None):
    end = len(buf) / SAMPLE_RATE if end is None else end
    for _ in range(int(count)):
        _add_noise(buf, rng, rng.uniform(start, max(start + 0.01, end - 0.01)), 0.006,
                   rng.uniform(0.3, 1.0) * amp, lowpass=0.45, decay=8.0)


def radio_static(duration, params, rng):
    """Warm analog static: band-limited, breathing, no electronic beeps."""
    inten = _intensity(params, 0.7)
    n = len(_blank(duration))
    hiss = _lowpass(_highpass(_white(n, rng), 320.0), 2500.0, passes=2)
    wobble = rng.uniform(0, math.pi)
    buf = []
    for i, x in enumerate(hiss):
        t = i / SAMPLE_RATE
        am = 0.55 + 0.3 * math.sin(2 * math.pi * 5.3 * t + wobble) + 0.15 * math.sin(2 * math.pi * 13.7 * t)
        buf.append(x * am * (0.9 + inten))
    _crackle(buf, rng, duration * 18 * inten, 0.55 * inten)
    f = rng.uniform(520.0, 860.0) * _pitch(params)
    _add_tone(buf, 0.05, duration * 0.8, f, 0.018, decay=1.5, freq_end=f * 0.7)
    out = _level_rms(buf, rms=0.13)
    return _finish(out, peak=0.7, fade_in=0.02, fade_out=0.08)


def radio_tune_on(duration, params, rng):
    """Mechanical switch click -> warm tuning sweep -> settles into a soft hum."""
    n = len(_blank(duration))
    buf = [0.0] * n
    for t0, amp in ((0.0, 1.0), (0.085, 0.55)):
        _add_tone(buf, t0, 0.06, 165 * _pitch(params), 0.75 * amp, decay=6.0, freq_end=90)
        _add_noise(buf, rng, t0, 0.012, 0.95 * amp, lowpass=0.35, decay=6.0)
    # Sweeping band-pass over noise (state-variable filter)
    low = band = 0.0
    sweep_end = max(0.2, duration - 0.3)
    for i in range(int(0.1 * SAMPLE_RATE), n):
        t = i / SAMPLE_RATE
        frac = min(1.0, (t - 0.1) / max(0.05, sweep_end - 0.1))
        centre = 500.0 + 1500.0 * math.sin(math.pi * frac) + 90.0 * math.sin(2 * math.pi * 7 * t)
        f = 2.0 * math.sin(math.pi * centre / SAMPLE_RATE)
        low += f * band
        high = (rng.random() * 2.0 - 1.0) - low - 0.28 * band
        band += f * high
        env = min(1.0, (t - 0.1) / 0.05) * (1.0 - 0.72 * max(0.0, frac - 0.7) / 0.3)
        buf[i] += band * 0.16 * env
    glide = 1180.0 * _pitch(params)
    _add_tone(buf, 0.12, sweep_end * 0.7, glide, 0.035, decay=1.6, freq_end=glide * 0.36)
    _crackle(buf, rng, duration * 16, 0.3, start=0.1)
    for i in range(int(sweep_end * 0.75 * SAMPLE_RATE), n):
        t = i / SAMPLE_RATE
        env = min(1.0, (t - sweep_end * 0.75) / 0.2)
        buf[i] += env * (0.07 * math.sin(2 * math.pi * 100 * t) + 0.03 * math.sin(2 * math.pi * 200 * t))
    buf = _lowpass(buf, 3200.0)
    return _finish(buf, peak=0.85, fade_in=0.001, fade_out=0.16)


def radio_voice_bed(duration, params, rng):
    """Quiet bed under Naya's lines so the voice feels like it comes from the radio."""
    n = len(_blank(duration + 0.25))
    hiss = _lowpass(_highpass(_white(n, rng), 450.0), 2200.0, passes=2)
    buf = []
    for i, x in enumerate(hiss):
        t = i / SAMPLE_RATE
        hum = 0.05 * math.sin(2 * math.pi * 100 * t) + 0.02 * math.sin(2 * math.pi * 150 * t)
        buf.append(x * (0.8 + 0.2 * math.sin(2 * math.pi * 0.7 * t)) * 0.55 + hum)
    _crackle(buf, rng, duration * 3.5, 0.35)
    return _level_rms(_loop_crossfade(buf), rms=0.07)


def glass_crack(duration, params, rng):
    inten = _intensity(params, 0.85)
    buf = _blank(duration)
    _add_noise(buf, rng, 0.0, 0.05, 1.0 * inten, lowpass=0.9, decay=10.0, highpass=True)
    _add_noise(buf, rng, 0.0, 0.07, 0.6 * inten, lowpass=0.5, decay=10.0)
    _add_tone(buf, 0.0, 0.16, 150, 0.45 * inten, decay=6.0, freq_end=55)  # body of the hit
    for _ in range(int(40 * inten) + 8):
        t = (rng.random() ** 2) * duration * 0.5
        _add_tone(buf, t, 0.045, rng.uniform(2600, 6200) * _pitch(params),
                  rng.uniform(0.05, 0.28) * inten, decay=14.0)
        if rng.random() < 0.35:
            _add_noise(buf, rng, t, 0.008, 0.5 * inten, lowpass=0.9, decay=8.0, highpass=True)
    for _ in range(6):
        t = duration * rng.uniform(0.3, 0.65)
        _add_tone(buf, t, 0.14, rng.uniform(3200, 5400) * _pitch(params),
                  0.1 * inten, decay=8.0)
    buf = _reverb(buf, mix=0.2, decay=0.7)
    return _finish(buf, peak=0.93, fade_out=0.15)


def metal_creak(duration, params, rng):
    """Rusty railing groan: stick-slip pulses ringing through metal resonances."""
    n = len(_blank(duration))
    excite = [0.0] * n
    count = min(4, max(1, int(params.get("count", 2))))
    slot = duration / count
    for k in range(count):
        t = k * slot + rng.uniform(0.02, 0.12)
        stop = t + slot * rng.uniform(0.45, 0.7)
        rate = rng.uniform(34.0, 52.0)
        while t < stop and t < duration:
            idx = int(t * SAMPLE_RATE)
            if idx < n:
                phase = 1.0 - (stop - t) / max(0.05, slot)
                excite[idx] += rng.uniform(0.5, 1.0) * max(0.15, min(1.0, phase + 0.3))
            rate = max(18.0, min(120.0, rate + rng.uniform(-4.0, 7.0)))
            t += 1.0 / rate
    parts = [_resonator(excite, f * _pitch(params), q) for f, q in ((340.0, 28.0), (715.0, 36.0), (1290.0, 42.0))]
    buf = [a + 0.7 * b + 0.45 * c for a, b, c in zip(*parts)]
    buf = _reverb(_lowpass(buf, 2600.0), mix=0.3, decay=0.76)
    return _finish(buf, peak=0.8, fade_out=0.2)


def phone_wake(duration, params, rng):
    """Soft finger tap on glass + faint screen swell (no beep)."""
    buf = _blank(duration)
    _add_noise(buf, rng, 0.02, 0.014, 0.8, lowpass=0.3, decay=6.0)
    _add_tone(buf, 0.02, 0.07, 240 * _pitch(params), 0.7, decay=7.0, freq_end=150)
    _add_noise(buf, rng, 0.12, 0.01, 0.35, lowpass=0.4, decay=6.0)
    n = len(buf)
    air = _lowpass(_white(n, rng), 1500.0, passes=2)
    for i in range(n):
        frac = i / max(1, n)
        buf[i] += air[i] * 0.45 * math.sin(math.pi * frac) ** 3
    return _finish(buf, peak=0.7, fade_out=0.08)


def splash_footsteps(duration, params, rng):
    """Readable wet footsteps: heel thud, short splash, a few droplets."""
    pace = str(params.get("pace", "run")).lower()
    interval = 0.3 if pace == "run" else 0.55
    n = len(_blank(duration))
    splash = _lowpass(_highpass(_white(n, rng), 600.0), 3800.0, passes=2)
    buf = [0.0] * n
    t = 0.03
    step = 0
    while t < duration - 0.14:
        side = 1.0 if step % 2 == 0 else 0.84
        _add_tone(buf, t, 0.1, 105 * side * _pitch(params), 0.75, decay=6.0, freq_end=58)
        start = int(t * SAMPLE_RATE)
        length = int(0.17 * SAMPLE_RATE)
        for i in range(length):
            if start + i >= n:
                break
            env = min(1.0, i / 120.0) * math.exp(-5.0 * i / length)
            buf[start + i] += splash[start + i] * 1.5 * side * env
        for _ in range(rng.randint(2, 4)):
            f = rng.uniform(1100.0, 2300.0)
            _add_tone(buf, t + rng.uniform(0.05, 0.14), 0.025, f, rng.uniform(0.05, 0.13),
                      decay=6.0, freq_end=f * 1.35)
        t += interval * rng.uniform(0.94, 1.06)
        step += 1
    return _finish(buf, peak=0.85, fade_out=0.01)


def door_slam(duration, params, rng):
    inten = _intensity(params, 0.9)
    buf = _blank(duration)
    _add_tone(buf, 0.0, 0.45, 120 * _pitch(params), 0.95 * inten,
              decay=5.0, freq_end=48)
    _add_noise(buf, rng, 0.0, 0.18, 0.7 * inten, lowpass=0.18, decay=8.0)
    _add_noise(buf, rng, 0.03, 0.05, 0.35 * inten, lowpass=0.7, decay=12.0)  # latch
    _add_tone(buf, 0.02, 0.3, 210 * _pitch(params), 0.2 * inten, decay=7.0)
    return _finish(buf, peak=0.95)


def door_knock(duration, params, rng):
    count = int(params.get("count", 3))
    count = min(8, max(1, count))
    buf = _blank(duration)
    gap = duration / (count + 0.6)
    for k in range(count):
        t = 0.05 + k * gap
        _add_tone(buf, t, 0.16, 165 * _pitch(params), 0.85, decay=9.0, freq_end=95)
        _add_noise(buf, rng, t, 0.04, 0.4, lowpass=0.25, decay=12.0)
    return _finish(buf, peak=0.9)


def footsteps(duration, params, rng):
    surface = str(params.get("surface", "wet_pavement")).lower()
    pace = str(params.get("pace", "walk")).lower()
    interval = 0.34 if pace == "run" else 0.56
    buf = _blank(duration)
    t = 0.05
    step = 0
    while t < duration - 0.1:
        side = 1.0 if step % 2 == 0 else 0.88
        if surface == "wood":
            _add_tone(buf, t, 0.14, 140 * side * _pitch(params), 0.7, decay=8.0, freq_end=80)
            _add_noise(buf, rng, t, 0.05, 0.25, lowpass=0.3, decay=10.0)
        elif surface == "gravel":
            _add_noise(buf, rng, t, 0.16, 0.65 * side, lowpass=0.55, decay=5.0)
            for _ in range(7):
                _add_noise(buf, rng, t + rng.uniform(0, 0.12), 0.015,
                           rng.uniform(0.1, 0.35), lowpass=0.8, decay=12.0)
        else:  # wet_pavement: soft thud + splash
            _add_tone(buf, t, 0.12, 110 * side * _pitch(params), 0.5, decay=9.0, freq_end=65)
            _add_noise(buf, rng, t, 0.14, 0.5 * side, lowpass=0.4, decay=6.0)
            _add_noise(buf, rng, t + 0.03, 0.1, 0.22, lowpass=0.6, highpass=True, decay=7.0)
        t += interval * rng.uniform(0.94, 1.06)
        step += 1
    return _finish(buf, peak=0.85)


def teacup_clink(duration, params, rng):
    """Rounded ceramic tap (lower partials, quick decay)."""
    buf = _blank(duration)
    taps = int(params.get("count", 2))
    for k in range(min(5, max(1, taps))):
        t = 0.03 + k * (duration / max(1, taps)) * 0.55
        base = rng.uniform(1850, 2200) * _pitch(params)
        for mult, amp, dec in ((1.0, 0.5, 9.0), (1.52, 0.22, 11.0), (2.31, 0.09, 14.0)):
            _add_tone(buf, t, 0.45, base * mult, amp, decay=dec)
        _add_noise(buf, rng, t, 0.012, 0.3, lowpass=0.5, decay=10.0)
    return _finish(_lowpass(buf, 6500.0), peak=0.75, fade_out=0.08)


def pour_liquid(duration, params, rng):
    buf = _blank(duration)
    # Splash noise bed that grows, plus rising bubble resonances.
    n = len(buf)
    lp = 0.0
    for i in range(n):
        frac = i / max(1, n)
        a = 0.05 + 0.3 * frac
        lp += a * (rng.uniform(-1, 1) - lp)
        env = min(1.0, frac * 6) * min(1.0, (1 - frac) * 8 + 0.15)
        buf[i] += lp * 0.8 * env
    for _ in range(int(duration * 14)):
        t = rng.uniform(0.05, max(0.1, duration - 0.15))
        f = rng.uniform(500, 1100) * _pitch(params) * (0.8 + 0.5 * t / duration)
        _add_tone(buf, t, 0.09, f, rng.uniform(0.03, 0.1), decay=8.0, freq_end=f * 1.5)
    return _finish(buf, peak=0.75)


def clock_tick(duration, params, rng):
    interval = float(params.get("intervalSec", 1.0))
    interval = min(4.0, max(0.2, interval))
    buf = _blank(duration)
    t = 0.02
    k = 0
    while t < duration - 0.05:
        freq = (2100 if k % 2 == 0 else 1650) * _pitch(params)
        _add_tone(buf, t, 0.05, freq, 0.55, decay=16.0)
        _add_noise(buf, rng, t, 0.02, 0.3, lowpass=0.7, decay=14.0)
        t += interval
        k += 1
    return _finish(buf, peak=0.8)


def fireworks(duration, params, rng):
    inten = _intensity(params, 0.85)
    buf = _blank(duration)
    # Launch whistle, main boom, then crackle rain.
    _add_tone(buf, 0.0, min(0.8, duration * 0.3), 900 * _pitch(params), 0.08,
              decay=0.8, freq_end=2100)
    boom_t = min(0.85, duration * 0.32)
    _add_tone(buf, boom_t, 0.9, 95 * _pitch(params), 0.95 * inten, decay=3.2, freq_end=42)
    _add_noise(buf, rng, boom_t, 0.5, 0.8 * inten, lowpass=0.22, decay=4.5)
    for _ in range(int(90 * inten)):
        t = boom_t + rng.uniform(0.05, max(0.1, duration - boom_t - 0.05))
        _add_noise(buf, rng, t, 0.02, rng.uniform(0.05, 0.4), lowpass=0.75, decay=12.0)
    return _finish(buf, peak=0.95)


def station_bell(duration, params, rng):
    count = min(6, max(1, int(params.get("count", 2))))
    buf = _blank(duration)
    gap = duration / (count + 0.8)
    for k in range(count):
        t = 0.03 + k * gap
        base = 660 * _pitch(params)
        for mult, amp, dec in ((1.0, 0.55, 2.2), (2.02, 0.35, 3.0),
                               (2.74, 0.22, 4.0), (3.76, 0.12, 5.0), (5.4, 0.06, 6.0)):
            _add_tone(buf, t, gap * 1.4, base * mult, amp, decay=dec)
        _add_noise(buf, rng, t, 0.03, 0.2, lowpass=0.6, decay=12.0)
    distance = min(1.0, max(0.0, float(params.get("distance", 0.0))))
    if distance > 0:
        buf = _reverb(_lowpass(buf, 3200.0 - 2200.0 * distance, passes=2),
                      mix=0.25 + 0.3 * distance, decay=0.8)
    return _finish(buf, peak=0.85, fade_out=0.3)


def chime(duration, params, rng):
    """Organic music-box phrase (struck-comb partials, soft room tail)."""
    notes = [783.99, 987.77, 1174.66, 880.0, 1046.5]  # G5 B5 D6 A5 C6
    count = min(10, max(1, int(params.get("count", 4))))
    buf = _blank(duration)
    gap = duration / (count + 1.6)
    for k in range(count):
        t = 0.03 + k * gap
        f = notes[k % len(notes)] * _pitch(params)
        _add_tone(buf, t, gap * 2.6, f, 0.45, decay=4.5)
        _add_tone(buf, t, gap * 1.2, f * 2.76, 0.07, decay=8.0)
        _add_tone(buf, t, gap * 0.6, f * 5.4, 0.018, decay=10.0)
        _add_noise(buf, rng, t, 0.006, 0.08, lowpass=0.3, decay=8.0)
    return _finish(_reverb(buf, mix=0.28, decay=0.78), peak=0.75, fade_out=0.4)


def phone_vibrate(duration, params, rng):
    buf = _blank(duration)
    bursts = min(6, max(1, int(params.get("count", 2))))
    gap = duration / bursts
    for k in range(bursts):
        start = k * gap + 0.03
        dur = min(0.55, gap * 0.72)
        n0 = int(start * SAMPLE_RATE)
        n = int(dur * SAMPLE_RATE)
        for i in range(n):
            idx = n0 + i
            if idx >= len(buf):
                break
            t = i / SAMPLE_RATE
            buzz = math.sin(2 * math.pi * 175 * _pitch(params) * t)
            am = 0.6 + 0.4 * math.sin(2 * math.pi * 28 * t)
            env = min(1.0, i / (0.02 * SAMPLE_RATE)) * min(1.0, (n - i) / (0.03 * SAMPLE_RATE))
            buf[idx] += 0.55 * buzz * am * env + rng.uniform(-0.05, 0.05) * env
    return _finish(buf, peak=0.8)


def notification(duration, params, rng):
    buf = _blank(duration)
    base = 1046.5 * _pitch(params)  # C6
    _add_tone(buf, 0.02, duration * 0.55, base, 0.5, decay=3.0)
    _add_tone(buf, duration * 0.32, duration * 0.6, base * 1.335, 0.5, decay=3.0)
    _add_tone(buf, duration * 0.32, duration * 0.4, base * 2.67, 0.1, decay=4.5)
    return _finish(buf, peak=0.8)


def page_flip(duration, params, rng):
    buf = _blank(duration)
    flips = min(6, max(1, int(params.get("count", 1))))
    gap = duration / flips
    for k in range(flips):
        start = k * gap
        n0 = int(start * SAMPLE_RATE)
        n = int(gap * 0.85 * SAMPLE_RATE)
        lp = 0.0
        prev = 0.0
        for i in range(n):
            idx = n0 + i
            if idx >= len(buf):
                break
            frac = i / max(1, n)
            a = 0.04 + 0.5 * math.sin(math.pi * frac)  # brightness sweeps up then down
            lp += a * (rng.uniform(-1, 1) - lp)
            env = math.sin(math.pi * frac) ** 1.5
            buf[idx] += (lp - prev * 0.6) * 1.5 * env
            prev = lp
    return _finish(buf, peak=0.8)


def heartbeat(duration, params, rng):
    bpm = min(160.0, max(35.0, float(params.get("bpm", 68))))
    interval = 60.0 / bpm
    buf = _blank(duration)
    t = 0.05
    while t < duration - 0.15:
        _add_tone(buf, t, 0.16, 58 * _pitch(params), 0.95, decay=6.0, freq_end=42)       # lub
        _add_tone(buf, t + 0.19, 0.13, 50 * _pitch(params), 0.65, decay=6.5, freq_end=38)  # dub
        _add_noise(buf, rng, t, 0.05, 0.12, lowpass=0.08, decay=8.0)
        t += interval
    return _finish(buf, peak=0.92)


def sub_impact(duration, params, rng):
    inten = _intensity(params, 0.9)
    buf = _blank(duration)
    _add_tone(buf, 0.0, duration, 92 * _pitch(params), 1.0 * inten,
              decay=2.4, freq_end=33)
    _add_noise(buf, rng, 0.0, 0.22, 0.55 * inten, lowpass=0.14, decay=7.0)
    _add_tone(buf, 0.0, 0.3, 185 * _pitch(params), 0.25 * inten, decay=6.0, freq_end=70)
    return _finish(buf, peak=0.96)


def tension_riser(duration, params, rng):
    buf = _blank(duration)
    n = len(buf)
    phase = 0.0
    lp = 0.0
    for i in range(n):
        frac = i / max(1, n)
        f = (110 + 660 * frac ** 2) * _pitch(params)
        phase += 2 * math.pi * f / SAMPLE_RATE
        lp += (0.02 + 0.35 * frac) * (rng.uniform(-1, 1) - lp)
        pulse_rate = 2 + 14 * frac
        pulse = 0.75 + 0.25 * math.sin(2 * math.pi * pulse_rate * i / SAMPLE_RATE)
        env = frac ** 1.6
        buf[i] = (0.5 * math.sin(phase) + 0.7 * lp) * env * pulse
    return _finish(buf, peak=0.9, fade_out=0.005)


# name -> (function, default duration seconds, kind)
def metal_scratch(duration, params, rng):
    """Key dragged across rusty iron: gritty stick-slip hiss + thin metal ring.

    params: count (strokes), radio (band-limited, as heard through the old radio).
    """
    n = len(_blank(duration))
    excite = [0.0] * n
    count = min(4, max(1, int(params.get("count", 1))))
    slot = duration / count
    grit = _highpass(_white(n, rng), 1200.0)
    for k in range(count):
        start = int((k * slot + 0.03) * SAMPLE_RATE)
        length = int(slot * rng.uniform(0.55, 0.72) * SAMPLE_RATE)
        chatter = rng.uniform(58.0, 86.0)
        for j in range(length):
            i = start + j
            if i >= n:
                break
            env = math.sin(math.pi * j / length) ** 0.6
            stick = 0.45 + 0.55 * abs(math.sin(math.pi * chatter * j / SAMPLE_RATE))
            excite[i] += grit[i] * env * stick
    ring = [_resonator(excite, f * _pitch(params), q) for f, q in ((2150.0, 22.0), (3420.0, 30.0))]
    buf = [0.55 * e + 0.5 * a + 0.3 * b for e, a, b in zip(excite, *ring)]
    if params.get("radio"):
        buf = _lowpass(_highpass(buf, 700.0), 3400.0, passes=2)
        _crackle(buf, rng, duration * 9, 0.08)
    buf = _reverb(buf, mix=0.14, decay=0.6)
    return _finish(buf, peak=0.75, fade_out=0.06)


def morning_birds(duration, params, rng):
    """Calm post-rain morning: soft air, sparse sparrow chirps, a few drips."""
    n = len(_blank(duration))
    air = _lowpass(_white(n, rng), 700.0, passes=2)
    buf = [0.35 * x for x in air]
    t = rng.uniform(0.3, 0.9)
    while t < duration - 0.6:
        base = rng.uniform(2600.0, 3900.0) * _pitch(params)
        for k in range(rng.randint(2, 4)):
            _add_tone(buf, t + k * 0.11, 0.07, base, 0.16, decay=3.0, freq_end=base * rng.uniform(1.15, 1.45))
        t += rng.uniform(0.9, 2.1)
    drip = rng.uniform(0.6, 1.4)
    while drip < duration - 0.3:
        _add_tone(buf, drip, 0.05, rng.uniform(900.0, 1300.0), 0.07, decay=9.0, freq_end=500.0)
        drip += rng.uniform(1.6, 3.2)
    return _finish(buf, peak=0.6, fade_in=0.2, fade_out=0.3)


def train_rumble(duration, params, rng):
    """Gemuruh kereta mendekat: derau rendah, ketukan sambungan rel, klakson samar."""
    distance = min(1.0, max(0.0, float(params.get("distance", 0.5))))
    n = len(_blank(duration))
    body = _lowpass(_white(n, rng), 230.0 - 90.0 * distance, passes=2)
    buf = [0.0] * n
    for i, x in enumerate(body):
        p = i / max(1, n - 1)
        swell = 0.25 + 0.75 * min(1.0, p / 0.6)
        buf[i] = x * 3.2 * swell
    beat = 0.62
    t = 0.3
    while t < duration - 0.3:  # "jegeg... jegeg" di sambungan rel
        for off in (0.0, 0.11):
            _add_noise(buf, rng, t + off, 0.06, 0.55 * (1.0 - 0.55 * distance), lowpass=0.12, decay=7.0)
            _add_tone(buf, t + off, 0.09, 92, 0.22 * (1.0 - 0.5 * distance), decay=5.0, freq_end=62)
        t += beat
    for f in (311.0, 370.0):  # klakson jauh dua nada
        _add_tone(buf, duration * 0.18, min(1.4, duration * 0.3), f * _pitch(params),
                  0.07 * (1.0 - 0.4 * distance), decay=1.2)
    buf = _lowpass(buf, 1500.0 - 900.0 * distance, passes=1)
    return _finish(buf, peak=0.85, fade_in=0.25, fade_out=0.45)


def window_tap(duration, params, rng):
    """Butir hujan mengetuk kaca jendela, makin rapat."""
    buf = _blank(duration)
    t = 0.04
    k = 0
    while t < duration - 0.08:
        f = rng.uniform(1700, 3100) * _pitch(params)
        _add_tone(buf, t, 0.035, f, rng.uniform(0.25, 0.6), decay=8.0, freq_end=f * 0.8)
        _add_noise(buf, rng, t, 0.012, rng.uniform(0.15, 0.35), lowpass=0.7, decay=9.0)
        k += 1
        t += rng.uniform(0.06, 0.34) / (1.0 + k * 0.05)
    return _finish(buf, peak=0.75, fade_out=0.05)


def wood_crack(duration, params, rng):
    """Papan kayu retak / patah."""
    buf = _blank(duration)
    for start, amp in ((0.01, 0.9), (0.09, 0.55), (0.21, 0.4)):
        _add_noise(buf, rng, start, 0.07, amp, lowpass=0.45, decay=9.0)
        _add_tone(buf, start, 0.18, 190 * _pitch(params), amp * 0.5, decay=6.0, freq_end=82)
    _crackle(buf, rng, 40, 0.35, 0.02, min(duration, 0.55))
    buf = _reverb(_lowpass(buf, 4200.0), mix=0.16, decay=0.6)
    return _finish(buf, peak=0.9, fade_out=0.15)


def cover_click(duration, params, rng):
    """Klik kait tutup baterai lalu gesekan pendek."""
    buf = _blank(duration)
    for start, f in ((0.02, 1450), (duration * 0.55, 980)):
        _add_noise(buf, rng, start, 0.018, 0.7, lowpass=0.6, decay=10.0)
        _add_tone(buf, start, 0.05, f * _pitch(params), 0.35, decay=8.0)
    _add_noise(buf, rng, 0.09, duration * 0.4, 0.2, lowpass=0.22, decay=1.5, highpass=True)
    return _finish(buf, peak=0.8)


RECIPES = {
    "train_rumble": (train_rumble, 4.0, "ambience"),
    "window_tap": (window_tap, 1.6, "sfx"),
    "wood_crack": (wood_crack, 0.9, "sfx"),
    "cover_click": (cover_click, 0.7, "sfx"),
    "rain_ambience": (rain_ambience, 12.0, "ambience"),
    "wind_night": (wind_night, 12.0, "ambience"),
    "thunder_rumble": (thunder_rumble, 4.0, "ambience"),
    "radio_static": (radio_static, 3.0, "sfx"),
    "radio_tune_on": (radio_tune_on, 1.2, "sfx"),
    "radio_voice_bed": (radio_voice_bed, 6.0, "ambience"),
    "metal_creak": (metal_creak, 2.4, "sfx"),
    "phone_wake": (phone_wake, 0.7, "sfx"),
    "splash_footsteps": (splash_footsteps, 3.0, "sfx"),
    "glass_crack": (glass_crack, 1.6, "sfx"),
    "door_slam": (door_slam, 1.2, "sfx"),
    "door_knock": (door_knock, 1.8, "sfx"),
    "footsteps": (footsteps, 3.0, "sfx"),
    "teacup_clink": (teacup_clink, 1.4, "sfx"),
    "pour_liquid": (pour_liquid, 2.5, "sfx"),
    "clock_tick": (clock_tick, 4.0, "sfx"),
    "fireworks": (fireworks, 3.5, "sfx"),
    "station_bell": (station_bell, 3.0, "sfx"),
    "chime": (chime, 2.5, "sfx"),
    "phone_vibrate": (phone_vibrate, 1.6, "sfx"),
    "notification": (notification, 1.0, "sfx"),
    "page_flip": (page_flip, 0.9, "sfx"),
    "heartbeat": (heartbeat, 4.0, "sfx"),
    "sub_impact": (sub_impact, 1.8, "sfx"),
    "tension_riser": (tension_riser, 3.0, "sfx"),
    "metal_scratch": (metal_scratch, 0.8, "sfx"),
    "morning_birds": (morning_birds, 12.0, "ambience"),
}

RECIPE_NAMES = sorted(RECIPES.keys())


def generate(recipe, duration_sec, params):
    fn, default_dur, _kind = RECIPES[recipe]
    duration = float(duration_sec) if duration_sec else default_dur
    duration = min(300.0, max(0.05, duration))
    params = dict(params or {})
    rng = random.Random(_seed_for(recipe, params))
    return fn(duration, params, rng), duration


def resolve_output_path(src):
    """Map a scenes.json sfx src to a safe path under public/audio/sfx/."""
    if not src or not isinstance(src, str):
        return None, "src kosong"
    s = src.strip().replace("\\", "/")
    if "://" in s or s.startswith("data:"):
        return None, "src URL tidak bisa di-generate lokal"
    s = s.lstrip("/")
    if s.lower().startswith("public/"):
        s = s[len("public/"):]
    if s.lower().startswith("audio/sfx/"):
        rel = s[len("audio/sfx/"):]
    elif "/" not in s:
        rel = s
    else:
        rel = os.path.basename(s)
    parts = [p for p in rel.split("/") if p not in ("", ".", "..")]
    if not parts:
        return None, "nama file src tidak valid"
    name = parts[-1]
    if not name.lower().endswith(".wav"):
        name = os.path.splitext(name)[0] + ".wav"
    parts[-1] = name
    return os.path.join(SFX_DIR, *parts), None


def build_from_scenes(scenes_path, force=False):
    with open(scenes_path, "r", encoding="utf-8") as fh:
        data = json.load(fh)
    cues = ((data.get("audio") or {}).get("sfx")) or []
    created, skipped, errors = [], [], []
    seen = set()
    for cue in cues:
        if not isinstance(cue, dict):
            continue
        cue_id = cue.get("id", "?")
        recipe = cue.get("recipe")
        if not recipe:
            skipped.append((cue_id, "tanpa recipe (file manual)"))
            continue
        if recipe not in RECIPES:
            errors.append(
                "audio.sfx '%s': recipe '%s' tidak dikenal. Tambahkan fungsi "
                "resep baru '%s' ke scripts/build_sfx.py, atau pakai salah "
                "satu: %s" % (cue_id, recipe, recipe, ", ".join(RECIPE_NAMES)))
            continue
        out_path, err = resolve_output_path(cue.get("src"))
        if err:
            errors.append("audio.sfx '%s': %s" % (cue_id, err))
            continue
        if out_path in seen:
            skipped.append((cue_id, "src sama dengan cue sebelumnya"))
            continue
        seen.add(out_path)
        if os.path.exists(out_path) and not force:
            skipped.append((cue_id, "sudah ada: %s" % os.path.relpath(out_path, REPO_ROOT)))
            continue
        samples, duration = generate(recipe, cue.get("durationSec"), cue.get("params"))
        _write_wav(out_path, samples)
        created.append((cue_id, recipe, os.path.relpath(out_path, REPO_ROOT), duration))
    for cue_id, recipe, rel, duration in created:
        print("CREATED  %-24s recipe=%-16s %6.2fs  %s" % (cue_id, recipe, duration, rel))
    for cue_id, why in skipped:
        print("SKIPPED  %-24s %s" % (cue_id, why))
    for err in errors:
        print("ERROR    %s" % err)
    print("Selesai: %d dibuat, %d dilewati, %d error." % (len(created), len(skipped), len(errors)))
    return 1 if errors else 0


def self_test():
    tmp_dir = os.path.join(REPO_ROOT, ".sfx_selftest_tmp")
    os.makedirs(tmp_dir, exist_ok=True)
    failures = []
    try:
        for name in RECIPE_NAMES:
            _fn, default_dur, kind = RECIPES[name]
            duration = min(default_dur, 2.0)
            params = {"seed": 42}
            if name == "rain_ambience":
                params["profile"] = "bridge_night"
            if name == "footsteps":
                params.update({"surface": "wet_pavement", "pace": "walk"})
            samples, _ = generate(name, duration, params)
            path = os.path.join(tmp_dir, name + ".wav")
            _write_wav(path, samples)
            with wave.open(path, "rb") as wf:
                frames = wf.getnframes()
                ok = (wf.getnchannels() == 1 and wf.getsampwidth() == 2
                      and wf.getframerate() == SAMPLE_RATE and frames > 0)
            peak = max(abs(s) for s in samples) if samples else 0.0
            status = "OK " if ok and peak > 0.01 else "FAIL"
            if status == "FAIL":
                failures.append(name)
            print("%s %-16s %-8s %5.2fs frames=%-7d peak=%.3f"
                  % (status, name, kind, duration, frames, peak))
    finally:
        for fname in os.listdir(tmp_dir):
            os.remove(os.path.join(tmp_dir, fname))
        os.rmdir(tmp_dir)
    if failures:
        print("SELF-TEST GAGAL: %s" % ", ".join(failures))
        return 1
    print("SELF-TEST OK: %d resep terverifikasi (folder temporary sudah dihapus)."
          % len(RECIPE_NAMES))
    return 0


def main():
    parser = argparse.ArgumentParser(
        description="Generate procedural SFX/ambience .wav files from scenes.json audio.sfx cues.")
    parser.add_argument("scenes", nargs="?", help="Path ke scenes.json episode.")
    parser.add_argument("--force", action="store_true",
                        help="Generate ulang walau file .wav sudah ada.")
    parser.add_argument("--self-test", action="store_true",
                        help="Uji semua resep di folder temporary lalu hapus.")
    parser.add_argument("--list-recipes", action="store_true",
                        help="Tampilkan daftar resep yang tersedia.")
    args = parser.parse_args()
    if args.list_recipes:
        for name in RECIPE_NAMES:
            _fn, dur, kind = RECIPES[name]
            print("%-16s %-8s default %.1fs" % (name, kind, dur))
        return 0
    if args.self_test:
        return self_test()
    if not args.scenes:
        parser.error("butuh path scenes.json, atau pakai --self-test / --list-recipes")
    if not os.path.exists(args.scenes):
        print("ERROR: file tidak ditemukan: %s" % args.scenes)
        return 2
    return build_from_scenes(args.scenes, force=args.force)


if __name__ == "__main__":
    raise SystemExit(main())
