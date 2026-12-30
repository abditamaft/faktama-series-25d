import React, { useEffect, useMemo } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { drawRadioTua, RADIO_TUA } from "../props/radioTua";
import { INK_COLOR } from "./cartoonPrimitives";
import { rustedSignTexture, softBokehTexture } from "./cartoonTextures";
import type { SetProps } from "./types";
import { Eps02Insert, EPS02_INSERTS } from "./Eps02Inserts";
import { STAGES } from "./lookdev/stages";

type InsertType =
  | "radio_closeup"
  | "portable_radio"
  | "sign_jalur3"
  | "phone_2026"
  | "teacup_steam";

/**
 * All inserts are authored in 1080x1920 screen space. The camera for inserts is
 * from [0,1.05,4.05] → lookAt [0,1.05,0] at fov 38, so 1 canvas px = WPP units.
 * Keep important art inside x 90..990 and y 200..1500 (dolly + subtitle safe).
 */
const WPP = (2 * 4.05 * Math.tan((19 * Math.PI) / 180) * 1.03) / 1920;
const EYE_Y = 1.05;

const toWorld = (x: number, y: number, z = 0): [number, number, number] => [
  (x - 540) * WPP,
  EYE_Y + (960 - y) * WPP,
  z,
];

export function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** A canvas layer placed by its screen rectangle */
export const Layer: React.FC<{
  map: THREE.Texture;
  x: number;
  y: number;
  w: number;
  h: number;
  z?: number;
  opacity?: number;
  rotation?: number;
  additive?: boolean;
  order?: number;
}> = ({ map, x, y, w, h, z = 0, opacity = 1, rotation = 0, additive = false, order = 0 }) => (
  <mesh position={toWorld(x + w / 2, y + h / 2, z)} rotation={[0, 0, rotation]} renderOrder={order}>
    <planeGeometry args={[w * WPP, h * WPP]} />
    <meshBasicMaterial
      map={map}
      transparent
      opacity={opacity}
      blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
      depthWrite={false}
      toneMapped={false}
      fog={false}
    />
  </mesh>
);

type Ctx = CanvasRenderingContext2D;

export function ink(ctx: Ctx, fill: string | CanvasGradient, width = 12): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, width = 12): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ink(ctx, fill, width);
}

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, width = 12): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ink(ctx, fill, width);
}

export function vertical(ctx: Ctx, stops: [number, string][], y0 = 0, y1 = 1920): CanvasGradient {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

function woodTable(ctx: Ctx, top: number, base: string): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, top, 1080, 1920 - top);
  ctx.fillStyle = INK_COLOR;
  ctx.fillRect(0, top - 8, 1080, 14);
  for (let i = 0, y = top + 120; y < 1920; i++, y += 150) {
    ctx.fillRect(0, y, 1080, 9);
    ctx.fillRect(150 + ((i * 397) % 780), y - 150, 8, 150);
  }
  ctx.strokeStyle = "rgba(40,20,12,0.3)";
  ctx.lineWidth = 6;
  for (let y = top + 60; y < 1920; y += 150) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(300, y - 26, 700, y + 30, 1080, y - 6);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- teacups

function drawTeacupScene(ctx: Ctx): void {
  ctx.fillStyle = vertical(ctx, [[0, "#5d3a63"], [0.3, "#c2737a"], [0.52, "#f4a96c"], [0.62, "#fde0a6"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  const sun = ctx.createRadialGradient(780, 700, 60, 780, 700, 330);
  sun.addColorStop(0, "rgba(255,242,204,0.95)");
  sun.addColorStop(0.28, "rgba(255,222,150,0.55)");
  sun.addColorStop(1, "rgba(255,200,130,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 1080, 1100);
  // Layered hills + railing
  const hill = (y: number, fill: string, a: number, b: number) => {
    ctx.beginPath();
    ctx.moveTo(-40, 1100);
    ctx.lineTo(-40, y);
    ctx.quadraticCurveTo(260, y - a, 560, y + 20);
    ctx.quadraticCurveTo(840, y - b, 1120, y - 30);
    ctx.lineTo(1120, 1100);
    ctx.closePath();
    ink(ctx, fill, 8);
  };
  hill(830, "#a86678", 200, 130);
  hill(930, "#7d4a62", 90, 170);
  for (let x = 40; x < 1080; x += 208) box(ctx, x, 800, 44, 280, 8, "#7d4a2a", 9);
  box(ctx, -20, 840, 1120, 46, 12, "#94582f", 9);
  woodTable(ctx, 1060, "#a5683c");
}

function drawCup(ctx: Ctx, cx: number, cy: number, body: string, band: string, side: 1 | -1): void {
  ctx.fillStyle = "rgba(30,14,10,0.4)";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 34, 236, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  oval(ctx, cx, cy, 225, 62, "#fbf0dc", 13);
  oval(ctx, cx, cy - 8, 150, 36, "#ead9bd", 8);
  // Handle
  ctx.lineCap = "round";
  for (const [color, width] of [[INK_COLOR, 56], [body, 30]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx + side * 150, cy - 138, 62, side > 0 ? -Math.PI * 0.55 : Math.PI * 0.45, side > 0 ? Math.PI * 0.55 : Math.PI * 1.55);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 156, cy - 236);
  ctx.lineTo(cx + 156, cy - 236);
  ctx.bezierCurveTo(cx + 156, cy - 86, cx + 108, cy - 14, cx, cy - 14);
  ctx.bezierCurveTo(cx - 108, cy - 14, cx - 156, cy - 86, cx - 156, cy - 236);
  ctx.closePath();
  ink(ctx, body, 13);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = band;
  ctx.fillRect(cx - 170, cy - 156, 340, 52);
  ctx.fillStyle = "rgba(120,60,30,0.16)";
  ctx.fillRect(cx + 60, cy - 240, 110, 240);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillRect(cx - 118, cy - 222, 28, 160);
  ctx.restore();
  ctx.stroke();
  oval(ctx, cx, cy - 236, 156, 40, "#fbf0dc", 13);
  oval(ctx, cx, cy - 232, 132, 29, "#c06a2c", 6);
  ctx.fillStyle = "rgba(255,214,150,0.7)";
  ctx.beginPath();
  ctx.ellipse(cx - 44, cy - 236, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

const TEA_CUPS: [number, number, string, string, 1 | -1][] = [
  [312, 1260, "#f2e3c9", "#7fa08c", -1],
  [762, 1356, "#f6d9bd", "#cf7b4e", 1],
];

// ---------------------------------------------------------------- radio

/** Placement of the canonical radio in the desk close-up (screen px) */
const CLOSEUP = { x: 510, y: 1085, width: 760 } as const;
/** Placement of the same radio held in the rain */
const HELD = { x: 535, y: 1040, width: 620 } as const;

/** radio units -> screen px for a given placement */
function radioPoint(at: { x: number; y: number; width: number }, ux: number, uy: number): [number, number] {
  const k = at.width / RADIO_TUA.unitsW;
  return [at.x - at.width / 2 + ux * k, at.y - (RADIO_TUA.unitsH * k) / 2 + uy * k];
}

function drawRadioScene(ctx: Ctx): void {
  ctx.fillStyle = vertical(ctx, [[0, "#0c1730"], [0.6, "#1c2b4e"], [1, "#2a1c1c"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  // Window grille in the background
  box(ctx, 90, 470, 330, 330, 6, "#264f96", 14);
  for (const x of [200, 310]) box(ctx, x - 6, 470, 12, 330, 2, INK_COLOR, 2);
  box(ctx, 90, 629, 330, 12, 2, INK_COLOR, 2);
  woodTable(ctx, 1320, "#6d4129");
  ctx.fillStyle = "rgba(6,4,10,0.55)";
  ctx.beginPath();
  ctx.ellipse(CLOSEUP.x, 1334, 420, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  drawRadioTua(ctx, { ...CLOSEUP, line: 15, needle: false });
}

// ---------------------------------------------------------------- portable radio

function drawRainNight(ctx: Ctx): void {
  ctx.fillStyle = vertical(ctx, [[0, "#081028"], [0.6, "#152a54"], [1, "#0a1020"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  for (const [x, y, r, color] of [
    [150, 430, 150, "rgba(255,190,96,0.3)"],
    [930, 620, 180, "rgba(100,160,255,0.28)"],
    [190, 1430, 130, "rgba(100,160,255,0.22)"],
    [900, 1500, 110, "rgba(255,190,96,0.22)"],
  ] as const) {
    const g = ctx.createRadialGradient(x, y, 8, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function drawPortableRadioArt(ctx: Ctx): void {
  const { handle } = RADIO_TUA;
  const left = radioPoint(HELD, handle.x0 - 2, 4);
  const right = radioPoint(HELD, handle.x1 + 2, 4);
  const grip = radioPoint(HELD, (handle.x0 + handle.x1) / 2, -handle.rise);

  // Strap ends hang down from the handle and follow gravity
  for (const [from, c1, c2, to] of [
    [left, [left[0] - 190, left[1] + 40], [60, 1260], [250, 1990]],
    [right, [right[0] + 200, right[1] + 60], [1030, 1300], [830, 1990]],
  ] as [number[], number[], number[], number[]][]) {
    for (const [color, width] of [[INK_COLOR, 62], ["#a86a35", 36]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(from[0], from[1]);
      ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], to[0], to[1]);
      ctx.stroke();
    }
  }

  drawRadioTua(ctx, { ...HELD, line: 15, needle: false });

  // One hand gripping the top handle, arm coming down from the upper right
  ctx.beginPath();
  ctx.moveTo(grip[0] + 50, grip[1] - 120);
  ctx.quadraticCurveTo(860, grip[1] - 250, 1140, grip[1] - 330);
  ctx.lineTo(1140, grip[1] - 110);
  ctx.quadraticCurveTo(900, grip[1] - 80, grip[0] + 110, grip[1] - 20);
  ctx.closePath();
  ink(ctx, "#48544a", 16);
  box(ctx, grip[0] - 105, grip[1] - 122, 225, 128, 58, "#ecc4a7", 14);
  for (let i = 0; i < 4; i++) box(ctx, grip[0] - 104 + i * 54, grip[1] - 46, 52, 86, 26, "#ecc4a7", 12);
  box(ctx, grip[0] - 138, grip[1] - 76, 56, 98, 28, "#e3b696", 12);
}

// ---------------------------------------------------------------- phone

function drawPhoneBody(ctx: Ctx): void {
  // Sleeve + palm behind the phone
  ctx.beginPath();
  ctx.moveTo(330, 1960);
  ctx.lineTo(420, 1500);
  ctx.lineTo(760, 1500);
  ctx.lineTo(900, 1960);
  ctx.closePath();
  ink(ctx, "#48544a", 16);
  box(ctx, 300, 1180, 560, 400, 150, "#ecc4a7", 14);
  for (let i = 0; i < 4; i++) box(ctx, 180, 760 + i * 130, 150, 100, 50, "#e3b696", 13);
  box(ctx, 250, 260, 580, 1190, 80, "#171b27", 18);
  box(ctx, 284, 300, 512, 1110, 46, vertical(ctx, [[0, "#0d1d42"], [0.55, "#214680"], [1, "#0b1530"]], 300, 1410), 6);
  box(ctx, 470, 320, 140, 36, 18, "#05070d", 3);
  // Status bar: 4G bars + battery
  ctx.fillStyle = "#e9f2ff";
  for (let i = 0; i < 4; i++) ctx.fillRect(646 + i * 13, 344 - i * 6, 8, 10 + i * 6);
  ctx.font = "800 24px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("4G", 700, 353);
  ctx.strokeStyle = "#e9f2ff";
  ctx.lineWidth = 4;
  ctx.strokeRect(736, 332, 40, 22);
  ctx.fillRect(778, 338, 5, 10);
  ctx.fillRect(740, 336, 12, 14);
  // Thumb resting over the right edge
  box(ctx, 752, 1010, 170, 230, 82, "#ecc4a7", 14);
}

function drawClock(ctx: Ctx, colon: boolean): void {
  ctx.fillStyle = "#f4f8ff";
  ctx.font = "900 150px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("22", 214, 150);
  ctx.textAlign = "left";
  ctx.fillText("14", 266, 150);
  ctx.globalAlpha = colon ? 1 : 0.18;
  ctx.textAlign = "center";
  ctx.fillText(":", 240, 138);
}

function drawDate(ctx: Ctx, highlight: boolean): void {
  if (highlight) {
    ctx.beginPath();
    ctx.roundRect(14, 8, 452, 68, 34);
    ctx.fillStyle = "#ffd36a";
    ctx.fill();
  }
  ctx.fillStyle = highlight ? "#1b161e" : "#b8dcff";
  ctx.font = "800 40px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("24 DESEMBER 2026", 240, 56, 440);
}

function drawNotification(ctx: Ctx): void {
  box(ctx, 8, 8, 464, 230, 40, "#f6f8ff", 8);
  oval(ctx, 66, 76, 24, 24, "#e0493a", 6);
  ctx.fillStyle = "#525866";
  ctx.font = "700 26px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Info Stasiun · sekarang", 106, 86, 340);
  ctx.fillStyle = "#1b161e";
  ctx.font = "900 40px system-ui, sans-serif";
  ctx.fillText("Jalur 3 — Tidak Aktif", 36, 154, 410);
  ctx.fillStyle = "#525866";
  ctx.font = "600 30px system-ui, sans-serif";
  ctx.fillText("Ditutup sejak 2023", 36, 204, 410);
}

/**
 * DiegeticInsertSet — flat, thick-outlined macro inserts with live layers:
 * steam, radio needle + glow, sign drips, living phone screen, radio waves.
 */
export const DiegeticInsertSet: React.FC<SetProps> = (props) => {
  const type = String(props.options?.insertType);
  // lookdev "unified3d": cutaway dirender sebagai panggung 3D, bukan kanvas datar
  const Stage = props.options?.stage === "3d" ? STAGES[type] : undefined;
  if (Stage) return <Stage {...props} />;
  return (EPS02_INSERTS as readonly string[]).includes(type) ? (
    <Eps02Insert options={props.options as Record<string, unknown>} />
  ) : (
    <ClassicInsert {...props} />
  );
};

const ClassicInsert: React.FC<SetProps> = ({ options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const insertType = (
    ["radio_closeup", "portable_radio", "sign_jalur3", "phone_2026", "teacup_steam"].includes(
      String(options?.insertType)
    )
      ? options?.insertType
      : "radio_closeup"
  ) as InsertType;

  const textures = useMemo(() => {
    const full = (draw: (ctx: Ctx) => void) => makeCanvasTex(1080, 1920, draw);
    switch (insertType) {
      case "teacup_steam":
        return {
          bg: full(drawTeacupScene),
          cups: full((ctx) => TEA_CUPS.forEach((c) => drawCup(ctx, ...c))),
        };
      case "radio_closeup":
        return { bg: full(drawRadioScene) };
      case "portable_radio":
        return { bg: full(drawRainNight), art: full(drawPortableRadioArt) };
      case "phone_2026":
        return {
          bg: full(drawRainNight),
          art: full(drawPhoneBody),
          clockOn: makeCanvasTex(480, 180, (ctx) => drawClock(ctx, true)),
          clockOff: makeCanvasTex(480, 180, (ctx) => drawClock(ctx, false)),
          date: makeCanvasTex(480, 84, (ctx) => drawDate(ctx, false)),
          dateHot: makeCanvasTex(480, 84, (ctx) => drawDate(ctx, true)),
          note: makeCanvasTex(480, 246, drawNotification),
        };
      default:
        return { bg: full(drawRainNight) };
    }
  }, [insertType]) as unknown as Record<string, THREE.CanvasTexture>;

  useEffect(() => () => Object.values(textures).forEach((tex) => tex.dispose()), [textures]);

  const puff = softBokehTexture("#fff6ea");
  const drop = softBokehTexture("#cfe6ff");
  const background = <Layer map={textures.bg} x={0} y={0} w={1080} h={1920} />;

  if (insertType === "teacup_steam") {
    return (
      <group>
        {background}
        <Layer map={textures.cups} x={0} y={0} w={1080} h={1920} z={0.01} order={1} />
        {TEA_CUPS.map(([cx, cy], ci) =>
          Array.from({ length: 7 }, (_, i) => {
            const life = (t * 0.42 + i / 7 + ci * 0.31) % 1;
            const x = cx + Math.sin(life * 7 + i + ci) * (26 + life * 46);
            const y = cy - 270 - life * 430;
            const size = 90 + life * 150;
            return (
              <Layer
                key={`${ci}-${i}`}
                map={puff}
                x={x - size / 2}
                y={y - size * 0.7}
                w={size}
                h={size * 1.4}
                z={0.02}
                opacity={Math.sin(life * Math.PI) * 0.55}
                order={2}
              />
            );
          })
        )}
      </group>
    );
  }

  if (insertType === "radio_closeup") {
    const dead = options?.radioDead === true;
    const igniteAt = typeof options?.igniteFrame === "number" ? (options.igniteFrame as number) : 6;
    const ignite = dead
      ? 0.12
      : interpolate(frame, [igniteAt, igniteAt + 3, igniteAt + 6, igniteAt + 14], [0.12, 1, 0.5, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
    const { dial } = RADIO_TUA;
    const swing = ignite > 0.4 ? Math.sin(t * 2.2) * 14 + Math.sin(t * 9) * 0.8 : -14;
    const needleAt = radioPoint(CLOSEUP, dial.x + dial.w / 2 + 8 + swing, (dial.needleTop + dial.needleBottom) / 2);
    const k = CLOSEUP.width / RADIO_TUA.unitsW;
    const dialCentre = radioPoint(CLOSEUP, dial.x + dial.w / 2, dial.y + dial.h / 2);
    return (
      <group>
        {background}
        <mesh position={toWorld(needleAt[0], needleAt[1], 0.02)}>
          <planeGeometry args={[2.8 * k * WPP, (dial.needleBottom - dial.needleTop) * k * WPP]} />
          <meshBasicMaterial color="#d92b24" toneMapped={false} fog={false} />
        </mesh>
        {/* Dark veil until the dial "wakes up" */}
        <mesh position={toWorld(dialCentre[0], dialCentre[1], 0.025)}>
          <planeGeometry args={[(dial.w - 3) * k * WPP, (dial.h - 3) * k * WPP]} />
          <meshBasicMaterial color="#1a0f08" transparent opacity={(1 - ignite) * 0.85} depthWrite={false} />
        </mesh>
        <Layer
          map={softBokehTexture("#ffaa3c")}
          x={dialCentre[0] - 430}
          y={dialCentre[1] - 430}
          w={860}
          h={860}
          z={0.03}
          additive
          opacity={ignite * (0.34 + Math.sin(t * 5.3) * 0.06)}
          order={3}
        />
      </group>
    );
  }

  if (insertType === "portable_radio") {
    const jitterX = Math.sin(frame * 2.7) * 7;
    const jitterY = Math.cos(frame * 3.4) * 5;
    const { dial } = RADIO_TUA;
    const k = HELD.width / RADIO_TUA.unitsW;
    const dialCentre = radioPoint(HELD, dial.x + dial.w / 2, dial.y + dial.h / 2);
    const needleAt = radioPoint(HELD, dial.x + dial.w / 2 + 8 + Math.sin(frame * 0.9) * 9, (dial.needleTop + dial.needleBottom) / 2);
    // Sound rings are fully gone before the cut back to Naya
    const ringFade =
      options?.rings === false
        ? 0
        : interpolate(frame, [10, 16], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    // "Lampu dial meredup": pendar padam perlahan lalu seluruh gambar menggelap
    const dim =
      typeof options?.dimFrame === "number"
        ? interpolate(frame, [options.dimFrame as number, (options.dimFrame as number) + 26], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        : 0;
    return (
      <group>
        {background}
        {[0, 1, 2].map((i) => {
          const p = Math.max(0, Math.min(1, (frame - i * 3) / 14));
          return (
            <mesh key={i} position={toWorld(dialCentre[0], dialCentre[1], 0.005)} renderOrder={0}>
              <ringGeometry args={[(200 + p * 380) * WPP, (214 + p * 380) * WPP, 64]} />
              <meshBasicMaterial color="#ffd27a" transparent opacity={(1 - p) * 0.85 * ringFade} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        })}
        <Layer map={textures.art} x={jitterX} y={jitterY} w={1080} h={1920} z={0.01} order={1} />
        <mesh position={toWorld(needleAt[0] + jitterX, needleAt[1] + jitterY, 0.015)} renderOrder={2}>
          <planeGeometry args={[2.8 * k * WPP, (dial.needleBottom - dial.needleTop) * k * WPP]} />
          <meshBasicMaterial color="#d92b24" transparent toneMapped={false} fog={false} />
        </mesh>
        <Layer map={softBokehTexture("#ffb04a")} x={dialCentre[0] - 330} y={dialCentre[1] - 330} w={660} h={660} z={0.02} additive opacity={(0.34 + Math.sin(t * 14) * 0.1) * (1 - dim * (frame % 5 === 0 ? 0.6 : 0.96))} order={3} />
        {dim > 0 && (
          <>
            <mesh position={toWorld(dialCentre[0] + jitterX, dialCentre[1] + jitterY, 0.03)} renderOrder={4}>
              <planeGeometry args={[(dial.w - 3) * k * WPP, (dial.h - 3) * k * WPP]} />
              <meshBasicMaterial color="#120a06" transparent opacity={dim * 0.82} depthWrite={false} />
            </mesh>
            <mesh position={toWorld(540, 960, 0.04)} renderOrder={5}>
              <planeGeometry args={[1400 * WPP, 2300 * WPP]} />
              <meshBasicMaterial color="#02030a" transparent opacity={dim * 0.45} depthWrite={false} />
            </mesh>
          </>
        )}
      </group>
    );
  }

  if (insertType === "phone_2026") {
    const colon = Math.floor(frame / 15) % 2 === 0;
    const slide = interpolate(frame, [36, 56], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.back(1.4)),
    });
    const hot = frame >= 83 && frame < 200;
    return (
      <group>
        {background}
        <Layer map={textures.art} x={0} y={0} w={1080} h={1920} z={0.01} order={1} />
        {/* soft additive halo behind the clock (bloom stand-in) */}
        <Layer map={softBokehTexture("#9fd0ff")} x={240} y={300} w={600} h={420} z={0.015} additive opacity={0.26 + Math.sin(t * 2.4) * 0.03} order={2} />
        <Layer map={colon ? textures.clockOn : textures.clockOff} x={300} y={420} w={480} h={180} z={0.02} order={2} />
        <Layer map={hot ? textures.dateHot : textures.date} x={300} y={620} w={480} h={84} z={0.02} order={2} />
        <Layer map={textures.note} x={300} y={650 + slide * 130} w={480} h={246} z={0.03} opacity={Math.min(1, slide)} order={3} />
        {/* Raindrops resting on and sliding down the glass */}
        {Array.from({ length: 16 }, (_, i) => {
          const sliding = i % 3 === 0;
          const x = 300 + ((i * 211) % 470);
          const y = 380 + ((i * 347 + (sliding ? frame * 4.5 : 0)) % 980);
          const size = 20 + (i % 4) * 9;
          return <Layer key={i} map={drop} x={x} y={y} w={size} h={size * (sliding ? 2.1 : 1.1)} z={0.04} opacity={0.75} order={4} />;
        })}
      </group>
    );
  }

  // sign_jalur3: weathered plate on two iron posts with sliding rain drops
  const signTex = rustedSignTexture(true, true);
  return (
    <group>
      {background}
      {[250, 800].map((x) => (
        <group key={x}>
          <mesh position={toWorld(x + 15, 1360, 0.005)}>
            <planeGeometry args={[58 * WPP, 1100 * WPP]} />
            <meshBasicMaterial color={INK_COLOR} />
          </mesh>
          <mesh position={toWorld(x + 15, 1360, 0.008)}>
            <planeGeometry args={[30 * WPP, 1100 * WPP]} />
            <meshBasicMaterial color="#56606c" toneMapped={false} />
          </mesh>
        </group>
      ))}
      <Layer map={signTex} x={90} y={560} w={900} h={580} z={0.02} rotation={-0.02} order={1} />
      {Array.from({ length: 14 }, (_, i) => {
        const x = 120 + ((i * 277) % 830);
        const y = 580 + ((i * 131 + frame * (3 + (i % 3))) % 540);
        return <Layer key={i} map={drop} x={x} y={y} w={15} h={42} z={0.03} opacity={0.8} order={2} />;
      })}
      <Layer map={softBokehTexture("#ffcf7a")} x={-120} y={160} w={640} h={640} z={0.04} additive opacity={0.2 + (Math.sin(t * 11) > 0.6 ? 0.02 : 0.12)} order={3} />
    </group>
  );
};
