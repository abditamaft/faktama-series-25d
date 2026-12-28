import React, { useEffect, useMemo } from "react";
import { Edges } from "@react-three/drei";
import * as THREE from "three";
import { contactShadowTexture, lightPoolTexture, softBokehTexture } from "./cartoonTextures";
import { materialFx } from "./dioramaLighting";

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
  /** Fresnel rim tint (curved / hero props) */
  rim?: string;
  /** emissive-wrap SSS tint (thin backlit material) */
  sss?: string;
  bumpMap?: THREE.Texture;
  bumpScale?: number;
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
  castShadow = true,
  receiveShadow = true,
  edgeColor = INK_COLOR,
  edgeWidth = 1.6,
  rim,
  sss,
  bumpMap,
  bumpScale = 1.2,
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
      bumpMap={bumpMap}
      bumpScale={bumpScale}
      {...materialFx(rim, sss)}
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
  castShadow?: boolean;
  rim?: string;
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
  castShadow = true,
  rim,
}) => (
  <mesh position={position} rotation={rotation} castShadow={castShadow} receiveShadow>
    <cylinderGeometry args={[args[0], args[1], args[2], args[3] ?? 12]} />
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      transparent={transparent}
      opacity={opacity}
      {...materialFx(rim)}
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

/** Soft additive billboard glow (lamps, windows, radio dial) */
export const Glow: React.FC<{
  position: [number, number, number];
  size: number | [number, number];
  color?: string;
  opacity?: number;
}> = ({ position, size, color = "#ffcb70", opacity = 0.45 }) => {
  const dims: [number, number] = Array.isArray(size) ? size : [size, size];
  return (
    <mesh position={position}>
      <planeGeometry args={dims} />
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
};

/** Flat cel-colored 2D polygon with a crisp ink boundary (roofs, hills, leaves) */
export const InkShape: React.FC<{
  points: [number, number][];
  position?: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  opacity?: number;
  edgeWidth?: number;
  fog?: boolean;
  castShadow?: boolean;
}> = ({ points, position, rotation, color, opacity = 1, edgeWidth = 1.8, fog = true, castShadow = false }) => {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ShapeGeometry(shape);
  }, [points]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh position={position} rotation={rotation} geometry={geometry} castShadow={castShadow}>
      <meshBasicMaterial
        color={color}
        transparent={opacity < 1}
        opacity={opacity}
        side={THREE.DoubleSide}
        fog={fog}
        toneMapped={false}
      />
      <Edges threshold={18} color={INK_COLOR} lineWidth={edgeWidth} />
    </mesh>
  );
};

/** Sphere with a backface-hull ink outline (lanterns, pots, bushes) */
export const InkSphere: React.FC<{
  position?: [number, number, number];
  radius: number;
  scale?: [number, number, number];
  color: string;
  unlit?: boolean;
  outline?: number;
  rim?: string;
  sss?: string;
}> = ({ position, radius, scale = [1, 1, 1], color, unlit = false, outline = 0.016, rim, sss }) => (
  <group position={position} scale={scale}>
    {/* bulbs (unlit) never cast: they would swallow their own light */}
    <mesh castShadow={!unlit}>
      <sphereGeometry args={[radius, 16, 12]} />
      {unlit ? (
        <meshBasicMaterial color={color} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.85} {...materialFx(rim, sss, 0.6, 0.45)} />
      )}
    </mesh>
    <mesh scale={1 + outline / radius}>
      <sphereGeometry args={[radius, 16, 12]} />
      <meshBasicMaterial color={INK_COLOR} side={THREE.BackSide} />
    </mesh>
  </group>
);

/** Flat textured card (signs, calendar, clock) framed by an ink box */
export const InkCard: React.FC<{
  position: [number, number, number];
  size: [number, number];
  map: THREE.Texture;
  rotation?: [number, number, number];
  frame?: string;
  tint?: string;
}> = ({ position, size, map, rotation, frame = INK_COLOR, tint = "#ffffff" }) => (
  <group position={position} rotation={rotation}>
    <InkBox args={[size[0] + 0.04, size[1] + 0.04, 0.04]} color={frame} />
    <mesh position={[0, 0, 0.026]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} color={tint} toneMapped={false} />
    </mesh>
  </group>
);
