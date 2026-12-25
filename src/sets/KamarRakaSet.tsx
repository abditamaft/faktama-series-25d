import React, { useEffect, useMemo } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { createSharpCracksTexture } from "../engine/ReflectiveFloor";
import {
  ContactShadow,
  INK_COLOR,
  InkBox,
  InkCylinder,
  LightPoolCone,
} from "./cartoonPrimitives";
import {
  calendarTexture,
  diamondTileTexture,
  doorSpillTexture,
  moonGridTexture,
  wallClockTexture,
  wallPlasterTexture,
  woodPlankTexture,
} from "./cartoonTextures";
import type { SetProps } from "./types";

/**
 * KamarRakaSet — 3D Cartoon Diorama interior matching `reference/frames/`:
 * - Classic orange-cream diamond ceramic floor tiles (stays visible under cracks & gobo!)
 * - Gradient plaster walls with crisp zigzag vector cracks & `#1b161e` ink outlines
 * - Warm volumetric amber trapezoid door spill (side doorway + transom grille)
 * - Hanging lamp with warm LightPoolCone spotlighting the diamond tiles
 * - Slanted blue window lattice gobo clearly legible on floor & back wall
 * - Right-wall calendar ("24 DES 2026") clear of ghost Naya + high wall clock (22:14)
 * - Desk + glowing vintage amber radio + cold coffee can + notebooks + folding chair + broom
 * - Optional razor-sharp ice-white (#d8efff) glass cracks via `crackStartFrame`
 */
export const KamarRakaSet: React.FC<SetProps> = ({
  mood,
  durationInFrames,
  options,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const isNight = mood.id === "midnight_teal";
  const radioGlowOn = options?.radioOn !== false;
  const radioPulse = radioGlowOn ? 0.92 + Math.sin(t * 3.1) * 0.12 : 0.12;

  const hasCrack = typeof options?.crackStartFrame === "number";
  const crackStartFrame = hasCrack ? (options?.crackStartFrame as number) : 999999;
  const crackExpandFrames =
    typeof options?.crackExpandFrames === "number"
      ? (options.crackExpandFrames as number)
      : Math.max(24, durationInFrames - crackStartFrame);
  const crackProgress =
    !hasCrack || frame < crackStartFrame
      ? 0
      : interpolate(
          frame,
          [crackStartFrame, crackStartFrame + Math.max(1, crackExpandFrames)],
          [0.24, 1.0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          }
        );

  const floorTex = useMemo(() => diamondTileTexture(isNight, 5, 5), [isNight]);
  const wallBackTex = useMemo(
    () =>
      isNight
        ? wallPlasterTexture("#1a2642", "#0f172b", "#090d18", 1)
        : wallPlasterTexture("#e4c78a", "#c99f62", "#594836", 1),
    [isNight]
  );
  const wallSideTex = useMemo(
    () =>
      isNight
        ? wallPlasterTexture("#162038", "#0d1324", "#090d18", 2)
        : wallPlasterTexture("#d6b67c", "#bc9056", "#594836", 2),
    [isNight]
  );
  const woodTex = useMemo(
    () => woodPlankTexture(isNight ? "#4f372d" : "#8f5b35", INK_COLOR, 1, 1),
    [isNight]
  );
  const moonTex = useMemo(
    () => moonGridTexture(isNight ? "#8cc4ff" : "#ffd68c"),
    [isNight]
  );
  const spillTex = useMemo(() => doorSpillTexture(), []);
  const calTex = useMemo(() => calendarTexture(), []);
  const clockTex = useMemo(() => wallClockTexture(), []);

  const crackTex = useMemo(() => {
    if (!hasCrack) return null;
    const tex = new THREE.CanvasTexture(
      createSharpCracksTexture("#e8f6ff", "#8cd0ff")
    );
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }, [hasCrack]);

  useEffect(() => () => crackTex?.dispose(), [crackTex]);

  const wainscotCol = isNight ? "#122138" : "#4b7b56";
  const woodDark = isNight ? "#33221d" : "#613d24";

  return (
    <group>
      {/* Diamond ceramic tile floor (always visible under light pool, gobo, and cracks!) */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, -0.6]}
        receiveShadow
      >
        <planeGeometry args={[8.5, 8.5]} />
        <meshStandardMaterial
          map={floorTex}
          color={isNight ? "#8ea4c9" : "#ffffff"}
          roughness={0.72}
          metalness={0.08}
        />
      </mesh>

      {/* Back plaster wall with subtle vector zigzag cracks */}
      <mesh position={[0, 2.35, -2.5]} receiveShadow>
        <planeGeometry args={[7.2, 4.9]} />
        <meshStandardMaterial map={wallBackTex} roughness={0.94} />
      </mesh>
      {/* Lower wainscot dado band + ink trim */}
      <mesh position={[0, 0.56, -2.49]} receiveShadow>
        <planeGeometry args={[7.2, 1.12]} />
        <meshStandardMaterial color={wainscotCol} roughness={0.92} />
      </mesh>
      <InkBox args={[7.2, 0.08, 0.06]} position={[0, 1.14, -2.47]} color={woodDark} />

      {/* Left & right narrow side walls */}
      <mesh position={[-2.45, 2.35, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[6.4, 4.9]} />
        <meshStandardMaterial map={wallSideTex} roughness={0.94} />
      </mesh>
      <mesh position={[2.45, 2.35, -0.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[6.4, 4.9]} />
        <meshStandardMaterial map={wallSideTex} roughness={0.94} />
      </mesh>
      {/* Side corner ink edge verticals for crisp diorama framing */}
      <InkBox args={[0.06, 4.9, 0.06]} position={[-2.44, 2.35, -2.48]} color={INK_COLOR} />
      <InkBox args={[0.06, 4.9, 0.06]} position={[2.44, 2.35, -2.48]} color={INK_COLOR} />

      {/* Grilled window (kisi) on upper back wall */}
      <group position={[0.45, 2.22, -2.44]}>
        <mesh>
          <planeGeometry args={[1.68, 1.38]} />
          <meshBasicMaterial color={isNight ? "#2a56a8" : "#ffd68a"} />
        </mesh>
        {/* Outer wood window frame */}
        <InkBox args={[1.82, 0.09, 0.08]} position={[0, 0.72, 0.02]} color={woodDark} />
        <InkBox args={[1.82, 0.09, 0.08]} position={[0, -0.72, 0.02]} color={woodDark} />
        <InkBox args={[0.09, 1.52, 0.08]} position={[-0.86, 0, 0.02]} color={woodDark} />
        <InkBox args={[0.09, 1.52, 0.08]} position={[0.86, 0, 0.02]} color={woodDark} />
        {/* Grille bars */}
        {[-0.28, 0.28].map((gx, i) => (
          <InkBox
            key={`gv-${i}`}
            args={[0.045, 1.4, 0.05]}
            position={[gx, 0, 0.03]}
            color={INK_COLOR}
          />
        ))}
        <InkBox args={[1.68, 0.045, 0.05]} position={[0, 0.02, 0.03]} color={INK_COLOR} />
        {/* Simple curtain edge */}
        <InkBox
          args={[0.24, 1.52, 0.06]}
          position={[0.74, -0.05, 0.06]}
          color={isNight ? "#28395e" : "#e8d2b0"}
        />
      </group>

      {/* Slanted blue window lattice gobo clearly cast on floor & back wall (survives zoom!) */}
      <mesh rotation={[-Math.PI / 2, 0, -0.22]} position={[0.15, 0.015, 0.25]} renderOrder={1}>
        <planeGeometry args={[2.15, 1.85]} />
        <meshBasicMaterial
          map={moonTex}
          transparent
          opacity={isNight ? 0.56 : 0.42}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[-0.85, 1.98, -2.47]} rotation={[0, 0, -0.1]}>
        <planeGeometry args={[1.18, 0.96]} />
        <meshBasicMaterial
          map={moonTex}
          transparent
          opacity={isNight ? 0.22 : 0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* High wall clock (22:14) — safely above head height */}
      <mesh position={[-0.88, 2.74, -2.44]}>
        <circleGeometry args={[0.25, 24]} />
        <meshBasicMaterial map={clockTex} />
      </mesh>

      {/* Torn Indonesian wall calendar ("24 DES 2026") on RIGHT wall clear of ghost Naya */}
      <group position={[1.76, 2.28, -2.44]}>
        <InkBox args={[0.48, 0.6, 0.03]} color="#f4ebd8" edgeWidth={1.6} />
        <mesh position={[0, 0, 0.018]}>
          <planeGeometry args={[0.46, 0.58]} />
          <meshBasicMaterial map={calTex} />
        </mesh>
      </group>

      {/* Light switch & wall power outlet + 1-line cable */}
      <group position={[-1.72, 1.48, -2.44]}>
        <InkBox args={[0.14, 0.2, 0.03]} color="#e0dad0" />
        <InkBox args={[0.05, 0.08, 0.025]} position={[0, 0.01, 0.02]} color="#bdb6aa" />
      </group>
      <group position={[-1.08, 0.64, -2.44]}>
        <InkBox args={[0.18, 0.14, 0.03]} color="#dad4c8" />
        <InkBox
          args={[0.025, 0.58, 0.02]}
          position={[0.05, -0.32, 0.015]}
          rotation={[0, 0, -0.14]}
          color={INK_COLOR}
        />
      </group>

      {/* Hanging ceiling bulb + dramatic warm spotlight cone hitting diamond floor tiles */}
      <group position={[-0.12, 3.22, -0.55]}>
        <InkBox args={[0.025, 0.72, 0.025]} position={[0, 0.36, 0]} color={INK_COLOR} />
        <mesh>
          <coneGeometry args={[0.36, 0.16, 14]} />
          <meshStandardMaterial color="#252c36" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.09, 0]}>
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshBasicMaterial color={isNight ? "#ffe5a8" : "#fff1c6"} />
        </mesh>
        <pointLight
          position={[0, -0.25, 0]}
          color={isNight ? "#ffd08a" : "#ffe6ad"}
          intensity={isNight ? 2.6 : 2.0}
          distance={7}
          decay={2}
        />
      </group>
      <LightPoolCone
        lampPosition={[-0.12, 3.12, -0.55]}
        color="#ffca72"
        coneRadius={1.95}
        coneOpacity={isNight ? 0.12 : 0.06}
        floorRadius={2.55}
        floorOpacity={isNight ? 0.44 : 0.22}
      />

      {/* Side doorway frame + transom grille + bright volumetric amber trapezoid spill */}
      <group position={[-2.38, 0, -0.35]}>
        {/* Outlined doorway casing & transom slots */}
        <InkBox args={[0.08, 2.35, 0.85]} position={[0, 1.18, 0]} color={woodDark} />
        {/* Bright warm hallway door opening */}
        <mesh position={[0.045, 1.15, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.62, 2.22]} />
          <meshBasicMaterial color="#ffd478" />
        </mesh>
        {/* Floor trapezoidal volumetric amber light spill */}
        <mesh
          position={[1.38, 0.018, 0.08]}
          rotation={[-Math.PI / 2, 0, -0.14]}
          renderOrder={1}
        >
          <planeGeometry args={[2.8, 1.85]} />
          <meshBasicMaterial
            map={spillTex}
            transparent
            opacity={isNight ? 0.86 : 0.46}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Subtle vertical light veil */}
        <mesh position={[1.05, 1.05, 0.08]} rotation={[0, 0.04, 0]}>
          <planeGeometry args={[2.1, 2.15]} />
          <meshBasicMaterial
            map={spillTex}
            transparent
            opacity={isNight ? 0.28 : 0.1}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        <pointLight
          position={[0.4, 1.25, 0]}
          color="#ffba52"
          intensity={isNight ? 3.8 : 1.5}
          distance={5.5}
          decay={2}
        />
      </group>

      {/* Wooden desk + vintage amber radio + cold coffee can + stacked books/papers */}
      <group position={[-1.08, 0, -1.68]}>
        <ContactShadow position={[0, 0.008, 0]} size={[1.65, 0.88]} opacity={0.58} />
        <InkBox args={[1.38, 0.08, 0.68]} position={[0, 0.86, 0]} map={woodTex} castShadow />
        {[
          [-0.6, 0.42, -0.25],
          [0.6, 0.42, -0.25],
          [-0.6, 0.42, 0.25],
          [0.6, 0.42, 0.25],
        ].map(([lx, ly, lz], i) => (
          <InkBox key={`dl-${i}`} args={[0.075, 0.84, 0.075]} position={[lx, ly, lz]} color={woodDark} />
        ))}

        {/* Cold coffee can / es kopi cup */}
        <group position={[-0.44, 0.98, 0.1]}>
          <InkCylinder args={[0.06, 0.052, 0.16, 12]} color="#8b5a3c" />
          <InkCylinder args={[0.058, 0.058, 0.018, 12]} position={[0, 0.085, 0]} color="#d4dce6" />
        </group>

        {/* Outlined notebooks / papers */}
        <InkBox args={[0.28, 0.05, 0.2]} position={[0.46, 0.925, -0.06]} rotation={[0, -0.18, 0]} color="#42618c" />
        <InkBox args={[0.24, 0.036, 0.18]} position={[0.44, 0.968, -0.05]} rotation={[0, 0.08, 0]} color="#efe4d0" />

        {/* Vintage portable amber radio */}
        <group position={[0.04, 1.06, 0.02]} rotation={[0, 0.2, 0]}>
          <InkBox args={[0.48, 0.3, 0.22]} color="#7a4c32" castShadow />
          {/* Glowing amber dial panel */}
          <mesh position={[0.1, 0.05, 0.114]}>
            <planeGeometry args={[0.17, 0.1]} />
            <meshBasicMaterial color={radioGlowOn ? "#ffc45a" : "#443a32"} />
          </mesh>
          <mesh position={[0.1 + Math.sin(t * 2.2) * 0.04, 0.05, 0.118]}>
            <planeGeometry args={[0.012, 0.084]} />
            <meshBasicMaterial color="#c93028" />
          </mesh>
          {radioGlowOn && (
            <mesh position={[0.1, 0.05, 0.125]}>
              <circleGeometry args={[0.32, 16]} />
              <meshBasicMaterial
                color="#ffa23a"
                transparent
                opacity={0.32 * radioPulse}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          )}
          {/* Antenna */}
          <InkBox
            args={[0.014, 0.42, 0.014]}
            position={[0.14, 0.34, -0.05]}
            rotation={[0, 0, -0.22]}
            color="#c4ceda"
          />
          <pointLight
            position={[0.1, 0.12, 0.34]}
            color="#ffa43d"
            intensity={radioGlowOn ? 2.6 * radioPulse : 0}
            distance={3.5}
            decay={2}
          />
        </group>
      </group>

      {/* Corner folding chair (outlined) + classic broom */}
      <group position={[1.45, 0, -1.78]} rotation={[0, -0.45, 0]}>
        <ContactShadow position={[0, 0.008, 0]} size={[0.68, 0.56]} opacity={0.5} />
        <InkBox args={[0.46, 0.05, 0.42]} position={[0, 0.46, 0]} color="#4a5f78" />
        <InkBox
          args={[0.46, 0.34, 0.04]}
          position={[0, 0.78, -0.17]}
          rotation={[0.14, 0, 0]}
          color="#4a5f78"
        />
        {[-0.19, 0.19].map((cx, i) => (
          <InkBox key={`fc-${i}`} args={[0.04, 0.48, 0.36]} position={[cx, 0.23, 0]} color="#252c36" />
        ))}
      </group>
      <group position={[2.02, 0, -1.96]} rotation={[0, 0, -0.16]}>
        <InkCylinder args={[0.018, 0.018, 1.32, 8]} position={[0, 0.66, 0]} color="#a67a4e" />
        <mesh position={[0, 0.12, 0]}>
          <coneGeometry args={[0.14, 0.26, 8]} />
          <meshStandardMaterial color="#342a26" roughness={0.95} />
        </mesh>
      </group>

      {/* Razor-sharp ice-white glass cracks (#d8efff) layered OVER diamond ceramic floor! */}
      {hasCrack && crackTex && crackProgress > 0.001 && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.022, 0.05]}
          scale={[Math.max(0.18, crackProgress), Math.max(0.18, crackProgress), 1]}
          renderOrder={3}
        >
          <planeGeometry args={[5.4, 5.4]} />
          <meshBasicMaterial
            map={crackTex}
            transparent
            opacity={Math.min(1, crackProgress * 1.4)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
      {crackProgress > 0.01 && (
        <pointLight
          position={[0, 0.38, 0.45]}
          color="#d4f0ff"
          intensity={3.2 * crackProgress}
          distance={5.5}
          decay={2}
        />
      )}
    </group>
  );
};
