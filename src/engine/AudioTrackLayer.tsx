import React from "react";
import { Audio, interpolate, Sequence, staticFile } from "remotion";
import type { EpisodeAudioConfig } from "../types/scene";

function resolveAudioSrc(src: string): string {
  const trimmed = src.trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
    return trimmed;
  }
  const normalized = trimmed.replace(/^\/+/, "").replace(/^public\//i, "");
  return staticFile(normalized);
}

function hasValidSrc(src: string | undefined): src is string {
  return typeof src === "string" && src.trim().length > 0;
}

export interface AudioTrackLayerProps {
  audio?: EpisodeAudioConfig;
  totalFrames: number;
  /** Optional master override (false = completely muted/unmounted) */
  enabled?: boolean;
  /** Optional explicit override stating whether media assets exist on disk */
  audioAvailable?: boolean;
}

/**
 * Modular Remotion Audio Engine with strict safe-guards:
 * - Renders `null` cleanly whenever audio is disabled, ungenerated (`audioAvailable: false`),
 *   or clip `src` strings are empty — zero Studio/render errors without dummy files.
 * - Supports VO track, BGM with smooth auto-ducking curve around VO, and frame-locked SFX cues.
 * - SFX cues may carry procedural metadata (recipe/durationSec/params, see
 *   AudioSfxEvent) used by scripts/build_sfx.py to generate the .wav locally;
 *   this layer only plays `src` and ignores that metadata. BGM is always a
 *   manually supplied external .mp3, never generated.
 */
export const AudioTrackLayer: React.FC<AudioTrackLayerProps> = ({
  audio,
  totalFrames,
  enabled,
  audioAvailable,
}) => {
  if (!audio) return null;

  const isEnabled = enabled ?? audio.enabled ?? true;
  const isAvailable = audioAvailable ?? audio.audioAvailable ?? false;

  if (!isEnabled || !isAvailable) {
    return null;
  }

  const voConfig = audio.vo && hasValidSrc(audio.vo.src) ? audio.vo : undefined;
  const bgmConfig = audio.bgm && hasValidSrc(audio.bgm.src) ? audio.bgm : undefined;
  const sfxList = (audio.sfx ?? []).filter((item) => hasValidSrc(item.src));

  const voStart = voConfig?.startFrame ?? 0;
  const voEnd = voConfig
    ? voStart + (voConfig.durationFrames ?? Math.max(0, totalFrames - voStart))
    : -1;

  const computeBgmVolume = (frame: number): number => {
    if (!bgmConfig) return 0;
    const baseVol = bgmConfig.baseVolume ?? 0.28;
    const duckVol = bgmConfig.duckVolume ?? 0.09;
    const fadeIn = Math.max(1, bgmConfig.fadeInFrames ?? 24);
    const fadeOut = Math.max(1, bgmConfig.fadeOutFrames ?? 36);

    const fadeInGain = interpolate(frame, [0, fadeIn], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    const fadeOutGain = interpolate(
      frame,
      [Math.max(0, totalFrames - fadeOut), totalFrames],
      [1, 0],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }
    );

    let targetVol = baseVol;
    if (voConfig) {
      const ramp = 10;
      const duckIn = interpolate(frame, [voStart - ramp, voStart], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const duckOut = interpolate(frame, [voEnd, voEnd + ramp], [1, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const duckFactor = Math.min(duckIn, duckOut);
      targetVol = baseVol + (duckVol - baseVol) * duckFactor;
    }

    return Math.max(0, Math.min(1, targetVol * fadeInGain * fadeOutGain));
  };

  const speech = audio.speech ?? [];
  /** 1 during silence, `duck` while narration speaks (8-frame ramps) */
  const speechGain = (frame: number, duck: number): number => {
    let amount = 0;
    for (const [a, b] of speech) {
      if (frame < a - 8 || frame > b + 8) continue;
      const near = frame < a ? (frame - (a - 8)) / 8 : frame > b ? (b + 8 - frame) / 8 : 1;
      amount = Math.max(amount, near);
    }
    return 1 - (1 - duck) * amount;
  };

  return (
    <>
      {bgmConfig && (
        <Audio
          src={resolveAudioSrc(bgmConfig.src)}
          loop={bgmConfig.loop ?? true}
          volume={computeBgmVolume}
        />
      )}

      {voConfig && (
        <Sequence from={voStart} name="VO_Track">
          <Audio
            src={resolveAudioSrc(voConfig.src)}
            volume={voConfig.volume ?? 1.0}
          />
        </Sequence>
      )}

      {sfxList.map((event) => {
        const start = Math.max(0, Math.round(event.frame));
        const dur =
          event.durationFrames && event.durationFrames > 0
            ? Math.round(event.durationFrames)
            : undefined;
        return (
          <Sequence
            key={`${event.id}-${start}`}
            from={start}
            durationInFrames={dur}
            name={`SFX_${event.id}`}
          >
            <Audio
              src={resolveAudioSrc(event.src)}
              volume={(local) => {
                const base = event.volume ?? 0.65;
                const fadeIn = event.fadeInFrames ?? 0;
                const fadeOut = event.fadeOutFrames ?? 0;
                const gainIn = fadeIn > 0 ? Math.min(1, (local + 1) / fadeIn) : 1;
                const gainOut =
                  fadeOut > 0 && dur ? Math.min(1, Math.max(0, (dur - local) / fadeOut)) : 1;
                const gainDuck =
                  event.duck === undefined ? 1 : speechGain(start + local, event.duck);
                return Math.max(0, Math.min(1, base * gainIn * gainOut * gainDuck));
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
