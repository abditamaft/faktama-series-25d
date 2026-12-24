import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import type { SetProps } from "./types";

function hash01(seed: number): number {
  const x = Math.sin(seed * 73.1 + 19.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * KedaiNayaSet (Episode 1 core warm set):
 * - Hillside wooden tea-shop terrace (`golden_hour`, also supports `midnight_teal` flashback)
 * - Rustic wooden table with steaming teacup prop
 * - Soft blurred bokeh flower meadow in the distance
 * - Silhouetted wooden roof eaves (right) & delicate tree branches (top-left) for framing
 */
export const KedaiNayaSet: React.FC<SetProps> = ({ mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";

  const woodDeck = isNight ? "#2f2426" : "#805336";
  const woodDark = isNight ? "#1c1720" : "#4a2c1c";
  const outlineCol = "#181014";

  const bokehFlowers = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: (hash01(i * 2.13) - 0.5) * 9.0,
        y: 0.4 + hash01(i * 4.71) * 1.45,
        z: -3.2 - hash01(i * 5.91) * 4.6,
        r: 0.22 + hash01(i * 3.31) * 0.28,
        c: ["#fff0ce", "#f7ce74", "#f5a490", "#ffe0b2"][i % 4],
      })),
    []
  );

  return (
    <group>
      {/* Distant gentle hill silhouettes */}
      <mesh position={[-3.1, -0.7, -9.8]} scale={[5.8, 2.2, 3.0]}>
        <sphereGeometry args={[1, 22, 14]} />
        <meshStandardMaterial
          color={isNight ? "#0e1d3f" : "#a8826a"}
          roughness={0.98}
        />
      </mesh>
      <mesh position={[3.4, -0.65, -11.0]} scale={[6.0, 2.4, 3.2]}>
        <sphereGeometry args={[1, 22, 14]} />
        <meshStandardMaterial
          color={isNight ? "#0a152e" : "#936d66"}
          roughness={0.98}
        />
      </mesh>

      {/* Soft distant flower meadow bokeh */}
      {bokehFlowers.map((b, i) => (
        <mesh
          key={`kf-${i}`}
          position={[b.x, b.y + Math.sin(t * 0.7 + i) * 0.06, b.z]}
        >
          <circleGeometry args={[b.r, 16]} />
          <meshBasicMaterial
            color={isNight ? "#33538c" : b.c}
            transparent
            opacity={isNight ? 0.14 : 0.26}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Wooden terrace plank deck */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, -0.4]}
        receiveShadow
      >
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial color={woodDeck} roughness={0.9} />
      </mesh>
      {/* Terrace horizontal plank seams */}
      {[-1.4, -0.8, -0.2, 0.4, 1.0].map((pz, i) => (
        <mesh key={`pl-${i}`} position={[0, 0.002, pz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[10, 0.025]} />
          <meshBasicMaterial color={outlineCol} transparent opacity={0.4} />
        </mesh>
      ))}

      {/* Wooden terrace railing along rear edge */}
      <group position={[0, 0, -2.0]}>
        <mesh position={[0, 0.88, 0]}>
          <boxGeometry args={[8.5, 0.09, 0.12]} />
          <meshStandardMaterial color={woodDark} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.46, 0]}>
          <boxGeometry args={[8.5, 0.06, 0.08]} />
          <meshStandardMaterial color={woodDeck} roughness={0.9} />
        </mesh>
        {[-3.0, -1.5, 0, 1.5, 3.0].map((rx, i) => (
          <mesh key={`rp-${i}`} position={[rx, 0.45, 0]}>
            <boxGeometry args={[0.1, 0.92, 0.1]} />
            <meshStandardMaterial color={woodDark} roughness={0.92} />
          </mesh>
        ))}
      </group>

      {/* Wooden terrace table + steaming teacup prop on right side */}
      <group position={[1.12, 0, -0.55]}>
        <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.07, 0.65]} />
          <meshStandardMaterial color={woodDeck} roughness={0.86} />
        </mesh>
        {[
          [-0.44, 0.35, -0.25],
          [0.44, 0.35, -0.25],
          [-0.44, 0.35, 0.25],
          [0.44, 0.35, 0.25],
        ].map(([lx, ly, lz], i) => (
          <mesh key={`tl-${i}`} position={[lx, ly, lz]}>
            <boxGeometry args={[0.065, 0.7, 0.065]} />
            <meshStandardMaterial color={woodDark} roughness={0.92} />
          </mesh>
        ))}
        {/* Saucer & ceramic teacup */}
        <mesh position={[-0.14, 0.77, 0.06]}>
          <cylinderGeometry args={[0.12, 0.09, 0.025, 14]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.45} />
        </mesh>
        <mesh position={[-0.14, 0.84, 0.06]}>
          <cylinderGeometry args={[0.072, 0.06, 0.13, 12]} />
          <meshStandardMaterial color="#8ea393" roughness={0.42} />
        </mesh>
        {/* Subtle animated steam wisps above table cup */}
        {[0, 1, 2].map((si) => {
          const life = ((t * 0.48 + si / 3) % 1 + 1) % 1;
          return (
            <mesh
              key={`st-${si}`}
              position={[
                -0.14 + Math.sin(life * 5.2 + si) * 0.05,
                0.96 + life * 0.44,
                0.06,
              ]}
              scale={[0.06 + life * 0.08, 0.06 + life * 0.08, 1]}
            >
              <circleGeometry args={[1, 10]} />
              <meshBasicMaterial
                color="#fff6ec"
                transparent
                opacity={Math.sin(life * Math.PI) * 0.32}
                depthWrite={false}
              />
            </mesh>
          );
        })}
      </group>

      {/* Silhouetted wooden tea-stall roof framing right edge */}
      <group position={[2.28, 0, -0.95]} rotation={[0, -0.2, 0]}>
        <mesh position={[0.2, 1.45, 0]}>
          <boxGeometry args={[0.14, 3.0, 0.14]} />
          <meshStandardMaterial color={woodDark} roughness={0.95} />
        </mesh>
        <mesh position={[-0.45, 2.75, 0.12]} rotation={[0.06, 0, 0.24]}>
          <boxGeometry args={[1.65, 0.12, 0.92]} />
          <meshStandardMaterial
            color={woodDark}
            roughness={0.9}
            emissive={isNight ? "#12203b" : "#9c6234"}
            emissiveIntensity={0.2}
          />
        </mesh>
        {/* Small hanging warm paper lantern */}
        <group
          position={[-0.88, 2.38, 0.24]}
          rotation={[0, 0, Math.sin(t * 1.1) * 0.04]}
        >
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.36, 5]} />
            <meshBasicMaterial color={outlineCol} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.14, 12, 10]} />
            <meshBasicMaterial color={isNight ? "#ffb84d" : "#ffdf98"} />
          </mesh>
        </group>
      </group>

      {/* Delicate silhouetted tree branch arching top-left corner */}
      <group
        position={[-2.0, 3.1, 0.35]}
        rotation={[0, 0, -0.18 + Math.sin(t * 0.85) * 0.015]}
      >
        <mesh position={[0.38, 0.05, 0]} rotation={[0, 0, -0.26]}>
          <cylinderGeometry args={[0.028, 0.06, 1.55, 6]} />
          <meshBasicMaterial color={isNight ? "#090f1f" : "#2b1824"} />
        </mesh>
        {[
          [0.06, 0.24, 0.24, 0.11, 0.45],
          [0.34, 0.14, 0.26, 0.12, -0.22],
          [0.58, 0.28, 0.22, 0.1, 0.35],
          [0.74, -0.02, 0.24, 0.11, -0.45],
          [0.94, -0.16, 0.18, 0.09, -0.18],
        ].map(([lx, ly, sx, sy, rot], i) => (
          <mesh
            key={`br-${i}`}
            position={[lx, ly, 0.02]}
            rotation={[0, 0, rot]}
            scale={[sx, sy, 1]}
          >
            <circleGeometry args={[1, 10]} />
            <meshBasicMaterial
              color={isNight ? "#090f1f" : "#2b1824"}
              transparent
              opacity={0.85}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
};
