import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { SetProps } from "./types";

interface FlowerSpec {
  x: number;
  z: number;
  stemH: number;
  curveX: number;
  scale: number;
  petalColor: string;
  phase: number;
  farLayer: boolean;
}

function hash01(seed: number): number {
  const x = Math.sin(seed * 91.3 + 47.1) * 43758.5453;
  return x - Math.floor(x);
}

const OrganicWildflower: React.FC<{
  spec: FlowerSpec;
  t: number;
}> = ({ spec, t }) => {
  const stemGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(spec.curveX, spec.stemH * 0.55, 0.02),
      new THREE.Vector3(spec.curveX * 1.45, spec.stemH, 0.04)
    );
    return new THREE.TubeGeometry(curve, 8, spec.farLayer ? 0.008 : 0.011, 5, false);
  }, [spec.curveX, spec.stemH, spec.farLayer]);

  const sway = Math.sin(t * 1.35 + spec.phase) * 0.075;
  const headX = spec.curveX * 1.45;
  const headY = spec.stemH;
  const petalAngles = [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2);

  return (
    <group position={[spec.x, 0, spec.z]} rotation={[0, 0, sway]}>
      <mesh geometry={stemGeo}>
        <meshStandardMaterial
          color={spec.farLayer ? "#737a42" : "#4f622a"}
          roughness={0.94}
        />
      </mesh>
      <group
        position={[headX, headY, 0.05]}
        scale={[spec.scale, spec.scale, spec.scale]}
      >
        {petalAngles.map((a, i) => (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0]}
            rotation={[0, 0, a]}
          >
            <circleGeometry args={[0.078, 12]} />
            <meshStandardMaterial
              color={spec.petalColor}
              roughness={0.86}
              transparent={spec.farLayer}
              opacity={spec.farLayer ? 0.72 : 0.96}
              emissive={spec.petalColor}
              emissiveIntensity={spec.farLayer ? 0.35 : 0.18}
            />
          </mesh>
        ))}
        <mesh position={[0, 0, 0.01]}>
          <circleGeometry args={[0.052, 12]} />
          <meshStandardMaterial
            color="#f5c662"
            roughness={0.85}
            emissive="#f0b648"
            emissiveIntensity={0.28}
          />
        </mesh>
      </group>
    </group>
  );
};

/**
 * Cinematic nostalgic dusk meadow set:
 * - Soft rounded layered hills veiled in warm peach-mauve horizon fog (NO sharp cones!)
 * - Organic curved wildflower stems in cream, soft yellow, coral & peach across 3 depth layers
 * - Translucent warm atmospheric haze veil behind character for depth separation
 * - Delicate silhouetted tree branch in top-left corner & wooden tea-stall roof in right edge
 */
export const GoldenFieldSet: React.FC<SetProps> = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const flowers = useMemo<FlowerSpec[]>(() => {
    const palette = ["#fff4df", "#f7ce74", "#f59d8d", "#fbe4c2", "#efad86"];
    const list: FlowerSpec[] = [];
    for (let i = 0; i < 46; i++) {
      const farLayer = i >= 26;
      const side = i % 2 === 0 ? -1 : 1;
      const z = farLayer
        ? -2.8 - hash01(i * 3.17) * 4.5
        : 1.9 - hash01(i * 2.41) * 4.2;
      const pathHalfWidth = farLayer ? 0.85 : 0.88 + Math.max(0, -z) * 0.08;
      const x = side * (pathHalfWidth + hash01(i * 7.31) * (farLayer ? 3.2 : 1.75));
      list.push({
        x,
        z,
        stemH: farLayer
          ? 0.44 + hash01(i * 5.09) * 0.42
          : 0.38 + hash01(i * 5.09) * 0.64,
        curveX: (hash01(i * 4.11) - 0.5) * 0.22,
        scale: farLayer
          ? 0.56 + hash01(i * 11.4) * 0.42
          : 0.64 + hash01(i * 11.4) * 0.58,
        petalColor: palette[i % palette.length],
        phase: hash01(i * 2.13) * Math.PI * 2,
        farLayer,
      });
    }
    return list;
  }, []);

  const grassBlades = useMemo(() => {
    return Array.from({ length: 56 }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 2.0 - hash01(i * 4.33) * 7.4;
      const x = side * (0.76 + hash01(i * 9.07) * 2.8);
      const h = 0.34 + hash01(i * 6.41) * 0.72;
      const tilt = (hash01(i * 1.77) - 0.5) * 0.34;
      return { x, z, h, tilt, shade: i % 3 === 0 ? "#4e5c2c" : "#6b7335" };
    });
  }, []);

  // Soft distant glowing dusk bokeh circles behind the flower meadow
  const bokehDots = useMemo(
    () => [
      { x: -2.2, y: 1.4, z: -4.6, r: 0.42, c: "#ffe6b8" },
      { x: 1.8, y: 1.1, z: -5.2, r: 0.52, c: "#f7c4a0" },
      { x: -0.9, y: 0.9, z: -5.8, r: 0.34, c: "#fff2d4" },
      { x: 2.5, y: 2.0, z: -6.0, r: 0.46, c: "#e6a69e" },
    ],
    []
  );

  return (
    <group>
      {/* Warm dusk meadow ground */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.015, -3.5]}
        receiveShadow
      >
        <planeGeometry args={[32, 32]} />
        <meshStandardMaterial color="#707135" roughness={0.96} />
      </mesh>

      {/* Soft ochre-sand footpath leading toward the warm horizon */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.002, -3.2]}
        receiveShadow
      >
        <planeGeometry args={[1.68, 20]} />
        <meshStandardMaterial color="#d49e62" roughness={0.94} />
      </mesh>

      {/* Gentle rounded rolling hills veiled in warm atmospheric haze */}
      <mesh position={[-3.2, -0.95, -9.8]} scale={[5.6, 2.35, 3.2]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#ad8468" roughness={0.98} />
      </mesh>
      <mesh position={[3.6, -0.75, -11.4]} scale={[6.2, 2.55, 3.6]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#966e66" roughness={0.98} />
      </mesh>
      <mesh position={[0.2, -1.35, -14.2]} scale={[10.2, 2.8, 4.0]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#b48374" roughness={0.98} />
      </mesh>

      {/* Soft warm atmospheric mist veil separating background from Naya */}
      <mesh position={[0, 1.5, -2.1]}>
        <planeGeometry args={[12, 5.2]} />
        <meshBasicMaterial
          color="#f6c794"
          transparent
          opacity={0.14}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Soft far-background bokeh circles */}
      {bokehDots.map((b, i) => (
        <mesh key={`bk-${i}`} position={[b.x, b.y + Math.sin(t * 0.6 + i) * 0.08, b.z]}>
          <circleGeometry args={[b.r, 18]} />
          <meshBasicMaterial
            color={b.c}
            transparent
            opacity={0.16}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Wooden tea-stall roof edge silhouette on the right for frame depth */}
      <group position={[2.15, 0, -1.05]} rotation={[0, -0.22, 0]}>
        <mesh position={[0.16, 1.25, 0]}>
          <boxGeometry args={[0.11, 2.7, 0.11]} />
          <meshStandardMaterial color="#3c221b" roughness={0.94} />
        </mesh>
        <mesh position={[-0.24, 2.52, 0.08]} rotation={[0.06, 0, 0.22]}>
          <boxGeometry args={[1.08, 0.09, 0.72]} />
          <meshStandardMaterial
            color="#4a2b20"
            roughness={0.9}
            emissive="#9a6434"
            emissiveIntensity={0.22}
          />
        </mesh>
        {/* Tiny warm hanging wooden sign accent */}
        <mesh position={[-0.36, 2.18, 0.14]} rotation={[0, 0, Math.sin(t * 1.1) * 0.03]}>
          <boxGeometry args={[0.26, 0.34, 0.04]} />
          <meshStandardMaterial color="#6e4429" roughness={0.9} />
        </mesh>
      </group>

      {/* Delicate silhouetted tree branch + leaves arching into top-left corner */}
      <group position={[-1.95, 3.05, 0.4]} rotation={[0, 0, -0.18 + Math.sin(t * 0.9) * 0.015]}>
        <mesh position={[0.35, 0.04, 0]} rotation={[0, 0, -0.28]}>
          <cylinderGeometry args={[0.025, 0.055, 1.45, 6]} />
          <meshBasicMaterial color="#2b1824" />
        </mesh>
        {[
          [0.05, 0.25, 0.22, 0.11, 0.5],
          [0.32, 0.12, 0.25, 0.12, -0.2],
          [0.54, 0.26, 0.2, 0.09, 0.4],
          [0.68, -0.02, 0.24, 0.11, -0.5],
          [0.88, -0.18, 0.18, 0.08, -0.2],
        ].map(([lx, ly, sx, sy, rot], i) => (
          <mesh
            key={`lf-${i}`}
            position={[lx, ly, 0.02]}
            rotation={[0, 0, rot]}
            scale={[sx, sy, 1]}
          >
            <circleGeometry args={[1, 10]} />
            <meshBasicMaterial color="#2b1824" transparent opacity={0.82} />
          </mesh>
        ))}
      </group>

      {/* Soft swaying grass blades */}
      {grassBlades.map((g, i) => (
        <mesh
          key={`g-${i}`}
          position={[g.x, g.h / 2, g.z]}
          rotation={[0, 0, g.tilt + Math.sin(t * 1.15 + i) * 0.05]}
        >
          <planeGeometry args={[0.055, g.h]} />
          <meshStandardMaterial color={g.shade} roughness={0.96} side={2} />
        </mesh>
      ))}

      {/* Organic curved wildflowers across far and midground layers */}
      {flowers.map((f, i) => (
        <OrganicWildflower key={`f-${i}`} spec={f} t={t} />
      ))}
    </group>
  );
};
