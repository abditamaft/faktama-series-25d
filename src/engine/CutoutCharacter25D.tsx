import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import {
  renderChibiReflectionCanvas,
  renderChibiSilhouetteCanvas,
  renderChibiSpriteCanvas,
  SPRITE_ASPECT,
  SPRITE_FEET_BOTTOM_FRAC,
} from "../characters/spriteBuilder";
import { ContactShadow, INK_COLOR } from "../sets/cartoonPrimitives";
import type {
  ArmPose,
  CharacterDefinition,
  CharacterExpression,
  CharacterFacing,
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
  /** Opacity of mirrored reflection (default 0.58) */
  reflectionOpacity?: number;
  /** Base height of standee in world units (default 2.38) */
  baseHeight?: number;
  /** Base render order (default 4; lowered automatically for background NPC layers) */
  renderOrderBase?: number;
  /** Optional tint color multiply for atmospheric desaturation/depth */
  tintColor?: string;
}

const EXTRUSION_SLICES = 4;
const EXTRUSION_DEPTH = 0.036;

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

/**
 * 2.5D Parametric Character Standee (NO thick white sticker border):
 * - Deterministic autoBlink, realistic non-cartoony micro-motion profiles
 * - Directional mood-synced rim edge (`rimSide`: left | right | top | both)
 * - Ghost memory opacity & cached OTS/depth blur
 * - Real alpha-tested shadow casting & optional blurred floor reflection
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
  motionStyle = "calm",
  motionTriggerFrame,
  opacity = 1,
  blurPx = 0,
  rimSide,
  phaseOffset = 0,
  reflect = false,
  reflectionOpacity = 0.58,
  baseHeight = 2.38,
  renderOrderBase = 4,
  tintColor = "#ffffff",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const resolvedOutfit = outfit ?? profile.defaultOutfit;
  const blinkSeed = useMemo(
    () => stringSeed(profile.id) + Math.round(phaseOffset * 100),
    [profile.id, phaseOffset]
  );
  const blink = shouldBlinkAtFrame(
    frame,
    fps,
    autoBlink,
    expression,
    facing,
    blinkSeed
  );

  const spriteCanvas = useMemo(
    () =>
      renderChibiSpriteCanvas(profile, {
        outfit: resolvedOutfit,
        expression,
        facing,
        heldProp,
        prop,
        armPose,
        blink,
        blurPx,
        dieCutBorder: false,
      }),
    [profile, resolvedOutfit, expression, facing, heldProp, prop, armPose, blink, blurPx]
  );

  const silCanvas = useMemo(
    () =>
      renderChibiSilhouetteCanvas(profile, {
        outfit: resolvedOutfit,
        expression,
        facing,
        heldProp,
        prop,
        armPose,
        blink,
        blurPx,
        dieCutBorder: false,
      }),
    [profile, resolvedOutfit, expression, facing, heldProp, prop, armPose, blink, blurPx]
  );

  const reflCanvas = useMemo(() => {
    if (!reflect) return null;
    return renderChibiReflectionCanvas(profile, {
      outfit: resolvedOutfit,
      expression,
      facing,
      heldProp,
      prop,
      armPose,
      blink,
      blurPx,
      dieCutBorder: false,
    });
  }, [profile, resolvedOutfit, expression, facing, heldProp, prop, armPose, blink, blurPx, reflect]);

  const spriteTexture = useMemo(() => makeTexture(spriteCanvas), [spriteCanvas]);
  const silTexture = useMemo(() => makeTexture(silCanvas), [silCanvas]);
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
  useEffect(() => () => silTexture.dispose(), [silTexture]);
  useEffect(() => () => reflTexture?.dispose(), [reflTexture]);
  useEffect(() => () => depthMaterial.dispose(), [depthMaterial]);

  const width = baseHeight * SPRITE_ASPECT;
  const centerY = baseHeight * (0.5 - SPRITE_FEET_BOTTOM_FRAC);

  // Subtle realistic deterministic micro-motion (NO cartoony bouncing!)
  const clampedOpacity = Math.max(0, Math.min(1, opacity));
  const isGhost = clampedOpacity < 0.98;
  const isBlurred = blurPx > 0.05;

  let swayRad = (Math.max(0.4, Math.min(2.4, swayDeg)) * Math.PI) / 180;
  let swayZ = Math.sin(t * 1.4 + phaseOffset) * swayRad;
  const breathWave = Math.sin(t * 2.15 + phaseOffset);
  let scaleYMul = 1 + breathWave * 0.014;
  let scaleXMul = 1 - breathWave * 0.005;
  let offsetX = 0;
  let offsetY = 0;

  if (motionStyle === "walk_bob") {
    offsetY = Math.abs(Math.sin(t * 5.2 + phaseOffset)) * 0.048;
    swayZ = Math.sin(t * 5.2 + phaseOffset) * ((1.9 * Math.PI) / 180);
  } else if (motionStyle === "run_bob") {
    offsetY = Math.abs(Math.sin(t * 9.6 + phaseOffset)) * 0.088;
    swayZ = Math.sin(t * 9.6 + phaseOffset) * ((2.6 * Math.PI) / 180);
  } else if (motionStyle === "tremble") {
    // Subtle ±1.5px deterministic tremor (~0.008 world units)
    offsetX = Math.sin(frame * 1.93 + phaseOffset) * 0.008;
    offsetY = Math.cos(frame * 2.71 + phaseOffset) * 0.004;
    swayZ *= 0.4;
  } else if (motionStyle === "impact_pop") {
    const trig = motionTriggerFrame ?? 0;
    const d = frame - trig;
    if (d >= 0 && d < 5) {
      // One-shot 5-frame pop: 1.0 -> 1.035 -> 1.0
      const pop = Math.sin((d / 4) * Math.PI) * 0.035;
      scaleXMul *= 1 + pop;
      scaleYMul *= 1 + pop;
    }
  }

  const effectiveRimSide: RimSide =
    rimSide ?? (mood.rimPosition[0] < 0 ? "left" : "right");

  const rimOffsets = useMemo((): Array<[number, number]> => {
    switch (effectiveRimSide) {
      case "left":
        return [[-0.015, 0.004]];
      case "right":
        return [[0.015, 0.004]];
      case "top":
        return [[0, 0.016]];
      case "both":
        return [
          [-0.014, 0.004],
          [0.014, 0.004],
        ];
    }
  }, [effectiveRimSide]);

  // Clean dark #1b161e standee extrusion edge (NO thick glowing blue/white night halo!)
  const slices = useMemo(() => {
    const out: Array<{ z: number; shade: string }> = [];
    const inkBase = new THREE.Color(INK_COLOR);
    for (let i = 1; i <= EXTRUSION_SLICES; i++) {
      const frac = i / EXTRUSION_SLICES;
      const c = inkBase.clone().multiplyScalar(1.0 - frac * 0.25);
      out.push({
        z: -EXTRUSION_DEPTH * frac,
        shade: `#${c.getHexString()}`,
      });
    }
    return out;
  }, []);

  const isWarmGhost = isGhost && tintColor.toLowerCase() !== "#ffffff";
  const effectiveRimColor = isWarmGhost ? tintColor : mood.characterRimTint;
  const effectiveRimOpacity = isGhost
    ? clampedOpacity * 0.35
    : mood.id === "midnight_teal"
      ? 0.42
      : 0.56;

  return (
    <group position={[position[0] + offsetX, position[1] + offsetY, position[2]]}>
      {/* Ground contact shadow ellipse right under feet (matches reference frames!) */}
      {!isGhost && !isBlurred && position[1] <= 0.05 && (
        <ContactShadow
          position={[0, 0.01 - offsetY, 0.02]}
          size={[1.05 * scale, 0.46 * scale]}
          opacity={mood.id === "midnight_teal" ? 0.68 : 0.52}
        />
      )}

      {/* Subtle warm nostalgic glow aura behind warm ghost memories */}
      {isWarmGhost && (
        <mesh position={[0, centerY * scale, -0.04]} renderOrder={renderOrderBase - 1}>
          <circleGeometry args={[1.05 * scale, 20]} />
          <meshBasicMaterial
            color={tintColor}
            transparent
            opacity={clampedOpacity * 0.28}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      <group
        rotation={[0, 0, swayZ]}
        scale={[scale * scaleXMul, scale * scaleYMul, scale]}
      >
        {/* Front crisp artwork */}
        <mesh
          position={[0, centerY, 0]}
          castShadow={!isGhost && !isBlurred}
          receiveShadow={!isGhost && !isBlurred}
          customDepthMaterial={!isGhost && !isBlurred ? depthMaterial : undefined}
          renderOrder={renderOrderBase}
        >
          <planeGeometry args={[width, baseHeight]} />
          <meshStandardMaterial
            map={spriteTexture}
            color={tintColor}
            alphaTest={isGhost || isBlurred ? 0.02 : 0.5}
            transparent={isGhost || isBlurred}
            opacity={clampedOpacity}
            depthWrite={!isGhost && !isBlurred}
            roughness={0.86}
            metalness={0.02}
            emissive={tintColor}
            emissiveMap={spriteTexture}
            emissiveIntensity={
              isWarmGhost ? 0.85 : mood.characterEmissiveIntensity
            }
          />
        </mesh>

        {/* Razor-thin directional highlight rim on ONE light side only */}
        {!isBlurred &&
          rimOffsets.map(([rx, ry], idx) => (
            <mesh
              key={`rim-${idx}`}
              position={[rx * 0.72, centerY + ry * 0.72, -0.005]}
              renderOrder={renderOrderBase - 1}
            >
              <planeGeometry args={[width * 1.001, baseHeight * 1.001]} />
              <meshBasicMaterial
                map={silTexture}
                color={effectiveRimColor}
                alphaTest={isGhost ? 0.08 : 0.5}
                transparent
                opacity={effectiveRimOpacity}
                depthWrite={false}
              />
            </mesh>
          ))}

        {/* Thin #1b161e dark standee extrusion slices */}
        {!isGhost &&
          !isBlurred &&
          slices.map((s, idx) => (
            <mesh
              key={`slice-${idx}`}
              position={[0, centerY, s.z]}
              renderOrder={renderOrderBase - 1}
            >
              <planeGeometry args={[width, baseHeight]} />
              <meshStandardMaterial
                map={silTexture}
                color={s.shade}
                alphaTest={0.5}
                roughness={0.95}
                metalness={0.0}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
      </group>

      {/* Blurred mirrored floor reflection */}
      {reflect && reflTexture && !isGhost && (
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
              color={mood.id === "midnight_teal" ? "#9cb9e6" : "#ffdfba"}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
