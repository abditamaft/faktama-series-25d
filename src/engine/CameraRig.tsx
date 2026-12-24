import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { CameraConfig, CameraPreset } from "../types/scene";

const PRESET_VECTORS: Record<
  CameraPreset,
  { from: [number, number, number]; lookAt: [number, number, number]; fov: number }
> = {
  eye_level: { from: [0, 1.48, 5.4], lookAt: [0, 1.24, 0], fov: 38 },
  low_angle: { from: [0, 0.88, 4.95], lookAt: [0, 1.32, 0], fov: 40 },
  high_angle: { from: [0.3, 2.75, 4.85], lookAt: [0, 1.05, 0], fov: 40 },
  ots_left: { from: [-1.15, 1.42, 4.55], lookAt: [0.22, 1.28, 0], fov: 39 },
  ots_right: { from: [1.15, 1.42, 4.55], lookAt: [-0.22, 1.28, 0], fov: 39 },
};

export interface CameraRigProps {
  config?: CameraConfig;
  durationInFrames: number;
}

/**
 * Deterministic Remotion-driven 3D camera rig:
 * - Clearly felt smooth dolly push-in or pull-back (default +9%)
 * - Subtle gentle breathing drift on Y for alive cinematic framing
 * - Zero drift randomness so every frame is reproducible
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  config,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();

  const preset = PRESET_VECTORS[config?.preset ?? "eye_level"];
  const startPos = config?.from ?? preset.from;
  const target = config?.lookAt ?? preset.lookAt;
  const baseFov = config?.fov ?? preset.fov;
  const dollyPct = config?.dollyPercent ?? 9;

  useLayoutEffect(() => {
    const progress = interpolate(
      frame,
      [0, Math.max(1, durationInFrames - 1)],
      [0, 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.sin),
      }
    );

    const startVec = new THREE.Vector3(...startPos);
    const targetVec = new THREE.Vector3(...target);
    const toTarget = targetVec.clone().sub(startVec);

    // Move camera along sightline + gentle vertical breathing float
    const dollyOffset = toTarget.multiplyScalar((dollyPct / 100) * progress);
    const currentPos = startVec.add(dollyOffset);
    currentPos.y += Math.sin((frame / 30) * 1.1) * 0.02;

    // Slight complementary FOV pull for unmistakably smooth cinematic push-in
    const fovDelta = dollyPct > 0 ? -progress * 2.2 : dollyPct < 0 ? progress * 1.8 : 0;
    const effectiveFov = baseFov + fovDelta;

    camera.position.copy(currentPos);
    camera.lookAt(targetVec);

    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - effectiveFov) > 0.01) {
        camera.fov = effectiveFov;
        camera.updateProjectionMatrix();
      }
    }
  }, [frame, durationInFrames, camera, startPos, target, baseFov, dollyPct]);

  return null;
};

/**
 * Optional subtle foreground edge blur rendered ONLY when `otsBlur: true`.
 * Leaves the entire central subject zone 100% tack-sharp.
 */
export const OtsForegroundBlur: React.FC<{
  enabled?: boolean;
  side?: "left" | "right" | "both";
}> = ({ enabled = false, side = "left" }) => {
  if (!enabled) return null;

  const renderEdge = (edge: "left" | "right"): React.ReactNode => (
    <div
      key={edge}
      style={{
        position: "absolute",
        top: "14%",
        bottom: 0,
        [edge]: "-6%",
        width: "22%",
        pointerEvents: "none",
        backdropFilter: "blur(7px)",
        WebkitBackdropFilter: "blur(7px)",
        background:
          edge === "left"
            ? "linear-gradient(90deg, rgba(6,10,22,0.52) 0%, rgba(6,10,22,0.12) 60%, rgba(6,10,22,0) 100%)"
            : "linear-gradient(270deg, rgba(6,10,22,0.52) 0%, rgba(6,10,22,0.12) 60%, rgba(6,10,22,0) 100%)",
        maskImage:
          edge === "left"
            ? "linear-gradient(90deg, black 0%, black 38%, transparent 100%)"
            : "linear-gradient(270deg, black 0%, black 38%, transparent 100%)",
        WebkitMaskImage:
          edge === "left"
            ? "linear-gradient(90deg, black 0%, black 38%, transparent 100%)"
            : "linear-gradient(270deg, black 0%, black 38%, transparent 100%)",
      }}
    />
  );

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {(side === "left" || side === "both") && renderEdge("left")}
      {(side === "right" || side === "both") && renderEdge("right")}
    </div>
  );
};
