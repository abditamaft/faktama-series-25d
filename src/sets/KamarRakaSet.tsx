import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { SetProps } from "./types";

function createFloorTileTexture(isNight: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  const base = isNight ? "#151d33" : "#b89572";
  const tile = isNight ? "#1d2744" : "#cca984";
  const grout = isNight ? "#0b1122" : "#806244";
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const step = 128;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = (x / step + y / step) % 2 === 0 ? tile : base;
      ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      ctx.strokeStyle = grout;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, step, step);
    }
  }
  return c;
}

function createMoonGridTexture(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.clearRect(0, 0, 512, 512);

  const rows = 2;
  const cols = 3;
  const pad = 28;
  const cellW = (512 - pad * (cols + 1)) / cols;
  const cellH = (512 - pad * (rows + 1)) / rows;

  ctx.fillStyle = color;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillRect(
        pad + col * (cellW + pad),
        pad + r * (cellH + pad),
        cellW,
        cellH
      );
    }
  }
  return c;
}

function createTrapezoidSpillTexture(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.clearRect(0, 0, 512, 512);

  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0.0, "rgba(255, 194, 92, 0.56)");
  g.addColorStop(0.45, "rgba(255, 168, 70, 0.22)");
  g.addColorStop(1.0, "rgba(255, 160, 64, 0.0)");

  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, 148);
  ctx.lineTo(512, 24);
  ctx.lineTo(512, 488);
  ctx.lineTo(0, 368);
  ctx.closePath();
  ctx.fill();
  return c;
}

/**
 * KamarRakaSet (Episode 1 core interior set):
 * - Narrow bedroom switchable between `midnight_teal` (moonlight) and `golden_hour`
 * - Grilled window casting crisp moonlight/dusk grid pattern across floor & back wall
 * - Wooden desk with recurring story prop: **vintage radio glowing amber**
 * - Warm trapezoidal volumetric light spill streaming from cracked side doorway
 */
export const KamarRakaSet: React.FC<SetProps> = ({ mood, options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const radioGlowOn = options?.radioOn !== false;
  const radioPulse = radioGlowOn ? 0.9 + Math.sin(t * 3.1) * 0.14 : 0.12;

  const floorTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(createFloorTileTexture(isNight));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.needsUpdate = true;
    return tex;
  }, [isNight]);

  const moonGridTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(
      createMoonGridTexture(isNight ? "#8db8ff" : "#ffd699")
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [isNight]);

  const spillTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(createTrapezoidSpillTexture());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => () => floorTex.dispose(), [floorTex]);
  useEffect(() => () => moonGridTex.dispose(), [moonGridTex]);
  useEffect(() => () => spillTex.dispose(), [spillTex]);

  const wallColor = isNight ? "#121a34" : "#8b6852";
  const wallLowerColor = isNight ? "#0d1428" : "#6b4c3a";
  const outlineCol = "#0c0f18";
  const woodColor = isNight ? "#3a2926" : "#6e472d";

  return (
    <group>
      {/* Tiled narrow bedroom floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, -0.8]}
        receiveShadow
      >
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.78} />
      </mesh>

      {/* Back wall with two-tone wainscot */}
      <mesh position={[0, 2.5, -2.5]} receiveShadow>
        <planeGeometry args={[8.5, 5.2]} />
        <meshStandardMaterial color={wallColor} roughness={0.94} />
      </mesh>
      <mesh position={[0, 0.72, -2.49]} receiveShadow>
        <planeGeometry args={[8.5, 1.44]} />
        <meshStandardMaterial color={wallLowerColor} roughness={0.95} />
      </mesh>
      {/* Thin dark room cornice / dado trim */}
      <mesh position={[0, 1.44, -2.47]}>
        <boxGeometry args={[8.5, 0.05, 0.04]} />
        <meshBasicMaterial color={outlineCol} />
      </mesh>

      {/* Left & right narrow side walls */}
      <mesh
        position={[-2.9, 2.5, -0.4]}
        rotation={[0, Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[7, 5.2]} />
        <meshStandardMaterial
          color={isNight ? "#0e152b" : "#785846"}
          roughness={0.95}
        />
      </mesh>
      <mesh
        position={[2.9, 2.5, -0.4]}
        rotation={[0, -Math.PI / 2, 0]}
        receiveShadow
      >
        <planeGeometry args={[7, 5.2]} />
        <meshStandardMaterial
          color={isNight ? "#0f1730" : "#7c5a46"}
          roughness={0.95}
        />
      </mesh>

      {/* Grilled window (kisi) on upper back-right wall */}
      <group position={[1.05, 2.45, -2.45]}>
        <mesh>
          <planeGeometry args={[1.9, 1.55]} />
          <meshBasicMaterial color={isNight ? "#335aa6" : "#ffcf86"} />
        </mesh>
        {/* Outer frame */}
        {[
          [0, 0.79, 1.98, 0.07],
          [0, -0.79, 1.98, 0.07],
          [-0.96, 0, 0.07, 1.64],
          [0.96, 0, 0.07, 1.64],
        ].map(([x, y, w, h], i) => (
          <mesh key={`wf-${i}`} position={[x, y, 0.02]}>
            <boxGeometry args={[w, h, 0.06]} />
            <meshStandardMaterial color={woodColor} roughness={0.9} />
          </mesh>
        ))}
        {/* Vertical & horizontal grille bars */}
        {[-0.32, 0.32].map((gx, i) => (
          <mesh key={`gv-${i}`} position={[gx, 0, 0.025]}>
            <boxGeometry args={[0.045, 1.56, 0.04]} />
            <meshBasicMaterial color={outlineCol} />
          </mesh>
        ))}
        <mesh position={[0, 0.02, 0.025]}>
          <boxGeometry args={[1.9, 0.045, 0.04]} />
          <meshBasicMaterial color={outlineCol} />
        </mesh>
      </group>

      {/* Projected moonlight / dusk window-grid pattern on floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, -0.18]}
        position={[0.45, 0.004, -0.1]}
      >
        <planeGeometry args={[2.15, 1.85]} />
        <meshBasicMaterial
          map={moonGridTex}
          transparent
          opacity={isNight ? 0.36 : 0.44}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* Faint wall grid wash */}
      <mesh position={[-0.75, 2.05, -2.47]}>
        <planeGeometry args={[1.3, 1.1]} />
        <meshBasicMaterial
          map={moonGridTex}
          transparent
          opacity={isNight ? 0.14 : 0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Hanging ceiling bulb silhouette */}
      <group position={[-0.35, 3.65, -1.2]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.8, 6]} />
          <meshBasicMaterial color={outlineCol} />
        </mesh>
        <mesh>
          <coneGeometry args={[0.38, 0.16, 12]} />
          <meshStandardMaterial color="#1f2830" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.09, 0]}>
          <sphereGeometry args={[0.075, 12, 10]} />
          <meshBasicMaterial color={isNight ? "#4a5368" : "#ffe6a6"} />
        </mesh>
      </group>

      {/* Wooden desk on left-back + **vintage radio glowing amber** (story motif!) */}
      <group position={[-1.45, 0, -1.65]}>
        {/* Tabletop & legs */}
        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.45, 0.08, 0.72]} />
          <meshStandardMaterial color={woodColor} roughness={0.88} />
        </mesh>
        {[
          [-0.64, 0.43, -0.28],
          [0.64, 0.43, -0.28],
          [-0.64, 0.43, 0.28],
          [0.64, 0.43, 0.28],
        ].map(([lx, ly, lz], i) => (
          <mesh key={`leg-${i}`} position={[lx, ly, lz]}>
            <boxGeometry args={[0.07, 0.86, 0.07]} />
            <meshStandardMaterial color={woodColor} roughness={0.9} />
          </mesh>
        ))}

        {/* Vintage portable radio */}
        <group position={[0.12, 1.07, 0.04]} rotation={[0, 0.22, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.48, 0.3, 0.22]} />
            <meshStandardMaterial color="#5c3926" roughness={0.82} />
          </mesh>
          {/* Thin outline trim */}
          <mesh position={[0, 0, 0.112]}>
            <boxGeometry args={[0.49, 0.31, 0.008]} />
            <meshBasicMaterial color={outlineCol} />
          </mesh>
          <mesh position={[0, 0, 0.115]}>
            <boxGeometry args={[0.45, 0.27, 0.008]} />
            <meshStandardMaterial color="#6e4630" roughness={0.85} />
          </mesh>
          {/* Glowing amber frequency dial */}
          <mesh position={[0.11, 0.05, 0.122]}>
            <planeGeometry args={[0.16, 0.095]} />
            <meshBasicMaterial color={radioGlowOn ? "#ffbc4e" : "#443a32"} />
          </mesh>
          {/* Soft amber glow halo around radio dial */}
          {radioGlowOn && (
            <mesh position={[0.11, 0.05, 0.135]}>
              <circleGeometry args={[0.26, 16]} />
              <meshBasicMaterial
                color="#ff9b34"
                transparent
                opacity={0.28 * radioPulse}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}
          {/* Antenna */}
          <mesh position={[0.14, 0.32, -0.05]} rotation={[0, 0, -0.22]}>
            <cylinderGeometry args={[0.008, 0.008, 0.42, 6]} />
            <meshBasicMaterial color="#b4c0d2" />
          </mesh>
          {/* Local amber bounce light onto desk */}
          <pointLight
            position={[0.11, 0.12, 0.3]}
            color="#ff9e38"
            intensity={radioGlowOn ? 2.6 * radioPulse : 0}
            distance={3.6}
            decay={2}
          />
        </group>
      </group>

      {/* Cracked doorway frame on left wall + warm trapezoidal volumetric light spill */}
      <group position={[-2.85, 0, -0.35]}>
        {/* Vertical warm hallway light sliver */}
        <mesh position={[0.02, 1.35, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.22, 2.7]} />
          <meshBasicMaterial color="#ffbe5c" />
        </mesh>
        {/* Floor trapezoidal volumetric spill stretching across bedroom */}
        <mesh
          position={[1.38, 0.006, 0.1]}
          rotation={[-Math.PI / 2, 0, -0.14]}
        >
          <planeGeometry args={[2.8, 1.9]} />
          <meshBasicMaterial
            map={spillTex}
            transparent
            opacity={isNight ? 0.72 : 0.45}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Thin soft volumetric light sheet tilted gently through room air */}
        <mesh position={[1.1, 1.15, 0.08]} rotation={[0, 0.05, 0]}>
          <planeGeometry args={[2.2, 2.25]} />
          <meshBasicMaterial
            map={spillTex}
            transparent
            opacity={isNight ? 0.24 : 0.12}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <pointLight
          position={[0.35, 1.35, 0]}
          color="#ffb24d"
          intensity={isNight ? 3.2 : 1.5}
          distance={5.5}
          decay={2}
        />
      </group>
    </group>
  );
};
