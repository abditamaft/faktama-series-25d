/**
 * dioramaLighting — reusable stylized lighting for every 3D Cartoon Diorama set.
 * Rules and default numbers: reference/rules/09_diorama_shading_shadows_and_pbr.md
 *
 * One key light per set casts the directional shadows (1024², PCF + radius).
 * Everything else (AO, puddle reflection, Fresnel, SSS, halos) is cheap and
 * fully deterministic, sized for an RTX 3050 4GB with --gl=angle.
 */
import React, { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import type { MoodPreset, SetId } from "../types/scene";
import { contactShadowTexture, creviceTexture, softBokehTexture } from "./cartoonTextures";

export type Vec3 = [number, number, number];

export interface ShadowLightSpec {
  /** "spot" for lamps (shadows radiate from the bulb), "sun" for parallel light */
  type: "spot" | "sun";
  position: Vec3;
  target: Vec3;
  color: string;
  intensity: number;
  /** spot only */
  angle?: number;
  penumbra?: number;
}

export interface SetLighting {
  /** null when the set mounts its own ShadowKeyLight (e.g. locked inside a lamp group) */
  key: ShadowLightSpec | null;
  /** where the real light comes from: drives character self-shading and rim side */
  source: Vec3;
  /** multipliers for the mood hemisphere and rim lights */
  fill: number;
  rim: number;
  exposure: number;
  fog: { color: string; near: number; far: number };
  /** floor shadow catcher: guarantees readable shadows on patterned floors */
  catcher: { color: string; opacity: number; size: [number, number]; center: [number, number]; y: number };
  /** standee self-shading on the side away from the light */
  shade: { color: string; strength: number };
  /** true = set has a PuddleReflector, so standees skip their mirrored sprite */
  planarReflection: boolean;
  /** warm lamp light bleeding through the umbrella canopy edge */
  canopyGlow?: string;
  /** brightness multiplier for a standee at x (passing under canopies / posts) */
  zoneTint?: (x: number, seconds: number) => number;
}

const NIGHT_SHADE = { color: "#0e1846", strength: 0.2 };
const DUSK_SHADE = { color: "#6a2850", strength: 0.14 };

/** Panggung insert 3D (rules/10): lampu kunci, bayangan, dan fog mengikuti set asalnya */
function stageLighting(mood: MoodPreset, options: Record<string, unknown>): SetLighting | null {
  const type = String(options.insertType);
  const night = mood === "midnight_teal";
  const noShade = { color: "#2b3347", strength: 0 };
  if (type === "storm_train") {
    const moon: Vec3 = [-2.6, 5.5, 2.2];
    return {
      key: { type: "sun", position: moon, target: [0, 0, -1], color: "#9cb6ea", intensity: 1.35 },
      source: moon,
      fill: 0.8,
      rim: 1,
      exposure: 1.12,
      fog: { color: "#0b1432", near: 5, far: 34 },
      catcher: { color: "#03061a", opacity: 0, size: [1, 1], center: [0, 0], y: -1 },
      shade: noShade,
      planarReflection: true,
    };
  }
  if (type === "rain_window") {
    const inside: Vec3 = [1.1, 2.3, 1.3];
    return {
      key: { type: "spot", position: inside, target: [0, 1.25, 0], color: "#ffd2a0", intensity: 1.7, angle: 0.62, penumbra: 0.8 },
      source: inside,
      fill: 0.8,
      rim: 0.8,
      exposure: 1.0,
      fog: { color: "#0b1432", near: 4, far: 12 },
      catcher: { color: "#03061a", opacity: 0, size: [1, 1], center: [0, 0], y: -1 },
      shade: noShade,
      planarReflection: false,
    };
  }
  if (type === "flea_market") {
    const sun: Vec3 = [-2.0, 3.6, 2.0];
    return {
      key: { type: "spot", position: sun, target: [0, 0.8, 0], color: "#ffd9a4", intensity: 1.7, angle: 0.62, penumbra: 0.7 },
      source: sun,
      fill: 0.66,
      rim: 0.7,
      exposure: 0.95,
      fog: { color: "#c3a585", near: 3, far: 11 },
      catcher: { color: "#2a1a10", opacity: 0.3, size: [6, 6], center: [0, 0], y: 0.006 },
      shade: noShade,
      planarReflection: false,
    };
  }
  if (type === "fence_post" || type === "broken_plank" || type === "closure_archive") {
    const base = resolveSetLighting("jembatan_stasiun", mood, { era: "2026" });
    if (!base) return base;
    // fokus peta bayangan ke area makro
    const target: Vec3 = type === "fence_post" ? [0.36, 0.7, -2.34] : type === "broken_plank" ? [0.3, 0.2, -0.5] : [0, 1.3, -1.2];
    const sky: Vec3 = [target[0] - 1.4, target[1] + 2.6, target[2] + 1.3];
    return {
      ...base,
      key: { type: "spot", position: sky, target, color: "#f4f6ff", intensity: 1.9, angle: 0.72, penumbra: 0.9 },
      source: sky,
      planarReflection: false,
    };
  }
  return resolveSetLighting("kamar_raka", mood, night ? { rainWindow: true } : { morning: true });
}

export function resolveSetLighting(
  setId: SetId,
  mood: MoodPreset,
  options?: Record<string, unknown>
): SetLighting | null {
  const night = mood === "midnight_teal";

  switch (setId) {
    case "kamar_raka": {
      if (options?.morning === true && !night) {
        // pagi teduh: cahaya datang dari jendela, bukan lampu gantung
        const sun: Vec3 = [1.5, 3.2, 1.2];
        return {
          key: { type: "spot", position: sun, target: [-0.3, 0, -0.4], color: "#f4f7ff", intensity: 2.6, angle: 1.2, penumbra: 0.85 },
          source: sun,
          fill: 1.05,
          rim: 0.6,
          exposure: 1.08,
          fog: { color: "#dfe4e6", near: 11, far: 30 },
          catcher: { color: "#2a2f45", opacity: 0.3, size: [6, 6], center: [0, 0.4], y: 0.019 },
          shade: DUSK_SHADE,
          planarReflection: false,
        };
      }
      // hanging lamp, nudged toward the lit doorway so shadows fall beside the standee
      const bulb: Vec3 = [-0.6, 3.02, -0.85];
      return {
        key: {
          type: "spot",
          position: bulb,
          target: [0, 0, 0],
          color: night ? "#ffd59c" : "#fff0cc",
          intensity: night ? 2.5 : 1.8,
          angle: 1.22,
          penumbra: 0.7,
        },
        source: bulb,
        fill: 0.9,
        rim: 0.9,
        exposure: 1.1,
        fog: { color: night ? "#0a1130" : "#e3b082", near: 10.5, far: 30 },
        catcher: { color: "#07051a", opacity: night ? 0.64 : 0.36, size: [6, 6], center: [0, 0.4], y: 0.019 },
        shade: night ? NIGHT_SHADE : DUSK_SHADE,
        planarReflection: false,
        canopyGlow: night ? "#ffcf7a" : undefined,
      };
    }
    case "minimarket": {
      // light pouring out from under the shop sign, angled so shadows fall beside the walker
      const lamp: Vec3 = [-1.4, 3.3, -1.35];
      const speed = typeof options?.scrollSpeed === "number" ? (options.scrollSpeed as number) : 0;
      return {
        key: {
          type: "spot",
          position: lamp,
          target: [0.3, 0, 0.3],
          color: "#ffe2b0",
          intensity: night ? 4.2 : 2.0,
          angle: 1.18,
          penumbra: 0.75,
        },
        source: lamp,
        fill: 0.85,
        rim: 1,
        exposure: 1.1,
        fog: { color: night ? "#0c1638" : "#d9a080", near: 9.5, far: 19 },
        catcher: { color: "#02040f", opacity: night ? 0.68 : 0.42, size: [8, 7], center: [0, 0.6], y: 0.019 },
        shade: night ? NIGHT_SHADE : DUSK_SHADE,
        planarReflection: true,
        canopyGlow: night ? "#ffd28a" : undefined,
        zoneTint: (x, seconds) => {
          let k = 1 - 0.12 * THREE.MathUtils.smoothstep(Math.abs(x + 0.2), 0.8, 1.8);
          if (speed > 0) {
            // posts and awnings sweeping past the runner
            const phase = (x + speed * seconds) / 2.3;
            k *= 1 - 0.16 * Math.pow(Math.max(0, Math.cos(phase * Math.PI * 2)), 6);
          }
          return k;
        },
      };
    }
    case "toko_radio": {
      const lamp: Vec3 = [-1.35, 3.3, -0.9]; // same side as the hanging shop lamp
      return {
        key: {
          type: "spot",
          position: lamp,
          target: [0.15, 0.2, -0.6],
          color: "#ffdca8",
          intensity: 3.0,
          angle: 1.1,
          penumbra: 0.75,
        },
        source: lamp,
        fill: 1.0,
        rim: 0.8,
        exposure: 1.22,
        fog: { color: "#b9785c", near: 10.5, far: 24 },
        catcher: { color: "#2e1020", opacity: 0.42, size: [6, 6], center: [0, 0.3], y: 0.012 },
        shade: DUSK_SHADE,
        planarReflection: true,
      };
    }
    case "kedai_naya": {
      const sun: Vec3 = [-4.4, 6, -4.2]; // low dusk sun behind-left
      return {
        key: {
          type: "sun",
          position: sun,
          target: [0, 0, 0],
          color: night ? "#9cc0f2" : "#ffca8c",
          intensity: night ? 1.4 : 2.3,
        },
        source: sun,
        fill: 0.95,
        rim: 1,
        exposure: 1.18,
        fog: { color: night ? "#121c46" : "#c98a98", near: 9.5, far: 22 },
        catcher: { color: "#451a3c", opacity: 0.38, size: [7, 5], center: [0, -0.2], y: 0.012 },
        shade: night ? NIGHT_SHADE : DUSK_SHADE,
        planarReflection: false,
      };
    }
    case "jembatan_stasiun": {
      if (mood === "overcast_day") {
        // mendung: satu sumber langit yang lembut, bayangan tipis, tanpa pantulan genangan
        const sky: Vec3 = [-2.6, 6, 2.4];
        return {
          key: { type: "sun", position: sky, target: [0, 0, -0.4], color: "#f2f5ff", intensity: 1.5 },
          source: sky,
          fill: 1.05,
          rim: 0.7,
          exposure: 1.04,
          fog: { color: "#a3adb7", near: 8.5, far: 21 },
          catcher: { color: "#1c202a", opacity: 0.34, size: [6, 7], center: [0, 0.8], y: 0.012 },
          shade: { color: "#2b3347", strength: 0.14 },
          planarReflection: false,
        };
      }
      if (options?.storm === true) {
        // badai 25 Des 2023: cahaya dingin, lampu peron bisa padam
        const moon: Vec3 = [-3.0, 6, 2.0];
        return {
          key: { type: "sun", position: moon, target: [0, 0, 0], color: "#9cb6ea", intensity: 1.5 },
          source: moon,
          fill: 0.85,
          rim: 1,
          exposure: 1.1,
          fog: { color: "#0a1230", near: 9, far: 19 },
          catcher: { color: "#03061a", opacity: 0.55, size: [6, 7], center: [0, 0.8], y: 0.012 },
          shade: NIGHT_SHADE,
          planarReflection: false,
        };
      }
      const is2026 = options?.era === "2026" || (options?.era !== "2023" && night);
      if (is2026) {
        return {
          key: null, // the set mounts it inside the locked lamp group
          source: [1.0, 3.0, -1.2],
          fill: 0.95,
          rim: 1,
          exposure: 1.12,
          fog: { color: "#0a1434", near: 9, far: 19 },
          catcher: { color: "#03061a", opacity: 0.6, size: [6, 7], center: [0, 0.8], y: 0.012 },
          shade: NIGHT_SHADE,
          planarReflection: true,
          canopyGlow: "#ffc86e",
        };
      }
      const sun: Vec3 = [-4.0, 6, -3.6];
      return {
        key: { type: "sun", position: sun, target: [0, 0, 0], color: "#ffca8c", intensity: 2.2 },
        source: sun,
        fill: 0.95,
        rim: 1,
        exposure: 1.18,
        fog: { color: "#c98a98", near: 9.5, far: 21 },
        catcher: { color: "#451a3c", opacity: 0.36, size: [6, 6], center: [0, 0.4], y: 0.012 },
        shade: DUSK_SHADE,
        planarReflection: false,
      };
    }
    case "diegetic_insert":
      // insert datar (Eps 1–2): tanpa lampu; panggung 3D: lampu mengikuti set asal
      return options?.stage === "3d" ? stageLighting(mood, options) : null;
    default: {
      // Any NEW set automatically gets directional shadows + contact AO until it
      // defines its own entry above (see rules/09).
      const sun: Vec3 = [-4.0, 6, -3.4];
      return {
        key: {
          type: "sun",
          position: sun,
          target: [0, 0, 0],
          color: night ? "#a8c4f4" : "#ffd29a",
          intensity: night ? 1.8 : 2.2,
        },
        source: sun,
        fill: 0.9,
        rim: 1,
        exposure: 1.15,
        fog: { color: night ? "#0c1434" : "#d9a08c", near: 10, far: 24 },
        catcher: { color: night ? "#05071a" : "#451a3c", opacity: night ? 0.55 : 0.36, size: [8, 8], center: [0, 0], y: 0.012 },
        shade: night ? NIGHT_SHADE : DUSK_SHADE,
        planarReflection: false,
      };
    }
  }
}

export const DioramaLightContext = createContext<SetLighting | null>(null);
export const useDioramaLighting = (): SetLighting | null => useContext(DioramaLightContext);

/** Which screen side a standee at `x` should be shaded, derived from the light source */
export function shadingFor(
  lighting: SetLighting,
  x: number
): { shadeSide: "left" | "right" | "bottom"; rimSide?: "left" | "right" } {
  const dx = lighting.source[0] - x;
  if (dx < -0.45) return { shadeSide: "right", rimSide: "left" };
  if (dx > 0.45) return { shadeSide: "left", rimSide: "right" };
  return { shadeSide: "bottom" };
}

/** Key light with a tight shadow frustum. Positions are relative to the parent group. */
export const ShadowKeyLight: React.FC<{ spec: ShadowLightSpec; scale?: number }> = ({ spec, scale = 1 }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  const sun = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    sun.current?.shadow.camera.updateProjectionMatrix();
  }, []);
  const common = {
    position: spec.position,
    target,
    color: spec.color,
    intensity: spec.intensity * scale,
    castShadow: true,
    "shadow-mapSize-width": 1024,
    "shadow-mapSize-height": 1024,
    "shadow-bias": -0.0004,
    "shadow-normalBias": 0.025,
    "shadow-radius": 3.5,
  };
  return (
    <>
      {spec.type === "spot" ? (
        <spotLight
          {...common}
          angle={spec.angle ?? 1.1}
          penumbra={spec.penumbra ?? 0.7}
          decay={0}
          distance={0}
          shadow-camera-near={0.3}
          shadow-camera-far={16}
        />
      ) : (
        <directionalLight
          ref={sun}
          {...common}
          shadow-camera-near={0.5}
          shadow-camera-far={20}
          shadow-camera-left={-4}
          shadow-camera-right={4}
          shadow-camera-top={4}
          shadow-camera-bottom={-4}
        />
      )}
      <primitive object={target} position={spec.target} />
    </>
  );
};

/** Key light + floor shadow catcher for a set */
export const DioramaLightRig: React.FC<{ lighting: SetLighting }> = ({ lighting }) => {
  const { catcher } = lighting;
  return (
    <>
      {lighting.key && <ShadowKeyLight spec={lighting.key} />}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[catcher.center[0], catcher.y, catcher.center[1]]}
        renderOrder={2}
        receiveShadow
      >
        <planeGeometry args={catcher.size} />
        <shadowMaterial color={catcher.color} opacity={catcher.opacity} transparent depthWrite={false} />
      </mesh>
    </>
  );
};

/** Soft contact ambient occlusion under feet, legs and furniture */
export const ContactAO: React.FC<{ position: Vec3; size: [number, number]; opacity?: number }> = ({
  position,
  size,
  opacity = 0.6,
}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={contactShadowTexture()} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/**
 * Dark strip for corners and joints. The dark edge is the plane's local +Y:
 * floor against a back wall -> rotation [-PI/2,0,0]; wall just above the floor
 * -> rotation [0,0,PI]; underside of a shelf -> no rotation.
 */
export const CreviceAO: React.FC<{
  position: Vec3;
  size: [number, number];
  rotation?: Vec3;
  opacity?: number;
}> = ({ position, size, rotation, opacity = 0.7 }) => (
  <mesh position={position} rotation={rotation} renderOrder={1}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={creviceTexture()} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/**
 * Stylized subsurface glow for thin backlit cloth / paper / leaves drawn with
 * unlit materials: a soft additive wrap of warm light.
 */
export const SssGlow: React.FC<{
  position: Vec3;
  size: [number, number];
  color?: string;
  opacity?: number;
}> = ({ position, size, color = "#ffb45c", opacity = 0.4 }) => (
  <mesh position={position} renderOrder={3}>
    <planeGeometry args={size} />
    <meshBasicMaterial
      map={softBokehTexture(color)}
      transparent
      opacity={opacity}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      toneMapped={false}
    />
  </mesh>
);

/**
 * Spread onto <meshStandardMaterial/>: Fresnel rim pow(1 - dot(N,V), 4) and an
 * emissive-wrap "SSS" for thin materials. All patched materials share one program.
 */
export function materialFx(rim?: string, sss?: string, rimStrength = 0.6, sssStrength = 0.3) {
  if (!rim && !sss) return {};
  return {
    onBeforeCompile: (shader: THREE.WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uRim = { value: new THREE.Color(rim ?? "#000000") };
      shader.uniforms.uRimStrength = { value: rim ? rimStrength : 0 };
      shader.uniforms.uSss = { value: new THREE.Color(sss ?? "#000000") };
      shader.uniforms.uSssStrength = { value: sss ? sssStrength : 0 };
      shader.fragmentShader =
        "uniform vec3 uRim;\nuniform float uRimStrength;\nuniform vec3 uSss;\nuniform float uSssStrength;\n" +
        shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float dNdV = saturate(abs(dot(normal, normalize(vViewPosition))));
          totalEmissiveRadiance += uRim * pow(1.0 - dNdV, 4.0) * uRimStrength;
          totalEmissiveRadiance += uSss * diffuseColor.rgb * (0.45 + 0.55 * pow(1.0 - dNdV, 1.5)) * uSssStrength;`
        );
    },
    customProgramCacheKey: () => "diorama-fx-v1",
  };
}

const PUDDLE_SHADER = {
  name: "PuddleReflector",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    tMask: { value: null },
    maskShift: { value: 0 },
    strength: { value: 0.5 },
    time: { value: 0 },
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vProj;
    varying vec2 vMaskUv;
    void main() {
      vProj = textureMatrix * vec4(position, 1.0);
      vMaskUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    uniform sampler2D tMask;
    uniform float maskShift;
    uniform float strength;
    uniform float time;
    varying vec4 vProj;
    varying vec2 vMaskUv;
    void main() {
      float wet = texture2D(tMask, vMaskUv + vec2(maskShift, 0.0)).r;
      float edge = smoothstep(0.0, 0.08, vMaskUv.y) * smoothstep(0.0, 0.08, 1.0 - vMaskUv.y);
      if (wet * edge < 0.02) discard;
      vec2 p = vProj.xy / vProj.w;
      p.x += sin(p.y * 110.0 + time * 3.1) * 0.0028;
      vec3 sum = vec3(0.0);
      for (int k = -2; k <= 2; k++) sum += texture2D(tDiffuse, p + vec2(0.0, float(k) * 0.0035)).rgb;
      gl_FragColor = vec4(sum * 0.2 * color, wet * edge * strength);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
};

/**
 * Planar reflection (512×768) that only shows inside the puddle mask.
 * `shiftX` scrolls the puddles (floor units) for running shots.
 */
export const PuddleReflector: React.FC<{
  position: Vec3;
  size: [number, number];
  mask: THREE.Texture;
  strength?: number;
  tint?: string;
  shiftX?: number;
}> = ({ position, size, mask, strength = 0.55, tint = "#c8d8ff", shiftX = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const [w, h] = size;
  const reflector = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(w, h), {
      textureWidth: 512,
      textureHeight: 768,
      clipBias: 0.003,
      multisample: 0,
      color: new THREE.Color(tint),
      shader: PUDDLE_SHADER,
    });
    const material = r.material as THREE.ShaderMaterial;
    material.transparent = true;
    material.depthWrite = false;
    return r;
  }, [w, h, tint]);

  // deterministic per-frame uniforms
  const material = reflector.material as THREE.ShaderMaterial;
  material.uniforms.tMask.value = mask;
  material.uniforms.strength.value = strength;
  material.uniforms.time.value = frame / fps;
  material.uniforms.maskShift.value = shiftX / w;

  useEffect(
    () => () => {
      reflector.geometry.dispose();
      reflector.dispose();
    },
    [reflector]
  );

  return <primitive object={reflector} position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1} />;
};
