import React, { useEffect, useMemo } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { createSharpCracksTexture } from "../engine/ReflectiveFloor";
import { RADIO_TUA } from "../props/radioTua";
import { RadioTua3D } from "../props/RadioTua3D";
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
  bumpTexture,
  diamondTileTexture,
  doorSpillTexture,
  wallClockTexture,
  wallPlasterTexture,
  windowGoboTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import { ContactAO, CreviceAO, SssGlow } from "./dioramaLighting";
import { RoomDressing } from "./lookdev/dressing";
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
 * crackHairlineFrame, crackStartFrame, crackExpandFrames, radioIgniteFrame,
 * rainWindow (kaca jendela berbutir hujan), calendarDay, calendarCaption, clockTime,
 * hideLamp (latar bersih di belakang HookTitleCard), dressing: "rich" (rules/10).
 */
export const KamarRakaSet: React.FC<SetProps> = ({ mood, options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  // Pagi teduh tanpa hujan: jendela langit cerah, lampu padam, kalender 25 Des
  const morning = options?.morning === true && !isNight;
  const igniteAt =
    typeof options?.radioIgniteFrame === "number" ? (options.radioIgniteFrame as number) : null;
  // Dial menyala dengan dua kedipan singkat, lalu stabil
  const radioGlowOn =
    igniteAt === null
      ? options?.radioOn !== false
      : frame >= igniteAt && !(frame >= igniteAt + 3 && frame < igniteAt + 6) && !(frame >= igniteAt + 9 && frame < igniteAt + 11);
  const rainWindow = options?.rainWindow === true && isNight;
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
        : morning
          ? wallPlasterTexture("#e9e6da", "#cfccc0", "#6a6a66", 1)
          : wallPlasterTexture("#f0d49a", "#dcae6e", "#594836", 1),
    [isNight, morning]
  );
  const sideTex = useMemo(
    () =>
      isNight
        ? wallPlasterTexture("#202944", "#342d3e", "#141022", 2)
        : morning
          ? wallPlasterTexture("#d5d3c9", "#bbb9b0", "#6a6a66", 2)
          : wallPlasterTexture("#dcbc82", "#c3955c", "#594836", 2),
    [isNight, morning]
  );
  const woodTex = useMemo(
    () => woodPlankTexture(isNight ? "#7a4a30" : "#a86c40", INK_COLOR, 1, 1),
    [isNight]
  );
  const tileBump = useMemo(() => bumpTexture("tile", 5, 5), []);
  const plasterBump = useMemo(() => bumpTexture("plaster", 2, 2), []);
  const woodBump = useMemo(() => bumpTexture("wood", 1, 1), []);
  const goboTex = useMemo(() => windowGoboTexture(), []);
  const spillTex = useMemo(() => doorSpillTexture(), []);
  const calDay = typeof options?.calendarDay === "string" ? options.calendarDay : morning ? "25" : "24";
  const calCaption =
    typeof options?.calendarCaption === "string"
      ? options.calendarCaption
      : morning
        ? "JUMAT • PAGI"
        : "KAMIS • MALAM";
  const clockTime = typeof options?.clockTime === "string" ? options.clockTime : morning ? "07:10" : "22:14";
  const calTex = useMemo(() => calendarTexture(calDay, calCaption), [calDay, calCaption]);
  const clockTex = useMemo(() => wallClockTexture(clockTime), [clockTime]);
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0.2]}>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial
          map={floorTex}
          color={isNight ? "#aab0d8" : "#ffffff"}
          bumpMap={tileBump}
          bumpScale={1.3}
          roughness={0.62}
        />
      </mesh>
      {/* contact AO: wall-floor joints, room corners, under the calendar */}
      <CreviceAO position={[0, 0.022, BACK_Z + 0.25]} size={[4.4, 0.46]} rotation={[-Math.PI / 2, 0, 0]} opacity={0.8} />
      <CreviceAO position={[0, 0.25, BACK_Z + 0.064]} size={[4.4, 0.4]} rotation={[0, 0, Math.PI]} />
      <CreviceAO position={[-1.52, 0.021, 0.2]} size={[5, 0.4]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} />
      <CreviceAO position={[1.52, 0.021, 0.2]} size={[5, 0.4]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]} />
      <CreviceAO position={[-1.52, 1.82, BACK_Z + 0.07]} size={[3.6, 0.38]} rotation={[0, 0, Math.PI / 2]} />
      <CreviceAO position={[1.52, 1.82, BACK_Z + 0.07]} size={[3.6, 0.38]} rotation={[0, 0, -Math.PI / 2]} />
      <CreviceAO position={[0.93, 2.05, BACK_Z + 0.012]} size={[0.46, 0.13]} opacity={0.9} />
      <ContactAO position={[1.37, 0.022, -2.04]} size={[0.46, 0.3]} />

      {/* Back wall + wainscot */}
      <mesh position={[0, 2.5, BACK_Z]} receiveShadow>
        <planeGeometry args={[4.4, 5.2]} />
        <meshStandardMaterial map={wallTex} bumpMap={plasterBump} bumpScale={1.6} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.48, BACK_Z + 0.006]} receiveShadow>
        <planeGeometry args={[4.4, 0.98]} />
        <meshStandardMaterial color={wainscot} roughness={0.92} />
      </mesh>
      <InkBox args={[4.4, 0.07, 0.05]} position={[0, 0.99, BACK_Z + 0.03]} color={woodDark} />
      <InkBox args={[4.4, 0.1, 0.06]} position={[0, 0.05, BACK_Z + 0.03]} color={woodDark} />
      {/* Ceiling beam gives the diorama a top edge */}
      <InkBox args={[4.4, 0.16, 0.18]} position={[0, 3.62, BACK_Z + 0.1]} color={woodDark} />

      {[-1.72, 1.72].map((x, i) => (
        <group key={`side-${i}`}>
          <mesh position={[x, 2.5, 0.2]} rotation={[0, i === 0 ? Math.PI / 2 : -Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[5.2, 5.2]} />
            <meshStandardMaterial map={sideTex} bumpMap={plasterBump} bumpScale={1.6} roughness={0.95} />
          </mesh>
          <InkBox args={[0.05, 5.2, 0.05]} position={[x, 2.5, BACK_Z + 0.01]} color={INK_COLOR} />
        </group>
      ))}

      {/* Side door (left): warm hallway, swinging panel, transom grille */}
      <group position={[-0.98, 0, BACK_Z + 0.02]}>
        <mesh position={[0, 1.03, 0]}>
          <planeGeometry args={[0.66, 2.04]} />
          <meshBasicMaterial color={morning ? "#f3ead6" : "#ffd882"} toneMapped={false} />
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
          <meshBasicMaterial color={morning ? "#e6dfcc" : "#ffcc6e"} toneMapped={false} />
        </mesh>
        {[-0.22, -0.07, 0.08, 0.23].map((x) => (
          <InkBox key={x} args={[0.035, 0.32, 0.03]} position={[x, 2.33, 0.02]} color={woodDark} />
        ))}
        <InkBox args={[0.74, 0.05, 0.05]} position={[0, 2.5, 0.02]} color={woodDark} />
        <Glow position={[0.02, 1.3, 0.3]} size={[1.7, 2.9]} color="#ffb552" opacity={morning ? 0.05 : (isNight ? 0.3 : 0.14) + doorOpen * 0.18} />
        <pointLight position={[0.2, 1.3, 0.55]} color="#ffb052" intensity={morning ? 0.15 : (isNight ? 2.2 : 0.8) * (0.5 + doorOpen)} distance={4.5} decay={2} />
      </group>
      {/* Volumetric amber trapezoid spilling across the tiles */}
      <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[-0.74, 0.014, -1.02]} renderOrder={1}>
        <planeGeometry args={[1.45, 2.55]} />
        <meshBasicMaterial
          map={spillTex}
          transparent
          opacity={morning ? 0 : (isNight ? 0.46 : 0.2) + doorOpen * 0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Moon window with black grille */}
      <group position={[0.1, 2.06, BACK_Z + 0.02]}>
        <mesh>
          <planeGeometry args={[0.96, 1.02]} />
          <meshBasicMaterial color={rainWindow ? "#24406e" : isNight ? "#2f5fb6" : morning ? "#bfe4fb" : "#ffd68a"} toneMapped={false} />
        </mesh>
        {morning && (
          <group>
            {[[-0.24, 0.24, 0.11], [-0.11, 0.21, 0.08], [0.18, -0.06, 0.09], [0.28, -0.08, 0.07]].map(([cx, cy, r], i) => (
              <mesh key={i} position={[cx + Math.sin(t * 0.25) * 0.025, cy, 0.005]}>
                <circleGeometry args={[r, 20]} />
                <meshBasicMaterial color="#ffffff" toneMapped={false} />
              </mesh>
            ))}
            {[[-0.3, -0.34, 0.2], [0.04, -0.4, 0.26], [0.34, -0.36, 0.18]].map(([cx, cy, r], i) => (
              <mesh key={`r-${i}`} position={[cx, cy, 0.006]}>
                <circleGeometry args={[r, 3, Math.PI / 6]} />
                <meshBasicMaterial color={i === 1 ? "#8a9aa6" : "#a7776a"} toneMapped={false} />
              </mesh>
            ))}
          </group>
        )}
        {/* Malam hujan: butir air menempel dan meluncur di kaca */}
        {rainWindow && (
          <group>
            {Array.from({ length: 46 }, (_, i) => {
              const sliding = i % 4 === 0;
              const x = -0.44 + ((i * 0.3713) % 0.88);
              const base = (i * 0.2371) % 0.94;
              const fall = sliding ? (base + t * (0.22 + (i % 5) * 0.05)) % 0.94 : base;
              const y = 0.47 - fall;
              const r = 0.008 + (i % 4) * 0.0035;
              return (
                <group key={`drop-${i}`} position={[x, y, 0.008]}>
                  <mesh scale={[1, sliding ? 1.7 : 1.15, 1]}>
                    <circleGeometry args={[r, 10]} />
                    <meshBasicMaterial color="#bcd8ff" transparent opacity={0.85} toneMapped={false} />
                  </mesh>
                  {sliding && (
                    <mesh position={[0, 0.055, 0]}>
                      <planeGeometry args={[r * 0.7, 0.1]} />
                      <meshBasicMaterial color="#9cc0f2" transparent opacity={0.4} toneMapped={false} />
                    </mesh>
                  )}
                </group>
              );
            })}
          </group>
        )}
        {isNight && !rainWindow && (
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
      <group visible={options?.hideLamp !== true} position={[0.02, 3.12, -0.85]} rotation={[0, 0, Math.sin(t * 0.9) * 0.012]}>
        <InkBox args={[0.02, 0.8, 0.02]} position={[0, 0.44, 0]} color={INK_COLOR} castShadow={false} />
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
        <InkSphere position={[0, -0.11, 0]} radius={0.065} color={morning ? "#cfc9b8" : "#fff0c2"} unlit />
        <Glow position={[0, -0.11, 0.05]} size={0.95} color="#ffd27a" opacity={morning ? 0 : 0.6 * lampDim} />
        <Glow position={[0, -0.11, 0.08]} size={0.34} color="#fff1c6" opacity={morning ? 0 : 0.8 * lampDim} />
        {/* soft fill only: the shadow-casting key sits in this bulb (dioramaLighting) */}
        <pointLight position={[0, -0.3, 0.25]} color="#ffc677" intensity={morning ? 0.1 : (isNight ? 1.5 : 0.8) * lampDim} distance={7} decay={2} />
      </group>
      <LightPoolCone
        lampPosition={[0.02, 3.01, -0.85]}
        color="#ffb75e"
        coneRadius={1.25}
        coneOpacity={morning ? 0 : (isNight ? 0.045 : 0.025) * lampDim}
        floorRadius={1.6}
        floorOpacity={morning ? 0 : (isNight ? 0.42 : 0.16) * lampDim}
      />

      {/* stylized SSS: thin curtain against the moon window, door edge against the hallway */}
      <SssGlow position={[0.46, 2.0, BACK_Z + 0.14]} size={[0.44, 1.3]} color={isNight ? "#8fb4ff" : morning ? "#d6efff" : "#ffd08a"} opacity={0.3} />
      <SssGlow position={[-1.22, 1.15, BACK_Z + 0.5]} size={[0.34, 2.0]} color="#ffb45c" opacity={morning ? 0 : isNight ? 0.34 : 0.16} />

      {/* Desk + radio + coffee can + books */}
      <group position={[0.92, 0, -1.78]}>
        <ContactShadow position={[0, 0.008, 0]} size={[1.25, 0.8]} opacity={0.62} />
        <InkBox args={[0.98, 0.08, 0.58]} position={[0, 0.76, 0]} map={woodTex} bumpMap={woodBump} rim="#ffb45c" />
        <InkBox args={[0.9, 0.14, 0.5]} position={[0, 0.65, 0]} color={woodDark} />
        {[
          [-0.42, -0.22],
          [0.42, -0.22],
          [-0.42, 0.22],
          [0.42, 0.22],
        ].map(([x, z], i) => (
          <InkBox key={i} args={[0.07, 0.72, 0.07]} position={[x, 0.36, z]} color={woodDark} />
        ))}
        <InkCylinder args={[0.055, 0.048, 0.15, 12]} position={[-0.34, 0.88, 0.1]} color="#b0683c" rim="#ffc46a" />
        <InkCylinder args={[0.056, 0.056, 0.02, 12]} position={[-0.34, 0.965, 0.1]} color="#d4dce6" />
        <InkBox args={[0.26, 0.05, 0.2]} position={[0.3, 0.825, 0.04]} rotation={[0, -0.18, 0]} color="#3f6c9e" />
        <InkBox args={[0.22, 0.036, 0.17]} position={[0.3, 0.87, 0.04]} rotation={[0, 0.08, 0]} color="#efe4d0" />
        {radioOnDesk && (
          <RadioTua3D
            position={[-0.06, 0.8 + (RADIO_TUA.worldWidth / RADIO_TUA.aspect) / 2, 0.02]}
            rotation={[0, -0.14, 0]}
            lit={radioGlowOn}
          />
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

      {options?.dressing === "rich" && <RoomDressing night={isNight} dust={options.noDust !== true} />}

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
