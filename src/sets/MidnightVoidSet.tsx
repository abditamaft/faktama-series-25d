import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { ReflectiveFloor } from "../engine/ReflectiveFloor";
import type { SetProps } from "./types";

/**
 * Midnight Void set with exact glass-crack timing control:
 * - Supports `crackStartFrame` (shot-local frame when cracks first burst open)
 * - Supports `crackInitialProgress` (0 = smooth uncracked glass before impact, >0 = continuing wide cracks)
 * - Renders real blurred vertical character reflection via ReflectiveFloor depthWrite=false
 * - Sharp thin ice-white (#d8efff) glass fractures expand across floor perspective
 */
export const MidnightVoidSet: React.FC<SetProps> = ({
  durationInFrames,
  options,
}) => {
  const frame = useCurrentFrame();

  const crackStartFrame =
    typeof options?.crackStartFrame === "number" ? options.crackStartFrame : 0;
  const crackInitialProgress =
    typeof options?.crackInitialProgress === "number"
      ? options.crackInitialProgress
      : 0;
  const crackDuration =
    typeof options?.crackExpandFrames === "number"
      ? options.crackExpandFrames
      : Math.max(18, durationInFrames - crackStartFrame);

  const crackProgress =
    frame < crackStartFrame
      ? 0
      : interpolate(
          frame,
          [crackStartFrame, crackStartFrame + Math.max(1, crackDuration)],
          [crackInitialProgress > 0 ? crackInitialProgress : 0.14, 1.0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          }
        );

  const crackCenter = Array.isArray(options?.crackCenter)
    ? ([Number(options.crackCenter[0]) || 0, Number(options.crackCenter[1]) || 0] as [
        number,
        number
      ])
    : ([0, 0] as [number, number]);
  const crackSize =
    typeof options?.crackSize === "number" ? options.crackSize : 6.4;
  const showAmberAccent = options?.showAmberAccent !== false;

  return (
    <group>
      <ReflectiveFloor
        color="#030716"
        poolColor="#122b66"
        crackedGlass
        crackProgress={crackProgress}
        crackColor="#d8efff"
        crackGlowColor="#88ccff"
        crackCenter={crackCenter}
        crackSize={crackSize}
      />

      {/* Subtle indigo radial halo backdrop so dark-haired silhouette pops cleanly */}
      <mesh position={[0, 1.45, -4.0]} renderOrder={-1}>
        <circleGeometry args={[3.8, 36]} />
        <meshBasicMaterial
          color="#163474"
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>

      {/* Subtle warm distant practical amber contrast */}
      {showAmberAccent && (
        <pointLight
          position={[-3.0, 2.0, -2.8]}
          color="#ff9e4a"
          intensity={2.4}
          distance={9}
          decay={2}
        />
      )}

      {/* Cool crisp under-glow activates softly right as glass shatters */}
      {crackProgress > 0.01 && (
        <pointLight
          position={[crackCenter[0], 0.32, crackCenter[1] + 0.45]}
          color="#c8ebff"
          intensity={2.8 * crackProgress}
          distance={5.5}
          decay={2}
        />
      )}
    </group>
  );
};
