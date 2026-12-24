import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { ReflectiveFloor } from "../engine/ReflectiveFloor";
import type { SetProps } from "./types";

function createFasciaSignTexture(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  // Original hyper-local Indonesian 24-hour minimarket color bands
  ctx.fillStyle = "#16507d";
  ctx.fillRect(0, 0, 1024, 192);
  ctx.fillStyle = "#e0533f";
  ctx.fillRect(0, 134, 1024, 24);
  ctx.fillStyle = "#f7b84b";
  ctx.fillRect(0, 158, 1024, 34);

  ctx.fillStyle = "#fff8eb";
  ctx.font = "800 68px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("WARUNG 24 JAM", 512, 74);

  ctx.fillStyle = "#1b2838";
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("BUKA TERUS  •  KOPI  •  KEBUTUHAN HARIAN", 512, 176);
  return c;
}

/**
 * MinimarketSet (Episode 1 core night set):
 * - Hyper-local Indonesian 24-hour minimarket facade (`WARUNG 24 JAM` warm neon fascia)
 * - Soft glowing glass windows showing interior shelf silhouettes
 * - Iconic front blue/green plastic stools (`bangku plastik`) on terrace
 * - Wet reflective asphalt floor (`ReflectiveFloor`) for rainy night reflections
 */
export const MinimarketSet: React.FC<SetProps> = ({ mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const signFlicker = isNight ? 0.94 + Math.sin(t * 7.2) * 0.04 : 1.0;

  const signTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(createFasciaSignTexture());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => () => signTex.dispose(), [signTex]);

  return (
    <group>
      {/* Wet asphalt street reflective floor */}
      <ReflectiveFloor
        color={isNight ? "#060b1c" : "#3a322d"}
        poolColor={isNight ? "#1a315e" : "#8c6d4e"}
        crackedGlass={false}
      />

      {/* Raised concrete terrace curb */}
      <mesh position={[0, 0.08, -1.35]} receiveShadow>
        <boxGeometry args={[7.4, 0.16, 1.85]} />
        <meshStandardMaterial
          color={isNight ? "#1e273a" : "#8c7a69"}
          roughness={0.82}
        />
      </mesh>
      <mesh position={[0, 0.162, -0.43]}>
        <boxGeometry args={[7.4, 0.03, 0.04]} />
        <meshBasicMaterial color="#0b101b" />
      </mesh>

      {/* Main minimarket building shell */}
      <mesh position={[0, 1.9, -2.65]} receiveShadow>
        <boxGeometry args={[7.2, 3.8, 0.8]} />
        <meshStandardMaterial
          color={isNight ? "#182438" : "#d8c4ae"}
          roughness={0.9}
        />
      </mesh>

      {/* Glowing storefront glass windows + soft interior shelf silhouettes */}
      {[-1.5, 1.4].map((wx, idx) => (
        <group key={`win-${idx}`} position={[wx, 1.48, -2.23]}>
          <mesh>
            <planeGeometry args={[2.35, 2.05]} />
            <meshBasicMaterial
              color={isNight ? "#ffdf9e" : "#fff1cf"}
              transparent
              opacity={isNight ? 0.82 : 0.6}
            />
          </mesh>
          {/* Shelf bars inside window */}
          {[-0.45, 0.02, 0.48].map((sy, si) => (
            <mesh key={`sh-${si}`} position={[0, sy, 0.015]}>
              <planeGeometry args={[2.18, 0.18]} />
              <meshBasicMaterial
                color={isNight ? "#3a4559" : "#6d5c4e"}
                transparent
                opacity={0.72}
              />
            </mesh>
          ))}
          {/* Glass dark mullion outline */}
          {[
            [0, 1.03, 2.42, 0.06],
            [0, -1.03, 2.42, 0.06],
            [-1.19, 0, 0.06, 2.1],
            [1.19, 0, 0.06, 2.1],
            [0, 0, 0.045, 2.05],
          ].map(([fx, fy, fw, fh], fi) => (
            <mesh key={`mf-${fi}`} position={[fx, fy, 0.03]}>
              <boxGeometry args={[fw, fh, 0.04]} />
              <meshBasicMaterial color="#101826" />
            </mesh>
          ))}
        </group>
      ))}

      {/* Storefront glowing fascia neon canopy ("WARUNG 24 JAM") */}
      <group position={[0, 3.05, -1.95]}>
        <mesh>
          <boxGeometry args={[6.9, 0.92, 0.65]} />
          <meshStandardMaterial color="#122d4a" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.33]}>
          <planeGeometry args={[6.75, 0.88]} />
          <meshBasicMaterial
            map={signTex}
            color={
              new THREE.Color(signFlicker, signFlicker * 0.98, signFlicker * 0.95)
            }
          />
        </mesh>
        {/* Warm glow spilling forward onto terrace */}
        <pointLight
          position={[0, -0.5, 1.05]}
          color="#ffca78"
          intensity={isNight ? 4.2 : 1.6}
          distance={8}
          decay={2}
        />
      </group>

      {/* Iconic plastic terrace stools (`bangku plastik`) */}
      {[
        { x: -1.75, c: "#2f6e9c" },
        { x: -1.22, c: "#2e856e" },
        { x: 1.52, c: "#2f6e9c" },
      ].map((stool, i) => (
        <group key={`st-${i}`} position={[stool.x, 0.16, -0.85]}>
          {/* Seat */}
          <mesh position={[0, 0.44, 0]}>
            <boxGeometry args={[0.38, 0.05, 0.38]} />
            <meshStandardMaterial color={stool.c} roughness={0.48} />
          </mesh>
          {/* Legs */}
          {[
            [-0.14, 0.21, -0.14],
            [0.14, 0.21, -0.14],
            [-0.14, 0.21, 0.14],
            [0.14, 0.21, 0.14],
          ].map(([lx, ly, lz], li) => (
            <mesh key={`sl-${li}`} position={[lx, ly, lz]}>
              <boxGeometry args={[0.045, 0.42, 0.045]} />
              <meshStandardMaterial color={stool.c} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
