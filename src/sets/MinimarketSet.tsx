import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import {
  ContactShadow,
  Glow,
  INK_COLOR,
  InkBox,
  InkCylinder,
  InkShape,
} from "./cartoonPrimitives";
import {
  asphaltWetTexture,
  minimarketShelfTexture,
  minimarketSignTexture,
  verticalReflectionTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

/**
 * MinimarketSet — clean outlined storefront sized for 9:16 (sign 2.5 wide, never
 * cropped), bright shelves behind clear glass, checkout counter for the NPC
 * cashier, pavement furniture and a glossy wet street with reflections.
 * NPCs come ONLY from shot.npcs[].
 */
export const MinimarketSet: React.FC<SetProps> = ({ mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const flicker = 0.97 + Math.sin(t * 7.8) * 0.03;

  const signTex = useMemo(() => minimarketSignTexture(), []);
  const shelfTex = useMemo(() => minimarketShelfTexture(false), []);
  const floorTex = useMemo(() => asphaltWetTexture(isNight), [isNight]);
  const reflTex = useMemo(() => verticalReflectionTexture("minimarket"), []);
  const wall = isNight ? "#41557c" : "#e8dac6";

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[11, 11]} />
        <meshStandardMaterial map={floorTex} roughness={0.34} metalness={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.006, 0.75]} renderOrder={1}>
        <planeGeometry args={[3.2, 3.5]} />
        <meshBasicMaterial
          map={reflTex}
          transparent
          opacity={(isNight ? 0.85 : 0.4) * flicker}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Raised terrace with yellow lip */}
      <InkBox args={[3.9, 0.14, 1.3]} position={[0, 0.07, -1.7]} color={isNight ? "#56688c" : "#c4b49e"} />
      <InkBox args={[3.9, 0.04, 0.05]} position={[0, 0.142, -1.03]} color="#f0c24b" />

      {/* Building shell + tiled roof */}
      <InkBox args={[3.3, 3.5, 0.5]} position={[0, 1.89, -2.68]} color={wall} />
      <InkShape
        position={[0, 3.62, -2.3]}
        color={isNight ? "#6b3140" : "#b4533f"}
        points={[
          [-1.82, 0],
          [1.82, 0],
          [1.5, 0.62],
          [-1.5, 0.62],
        ]}
      />
      {[-1.3, -0.87, -0.43, 0, 0.43, 0.87, 1.3].map((x) => (
        <InkBox key={x} args={[0.025, 0.56, 0.02]} position={[x, 3.93, -2.27]} color={INK_COLOR} edgeWidth={0.8} />
      ))}

      {/* Lit storefront */}
      <mesh position={[0, 1.36, -2.4]}>
        <planeGeometry args={[2.7, 2.02]} />
        <meshBasicMaterial map={shelfTex} color={isNight ? "#f4efe2" : "#ffffff"} toneMapped={false} />
      </mesh>
      {/* Checkout counter (cashier NPC stands behind it) */}
      <InkBox args={[0.92, 0.56, 0.1]} position={[0.78, 0.6, -2.18]} color="#2f79b5" />
      <InkBox args={[1.0, 0.07, 0.14]} position={[0.78, 0.9, -2.18]} color="#f2e9d8" />
      <InkBox args={[0.2, 0.14, 0.06]} position={[1.06, 1.01, -2.18]} color="#39404c" />
      {/* Window frames: two panes + sliding door */}
      {[-1.34, -0.45, 0.45, 1.34].map((x) => (
        <InkBox key={x} args={[0.06, 2.04, 0.06]} position={[x, 1.36, -2.1]} color="#cfd6de" />
      ))}
      <InkBox args={[2.76, 0.08, 0.08]} position={[0, 2.38, -2.1]} color="#cfd6de" />
      <InkBox args={[2.76, 0.14, 0.1]} position={[0, 0.34, -2.1]} color="#8f9aa8" />
      <InkBox args={[0.04, 0.4, 0.04]} position={[-0.1, 1.3, -2.06]} color="#5a636e" />
      <InkBox args={[0.04, 0.4, 0.04]} position={[0.1, 1.3, -2.06]} color="#5a636e" />
      {[-0.95, 0.1].map((x, i) => (
        <mesh key={x} position={[x, 1.4, -2.07]} rotation={[0, 0, -0.5]}>
          <planeGeometry args={[0.09 + i * 0.05, 1.7]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ))}

      {/* Fascia sign */}
      <group position={[0, 2.82, -2.1]}>
        <InkBox args={[2.58, 0.76, 0.26]} color="#8c2620" />
        <mesh position={[0, 0, 0.134]}>
          <planeGeometry args={[2.5, 0.7]} />
          <meshBasicMaterial map={signTex} color={new THREE.Color(flicker, flicker, flicker)} toneMapped={false} />
        </mesh>
        <Glow position={[0, -0.1, 0.24]} size={[3.5, 1.5]} color="#ffd9a0" opacity={isNight ? 0.2 : 0.06} />
        <pointLight position={[0, -0.55, 1.0]} color="#ffdca0" intensity={isNight ? 4.5 : 1.4} distance={6} decay={2} />
      </group>
      <Glow position={[0, 1.2, -1.9]} size={[3.6, 2.8]} color="#ffe7b0" opacity={isNight ? 0.14 : 0.05} />

      {/* Blue chair, round table with iced coffee, red chair */}
      <group position={[-0.98, 0.14, -1.34]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.46]} opacity={0.55} />
        <InkBox args={[0.4, 0.05, 0.38]} position={[0, 0.4, 0]} color="#2c75b8" />
        <InkBox args={[0.4, 0.4, 0.045]} position={[0, 0.63, -0.17]} color="#2c75b8" />
        {[[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]].map(([x, z], i) => (
          <InkBox key={i} args={[0.045, 0.4, 0.045]} position={[x, 0.2, z]} color="#245f96" />
        ))}
      </group>
      <group position={[-0.46, 0.14, -1.3]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.44]} opacity={0.55} />
        <InkCylinder args={[0.2, 0.22, 0.04, 16]} position={[0, 0.02, 0]} color="#c4bfb6" />
        <InkCylinder args={[0.04, 0.045, 0.6, 10]} position={[0, 0.33, 0]} color="#b4afa6" />
        <InkCylinder args={[0.3, 0.3, 0.045, 18]} position={[0, 0.65, 0]} color="#f2ece0" />
        <InkCylinder args={[0.065, 0.048, 0.18, 12]} position={[-0.06, 0.77, 0.02]} color="#a06e46" />
        <InkBox args={[0.016, 0.16, 0.016]} position={[-0.04, 0.9, 0.02]} rotation={[0, 0, -0.22]} color="#d94638" />
      </group>
      <group position={[1.12, 0.14, -1.32]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.46]} opacity={0.55} />
        <InkBox args={[0.4, 0.05, 0.38]} position={[0, 0.4, 0]} color="#d94638" />
        <InkBox args={[0.4, 0.06, 0.045]} position={[0, 0.82, -0.17]} color="#d94638" />
        {[-0.13, -0.04, 0.04, 0.13].map((x) => (
          <InkBox key={x} args={[0.04, 0.38, 0.035]} position={[x, 0.61, -0.17]} color="#d94638" />
        ))}
        {[[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]].map(([x, z], i) => (
          <InkBox key={i} args={[0.045, 0.4, 0.045]} position={[x, 0.2, z]} color="#b0362a" />
        ))}
      </group>

      {/* Street lamp swaying on the utility pole */}
      <InkBox args={[0.46, 0.04, 0.04]} position={[1.55, 2.3, -1.68]} color="#3a4454" />
      <group position={[1.34, 2.3, -1.66]} rotation={[0, 0, Math.sin(t * 3.1) * 0.13]}>
        <InkBox args={[0.016, 0.22, 0.016]} position={[0, -0.11, 0]} color={INK_COLOR} />
        <InkShape color="#2c5b50" position={[0, -0.24, 0]} points={[[-0.15, -0.04], [-0.06, 0.07], [0.06, 0.07], [0.15, -0.04]]} />
        <Glow position={[0, -0.31, 0.08]} size={0.7} color="#ffd27a" opacity={isNight ? 0.6 : 0.15} />
      </group>

      {/* Water gallons, bin, potted plant, utility pole + cables */}
      {[-1.56, -1.34].map((x) => (
        <group key={x}>
          <InkCylinder args={[0.1, 0.1, 0.36, 12]} position={[x, 0.32, -1.95]} color="#3f8fd0" />
          <InkCylinder args={[0.04, 0.04, 0.07, 8]} position={[x, 0.53, -1.95]} color="#2d5f96" />
        </group>
      ))}
      <InkCylinder args={[0.15, 0.12, 0.44, 12]} position={[1.55, 0.36, -1.85]} color="#4a7a5c" />
      <InkCylinder args={[0.06, 0.075, 4.6, 10]} position={[1.78, 2.2, -1.7]} color="#3a4454" />
      {[3.95, 4.25].map((y, i) => (
        <InkBox key={y} args={[7, 0.02, 0.02]} position={[0, y, -1.7]} rotation={[0, 0, i === 0 ? -0.04 : 0.025]} color={INK_COLOR} />
      ))}
    </group>
  );
};
