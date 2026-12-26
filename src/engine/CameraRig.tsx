import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import type { CameraConfig, CameraPreset, FramingPreset } from "../types/scene";

interface CameraVector {
  from: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  dollyPercent?: number;
  rollDeg?: number;
}

const PRESET_VECTORS: Record<CameraPreset, CameraVector> = {
  eye_level: { from: [0, 1.48, 5.4], lookAt: [0, 1.24, 0], fov: 38 },
  low_angle: { from: [0, 0.88, 4.95], lookAt: [0, 1.32, 0], fov: 40 },
  high_angle: { from: [0.3, 2.75, 4.85], lookAt: [0, 1.05, 0], fov: 40 },
  ots_left: { from: [-1.15, 1.42, 4.55], lookAt: [0.22, 1.28, 0], fov: 39 },
  ots_right: { from: [1.15, 1.42, 4.55], lookAt: [-0.22, 1.28, 0], fov: 39 },
};

/**
 * 16 canonical POV & framing presets (+ backward-compat `thigh_up_opening` alias).
 * Explicit shot `camera.from` / `lookAt` / `fov` / `dollyPercent` / `rollDeg` always win.
 */
const FRAMING_VECTORS: Record<FramingPreset, CameraVector> = {
  hero_waist_up: { from: [0, 1.46, 4.15], lookAt: [0, 1.48, 0], fov: 36, dollyPercent: 7 },
  thigh_up_opening: { from: [0, 1.46, 4.15], lookAt: [0, 1.48, 0], fov: 36, dollyPercent: 7 },
  slow_push_in_crop: { from: [0, 1.42, 4.6], lookAt: [0, 1.44, 0], fov: 37, dollyPercent: 11 },
  close_up_chest: { from: [0, 1.56, 3.05], lookAt: [0, 1.56, 0], fov: 34, dollyPercent: 6 },
  full_body_establish: { from: [0, 1.35, 6.2], lookAt: [0, 1.15, 0], fov: 40, dollyPercent: 5 },
  back_view: { from: [0, 1.44, 4.35], lookAt: [0, 1.38, -0.5], fov: 38, dollyPercent: 7 },
  ots_left: { from: [-1.1, 1.46, 4.05], lookAt: [0.24, 1.44, 0], fov: 37, dollyPercent: 6 },
  ots_right: { from: [1.1, 1.46, 4.05], lookAt: [-0.24, 1.44, 0], fov: 37, dollyPercent: 6 },
  frame_in_frame: { from: [0, 1.42, 5.2], lookAt: [0, 1.32, 0], fov: 35, dollyPercent: 6 },
  prop_insert_macro: { from: [0.18, 1.12, 2.35], lookAt: [0.02, 1.05, 0], fov: 32, dollyPercent: 5 },
  mirror_reflection: { from: [0.2, 0.72, 4.9], lookAt: [0, 0.42, 0], fov: 42, dollyPercent: 5 },
  split_screen_era: { from: [0, 1.42, 4.45], lookAt: [0, 1.36, 0], fov: 38, dollyPercent: 6 },
  dutch_empty: { from: [-0.55, 1.38, 5.35], lookAt: [0.42, 1.18, 0], fov: 41, dollyPercent: 4, rollDeg: -4.8 },
  low_angle_power: { from: [0, 0.72, 4.45], lookAt: [0, 1.42, 0], fov: 42, dollyPercent: 8 },
  off_center_left: { from: [0.42, 1.45, 4.45], lookAt: [0.32, 1.36, 0], fov: 38, dollyPercent: 7 },
  off_center_right: { from: [-0.42, 1.45, 4.45], lookAt: [-0.32, 1.36, 0], fov: 38, dollyPercent: 7 },
  high_angle_top: { from: [0.28, 3.05, 4.4], lookAt: [0, 0.92, 0], fov: 42, dollyPercent: 5 },
};

export interface CameraRigProps {
  config?: CameraConfig;
  durationInFrames: number;
}

/**
 * Deterministic Remotion-driven 3D camera rig:
 * - Supports all 16 POV & framing presets plus explicit shot overrides
 * - Smooth dolly push-in/pull-back + subtle breathing float + Dutch tilt rollDeg
 */
export const CameraRig: React.FC<CameraRigProps> = ({
  config,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { camera } = useThree();

  const framingVec = config?.framingPreset
    ? FRAMING_VECTORS[config.framingPreset]
    : undefined;
  const presetVec = PRESET_VECTORS[config?.preset ?? "eye_level"];

  const startPos = config?.from ?? framingVec?.from ?? presetVec.from;
  const target = config?.lookAt ?? framingVec?.lookAt ?? presetVec.lookAt;
  const baseFov = config?.fov ?? framingVec?.fov ?? presetVec.fov;
  const dollyPct = config?.dollyPercent ?? framingVec?.dollyPercent ?? 8;
  const rollDeg = config?.rollDeg ?? framingVec?.rollDeg ?? 0;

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

    // Pan-reveal: ease from the prop framing into the hero framing
    if (config?.panFrom || config?.panLookAt) {
      const k = interpolate(frame, [0, config.panFrames ?? 36], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.cubic),
      });
      if (config.panFrom) startVec.lerpVectors(new THREE.Vector3(...config.panFrom), startVec.clone(), k);
      if (config.panLookAt) targetVec.lerpVectors(new THREE.Vector3(...config.panLookAt), targetVec.clone(), k);
    }
    const toTarget = targetVec.clone().sub(startVec);

    const dollyOffset = toTarget.multiplyScalar((dollyPct / 100) * progress);
    const currentPos = startVec.add(dollyOffset);
    currentPos.y += Math.sin((frame / 30) * 1.1) * 0.018;

    const fovDelta =
      dollyPct > 0 ? -progress * 2.1 : dollyPct < 0 ? progress * 1.7 : 0;
    const effectiveFov = baseFov + fovDelta;

    // Deterministic decaying shake on impacts
    let shakeX = 0;
    let shakeY = 0;
    for (const hit of config?.shake ?? []) {
      const d = frame - hit.frame;
      const len = hit.durationFrames ?? 12;
      if (d >= 0 && d < len) {
        const amp = (hit.strength ?? 1) * 0.04 * (1 - d / len);
        shakeX += Math.sin(d * 2.9) * amp;
        shakeY += Math.cos(d * 4.1) * amp * 0.7;
      }
    }

    camera.position.copy(currentPos);
    camera.position.x += shakeX;
    camera.position.y += shakeY;
    camera.lookAt(targetVec.x + shakeX * 0.5, targetVec.y + shakeY * 0.5, targetVec.z);

    if (Math.abs(rollDeg) > 0.01) {
      camera.rotateZ((rollDeg * Math.PI) / 180);
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      if (Math.abs(camera.fov - effectiveFov) > 0.01) {
        camera.fov = effectiveFov;
        camera.updateProjectionMatrix();
      }
    }
  }, [frame, durationInFrames, camera, startPos, target, baseFov, dollyPct, rollDeg, config]);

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
