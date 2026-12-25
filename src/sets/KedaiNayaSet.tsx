import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { ContactShadow, INK_COLOR, InkBox, InkCylinder } from "./cartoonPrimitives";
import {
  kedaiMenuTexture,
  softBokehTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

function hash01(seed: number): number {
  const x = Math.sin(seed * 73.1 + 19.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * KedaiNayaSet — 3D Cartoon Diorama hillside tea-shop matching `reference/frames/`:
 * - Outlined wood plank deck & rustic railing (`woodPlankTexture` + `InkBox`)
 * - Simple layered dusk silhouette hills + soft glowing sun orb
 * - Outlined round lanterns, cream swaying curtain, small chalkboard menu
 * - Wooden table with clay teapot + 2 outlined ceramic teacups with handles & saucers
 * - Soft radial-gradient bokeh circles (NO sharp polygons!) framing corners clear of Naya's face
 */
export const KedaiNayaSet: React.FC<SetProps> = ({ mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";

  const woodTex = useMemo(
    () => woodPlankTexture(isNight ? "#3a2c2b" : "#966039", INK_COLOR, 2, 2),
    [isNight]
  );
  const tableTex = useMemo(
    () => woodPlankTexture(isNight ? "#44302c" : "#a86d42", INK_COLOR, 1, 1),
    [isNight]
  );
  const menuTex = useMemo(() => kedaiMenuTexture(), []);
  const bokehGold = useMemo(() => softBokehTexture("#ffe08e"), []);
  const bokehPink = useMemo(() => softBokehTexture("#f7a8be"), []);
  const bokehCool = useMemo(() => softBokehTexture("#5d8cd4"), []);

  const woodDark = isNight ? "#241b1f" : "#5a371f";

  const fgPetals = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        // Keep bokeh strictly around bottom/edge framing — NEVER over center face!
        x0: i % 2 === 0 ? -1.4 + hash01(i * 3.1) * 0.8 : 0.6 + hash01(i * 5.7) * 0.9,
        y0: i < 6 ? 0.35 + hash01(i * 2.3) * 0.68 : 2.35 + hash01(i * 4.3) * 0.65,
        z: 1.45 + hash01(i * 1.9) * 0.85,
        size: 0.28 + hash01(i * 7.1) * 0.24,
        pink: i % 3 === 0,
      })),
    []
  );

  return (
    <group>
      {/* Simple layered cartoon hills */}
      <mesh position={[-3.0, -0.5, -9.5]} scale={[5.6, 2.1, 2.8]}>
        <sphereGeometry args={[1, 24, 14]} />
        <meshStandardMaterial color={isNight ? "#0e1d3f" : "#b3806d"} roughness={0.98} />
      </mesh>
      <mesh position={[3.2, -0.5, -10.8]} scale={[5.8, 2.4, 3.0]}>
        <sphereGeometry args={[1, 24, 14]} />
        <meshStandardMaterial color={isNight ? "#0a152e" : "#8f6168"} roughness={0.98} />
      </mesh>

      {/* Outlined wooden terrace plank deck */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -0.5]} receiveShadow>
        <planeGeometry args={[7.5, 5.2]} />
        <meshStandardMaterial map={woodTex} roughness={0.86} />
      </mesh>

      {/* Outlined wooden railing along back edge */}
      <group position={[0, 0, -1.92]}>
        <InkBox args={[6.4, 0.09, 0.12]} position={[0, 0.86, 0]} color={woodDark} />
        <InkBox args={[6.4, 0.06, 0.08]} position={[0, 0.44, 0]} color={woodDark} />
        {[-2.4, -1.2, 0, 1.2, 2.4].map((rx, i) => (
          <InkBox key={`rp-${i}`} args={[0.1, 0.92, 0.1]} position={[rx, 0.46, 0]} color={woodDark} />
        ))}
      </group>

      {/* Small outlined chalkboard menu standing left-back */}
      <group position={[-1.12, 0, -1.38]} rotation={[0, 0.3, 0]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.7, 0.42]} opacity={0.44} />
        <InkBox args={[0.56, 0.82, 0.05]} position={[0, 0.64, 0]} color={woodDark} />
        <mesh position={[0, 0.64, 0.028]}>
          <planeGeometry args={[0.52, 0.78]} />
          <meshBasicMaterial map={menuTex} />
        </mesh>
        <InkBox args={[0.055, 0.44, 0.055]} position={[-0.2, 0.22, 0]} color={woodDark} />
        <InkBox args={[0.055, 0.44, 0.055]} position={[0.2, 0.22, 0]} color={woodDark} />
      </group>

      {/* Terracotta flower pots on rear railing */}
      <group position={[-0.6, 0.92, -1.9]}>
        {[-0.24, 0, 0.24].map((px, i) => (
          <group key={`pot-${i}`} position={[px, 0.08, 0]}>
            <InkCylinder args={[0.082, 0.06, 0.15, 10]} color="#c46642" />
            <mesh position={[0, 0.12, 0]}>
              <sphereGeometry args={[0.092, 10, 8]} />
              <meshStandardMaterial color={i === 1 ? "#5a8248" : "#4b7042"} roughness={0.9} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Wooden table + outlined clay teapot + 2 teacups w/ saucers & handles */}
      <group position={[0.92, 0, -0.78]}>
        <ContactShadow position={[0, 0.01, 0]} size={[1.18, 0.68]} opacity={0.48} />
        <InkBox args={[1.0, 0.075, 0.62]} position={[0, 0.7, 0]} map={tableTex} />
        {[
          [-0.42, 0.34, -0.22],
          [0.42, 0.34, -0.22],
          [-0.42, 0.34, 0.22],
          [0.42, 0.34, 0.22],
        ].map(([lx, ly, lz], i) => (
          <InkBox key={`tl-${i}`} args={[0.065, 0.68, 0.065]} position={[lx, ly, lz]} color={woodDark} />
        ))}
        {/* Clay teapot */}
        <group position={[0.24, 0.85, -0.06]}>
          <mesh>
            <sphereGeometry args={[0.115, 12, 10]} />
            <meshStandardMaterial color="#9e563a" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.115, 0]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshStandardMaterial color="#753d28" />
          </mesh>
        </group>
        {/* Two ceramic teacups */}
        {[-0.26, -0.02].map((cx, ci) => (
          <group key={`tc-${ci}`} position={[cx, 0.75, ci === 0 ? 0.08 : 0.02]}>
            <InkCylinder args={[0.098, 0.078, 0.022, 12]} color="#f5ebe0" />
            <InkCylinder
              args={[0.065, 0.052, 0.12, 12]}
              position={[0, 0.07, 0]}
              color={ci === 0 ? "#8ea393" : "#d9b08c"}
            />
          </group>
        ))}
      </group>

      {/* Outlined wooden tea-stall roof framing right edge + plain cream curtain + round lanterns */}
      <group position={[1.55, 0, -1.05]}>
        <InkBox args={[0.13, 2.75, 0.13]} position={[0.12, 1.38, 0]} color={woodDark} />
        <InkBox
          args={[1.65, 0.12, 0.92]}
          position={[-0.58, 2.66, 0.1]}
          rotation={[0.05, 0, 0.16]}
          color={woodDark}
        />
        {/* Plain swaying cream noren curtain */}
        <mesh
          position={[-0.58, 2.34, 0.34]}
          rotation={[Math.sin(t * 1.4) * 0.05, 0, 0]}
        >
          <planeGeometry args={[1.05, 0.4]} />
          <meshStandardMaterial color="#f2e4cf" roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        {[-1.08, -0.45].map((lx, i) => (
          <group
            key={`ln-${i}`}
            position={[lx, 2.26 + i * 0.06, 0.25]}
            rotation={[0, 0, Math.sin(t * 1.1 + i) * 0.04]}
          >
            <InkBox args={[0.02, 0.34, 0.02]} position={[0, 0.17, 0]} color={INK_COLOR} />
            <mesh>
              <sphereGeometry args={[0.14, 14, 12]} />
              <meshBasicMaterial color={isNight ? "#ffbe5c" : "#ffe29c"} />
            </mesh>
            <mesh position={[0, 0, 0.04]}>
              <planeGeometry args={[0.72, 0.72]} />
              <meshBasicMaterial
                map={bokehGold}
                transparent
                opacity={isNight ? 0.4 : 0.46}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Soft radial bokeh circles in corners/bottom (ZERO sharp polygons, NEVER over Naya's face!) */}
      {fgPetals.map((p, i) => (
        <mesh
          key={`bk-${i}`}
          position={[
            p.x0 + Math.sin(t * 0.65 + i) * 0.12,
            p.y0 + Math.cos(t * 0.45 + i * 1.3) * 0.08,
            p.z,
          ]}
        >
          <planeGeometry args={[p.size * 2, p.size * 2]} />
          <meshBasicMaterial
            map={isNight ? bokehCool : p.pink ? bokehPink : bokehGold}
            transparent
            opacity={isNight ? 0.26 : 0.48}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
};
