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
import type {
  ChibiCharacterProfile,
  ChibiExpression,
  ChibiFacing,
  ChibiHeldProp,
  ChibiProp,
} from "../characters/types";
import type { MoodTheme } from "./mood";

export interface CutoutCharacter25DProps {
  profile: ChibiCharacterProfile;
  expression: ChibiExpression;
  facing?: ChibiFacing;
  heldProp?: ChibiHeldProp;
  prop?: ChibiProp;
  mood: MoodTheme;
  position?: [number, number, number];
  scale?: number;
  /** Clearly felt gentle pendulum sway amplitude in degrees (default 1.8°) */
  swayDeg?: number;
  /** Phase offset in radians for natural variation between characters */
  phaseOffset?: number;
  /** Render real softly-blurred mirrored floor reflection below feet */
  reflect?: boolean;
  /** Opacity of mirrored reflection (default 0.56) */
  reflectionOpacity?: number;
  /** Base height of standee in world units (default 2.38) */
  baseHeight?: number;
}

const EXTRUSION_SLICES = 4;
const EXTRUSION_DEPTH = 0.036; // subtle ~3-4px 2.5D standee edge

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
 * 2.5D Character Standee (NO thick white sticker border):
 * - Crisp dark outer comic outline preserved directly on artwork
 * - Thin 2.5D extruded rim (~3–4px) tinted dynamically to match scene lighting:
 *     golden_hour   -> warm cream-gold (#ffdca0)
 *     midnight_teal -> cool silver-blue (#6f96c8)
 * - Real alpha-tested silhouette shadow casting
 * - Real softly-blurred vertical inverted mirror reflection for glossy floors
 * - Clearly felt deterministic frame-based pendulum sway (±1.5°–2°) & breathing
 */
export const CutoutCharacter25D: React.FC<CutoutCharacter25DProps> = ({
  profile,
  expression,
  facing = "front",
  heldProp,
  prop,
  mood,
  position = [0, 0, 0],
  scale = 1,
  swayDeg = 1.8,
  phaseOffset = 0,
  reflect = false,
  reflectionOpacity = 0.58,
  baseHeight = 2.38,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const spriteCanvas = useMemo(
    () =>
      renderChibiSpriteCanvas(profile, {
        expression,
        facing,
        heldProp,
        prop,
        dieCutBorder: false,
      }),
    [profile, expression, facing, heldProp, prop]
  );

  const silCanvas = useMemo(
    () =>
      renderChibiSilhouetteCanvas(profile, {
        expression,
        facing,
        heldProp,
        prop,
        dieCutBorder: false,
      }),
    [profile, expression, facing, heldProp, prop]
  );

  const reflCanvas = useMemo(() => {
    if (!reflect) return null;
    return renderChibiReflectionCanvas(profile, {
      expression,
      facing,
      heldProp,
      prop,
      dieCutBorder: false,
    });
  }, [profile, expression, facing, heldProp, prop, reflect]);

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

  // Standee dimensions with bottom feet pinned accurately to y = 0
  const width = baseHeight * SPRITE_ASPECT;
  const centerY = baseHeight * (0.5 - SPRITE_FEET_BOTTOM_FRAC);

  // Alive deterministic pendulum sway (±1.5°–2°) + breathing
  const clampedSway = Math.max(1.2, Math.min(2.4, swayDeg));
  const swayRad = (clampedSway * Math.PI) / 180;
  const swayZ = Math.sin(t * 1.45 + phaseOffset) * swayRad;
  const breathWave = Math.sin(t * 2.25 + phaseOffset);
  const breathY = 1 + breathWave * 0.016;
  const breathX = 1 - breathWave * 0.006;

  // Thin directional rim highlight shifted subtly toward scene light
  const rimOffsetX = mood.rimPosition[0] < 0 ? -0.012 : 0.012;
  const rimOffsetY = 0.005;

  const slices = useMemo(() => {
    const out: Array<{ z: number; shade: string }> = [];
    const baseEdge = new THREE.Color(mood.standeeEdgeColor);
    for (let i = 1; i <= EXTRUSION_SLICES; i++) {
      const frac = i / EXTRUSION_SLICES;
      const c = baseEdge.clone().multiplyScalar(0.95 - frac * 0.25);
      out.push({
        z: -EXTRUSION_DEPTH * frac,
        shade: `#${c.getHexString()}`,
      });
    }
    return out;
  }, [mood.standeeEdgeColor]);

  return (
    <group position={position}>
      {/* Feet-pivoted animated standee */}
      <group
        rotation={[0, 0, swayZ]}
        scale={[scale * breathX, scale * breathY, scale]}
      >
        {/* Front crisp artwork with sharp dark outer ink outline */}
        <mesh
          position={[0, centerY, 0]}
          castShadow
          receiveShadow
          customDepthMaterial={depthMaterial}
          renderOrder={4}
        >
          <planeGeometry args={[width, baseHeight]} />
          <meshStandardMaterial
            map={spriteTexture}
            alphaTest={0.5}
            roughness={0.86}
            metalness={0.02}
            emissive="#ffffff"
            emissiveMap={spriteTexture}
            emissiveIntensity={mood.characterEmissiveIntensity}
          />
        </mesh>

        {/* Thin mood-synced directional rim edge (~3px visual highlight) */}
        <mesh
          position={[rimOffsetX, centerY + rimOffsetY, -0.005]}
          renderOrder={3}
        >
          <planeGeometry args={[width * 1.004, baseHeight * 1.003]} />
          <meshBasicMaterial
            map={silTexture}
            color={mood.characterRimTint}
            alphaTest={0.5}
            transparent
            opacity={mood.characterRimOpacity}
          />
        </mesh>

        {/* Thin 2.5D extrusion edge tinted to match scene lighting */}
        {slices.map((s, idx) => (
          <mesh key={idx} position={[0, centerY, s.z]} renderOrder={3}>
            <planeGeometry args={[width, baseHeight]} />
            <meshStandardMaterial
              map={silTexture}
              color={s.shade}
              alphaTest={0.5}
              roughness={0.9}
              metalness={0.05}
              emissive={s.shade}
              emissiveIntensity={0.28}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Real inverted blurred vertical mirror reflection directly under feet on glossy floor */}
      {reflect && reflTexture && (
        <group
          position={[0, -0.015, 0.04]}
          rotation={[0, 0, -swayZ]}
          scale={[scale * breathX, -scale * breathY * 0.92, scale]}
        >
          <mesh position={[0, centerY, 0]} renderOrder={2}>
            <planeGeometry args={[width, baseHeight]} />
            <meshBasicMaterial
              map={reflTexture}
              transparent
              opacity={reflectionOpacity}
              color={mood.id === "midnight_teal" ? "#9cb9e6" : "#ffdfba"}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
};
