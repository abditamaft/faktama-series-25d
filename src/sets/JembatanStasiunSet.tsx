import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { ContactShadow, INK_COLOR, InkBox, InkCylinder } from "./cartoonPrimitives";
import {
  rustedSignTexture,
  softBokehTexture,
  verticalReflectionTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

/**
 * JembatanStasiunSet — 3D Cartoon Diorama two-era station bridge (`reference/frames/`):
 * - Sized accurately for 9:16 vertical frustum so `JALUR 3` stays 100% uncropped even in split-screen!
 * - `era: "2023"` (`golden_hour`): warm wood planks w/ dark seams, twin glowing round lamps,
 *   neat outlined iron/wood railing, bench, dusk hill silhouettes, crisp `JALUR 3` sign.
 * - `era: "2026"` (`midnight_teal`): rain-wet plank deck + stretched blurred lamp reflections,
 *   rusted tilted outlined fence, 1 dead lamp + 1 dim flickering yellow lamp,
 *   clean 3-line sign `"JALUR 3 / DITUTUP PERMANEN / SEJAK 2023"` w/ 4 bolts,
 *   simple outlined night city buildings w/ lit window dots, and optional `foregroundFence`.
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
  const showForegroundBars = Boolean(options?.foregroundFence);

  const plankTex = useMemo(
    () =>
      woodPlankTexture(
        is2026 ? "#2a3342" : "#966039",
        INK_COLOR,
        1,
        3
      ),
    [is2026]
  );
  const signTex = useMemo(() => rustedSignTexture(is2026, false), [is2026]);
  const vReflTex = useMemo(() => verticalReflectionTexture("bridge_2026"), []);
  const lampGlowTex = useMemo(() => softBokehTexture("#ffcb70"), []);

  const railCol = is2026 ? "#422b26" : "#613d24";
  const lampFlicker = is2026
    ? Math.sin(t * 11.4) > 0.72
      ? 0.25
      : 0.65 + Math.sin(t * 2.4) * 0.16
    : 1.0;

  return (
    <group>
      {/* Distant simple cartoon city skyline (2026) or warm dusk hills (2023) */}
      {is2026 ? (
        <group position={[0, 0, -9.5]}>
          {[
            [-2.4, 1.5, 1.2, 3.2],
            [-1.1, 1.2, 1.1, 2.5],
            [1.0, 1.7, 1.2, 3.6],
            [2.3, 1.1, 1.1, 2.4],
          ].map(([bx, by, bw, bh], bi) => (
            <group key={`ct-${bi}`} position={[bx, by, 0]}>
              <InkBox args={[bw, bh, 0.3]} color="#0f1d3b" edgeColor="#080d1a" />
              {[0, 1, 2].map((wy) =>
                [0, 1].map((wx) => (
                  <mesh
                    key={`cw-${wy}-${wx}`}
                    position={[-0.25 + wx * 0.5, 0.45 - wy * 0.55, 0.16]}
                  >
                    <planeGeometry args={[0.14, 0.18]} />
                    <meshBasicMaterial
                      color={(bi + wy + wx) % 2 === 0 ? "#ffd47a" : "#7cb8ff"}
                      transparent
                      opacity={0.75}
                    />
                  </mesh>
                ))
              )}
            </group>
          ))}
        </group>
      ) : (
        <group>
          <mesh position={[-2.6, -0.4, -9.8]} scale={[5.2, 2.0, 2.4]}>
            <sphereGeometry args={[1, 20, 12]} />
            <meshStandardMaterial color="#b3806d" roughness={0.98} />
          </mesh>
          <mesh position={[2.8, -0.4, -10.8]} scale={[5.4, 2.2, 2.6]}>
            <sphereGeometry args={[1, 20, 12]} />
            <meshStandardMaterial color="#8f6168" roughness={0.98} />
          </mesh>
        </group>
      )}

      {/* Outlined wood plank deck + wet stretched lamp reflection in 2026 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -1.8]} receiveShadow>
        <planeGeometry args={[5.8, 9.6]} />
        <meshStandardMaterial
          map={plankTex}
          roughness={is2026 ? 0.32 : 0.88}
          metalness={is2026 ? 0.45 : 0.04}
        />
      </mesh>
      {is2026 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.15, 0.008, 0.3]} renderOrder={1}>
          <planeGeometry args={[3.4, 4.2]} />
          <meshBasicMaterial
            map={vReflTex}
            transparent
            opacity={0.65 * lampFlicker}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Yellow safety line */}
      <InkBox
        args={[5.6, 0.02, 0.12]}
        position={[0, 0.005, -1.72]}
        color={is2026 ? "#6c6244" : "#f0c24b"}
        edgeWidth={1.0}
      />

      {/* Outlined canopy posts & roof beam (sized cleanly inside 9:16!) */}
      {[-1.38, 1.38].map((px, i) => (
        <InkBox
          key={`post-${i}`}
          args={[0.14, 3.2, 0.14]}
          position={[px, 1.6, -2.06]}
          color={is2026 ? "#222a36" : "#613d24"}
        />
      ))}
      <InkBox
        args={[3.6, 0.2, 1.05]}
        position={[0, 3.12, -1.96]}
        color={is2026 ? "#18212f" : "#4e311f"}
      />

      {/* Proportional Signboard: width 2.26 fits 100% UNCROPPED in wide & split-screen shots! */}
      <group position={[0, 2.46, -1.98]} rotation={[0, 0, is2026 ? -0.03 : 0]}>
        <InkBox args={[2.32, 0.78, 0.08]} color={is2026 ? "#1e272e" : "#3a251a"} />
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[2.24, 0.72]} />
          <meshBasicMaterial map={signTex} />
        </mesh>
      </group>

      {/* Outlined platform railing (neat in 2023, tilted/rusted in 2026) */}
      <group position={[0, 0, -2.08]}>
        <InkBox
          args={[5.4, is2026 ? 0.06 : 0.085, is2026 ? 0.06 : 0.085]}
          position={[0, 0.98, 0]}
          rotation={[0, 0, is2026 ? 0.015 : 0]}
          color={railCol}
        />
        <InkBox args={[5.4, 0.055, 0.06]} position={[0, 0.54, 0]} color={railCol} />
        {Array.from({ length: 13 }, (_, i) => {
          const rx = -2.4 + i * 0.4;
          const tilt = is2026 && i === 5 ? 0.1 : is2026 && i === 8 ? -0.08 : 0;
          return (
            <InkBox
              key={`bar-${i}`}
              args={[is2026 ? 0.045 : 0.065, 1.0, 0.045]}
              position={[rx, 0.5, 0]}
              rotation={[0, 0, tilt]}
              color={railCol}
            />
          );
        })}
      </group>

      {/* Outlined bench right-back & trash bin left-back */}
      <group position={[1.15, 0, -1.62]}>
        <ContactShadow position={[0, 0.008, 0]} size={[1.1, 0.48]} opacity={0.45} />
        <InkBox args={[1.0, 0.065, 0.36]} position={[0, 0.42, 0]} color={is2026 ? "#2b3340" : "#805030"} />
        <InkBox args={[1.0, 0.24, 0.05]} position={[0, 0.66, -0.15]} color={is2026 ? "#2b3340" : "#805030"} />
        <InkBox args={[0.07, 0.42, 0.32]} position={[-0.4, 0.21, 0]} color={railCol} />
        <InkBox args={[0.07, 0.42, 0.32]} position={[0.4, 0.21, 0]} color={railCol} />
      </group>
      <InkCylinder
        args={[0.15, 0.13, 0.62, 10]}
        position={[-1.28, 0.31, -1.64]}
        color={is2026 ? "#283038" : "#3a564e"}
      />

      {/* Hanging round station lamps (2 steady warm in 2023, 1 dead + 1 flickering in 2026) */}
      {[-0.92, 0.92].map((lx, i) => {
        const isDead = is2026 && i === 0;
        const glowAmt = isDead ? 0 : is2026 ? lampFlicker : 1.0;
        return (
          <group
            key={`lmp-${i}`}
            position={[lx, 2.86, -1.65]}
            rotation={[0, 0, Math.sin(t * 1.1 + i) * 0.03]}
          >
            <InkBox args={[0.025, 0.34, 0.025]} position={[0, 0.16, 0]} color={INK_COLOR} />
            <mesh>
              <coneGeometry args={[0.24, 0.12, 12]} />
              <meshStandardMaterial color={is2026 ? "#212933" : "#3b291c"} />
            </mesh>
            <mesh position={[0, -0.07, 0]}>
              <sphereGeometry args={[0.085, 12, 10]} />
              <meshBasicMaterial
                color={isDead ? "#313a46" : is2026 ? "#e0a960" : "#ffe69e"}
              />
            </mesh>
            {!isDead && (
              <>
                <mesh position={[0, -0.07, 0.04]}>
                  <planeGeometry args={[is2026 ? 0.95 : 1.35, is2026 ? 0.95 : 1.35]} />
                  <meshBasicMaterial
                    map={lampGlowTex}
                    transparent
                    opacity={(is2026 ? 0.38 : 0.48) * glowAmt}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
                <pointLight
                  position={[0, -0.2, 0.25]}
                  color={is2026 ? "#ffb45e" : "#ffcb72"}
                  intensity={(is2026 ? 2.2 : 3.6) * glowAmt}
                  distance={7}
                  decay={2}
                />
              </>
            )}
          </group>
        );
      })}

      {/* Foreground framing railing bars for frame-in-frame shots */}
      {showForegroundBars && (
        <group position={[0, 1.3, 2.3]}>
          <InkBox args={[0.08, 3.2, 0.08]} position={[-0.78, 0, 0]} color="#161214" />
          <InkBox args={[0.08, 3.2, 0.08]} position={[0.78, 0, 0]} color="#161214" />
          <InkBox args={[2.1, 0.075, 0.08]} position={[0, 0.95, 0]} color="#161214" />
        </group>
      )}
    </group>
  );
};
