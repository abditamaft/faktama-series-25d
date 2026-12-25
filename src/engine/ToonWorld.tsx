import React, { useEffect, useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import type { MoodPreset } from "../types/scene";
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

/** Soft multi-layer atmospheric dusk bloom (NO hard flat circle!) */
function makeSunBloomCanvas(coreHex: string, glowHex: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  // Wide diffused atmospheric haze
  const g1 = ctx.createRadialGradient(256, 256, 8, 256, 256, 256);
  g1.addColorStop(0.0, "rgba(255, 246, 218, 0.95)");
  g1.addColorStop(0.14, coreHex);
  g1.addColorStop(0.28, glowHex);
  g1.addColorStop(0.54, "rgba(240, 173, 112, 0.34)");
  g1.addColorStop(0.8, "rgba(185, 117, 126, 0.10)");
  g1.addColorStop(1.0, "rgba(185, 117, 126, 0.0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, 512, 512);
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
      {/* Wide warm horizon glow spilling behind Naya's shoulder */}
      <mesh>
        <planeGeometry args={[13.5, 10.5]} />
        <meshBasicMaterial
          map={bloomTex}
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      {/* Softer mid bloom core */}
      <mesh position={[0, 0, 0.05]}>
        <planeGeometry args={[6.2, 6.2]} />
        <meshBasicMaterial
          map={bloomTex}
          transparent
          opacity={0.86}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
    </group>
  );
};

export interface ToonWorldProps {
  mood: MoodPreset;
  children: React.ReactNode;
  overlay?: React.ReactNode;
  /** Optional viewport dimensions for lightweight split-screen panes */
  widthOverride?: number;
  heightOverride?: number;
}

/**
 * Lightweight 3D Toon World wrapper tailored for RTX 3050 4GB VRAM:
 * - Full nostalgic dusk sky dome gradient (`golden_hour`) & deep abyss (`midnight_teal`)
 * - Soft multi-layer atmospheric sun bloom (no hard circle edge)
 * - Directional key shadow (1024×1024) + mood-synced rim lighting
 * - Thin CSS atmospheric glow & vignette (zero heavy postprocessing passes)
 */
export const ToonWorld: React.FC<ToonWorldProps> = ({
  mood: moodId,
  children,
  overlay,
  widthOverride,
  heightOverride,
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
        }}
      >
        <color attach="background" args={[mood.backgroundColor]} />
        <fog attach="fog" args={[mood.fogColor, mood.fogNear, mood.fogFar]} />

        <SkyDome mood={mood} />
        <SoftSunBloom mood={mood} />

        {/* Three-point stylized toon lighting */}
        <hemisphereLight
          args={[mood.hemiSky, mood.hemiGround, mood.hemiIntensity]}
        />
        <directionalLight
          position={mood.keyPosition}
          color={mood.keyColor}
          intensity={mood.keyIntensity}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={24}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={5}
          shadow-camera-bottom={-3}
          shadow-bias={-0.0005}
        />
        <directionalLight
          position={mood.rimPosition}
          color={mood.rimColor}
          intensity={mood.rimIntensity}
        />

        {children}
      </ThreeCanvas>

      {/* Lightweight CSS atmospheric haze & warm/cool depth bloom */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            moodId === "golden_hour"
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
