import React from "react";
import { Edges } from "@react-three/drei";
import * as THREE from "three";
import { contactShadowTexture, lightPoolTexture } from "./cartoonTextures";

export const INK_COLOR = "#1b161e";

export interface InkBoxProps {
  args: [number, number, number];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  map?: THREE.Texture;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
  edgeColor?: string;
  edgeWidth?: number;
}

/**
 * Cartoon-diorama Box wrapped with crisp `#1b161e` ink outlines via drei `<Edges>`.
 */
export const InkBox: React.FC<InkBoxProps> = ({
  args,
  position,
  rotation,
  color = "#ffffff",
  map,
  roughness = 0.85,
  metalness = 0.04,
  emissive,
  emissiveIntensity,
  transparent = false,
  opacity = 1,
  castShadow = false,
  receiveShadow = false,
  edgeColor = INK_COLOR,
  edgeWidth = 1.6,
}) => (
  <mesh
    position={position}
    rotation={rotation}
    castShadow={castShadow}
    receiveShadow={receiveShadow}
  >
    <boxGeometry args={args} />
    <meshStandardMaterial
      color={color}
      map={map}
      roughness={roughness}
      metalness={metalness}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
      transparent={transparent}
      opacity={opacity}
    />
    <Edges threshold={18} color={edgeColor} lineWidth={edgeWidth} />
  </mesh>
);

export interface InkCylinderProps {
  args: [number, number, number, number?];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  roughness?: number;
  metalness?: number;
  transparent?: boolean;
  opacity?: number;
  edgeColor?: string;
  edgeWidth?: number;
}

/**
 * Cartoon-diorama Cylinder with crisp `#1b161e` silhouette edges.
 */
export const InkCylinder: React.FC<InkCylinderProps> = ({
  args,
  position,
  rotation,
  color = "#ffffff",
  roughness = 0.82,
  metalness = 0.06,
  transparent = false,
  opacity = 1,
  edgeColor = INK_COLOR,
  edgeWidth = 1.4,
}) => (
  <mesh position={position} rotation={rotation}>
    <cylinderGeometry args={[args[0], args[1], args[2], args[3] ?? 12]} />
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      transparent={transparent}
      opacity={opacity}
    />
    <Edges threshold={32} color={edgeColor} lineWidth={edgeWidth} />
  </mesh>
);

/**
 * Soft dark elliptical contact shadow pinned directly onto the floor beneath feet/furniture.
 */
export const ContactShadow: React.FC<{
  position?: [number, number, number];
  size?: [number, number];
  opacity?: number;
}> = ({ position = [0, 0.005, 0], size = [1.15, 0.56], opacity = 0.62 }) => {
  const tex = contactShadowTexture();
  return (
    <mesh
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
    >
      <planeGeometry args={size} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </mesh>
  );
};

/**
 * Lightweight warm/cool light pool cone + floor spotlight circle for dramatic
 * dark interiors (matches `01_v2_ruang_tamu_lampu` & `05_v2_ruang_gelap_sorot`).
 */
export const LightPoolCone: React.FC<{
  lampPosition: [number, number, number];
  floorY?: number;
  color?: string;
  coneRadius?: number;
  coneOpacity?: number;
  floorRadius?: number;
  floorOpacity?: number;
}> = ({
  lampPosition,
  floorY = 0.012,
  color = "#ffca72",
  coneRadius = 1.9,
  coneOpacity = 0.14,
  floorRadius = 2.6,
  floorOpacity = 0.42,
}) => {
  const height = Math.max(0.5, lampPosition[1] - floorY);
  const tex = lightPoolTexture(color);
  return (
    <group>
      {/* Translucent cone of falling warm light */}
      <mesh position={[lampPosition[0], floorY + height / 2, lampPosition[2]]}>
        <coneGeometry args={[coneRadius, height, 20, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={coneOpacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Soft spotlight circle directly on patterned floor tiles */}
      <mesh
        position={[lampPosition[0], floorY, lampPosition[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
      >
        <planeGeometry args={[floorRadius * 2, floorRadius * 2]} />
        <meshBasicMaterial
          map={tex}
          transparent
          opacity={floorOpacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};
