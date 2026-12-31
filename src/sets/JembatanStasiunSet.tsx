import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import {
  ContactShadow,
  Glow,
  INK_COLOR,
  InkBox,
  InkCylinder,
  InkShape,
  InkSphere,
  LightPoolCone,
} from "./cartoonPrimitives";
import {
  rustedSignTexture,
  softBokehTexture,
  bumpTexture,
  puddleMaskTexture,
  roughnessTexture,
  wallClockTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import {
  ContactAO,
  CreviceAO,
  PuddleReflector,
  ShadowKeyLight,
  type ShadowLightSpec,
} from "./dioramaLighting";
import { BridgeDressing, SignLamp } from "./lookdev/dressing";
import type { SetProps } from "./types";

const HILLS_A: [number, number][] = [
  [-6, -2], [-6, 0.8], [-4.4, 2.0], [-3.0, 1.1], [-1.4, 1.8], [0.2, 0.8],
  [1.8, 2.1], [3.4, 1.0], [4.8, 1.7], [6, 1.0], [6, -2],
];
const HILLS_B: [number, number][] = [
  [-5, -2], [-5, 0.9], [-3.4, 0.5], [-2.0, 1.15], [-0.6, 0.3], [1.0, 0.9],
  [2.4, 0.35], [3.8, 1.05], [5, 0.6], [5, -2],
];

/** Where the 2026 lamp beam starts: the bulb and the cone apex share this point */
const BEAM_APEX: [number, number, number] = [1.0, 3.0, -1.2];

/** Spot aimed from the bulb across the planks (coordinates relative to BEAM_APEX) */
const BULB_LIGHT: ShadowLightSpec = {
  type: "spot",
  position: [0, 0, 0],
  target: [-0.85, -3.0, 1.2],
  color: "#ffc474",
  intensity: 4.2,
  angle: 1.16,
  penumbra: 0.6,
};

/** Langit malam 2023: gradasi indigo dengan bintang (kata Naya, "di sana berbintang") */
function starrySkyTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, "#0b1238");
    g.addColorStop(0.5, "#26306a");
    g.addColorStop(0.72, "#6a4a7c");
    g.addColorStop(1, "#c98270");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 420; i++) {
      const x = (i * 373.7) % 1024;
      const y = (i * 211.3 + (i % 7) * 31) % 700;
      ctx.globalAlpha = 0.45 + (i % 5) * 0.13;
      ctx.fillStyle = i % 9 === 0 ? "#ffe9b8" : "#eef4ff";
      ctx.beginPath();
      ctx.arc(x, y, i % 23 === 0 ? 3.4 : 1.1 + (i % 3) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Bintang empat sudut yang berkelip */
const TwinkleStar: React.FC<{ position: [number, number, number]; phase: number }> = ({ position, phase }) => {
  const frame = useCurrentFrame();
  const k = 0.55 + 0.45 * Math.sin(frame / 7 + phase);
  return (
    <group position={position} scale={[0.6 + k * 0.6, 0.6 + k * 0.6, 1]}>
      {[[0.26, 0.022], [0.022, 0.26]].map(([w, h], i) => (
        <mesh key={i}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#fff6da" transparent opacity={k} fog={false} toneMapped={false} depthWrite={false} />
        </mesh>
      ))}
      <Glow position={[0, 0, 0.01]} size={0.34} color="#ffe9b0" opacity={0.6 * k} />
    </group>
  );
};

/** X tiang pagar (kiri ke kanan); yang ketiga menyimpan guratan */
export const FENCE_POST_X: [number, number, number] = [-0.95, -0.3, 0.36];

/** Guratan kecil "N R 23" untuk dipasang di muka tiang ketiga */
function scratchTexture(fresh: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.textAlign = "center";
    ctx.font = "900 78px system-ui, sans-serif";
    ["N", "R", "23"].forEach((mark, i) => {
      ctx.lineWidth = 8;
      ctx.strokeStyle = "#1b161e";
      ctx.strokeText(mark, 64, 76 + i * 80);
      ctx.fillStyle = fresh ? "#fff3d0" : "#e79a5c";
      ctx.fillText(mark, 64, 76 + i * 80);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Thin concentric ripple ring texture for wet deck rain impacts */
function rippleRingTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.strokeStyle = "#dceeff";
    ctx.lineCap = "round";
    ctx.lineWidth = 10;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 4.5;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.arc(128, 128, 72, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const DECK_RIPPLE_Z_MIN = -2.08;
const DECK_RIPPLE_Z_MAX = 2.85;
const DECK_RIPPLE_X_HALF = 2.38;

/** Keep ripples strictly on open horizontal wood planks, never on bin/suitcase/bench/posts */
function isDeckPropBlocked(x: number, z: number): boolean {
  if (z < -1.66 && x > -1.6 && x < -1.08) return true; // trash bin
  if (z < -1.84 && x > -1.28 && x < -0.68) return true; // suitcase
  if (z < -1.62 && x > 0.56 && x < 1.72) return true; // bench
  if (z < -1.96 && (Math.abs(x + 1.6) < 0.24 || Math.abs(x - 1.6) < 0.24)) return true; // canopy posts
  if (z < -1.96 && (Math.abs(x + 0.66) < 0.2 || Math.abs(x - 0.66) < 0.2)) return true; // sign posts
  return false;
}

function pickDeckPoint(slot: number, round: number): [number, number] {
  for (let attempt = 0; attempt < 8; attempt++) {
    const s = slot * 17.3 + round * 7.9 + attempt * 23.1;
    const x = (hash01(s + 1.1) * 2 - 1) * DECK_RIPPLE_X_HALF;
    // Slight power bias packs more small ripples cleanly toward the back railing
    const zNorm = Math.pow(hash01(s + 4.7), 1.25);
    const z = DECK_RIPPLE_Z_MIN + zNorm * (DECK_RIPPLE_Z_MAX - DECK_RIPPLE_Z_MIN);
    if (!isDeckPropBlocked(x, z)) return [x, z];
  }
  return [((slot % 7) - 3) * 0.55, -0.4 + (round % 5) * 0.55];
}

/**
 * 3D world-space rain ripples anchored flat on the wooden deck plane (y = 0.013,
 * renderOrder = 2 < standees' 4). Automatically inherits camera zoom, pan, angle,
 * and Dutch tilt; depth-tested behind railing/bin/suitcase/bench and strictly
 * behind characters, umbrella, radio, shoes, and ghost Naya.
 */
const RainDeckRipples: React.FC<{ intensity: number; frame: number }> = ({
  intensity,
  frame,
}) => {
  const ringTex = useMemo(() => rippleRingTexture(), []);
  useEffect(() => () => ringTex.dispose(), [ringTex]);

  const count = Math.max(1, Math.round(34 * intensity));
  const items = Array.from({ length: count }, (_, i) => {
    const cycle = 22 + Math.floor(hash01(i * 2.13) * 10); // 22..31 frames (~0.73–1.03s)
    const offset = Math.floor(hash01(i * 7.71) * cycle);
    const shifted = frame + offset;
    const round = Math.floor(shifted / cycle);
    const u = (shifted % cycle) / cycle; // 0..1 across full drop -> impact -> fade
    const [x, z] = pickDeckPoint(i, round);
    const depthT = (z - DECK_RIPPLE_Z_MIN) / (DECK_RIPPLE_Z_MAX - DECK_RIPPLE_Z_MIN);
    // Perspective-aware scale & subtle opacity: smaller & softer near back railing
    const maxSize = 0.18 + depthT * 0.28;
    const baseOpacity = 0.42 + depthT * 0.36;
    const impactAt = 0.24;

    if (u < impactAt) {
      // Falling streak heading straight into the exact landing coordinate (x, 0.013, z)
      const fallT = u / impactAt;
      const dropH = (1 - fallT) * 1.15;
      const streakLen = 0.24 + depthT * 0.12;
      const drift = -0.14;
      const tipY = 0.013 + dropH;
      const cx = x + (streakLen * 0.5) * drift;
      const cy = tipY + streakLen * 0.5;
      return (
        <mesh
          key={i}
          position={[cx, cy, z]}
          rotation={[0, 0, Math.atan2(drift, 1)]}
          renderOrder={2}
        >
          <planeGeometry args={[0.01 + depthT * 0.005, streakLen]} />
          <meshBasicMaterial
            color="#cde3ff"
            transparent
            opacity={baseOpacity * 0.58 * Math.min(1, fallT * 1.8)}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      );
    }

    // Impact ripple expanding and fading at exact drop touchdown point
    const life = (u - impactAt) / (1 - impactAt);
    const eased = 1 - (1 - life) * (1 - life);
    const size = maxSize * (0.22 + eased * 0.88);
    const fade = Math.min(1, life / 0.12) * Math.pow(1 - life, 1.3);
    const splashFade = life < 0.32 ? (1 - life / 0.32) * baseOpacity * 0.52 : 0;
    const dropletOffset = size * 0.22 + life * 0.055;
    const dropletY = 0.016 + Math.sin(Math.min(1, life / 0.32) * Math.PI) * (0.04 + depthT * 0.036);

    return (
      <group key={i}>
        <mesh
          position={[x, 0.013, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
        >
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial
            map={ringTex}
            transparent
            opacity={baseOpacity * fade}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {splashFade > 0.01 &&
          ([-1, 1] as const).map((side) => (
            <mesh
              key={side}
              position={[x + side * dropletOffset, dropletY, z]}
              rotation={[0, 0, side * -0.45]}
              renderOrder={2}
            >
              <planeGeometry args={[0.009 + depthT * 0.005, 0.026 + depthT * 0.014]} />
              <meshBasicMaterial
                color="#dceeff"
                transparent
                opacity={splashFade}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))}
      </group>
    );
  });

  return <group>{items}</group>;
};

const CANOPY_FRONT_Z = -1.95;
const CANOPY_BOTTOM_Y = 3.5;

/**
 * Lamp cord for the forward-hanging 2026 right lamp: trims its top end to the
 * exact screen-space ray passing under the canopy beam front lip (z = -1.95, y = 3.50)
 * so the cord never cuts across the front face of the beam or sloped brown roof
 * from any camera angle (no stencil buffer required).
 */
const LampCordToCanopy: React.FC<{ lampPos: [number, number, number]; shadeTopLocalY: number }> = ({
  lampPos,
  shadeTopLocalY,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const startWorldY = lampPos[1] + shadeTopLocalY;

  useFrame(({ camera }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dz = CANOPY_FRONT_Z - camera.position.z;
    const t = Math.abs(dz) > 0.001 ? (lampPos[2] - camera.position.z) / dz : 1;
    const clipWorldY = camera.position.y + (CANOPY_BOTTOM_Y - camera.position.y) * t;
    const h = Math.max(0, Math.min(0.6, clipWorldY - startWorldY));
    mesh.visible = h > 0.005;
    if (mesh.visible) {
      mesh.scale.set(1, h, 1);
      mesh.position.set(0, shadeTopLocalY + h * 0.5, 0);
    }
  });

  return (
    <mesh ref={meshRef} position={[0, shadeTopLocalY + 0.15, 0]} scale={[1, 0.3, 1]}>
      <boxGeometry args={[0.02, 1, 0.02]} />
      <meshBasicMaterial color={INK_COLOR} />
    </mesh>
  );
};

/** Gold memory teacup with its own steam (ending ghost) */
const GhostCup: React.FC<{ position: [number, number, number]; phase: number }> = ({ position, phase }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 18 + phase) * 0.025;
  const puff = softBokehTexture("#ffedc4");
  return (
    <group position={[position[0], position[1] + bob, position[2]]}>
      <Glow position={[0, 0.03, -0.02]} size={0.62} color="#ffd27a" opacity={0.55} />
      <InkShape
        color="#ffe2a6"
        opacity={0.82}
        points={[[-0.12, 0.08], [0.12, 0.08], [0.09, -0.06], [0.04, -0.09], [-0.04, -0.09], [-0.09, -0.06]]}
      />
      <mesh position={[0.135, 0.015, -0.005]}>
        <ringGeometry args={[0.032, 0.052, 18]} />
        <meshBasicMaterial color="#ffe2a6" transparent opacity={0.8} />
      </mesh>
      <InkShape color="#ffdf9c" opacity={0.7} points={[[-0.17, -0.1], [0.17, -0.1], [0.12, -0.13], [-0.12, -0.13]]} />
      {[0, 1, 2, 3].map((i) => {
        const life = (frame / 46 + i / 4 + phase) % 1;
        return (
          <mesh key={i} position={[Math.sin(life * 6 + i) * 0.05, 0.14 + life * 0.42, 0.02]}>
            <planeGeometry args={[0.1 + life * 0.1, 0.16 + life * 0.12]} />
            <meshBasicMaterial map={puff} transparent opacity={Math.sin(life * Math.PI) * 0.75} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * JembatanStasiunSet — two-era station bridge:
 * - 2023: warm planks, two round lamps, iron railing, "JALUR 3" on iron posts, dusk hills.
 * - 2026: rain-wet planks with stretched reflections, rusted fence, one dead and one
 *   flickering lamp, "JALUR 3 / DITUTUP PERMANEN / SEJAK 2023", moon and night town.
 *
 * options: era, foregroundFence, lampDieFrame, signScale, signY, hideSign, ghostCups,
 * brokenDeck (papan patah + seng darurat), archivePaper, clockTime,
 * storm (badai malam 2023). Mood "overcast_day" = siang mendung 2026 tanpa hujan.
 * dressing: "rich" = set dressing 3 lapis (rules/10).
 */
export const JembatanStasiunSet: React.FC<SetProps> = ({ mood, options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const overcast = mood.id === "overcast_day";
  const is2026 =
    options?.era === "2026" ||
    (options?.era !== "2023" && (mood.id === "midnight_teal" || overcast));
  const storm = options?.storm === true && !is2026;
  const brokenDeck = options?.brokenDeck === true && is2026;
  const showForegroundBars = Boolean(options?.foregroundFence);
  const signScale = typeof options?.signScale === "number" ? (options.signScale as number) : 1;
  // 2026 sign hangs high enough to stay readable above Raka's umbrella
  const signY =
    typeof options?.signY === "number" ? (options.signY as number) : is2026 ? 3.04 : 2.62;
  const lampDieFrame =
    typeof options?.lampDieFrame === "number" ? (options.lampDieFrame as number) : null;

  const plankTex = useMemo(
    () =>
      woodPlankTexture(
        overcast ? "#8d7a6c" : is2026 ? "#3d4c6c" : storm ? "#4a4258" : "#b47446",
        INK_COLOR,
        1,
        3
      ),
    [is2026, overcast, storm]
  );
  const signTex = useMemo(() => rustedSignTexture(is2026, false), [is2026]);
  // puddle pattern shared by the roughness map and the planar reflection
  const roughTex = useMemo(() => roughnessTexture(8), []);
  const maskTex = useMemo(() => puddleMaskTexture(8), []);
  const bumpTex = useMemo(() => bumpTexture("wood", 1, 3), []);
  const clockTime = typeof options?.clockTime === "string" ? options.clockTime : "22:14";
  const clockTex = useMemo(() => wallClockTexture(clockTime), [clockTime]);
  const starry = options?.starry === true && !is2026;
  const thirdPost = options?.thirdPost === "scratched" || options?.thirdPost === "plain" ? options.thirdPost : null;
  const skyTex = useMemo(() => (starry ? starrySkyTexture() : null), [starry]);
  const scratchTex = useMemo(
    () => (thirdPost === "scratched" ? scratchTexture(!is2026) : null),
    [thirdPost, is2026]
  );
  const splashIntensity =
    typeof options?.splashIntensity === "number" ? (options.splashIntensity as number) : 0;

  // Uneven electrical stutter; after lampDieFrame the lamp goes out
  let lampFlicker = 1;
  if (overcast) {
    lampFlicker = 0; // siang hari: lampu peron padam
  } else if (storm) {
    lampFlicker = 0.9 + Math.sin(t * 19) * 0.1;
    if (lampDieFrame !== null) {
      if (frame >= lampDieFrame) lampFlicker = 0;
      else if (frame >= lampDieFrame - 16) lampFlicker = Math.floor(frame / 3) % 2 === 0 ? 1.2 : 0.1;
    }
  } else if (is2026) {
    const stutter = Math.sin(t * 23) + Math.sin(t * 7.3) * 0.8;
    lampFlicker = stutter > 1.15 ? 0.18 : 0.82 + Math.sin(t * 2.4) * 0.12;
    if (lampDieFrame !== null) {
      if (frame >= lampDieFrame) lampFlicker = 0;
      else if (frame >= lampDieFrame - 16) lampFlicker = Math.floor(frame / 3) % 2 === 0 ? 1.25 : 0.1;
    }
  }

  const rail = is2026 ? "#8a4f38" : "#7b4a2a";
  const iron = overcast ? "#6b737e" : is2026 ? "#48566a" : "#59616c";
  const signW = (is2026 ? 2.0 : 1.82) * signScale;
  const signH = signW / (1024 / 440);
  const rimTint = overcast ? "#e6ecf8" : is2026 ? "#8fb4ff" : storm ? "#8fb4ff" : "#ffc58a";

  return (
    <group>
      {/* Distance: dusk hills (2023) or moonlit hills with a few lit windows (2026) */}
      {skyTex && (
        <group>
          <mesh position={[0, 4.4, -10.8]}>
            <planeGeometry args={[18, 13]} />
            <meshBasicMaterial map={skyTex} fog={false} toneMapped={false} />
          </mesh>
          {Array.from({ length: 16 }, (_, i) => (
            <TwinkleStar key={i} position={[-2.7 + ((i * 1.71) % 5.4), 2.5 + ((i * 0.97) % 3.4), -9.4]} phase={i * 1.9} />
          ))}
        </group>
      )}
      <InkShape position={[0, -0.2, -10]} color={overcast ? "#97a19c" : is2026 ? "#14244c" : storm ? "#141c3c" : starry ? "#3a3266" : "#c07c84"} points={HILLS_A} />
      <InkShape position={[0, -0.55, -8.4]} color={overcast ? "#76837d" : is2026 ? "#0d1938" : storm ? "#0c122a" : starry ? "#2a2250" : "#8c5670"} points={HILLS_B} />

      {/* Gumpalan awan mendung yang bergeser pelan */}
      {overcast && (
        <group>
          {Array.from({ length: 11 }, (_, i) => (
            <mesh
              key={i}
              position={[-4.6 + ((i * 2.35) % 9.2) + t * 0.05, 2.4 + ((i * 1.13) % 3.6), -9.7 + (i % 3) * 0.12]}
            >
              <planeGeometry args={[3.4 + (i % 3) * 0.9, 1.1 + (i % 2) * 0.4]} />
              <meshBasicMaterial
                map={softBokehTexture(i % 3 === 0 ? "#5f6a7c" : "#c3cad2")}
                transparent
                opacity={0.6}
                depthWrite={false}
                fog={false}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {thirdPost && (
        <group>
          {FENCE_POST_X.map((x, i) => (
            <group key={x} position={[x, 0, -2.34]}>
              <ContactAO position={[0, 0.017, 0.06]} size={[0.34, 0.24]} />
              <InkBox args={[0.17, 1.22, 0.12]} position={[0, 0.61, 0]} color={is2026 ? "#6e4436" : "#8a5a34"} rim={rimTint} />
              <InkBox args={[0.23, 0.09, 0.17]} position={[0, 1.27, 0]} color={is2026 ? "#4a5670" : "#c08a4a"} rim={rimTint} />
              {overcast && i === 2 && (
                // serpihan cat cokelat pudar di sekitar guratan
                <group position={[0, 0, 0.066]}>
                  {[
                    [-0.055, 0.95, 0.035],
                    [0.058, 0.55, 0.028],
                    [-0.05, 0.36, 0.03],
                    [0.05, 1.08, 0.024],
                  ].map(([fx, fy, r], k) => (
                    <mesh key={k} position={[fx, fy, 0]} rotation={[0, 0, k * 0.9]}>
                      <circleGeometry args={[r, 5]} />
                      <meshBasicMaterial color="#a98a74" toneMapped={false} />
                    </mesh>
                  ))}
                </group>
              )}
              {i === 2 && typeof options?.glowFrame === "number" && (
                <Glow
                  position={[0, 0.86, 0.1]}
                  size={1.15}
                  color="#ffc46a"
                  opacity={0.55 * Math.max(0, Math.min(1, (frame - (options.glowFrame as number)) / 10))}
                />
              )}
              {i === 2 && scratchTex && (
                <mesh position={[0, 0.72, 0.064]}>
                  <planeGeometry args={[0.15, 0.3]} />
                  <meshBasicMaterial map={scratchTex} transparent toneMapped={false} />
                </mesh>
              )}
            </group>
          ))}
        </group>
      )}
      {is2026 && !overcast && (
        <group>
          <mesh position={[-1.5, 4.6, -9.6]}>
            <circleGeometry args={[0.42, 32]} />
            <meshBasicMaterial color="#fff2cc" fog={false} toneMapped={false} />
          </mesh>
          <Glow position={[-1.5, 4.6, -9.55]} size={2.6} color="#bcd4ff" opacity={0.5} />
          {Array.from({ length: 26 }, (_, i) => (
            <mesh key={i} position={[-2.9 + ((i * 1.37) % 5.8), 0.05 + ((i * 0.53) % 0.85), -8.3]}>
              <planeGeometry args={[0.07, 0.09]} />
              <meshBasicMaterial color={i % 3 === 0 ? "#8fc0ff" : "#ffcf75"} toneMapped={false} />
            </mesh>
          ))}
        </group>
      )}

      {/* Deck: plank relief, wet-vs-dry gloss, mirrored puddles */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0.9]}>
        <planeGeometry args={[5.8, 7.2]} />
        <meshStandardMaterial
          map={plankTex}
          bumpMap={bumpTex}
          bumpScale={1.6}
          roughnessMap={is2026 && !overcast ? roughTex : null}
          roughness={overcast ? 0.94 : is2026 ? 1 : 0.9}
          metalness={is2026 && !overcast ? 0.2 : 0.02}
        />
      </mesh>
      {is2026 && !overcast && (
        <PuddleReflector position={[0, -0.004, 0.9]} size={[5.8, 7.2]} mask={maskTex} strength={0.5} />
      )}
      {splashIntensity > 0 && <RainDeckRipples intensity={splashIntensity} frame={frame} />}
      {/* Ujung selatan peron: papan patah, ditambal seng gelombang darurat */}
      {brokenDeck && (
        <group position={[0.62, 0.0, -0.55]} rotation={[0, -0.12, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]} renderOrder={2}>
            <planeGeometry args={[0.92, 0.5]} />
            <meshBasicMaterial color="#130c12" />
          </mesh>
          {[
            [-0.43, 0.1, 0.0],
            [-0.4, -0.12, 0.3],
            [0.42, -0.04, Math.PI],
            [0.4, 0.15, Math.PI - 0.35],
          ].map(([x, z, r], k) => (
            <mesh key={k} rotation={[-Math.PI / 2, 0, r]} position={[x, 0.014, z]} renderOrder={3}>
              <circleGeometry args={[0.17, 3]} />
              <meshBasicMaterial color={k % 2 ? "#8d7a6c" : "#a38d7a"} />
            </mesh>
          ))}
          {/* lembar seng menutup separuh lubang, sedikit terangkat */}
          <group position={[0.12, 0.045, 0.04]} rotation={[0.03, 0.2, 0.045]}>
            <InkBox args={[0.56, 0.022, 0.46]} color={overcast ? "#aab3ba" : "#5d6a80"} rim={rimTint} />
            {[-0.21, -0.105, 0, 0.105, 0.21].map((x) => (
              <InkBox key={x} args={[0.04, 0.03, 0.45]} position={[x, 0.02, 0]} color={overcast ? "#c3cbd1" : "#74829a"} edgeWidth={0.7} />
            ))}
            {[
              [-0.25, -0.2],
              [0.25, -0.2],
              [-0.25, 0.2],
              [0.25, 0.2],
            ].map(([x, z]) => (
              <InkSphere key={`${x}${z}`} position={[x, 0.035, z]} radius={0.018} color="#8a4f38" />
            ))}
          </group>
        </group>
      )}

      {/* AO along the railing and at the feet of every post */}
      <CreviceAO position={[0, 0.014, -2.42]} size={[5.6, 0.42]} rotation={[-Math.PI / 2, 0, 0]} opacity={0.85} />
      {[-1.6, 1.6].map((x) => (
        <ContactAO key={x} position={[x, 0.015, -2.33]} size={[0.42, 0.3]} />
      ))}
      {options?.hideSign !== true &&
        [-0.66 * signScale, 0.66 * signScale].map((x) => (
          <ContactAO key={x} position={[x, 0.015, -2.22]} size={[0.34, 0.24]} />
        ))}
      <ContactAO position={[-1.34, 0.016, -1.93]} size={[0.5, 0.36]} />
      <ContactAO position={[-0.98, 0.016, -2.06]} size={[0.52, 0.3]} />
      <InkBox args={[5.8, 0.14, 0.16]} position={[0, -0.02, -2.7]} color={rail} />
      <InkBox args={[5.6, 0.014, 0.13]} position={[0, 0.004, -1.68]} color={is2026 ? "#8a7c4a" : "#f0c24b"} edgeWidth={1.0} />

      {options?.dressing === "rich" && <BridgeDressing overcast={overcast} old={is2026} />}

      {/* Canopy posts, roof and beam */}
      {[-1.6, 1.6].map((x) => (
        <InkBox key={x} args={[0.12, 3.6, 0.12]} position={[x, 1.8, -2.35]} color={is2026 ? "#35445c" : "#7b4a2a"} rim={rimTint} />
      ))}
      {options?.openSky !== true && (
        <>
          <InkBox args={[3.9, 0.16, 0.5]} position={[0, 3.58, -2.2]} color={is2026 ? "#4c362e" : storm ? "#3a2830" : "#6b3e24"} rim={rimTint} />
          <InkShape
            position={[0, 3.66, -1.94]}
            color={is2026 ? "#5e3c32" : storm ? "#4a2c34" : "#a85440"}
            points={[[-2.05, 0], [2.05, 0], [1.6, 0.56], [-1.6, 0.56]]}
          />
        </>
      )}

      {options?.hideSign !== true && (
        <>
      {/* Signboard on twin iron posts */}
      {[-0.66 * signScale, 0.66 * signScale].map((x) => (
        <InkBox key={x} args={[0.075, signY, 0.06]} position={[x, signY / 2, -2.24]} color={iron} rim={rimTint} />
      ))}
      <group position={[0, signY, -2.16]} rotation={[0, 0, is2026 ? -0.022 : 0]}>
        <InkBox args={[signW + 0.07, signH + 0.07, 0.06]} color={is2026 ? "#26333e" : "#4a2f1e"} rim={rimTint} />
        <mesh position={[0, 0, 0.034]}>
          <planeGeometry args={[signW, signH]} />
          <meshBasicMaterial map={signTex} color={overcast ? "#f4f2ee" : is2026 ? "#dce4f0" : storm ? "#93a2c4" : "#ffffff"} toneMapped={false} />
        </mesh>
        {options?.dressing === "rich" && (
          <SignLamp map={signTex} w={signW} h={signH} z={0.036} power={storm ? Math.min(1, lampFlicker) : 1} />
        )}
        {/* arsip petugas lama terselip di bingkai papan penutupan */}
        {options?.archivePaper === true && (
          <group position={[signW * 0.28, -signH / 2 - 0.02, 0.055]} rotation={[0, 0, -0.2]}>
            <InkBox args={[0.26, 0.32, 0.008]} color="#e9d9ae" />
            {[0.08, 0.02, -0.04, -0.1].map((y) => (
              <mesh key={y} position={[-0.01, y, 0.008]}>
                <planeGeometry args={[0.17, 0.014]} />
                <meshBasicMaterial color="#5a4a3a" />
              </mesh>
            ))}
          </group>
        )}
      </group>

        </>
      )}

      {/* Iron railing (straight in 2023, bent and rusty in 2026) */}
      <group position={[0, 0, -2.46]}>
        <InkBox args={[5.4, 0.075, 0.08]} position={[0, 1.0, 0]} rotation={[0, 0, is2026 ? 0.012 : 0]} color={rail} rim={rimTint} />
        <InkBox args={[5.4, 0.05, 0.06]} position={[0, 0.34, 0]} color={rail} />
        {Array.from({ length: 17 }, (_, i) => {
          const x = -2.4 + i * 0.3;
          const bent = is2026 && (i === 6 || i === 11);
          return (
            <InkBox
              key={i}
              args={[0.045, bent ? 0.8 : 1.02, 0.045]}
              position={[x, bent ? 0.42 : 0.51, 0]}
              rotation={[0, 0, bent ? (i === 6 ? 0.22 : -0.16) : 0]}
              color={rail}
              rim={rimTint}
              edgeWidth={1.1}
            />
          );
        })}
      </group>

      {/* Station clock, bench, bin, forgotten suitcase, paper schedule */}
      <group position={[-1.34, 2.12, -2.24]}>
        <InkCylinder args={[0.19, 0.19, 0.07, 24]} rotation={[Math.PI / 2, 0, 0]} color={iron} rim={rimTint} />
        <mesh position={[0, 0, 0.042]}>
          <circleGeometry args={[0.165, 24]} />
          <meshBasicMaterial map={clockTex} color={overcast ? "#f2f2f0" : is2026 ? "#9aa8c0" : storm ? "#8796b8" : "#ffffff"} toneMapped={false} />
        </mesh>
      </group>
      <group position={[1.14, 0, -1.98]}>
        <ContactShadow position={[0, 0.008, 0]} size={[1.0, 0.46]} opacity={0.5} />
        <InkBox args={[0.86, 0.065, 0.34]} position={[0, 0.42, 0]} color={is2026 ? "#4a5670" : "#9a6234"} />
        <InkBox args={[0.86, 0.22, 0.045]} position={[0, 0.68, -0.15]} color={is2026 ? "#4a5670" : "#9a6234"} />
        {[-0.34, 0.34].map((x) => (
          <InkBox key={x} args={[0.06, 0.42, 0.3]} position={[x, 0.21, 0]} color={iron} />
        ))}
      </group>
      <InkCylinder args={[0.13, 0.11, 0.52, 12]} position={[-1.34, 0.26, -1.95]} color={is2026 ? "#40525c" : "#4a7a5c"} />
      <group position={[-0.98, 0.13, -2.08]}>
        <InkBox args={[0.34, 0.24, 0.14]} color={is2026 ? "#5a4652" : "#b05a3c"} />
        <InkBox args={[0.12, 0.04, 0.03]} position={[0, 0.15, 0]} color={INK_COLOR} />
      </group>
      <InkBox args={[0.22, 0.3, 0.02]} position={[1.34, 1.5, -2.3]} color={is2026 ? "#8d96a8" : "#f4ebd8"} />
      {[-0.06, 0, 0.06].map((y) => (
        <InkBox key={y} args={[0.16, 0.012, 0.01]} position={[1.34, 1.5 + y, -2.285]} color={INK_COLOR} edgeWidth={0.5} />
      ))}
      {/* Overhead cables */}
      {[3.34, 3.46].map((y, i) => (
        <InkBox key={y} args={[6, 0.012, 0.012]} position={[0, y, -3.0]} rotation={[0, 0, i ? 0.03 : -0.022]} color={INK_COLOR} edgeWidth={0.6} />
      ))}

      {/* Hanging station lamps (in 2026 the right-hand one is the assembly below).
          z = -2.02 puts the cords physically behind the beam's front face (-1.95). */}
      {(is2026 ? [-1.34] : [-1.34, 1.34]).map((x, i) => {
        const dead = (is2026 && i === 0) || overcast;
        const amount = dead ? 0 : lampFlicker;
        return (
          <group key={x} position={[x, 3.18, -2.02]} rotation={[0, 0, storm ? Math.sin(t * 3.4 + i * 2) * 0.2 : Math.sin(t * 1.3 + i) * (is2026 ? 0.07 : 0.03)]}>
            <InkBox args={[0.02, 0.36, 0.02]} position={[0, 0.2, 0]} color={INK_COLOR} />
            <InkShape
              color={is2026 ? "#35445c" : "#6a4128"}
              points={[[-0.21, -0.05], [-0.08, 0.1], [0.08, 0.1], [0.21, -0.05]]}
            />
            <InkSphere position={[0, -0.1, 0]} radius={0.075} color={dead || amount < 0.05 ? "#4a5466" : "#ffdf95"} unlit />
            {amount > 0.02 && (
              <>
                <Glow position={[0, -0.1, 0.1]} size={is2026 ? 1.25 : 1.4} color="#ffcb70" opacity={0.6 * Math.min(1, amount)} />
                <pointLight position={[0, -0.25, 0.3]} color="#ffb862" intensity={(is2026 ? 3.4 : 3.0) * amount} distance={6.5} decay={2} />
              </>
            )}
          </group>
        );
      })}
      {/*
        2026 lit lamp: shade, bulb and beam are ONE locked assembly. The group
        origin is the bulb = cone apex, so they can never drift apart under
        camera parallax. It does not sway, which keeps the beam where it falls.
      */}
      {is2026 && (
        <group position={BEAM_APEX}>
          {/* cord trimmed right under the canopy beam lip so it never crosses the front of the roof */}
          <LampCordToCanopy lampPos={BEAM_APEX} shadeTopLocalY={0.2} />
          <InkShape
            color="#35445c"
            points={[[-0.21, 0.05], [-0.08, 0.2], [0.08, 0.2], [0.21, 0.05]]}
          />
          <InkSphere position={[0, 0, 0]} radius={0.075} color={lampFlicker < 0.05 ? "#4a5466" : "#ffdf95"} unlit />
          {lampFlicker > 0.02 && (
            <>
              <Glow position={[0, 0, 0.1]} size={1.25} color="#ffcb70" opacity={0.6 * Math.min(1, lampFlicker)} />
              <Glow position={[0, 0, 0.12]} size={0.42} color="#fff0c4" opacity={0.75 * Math.min(1, lampFlicker)} />
              {/* shadow-casting key: same origin as bulb and cone, flickers and dies with them */}
              <ShadowKeyLight spec={BULB_LIGHT} scale={lampFlicker} />
              <pointLight position={[0, -0.15, 0.3]} color="#ffb862" intensity={1.2 * lampFlicker} distance={5} decay={2} />
              <LightPoolCone
                lampPosition={[0, 0, 0]}
                floorY={0.012 - BEAM_APEX[1]}
                color="#ffb862"
                coneRadius={1.0}
                coneOpacity={0.07 * lampFlicker}
                floorRadius={1.5}
                floorOpacity={0.34 * lampFlicker}
              />
            </>
          )}
        </group>
      )}
      {!is2026 && !storm && <Glow position={[0, 2.2, -2.62]} size={[4.2, 2.6]} color="#ffd08a" opacity={0.18} />}

      {Array.isArray(options?.ghostCups) && (
        <>
          {(options!.ghostCups as [number, number, number][]).map((p, i) => (
            <GhostCup key={i} position={p} phase={i * 0.43} />
          ))}
        </>
      )}

      {showForegroundBars && (
        <group position={[0, 1.3, 2.3]}>
          {[-0.74, 0.74].map((x) => (
            <InkBox key={x} args={[0.07, 3.6, 0.07]} position={[x, 0, 0]} color="#17121c" />
          ))}
          <InkBox args={[2.1, 0.07, 0.08]} position={[0, 1.44, 0]} color="#17121c" />
          <InkBox args={[2.1, 0.07, 0.08]} position={[0, -0.86, 0]} color="#17121c" />
        </group>
      )}
    </group>
  );
};
