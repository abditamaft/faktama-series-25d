import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import {
  renderChibiReflectionCanvas,
  renderChibiSpriteCanvas,
  SPRITE_ASPECT,
  SPRITE_FEET_BOTTOM_FRAC,
  SPRITE_VIEW_H,
  SPRITE_VIEW_W,
} from "../characters/spriteBuilder";
import { ContactAO, shadingFor, useDioramaLighting } from "../sets/dioramaLighting";
import { softBokehTexture, tearTexture } from "../sets/cartoonTextures";
import type {
  ArmPose,
  CharacterDefinition,
  CharacterExpression,
  CharacterFacing,
  CharacterRenderOptions,
  HeldProp,
  LegacyProp,
  MotionStyle,
  OutfitDefinition,
  RimSide,
} from "../characters/types";
import type { MoodTheme } from "./mood";

export interface CutoutCharacter25DProps {
  profile: CharacterDefinition;
  outfit?: OutfitDefinition;
  expression: CharacterExpression;
  facing?: CharacterFacing;
  heldProp?: HeldProp;
  prop?: LegacyProp;
  armPose?: ArmPose;
  mood: MoodTheme;
  position?: [number, number, number];
  scale?: number;
  /** Calm pendulum sway amplitude in degrees (default 1.3°) */
  swayDeg?: number;
  /** Deterministic auto-blink (~3.0–4.5s, 3–4 frame duration, off on closed/crying expressions) */
  autoBlink?: boolean;
  /** Force closed eyes (used to hide expression swaps) */
  forceBlink?: boolean;
  /** Subtle deterministic micro-motion profile (default "calm") */
  motionStyle?: MotionStyle;
  /** Shot-local frame for one-shot impact_pop (1.0 -> 1.035 -> 1.0 over 5 frames) */
  motionTriggerFrame?: number;
  /** Optional overall opacity (0..1) for ghost memory silhouettes */
  opacity?: number;
  /** Optional sprite blur in canvas px (for foreground OTS silhouettes / distant NPCs) */
  blurPx?: number;
  /** Directional rim highlight side synced to scene mood */
  rimSide?: RimSide;
  /** Phase offset in radians for natural variation between characters */
  phaseOffset?: number;
  /** Render real softly-blurred mirrored floor reflection below feet */
  reflect?: boolean;
  /** Opacity of mirrored reflection */
  reflectionOpacity?: number;
  /** Base height of standee in world units (default 2.38) */
  baseHeight?: number;
  /** Base render order (default 4; lowered automatically for background NPC layers) */
  renderOrderBase?: number;
  /** Optional tint color multiply for atmospheric desaturation/depth */
  tintColor?: string;
  /** Soft memory glow behind the standee (main cast only, never NPCs) */
  glowColor?: string;
  /** Shot-local [start, end) frames where the mouth moves */
  talkRanges?: [number, number][];
  /** Shot-local frame where a soft tear starts rolling */
  tearStartFrame?: number;
  /** Warm transparent memory silhouette */
  ghost?: "gold";
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function stringSeed(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 9973;
  }
  return h;
}

function shouldBlinkAtFrame(
  frame: number,
  fps: number,
  enabled: boolean,
  expression: CharacterExpression,
  facing: CharacterFacing,
  seed: number
): boolean {
  if (!enabled || facing === "back") return false;
  if (
    expression === "merem_tenang" ||
    expression === "tertawa" ||
    expression === "merem" ||
    expression === "menangis"
  ) {
    return false;
  }
  const periodFrames = Math.round((3.0 + hash01(seed * 1.37) * 1.5) * fps); // 90..135 @ 30fps
  const blinkLen = hash01(seed * 3.11) > 0.5 ? 4 : 3;
  const offset = Math.round(hash01(seed * 2.19) * 45) + 18;
  const phase = (frame + offset) % periodFrames;
  return phase >= periodFrames - blinkLen;
}

function makeTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Cartoon tear rolling from the eye to the chin */
const Tear: React.FC<{
  startFrame: number;
  width: number;
  height: number;
  centerY: number;
}> = ({ startFrame, width, height, centerY }) => {
  const frame = useCurrentFrame();
  const local = frame - startFrame;
  if (local < 0) return null;
  const tex = tearTexture();
  const at = (vx: number, vy: number): [number, number, number] => [
    (vx / SPRITE_VIEW_W - 0.5) * width,
    centerY + (0.5 - vy / SPRITE_VIEW_H) * height,
    0.012,
  ];
  return (
    <>
      {[
        { delay: 0, x: 198 },
        { delay: 26, x: 316 },
      ].map((drop) => {
        const l = local - drop.delay;
        if (l < 0) return null;
        const p = Math.min(1, l / 46);
        const eased = p * p * (3 - 2 * p);
        const grow = Math.min(1, l / 10);
        const fade = l > 40 ? Math.max(0, 1 - (l - 40) / 12) : 1;
        return (
          <mesh
            key={drop.x}
            position={at(drop.x - 4 * eased, 274 + 66 * eased)}
            scale={[0.6 + 0.4 * grow, 0.5 + 0.5 * grow, 1]}
            renderOrder={8}
          >
            <planeGeometry args={[0.062, 0.096]} />
            <meshBasicMaterial map={tex} transparent opacity={fade} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </>
  );
};

/**
 * 2.5D Parametric Character Standee:
 * - Flat cartoon colors (unlit) with #1b161e ink outline + thin ONE-SIDE rim baked in the sprite
 * - Walk/run cycle, lip movement, blink on expression change, rolling tear
 * - Warm gold memory silhouette, ghost opacity, cached OTS/depth blur
 * - Alpha-tested shadow casting & optional blurred floor reflection
 */
export const CutoutCharacter25D: React.FC<CutoutCharacter25DProps> = ({
  profile,
  outfit,
  expression,
  facing = "front",
  heldProp,
  prop,
  armPose = "default_calm",
  mood,
  position = [0, 0, 0],
  scale = 1,
  swayDeg = 1.3,
  autoBlink = true,
  forceBlink = false,
  motionStyle = "calm",
  motionTriggerFrame,
  opacity = 1,
  blurPx = 0,
  rimSide,
  phaseOffset = 0,
  reflect = false,
  reflectionOpacity = 0.46,
  baseHeight = 2.38,
  renderOrderBase = 4,
  tintColor = "#ffffff",
  glowColor,
  talkRanges,
  tearStartFrame,
  ghost,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const lighting = useDioramaLighting();
  // Self-shading and rim follow the set's real light source
  const lit = lighting ? shadingFor(lighting, position[0]) : null;

  const resolvedOutfit = outfit ?? profile.defaultOutfit;
  const blinkSeed = useMemo(
    () => stringSeed(profile.id) + Math.round(phaseOffset * 100),
    [profile.id, phaseOffset]
  );
  const closedExpression =
    expression === "merem_tenang" || expression === "tertawa" || expression === "merem";
  const blink =
    (forceBlink && !closedExpression && facing !== "back") ||
    shouldBlinkAtFrame(frame, fps, autoBlink, expression, facing, blinkSeed);

  // 8 poses per cycle. Cycle lengths follow the footstep SFX (run: a step every
  // 9 frames, walk: every 16.5 frames), with contact poses landing on the hits.
  const running = motionStyle === "run_bob";
  const cycleFrames = running ? 18 : 33;
  const gait =
    running || motionStyle === "walk_bob"
      ? (Math.floor((((frame - 3 + cycleFrames) % cycleFrames) * 8) / cycleFrames) % 8) + 1
      : 0;

  const talking = talkRanges?.find(([a, b]) => frame >= a && frame < b);
  const mouthOpen = Boolean(talking) && facing !== "back" && (frame - talking![0]) % 7 < 4;

  const effectiveRimSide: RimSide =
    lit?.rimSide ?? rimSide ?? (mood.rimPosition[0] < 0 ? "left" : "right");
  const isOvercast = mood.id === "overcast_day";
  const rimColor =
    ghost === "gold" ? "#fff0c4" : isNight ? "#a9c8f5" : isOvercast ? "#e8eefa" : "#ffe4ab";

  const renderOptions: CharacterRenderOptions = {
    outfit: resolvedOutfit,
    expression,
    facing,
    heldProp,
    prop,
    armPose,
    blink,
    gait,
    running,
    mouthOpen,
    rimSide: effectiveRimSide,
    rimColor,
    goldSilhouette: ghost === "gold",
    shade:
      lighting && lit && !ghost
        ? { side: lit.shadeSide, ...lighting.shade }
        : undefined,
    canopyGlow: lighting?.canopyGlow,
    blurPx,
  };
  // renderChibiSpriteCanvas is cached per full state, so this is cheap per frame
  const spriteCanvas = renderChibiSpriteCanvas(profile, renderOptions);
  // Sets with a planar puddle reflector mirror the standee for real
  const fakeReflection = reflect && !lighting?.planarReflection;
  const reflCanvas = fakeReflection ? renderChibiReflectionCanvas(profile, renderOptions) : null;

  const spriteTexture = useMemo(() => makeTexture(spriteCanvas), [spriteCanvas]);
  const reflTexture = useMemo(
    () => (reflCanvas ? makeTexture(reflCanvas) : null),
    [reflCanvas]
  );

  const depthMaterial = useMemo(
    () =>
      new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: spriteTexture,
        alphaTest: 0.5,
      }),
    [spriteTexture]
  );

  useEffect(() => () => spriteTexture.dispose(), [spriteTexture]);
  useEffect(() => () => reflTexture?.dispose(), [reflTexture]);
  useEffect(() => () => depthMaterial.dispose(), [depthMaterial]);

  // Flat cartoon colors with a gentle mood multiply (deterministic, never washed out)
  const surfaceColor = useMemo(() => {
    const base = new THREE.Color(
      ghost === "gold" ? "#ffffff" : isNight ? "#c6d0ea" : isOvercast ? "#eef0f4" : "#fff3e6"
    );
    return base.multiply(new THREE.Color(tintColor));
  }, [ghost, isNight, isOvercast, tintColor]);
  // Depth tint instead of receiveShadow: dims gently under canopies / passing posts
  const zone = lighting?.zoneTint ? lighting.zoneTint(position[0], t) : 1;
  const zonedColor = zone === 1 ? surfaceColor : surfaceColor.clone().multiplyScalar(zone);
  // Where the lit dial of a carried radio sits (sprite view px), for its halo
  const radioPart = heldProp === "radio" || heldProp === "portable_radio" || prop === "radio";
  let dial: [number, number] | null = null;
  if (!ghost && facing !== "back") {
    if (armPose === "hold_umbrella_radio") {
      dial = facing === "front" ? [197, 497] : [236, 496];
    } else if (radioPart && facing === "front") {
      dial = [283, 459];
    }
    if (dial && facing === "left") dial = [SPRITE_VIEW_W - dial[0], dial[1]];
  }
  // Feet leave the ground in the flight poses of the run
  const airborne = running && (gait === 4 || gait === 8);

  const width = baseHeight * SPRITE_ASPECT;
  const centerY = baseHeight * (0.5 - SPRITE_FEET_BOTTOM_FRAC);

  const clampedOpacity = Math.max(0, Math.min(1, opacity));
  const isGhost = clampedOpacity < 0.98;
  const isBlurred = blurPx > 0.05;

  const swayRad = (Math.max(0.4, Math.min(2.4, swayDeg)) * Math.PI) / 180;
  let swayZ = Math.sin(t * 1.4 + phaseOffset) * swayRad;
  const breathWave = Math.sin(t * 2.15 + phaseOffset);
  let scaleYMul = 1 + breathWave * 0.012;
  let scaleXMul = 1 - breathWave * 0.004;
  let offsetX = 0;
  let offsetY = 0;

  if (motionStyle === "walk_bob" || motionStyle === "run_bob") {
    // Bob, lean and limb swing are drawn inside the sprite's gait cycle
    swayZ = 0;
    scaleYMul = 1;
    scaleXMul = 1;
  } else if (motionStyle === "tremble") {
    offsetX = Math.sin(frame * 1.93 + phaseOffset) * 0.008;
    offsetY = Math.cos(frame * 2.71 + phaseOffset) * 0.004;
    swayZ *= 0.4;
  } else if (motionStyle === "impact_pop") {
    const d = frame - (motionTriggerFrame ?? 0);
    if (d >= 0 && d < 8) {
      // One-shot squash & pop
      const pop = Math.sin((d / 7) * Math.PI) * 0.045;
      scaleXMul *= 1 + pop * 0.5;
      scaleYMul *= 1 + pop;
    }
  }

  return (
    <group position={[position[0] + offsetX, position[1] + offsetY, position[2]]}>
      {!isGhost && !isBlurred && position[1] <= 0.05 && (
        <ContactAO
          position={[0, 0.021 - offsetY, 0.02]}
          size={airborne ? [0.82 * scale, 0.34 * scale] : [1.12 * scale, 0.5 * scale]}
          opacity={(isNight ? 0.82 : 0.62) * (airborne ? 0.45 : 1)}
        />
      )}

      {(glowColor || ghost === "gold") && (
        <mesh position={[0, centerY * scale, -0.05]} renderOrder={renderOrderBase - 1}>
          <planeGeometry args={[2.3 * scale, 2.9 * scale]} />
          <meshBasicMaterial
            map={softBokehTexture(glowColor ?? "#ffd98a")}
            transparent
            opacity={clampedOpacity * (0.5 + Math.sin(t * 2.4) * 0.06)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      <group
        rotation={[0, 0, swayZ]}
        scale={[scale * scaleXMul, scale * scaleYMul, scale]}
      >
        <mesh
          position={[0, centerY, 0]}
          castShadow={!isGhost && !isBlurred}
          customDepthMaterial={!isGhost && !isBlurred ? depthMaterial : undefined}
          renderOrder={renderOrderBase}
        >
          <planeGeometry args={[width, baseHeight]} />
          <meshBasicMaterial
            map={spriteTexture}
            color={zonedColor}
            // the standee must cast from both faces, or front lights give no shadow
            shadowSide={THREE.DoubleSide}
            alphaTest={isGhost || isBlurred ? 0.02 : 0.5}
            transparent={isGhost || isBlurred}
            opacity={clampedOpacity}
            depthWrite={!isGhost && !isBlurred}
            toneMapped={false}
          />
        </mesh>
        {dial && (
          <mesh
            position={[
              (dial[0] / SPRITE_VIEW_W - 0.5) * width,
              centerY + (0.5 - dial[1] / SPRITE_VIEW_H) * baseHeight,
              0.01,
            ]}
            renderOrder={renderOrderBase + 1}
          >
            <planeGeometry args={[0.46, 0.36]} />
            <meshBasicMaterial
              map={softBokehTexture("#ffae3c")}
              transparent
              opacity={(isNight ? 0.42 : 0.2) + Math.sin(t * 5.3) * 0.04}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        )}
        {typeof tearStartFrame === "number" && facing === "front" && (
          <Tear startFrame={tearStartFrame} width={width} height={baseHeight} centerY={centerY} />
        )}
      </group>

      {fakeReflection && reflTexture && !isGhost && (
        <group
          position={[0, -0.015, 0.04]}
          rotation={[0, 0, -swayZ]}
          scale={[scale * scaleXMul, -scale * scaleYMul * 0.92, scale]}
        >
          <mesh position={[0, centerY, 0]} renderOrder={2}>
            <planeGeometry args={[width, baseHeight]} />
            <meshBasicMaterial
              map={reflTexture}
              transparent
              opacity={reflectionOpacity * clampedOpacity}
              color={isNight ? "#8fabd8" : "#ffdfba"}
              depthTest={false}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
