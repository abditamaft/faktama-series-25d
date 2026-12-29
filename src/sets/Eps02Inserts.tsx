import React, { useEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { INK_COLOR } from "./cartoonPrimitives";
import { box, ink, Layer, makeCanvasTex, oval, vertical } from "./DiegeticInsertSet";

/**
 * Insert diegetik Episode 2 "Hujan di Dua Tahun". Seluruhnya digambar ulang per
 * frame di kanvas 1080x1920 (deterministik dari useCurrentFrame()).
 */
export const EPS02_INSERTS = [
  "fence_post",
  "station_clock",
  "key_spin",
  "phone_news",
  "ribbon_photo",
  "ticket_2023",
] as const;

type Ctx = CanvasRenderingContext2D;
type Opts = Record<string, unknown>;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);
const nums = (v: unknown, d: number[]) => (Array.isArray(v) ? (v as number[]) : d);

function glow(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 4, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function rain(ctx: Ctx, frame: number): void {
  ctx.strokeStyle = "rgba(190,214,255,0.42)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = (rand(i) * 1200 - 60 - frame * 4) % 1200;
    const y = (rand(i + 99) * 2000 + frame * (46 + (i % 5) * 7)) % 2000;
    ctx.beginPath();
    ctx.moveTo((x + 1200) % 1200, y);
    ctx.lineTo(((x + 1200) % 1200) - 8, y + 54 + (i % 3) * 18);
    ctx.stroke();
  }
}

function nightBg(ctx: Ctx): void {
  ctx.fillStyle = vertical(ctx, [[0, "#081028"], [0.6, "#172c58"], [1, "#0a1020"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  glow(ctx, 150, 420, 260, "rgba(255,190,96,0.34)");
  glow(ctx, 960, 700, 240, "rgba(100,160,255,0.3)");
  glow(ctx, 880, 1480, 200, "rgba(255,190,96,0.2)");
}

function overcastBg(ctx: Ctx, frame: number): void {
  ctx.fillStyle = vertical(ctx, [[0, "#8d98a8"], [0.55, "#c4cbd0"], [1, "#9a9690"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  for (let i = 0; i < 9; i++) {
    const x = ((rand(i + 3) * 1400 + frame * 0.5) % 1400) - 160;
    glow(ctx, x, 120 + rand(i + 33) * 760, 190 + rand(i) * 140, "rgba(248,248,246,0.55)");
  }
}

function starBg(ctx: Ctx, frame: number): void {
  ctx.fillStyle = vertical(ctx, [[0, "#0d1440"], [0.45, "#34346e"], [0.75, "#8a5a76"], [1, "#e09a6a"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  for (let i = 0; i < 150; i++) {
    const k = 0.55 + 0.45 * Math.sin(frame / 8 + i * 2.3);
    ctx.fillStyle = `rgba(255,246,220,${0.35 + 0.6 * k})`;
    ctx.beginPath();
    ctx.arc(rand(i) * 1080, rand(i + 500) * 1100, i % 17 === 0 ? 6 : 2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  glow(ctx, 160, 300, 420, "rgba(255,196,110,0.45)");
}

// ------------------------------------------------------------- tiang pagar

const GLYPHS: Record<string, [number, number][][]> = {
  N: [[[0, 1], [0.04, 0], [0.92, 0.96], [1, 0.02]]],
  R: [
    [[0, 1], [0.03, 0], [0.7, 0.02], [1, 0.22], [0.76, 0.47], [0.04, 0.5]],
    [[0.36, 0.51], [1, 1]],
  ],
  "2": [[[0.02, 0.2], [0.3, 0], [0.82, 0.04], [1, 0.27], [0.76, 0.53], [0.02, 0.98], [1, 1]]],
  "3": [[[0.04, 0.08], [0.78, 0], [0.98, 0.22], [0.38, 0.47], [1, 0.72], [0.8, 0.98], [0, 0.92]]],
};

/** Guratan digambar bertahap (progress 0..1): alur gelap + bibir goresan terang */
function scratch(ctx: Ctx, text: string, cx: number, cy: number, h: number, progress: number, light: string): [number, number] {
  const w = h * 0.62;
  const gap = h * 0.22;
  const total = text.length * w + (text.length - 1) * gap;
  const strokes: [number, number][][] = [];
  [...text].forEach((ch, c) => {
    for (const line of GLYPHS[ch] ?? []) {
      strokes.push(line.map(([x, y], i) => [
        cx - total / 2 + c * (w + gap) + x * w + (rand(c * 31 + i * 7) - 0.5) * 10,
        cy - h / 2 + y * h + (rand(c * 17 + i * 13) - 0.5) * 10,
      ]));
    }
  });
  const segments: [[number, number], [number, number]][] = [];
  strokes.forEach((line) => line.slice(1).forEach((p, i) => segments.push([line[i], p])));
  const upto = clamp01(progress) * segments.length;
  let tip: [number, number] = segments[0][0];
  ctx.lineCap = "round";
  for (const [color, width, off] of [[INK_COLOR, h * 0.17, 3], [light, h * 0.08, -3]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let i = 0; i < Math.ceil(upto); i++) {
      const [a, b] = segments[i];
      const k = Math.min(1, upto - i);
      tip = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      ctx.beginPath();
      ctx.moveTo(a[0] + off, a[1] + off);
      ctx.lineTo(tip[0] + off, tip[1] + off);
      ctx.stroke();
    }
  }
  return tip;
}

/** Tangan menunjuk / memegang kunci; (x, y) = ujung telunjuk atau ujung kunci */
function hand(ctx: Ctx, x: number, y: number, skin: string, shade: string, sleeve: string, key: boolean): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.62);
  if (key) {
    box(ctx, 0, -14, 140, 28, 8, "#e4ebf3", 10);
    for (const tx of [30, 62, 94]) box(ctx, tx, 8, 18, 26, 4, "#e4ebf3", 8);
    box(ctx, 126, -52, 120, 104, 34, "#2a2d36", 13);
    ctx.translate(120, 26);
  }
  ctx.beginPath();
  ctx.moveTo(320, -86);
  ctx.lineTo(1150, -190);
  ctx.lineTo(1150, 240);
  ctx.lineTo(330, 138);
  ctx.closePath();
  ink(ctx, sleeve, 15);
  box(ctx, 176, -72, 190, 196, 72, skin, 14);
  for (let i = 0; i < 3; i++) box(ctx, 118 + i * 22, 30 + i * 42, 150, 52, 26, i ? shade : skin, 12);
  box(ctx, 0, -36, 250, 72, 36, skin, 14);
  box(ctx, 130, -104, 150, 62, 31, shade, 12);
  box(ctx, 330, -100, 56, 248, 20, sleeve, 13);
  ctx.restore();
}

function drawFencePost(ctx: Ctx, frame: number, o: Opts): void {
  const past = o.era === "2023";
  const zoom = o.zoom === true;
  const day = o.day === true && !past;
  const brownFlakes = o.flakes === "brown";
  if (past) starBg(ctx, frame);
  else if (day) overcastBg(ctx, frame);
  else nightBg(ctx);
  const rail = past ? "#8a5a34" : "#6e4436";
  for (const y of [560, 1420]) box(ctx, -40, y, 1160, 62, 14, rail, 12);
  for (const x of [50, 160 + (zoom ? -40 : 0), 900, 1010]) box(ctx, x, 590, 40, 1360, 10, past ? "#70492c" : "#4c3540", 9);

  const half = zoom ? 300 : 190;
  const top = zoom ? 190 : 300;
  box(ctx, 540 - half, top + 60, half * 2, 1900, 40, past ? "#8a5a34" : "#6e4436", 18);
  box(ctx, 540 - half - 44, top, half * 2 + 88, 96, 30, past ? "#c08a4a" : "#4a5670", 18);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(540 - half + 12, top + 110, half * 2 - 24, 1800, 28);
  ctx.clip();
  // cat mengelupas (2026: cokelat pudar/tua di atas karat cokelat-kemerahan) atau kilap cat baru (2023)
  if (!past) {
    for (let i = 0; i < 26; i++) {
      const cx = 540 - half + rand(i + 3) * half * 2;
      const cy = top + 120 + rand(i + 40) * 1500;
      const inMarks = Math.abs(cx - 540) < half * 0.7 && cy > top + 320 && cy < top + 1000;
      if (inMarks && i % 3) continue;
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const r = 30 + rand(i * 9 + k) * 90;
        ctx.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ink(ctx, brownFlakes ? (i % 2 ? "#a58a76" : "#8c7262") : i % 2 ? "#5e3e2f" : "#4a2f24", 7);
    }
    ctx.fillStyle = "rgba(172,68,34,0.42)";
    for (let i = 0; i < 12; i++) ctx.fillRect(540 - half + rand(i + 70) * half * 2, top + 130 + rand(i + 80) * 900, 12, 120 + rand(i) * 240);
  }
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(540 - half + 34, top + 100, 40, 1800);
  ctx.fillStyle = "rgba(8,6,16,0.28)";
  ctx.fillRect(540 + half - 110, top + 100, 110, 1800);
  ctx.restore();

  const h = zoom ? 210 : 140;
  const ys = zoom ? [580, 870, 1180] : [640, 840, 1055];
  const marks = ["N", "R", "23"];
  const drawAt = nums(o.drawAt, []);
  const litAt = nums(o.litAt, []);
  let tip: [number, number] | null = null;
  marks.forEach((m, i) => {
    const progress = past ? clamp01((frame - (drawAt[i] ?? 0)) / 20) : 1;
    const lit = !past && litAt.length ? clamp01((frame - (litAt[i] ?? 1e9) + 2) / 8) : 0;
    if (lit > 0) {
      ctx.save();
      ctx.globalAlpha = lit * (0.82 + 0.18 * Math.sin(frame / 6));
      glow(ctx, 540, ys[i], h * 1.35, "rgba(255,205,120,0.85)");
      ctx.restore();
    }
    if (progress > 0) {
      const p = scratch(ctx, m, 540, ys[i], h, progress, past ? "#fff7e2" : lit > 0.3 ? "#ffd9a0" : "#c9824c");
      if (past && progress < 1) tip = p;
    }
  });

  if (past) {
    // ujung kunci mengikuti alur goresan, serpih cat berjatuhan
    let at: [number, number] = tip ?? [700, 1240];
    if (!tip) {
      const done = marks.reduce((last, _, i) => (frame >= (drawAt[i] ?? 0) + 20 ? i : last), -1);
      at = done >= 0 ? [700, ys[done] + 90] : [720, ys[0] + 60];
    } else {
      const [tx, ty] = tip as [number, number];
      for (let i = 0; i < 9; i++) {
        const life = (frame * 0.09 + i / 9) % 1;
        ctx.fillStyle = i % 2 ? "#fff2c8" : "#b58352";
        ctx.fillRect(tx + (rand(i) - 0.5) * 120 * life, ty + life * 240, 11, 11);
      }
    }
    hand(ctx, at[0], at[1], "#f7dcc7", "#eac6ad", "#c2a280", true);
  } else {
    if (typeof o.handFrame === "number") {
      const arrive = ease((frame - o.handFrame) / 22);
      // setelah menyentuh, jari menyusuri guratan dari atas ke bawah
      const slide = clamp01((frame - o.handFrame - 26) / 60);
      const x = 1180 - arrive * (1180 - 620) - slide * 30;
      const y = 1500 - arrive * (1500 - ys[0] - 20) + slide * (ys[2] - ys[0] - 30);
      hand(ctx, x, y, "#ecc4a7", "#d9ad8f", "#3f473e", false);
    }
    if (!day) rain(ctx, frame);
  }
}

// ------------------------------------------------------------- jam stasiun

function drawStationClock(ctx: Ctx, frame: number, o: Opts): void {
  nightBg(ctx);
  const [hh, mm] = String(o.time ?? "22:14").split(":").map(Number);
  box(ctx, 505, 1120, 70, 820, 12, "#48566a", 14);
  box(ctx, 250, 250, 580, 150, 22, "#6b4a44", 14);
  ctx.fillStyle = "#e8dccb";
  ctx.font = "900 96px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("JALUR 3", 540, 358);
  box(ctx, 525, 390, 30, 100, 6, "#48566a", 10);
  oval(ctx, 540, 820, 372, 372, "#48566a", 18);
  oval(ctx, 540, 820, 318, 318, "#d8dce4", 12);
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const inner = i % 5 === 0 ? 262 : 288;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = i % 5 === 0 ? 14 : 5;
    ctx.beginPath();
    ctx.moveTo(540 + Math.cos(a) * inner, 820 + Math.sin(a) * inner);
    ctx.lineTo(540 + Math.cos(a) * 300, 820 + Math.sin(a) * 300);
    ctx.stroke();
  }
  const line = (turn: number, len: number, width: number, color: string) => {
    const a = turn * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(540, 820);
    ctx.lineTo(540 + Math.cos(a) * len, 820 + Math.sin(a) * len);
    ctx.stroke();
  };
  line(((hh % 12) + mm / 60) / 12, 170, 30, INK_COLOR);
  line(mm / 60, 260, 18, INK_COLOR);
  line(Math.floor(frame / 30) / 60, 272, 7, "#c93830");
  oval(ctx, 540, 820, 22, 22, "#c93830", 8);
  ctx.fillStyle = "#ffd36a";
  ctx.font = "900 120px system-ui, sans-serif";
  ctx.fillText(String(o.time ?? "22:14"), 540, 1330);
  rain(ctx, frame);
  if (typeof o.dimFrame === "number") {
    ctx.fillStyle = `rgba(2,4,12,${0.55 * clamp01((frame - o.dimFrame) / 30)})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
}

// ------------------------------------------------------------- kunci motor

function drawKeySpin(ctx: Ctx, frame: number): void {
  starBg(ctx, frame);
  box(ctx, -40, 1420, 1160, 70, 14, "#8a5a34", 12);
  for (let x = 60; x < 1080; x += 190) box(ctx, x, 1470, 44, 480, 10, "#70492c", 9);
  ctx.save();
  ctx.translate(540, 700);
  ctx.rotate(Math.sin(frame * 0.2) * 0.55 * Math.max(0.35, 1 - frame / 130));
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 40;
  ctx.beginPath();
  ctx.arc(0, 60, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#e4ebf3";
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.save();
  ctx.rotate(0.2);
  box(ctx, -88, 130, 110, 160, 38, "#2a2d36", 14);
  box(ctx, -56, 285, 46, 270, 12, "#e4ebf3", 13);
  for (const y of [390, 450, 505]) box(ctx, -96, y, 46, 32, 6, "#e4ebf3", 11);
  ctx.restore();
  ctx.save();
  ctx.rotate(-0.34 + Math.sin(frame * 0.2 - 1) * 0.16);
  box(ctx, 20, 135, 40, 90, 12, "#8a4a32", 11);
  box(ctx, -22, 215, 128, 290, 58, "#c86d4d", 14);
  ctx.fillStyle = "#fff0dc";
  ctx.font = "900 92px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", 42, 388);
  ctx.restore();
  ctx.restore();
  // tangan Naya menahan cincin dari atas-kiri
  ctx.save();
  ctx.translate(540, 700);
  ctx.beginPath();
  ctx.moveTo(-700, -330);
  ctx.lineTo(-150, -190);
  ctx.lineTo(-190, 40);
  ctx.lineTo(-700, -20);
  ctx.closePath();
  ink(ctx, "#c2a280", 15);
  box(ctx, -215, -175, 215, 200, 80, "#f7dcc7", 14);
  box(ctx, -110, -55, 150, 64, 32, "#f7dcc7", 13);
  box(ctx, -96, -5, 150, 60, 30, "#eac6ad", 12);
  box(ctx, -40, -30, 76, 120, 36, "#f7dcc7", 13);
  ctx.restore();
}

// ------------------------------------------------------------- foto jepit pita

function ribbon(ctx: Ctx, cx: number, cy: number, s: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.rotate(-0.16);
  ctx.fillStyle = "rgba(4,4,12,0.45)";
  ctx.beginPath();
  ctx.ellipse(10, 70, 230, 70, 0, 0, Math.PI * 2);
  ctx.fill();
  box(ctx, -150, 22, 300, 34, 16, "#cfd8e4", 10);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 20, 10);
    ctx.lineTo(side * 120, 170);
    ctx.lineTo(side * 78, 150);
    ctx.lineTo(side * 48, 196);
    ctx.lineTo(side * -6, 30);
    ctx.closePath();
    ink(ctx, "#b25a3e", 12);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 70, -130, side * 240, -120, side * 228, -6);
    ctx.bezierCurveTo(side * 218, 96, side * 80, 82, 0, 0);
    ctx.closePath();
    ink(ctx, "#c86d4d", 13);
    ctx.strokeStyle = "rgba(90,30,20,0.55)";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(side * 24, -4);
    ctx.quadraticCurveTo(side * 90, -34, side * 150, -24);
    ctx.moveTo(side * 24, 10);
    ctx.quadraticCurveTo(side * 90, 30, side * 140, 28);
    ctx.stroke();
  }
  box(ctx, -46, -44, 92, 92, 32, "#d97f5c", 13);
  ctx.fillStyle = "rgba(255,240,220,0.55)";
  ctx.fillRect(-24, -30, 16, 46);
  ctx.restore();
}

function wetPlanks(ctx: Ctx, x: number, y: number, w: number, h: number, frame: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#37304a";
  ctx.fillRect(x, y, w, h);
  const step = Math.max(90, h / 8);
  for (let i = 0; y + i * step < y + h; i++) {
    ctx.fillStyle = i % 2 ? "#40364c" : "#332c44";
    ctx.fillRect(x, y + i * step, w, step);
    ctx.fillStyle = INK_COLOR;
    ctx.fillRect(x, y + i * step, w, 9);
    ctx.fillRect(x + rand(i + 5) * w, y + i * step, 8, step);
  }
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = "rgba(150,186,240,0.17)";
    ctx.beginPath();
    ctx.ellipse(x + rand(i + 11) * w, y + rand(i + 21) * h, w * (0.08 + rand(i) * 0.14), h * 0.025, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 46; i++) {
    const life = (frame / 34 + rand(i)) % 1;
    ctx.strokeStyle = `rgba(200,222,255,${(1 - life) * 0.55})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x + rand(i + 31) * w, y + rand(i + 61) * h, 6 + life * 34, 3 + life * 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  glow(ctx, x + w * 0.28, y + h * 0.2, w * 0.6, "rgba(255,190,110,0.28)");
  ctx.restore();
}

function drawRibbonInsert(ctx: Ctx, frame: number, o: Opts): void {
  const zoom = 1 + Math.min(0.14, frame * 0.0022);
  wetPlanks(ctx, 0, 0, 1080, 1920, frame);
  const compact = o.compact === true;
  ribbon(ctx, 540, compact ? 900 : 920, (compact ? 0.92 : 1.62) * zoom);
  ctx.fillStyle = "rgba(230,214,180,0.1)";
  ctx.fillRect(0, 0, 1080, 1920);
}

// ------------------------------------------------------------- ponsel

const PHONE = { x: 130, y: 160, w: 820, h: 1290 } as const;
const SCREEN = { x: 164, y: 194, w: 752, h: 1222 } as const;
const QUERY = "kenapa jalur tiga ditutup permanen";

function textAt(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, weight = 700, max?: number): void {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(text, x, y, max);
}

function marker(ctx: Ctx, text: string, x: number, y: number, size: number, weight: number, progress: number, max = 664): void {
  if (progress <= 0) return;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  const w = Math.min(max, ctx.measureText(text).width);
  ctx.fillStyle = "#ffd36a";
  ctx.fillRect(x - 8, y - size * 0.86, (w + 16) * ease(progress), size * 1.12);
}

function bars(ctx: Ctx, x: number, y: number, widths: number[], gap = 46): void {
  widths.forEach((w, i) => box(ctx, x, y + i * gap, w, 18, 9, "#c3c9d6", 0.01));
}

function drawNewsPhoto(ctx: Ctx, x: number, y: number, w: number, h: number, frame: number, scale: number): void {
  wetPlanks(ctx, x, y, w, h, frame);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ribbon(ctx, x + w / 2, y + h / 2, scale);
  ctx.restore();
  ctx.lineWidth = 9;
  ctx.strokeStyle = INK_COLOR;
  ctx.strokeRect(x, y, w, h);
}

function drawPhone(ctx: Ctx, frame: number, o: Opts): void {
  const mode = String(o.mode ?? "article");
  ctx.fillStyle = vertical(ctx, [[0, "#d9e8ee"], [0.6, "#e8e2d4"], [1, "#b9a58c"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  glow(ctx, 160, 320, 460, "rgba(255,255,255,0.8)");
  // lengan hoodie pagi + telapak di belakang ponsel
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(540 + side * 190, 1960);
    ctx.lineTo(540 + side * 330, 1360);
    ctx.lineTo(540 + side * 500, 1430);
    ctx.lineTo(540 + side * 660, 1960);
    ctx.closePath();
    ink(ctx, "#3d6473", 16);
    box(ctx, side < 0 ? 70 : 830, 1080, 180, 320, 80, "#ecc4a7", 14);
  }
  box(ctx, PHONE.x, PHONE.y, PHONE.w, PHONE.h, 88, "#171b27", 18);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 54);
  ctx.clip();
  ctx.fillStyle = "#f7f8fb";
  ctx.fillRect(SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h);
  const left = SCREEN.x + 44;
  const width = SCREEN.w - 88;

  if (mode === "search") {
    const typed = QUERY.slice(0, Math.max(0, Math.floor((frame - 8) / 2)));
    textAt(ctx, "Cari", left, 420, 76, "#1b161e", 900);
    box(ctx, left, 470, width, 190, 40, "#ffffff", 8);
    const words = typed.split(" ");
    const lines = [words.slice(0, 3).join(" "), words.slice(3).join(" ")];
    lines.forEach((l, i) => textAt(ctx, l, left + 34, 545 + i * 66, 46, "#1b161e", 700, width - 68));
    if (Math.floor(frame / 12) % 2 === 0) {
      const row = lines[1] ? 1 : 0;
      ctx.font = "700 46px system-ui, sans-serif";
      ctx.fillStyle = "#2b6fe0";
      ctx.fillRect(left + 40 + ctx.measureText(lines[row]).width, 505 + row * 66, 5, 50);
    }
    if (typed.length === QUERY.length) {
      const p = clamp01((frame - 8 - QUERY.length * 2) / 20);
      box(ctx, left, 700, Math.max(12, width * p), 14, 7, "#2b6fe0", 0.01);
    }
    ctx.fillStyle = "#d9dde6";
    ctx.fillRect(SCREEN.x, 930, SCREEN.w, 500);
    const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
    const active = typed.length < QUERY.length ? typed.slice(-1) : "";
    rows.forEach((row, r) =>
      [...row].forEach((k, i) => {
        const kx = SCREEN.x + 14 + r * 36 + i * 73;
        const ky = 960 + r * 112;
        box(ctx, kx, ky, 64, 98, 14, k === active ? "#ffd36a" : "#ffffff", 4);
        textAt(ctx, k, kx + 18, ky + 64, 44, "#1b161e", 700);
      })
    );
    box(ctx, SCREEN.x + 190, 1300, 370, 84, 14, active === " " ? "#ffd36a" : "#ffffff", 4);
  } else if (mode === "list") {
    const stop = num(o.stopFrame, 50);
    const p = ease(frame / stop);
    const scroll = (1 - p) * 1500;
    box(ctx, left, 320, width, 90, 45, "#ffffff", 6);
    textAt(ctx, QUERY, left + 30, 378, 32, "#525866", 600, width - 60);
    for (let i = -1; i < 9; i++) {
      const y = 660 + i * 300 + scroll;
      if (i === 0) {
        const hot = clamp01((frame - stop) / 10);
        box(ctx, left, y, width, 320, 30, hot > 0 ? "#fff2c8" : "#ffffff", 6 + hot * 6);
        textAt(ctx, "Arsip Warta Kota · 26 Des 2023", left + 30, y + 62, 34, "#8a5a2a", 700);
        textAt(ctx, "Gangguan di Jalur Tiga —", left + 30, y + 130, 50, "#1b161e", 900, width - 60);
        textAt(ctx, "Malam 25 Desember — …", left + 30, y + 194, 50, "#1b161e", 900, width - 60);
        bars(ctx, left + 30, y + 236, [520, 420], 36);
      } else {
        box(ctx, left, y + (i > 0 ? 40 : -20), width, 250, 30, "#ffffff", 4);
        bars(ctx, left + 30, y + (i > 0 ? 90 : 30), [260, 590, 480], 56);
      }
    }
  } else {
    box(ctx, SCREEN.x - 10, 286, SCREEN.w + 20, 92, 0, "#7a2e26", 6);
    textAt(ctx, "WARTA KOTA  ·  ARSIP", left, 348, 40, "#fff3e0", 900);
    const date = o.upperDate === true ? "26 DESEMBER 2023" : "26 Desember 2023";
    marker(ctx, date, left, 456, 46, 800, (frame - num(o.dateFrame, 1e9)) / 10);
    textAt(ctx, date, left, 456, 46, "#1b161e", 800);
    const head = ["Gangguan di Jalur Tiga —", "Malam 25 Desember —", "1 Penumpang Hilang"];
    const size = mode === "photo" ? 46 : 56;
    const step = size * 1.22;
    head.forEach((line, i) => {
      const at = i === 1 ? num(o.nightFrame, 1e9) : i === 2 ? num(o.lostFrame, 1e9) : 1e9;
      marker(ctx, line, left, 540 + i * step, size, 900, (frame - at) / 10);
      textAt(ctx, line, left, 540 + i * step, size, "#1b161e", 900, width);
    });
    if (mode === "photo") {
      const k = ease(frame / 90);
      drawNewsPhoto(ctx, left, 690, width, 540, frame, 0.98 + k * 0.2);
      textAt(ctx, "Jepit pita di peron Jalur Tiga", left, 1286, 34, "#525866", 600);
      bars(ctx, left, 1320, [width, width - 120]);
    } else {
      bars(ctx, left, 790, [width, width - 40, width - 190, width, width - 90]);
      drawNewsPhoto(ctx, left, 1040, width, 460, frame, 0.76);
    }
  }
  // status bar
  ctx.fillStyle = "#f7f8fb";
  ctx.fillRect(SCREEN.x, SCREEN.y, SCREEN.w, 76);
  textAt(ctx, "07:12", left, 258, 34, "#1b161e", 800);
  textAt(ctx, "4G  ▮▮▮", SCREEN.x + SCREEN.w - 190, 258, 30, "#1b161e", 800);
  ctx.restore();
  box(ctx, 470, 218, 140, 36, 18, "#05070d", 3);
  // ibu jari di tepi layar
  box(ctx, 872, 1040, 150, 250, 74, "#ecc4a7", 14);
}

// ------------------------------------------------------------- tiket

function drawTicket(ctx: Ctx, frame: number): void {
  starBg(ctx, frame);
  for (let i = 0; i < 7; i++) box(ctx, -40, 1010 + i * 150, 1160, 146, 8, i % 2 ? "#a86c40" : "#96603a", 11);
  ctx.save();
  ctx.translate(540, 920 + Math.sin(frame / 20) * 8);
  ctx.rotate(-0.07);
  box(ctx, -420, -270, 840, 540, 34, "#f6e9cc", 16);
  box(ctx, -420, -270, 840, 130, 34, "#a5452f", 14);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff3e0";
  ctx.font = "900 70px system-ui, sans-serif";
  ctx.fillText("KERETA TERAKHIR", 0, -182);
  ctx.fillStyle = "#1b161e";
  ctx.font = "900 132px system-ui, sans-serif";
  ctx.fillText("JALUR 3", 0, 30);
  ctx.font = "800 58px system-ui, sans-serif";
  ctx.fillText("25 DESEMBER 2023", 0, 132);
  ctx.fillStyle = "#8a5a2a";
  ctx.font = "700 42px system-ui, sans-serif";
  ctx.fillText("besok malam", 0, 208);
  ctx.restore();
}

const DRAW: Record<(typeof EPS02_INSERTS)[number], (ctx: Ctx, frame: number, o: Opts) => void> = {
  fence_post: drawFencePost,
  station_clock: drawStationClock,
  key_spin: (ctx, frame) => drawKeySpin(ctx, frame),
  phone_news: drawPhone,
  ribbon_photo: drawRibbonInsert,
  ticket_2023: (ctx, frame) => drawTicket(ctx, frame),
};

export const Eps02Insert: React.FC<{ options: Opts }> = ({ options }) => {
  const frame = useCurrentFrame();
  const type = String(options.insertType) as (typeof EPS02_INSERTS)[number];
  const texture = useMemo(
    () => makeCanvasTex(1080, 1920, (ctx) => DRAW[type](ctx, frame, options)),
    [type, frame, options]
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return <Layer map={texture} x={0} y={0} w={1080} h={1920} />;
};
