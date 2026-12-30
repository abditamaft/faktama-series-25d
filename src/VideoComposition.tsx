import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { NpcFigure } from "./characters/NpcFigure";
import { resolveCharacter, resolveCharacterOutfit } from "./characters/registry";
import type {
  CharacterDefinition,
  ArmPose,
  CharacterExpression,
  HeldProp,
  LegacyProp,
  MotionStyle,
  NpcPlacement,
} from "./characters/types";
import { AtmosphereFX } from "./engine/AtmosphereFX";
import { ShotFx } from "./engine/ShotFx";
import { AudioTrackLayer } from "./engine/AudioTrackLayer";
import { CameraRig, OtsForegroundBlur } from "./engine/CameraRig";
import { CutoutCharacter25D } from "./engine/CutoutCharacter25D";
import { DualFontSubtitle, HookTitleCard } from "./engine/DualFontSubtitle";
import { EndingCard } from "./engine/EndingCard";
import { FONT_SANS } from "./engine/fonts";
import { MOOD_THEMES } from "./engine/mood";
import { ToonWorld } from "./engine/ToonWorld";
import { resolveSetLighting } from "./sets/dioramaLighting";
import { WatermarkFaktama } from "./engine/WatermarkFaktama";
import { SET_REGISTRY } from "./sets";
import type {
  AtmosphereConfig,
  CameraConfig,
  CharacterPlacement,
  EpisodeData,
  LightingDimOutConfig,
  MoodPreset,
  SetId,
  ShotConfig,
} from "./types/scene";

/** Linear travel from (x, z) to moveTo: locomotion must cover real ground */
function resolvePosition(
  placement: CharacterPlacement,
  localFrame: number,
  durationInFrames: number
): [number, number, number] {
  const y = placement.y ?? 0;
  const move = placement.moveTo;
  if (!move) return [placement.x, y, placement.z];
  const start = move.startFrame ?? 0;
  const end = Math.max(start + 1, move.endFrame ?? durationInFrames);
  const p = Math.max(0, Math.min(1, (localFrame - start) / (end - start)));
  return [
    placement.x + ((move.x ?? placement.x) - placement.x) * p,
    y,
    placement.z + ((move.z ?? placement.z) - placement.z) * p,
  ];
}

function resolveExpressionAndProp(
  placement: CharacterPlacement,
  localFrame: number
): {
  expression: CharacterExpression;
  heldProp: HeldProp | undefined;
  prop: LegacyProp | undefined;
  forceBlink: boolean;
  armPose: ArmPose | undefined;
  motionStyle: MotionStyle | undefined;
} {
  let expression = placement.expression;
  let armPose = placement.armPose;
  let motionStyle = placement.motionStyle;
  let heldProp = placement.heldProp;
  let prop = placement.prop;
  // A 3-frame blink right before an expression swap makes the change feel natural
  const forceBlink = Boolean(
    placement.expressionKeyframes?.some(
      (kf) => localFrame >= kf.frame - 3 && localFrame < kf.frame
    )
  );

  if (placement.expressionKeyframes && placement.expressionKeyframes.length > 0) {
    const sorted = [...placement.expressionKeyframes].sort(
      (a, b) => a.frame - b.frame
    );
    for (const kf of sorted) {
      if (localFrame >= kf.frame) {
        expression = kf.expression;
        if (kf.heldProp !== undefined) heldProp = kf.heldProp;
        if (kf.prop !== undefined) prop = kf.prop;
        if (kf.armPose !== undefined) armPose = kf.armPose;
        if (kf.motionStyle !== undefined) motionStyle = kf.motionStyle;
      }
    }
  }
  return { expression, heldProp, prop, forceBlink, armPose, motionStyle };
}

const LightingDimOutOverlay: React.FC<{ config?: LightingDimOutConfig }> = ({
  config,
}) => {
  const frame = useCurrentFrame();
  if (!config) return null;

  const duration = Math.max(1, config.durationFrames ?? 30);
  const targetOpacity = Math.max(0, Math.min(1, config.targetOpacity ?? 0.72));
  const opacity = interpolate(
    frame,
    [config.startFrame, config.startFrame + duration],
    [0, targetOpacity],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );
  if (opacity <= 0.002) return null;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        backgroundColor: config.color ?? "#020510",
        opacity,
      }}
    />
  );
};

interface ScenePaneProps {
  moodId: MoodPreset;
  setId: SetId;
  durationInFrames: number;
  characters: CharacterPlacement[];
  npcs?: NpcPlacement[];
  camera?: CameraConfig;
  atmosphere?: AtmosphereConfig[];
  setOptions?: Record<string, unknown>;
  episodeCast?: Record<string, CharacterDefinition>;
  storySlug?: string;
  widthOverride?: number;
  heightOverride?: number;
  overlayExtra?: React.ReactNode;
  lookdev?: "unified3d";
}

const ScenePane: React.FC<ScenePaneProps> = ({
  moodId,
  setId,
  durationInFrames,
  characters,
  npcs,
  camera,
  atmosphere,
  setOptions,
  episodeCast,
  storySlug,
  widthOverride,
  heightOverride,
  overlayExtra,
  lookdev,
}) => {
  const localFrame = useCurrentFrame();
  const mood = MOOD_THEMES[moodId];
  const SetComponent = SET_REGISTRY[setId];
  const useDeckSplashes = setId === "jembatan_stasiun";
  const splashFx = useDeckSplashes
    ? atmosphere?.find((fx) => fx.type === "splashes")
    : undefined;
  const effectiveSetOptions = splashFx
    ? { ...setOptions, splashIntensity: splashFx.intensity ?? 1 }
    : setOptions;

  return (
    <ToonWorld
      mood={moodId}
      lighting={resolveSetLighting(setId, moodId, setOptions)}
      postFx={
        lookdev === "unified3d"
          ? { backgroundBlur: typeof setOptions?.dof === "number" ? setOptions.dof : 0 }
          : null
      }
      widthOverride={widthOverride}
      heightOverride={heightOverride}
      overlay={
        <>
          <AtmosphereFX
            effects={atmosphere}
            mood={moodId}
            hideSplashes={useDeckSplashes}
          />
          <OtsForegroundBlur
            enabled={Boolean(camera?.otsBlur)}
            side={camera?.otsBlurSide ?? "left"}
          />
          {overlayExtra}
          {typeof setOptions?.hudFrom === "number" && (
            <RangeHud from={setOptions.hudFrom} full={setOptions.hudFull as number | undefined} />
          )}
        </>
      }
    >
      <CameraRig config={camera} durationInFrames={durationInFrames} />
      <SetComponent
        mood={mood}
        durationInFrames={durationInFrames}
        options={effectiveSetOptions}
      />

      {npcs &&
        npcs.map((npc, idx) => (
          <NpcFigure key={`${npc.id}-${npc.seed}-${idx}`} npc={npc} mood={mood} />
        ))}

      {characters.map((placement, idx) => {
        const baseDef = resolveCharacter(placement.id, episodeCast, storySlug);
        const profile =
          placement.faceShape || placement.eyeStyle || placement.eyeLayout
            ? {
                ...baseDef,
                ...(placement.faceShape
                  ? { faceShape: placement.faceShape }
                  : {}),
                ...(placement.eyeStyle ? { eyeStyle: placement.eyeStyle } : {}),
                ...(placement.eyeLayout
                  ? {
                      eyeLayout:
                        placement.eyeLayout === "balanced"
                          ? baseDef.eyeLayout
                          : placement.eyeLayout,
                    }
                  : {}),
              }
            : baseDef;

        const outfit = resolveCharacterOutfit(
          profile,
          placement.outfit,
          placement.outfitOverride
        );

        const { expression, heldProp, prop, forceBlink, armPose, motionStyle } =
          resolveExpressionAndProp(placement, localFrame);

        return (
          <CutoutCharacter25D
            key={`${placement.id}-${idx}`}
            profile={profile}
            outfit={outfit}
            expression={expression}
            facing={placement.facing ?? "front"}
            heldProp={heldProp}
            prop={prop}
            armPose={armPose}
            tintColor={placement.tintColor}
            forceBlink={forceBlink}
            talkRanges={placement.talkRanges}
            tearStartFrame={placement.tearStartFrame}
            ghost={placement.ghost}
            glowColor={
              (placement.opacity ?? 1) < 0.9 && placement.tintColor
                ? placement.tintColor
                : undefined
            }
            mood={mood}
            position={resolvePosition(placement, localFrame, durationInFrames)}
            scale={placement.scale ?? 1}
            swayDeg={placement.swayDeg ?? 1.3}
            autoBlink={placement.autoBlink ?? true}
            motionStyle={motionStyle ?? "calm"}
            motionTriggerFrame={placement.motionTriggerFrame}
            opacity={placement.opacity ?? 1}
            blurPx={placement.blurPx ?? 0}
            rimSide={placement.rimSide}
            phaseOffset={placement.phaseOffset ?? idx * 1.1}
            reflect={placement.reflect ?? moodId === "midnight_teal"}
          />
        );
      })}
    </ToonWorld>
  );
};

/** Overlay tipis rentang siaran darurat (tipografi, bukan cutaway) */
const RangeHud: React.FC<{ from: number; full?: number }> = ({ from, full }) => {
  const frame = useCurrentFrame();
  if (frame < from) return null;
  const isFull = typeof full === "number" && frame >= full;
  const k = interpolate(frame, [from, from + 8], [0, 1], { extrapolateRight: "clamp" });
  const bar = isFull ? interpolate(frame, [full as number, (full as number) + 30], [0, 1], { extrapolateRight: "clamp" }) : 0;
  return (
    <div
      style={{
        position: "absolute",
        top: 250,
        left: 150,
        right: 150,
        padding: "26px 0 30px",
        borderRadius: 36,
        background: "rgba(12,10,20,0.6)",
        textAlign: "center",
        opacity: k,
        fontFamily: FONT_SANS,
        color: "#fffdf8",
      }}
    >
      <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: "0.14em", color: "#ffd36a" }}>SIARAN DARURAT</div>
      <div style={{ fontSize: 92, fontWeight: 400, lineHeight: 1.15 }}>{isFull ? "22:00 – 22:20" : "22:00"}</div>
      <div style={{ margin: "8px 80px 0", height: 8, borderRadius: 4, background: "rgba(255,253,248,0.35)" }}>
        <div style={{ width: `${bar * 100}%`, height: 8, borderRadius: 4, background: "#ffd36a" }} />
      </div>
    </div>
  );
};

const EraLabelBadge: React.FC<{ label?: string; color?: string; align: "left" | "right" }> = ({
  label,
  color,
  align,
}) => {
  if (!label) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: 138,
        [align]: 28,
        pointerEvents: "none",
        fontFamily: FONT_SANS,
        fontWeight: 700,
        fontSize: 28,
        letterSpacing: "0.08em",
        color: color ?? "#ffffff",
        textShadow: "0 2px 12px rgba(0,0,0,0.85)",
      }}
    >
      {label}
    </div>
  );
};

const ShotRenderer: React.FC<{
  shot: ShotConfig;
  episodeCast?: Record<string, CharacterDefinition>;
  storySlug?: string;
  lookdev?: "unified3d";
}> = ({ shot, episodeCast, storySlug, lookdev }) => {
  const { width, height } = useVideoConfig();

  if (shot.splitScreen) {
    const split = shot.splitScreen;
    const isHorizontal = split.orientation === "horizontal";
    const ratio = Math.max(0.25, Math.min(0.75, split.splitRatio ?? 0.5));
    const dividerW = split.dividerWidthPx ?? 4;
    const dividerColor = split.dividerColor ?? "#f8cf4e";

    const w1 = isHorizontal ? width : Math.round(width * ratio);
    const h1 = isHorizontal ? Math.round(height * ratio) : height;
    const w2 = isHorizontal ? width : width - w1;
    const h2 = isHorizontal ? height - h1 : height;

    return (
      <AbsoluteFill>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: w1,
            height: h1,
            overflow: "hidden",
          }}
        >
          <ScenePane
            moodId={split.left.mood}
            setId={split.left.setId}
            durationInFrames={shot.durationInFrames}
            characters={split.left.characters}
            npcs={split.left.npcs}
            camera={split.left.camera}
            atmosphere={split.left.atmosphere}
            setOptions={split.left.setOptions}
            lookdev={lookdev}
            episodeCast={episodeCast}
            storySlug={storySlug}
            widthOverride={w1}
            heightOverride={h1}
            overlayExtra={
              <EraLabelBadge
                label={split.left.label}
                color={split.left.labelColor}
                align="left"
              />
            }
          />
        </div>
        <div
          style={{
            position: "absolute",
            left: isHorizontal ? 0 : w1,
            top: isHorizontal ? h1 : 0,
            width: w2,
            height: h2,
            overflow: "hidden",
          }}
        >
          <ScenePane
            moodId={split.right.mood}
            setId={split.right.setId}
            durationInFrames={shot.durationInFrames}
            characters={split.right.characters}
            npcs={split.right.npcs}
            camera={split.right.camera}
            atmosphere={split.right.atmosphere}
            setOptions={split.right.setOptions}
            lookdev={lookdev}
            episodeCast={episodeCast}
            storySlug={storySlug}
            widthOverride={w2}
            heightOverride={h2}
            overlayExtra={
              <EraLabelBadge
                label={split.right.label}
                color={split.right.labelColor}
                align="right"
              />
            }
          />
        </div>
        {/* Crisp divider line */}
        <div
          style={{
            position: "absolute",
            left: isHorizontal ? 0 : w1 - dividerW / 2,
            top: isHorizontal ? h1 - dividerW / 2 : 0,
            width: isHorizontal ? width : dividerW,
            height: isHorizontal ? dividerW : height,
            backgroundColor: dividerColor,
            boxShadow: "0 0 10px rgba(0,0,0,0.65)",
            pointerEvents: "none",
          }}
        />
        <LightingDimOutOverlay config={shot.lightingDimOut} />
        <ShotFx fx={shot.fx} durationInFrames={shot.durationInFrames} />
        <HookTitleCard
          config={shot.hookTitle}
          durationInFrames={shot.durationInFrames}
        />
        <DualFontSubtitle segments={shot.subtitles} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <ScenePane
        moodId={shot.mood}
        setId={shot.setId}
        durationInFrames={shot.durationInFrames}
        characters={shot.characters}
        npcs={shot.npcs}
        camera={shot.camera}
        atmosphere={shot.atmosphere}
        setOptions={shot.setOptions}
        lookdev={lookdev}
        episodeCast={episodeCast}
        storySlug={storySlug}
      />
      <LightingDimOutOverlay config={shot.lightingDimOut} />
      <ShotFx fx={shot.fx} durationInFrames={shot.durationInFrames} />
      <HookTitleCard
        config={shot.hookTitle}
        durationInFrames={shot.durationInFrames}
      />
      <DualFontSubtitle segments={shot.subtitles} />
    </AbsoluteFill>
  );
};

export type VideoCompositionProps = {
  episode: EpisodeData;
  /** Optional explicit cast override passed from Root.tsx */
  cast?: Record<string, CharacterDefinition>;
};

/**
 * Primary reusable composition for Faktama Series 2.5D:
 * - Supports parametric `episode.cast` / `cast.json` injection
 * - Mounts only the active shot via <Sequence> (RTX 3050 4GB safe)
 * - Dynamic data-driven `shot.npcs[]`, `splitScreen`, `lightingDimOut`
 * - Safe-guarded AudioTrackLayer & top-left `FAKTAMA` watermark
 */
const EpisodeHookCard: React.FC<{ episode: EpisodeData }> = ({ episode }) => {
  const globalFrame = useCurrentFrame();
  if (!episode.hookTitle) return null;
  const activeShot = episode.shots.find(
    (s) =>
      globalFrame >= s.startFrame &&
      globalFrame < s.startFrame + s.durationInFrames
  );
  if (activeShot?.hideHookTitle) return null;
  return (
    <HookTitleCard
      config={episode.hookTitle}
      durationInFrames={episode.durationInFrames}
    />
  );
};

export const VideoComposition: React.FC<VideoCompositionProps> = ({
  episode,
  cast,
}) => {
  const effectiveCast = cast ?? episode.cast;

  return (
    <AbsoluteFill style={{ backgroundColor: "#040818" }}>
      {episode.shots.map((shot) => (
        <Sequence
          key={shot.id}
          from={shot.startFrame}
          durationInFrames={shot.durationInFrames}
        >
          <ShotRenderer
            shot={shot}
            episodeCast={effectiveCast}
            storySlug={episode.storySlug}
            lookdev={episode.lookdev}
          />
        </Sequence>
      ))}
      <EpisodeHookCard episode={episode} />
      <EndingCard
        config={episode.endingCard}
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
