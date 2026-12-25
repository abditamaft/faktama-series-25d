import React, { useEffect, useMemo } from "react";
import * as THREE from "three";

export interface ReflectiveFloorProps {
  /** Base tint color of the dark glossy floor */
  color?: string;
  /** Subtle ambient pool reflection tint */
  poolColor?: string;
  /** Floor plane width/depth in world units */
  size?: [number, number];
  /** Enable crisp ice-white perspective cracked-glass pattern */
  crackedGlass?: boolean;
  /** Crack expansion progress (0 = uncracked smooth floor, 1 = wide shattered glass) */
  crackProgress?: number;
  /** Razor-sharp ice-white crack line color */
  crackColor?: string;
  /** Subtle ice-blue edge tint */
  crackGlowColor?: string;
  /** World-space crack center [x, z] */
  crackCenter?: [number, number];
  /** Wide crack decal coverage in world units */
  crackSize?: number;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createGlossyFloorTexture(
  baseColor: string,
  poolColor: string
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Smooth cool midnight sheen pool (NOT a bright white blotch!)
  const g = ctx.createRadialGradient(256, 256, 12, 256, 256, 240);
  g.addColorStop(0.0, poolColor);
  g.addColorStop(0.42, "rgba(12, 26, 62, 0.72)");
  g.addColorStop(0.8, "rgba(4, 10, 28, 0.92)");
  g.addColorStop(1.0, baseColor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  return c;
}

/**
 * Generates sharp crystalline tempered-glass fractures (#d8efff)
 * radiating wide across perspective floor — crisp needle lines, NOT blurry neon!
 */
export function createSharpCracksTexture(
  crackColor: string,
  glowColor: string
): HTMLCanvasElement {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;
  const rand = seededRandom(88421);

  const primaryCount = 15;
  const rays: Array<Array<[number, number]>> = [];

  for (let i = 0; i < primaryCount; i++) {
    const baseAngle = (i / primaryCount) * Math.PI * 2 + (rand() - 0.5) * 0.2;
    const maxLen = size * (0.34 + rand() * 0.15);
    const pts: Array<[number, number]> = [[cx, cy]];
    const segs = 7;
    let curAngle = baseAngle;
    for (let s = 1; s <= segs; s++) {
      const dist = (s / segs) * maxLen;
      curAngle += (rand() - 0.5) * 0.16;
      pts.push([cx + Math.cos(curAngle) * dist, cy + Math.sin(curAngle) * dist]);
    }
    rays.push(pts);
  }

  // Secondary sharp splinter branches shooting off primary needles
  const splinters: Array<[number, number, number, number]> = [];
  for (let i = 0; i < rays.length; i++) {
    const pts = rays[i];
    for (let s = 1; s < pts.length - 1; s++) {
      if (rand() < 0.65) {
        const [sx, sy] = pts[s];
        const a = Math.atan2(sy - cy, sx - cx) + (rand() < 0.5 ? 0.52 : -0.52) * (0.6 + rand() * 0.7);
        const len = 34 + rand() * 88;
        splinters.push([sx, sy, sx + Math.cos(a) * len, sy + Math.sin(a) * len]);
      }
    }
  }

  const strokeLines = (
    stroke: string,
    baseWidth: number,
    alpha: number,
    blur: number
  ): void => {
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "miter";
    ctx.globalAlpha = alpha;
    if (blur > 0) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = blur;
    }

    // Tapered radial primary glass cracks (crisp sharp tips!)
    for (const pts of rays) {
      for (let s = 0; s < pts.length - 1; s++) {
        const taper = 1 - (s / pts.length) * 0.68;
        ctx.lineWidth = Math.max(0.9, baseWidth * taper);
        ctx.beginPath();
        ctx.moveTo(pts[s][0], pts[s][1]);
        ctx.lineTo(pts[s + 1][0], pts[s + 1][1]);
        ctx.stroke();
      }
    }

    // Sharp angular concentric ring shards
    ctx.lineWidth = Math.max(0.8, baseWidth * 0.58);
    for (let ring = 1; ring <= 4; ring++) {
      for (let i = 0; i < primaryCount; i++) {
        if (ring >= 3 && rand() < 0.34) continue;
        const p1 = rays[i][ring];
        const p2 = rays[(i + 1) % primaryCount][ring];
        if (!p1 || !p2) continue;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();
      }
    }

    // Fine hairline splinter forks
    ctx.lineWidth = Math.max(0.7, baseWidth * 0.48);
    for (const [x1, y1, x2, y2] of splinters) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Very subtle crisp cyan edge + razor-sharp #d8efff white-ice fracture core
  strokeLines(glowColor, 5.8, 0.28, 7);
  strokeLines(crackColor, 2.5, 0.96, 0);

  // Tiny crisp impact center pinhole spark (NOT a large hazy circle)
  const pin = ctx.createRadialGradient(cx, cy, 1, cx, cy, 26);
  pin.addColorStop(0.0, "rgba(255,255,255,0.92)");
  pin.addColorStop(0.35, "rgba(216,239,255,0.38)");
  pin.addColorStop(1.0, "rgba(216,239,255,0.0)");
  ctx.fillStyle = pin;
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

/**
 * Lightweight glossy dark mirror floor with optional sharp crystalline cracked glass.
 * Floor renders at order 0, blurred character reflections at order 2, sharp cracks at order 3
 * — zero expensive multi-pass FBOs on RTX 3050 4GB.
 */
export const ReflectiveFloor: React.FC<ReflectiveFloorProps> = ({
  color = "#030716",
  poolColor = "#12285a",
  size = [32, 32],
  crackedGlass = false,
  crackProgress = 1,
  crackColor = "#d8efff",
  crackGlowColor = "#88ccff",
  crackCenter = [0, 0],
  crackSize = 6.2,
}) => {
  const poolTex = useMemo(() => {
    const t = new THREE.CanvasTexture(createGlossyFloorTexture(color, poolColor));
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [color, poolColor]);

  const crackTex = useMemo(() => {
    if (!crackedGlass) return null;
    const t = new THREE.CanvasTexture(
      createSharpCracksTexture(crackColor, crackGlowColor)
    );
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  }, [crackedGlass, crackColor, crackGlowColor]);

  useEffect(() => () => poolTex.dispose(), [poolTex]);
  useEffect(() => () => crackTex?.dispose(), [crackTex]);

  const showCrack = crackedGlass && crackTex && crackProgress > 0.001;
  // Scale crack spread smoothly outward from impact point beneath character's feet
  const spreadScale = Math.max(0.08, Math.min(1.0, crackProgress));
  const crackOpacity = Math.min(1, spreadScale * 1.45);

  return (
    <group>
      {/* Deep abyss base beneath reflection (renderOrder -1) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -3.0, 0]}
        renderOrder={-1}
      >
        <planeGeometry args={[52, 52]} />
        <meshBasicMaterial color="#020510" />
      </mesh>

      {/* Glossy dark midnight glass floor (depthWrite false so vertical reflection shows clearly!) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.02, 0]}
        receiveShadow
        renderOrder={0}
      >
        <planeGeometry args={size} />
        <meshStandardMaterial
          map={poolTex}
          roughness={0.22}
          metalness={0.68}
          depthWrite={false}
        />
      </mesh>

      {/* Sharp perspective ice-white fractures (only visible once crackProgress > 0!) */}
      {showCrack && crackTex && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[crackCenter[0], 0.003, crackCenter[1]]}
          scale={[spreadScale, spreadScale, 1]}
          renderOrder={3}
        >
          <planeGeometry args={[crackSize, crackSize]} />
          <meshBasicMaterial
            map={crackTex}
            transparent
            opacity={crackOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
};
