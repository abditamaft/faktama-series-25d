import React, { useEffect, useMemo } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { createSharpCracksTexture } from "../engine/ReflectiveFloor";
import {
  ContactShadow,
  Glow,
  INK_COLOR,
  InkBox,
  InkCard,
  InkCylinder,
  InkShape,
  InkSphere,
  LightPoolCone,
} from "./cartoonPrimitives";
import {
  calendarTexture,
  diamondTileTexture,
  doorSpillTexture,
  wallClockTexture,
  wallPlasterTexture,
  windowGoboTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

const BACK_Z = -2.3;

/**
 * KamarRakaSet — cartoon diorama room composed for the narrow 9:16 frustum
 * (everything important stays within |x| < 1.4 on the back wall):
 * side door with warm trapezoid spill, moon window + lattice gobo, clock,
 * "24 DES 2026" calendar, switch + single cable, desk with glowing radio,
 * folding chair, broom, hanging lamp and `#d8efff` floor cracks.
 *
 * options: radioOn, radioOnDesk, radioTakenFrame, umbrellaByDesk, doorOpenFrame,
 * crackHairlineFrame, crackStartFrame, crackExpandFrames.
 */
export const KamarRakaSet: React.FC<SetProps> = ({ mood, options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const radioGlowOn = options?.radioOn !== false;
  const radioPulse = radioGlowOn ? 0.92 + Math.sin(t * 3.1) * 0.12 : 0.1;
  const radioTakenAt =
    typeof options?.radioTakenFrame === "number" ? (options.radioTakenFrame as number) : null;
  const radioOnDesk = options?.radioOnDesk !== false && (radioTakenAt === null || frame < radioTakenAt);

  const doorOpenFrame =
    typeof options?.doorOpenFrame === "number" ? (options.doorOpenFrame as number) : null;
  const doorOpen =
    doorOpenFrame === null
      ? 0.34
      : interpolate(frame, [doorOpenFrame, doorOpenFrame + 14], [0.34, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });

  // Lamp breathes slightly; dips when the floor breaks
  const burst = typeof options?.crackStartFrame === "number" ? (options.crackStartFrame as number) : null;
  const hairline =
    typeof options?.crackHairlineFrame === "number" ? (options.crackHairlineFrame as number) : burst;
  const expand =
    typeof options?.crackExpandFrames === "number" ? (options.crackExpandFrames as number) : 22;
  const burstProgress =
    burst === null
      ? 0
      : interpolate(frame, [burst, burst + expand], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
  const hairProgress =
    hairline === null || burst === null || frame < hairline
      ? 0
      : interpolate(frame, [hairline, burst], [0.2, 0.34], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const crackScale = Math.max(hairProgress, burst !== null && frame >= burst ? 0.34 + burstProgress * 0.66 : 0);
  const crackFlash =
    burst !== null && frame >= burst ? Math.max(0, 1 - (frame - burst) / 14) : 0;
  const lampDim = 1 - burstProgress * 0.55;

  const floorTex = useMemo(() => diamondTileTexture(isNight, 5, 5), [isNight]);
  const wallTex = useMemo(
    () =>
      isNight
        ? wallPlasterTexture("#2b3552", "#4a3f4d", "#141022", 1)
        : wallPlasterTexture("#f0d49a", "#dcae6e", "#594836", 1),
    [isNight]
  );
  const sideTex = useMemo(
    () =>
      isNight
        ? wallPlasterTexture("#202944", "#342d3e", "#141022", 2)
        : wallPlasterTexture("#dcbc82", "#c3955c", "#594836", 2),
    [isNight]
  );
  const woodTex = useMemo(
    () => woodPlankTexture(isNight ? "#7a4a30" : "#a86c40", INK_COLOR, 1, 1),
    [isNight]
  );
  const goboTex = useMemo(() => windowGoboTexture(), []);
  const spillTex = useMemo(() => doorSpillTexture(), []);
  const calTex = useMemo(() => calendarTexture(), []);
  const clockTex = useMemo(() => wallClockTexture(), []);
  const crackTex = useMemo(() => {
    if (burst === null) return null;
    const tex = new THREE.CanvasTexture(createSharpCracksTexture("#d8efff", "#8cd0ff"));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [burst === null]);
  useEffect(() => () => crackTex?.dispose(), [crackTex]);

  const wainscot = isNight ? "#1f4a4c" : "#5c9069";
  const woodDark = isNight ? "#4a2c22" : "#6b4128";

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0.2]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={floorTex} color={isNight ? "#aab0d8" : "#ffffff"} roughness={0.8} />
      </mesh>

      {/* Back wall + wainscot */}
      <mesh position={[0, 2.5, BACK_Z]}>
        <planeGeometry args={[4.4, 5.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.48, BACK_Z + 0.006]}>
        <planeGeometry args={[4.4, 0.98]} />
        <meshStandardMaterial color={wainscot} roughness={0.92} />
      </mesh>
      <InkBox args={[4.4, 0.07, 0.05]} position={[0, 0.99, BACK_Z + 0.03]} color={woodDark} />
      <InkBox args={[4.4, 0.1, 0.06]} position={[0, 0.05, BACK_Z + 0.03]} color={woodDark} />
      {/* Ceiling beam gives the diorama a top edge */}
      <InkBox args={[4.4, 0.16, 0.18]} position={[0, 3.62, BACK_Z + 0.1]} color={woodDark} />

      {[-1.72, 1.72].map((x, i) => (
        <group key={`side-${i}`}>
          <mesh position={[x, 2.5, 0.2]} rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[5.2, 5.2]} />
            <meshStandardMaterial map={sideTex} roughness={0.95} />
          </mesh>
          <InkBox args={[0.05, 5.2, 0.05]} position={[x, 2.5, BACK_Z + 0.01]} color={INK_COLOR} />
        </group>
      ))}

      {/* Side door (left): warm hallway, swinging panel, transom grille */}
      <group position={[-0.98, 0, BACK_Z + 0.02]}>
        <mesh position={[0, 1.03, 0]}>
          <planeGeometry args={[0.66, 2.04]} />
          <meshBasicMaterial color="#ffd882" toneMapped={false} />
        </mesh>
        <InkBox args={[0.08, 2.14, 0.08]} position={[-0.37, 1.07, 0.02]} color={woodDark} />
        <InkBox args={[0.08, 2.14, 0.08]} position={[0.37, 1.07, 0.02]} color={woodDark} />
        <InkBox args={[0.82, 0.08, 0.09]} position={[0, 2.1, 0.02]} color={woodDark} />
        {/* Panel hinged on the left edge */}
        <group position={[-0.33, 0, 0.03]} rotation={[0, -doorOpen * 1.25, 0]}>
          <InkBox args={[0.64, 2.02, 0.045]} position={[0.32, 1.02, 0]} map={woodTex} />
          <InkBox args={[0.44, 0.66, 0.012]} position={[0.32, 1.46, 0.03]} color={woodDark} />
          <InkBox args={[0.44, 0.66, 0.012]} position={[0.32, 0.56, 0.03]} color={woodDark} />
          <InkSphere position={[0.55, 1.02, 0.06]} radius={0.035} color="#e8c066" />
        </group>
        {/* Transom */}
        <mesh position={[0, 2.33, 0]}>
          <planeGeometry args={[0.66, 0.3]} />
          <meshBasicMaterial color="#ffcc6e" toneMapped={false} />
        </mesh>
        {[-0.22, -0.07, 0.08, 0.23].map((x) => (
          <InkBox key={x} args={[0.035, 0.32, 0.03]} position={[x, 2.33, 0.02]} color={woodDark} />
        ))}
        <InkBox args={[0.74, 0.05, 0.05]} position={[0, 2.5, 0.02]} color={woodDark} />
        <Glow position={[0.02, 1.3, 0.3]} size={[1.7, 2.9]} color="#ffb552" opacity={(isNight ? 0.3 : 0.14) + doorOpen * 0.18} />
        <pointLight position={[0.2, 1.3, 0.55]} color="#ffb052" intensity={(isNight ? 2.2 : 0.8) * (0.5 + doorOpen)} distance={4.5} decay={2} />
      </group>
      {/* Volumetric amber trapezoid spilling across the tiles */}
      <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[-0.74, 0.014, -1.02]} renderOrder={1}>
        <planeGeometry args={[1.45, 2.55]} />
        <meshBasicMaterial
          map={spillTex}
          transparent
          opacity={(isNight ? 0.46 : 0.2) + doorOpen * 0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Moon window with black grille */}
      <group position={[0.1, 2.06, BACK_Z + 0.02]}>
        <mesh>
          <planeGeometry args={[0.96, 1.02]} />
          <meshBasicMaterial color={isNight ? "#2f5fb6" : "#ffd68a"} toneMapped={false} />
        </mesh>
        {isNight && (
          <>
            <mesh position={[0.2, 0.24, 0.004]}>
              <circleGeometry args={[0.11, 24]} />
              <meshBasicMaterial color="#fff3cf" toneMapped={false} />
            </mesh>
            <Glow position={[0.2, 0.24, 0.008]} size={0.56} color="#cfe0ff" opacity={0.5} />
            {[
              [-0.3, 0.3],
              [-0.08, 0.1],
              [0.34, -0.1],
              [-0.34, -0.22],
            ].map(([sx, sy], i) => (
              <mesh key={i} position={[sx, sy, 0.006]}>
                <circleGeometry args={[0.012, 8]} />
                <meshBasicMaterial color="#e8f2ff" transparent opacity={0.6 + Math.sin(t * 2 + i) * 0.3} />
              </mesh>
            ))}
          </>
        )}
        {[-0.17, 0.17].map((x) => (
          <InkBox key={x} args={[0.04, 1.04, 0.03]} position={[x, 0, 0.02]} color={INK_COLOR} />
        ))}
        <InkBox args={[0.98, 0.04, 0.03]} position={[0, 0, 0.02]} color={INK_COLOR} />
        <InkBox args={[1.1, 0.09, 0.08]} position={[0, 0.55, 0.03]} color={woodDark} />
        <InkBox args={[1.16, 0.09, 0.12]} position={[0, -0.55, 0.05]} color={woodDark} />
        <InkBox args={[0.08, 1.16, 0.08]} position={[-0.51, 0, 0.03]} color={woodDark} />
        <InkBox args={[0.08, 1.16, 0.08]} position={[0.51, 0, 0.03]} color={woodDark} />
        <InkShape
          position={[0.36, 0, 0.09]}
          color={isNight ? "#5a3552" : "#e8a06a"}
          points={[
            [-0.1, 0.62],
            [0.2, 0.62],
            [0.22, -0.66 + Math.sin(t * 1.3) * 0.012],
            [0.04, -0.6],
            [-0.06, -0.68],
            [0.02, -0.06],
          ]}
        />
      </group>
      {/* Window-shaped moonlight on the tiles (survives push-ins) */}
      <mesh rotation={[-Math.PI / 2, 0, -0.18]} position={[0.3, 0.018, -0.1]} renderOrder={1}>
        <planeGeometry args={[1.5, 1.7]} />
        <meshBasicMaterial
          map={goboTex}
          transparent
          opacity={(isNight ? 0.4 : 0.2) * (1 - burstProgress * 0.8)}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      <InkCylinder args={[0.21, 0.21, 0.05, 28]} position={[-0.46, 2.88, BACK_Z + 0.03]} rotation={[Math.PI / 2, 0, 0]} color={woodDark} />
      <mesh position={[-0.46, 2.88, BACK_Z + 0.062]}>
        <circleGeometry args={[0.19, 28]} />
        <meshBasicMaterial map={clockTex} color={isNight ? "#d9d5e0" : "#ffffff"} toneMapped={false} />
      </mesh>

      <InkCard position={[0.93, 2.36, BACK_Z + 0.04]} size={[0.4, 0.5]} map={calTex} tint={isNight ? "#e6dfe6" : "#ffffff"} />
      <InkSphere position={[0.93, 2.63, BACK_Z + 0.08]} radius={0.022} color="#c9ced6" />

      {/* Light switch + one-line cable down to the socket */}
      <group position={[-0.5, 0, BACK_Z + 0.04]}>
        <InkBox args={[0.11, 0.16, 0.03]} position={[0, 1.42, 0]} color="#e8e2d6" />
        <InkBox args={[0.035, 0.06, 0.02]} position={[0, 1.43, 0.025]} color="#b9b1a4" />
        <InkBox args={[0.016, 1.06, 0.012]} position={[0, 0.82, 0]} color={INK_COLOR} />
        <InkBox args={[0.11, 0.09, 0.03]} position={[0, 0.26, 0]} color="#e8e2d6" />
      </group>

      {/* Hanging lamp + warm pool on the patterned floor */}
      <group position={[0.02, 3.12, -0.85]} rotation={[0, 0, Math.sin(t * 0.9) * 0.012]}>
        <InkBox args={[0.02, 0.8, 0.02]} position={[0, 0.44, 0]} color={INK_COLOR} />
        <InkShape
          position={[0, 0, 0]}
          color={isNight ? "#2c5b50" : "#3c7a66"}
          points={[
            [-0.27, -0.06],
            [-0.11, 0.11],
            [0.11, 0.11],
            [0.27, -0.06],
          ]}
        />
        <InkSphere position={[0, -0.11, 0]} radius={0.065} color="#fff0c2" unlit />
        <Glow position={[0, -0.11, 0.05]} size={0.95} color="#ffd27a" opacity={0.6 * lampDim} />
        <pointLight position={[0, -0.3, 0.25]} color="#ffc677" intensity={(isNight ? 4.2 : 2.2) * lampDim} distance={7} decay={2} />
      </group>
      <LightPoolCone
        lampPosition={[0.02, 2.98, -0.55]}
        color="#ffb75e"
        coneRadius={1.25}
        coneOpacity={(isNight ? 0.045 : 0.025) * lampDim}
        floorRadius={1.6}
        floorOpacity={(isNight ? 0.42 : 0.16) * lampDim}
      />

      {/* Desk + radio + coffee can + books */}
      <group position={[0.92, 0, -1.78]}>
        <ContactShadow position={[0, 0.008, 0]} size={[1.25, 0.8]} opacity={0.62} />
        <InkBox args={[0.98, 0.08, 0.58]} position={[0, 0.76, 0]} map={woodTex} />
        <InkBox args={[0.9, 0.14, 0.5]} position={[0, 0.65, 0]} color={woodDark} />
        {[
          [-0.42, -0.22],
          [0.42, -0.22],
          [-0.42, 0.22],
          [0.42, 0.22],
        ].map(([x, z], i) => (
          <InkBox key={i} args={[0.07, 0.72, 0.07]} position={[x, 0.36, z]} color={woodDark} />
        ))}
        <InkCylinder args={[0.055, 0.048, 0.15, 12]} position={[-0.34, 0.88, 0.1]} color="#b0683c" />
        <InkCylinder args={[0.056, 0.056, 0.02, 12]} position={[-0.34, 0.965, 0.1]} color="#d4dce6" />
        <InkBox args={[0.26, 0.05, 0.2]} position={[0.3, 0.825, 0.04]} rotation={[0, -0.18, 0]} color="#3f6c9e" />
        <InkBox args={[0.22, 0.036, 0.17]} position={[0.3, 0.87, 0.04]} rotation={[0, 0.08, 0]} color="#efe4d0" />
        {radioOnDesk && (
          <group position={[-0.06, 0.95, 0.02]} rotation={[0, -0.14, 0]}>
            <InkBox args={[0.44, 0.29, 0.2]} color="#9a5c36" />
            <InkBox args={[0.3, 0.025, 0.02]} position={[0, 0.19, 0]} color="#5a3422" />
            {[-0.13, 0.13].map((x) => (
              <InkBox key={x} args={[0.022, 0.06, 0.02]} position={[x, 0.165, 0]} color="#5a3422" />
            ))}
            {[-0.06, -0.02, 0.02, 0.06].map((y) => (
              <InkBox key={y} args={[0.15, 0.012, 0.01]} position={[-0.1, y, 0.105]} color={INK_COLOR} edgeWidth={0.6} />
            ))}
            <mesh position={[0.09, 0.045, 0.104]}>
              <planeGeometry args={[0.17, 0.09]} />
              <meshBasicMaterial color={radioGlowOn ? "#ffc85c" : "#4a3e36"} toneMapped={false} />
            </mesh>
            <mesh position={[0.09 + Math.sin(t * 2.2) * 0.05, 0.045, 0.108]}>
              <planeGeometry args={[0.012, 0.075]} />
              <meshBasicMaterial color="#c93028" toneMapped={false} />
            </mesh>
            <InkSphere position={[0.06, -0.07, 0.11]} radius={0.028} color="#e3d3b8" />
            <InkSphere position={[0.14, -0.07, 0.11]} radius={0.028} color="#e3d3b8" />
            <InkBox args={[0.014, 0.44, 0.014]} position={[0.2, 0.34, -0.05]} rotation={[0, 0, -0.34]} color="#d4dce8" />
            {radioGlowOn && <Glow position={[0.09, 0.05, 0.16]} size={0.9} color="#ffa23a" opacity={0.55 * radioPulse} />}
            <pointLight position={[0.1, 0.1, 0.36]} color="#ffa43d" intensity={radioGlowOn ? 1.6 * radioPulse : 0} distance={2.8} decay={2} />
          </group>
        )}
      </group>

      {/* Folded umbrella waiting beside the desk until Raka takes it */}
      {options?.umbrellaByDesk === true && (radioTakenAt === null || frame < radioTakenAt) && (
        <group position={[1.12, 0, -1.4]} rotation={[0, 0, 0.14]}>
          <InkCylinder args={[0.014, 0.014, 0.2, 8]} position={[0, 1.02, 0]} color="#a86a3c" />
          <InkShape
            color="#3d6390"
            points={[[-0.075, 0.9], [0.075, 0.9], [0.05, 0.45], [0.012, 0.16], [-0.012, 0.16], [-0.05, 0.45]]}
          />
          <InkBox args={[0.11, 0.035, 0.02]} position={[0, 0.66, 0.012]} color="#24405f" />
          <InkBox args={[0.014, 0.16, 0.014]} position={[0, 0.08, 0]} color="#cfd8e6" />
        </group>
      )}

      {/* Folding chair under the window */}
      <group position={[-0.36, 0, -1.98]} rotation={[0, 0.3, 0]}>
        <ContactShadow position={[0, 0.008, 0]} size={[0.6, 0.48]} opacity={0.55} />
        <InkBox args={[0.4, 0.045, 0.36]} position={[0, 0.45, 0]} color="#46708c" />
        <InkBox args={[0.4, 0.16, 0.035]} position={[0, 0.82, -0.17]} color="#46708c" />
        {[-0.19, 0.19].map((x) => (
          <group key={x}>
            <InkBox args={[0.028, 0.66, 0.028]} position={[x, 0.3, 0]} rotation={[0.5, 0, 0]} color="#8b96a4" />
            <InkBox args={[0.028, 0.96, 0.028]} position={[x, 0.46, -0.06]} rotation={[-0.2, 0, 0]} color="#8b96a4" />
          </group>
        ))}
      </group>
      {/* Broom in the right corner */}
      <group position={[1.37, 0, -2.06]} rotation={[0, 0, 0.08]}>
        <InkCylinder args={[0.018, 0.018, 1.3, 8]} position={[0, 0.82, 0]} color="#c4945e" />
        <InkShape
          color="#c9a24e"
          points={[
            [-0.04, 0.24],
            [0.04, 0.24],
            [0.14, 0],
            [0.07, 0.03],
            [0.02, -0.02],
            [-0.05, 0.03],
            [-0.14, 0],
          ]}
        />
      </group>

      {/* Floor darkens to glossy navy as it breaks, then ice-white fractures */}
      {crackScale > 0 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.022, 0.1]} renderOrder={2}>
          <circleGeometry args={[2.1, 40]} />
          <meshBasicMaterial color="#061031" transparent opacity={0.2 + burstProgress * 0.55} depthWrite={false} />
        </mesh>
      )}
      {crackTex && crackScale > 0 && (
        <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[0, 0.03, 0.12]} scale={[crackScale, crackScale, 1]} renderOrder={3}>
          <planeGeometry args={[3.6, 3.6]} />
          <meshBasicMaterial map={crackTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {crackTex && burstProgress > 0 && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[0, 0.033, 0.12]} scale={[crackScale, crackScale, 1]} renderOrder={3}>
            <planeGeometry args={[3.6, 3.6]} />
            <meshBasicMaterial map={crackTex} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          <Glow position={[0, 0.15, 0.3]} size={[2.6, 0.8]} color="#bfe6ff" opacity={0.18 + crackFlash * 0.3} />
          <pointLight position={[0, 0.4, 0.55]} color="#d4f0ff" intensity={1.2 + crackFlash * 3} distance={5} decay={2} />
        </>
      )}
    </group>
  );
};
