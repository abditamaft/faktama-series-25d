import React, { useEffect, useMemo } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { INK_COLOR } from "./cartoonPrimitives";
import { rustedSignTexture, softBokehTexture } from "./cartoonTextures";
import type { SetProps } from "./types";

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

function makeCanvasTex(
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
const Layer: React.FC<{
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

function ink(ctx: Ctx, fill: string | CanvasGradient, width = 12): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineJoin = "round";
  ctx.stroke();
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, width = 12): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ink(ctx, fill, width);
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, width = 12): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ink(ctx, fill, width);
}

function vertical(ctx: Ctx, stops: [number, string][], y0 = 0, y1 = 1920): CanvasGradient {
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

function drawRadioScene(ctx: Ctx): void {
  ctx.fillStyle = vertical(ctx, [[0, "#0c1730"], [0.6, "#1c2b4e"], [1, "#2a1c1c"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  // Window grille in the background
  box(ctx, 90, 470, 330, 330, 6, "#264f96", 14);
  for (const x of [200, 310]) box(ctx, x - 6, 470, 12, 330, 2, INK_COLOR, 2);
  box(ctx, 90, 629, 330, 12, 2, INK_COLOR, 2);
  woodTable(ctx, 1330, "#6d4129");
  // Antenna
  ctx.lineCap = "round";
  for (const [color, width] of [[INK_COLOR, 30], ["#d9e2ee", 13]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(760, 790);
    ctx.lineTo(950, 520);
    ctx.stroke();
  }
  oval(ctx, 952, 516, 16, 16, "#d9e2ee", 8);
  // Handle
  for (const [color, width] of [[INK_COLOR, 56], ["#7a4a2e", 30]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(300, 800);
    ctx.lineTo(300, 712);
    ctx.lineTo(780, 712);
    ctx.lineTo(780, 800);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(6,4,10,0.55)";
  ctx.beginPath();
  ctx.ellipse(540, 1362, 450, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  box(ctx, 110, 780, 860, 570, 52, vertical(ctx, [[0, "#a5653c"], [1, "#6c3d24"]], 780, 1350), 16);
  box(ctx, 154, 826, 772, 478, 30, "#2c1a14", 12);
  box(ctx, 186, 862, 300, 406, 22, "#4a2f22", 9);
  ctx.strokeStyle = "#b08866";
  ctx.lineWidth = 18;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(220, 900 + i * 41);
    ctx.lineTo(452, 900 + i * 41);
    ctx.stroke();
  }
  // Dial window
  const g = ctx.createLinearGradient(520, 862, 894, 1090);
  g.addColorStop(0, "#ffad3d");
  g.addColorStop(0.5, "#ffe08a");
  g.addColorStop(1, "#ff9b2a");
  box(ctx, 520, 862, 374, 236, 20, g, 12);
  ctx.fillStyle = "#4d210e";
  ctx.font = "900 46px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FM  ·  MHz", 707, 926);
  ctx.strokeStyle = "#3a1e10";
  for (let i = 0; i <= 16; i++) {
    const x = 552 + (i / 16) * 310;
    ctx.lineWidth = i % 4 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(x, i % 4 === 0 ? 958 : 972);
    ctx.lineTo(x, 1016);
    ctx.stroke();
  }
  ctx.font = "800 30px system-ui, sans-serif";
  ["88", "92", "96", "102", "108"].forEach((n, i) => ctx.fillText(n, 556 + i * 75.5, 1066));
  for (const kx of [612, 800]) {
    oval(ctx, kx, 1196, 66, 66, "#d9c9ac", 12);
    oval(ctx, kx, 1196, 36, 36, "#bba683", 7);
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(kx, 1196);
    ctx.lineTo(kx + 42, 1152);
    ctx.stroke();
  }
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
  // Strap, jacket hip and the little transistor held in a cartoon hand
  ctx.beginPath();
  ctx.moveTo(690, 0);
  ctx.lineTo(800, 0);
  ctx.lineTo(720, 760);
  ctx.lineTo(620, 760);
  ctx.closePath();
  ink(ctx, "#a86a35", 14);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(700, 690);
  ctx.lineTo(870, 420);
  ctx.stroke();
  ctx.strokeStyle = "#d9e2ee";
  ctx.lineWidth = 13;
  ctx.stroke();
  box(ctx, 280, 690, 520, 620, 70, vertical(ctx, [[0, "#a5653c"], [1, "#6c3d24"]], 690, 1310), 18);
  box(ctx, 334, 750, 412, 220, 30, "#ffc65e", 13);
  ctx.strokeStyle = "#5a2a10";
  ctx.lineWidth = 8;
  for (let i = 0; i <= 10; i++) {
    const x = 366 + i * 35;
    ctx.beginPath();
    ctx.moveTo(x, i % 5 === 0 ? 800 : 826);
    ctx.lineTo(x, 874);
    ctx.stroke();
  }
  ctx.fillStyle = "#4d210e";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FM", 540, 944);
  ctx.fillStyle = "#c4352b";
  ctx.fillRect(596, 778, 14, 116);
  ctx.strokeStyle = "#2c1a12";
  ctx.lineWidth = 17;
  for (let y = 1030; y <= 1220; y += 48) {
    ctx.beginPath();
    ctx.moveTo(350, y);
    ctx.lineTo(590, y);
    ctx.stroke();
  }
  oval(ctx, 690, 1120, 56, 56, "#e3d3b8", 12);
  // Hand
  box(ctx, 196, 1180, 130, 92, 46, "#ecc4a7", 13);
  box(ctx, 208, 1276, 130, 92, 46, "#ecc4a7", 13);
  box(ctx, 296, 1262, 540, 250, 110, "#ecc4a7", 14);
  box(ctx, 752, 1070, 110, 260, 55, "#ecc4a7", 14);
  ctx.beginPath();
  ctx.moveTo(380, 1500);
  ctx.lineTo(800, 1500);
  ctx.lineTo(900, 1960);
  ctx.lineTo(300, 1960);
  ctx.closePath();
  ink(ctx, "#48544a", 16);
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
export const DiegeticInsertSet: React.FC<SetProps> = ({ options }) => {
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
    const needle = ignite > 0.4 ? 707 + Math.sin(t * 2.2) * 96 + Math.sin(t * 9) * 5 : 600;
    return (
      <group>
        {background}
        <mesh position={toWorld(needle, 988, 0.02)}>
          <planeGeometry args={[11 * WPP, 66 * WPP]} />
          <meshBasicMaterial color="#d92b24" toneMapped={false} fog={false} />
        </mesh>
        {/* Dark veil until the dial "wakes up" */}
        <mesh position={toWorld(707, 980, 0.025)}>
          <planeGeometry args={[362 * WPP, 224 * WPP]} />
          <meshBasicMaterial color="#1a0f08" transparent opacity={(1 - ignite) * 0.85} depthWrite={false} />
        </mesh>
        <Layer
          map={softBokehTexture("#ffaa3c")}
          x={280}
          y={560}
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
    const jitterX = Math.sin(frame * 2.7) * 9;
    const jitterY = Math.cos(frame * 3.4) * 6;
    return (
      <group>
        {background}
        <Layer map={textures.art} x={jitterX} y={jitterY} w={1080} h={1920} z={0.01} order={1} />
        <Layer map={softBokehTexture("#ffb04a")} x={180} y={500} w={720} h={720} z={0.02} additive opacity={0.42 + Math.sin(t * 14) * 0.12} order={2} />
        {[0, 1, 2].map((i) => {
          const p = ((frame + i * 6) % 18) / 18;
          return (
            <mesh key={i} position={toWorld(540, 860, 0.03)} renderOrder={4}>
              <ringGeometry args={[(230 + p * 330) * WPP, (244 + p * 330) * WPP, 64]} />
              <meshBasicMaterial color="#ffd27a" transparent opacity={(1 - p) * 0.8} depthWrite={false} toneMapped={false} />
            </mesh>
          );
        })}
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
