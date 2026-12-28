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
import { bumpTexture, kedaiMenuTexture, softBokehTexture, woodPlankTexture } from "./cartoonTextures";
import { ContactAO, CreviceAO, SssGlow } from "./dioramaLighting";
import type { SetProps } from "./types";

const HILL_FAR: [number, number][] = [
  [-4.2, -1], [-4.2, 0.9], [-3.1, 1.75], [-2.1, 1.15], [-0.9, 1.95], [0.4, 1.05],
  [1.5, 1.7], [2.7, 1.1], [4.2, 1.6], [4.2, -1],
];
const HILL_NEAR: [number, number][] = [
  [-3.6, -1], [-3.6, 1.0], [-2.2, 0.55], [-1.3, 0.95], [-0.2, 0.3], [1.2, 0.85],
  [2.1, 0.5], [3.6, 0.95], [3.6, -1],
];

/** Small five-petal flower used as warm foreground framing */
const Flower: React.FC<{ position: [number, number, number]; color: string; size: number; sway: number }> = ({
  position,
  color,
  size,
  sway,
}) => (
  <group position={position} rotation={[0, 0, sway]}>
    <InkBox args={[0.016, size * 3.4, 0.01]} position={[0, -size * 1.7, -0.01]} color="#5f7f3e" edgeWidth={0.6} />
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[Math.cos(i * 1.257) * size * 0.72, Math.sin(i * 1.257) * size * 0.72, 0]}>
        <circleGeometry args={[size * 0.55, 14]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    ))}
    <mesh position={[0, 0, 0.004]}>
      <circleGeometry args={[size * 0.42, 12]} />
      <meshBasicMaterial color="#ffc94a" toneMapped={false} />
    </mesh>
  </group>
);

/**
 * KedaiNayaSet — hillside tea stall at dusk: layered ink hills, plank deck and
 * railing, eaves with round lanterns and noren, chalkboard, tea table and soft
 * foreground flowers/bokeh that stay in the bottom corners.
 */
export const KedaiNayaSet: React.FC<SetProps> = ({ mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";

  const deckTex = useMemo(
    () => woodPlankTexture(isNight ? "#4a3430" : "#b47446", INK_COLOR, 2, 2),
    [isNight]
  );
  const tableTex = useMemo(
    () => woodPlankTexture(isNight ? "#54382e" : "#b87a48", INK_COLOR, 1, 1),
    [isNight]
  );
  const menuTex = useMemo(() => kedaiMenuTexture(), []);
  const deckBump = useMemo(() => bumpTexture("wood", 2, 2), []);
  const tableBump = useMemo(() => bumpTexture("wood", 1, 1), []);
  const bokeh = useMemo(() => softBokehTexture("#ffe6a4"), []);
  const wood = isNight ? "#3a2622" : "#76452a";

  return (
    <group>
      <InkShape position={[0, 0, -9]} color={isNight ? "#1c2a58" : "#c07c84"} points={HILL_FAR} />
      <InkShape position={[0, -0.25, -7.4]} color={isNight ? "#121f44" : "#8c5670"} points={HILL_NEAR} />
      {[[-2.3, 0.7], [-1.95, 0.5], [2.2, 0.62], [2.55, 0.45]].map(([x, y], i) => (
        <group key={i} position={[x, y, -7.2]}>
          <InkShape color={isNight ? "#0e1a38" : "#6c3f58"} points={[[-0.22, 0], [0.22, 0], [0, 0.62]]} />
        </group>
      ))}

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -0.3]}>
        <planeGeometry args={[7, 4.2]} />
        <meshStandardMaterial map={deckTex} bumpMap={deckBump} bumpScale={1.6} roughness={0.72} />
      </mesh>
      {/* AO at the railing and post feet, under table and chalkboard */}
      <CreviceAO position={[0, 0.014, -1.72]} size={[5.6, 0.42]} rotation={[-Math.PI / 2, 0, 0]} />
      {[-1.5, -0.9, 0, 0.9, 1.5, 1.8, -1.8].map((x) => (
        <ContactAO key={x} position={[x, 0.016, Math.abs(x) === 1.5 ? -1.69 : -1.94]} size={[0.34, 0.24]} />
      ))}

      <group position={[0, 0, -1.95]}>
        <InkBox args={[5.6, 0.1, 0.13]} position={[0, 0.9, 0]} color={wood} />
        <InkBox args={[5.6, 0.06, 0.08]} position={[0, 0.46, 0]} color={wood} />
        {[-1.8, -0.9, 0, 0.9, 1.8].map((x) => (
          <InkBox key={x} args={[0.1, 0.96, 0.1]} position={[x, 0.48, 0]} color={wood} />
        ))}
        {[-0.62, -0.36, -0.1].map((x, i) => (
          <group key={x} position={[x, 1.03, 0]}>
            <InkCylinder args={[0.08, 0.058, 0.15, 10]} color="#cf6c44" />
            <InkSphere position={[0, 0.12, 0]} radius={0.085} color={i === 1 ? "#6d9650" : "#557f44"} sss="#ffd27a" rim="#ffd9a0" />
          </group>
        ))}
      </group>

      {/* Posts, eaves roof, noren and lanterns framing the top */}
      {[-1.5, 1.5].map((x) => (
        <InkBox key={x} args={[0.14, 3.2, 0.14]} position={[x, 1.6, -1.7]} color={wood} rim="#ffc08a" />
      ))}
      <InkShape
        position={[0, 3.06, -1.6]}
        color={isNight ? "#4a2634" : "#9c4a38"}
        points={[[-1.95, 0], [1.95, 0], [1.45, 0.66], [-1.45, 0.66]]}
      />
      <InkBox args={[3.7, 0.11, 0.16]} position={[0, 3.04, -1.56]} color={wood} />
      {[-0.72, -0.24, 0.24, 0.72].map((x, i) => (
        <group key={x} position={[x, 2.98, -1.52]} rotation={[Math.sin(t * 1.4 + i * 0.8) * 0.09, 0, 0]}>
          <InkShape color={isNight ? "#2b2f55" : "#7e3b40"} points={[[-0.22, 0], [0.22, 0], [0.22, -0.3], [-0.22, -0.3]]} />
          <SssGlow position={[-0.04, -0.17, 0.008]} size={[0.5, 0.36]} opacity={i < 2 ? 0.34 : 0.18} />
          <mesh position={[0, -0.24, 0.004]}>
            <planeGeometry args={[0.44, 0.04]} />
            <meshBasicMaterial color="#e9c98f" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-1.12, 1.12].map((x, i) => (
        <group key={x} position={[x, 3.0, -1.35]} rotation={[0, 0, Math.sin(t * 1.1 + i * 2) * 0.06]}>
          <InkBox args={[0.016, 0.34, 0.016]} position={[0, -0.17, 0]} color={INK_COLOR} />
          <InkSphere position={[0, -0.5, 0]} radius={0.18} scale={[1, 0.92, 1]} color={isNight ? "#ffb257" : "#ff9d5c"} unlit />
          <SssGlow position={[0, -0.5, 0.2]} size={[0.4, 0.36]} color="#fff0b0" opacity={0.7} />
          <InkBox args={[0.16, 0.05, 0.1]} position={[0, -0.33, 0]} color="#5a2a22" />
          <InkBox args={[0.16, 0.05, 0.1]} position={[0, -0.68, 0]} color="#5a2a22" />
          <Glow position={[0, -0.5, 0.22]} size={0.95} color="#ffd27a" opacity={0.42} />
        </group>
      ))}

      <group position={[-1.02, 0, -1.3]} rotation={[0, 0.22, 0]}>
        <ContactShadow position={[0, 0.01, 0]} size={[0.66, 0.4]} opacity={0.45} />
        <InkBox args={[0.52, 0.76, 0.05]} position={[0, 0.66, 0]} color={wood} />
        <mesh position={[0, 0.66, 0.028]}>
          <planeGeometry args={[0.48, 0.72]} />
          <meshBasicMaterial map={menuTex} toneMapped={false} />
        </mesh>
        <InkBox args={[0.05, 0.4, 0.05]} position={[-0.2, 0.2, 0]} color={wood} />
        <InkBox args={[0.05, 0.4, 0.05]} position={[0.2, 0.2, 0]} color={wood} />
      </group>

      <group position={[0.94, 0, -0.95]}>
        <ContactShadow position={[0, 0.01, 0]} size={[1.0, 0.62]} opacity={0.5} />
        <InkBox args={[0.86, 0.075, 0.56]} position={[0, 0.7, 0]} map={tableTex} bumpMap={tableBump} rim="#ffb78a" />
        {[[-0.36, -0.2], [0.36, -0.2], [-0.36, 0.2], [0.36, 0.2]].map(([x, z], i) => (
          <InkBox key={i} args={[0.065, 0.68, 0.065]} position={[x, 0.34, z]} color={wood} />
        ))}
        <InkSphere position={[0.2, 0.85, -0.06]} radius={0.12} scale={[1, 0.86, 1]} color="#b4623e" rim="#ffc08a" />
        <InkSphere position={[0.2, 0.98, -0.06]} radius={0.034} color="#7d4028" />
        <InkBox args={[0.14, 0.035, 0.035]} position={[0.35, 0.87, -0.06]} rotation={[0, 0, 0.5]} color="#b4623e" />
        {[-0.24, -0.02].map((x, i) => (
          <group key={x} position={[x, 0.75, 0.1 - i * 0.05]}>
            <InkCylinder args={[0.095, 0.076, 0.02, 14]} color="#fbf0dc" rim="#ffc08a" />
            <InkCylinder args={[0.062, 0.048, 0.11, 14]} position={[0, 0.065, 0]} color={i === 0 ? "#8fae97" : "#e0a877"} rim="#ffd0a0" />
          </group>
        ))}
      </group>

      {/* Foreground flowers: bottom corners only, never over a face */}
      {[
        [-0.78, 0.42, "#ffd7e2", 0.062],
        [-0.6, 0.2, "#fff0d2", 0.05],
        [-0.92, 0.2, "#f7a0b6", 0.048],
        [0.8, 0.36, "#fff0d2", 0.064],
        [0.62, 0.16, "#f7a0b6", 0.05],
        [0.96, 0.6, "#ffd7e2", 0.042],
      ].map(([x, y, color, size], i) => (
        <Flower
          key={i}
          position={[x as number, y as number, 1.25]}
          color={color as string}
          size={size as number}
          sway={Math.sin(t * 1.6 + i * 1.7) * 0.1}
        />
      ))}
      {Array.from({ length: 8 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        return (
          <mesh
            key={i}
            position={[
              side * (0.8 + (i % 3) * 0.12) + Math.sin(t * 0.6 + i) * 0.07,
              0.25 + (i % 4) * 0.22 + Math.cos(t * 0.5 + i) * 0.05,
              1.5,
            ]}
          >
            <planeGeometry args={[0.34, 0.34]} />
            <meshBasicMaterial map={bokeh} transparent opacity={isNight ? 0.14 : 0.34} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};
