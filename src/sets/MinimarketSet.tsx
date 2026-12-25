import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { ContactShadow, INK_COLOR, InkBox, InkCylinder } from "./cartoonPrimitives";
import {
  asphaltWetTexture,
  minimarketShelfTexture,
  minimarketSignTexture,
  verticalReflectionTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

/**
 * MinimarketSet — 3D Cartoon Diorama matching `02_v2_minimarket_refleksi.png`:
 * - ZERO hardcoded NPCs! (Driven strictly from `shot.npcs[]`)
 * - Sized to fit 9:16 vertical frustum cleanly so **`MINIMARKET 24 JAM`** is 100% UNCROPPED!
 * - Clean red-yellow-blue fascia bands with crisp `#1b161e` ink outlines
 * - Clear storefront glass with flat colorful shelf boxes (`minimarketShelfTexture`, zero text!)
 * - Blue plastic chair + round table w/ iced coffee cup + red plastic chair in front
 * - Glossy wet tiled floor with vertical blurred neon/window reflections
 */
export const MinimarketSet: React.FC<SetProps> = ({ mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const signFlicker = isNight ? 0.96 + Math.sin(t * 7.8) * 0.035 : 1.0;

  const signTex = useMemo(() => minimarketSignTexture(), []);
  const shelfTex = useMemo(() => minimarketShelfTexture(isNight), [isNight]);
  const floorTex = useMemo(() => asphaltWetTexture(isNight), [isNight]);
  const vReflTex = useMemo(() => verticalReflectionTexture("minimarket"), []);

  return (
    <group>
      {/* Wet asphalt/tiled street floor + stretched blurred vertical reflections */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -0.4]} receiveShadow renderOrder={0}>
        <planeGeometry args={[9, 9]} />
        <meshStandardMaterial map={floorTex} roughness={0.32} metalness={0.45} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 0.72]} renderOrder={1}>
        <planeGeometry args={[3.4, 3.2]} />
        <meshBasicMaterial
          map={vReflTex}
          transparent
          opacity={isNight ? 0.68 : 0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Raised concrete terrace curb with dark ink outline */}
      <InkBox args={[4.4, 0.16, 1.8]} position={[0, 0.08, -1.42]} color={isNight ? "#2a354a" : "#b8a894"} />
      {/* Subtle yellow curb safety lip */}
      <InkBox args={[4.4, 0.035, 0.06]} position={[0, 0.165, -0.54]} color="#e6ba4c" />

      {/* Main building shell sized nicely inside 9:16 frame */}
      <InkBox args={[3.9, 3.55, 0.7]} position={[0, 1.92, -2.65]} color={isNight ? "#1c2a42" : "#dfd3c2"} />

      {/* Storefront glowing glass windows showing colorful flat product boxes */}
      {[-0.86, 0.86].map((wx, idx) => (
        <group key={`win-${idx}`} position={[wx, 1.38, -2.28]}>
          {/* Back shelf plane (flat solid colored boxes, zero text!) */}
          <mesh position={[0, 0, -0.02]}>
            <planeGeometry args={[1.56, 1.96]} />
            <meshBasicMaterial map={shelfTex} />
          </mesh>
          {/* Crisp dark window frame mullions */}
          <InkBox args={[1.66, 0.07, 0.06]} position={[0, 1.0, 0.04]} color={INK_COLOR} />
          <InkBox args={[1.66, 0.07, 0.06]} position={[0, -1.0, 0.04]} color={INK_COLOR} />
          <InkBox args={[0.07, 2.04, 0.06]} position={[-0.8, 0, 0.04]} color={INK_COLOR} />
          <InkBox args={[0.07, 2.04, 0.06]} position={[0.8, 0, 0.04]} color={INK_COLOR} />
        </group>
      ))}

      {/* Storefront fascia canopy — width 3.12 so "MINIMARKET 24 JAM" sits 100% UNCROPPED inside 9:16! */}
      <group position={[0, 2.86, -2.02]}>
        <InkBox args={[3.24, 0.76, 0.56]} color="#103860" />
        <mesh position={[0, 0, 0.286]}>
          <planeGeometry args={[3.14, 0.68]} />
          <meshBasicMaterial
            map={signTex}
            color={new THREE.Color(signFlicker, signFlicker * 0.99, signFlicker)}
          />
        </mesh>
        {/* Crisp warm glow pouring onto terrace & wet street */}
        <pointLight
          position={[0, -0.45, 1.2]}
          color="#ffd48c"
          intensity={isNight ? 3.8 : 1.6}
          distance={7.5}
          decay={2}
        />
      </group>

      {/* Blue plastic chair (left front, matches `02_v2_minimarket_refleksi`) */}
      <group position={[-0.95, 0.16, -0.98]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.66, 0.52]} opacity={0.5} />
        <InkBox args={[0.42, 0.055, 0.42]} position={[0, 0.42, 0]} color="#2c75b8" />
        <InkBox args={[0.42, 0.42, 0.05]} position={[0, 0.64, -0.18]} color="#2c75b8" />
        {[
          [-0.17, 0.21, -0.17],
          [0.17, 0.21, -0.17],
          [-0.17, 0.21, 0.17],
          [0.17, 0.21, 0.17],
        ].map(([lx, ly, lz], i) => (
          <InkBox key={`bl-${i}`} args={[0.048, 0.42, 0.048]} position={[lx, ly, lz]} color="#245f96" />
        ))}
      </group>

      {/* Round pedestal table with iced coffee cup + saucer + pack */}
      <group position={[-0.22, 0.16, -0.98]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.72, 0.52]} opacity={0.5} />
        <InkCylinder args={[0.24, 0.26, 0.04, 16]} position={[0, 0.02, 0]} color="#c4bfb6" />
        <InkCylinder args={[0.045, 0.052, 0.62, 10]} position={[0, 0.34, 0]} color="#b4afa6" />
        <InkCylinder args={[0.38, 0.38, 0.045, 18]} position={[0, 0.66, 0]} color="#ede6da" />
        {/* Iced coffee glass + straw */}
        <group position={[-0.1, 0.77, 0.02]}>
          <InkCylinder args={[0.072, 0.054, 0.18, 12]} color="#9d6d48" />
          <InkCylinder args={[0.068, 0.068, 0.025, 12]} position={[0, 0.095, 0]} color="#d6e2ec" />
          <InkBox args={[0.015, 0.14, 0.015]} position={[0.02, 0.14, 0]} rotation={[0, 0, -0.2]} color="#3a241a" />
        </group>
        {/* Small red pack box next to cup */}
        <InkBox args={[0.14, 0.036, 0.09]} position={[0.16, 0.705, 0.04]} color="#d94638" />
      </group>

      {/* Red plastic chair (right front, matches `02_v2_minimarket_refleksi`) */}
      <group position={[0.58, 0.16, -0.98]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.66, 0.52]} opacity={0.5} />
        <InkBox args={[0.42, 0.055, 0.42]} position={[0, 0.42, 0]} color="#d94638" />
        {/* Slatted backrest */}
        <InkBox args={[0.42, 0.06, 0.05]} position={[0, 0.84, -0.18]} color="#d94638" />
        {[-0.14, -0.045, 0.045, 0.14].map((sx, i) => (
          <InkBox key={`rs-${i}`} args={[0.045, 0.38, 0.04]} position={[sx, 0.63, -0.18]} color="#d94638" />
        ))}
        {[
          [-0.17, 0.21, -0.17],
          [0.17, 0.21, -0.17],
          [-0.17, 0.21, 0.17],
          [0.17, 0.21, 0.17],
        ].map(([lx, ly, lz], i) => (
          <InkBox key={`rl-${i}`} args={[0.048, 0.42, 0.048]} position={[lx, ly, lz]} color="#b0362a" />
        ))}
      </group>

      {/* Blue water gallons on far-left terrace */}
      {[-1.56, -1.32].map((gx, gi) => (
        <InkCylinder
          key={`gal-${gi}`}
          args={[0.11, 0.11, 0.42, 12]}
          position={[gx, 0.37, -1.85]}
          color="#2d72bd"
        />
      ))}

      {/* Outlined trash bin on far-right terrace */}
      <InkCylinder args={[0.17, 0.14, 0.5, 12]} position={[1.42, 0.41, -1.78]} color="#3e5652" />

      {/* Utility pole + sagging overhead power lines */}
      <InkCylinder args={[0.065, 0.08, 4.2, 10]} position={[1.76, 2.0, -1.42]} color="#2c3542" />
      {[3.45, 3.68].map((cy, i) => (
        <InkBox
          key={`cb-${i}`}
          args={[6.0, 0.025, 0.025]}
          position={[0, cy, -1.42]}
          rotation={[0, 0, i === 0 ? -0.03 : 0.02]}
          color={INK_COLOR}
        />
      ))}
    </group>
  );
};
