import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { ReflectiveFloor } from "../engine/ReflectiveFloor";
import type { SetProps } from "./types";

function createSignTexture(is2026: boolean): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  ctx.fillStyle = is2026 ? "#1b2833" : "#1f4d3f";
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = is2026 ? "#6f7d82" : "#e8d29e";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 140);

  ctx.fillStyle = is2026 ? "#a8b4b8" : "#fff4d6";
  ctx.font = "800 66px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("JALUR 3", 256, 82);

  if (is2026) {
    // Subtle weathering streak
    ctx.fillStyle = "rgba(35, 24, 22, 0.36)";
    ctx.fillRect(360, 0, 46, 160);
    ctx.fillRect(88, 112, 160, 26);
  }
  return c;
}

/**
 * JembatanStasiunSet (Episode 1 twist cliffhanger set):
 * Old wooden platform/bridge "JALUR 3" with two explicit era modes:
 * - `era: "2023"` -> intact warm wood (`golden_hour`), glowing hanging tungsten lamps
 * - `era: "2026"` -> cold rain-soaked `midnight_teal`, dim flickering lamp, rusted dark iron fence
 */
export const JembatanStasiunSet: React.FC<SetProps> = ({ mood, options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const era =
    options?.era === "2026"
      ? "2026"
      : options?.era === "2023"
        ? "2023"
        : mood.id === "midnight_teal"
          ? "2026"
          : "2023";
  const is2026 = era === "2026";

  const signTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(createSignTexture(is2026));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [is2026]);

  useEffect(() => () => signTex.dispose(), [signTex]);

  const woodCol = is2026 ? "#232933" : "#70492f";
  const railCol = is2026 ? "#2c2220" : "#543522";
  const lampFlicker = is2026
    ? Math.sin(t * 11.4) > 0.72
      ? 0.25
      : 0.58 + Math.sin(t * 2.4) * 0.14
    : 1.0;

  return (
    <group>
      {/* Platform deck: warm wood in 2023 vs rain-slick reflective deck in 2026 */}
      {is2026 ? (
        <ReflectiveFloor
          color="#0a1020"
          poolColor="#192c4e"
          crackedGlass={false}
        />
      ) : (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.01, -2.5]}
          receiveShadow
        >
          <planeGeometry args={[10, 14]} />
          <meshStandardMaterial color={woodCol} roughness={0.92} />
        </mesh>
      )}

      {/* Wooden plank slats giving strong perspective depth */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh
          key={`plk-${i}`}
          position={[0, 0.002, 1.4 - i * 0.65]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[7.8, 0.035]} />
          <meshBasicMaterial
            color="#0b0f18"
            transparent
            opacity={is2026 ? 0.55 : 0.35}
          />
        </mesh>
      ))}

      {/* Rear platform canopy posts & overhead roof beam */}
      {[-2.2, 2.2].map((px, i) => (
        <mesh key={`post-${i}`} position={[px, 1.75, -2.15]}>
          <boxGeometry args={[0.18, 3.6, 0.18]} />
          <meshStandardMaterial color={woodCol} roughness={0.92} />
        </mesh>
      ))}
      <mesh position={[0, 3.25, -2.1]}>
        <boxGeometry args={[5.8, 0.22, 1.35]} />
        <meshStandardMaterial
          color={is2026 ? "#141d2a" : "#4e3120"}
          roughness={0.94}
        />
      </mesh>

      {/* Station platform signboard: "JALUR 3" */}
      <group position={[0, 2.55, -2.02]} rotation={[0, 0, is2026 ? -0.05 : 0]}>
        <mesh>
          <boxGeometry args={[2.15, 0.68, 0.08]} />
          <meshStandardMaterial color={is2026 ? "#1e262e" : "#3a251a"} />
        </mesh>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[2.06, 0.62]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>

      {/* Railings: intact warm wood in 2023 vs rusted dark iron fence in 2026 */}
      <group position={[0, 0, -2.15]}>
        <mesh position={[0, 1.02, 0]} rotation={[0, 0, is2026 ? 0.015 : 0]}>
          <boxGeometry args={[6.4, is2026 ? 0.055 : 0.09, is2026 ? 0.055 : 0.09]} />
          <meshStandardMaterial color={railCol} roughness={is2026 ? 0.72 : 0.9} />
        </mesh>
        <mesh position={[0, 0.56, 0]}>
          <boxGeometry args={[6.4, is2026 ? 0.045 : 0.07, 0.06]} />
          <meshStandardMaterial color={railCol} roughness={is2026 ? 0.72 : 0.9} />
        </mesh>
        {Array.from({ length: 13 }, (_, i) => {
          const rx = -3.0 + i * 0.5;
          // In 2026 rusted era, one middle bar tilts slightly for eerie decay
          const tilt = is2026 && i === 5 ? 0.09 : is2026 && i === 8 ? -0.07 : 0;
          return (
            <mesh key={`bar-${i}`} position={[rx, 0.52, 0]} rotation={[0, 0, tilt]}>
              <boxGeometry args={[is2026 ? 0.04 : 0.07, 1.04, 0.04]} />
              <meshStandardMaterial color={railCol} roughness={0.78} />
            </mesh>
          );
        })}
      </group>

      {/* Hanging tungsten station lamps (warm & steady in 2023, dim flickering in 2026) */}
      {[-1.35, 1.35].map((lx, i) => (
        <group
          key={`lmp-${i}`}
          position={[lx, 2.86, -1.75]}
          rotation={[0, 0, Math.sin(t * 1.1 + i) * 0.035]}
        >
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.34, 5]} />
            <meshBasicMaterial color="#0c0e14" />
          </mesh>
          <mesh>
            <coneGeometry args={[0.24, 0.11, 10]} />
            <meshStandardMaterial color={is2026 ? "#1b222a" : "#38281c"} />
          </mesh>
          <mesh position={[0, -0.07, 0]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshBasicMaterial
              color={is2026 ? (i === 0 ? "#8da3b8" : "#d9a25e") : "#ffe19a"}
            />
          </mesh>
          {/* Soft halo */}
          <mesh position={[0, -0.07, 0.02]}>
            <circleGeometry args={[is2026 ? 0.28 : 0.62, 16]} />
            <meshBasicMaterial
              color={is2026 ? "#ffb45e" : "#ffcb6b"}
              transparent
              opacity={(is2026 ? 0.16 : 0.34) * lampFlicker}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <pointLight
            position={[0, -0.18, 0.25]}
            color={is2026 ? "#ffad54" : "#ffcb72"}
            intensity={(is2026 ? 1.5 : 3.8) * lampFlicker}
            distance={7}
            decay={2}
          />
        </group>
      ))}
    </group>
  );
};
