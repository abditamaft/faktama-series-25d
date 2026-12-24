import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { getCharacter } from "./characters/registry";
import type {
  ChibiExpression,
  ChibiHeldProp,
  ChibiProp,
} from "./characters/types";
import { AtmosphereFX } from "./engine/AtmosphereFX";
import { AudioTrackLayer } from "./engine/AudioTrackLayer";
import { CameraRig, OtsForegroundBlur } from "./engine/CameraRig";
import { CutoutCharacter25D } from "./engine/CutoutCharacter25D";
import { DualFontSubtitle, HookTitleCard } from "./engine/DualFontSubtitle";
import { MOOD_THEMES } from "./engine/mood";
import { ToonWorld } from "./engine/ToonWorld";
import { WatermarkFaktama } from "./engine/WatermarkFaktama";
import { SET_REGISTRY } from "./sets";
import type { CharacterPlacement, EpisodeData, ShotConfig } from "./types/scene";

function resolveExpressionAndProp(
  placement: CharacterPlacement,
  localFrame: number
): {
  expression: ChibiExpression;
  heldProp: ChibiHeldProp | undefined;
  prop: ChibiProp | undefined;
} {
  let expression = placement.expression;
  let heldProp = placement.heldProp;
  let prop = placement.prop;

  if (placement.expressionKeyframes && placement.expressionKeyframes.length > 0) {
    const sorted = [...placement.expressionKeyframes].sort(
      (a, b) => a.frame - b.frame
    );
    for (const kf of sorted) {
      if (localFrame >= kf.frame) {
        expression = kf.expression;
        if (kf.heldProp !== undefined) heldProp = kf.heldProp;
        if (kf.prop !== undefined) prop = kf.prop;
      }
    }
  }
  return { expression, heldProp, prop };
}

const ShotRenderer: React.FC<{ shot: ShotConfig }> = ({ shot }) => {
  const localFrame = useCurrentFrame();
  const mood = MOOD_THEMES[shot.mood];
  const SetComponent = SET_REGISTRY[shot.setId];

  return (
    <ToonWorld
      mood={shot.mood}
      overlay={
        <>
          <AtmosphereFX effects={shot.atmosphere} mood={shot.mood} />
          <OtsForegroundBlur
            enabled={Boolean(shot.camera?.otsBlur)}
            side={shot.camera?.otsBlurSide ?? "left"}
          />
          <HookTitleCard
            config={shot.hookTitle}
            durationInFrames={shot.durationInFrames}
          />
          <DualFontSubtitle segments={shot.subtitles} />
        </>
      }
    >
      <CameraRig
        config={shot.camera}
        durationInFrames={shot.durationInFrames}
      />
      <SetComponent
        mood={mood}
        durationInFrames={shot.durationInFrames}
        options={shot.setOptions}
      />
      {shot.characters.map((placement, idx) => {
        const baseProfile = getCharacter(placement.id);
        const profile =
          placement.faceShape || placement.eyeLayout
            ? {
                ...baseProfile,
                ...(placement.faceShape
                  ? { faceShape: placement.faceShape }
                  : {}),
                ...(placement.eyeLayout
                  ? { eyeLayout: placement.eyeLayout }
                  : {}),
              }
            : baseProfile;
        const { expression, heldProp, prop } = resolveExpressionAndProp(
          placement,
          localFrame
        );
        return (
          <CutoutCharacter25D
            key={`${placement.id}-${idx}`}
            profile={profile}
            expression={expression}
            facing={placement.facing ?? "front"}
            heldProp={heldProp}
            prop={prop}
            mood={mood}
            position={[placement.x, placement.y ?? 0, placement.z]}
            scale={placement.scale ?? 1}
            swayDeg={placement.swayDeg ?? 1.8}
            phaseOffset={placement.phaseOffset ?? idx * 1.1}
            reflect={placement.reflect ?? shot.mood === "midnight_teal"}
          />
        );
      })}
    </ToonWorld>
  );
};

export type VideoCompositionProps = {
  episode: EpisodeData;
};

/**
 * Primary reusable composition for Faktama Series 2.5D:
 * - Mounts only the active shot via <Sequence> to keep GPU VRAM flat (RTX 3050 4GB)
 * - Persistent episode-level HookTitleCard synchronized across hard-cuts
 * - Safe-guarded modular AudioTrackLayer (VO / auto-ducked BGM / SFX cues)
 * - Top-left `SUGOINIME` watermark overlay
 */
export const VideoComposition: React.FC<VideoCompositionProps> = ({
  episode,
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#040818" }}>
      {episode.shots.map((shot) => (
        <Sequence
          key={shot.id}
          from={shot.startFrame}
          durationInFrames={shot.durationInFrames}
        >
          <ShotRenderer shot={shot} />
        </Sequence>
      ))}
      <HookTitleCard
        config={episode.hookTitle}
        durationInFrames={episode.durationInFrames}
      />
      <AudioTrackLayer
        audio={episode.audio}
        totalFrames={episode.durationInFrames}
      />
      {episode.showWatermark !== false && <WatermarkFaktama />}
    </AbsoluteFill>
  );
};
