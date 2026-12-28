import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Glow, InkBox } from "../sets/cartoonPrimitives";
import { drawRadioTua, RADIO_TUA, type RadioView } from "./radioTua";

function faceTexture(view: RadioView, lit: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 620;
  c.height = 400;
  const ctx = c.getContext("2d");
  if (ctx) {
    drawRadioTua(ctx, { x: 310, y: 200, width: 616, view, line: 14, lit, attachments: false, needle: false });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** The canonical radio as a 3D set prop: same size and layout as the carried one */
export const RadioTua3D: React.FC<{
  /** Centre of the radio body */
  position: [number, number, number];
  rotation?: [number, number, number];
  lit?: boolean;
}> = ({ position, rotation, lit = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const W = RADIO_TUA.worldWidth;
  const u = W / RADIO_TUA.unitsW;
  const H = RADIO_TUA.unitsH * u;
  const D = RADIO_TUA.unitsD * u;
  /** radio units (origin top-left of the face) -> local world */
  const at = (ux: number, uy: number, z = D / 2 + 0.003): [number, number, number] => [
    (ux - RADIO_TUA.unitsW / 2) * u,
    (RADIO_TUA.unitsH / 2 - uy) * u,
    z,
  ];

  const front = useMemo(() => faceTexture("front", lit), [lit]);
  const back = useMemo(() => faceTexture("back", lit), [lit]);
  useEffect(() => () => front.dispose(), [front]);
  useEffect(() => () => back.dispose(), [back]);

  const { handle, antenna, dial } = RADIO_TUA;
  const antDx = (antenna.x1 - antenna.x0) * u;
  const antDy = (antenna.y0 - antenna.y1) * u;
  const antLen = Math.hypot(antDx, antDy);
  const needleX = dial.x + dial.w / 2 + 8 + Math.sin(t * 2.2) * 9;
  const pulse = 0.92 + Math.sin(t * 3.1) * 0.12;

  return (
    <group position={position} rotation={rotation}>
      <InkBox args={[W, H, D]} color="#8a5334" rim="#ffb45c" />
      <mesh position={at(RADIO_TUA.unitsW / 2, RADIO_TUA.unitsH / 2)}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={front} transparent toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, -D / 2 - 0.003]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial map={back} transparent toneMapped={false} />
      </mesh>
      {lit && (
        <mesh position={at(needleX, (dial.needleTop + dial.needleBottom) / 2, D / 2 + 0.006)}>
          <planeGeometry args={[2.8 * u, (dial.needleBottom - dial.needleTop) * u]} />
          <meshBasicMaterial color="#d92b24" toneMapped={false} />
        </mesh>
      )}
      {[handle.x0 + 2, handle.x1 - 2].map((hx) => (
        <InkBox
          key={hx}
          args={[handle.thick * u, handle.rise * u, handle.thick * u]}
          position={at(hx, -handle.rise / 2, 0)}
          color="#5f3420"
          edgeWidth={1.2}
        />
      ))}
      <InkBox
        args={[(handle.x1 - handle.x0 + handle.thick) * u, handle.thick * u, handle.thick * u]}
        position={at((handle.x0 + handle.x1) / 2, -handle.rise, 0)}
        color="#5f3420"
        edgeWidth={1.2}
      />
      <InkBox
        args={[5 * u, antLen, 5 * u]}
        position={at((antenna.x0 + antenna.x1) / 2, (antenna.y0 + antenna.y1) / 2, -D / 4)}
        rotation={[0, 0, -Math.atan2(antDx, antDy)]}
        color="#d9e2ee"
        edgeWidth={0.9}
      />
      {lit && (
        <>
          <Glow position={at(dial.x + dial.w / 2, dial.y + dial.h / 2, D / 2 + 0.06)} size={W * 2} color="#ffa23a" opacity={0.5 * pulse} />
          <pointLight position={[0.1, 0.1, D + 0.24]} color="#ffa43d" intensity={1.6 * pulse} distance={2.8} decay={2} />
        </>
      )}
    </group>
  );
};
