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
  InkSphere,
} from "./cartoonPrimitives";
import {
  asphaltWetTexture,
  radioShopSignTexture,
  wallPlasterTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

/** A tiny shelf radio built from outlined boxes */
const ShelfRadio: React.FC<{
  position: [number, number, number];
  color: string;
  w?: number;
  glow?: boolean;
}> = ({ position, color, w = 0.3, glow = false }) => (
  <group position={position}>
    <InkBox args={[w, 0.2, 0.12]} color={color} edgeWidth={1.2} />
    <mesh position={[w * 0.2, 0.02, 0.064]}>
      <planeGeometry args={[w * 0.34, 0.07]} />
      <meshBasicMaterial color={glow ? "#ffd06a" : "#d9ccae"} toneMapped={false} />
    </mesh>
    <mesh position={[-w * 0.22, 0, 0.064]}>
      <circleGeometry args={[0.055, 14]} />
      <meshBasicMaterial color={INK_COLOR} />
    </mesh>
    <InkBox args={[0.01, 0.16, 0.01]} position={[w * 0.36, 0.17, 0]} rotation={[0, 0, -0.3]} color="#d4dce8" edgeWidth={0.6} />
    {glow && <Glow position={[0.05, 0.03, 0.1]} size={0.5} color="#ffb648" opacity={0.55} />}
  </group>
);

/**
 * TokoRadioSet — 2023 flashback: buying the old radio from a roadside
 * electronics shop on a rainy evening.
 */
export const TokoRadioSet: React.FC<SetProps> = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const signTex = useMemo(() => radioShopSignTexture(), []);
  const wallTex = useMemo(() => wallPlasterTexture("#e7b877", "#b9804c", "#6a4630", 2), []);
  const woodTex = useMemo(() => woodPlankTexture("#9a623a", INK_COLOR, 1, 1), []);
  const floorTex = useMemo(() => asphaltWetTexture(false), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial map={floorTex} color="#b9a39a" roughness={0.4} metalness={0.25} />
      </mesh>

      <mesh position={[0, 1.7, -2.5]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshStandardMaterial map={wallTex} roughness={0.95} />
      </mesh>
      <InkBox args={[0.12, 3.4, 0.14]} position={[-1.64, 1.7, -2.44]} color="#6b4128" />
      <InkBox args={[0.12, 3.4, 0.14]} position={[1.64, 1.7, -2.44]} color="#6b4128" />

      {/* Shop sign + scalloped awning */}
      <group position={[0, 3.08, -2.3]}>
        <InkBox args={[2.3, 0.6, 0.08]} color="#1f4a40" />
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[2.24, 0.56]} />
          <meshBasicMaterial map={signTex} toneMapped={false} />
        </mesh>
      </group>
      {Array.from({ length: 9 }, (_, i) => (
        <InkShape
          key={i}
          position={[-1.44 + i * 0.36, 2.52, -2.0]}
          color={i % 2 === 0 ? "#d9503f" : "#f7e6c4"}
          points={[
            [-0.18, 0.16],
            [0.18, 0.16],
            [0.18, -0.08],
            [0.09, -0.16],
            [-0.09, -0.16],
            [-0.18, -0.08],
          ]}
        />
      ))}

      {/* Display shelves full of second-hand radios */}
      <mesh position={[0, 1.62, -2.46]}>
        <planeGeometry args={[2.7, 1.7]} />
        <meshBasicMaterial color="#6e4128" toneMapped={false} />
      </mesh>
      {[0.98, 1.56, 2.14].map((y) => (
        <InkBox key={y} args={[2.7, 0.06, 0.24]} position={[0, y, -2.34]} map={woodTex} />
      ))}
      {[
        [-0.98, 1.11, "#b0683c"],
        [-0.55, 1.11, "#4f7a8c"],
        [0.62, 1.11, "#c5563f"],
        [1.04, 1.11, "#7d8f5a"],
        [-0.84, 1.69, "#c99a4e"],
        [-0.3, 1.69, "#a85a74"],
        [0.34, 1.69, "#4f7a8c"],
        [0.92, 1.69, "#8a5334"],
        [-0.62, 2.27, "#7d8f5a"],
        [0.1, 2.27, "#b0683c"],
        [0.78, 2.27, "#c5563f"],
      ].map(([x, y, color], i) => (
        <ShelfRadio key={i} position={[x as number, y as number, -2.28]} color={color as string} glow={i === 6} />
      ))}

      {/* Counter */}
      <group position={[0.86, 0, -1.3]}>
        <ContactShadow position={[0, 0.01, 0]} size={[1.3, 0.7]} opacity={0.5} />
        <InkBox args={[1.0, 0.74, 0.4]} position={[0, 0.37, 0]} color="#8a5334" />
        <InkBox args={[1.12, 0.08, 0.5]} position={[0, 0.78, 0]} map={woodTex} />
        {/* wrapping paper + coin tray (the radio itself is already in Raka's hands) */}
        <InkBox args={[0.3, 0.03, 0.24]} position={[-0.2, 0.835, 0.04]} rotation={[0, 0.2, 0]} color="#d9b684" />
        <InkBox args={[0.14, 0.04, 0.1]} position={[0.06, 0.84, 0.1]} color="#8d96a8" />
        <InkCylinder args={[0.06, 0.05, 0.14, 10]} position={[0.3, 0.9, 0.06]} color="#e9ddc4" />
      </group>

      {/* Lamp + warm glow */}
      <group position={[-0.95, 2.45, -1.7]} rotation={[0, 0, Math.sin(t * 1.1) * 0.03]}>
        <InkBox args={[0.02, 0.4, 0.02]} position={[0, 0.2, 0]} color={INK_COLOR} />
        <InkShape color="#3c7a66" points={[[-0.2, -0.05], [-0.08, 0.09], [0.08, 0.09], [0.2, -0.05]]} />
        <InkSphere position={[0, -0.09, 0]} radius={0.06} color="#fff0c2" unlit />
        <Glow position={[0, -0.09, 0.08]} size={1.3} color="#ffd27a" opacity={0.6} />
        <pointLight position={[0, -0.2, 0.3]} color="#ffc677" intensity={2.6} distance={5} decay={2} />
      </group>
      <Glow position={[0, 1.5, -2.0]} size={[3.4, 2.8]} color="#ffbe6a" opacity={0.18} />

      {/* Potted plant + stacked boxes */}
      <group position={[-1.3, 0, -1.6]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.6, 0.4]} opacity={0.45} />
        <InkCylinder args={[0.16, 0.12, 0.3, 10]} position={[0, 0.15, 0]} color="#c46642" />
        <InkSphere position={[0, 0.46, 0]} radius={0.19} color="#5a8248" />
        <InkSphere position={[0.14, 0.34, 0.06]} radius={0.11} color="#4b7042" />
      </group>
      <InkBox args={[0.34, 0.26, 0.28]} position={[1.55, 0.13, -1.6]} color="#c79a62" />
      <InkBox args={[0.28, 0.22, 0.24]} position={[1.53, 0.37, -1.6]} color="#b98a52" />

      {/* Warm puddle reflection */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.3]}>
        <circleGeometry args={[1.5, 36]} />
        <meshBasicMaterial color="#ffb45a" transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};
