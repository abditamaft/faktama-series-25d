import React, { useEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { DioramaLightContext, DioramaLightRig, type SetLighting } from "../sets/dioramaLighting";
import type { MoodPreset } from "../types/scene";
import { PostFx, type PostFxConfig } from "./PostFx";
import { MOOD_THEMES, type MoodTheme } from "./mood";

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

/**
 * Vertical sky dome calibrated to a 9:16 fov~38 camera frustum so ALL 4 dusk
 * color stops (#fce5b4 cream → #f0ad70 amber-peach → #b9757e rose → #4e2e4f mauve)
 * render gracefully across the full vertical screen height.
 */
const SKY_FRAG = /* glsl */ `
  uniform vec3 uHorizon;
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uZenith;
  varying vec3 vWorldPos;
  void main() {
    float dirY = normalize(vWorldPos).y;
    float h = clamp((dirY + 0.05) / 0.42, 0.0, 1.0);
    vec3 col = mix(uHorizon, uLow, smoothstep(0.0, 0.28, h));
    col = mix(col, uMid, smoothstep(0.26, 0.62, h));
    col = mix(col, uZenith, smoothstep(0.60, 0.98, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/** Low dusk sun: a small soft disc inside a gentle halo (never a blown-out blob) */
function makeSunBloomCanvas(coreHex: string, glowHex: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const halo = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
  halo.addColorStop(0.0, `${glowHex}a8`);
  halo.addColorStop(0.35, `${glowHex}55`);
  halo.addColorStop(1.0, `${glowHex}00`);
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 512, 512);
  const disc = ctx.createRadialGradient(256, 256, 24, 256, 256, 46);
  disc.addColorStop(0, `${coreHex}d8`);
  disc.addColorStop(1, `${coreHex}00`);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(256, 256, 46, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

const SkyDome: React.FC<{ mood: MoodTheme }> = ({ mood }) => {
  const uniforms = useMemo(
    () => ({
      uHorizon: { value: new THREE.Color(mood.skyHorizon) },
      uLow: { value: new THREE.Color(mood.skyLow) },
      uMid: { value: new THREE.Color(mood.skyMid) },
      uZenith: { value: new THREE.Color(mood.skyZenith) },
    }),
    [mood]
  );

  return (
    <mesh scale={[42, 42, 42]}>
      <sphereGeometry args={[1, 24, 18]} />
      <shaderMaterial
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
      />
    </mesh>
  );
};

const SoftSunBloom: React.FC<{ mood: MoodTheme }> = ({ mood }) => {
  const bloomTex = useMemo(() => {
    const canvas = makeSunBloomCanvas(mood.sunColor, mood.sunGlowColor);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [mood.sunColor, mood.sunGlowColor]);

  useEffect(() => () => bloomTex.dispose(), [bloomTex]);

  if (!mood.showSun) return null;

  return (
    <group position={mood.sunPosition}>
      <mesh>
        <planeGeometry args={[7.4, 7.4]} />
        <meshBasicMaterial map={bloomTex} transparent depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  );
};

export interface ToonWorldProps {
  mood: MoodPreset;
  children: React.ReactNode;
  overlay?: React.ReactNode;
  /** Per-set key light, shadows, fog and grading (null = plain mood lighting) */
  lighting?: SetLighting | null;
  /** lookdev "unified3d": bloom + ACES + grain (+ DOF latar) */
  postFx?: PostFxConfig | null;
  /** Optional viewport dimensions for lightweight split-screen panes */
  widthOverride?: number;
  heightOverride?: number;
}

/**
 * Lightweight 3D Toon World wrapper tailored for RTX 3050 4GB VRAM:
 * - Full nostalgic dusk sky dome gradient (`golden_hour`) & deep abyss (`midnight_teal`)
 * - Soft multi-layer atmospheric sun bloom (no hard circle edge)
 * - Per-set shadow key light (see sets/dioramaLighting) + mood-synced rim lighting
 * - ACES tone mapping; standees stay unlit and tone-map free
 * - Thin CSS atmospheric glow & vignette (zero heavy postprocessing passes)
 */
export const ToonWorld: React.FC<ToonWorldProps> = ({
  mood: moodId,
  children,
  overlay,
  widthOverride,
  heightOverride,
  lighting = null,
  postFx = null,
}) => {
  const video = useVideoConfig();
  const width = widthOverride ?? video.width;
  const height = heightOverride ?? video.height;
  const mood = MOOD_THEMES[moodId];

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "hidden",
        backgroundColor: mood.backgroundColor,
      }}
    >
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        dpr={1}
        camera={{ fov: 38, near: 0.1, far: 100, position: [0, 1.48, 5.4] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: true,
          alpha: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: lighting?.exposure ?? 1.05,
        }}
      >
        <color attach="background" args={[mood.backgroundColor]} />
        <fog
          attach="fog"
          args={[
            lighting?.fog.color ?? mood.fogColor,
            lighting?.fog.near ?? mood.fogNear,
            lighting?.fog.far ?? mood.fogFar,
          ]}
        />

        <SkyDome mood={mood} />
        <SoftSunBloom mood={mood} />

        {/* Fill + rim from the mood; the shadow-casting key belongs to the set */}
        <hemisphereLight
          args={[mood.hemiSky, mood.hemiGround, mood.hemiIntensity * (lighting?.fill ?? 1)]}
        />
        {lighting ? (
          <DioramaLightRig lighting={lighting} />
        ) : (
          <directionalLight position={mood.keyPosition} color={mood.keyColor} intensity={mood.keyIntensity} />
        )}
        <directionalLight
          position={mood.rimPosition}
          color={mood.rimColor}
          intensity={mood.rimIntensity * (lighting?.rim ?? 1)}
        />

        <DioramaLightContext.Provider value={lighting}>{children}</DioramaLightContext.Provider>
        {postFx && <PostFx config={postFx} />}
      </ThreeCanvas>

      {/* Lightweight CSS atmospheric haze & warm/cool depth bloom */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            moodId === "overcast_day"
              ? "linear-gradient(180deg, rgba(226,232,240,0.10) 0%, rgba(150,160,172,0.04) 100%)"
              : moodId === "golden_hour"
              ? "radial-gradient(ellipse at 32% 44%, rgba(255,224,174,0.18) 0%, rgba(240,173,112,0.06) 36%, rgba(78,46,79,0.08) 100%)"
              : "radial-gradient(circle at 50% 66%, rgba(44,108,210,0.10) 0%, rgba(4,8,24,0.0) 60%)",
        }}
      />

      {/* Subtle CSS Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background: mood.vignetteGradient,
        }}
      />

      {overlay}
    </div>
  );
};
