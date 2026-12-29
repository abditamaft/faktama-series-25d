import React, { useEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { drawRadioTua, RADIO_TUA } from "../props/radioTua";
import { INK_COLOR } from "./cartoonPrimitives";
import { box, ink, Layer, makeCanvasTex, oval, vertical } from "./DiegeticInsertSet";

/**
 * Insert diegetik Episode 3 "Hujan di Dua Tahun". Kanvas 1080x1920 digambar ulang
 * per frame, 100% deterministik dari useCurrentFrame(). Isi penting dijaga di
 * x 90..990 dan y 200..1500 (aman dari subtitle).
 */
export const EPS03_INSERTS = [
  "calendar_jump",
  "radio_desk",
  "radio_back",
  "flea_market",
  "broken_plank",
  "closure_archive",
  "storm_train",
  "rain_window",
  "phone_lock",
] as const;

type Ctx = CanvasRenderingContext2D;
type Opts = Record<string, unknown>;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);
const rand = (i: number) => {
  const x = Math.sin(i * 91.7 + 47.3) * 43758.5453;
  return x - Math.floor(x);
};
const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);

function glow(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 4, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function label(ctx: Ctx, text: string, x: number, y: number, size: number, color: string, weight = 800, max?: number): void {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(text, x, y, max);
}

/** Kamera 2D: perbesar ke titik fokus */
function zoomTo(ctx: Ctx, fx: number, fy: number, z: number): void {
  ctx.translate(540, 900);
  ctx.scale(z, z);
  ctx.translate(-fx, -fy);
}

function rainStreaks(ctx: Ctx, frame: number, count: number, slant: number, alpha: number): void {
  ctx.strokeStyle = `rgba(190,214,255,${alpha})`;
  ctx.lineWidth = 3;
  for (let i = 0; i < count; i++) {
    const x = (((rand(i) * 1500 - frame * slant) % 1500) + 1500) % 1500;
    const y = (rand(i + 99) * 2100 + frame * (52 + (i % 5) * 8)) % 2100;
    ctx.beginPath();
    ctx.moveTo(x - 200, y - 90);
    ctx.lineTo(x - 200 - slant * 1.4, y - 20 + (i % 3) * 14);
    ctx.stroke();
  }
}

function overcastSky(ctx: Ctx, frame: number, bottom: number): void {
  ctx.fillStyle = vertical(ctx, [[0, "#8d98a8"], [0.55, "#c2c9cf"], [1, "#e2e4e3"]], 0, bottom);
  ctx.fillRect(-600, -600, 2280, bottom + 600);
  for (let i = 0; i < 12; i++) {
    const x = ((rand(i + 2) * 1500 + frame * 0.5) % 1500) - 200;
    glow(ctx, x, 60 + rand(i + 12) * bottom * 0.7, 170 + rand(i) * 150, i % 3 === 0 ? "rgba(120,130,148,0.5)" : "rgba(250,250,248,0.55)");
  }
}

// ------------------------------------------------------------- kalender 2023 -> 2026

function calendarCard(ctx: Ctx, x: number, y: number, w: number, year: string, hot: boolean): void {
  const h = w * 1.18;
  box(ctx, x - w / 2 + 10, y - h / 2 + 16, w, h, 26, "rgba(20,14,26,0.35)", 0.01);
  box(ctx, x - w / 2, y - h / 2, w, h, 26, "#f6ecd8", 11);
  box(ctx, x - w / 2, y - h / 2, w, h * 0.28, 26, hot ? "#d98a2e" : "#b5362f", 11);
  label(ctx, "DESEMBER", x, y - h / 2 + h * 0.19, w * 0.13, "#fff6e8", 800);
  label(ctx, "25", x, y + h * 0.14, w * 0.42, "#1b161e", 900);
  label(ctx, year, x, y + h * 0.38, w * 0.2, hot ? "#9a5a12" : "#594836", 900);
  for (const s of [-0.28, 0.28]) box(ctx, x + s * w - 9, y - h / 2 - 22, 18, 48, 9, "#c9ced6", 7);
}

function drawCalendarJump(ctx: Ctx, frame: number, o: Opts): void {
  const mode = String(o.mode ?? "jump");
  const hotAt = num(o.hotFrame, 30);
  ctx.fillStyle = vertical(ctx, [[0, "#e9e6da"], [0.7, "#d9d4c4"], [1, "#b9a58c"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  glow(ctx, 180, 280, 520, "rgba(255,255,255,0.85)");
  const hot = ease((frame - hotAt) / 10);

  if (mode === "two") {
    label(ctx, "Kusebut…", 540, 360, 62, "#594836", 700);
    calendarCard(ctx, 320, 800, 340, "2023", false);
    calendarCard(ctx, 760, 800 + Math.sin(frame / 9) * 6, 340, "2025", hot > 0);
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 16;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(470, 560);
    ctx.quadraticCurveTo(540, 500, 610, 560);
    ctx.stroke();
    const s = 0.8 + hot * 0.2;
    ctx.save();
    ctx.translate(540, 1240);
    ctx.scale(s, s);
    box(ctx, -290, -105, 580, 190, 40, "#fff8e6", 12);
    label(ctx, "2 TAHUN?", 0, 28, 104, "#1b161e", 900);
    ctx.restore();
  } else if (mode === "jump") {
    label(ctx, "Kalender bilang…", 540, 320, 58, "#594836", 700);
    const years = ["2023", "2024", "2025", "2026"];
    years.forEach((year, i) => {
      const p = ease((frame - i * 9) / 12);
      if (p <= 0) return;
      const x = 180 + i * 240;
      const y = 700 + (i % 2) * 130 + (1 - p) * -90;
      ctx.save();
      ctx.globalAlpha = p;
      calendarCard(ctx, x, y, 212, year, i === 0 || (i === 3 && hot > 0));
      ctx.restore();
    });
    // busur lompatan 2023 -> 2026
    const arc = ease((frame - 30) / 22);
    if (arc > 0) {
      ctx.strokeStyle = "#b5362f";
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let i = 0; i <= 40 * arc; i++) {
        const t = i / 40;
        const x = 180 + t * 720;
        const y = 560 - Math.sin(t * Math.PI) * 180 + t * 130;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(540, 1230);
    ctx.scale(0.9 + hot * 0.1, 0.9 + hot * 0.1);
    box(ctx, -380, -130, 760, 260, 48, hot > 0 ? "#ffd36a" : "#fff8e6", 13);
    label(ctx, "2023 → 2026", 0, -22, 72, "#1b161e", 900);
    label(ctx, hot > 0 ? "3 TAHUN" : "? TAHUN", 0, 88, 96, hot > 0 ? "#8a1f18" : "#1b161e", 900);
    ctx.restore();
  } else {
    // "cut": satu tahun penuh terpotong dari ingatan
    const shake = frame >= hotAt && frame < hotAt + 14 ? Math.sin(frame * 3.1) * 14 : 0;
    ctx.fillStyle = "rgba(24,18,32,0.82)";
    ctx.fillRect(0, 0, 1080, 1920);
    label(ctx, "INGATANKU", 540, 340, 68, "#e8dccb", 900);
    box(ctx, -40, 560, 1160, 600, 0, "#141019", 14);
    for (let i = 0; i < 14; i++) {
      box(ctx, 10 + i * 80, 590, 44, 44, 10, "#e8dccb", 0.01);
      box(ctx, 10 + i * 80, 1088, 44, 44, 10, "#e8dccb", 0.01);
    }
    const drop = ease((frame - hotAt - 6) / 22);
    for (let i = 0; i < 3; i++) {
      const lost = i === 1;
      const x = 60 + i * 340 + (lost ? 0 : (i === 0 ? 1 : -1) * ease((frame - hotAt - 26) / 30) * 26);
      const y = 670 + (lost ? drop * 560 : 0);
      ctx.save();
      ctx.translate(x + 140 + (lost ? 0 : shake * 0.3), y + 190);
      ctx.rotate(lost ? drop * 0.38 : 0);
      box(ctx, -140, -190, 280, 380, 18, "#f6ecd8", 11);
      box(ctx, -116, -166, 232, 260, 10, i === 0 ? "#8a5a76" : i === 1 ? "#4a5670" : "#5f7a86", 8);
      if (lost && frame >= hotAt) {
        for (let k = 0; k < 120; k++) {
          ctx.fillStyle = rand(k + Math.floor(frame / 2) * 7) > 0.5 ? "#f4f8ff" : "#2a2d36";
          ctx.fillRect(-116 + rand(k * 3 + Math.floor(frame / 2)) * 220, -166 + rand(k * 5 + Math.floor(frame / 2)) * 250, 18, 8);
        }
      } else {
        oval(ctx, -30, -60, 40, 40, "#ffd9a0", 8);
        box(ctx, -86, 0, 172, 92, 36, "#332c44", 8);
      }
      label(ctx, lost && frame >= hotAt ? "? ? ?" : "kenangan", 0, 148, 44, "#1b161e", 800);
      ctx.restore();
    }
    // garis potong
    const cut = ease((frame - hotAt + 8) / 10);
    if (cut > 0) {
      ctx.strokeStyle = "#ff5a48";
      ctx.lineWidth = 12;
      ctx.setLineDash([34, 22]);
      for (const x of [385, 695]) {
        ctx.beginPath();
        ctx.moveTo(x, 520);
        ctx.lineTo(x, 520 + 700 * cut);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (drop > 0.4) {
      ctx.save();
      ctx.globalAlpha = ease((drop - 0.4) / 0.6);
      box(ctx, 190, 1260, 700, 160, 40, "#ffd36a", 12);
      label(ctx, "1 TAHUN HILANG", 540, 1366, 76, "#1b161e", 900);
      ctx.restore();
    }
  }
}

// ------------------------------------------------------------- radio di meja

const DESK_RADIO = { x: 540, y: 1050, width: 720 } as const;
const DESK_K = DESK_RADIO.width / RADIO_TUA.unitsW;
const DIAL_C: [number, number] = [
  DESK_RADIO.x - DESK_RADIO.width / 2 + (RADIO_TUA.dial.x + RADIO_TUA.dial.w / 2) * DESK_K,
  DESK_RADIO.y - (RADIO_TUA.unitsH * DESK_K) / 2 + (RADIO_TUA.dial.y + RADIO_TUA.dial.h / 2) * DESK_K,
];

function deskSurface(ctx: Ctx, night: boolean): void {
  box(ctx, -600, 1262, 2280, 900, 0, night ? "#4a2c22" : "#a86c40", 14);
  ctx.strokeStyle = night ? "rgba(10,6,10,0.55)" : "rgba(60,30,16,0.45)";
  ctx.lineWidth = 7;
  for (let y = 1360; y < 2100; y += 130) {
    ctx.beginPath();
    ctx.moveTo(-600, y);
    ctx.bezierCurveTo(160, y - 24, 720, y + 28, 1680, y - 8);
    ctx.stroke();
  }
}

function nightWindow(ctx: Ctx, frame: number, x: number, y: number, w: number, h: number): void {
  box(ctx, x, y, w, h, 10, "#1c3562", 18);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 9, y + 9, w - 18, h - 18);
  ctx.clip();
  glow(ctx, x + w * 0.25, y + h * 0.7, 110, "rgba(255,190,96,0.4)");
  glow(ctx, x + w * 0.78, y + h * 0.55, 120, "rgba(110,160,255,0.45)");
  for (let i = 0; i < 70; i++) {
    const slide = i % 5 === 0;
    const dx = x + rand(i + 4) * w;
    const dy = y + ((rand(i + 40) * h + (slide ? frame * (2.4 + (i % 3)) : 0)) % h);
    ctx.fillStyle = "rgba(196,222,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(dx, dy, 4 + (i % 3) * 2, (4 + (i % 3) * 2) * (slide ? 2 : 1.2), 0, 0, Math.PI * 2);
    ctx.fill();
    if (slide) {
      ctx.fillStyle = "rgba(150,190,245,0.35)";
      ctx.fillRect(dx - 2, dy - 46, 4, 44);
    }
  }
  ctx.restore();
  box(ctx, x + w / 2 - 8, y, 16, h, 3, INK_COLOR, 2);
  box(ctx, x, y + h / 2 - 8, w, 16, 3, INK_COLOR, 2);
}

function drawRadioDesk(ctx: Ctx, frame: number, o: Opts): void {
  const night = o.variant === "night";
  const igniteAt = num(o.igniteFrame, -1);
  const lit =
    igniteAt >= 0 &&
    frame >= igniteAt &&
    !(frame >= igniteAt + 3 && frame < igniteAt + 6) &&
    !(frame >= igniteAt + 9 && frame < igniteAt + 11);
  const z0 = num(o.zoom, 1);
  const zoom = z0 * (1 + Math.min(0.07, frame * 0.0009));
  const onDial = o.focus === "dial";

  ctx.fillStyle = night ? "#141c33" : "#e9e6da";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  zoomTo(ctx, onDial ? DIAL_C[0] - 70 : 540, onDial ? DIAL_C[1] + 30 : 900, zoom);
  if (night) {
    nightWindow(ctx, frame, 300, 250, 480, 470);
  } else {
    box(ctx, 300, 250, 480, 470, 10, "#bfe4fb", 18);
    for (const [cx, cy, r] of [[420, 380, 56], [480, 360, 42], [670, 520, 48], [720, 510, 36]]) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    box(ctx, 532, 250, 16, 470, 3, INK_COLOR, 2);
    box(ctx, 300, 477, 480, 16, 3, INK_COLOR, 2);
    glow(ctx, 140, 380, 560, "rgba(255,255,255,0.7)");
  }
  // stopkontak dinding yang kosong: radio tidak pernah tersambung kabel
  box(ctx, 132, 610, 118, 150, 18, night ? "#b9bdca" : "#f4f1ea", 9);
  oval(ctx, 191, 660, 14, 18, "#2a2430", 5);
  oval(ctx, 191, 710, 14, 18, "#2a2430", 5);
  const ringAt = num(o.ringSocketAt, -1);
  if (ringAt >= 0 && frame >= ringAt) {
    ctx.strokeStyle = "#e0a11b";
    ctx.lineWidth = 12;
    ctx.setLineDash([26, 16]);
    ctx.beginPath();
    ctx.ellipse(191, 685, 100 + (1 - ease((frame - ringAt) / 10)) * 50, 118 + (1 - ease((frame - ringAt) / 10)) * 50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  deskSurface(ctx, night);
  ctx.fillStyle = "rgba(14,8,12,0.45)";
  ctx.beginPath();
  ctx.ellipse(560, 1288, 420, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  if (lit) glow(ctx, DIAL_C[0], DIAL_C[1], 620, "rgba(255,170,60,0.55)");
  drawRadioTua(ctx, { ...DESK_RADIO, line: 15, lit, needle: false });
  // lubang colokan daya di sisi bodi (kosong)
  oval(ctx, 872, 1220, 14, 14, "#140c0c", 6);
  // jarum dial
  const swing = lit ? Math.sin(frame / 5) * 30 + Math.sin(frame * 0.9) * 4 : -30;
  ctx.fillStyle = "#d92b24";
  ctx.fillRect(DIAL_C[0] + swing, DIAL_C[1] - 30, 10, 82);
  if (lit) glow(ctx, DIAL_C[0], DIAL_C[1], 250, `rgba(255,214,120,${0.3 + Math.sin(frame / 3) * 0.08})`);
  // gelombang suara dari speaker
  const rings = num(o.ringsAt, -1);
  if (rings >= 0 && frame >= rings) {
    for (let i = 0; i < 3; i++) {
      const p = ((frame - rings + i * 9) % 27) / 27;
      ctx.strokeStyle = `rgba(255,210,122,${(1 - p) * 0.9})`;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(318, 1050, 150 + p * 250, Math.PI * 0.72, Math.PI * 1.28);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (typeof o.tag === "string") {
    const p = ease((frame - num(o.tagFrame, 8)) / 10);
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(540, 450 + (1 - p) * 30);
    ctx.rotate(-0.04);
    box(ctx, -260, -70, 520, 130, 24, "#f6ecd8", 11);
    label(ctx, o.tag, 0, 22, 62, "#8a1f18", 900);
    ctx.restore();
  }

  // overlay teks tipis: rentang siaran darurat
  const startAt = num(o.startFrame, -1);
  const rangeAt = num(o.rangeFrame, -1);
  if (startAt >= 0 && frame >= startAt) {
    const full = rangeAt >= 0 && frame >= rangeAt;
    ctx.save();
    ctx.globalAlpha = ease((frame - startAt) / 8);
    ctx.fillStyle = "rgba(12,10,20,0.62)";
    ctx.beginPath();
    ctx.roundRect(120, 290, 840, 230, 36);
    ctx.fill();
    label(ctx, "SIARAN DARURAT", 540, 366, 34, "#ffd36a", 700);
    label(ctx, full ? "22:00 – 22:20" : "22:00", 540, 468, 92, "#fffdf8", 300);
    ctx.strokeStyle = "rgba(255,253,248,0.45)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(200, 500);
    ctx.lineTo(880, 500);
    ctx.stroke();
    if (full) {
      ctx.strokeStyle = "#ffd36a";
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(200, 500);
      ctx.lineTo(200 + 680 * ease((frame - rangeAt) / 30), 500);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------- punggung radio, baterai, stiker

function thumbHand(ctx: Ctx, x: number, y: number, flip: 1 | -1, sleeve: string): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.beginPath();
  ctx.moveTo(40, 90);
  ctx.lineTo(520, 760);
  ctx.lineTo(230, 900);
  ctx.lineTo(-90, 160);
  ctx.closePath();
  ink(ctx, sleeve, 15);
  box(ctx, -90, -30, 220, 220, 84, "#ecc4a7", 14);
  box(ctx, -130, -86, 92, 170, 44, "#ecc4a7", 13);
  for (let i = 0; i < 3; i++) box(ctx, -140 + i * 26, 70 + i * 46, 130, 56, 28, i ? "#d9ad8f" : "#ecc4a7", 12);
  ctx.restore();
}

function rustPatch(ctx: Ctx, cx: number, cy: number, seed: number, r: number): void {
  for (let i = 0; i < 16; i++) {
    const a = rand(seed + i) * Math.PI * 2;
    const d = rand(seed + i + 30) * r;
    const size = 8 + rand(seed + i + 60) * 20;
    ctx.fillStyle = i % 3 === 0 ? "#dfe8d4" : i % 3 === 1 ? "#a9522a" : "#7a3a1e";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d * 0.7, cy + Math.sin(a) * d, size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function battery(ctx: Ctx, x: number, y: number, flip: boolean): void {
  box(ctx, x, y, 420, 116, 26, "#8a8f98", 11);
  box(ctx, x + (flip ? 40 : 110), y, 270, 116, 4, "#3f5874", 9);
  label(ctx, "AA · 1,5V", x + (flip ? 175 : 245), y + 74, 40, "#cfd8e4", 700);
  box(ctx, flip ? x - 26 : x + 420, y + 36, 26, 44, 6, "#c9ced6", 9);
  rustPatch(ctx, flip ? x + 12 : x + 406, y + 58, flip ? 11 : 71, 58);
  ctx.fillStyle = "rgba(169,82,42,0.55)";
  ctx.fillRect(x + 90 + (flip ? 190 : 0), y + 8, 54, 26);
}

const BACK = { x: 130, y: 640, w: 820, h: 530 } as const;
const BAY = { x: 285, y: 765, w: 510, h: 310 } as const;

function radioRear(ctx: Ctx, coverShift: number, coverTilt: number, showCover: boolean): void {
  // antena (tercermin dari belakang) dan handle
  ctx.lineCap = "round";
  for (const [color, width] of [[INK_COLOR, 34], ["#c9d3df", 18]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(220, 650);
    ctx.lineTo(70, 360);
    ctx.stroke();
  }
  for (const [color, width] of [[INK_COLOR, 78], ["#5f3420", 52]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(280, 660);
    ctx.lineTo(310, 545);
    ctx.lineTo(770, 545);
    ctx.lineTo(800, 660);
    ctx.stroke();
  }
  box(ctx, BACK.x, BACK.y, BACK.w, BACK.h, 44, vertical(ctx, [[0, "#a9683e"], [1, "#6f3f26"]], BACK.y, BACK.y + BACK.h), 16);
  ctx.strokeStyle = "rgba(40,18,10,0.35)";
  ctx.lineWidth = 7;
  for (let y = BACK.y + 60; y < BACK.y + BACK.h; y += 92) {
    ctx.beginPath();
    ctx.moveTo(BACK.x + 20, y);
    ctx.bezierCurveTo(360, y - 20, 700, y + 24, BACK.x + BACK.w - 20, y - 6);
    ctx.stroke();
  }
  for (const [sx, sy] of [[180, 690], [900, 690], [180, 1120], [900, 1120]]) {
    oval(ctx, sx, sy, 24, 24, "#b9b1a4", 8);
    box(ctx, sx - 14, sy - 3, 28, 6, 2, INK_COLOR, 1);
  }
  box(ctx, BAY.x, BAY.y, BAY.w, BAY.h, 26, "#1a100c", 13);
  battery(ctx, 330, 790, false);
  battery(ctx, 330, 934, true);
  if (showCover) {
    ctx.save();
    ctx.translate(540, 920 + coverShift);
    ctx.rotate(coverTilt);
    box(ctx, -275, -175, 550, 350, 32, "#8a5334", 14);
    for (let i = 0; i < 5; i++) box(ctx, -190, -90 + i * 40, 380, 14, 7, "#5f3420", 0.01);
    box(ctx, -80, 118, 160, 40, 18, "#5f3420", 9);
    ctx.restore();
  }
}

function teaStamp(ctx: Ctx, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.18);
  ctx.globalAlpha = 0.66;
  ctx.strokeStyle = "#9a3a2c";
  ctx.lineWidth = 10;
  for (const rr of [r, r * 0.7]) {
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#9a3a2c";
  ctx.font = `900 ${r * 0.21}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  const ring = (text: string, start: number, span: number, flip: boolean) => {
    [...text].forEach((ch, i) => {
      const a = start + (span * i) / Math.max(1, text.length - 1);
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, flip ? r * 0.92 : -r * 0.78);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
  };
  ring("KEDAI TEH", -1.0, 2.0, false);
  ring("BUKIT", 0.55, -1.1, true);
  // cangkir kecil
  ctx.beginPath();
  ctx.moveTo(-r * 0.32, -r * 0.08);
  ctx.lineTo(r * 0.26, -r * 0.08);
  ctx.quadraticCurveTo(r * 0.22, r * 0.34, -r * 0.03, r * 0.34);
  ctx.quadraticCurveTo(-r * 0.28, r * 0.34, -r * 0.32, -r * 0.08);
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(r * 0.28, r * 0.08, r * 0.12, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  for (const sx of [-r * 0.14, r * 0.06]) {
    ctx.beginPath();
    ctx.moveTo(sx, -r * 0.18);
    ctx.quadraticCurveTo(sx - r * 0.12, -r * 0.3, sx, -r * 0.42);
    ctx.stroke();
  }
  ctx.restore();
  // bagian cap yang pudar
  ctx.fillStyle = "rgba(231,214,170,0.55)";
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.arc(cx + (rand(i + 7) - 0.5) * r * 2, cy + (rand(i + 17) - 0.5) * r * 2, 4 + rand(i) * 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSticker(ctx: Ctx, frame: number, o: Opts): void {
  // bagian dalam tutup baterai yang dibalik
  box(ctx, 120, 540, 840, 690, 52, "#6f3f26", 17);
  box(ctx, 160, 580, 760, 610, 34, "#5a311f", 8);
  for (const x of [230, 850]) box(ctx, x - 40, 1170, 80, 46, 12, "#8a5334", 9);
  ctx.save();
  ctx.translate(540, 880);
  ctx.rotate(-0.025);
  ctx.translate(-540, -880);
  box(ctx, 200, 650, 680, 470, 18, "#e7d6aa", 11);
  // noda usia & lingkaran teh
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(138,96,50,${0.08 + rand(i) * 0.16})`;
    ctx.beginPath();
    ctx.arc(215 + rand(i + 3) * 650, 665 + rand(i + 9) * 440, 3 + rand(i + 5) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(146,92,40,0.35)";
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(330, 1035, 74, 0.2, Math.PI * 1.75);
  ctx.stroke();
  const marker = (x: number, w: number, at: number) => {
    const p = ease((frame - at) / 10);
    if (p <= 0) return;
    ctx.fillStyle = "rgba(255,200,60,0.75)";
    ctx.fillRect(x, 802, w * p, 110);
  };
  marker(232, 140, num(o.codeFrame, 1e9));
  marker(448, 418, num(o.dateFrame, 1e9));
  label(ctx, "KODE FREKUENSI", 540, 738, 40, "#7a5a32", 800);
  box(ctx, 250, 760, 580, 6, 3, "#7a5a32", 0.01);
  label(ctx, "J3 / DES-23", 545, 895, 110, "#2c2018", 900, 640);
  teaStamp(ctx, 700, 1012, 98);
  // lakban sobek
  ctx.fillStyle = "rgba(214,196,150,0.7)";
  ctx.fillRect(170, 640, 150, 52);
  ctx.fillRect(780, 1086, 130, 48);
  ctx.restore();
}

function drawRadioBack(ctx: Ctx, frame: number, o: Opts): void {
  const mode = String(o.mode ?? "open");
  ctx.fillStyle = vertical(ctx, [[0, "#d9d4c4"], [0.18, "#c9a075"], [1, "#8f5a36"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.strokeStyle = "rgba(60,30,16,0.4)";
  ctx.lineWidth = 8;
  for (let y = 300; y < 1920; y += 170) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(300, y - 28, 700, y + 32, 1080, y - 8);
    ctx.stroke();
  }
  glow(ctx, 150, 250, 700, "rgba(255,255,255,0.45)");
  const drift = 1 + Math.min(0.08, frame * 0.001);
  const sleeve = "#3d6473";

  if (mode === "open") {
    const p = ease((frame - num(o.openFrame, 8)) / 24);
    ctx.save();
    zoomTo(ctx, 540, 900, drift);
    radioRear(ctx, p * 430, p * 0.16, true);
    thumbHand(ctx, 700 + p * 40, 1060 + p * 430, 1, sleeve);
    ctx.restore();
  } else if (mode === "battery") {
    const hot = ease((frame - num(o.hotFrame, 32)) / 10);
    ctx.save();
    zoomTo(ctx, 540, 920, 1.34 * drift);
    radioRear(ctx, 0, 0, false);
    if (hot > 0) {
      ctx.strokeStyle = `rgba(255,190,70,${0.65 + 0.35 * Math.sin(frame / 4)})`;
      ctx.lineWidth = 12;
      for (const [x, y] of [[742, 848], [336, 992]]) {
        ctx.beginPath();
        ctx.arc(x, y, 66 + (1 - hot) * 40, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  } else {
    const stamp = mode === "stamp";
    const code = mode === "code";
    const rise = ease(frame / 14);
    ctx.save();
    zoomTo(
      ctx,
      stamp ? 592 : 540,
      stamp ? 990 : code ? 860 : 900,
      (stamp ? 1.22 : code ? 1.24 : 1.0) * drift
    );
    ctx.translate(0, mode === "sticker" ? (1 - rise) * 260 : 0);
    drawSticker(ctx, frame, o);
    thumbHand(ctx, 930, 1130, 1, sleeve);
    thumbHand(ctx, 150, 1130, -1, sleeve);
    if (stamp) {
      const p = ease((frame - num(o.hotFrame, 26)) / 10);
      if (p > 0) {
        ctx.strokeStyle = `rgba(255,190,60,${0.9 * p})`;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(700, 1012, 132 + (1 - p) * 60, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// ------------------------------------------------------------- lapak bekas

function drawFleaMarket(ctx: Ctx, frame: number, o: Opts): void {
  ctx.fillStyle = vertical(ctx, [[0, "#c9b79a"], [1, "#8d765c"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  zoomTo(ctx, 540, 930, 1 + Math.min(0.1, frame * 0.0012));
  // dinding seng + tenda lapak
  for (let x = -100; x < 1200; x += 96) box(ctx, x, 180, 92, 860, 6, x % 192 ? "#8b8f8a" : "#9a9e97", 6);
  for (let i = -1; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 140, -100);
    ctx.lineTo(i * 140 + 140, -100);
    ctx.lineTo(i * 140 + 140, 240);
    ctx.quadraticCurveTo(i * 140 + 70, 320, i * 140, 240);
    ctx.closePath();
    ink(ctx, i % 2 ? "#e9dcc0" : "#a85440", 9);
  }
  box(ctx, 240, 360, 600, 150, 20, "#6b4a2c", 13);
  label(ctx, "LAPAK BEKAS", 540, 462, 76, "#f6ecd8", 900);
  // meja beralas kain
  box(ctx, -80, 1180, 1240, 180, 12, "#6f7d5c", 13);
  box(ctx, -80, 1340, 1240, 700, 0, "#59664a", 13);
  for (let x = -40; x < 1120; x += 130) box(ctx, x, 1360, 8, 560, 4, "#4a563e", 0.01);
  // jam weker
  oval(ctx, 170, 1080, 112, 112, "#b5362f", 13);
  oval(ctx, 170, 1080, 80, 80, "#f6ecd8", 8);
  for (const s of [-1, 1]) oval(ctx, 170 + s * 76, 962, 40, 34, "#c9ced6", 9);
  box(ctx, 164, 1024, 12, 62, 6, INK_COLOR, 1);
  box(ctx, 166, 1074, 46, 11, 5, INK_COLOR, 1);
  // ceret
  oval(ctx, 918, 1100, 108, 98, "#8aa0a8", 13);
  box(ctx, 866, 976, 104, 44, 18, "#6f8088", 10);
  box(ctx, 794, 1062, 66, 30, 12, "#8aa0a8", 10);
  // kaset & buku
  for (let i = 0; i < 3; i++) {
    box(ctx, 90 + i * 16, 1352 - i * 52, 250, 52, 8, ["#3f6c9e", "#d9a441", "#7a5a76"][i], 9);
    box(ctx, 760 - i * 14, 1360 - i * 46, 240, 46, 6, ["#7a2e26", "#efe4d0", "#3f7466"][i], 9);
  }
  ctx.fillStyle = "rgba(14,8,12,0.45)";
  ctx.beginPath();
  ctx.ellipse(548, 1250, 310, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  const radio = { x: 530, y: 1060, width: 540 };
  const k = radio.width / RADIO_TUA.unitsW;
  const dial: [number, number] = [
    radio.x - radio.width / 2 + (RADIO_TUA.dial.x + RADIO_TUA.dial.w / 2) * k,
    radio.y - (RADIO_TUA.unitsH * k) / 2 + (RADIO_TUA.dial.y + RADIO_TUA.dial.h / 2) * k,
  ];
  const lockAt = num(o.lockFrame, 50);
  const locked = ease((frame - lockAt) / 9);
  if (locked > 0) glow(ctx, dial[0], dial[1], 340, `rgba(255,170,60,${0.55 * locked})`);
  drawRadioTua(ctx, { ...radio, line: 14, lit: locked > 0 });
  // label harga menggantung di handle
  ctx.save();
  ctx.translate(400, 850);
  ctx.rotate(0.12 + Math.sin(frame / 14) * 0.06);
  box(ctx, -3, 0, 6, 70, 3, INK_COLOR, 1);
  box(ctx, -86, 66, 172, 96, 12, "#f6ecd8", 9);
  label(ctx, "BEKAS", 0, 130, 46, "#8a1f18", 900);
  ctx.restore();
  if (locked > 0) {
    ctx.save();
    ctx.translate(dial[0], dial[1] - 175 - (1 - locked) * 90);
    ctx.globalAlpha = locked;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 46;
    ctx.beginPath();
    ctx.arc(0, -34, 44, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = "#e4ebf3";
    ctx.lineWidth = 24;
    ctx.stroke();
    box(ctx, -76, -36, 152, 126, 24, "#ffd36a", 12);
    oval(ctx, 0, 18, 15, 15, INK_COLOR, 2);
    box(ctx, -6, 22, 12, 36, 4, INK_COLOR, 1);
    ctx.restore();
  }
  ctx.restore();
}

// ------------------------------------------------------------- papan patah & seng

function platformPlanks(ctx: Ctx, top: number): void {
  for (let i = 0, y = top; y < 2100; i++) {
    const h = 74 + i * 14;
    box(ctx, -400, y, 1880, h, 0, i % 2 ? "#8d7a6c" : "#7f6d61", 9);
    for (let k = 0; k < 3; k++) box(ctx, -300 + rand(i * 7 + k) * 1600, y + 4, 9, h - 8, 3, "#3c3035", 0.01);
    oval(ctx, 120 + rand(i + 3) * 820, y + h * 0.5, 11, 8, "#4a3a3c", 4);
    y += h;
  }
}

function drawBrokenPlank(ctx: Ctx, frame: number, o: Opts): void {
  const mode = String(o.mode ?? "break");
  ctx.fillStyle = "#7f6d61";
  ctx.fillRect(0, 0, 1080, 1920);
  const danger = mode === "danger";
  ctx.save();
  zoomTo(ctx, 540, 960, (mode === "patch" ? 1.12 : 1) * (1 + Math.min(0.12, frame * 0.0015)));
  overcastSky(ctx, frame, 520);
  for (let x = 20; x < 1100; x += 112) box(ctx, x, 300, 26, 250, 6, "#8a4f38", 8);
  box(ctx, -40, 290, 1160, 42, 10, "#8a4f38", 10);
  platformPlanks(ctx, 540);
  box(ctx, 150, 372, 350, 92, 14, "#e9e2cd", 10);
  label(ctx, "PERON SELATAN", 325, 434, 36, "#1b161e", 900);

  // lubang bergerigi: tanah di bawahnya ambles
  const hole: [number, number][] = [
    [225, 955], [330, 900], [372, 952], [480, 902], [556, 940], [688, 888], [742, 958], [866, 936],
    [826, 1052], [884, 1122], [770, 1132], [742, 1222], [640, 1178], [548, 1240], [470, 1180], [356, 1224], [326, 1132], [214, 1110], [272, 1038],
  ];
  const path = () => {
    ctx.beginPath();
    hole.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };
  path();
  ink(ctx, "#120b10", 16);
  ctx.save();
  path();
  ctx.clip();
  oval(ctx, 540, 1215, 300, 90, "#3a2a24", 8);
  for (let i = 0; i < 14; i++) oval(ctx, 300 + rand(i + 1) * 480, 1150 + rand(i + 8) * 90, 18 + rand(i) * 26, 14, "#4d3a30", 5);
  ctx.restore();
  // serpihan ujung papan
  const splinter = (x: number, y: number, dx: number, dy: number, color: string) => {
    ctx.beginPath();
    ctx.moveTo(x, y - 34);
    ctx.lineTo(x + dx, y + dy);
    ctx.lineTo(x, y + 30);
    ctx.closePath();
    ink(ctx, color, 9);
  };
  splinter(232, 990, 190, 46, "#a38d7a");
  splinter(236, 1084, 126, 18, "#8d7a6c");
  splinter(850, 988, -170, 64, "#a38d7a");
  splinter(858, 1108, -118, -4, "#8d7a6c");

  if (mode !== "break") {
    const slide = mode === "patch" ? ease((frame - 2) / 16) : 1;
    ctx.save();
    ctx.translate(652 + (1 - slide) * 600, 1050);
    ctx.rotate(0.09);
    box(ctx, -250, -175, 500, 350, 10, "rgba(12,8,14,0.45)", 0.01);
    ctx.translate(-10, -16);
    box(ctx, -250, -175, 500, 350, 10, "#aab3ba", 13);
    for (let x = -220; x < 240; x += 62) {
      box(ctx, x, -168, 28, 336, 8, "#c9d0d6", 5);
    }
    ctx.fillStyle = "rgba(150,82,44,0.5)";
    for (let i = 0; i < 9; i++) ctx.fillRect(-230 + rand(i + 2) * 440, -160 + rand(i + 12) * 180, 14, 50 + rand(i) * 120);
    for (const [x, y] of [[-218, -144], [218, -144], [-218, 144], [218, 144], [0, -144], [0, 144]]) oval(ctx, x, y, 17, 17, "#8a4f38", 7);
    ctx.restore();
  } else {
    // paku lepas
    for (const [x, y, r] of [[760, 1262, 0.7], [300, 866, -0.4]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      box(ctx, -52, -7, 104, 14, 5, "#8a4f38", 6);
      oval(ctx, -54, 0, 13, 18, "#a9602f", 6);
      ctx.restore();
    }
  }

  if (danger) {
    const pulse = 0.55 + 0.45 * Math.sin(frame / 4);
    ctx.strokeStyle = `rgba(255,72,52,${pulse})`;
    ctx.lineWidth = 14;
    ctx.setLineDash([42, 26]);
    ctx.beginPath();
    ctx.ellipse(548, 1056, 420, 260, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const crack = ease((frame - num(o.crackFrame, 26)) / 18);
    if (crack > 0) {
      ctx.strokeStyle = INK_COLOR;
      ctx.lineCap = "round";
      for (const pts of [
        [[224, 1108], [150, 1170], [170, 1250], [70, 1340]],
        [[880, 1122], [950, 1200], [920, 1290], [1030, 1380]],
        [[548, 1240], [520, 1320], [580, 1390], [540, 1500]],
      ]) {
        ctx.lineWidth = 15;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
          const p = clamp01(crack * (pts.length - 1) - (i - 1));
          if (p <= 0) break;
          ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * p, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * p);
        }
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  if (danger) {
    ctx.fillStyle = "rgba(20,10,18,0.16)";
    ctx.fillRect(0, 0, 1080, 1920);
  }
}

// ------------------------------------------------------------- arsip petugas

function drawClosureArchive(ctx: Ctx, frame: number, o: Opts): void {
  const mode = String(o.mode ?? "board");
  ctx.fillStyle = "#c2c9cf";
  ctx.fillRect(0, 0, 1080, 1920);
  overcastSky(ctx, frame, 1100);
  platformPlanks(ctx, 1340);

  if (mode === "board") {
    ctx.save();
    zoomTo(ctx, 540, 900, 1 + Math.min(0.1, frame * 0.0012));
    for (const x of [220, 830]) box(ctx, x, 420, 44, 1000, 8, "#6b737e", 11);
    box(ctx, 90, 420, 900, 560, 30, "#2a3c47", 18);
    box(ctx, 122, 452, 836, 496, 18, "#44606c", 8);
    for (const [x, y] of [[154, 484], [926, 484], [154, 916], [926, 916]]) oval(ctx, x, y, 17, 17, "#b9c6c9", 7);
    ctx.fillStyle = "rgba(138,74,42,0.75)";
    for (const [x, y, rx, ry] of [[900, 462, 100, 34], [180, 940, 120, 32], [132, 520, 30, 70]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    label(ctx, "JALUR 3", 540, 612, 150, "#eef2f4", 900);
    box(ctx, 220, 656, 640, 9, 4, INK_COLOR, 0.01);
    label(ctx, "DITUTUP PERMANEN", 540, 762, 70, "#ff8a72", 900, 760);
    label(ctx, "SEJAK 2023", 540, 862, 70, "#f6ecd8", 900);
    // kertas terselip, lalu ditarik keluar
    const pull = ease((frame - num(o.pullFrame, 40)) / 22);
    ctx.save();
    ctx.translate(760 - pull * 210, 978 + pull * 215);
    ctx.rotate(-0.22 + pull * 0.18);
    const w = 190 + pull * 140;
    const h = 210 + pull * 170;
    box(ctx, -w / 2, -h / 2, w, h, 10, "#e9d9ae", 10);
    for (let i = 0; i < 5; i++) box(ctx, -w / 2 + 26, -h / 2 + 52 + i * (h - 80) / 5, w - 52 - (i % 2) * 40, 11, 5, "#6b5640", 0.01);
    ctx.restore();
    // bingkai bawah papan menutupi ujung kertas sebelum ditarik
    if (pull < 0.15) box(ctx, 90, 940, 900, 40, 12, "#2a3c47", 12);
    if (frame >= num(o.pullFrame, 40) - 14) {
      const a = ease((frame - num(o.pullFrame, 40) + 14) / 14);
      thumbHand(ctx, 860 - pull * 220 + (1 - a) * 420, 1080 + pull * 230 + (1 - a) * 300, 1, "#3f473e");
    }
    ctx.restore();
    return;
  }

  ctx.fillStyle = "rgba(24,20,30,0.45)";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  zoomTo(ctx, 540, 860, 1 + Math.min(0.09, frame * 0.0011));
  ctx.translate(540, 870);
  ctx.rotate(-0.018);
  ctx.translate(-540, -870);
  box(ctx, 110, 300, 860, 1150, 18, "#e9d9ae", 14);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(138,96,50,${0.07 + rand(i) * 0.13})`;
    ctx.beginPath();
    ctx.arc(130 + rand(i + 3) * 820, 320 + rand(i + 9) * 1100, 3 + rand(i + 5) * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, "CATATAN PETUGAS", 540, 440, 70, "#3a2a1c", 900);
  label(ctx, "Peron Jalur 3 · Ujung Selatan", 540, 512, 40, "#6b5640", 700);
  box(ctx, 190, 545, 700, 8, 4, "#6b5640", 0.01);
  const lines: [string, number, number, number][] = [
    ["Malam 25 Desember 2023", 660, 62, num(o.dateFrame, 1e9)],
    ["Badai.", 790, 66, num(o.stormFrame, 1e9)],
    ["Tanah ambles.", 920, 66, num(o.slumpFrame, 1e9)],
    ["Listrik padam.", 1050, 66, 1e9],
    ["Kereta terakhir melintas.", 1180, 60, 1e9],
  ];
  for (const [text, y, size, at] of lines) {
    const p = ease((frame - at) / 10);
    ctx.font = `800 ${size}px system-ui, sans-serif`;
    const w = Math.min(760, ctx.measureText(text).width);
    if (p > 0) {
      ctx.fillStyle = "rgba(255,190,50,0.7)";
      ctx.fillRect(540 - w / 2 - 10, y - size * 0.84, (w + 20) * p, size * 1.1);
    }
    label(ctx, text, 540, y, size, "#1b161e", 800, 760);
  }
  ctx.save();
  ctx.translate(760, 1330);
  ctx.rotate(-0.2);
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = "#9a3a2c";
  ctx.lineWidth = 9;
  ctx.strokeRect(-110, -52, 220, 104);
  label(ctx, "ARSIP", 0, 22, 62, "#9a3a2c", 900);
  ctx.restore();
  ctx.restore();
}

// ------------------------------------------------------------- badai & kereta terakhir

function drawStormTrain(ctx: Ctx, frame: number, o: Opts): void {
  const bell = o.mode === "bell";
  const dieAt = num(o.dieFrame, 1e9);
  const trainAt = num(o.trainFrame, 30);
  const dead = frame >= dieAt;
  const stutter = !dead && frame >= dieAt - 12 && Math.floor(frame / 3) % 2 === 0;
  const lampOn = !dead && !stutter;

  ctx.fillStyle = vertical(ctx, [[0, "#060a1c"], [0.55, dead ? "#0d1530" : "#1a2a52"], [1, "#05070f"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  const shake = !bell && frame >= trainAt ? Math.sin(frame * 2.3) * 5 : 0;
  ctx.save();
  ctx.translate(shake, shake * 0.5);
  // bukit
  ctx.beginPath();
  ctx.moveTo(-40, 1100);
  ctx.lineTo(-40, 820);
  ctx.quadraticCurveTo(260, 640, 560, 830);
  ctx.quadraticCurveTo(840, 700, 1120, 790);
  ctx.lineTo(1120, 1100);
  ctx.closePath();
  ink(ctx, "#0c1330", 8);

  if (bell) {
    // kereta mendekat: lampu sorot membesar dari kejauhan
    const p = clamp01((frame - trainAt) / 50);
    const cx = 540;
    const s = 0.2 + p * p * 1.5;
    if (frame >= trainAt) {
      glow(ctx, cx, 1010, 200 + 620 * p, `rgba(255,236,170,${0.35 + 0.45 * p})`);
      box(ctx, cx - 160 * s, 1060 - 340 * s, 320 * s, 340 * s, 70 * s, "#2a3450", 12);
      box(ctx, cx - 120 * s, 1060 - 300 * s, 240 * s, 110 * s, 20 * s, "#ffd98a", 8);
      for (const side of [-1, 1]) {
        oval(ctx, cx + side * 90 * s, 1060 - 90 * s, 36 * s, 36 * s, "#fff6da", 8);
        glow(ctx, cx + side * 90 * s, 1060 - 90 * s, 110 * s + 40, "rgba(255,240,190,0.75)");
      }
    }
  } else if (frame >= trainAt) {
    const x = 1150 - (frame - trainAt) * 42;
    for (let c = 0; c < 4; c++) {
      const cx = x + c * 560;
      box(ctx, cx, 760, 540, 300, 44, "#26314c", 13);
      for (let w = 0; w < 4; w++) box(ctx, cx + 40 + w * 122, 812, 96, 108, 14, "#ffd98a", 9);
      box(ctx, cx + 10, 978, 520, 26, 8, "#a85440", 6);
      for (const wx of [90, 190, 350, 450]) oval(ctx, cx + wx, 1066, 36, 36, "#141019", 9);
    }
    glow(ctx, x - 30, 930, 380, "rgba(255,236,170,0.75)");
  }
  // rel & peron
  box(ctx, -40, 1090, 1160, 26, 6, "#48566a", 8);
  box(ctx, -40, 1150, 1160, 30, 6, "#48566a", 8);
  for (let x = -20; x < 1100; x += 90) box(ctx, x, 1108, 44, 66, 4, "#2a1f24", 5);
  platformPlanksDark(ctx, 1230);
  box(ctx, -40, 1216, 1160, 20, 5, "#8a7c4a", 6);

  // lampu peron
  for (const [x, side] of [[150, 1], [930, -1]] as const) {
    box(ctx, x - 14, 420, 28, 850, 8, "#2a3450", 9);
    const sway = Math.sin(frame / 7 + x) * 16;
    const hx = x + side * 110 + sway;
    for (const [color, width] of [[INK_COLOR, 24], ["#2a3450", 12]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, 430);
      ctx.quadraticCurveTo(x + side * 60, 380, hx, 440);
      ctx.stroke();
    }
    if (lampOn) glow(ctx, hx, 500, 330, "rgba(255,196,100,0.6)");
    box(ctx, hx - 56, 436, 112, 44, 18, "#35445c", 9);
    oval(ctx, hx, 494, 30, 30, lampOn ? "#ffdf95" : "#3c4458", 8);
  }

  if (bell) {
    const bellAt = num(o.bellFrame, 20);
    const t = frame - bellAt;
    const swing = t >= 0 ? Math.sin(t * 0.55) * 0.34 * Math.max(0.35, 1 - t / 90) : 0;
    box(ctx, 250, 240, 580, 46, 14, "#48566a", 11);
    ctx.save();
    ctx.translate(540, 290);
    ctx.rotate(swing);
    box(ctx, -18, 0, 36, 60, 10, "#8a5a34", 9);
    ctx.beginPath();
    ctx.moveTo(-70, 60);
    ctx.bezierCurveTo(-160, 90, -110, 300, -200, 360);
    ctx.lineTo(200, 360);
    ctx.bezierCurveTo(110, 300, 160, 90, 70, 60);
    ctx.closePath();
    ink(ctx, "#d9a441", 15);
    ctx.fillStyle = "rgba(255,246,214,0.55)";
    ctx.fillRect(-76, 110, 34, 200);
    box(ctx, -214, 356, 428, 40, 18, "#b98528", 12);
    oval(ctx, -swing * 260, 430, 40, 40, "#8a5a34", 11);
    ctx.restore();
    if (t >= 0) {
      for (let i = 0; i < 3; i++) {
        const p = ((t + i * 8) % 24) / 24;
        ctx.strokeStyle = `rgba(255,224,150,${(1 - p) * 0.85})`;
        ctx.lineWidth = 12;
        for (const [a0, a1] of [[Math.PI * 0.8, Math.PI * 1.2], [-Math.PI * 0.2, Math.PI * 0.2]]) {
          ctx.beginPath();
          ctx.arc(540, 500, 250 + p * 230, a0, a1);
          ctx.stroke();
        }
      }
    }
  }

  const slumpAt = num(o.slumpFrame, 1e9);
  if (!bell) {
    const p = ease((frame - slumpAt) / 14);
    if (p > 0) {
      ctx.beginPath();
      ctx.moveTo(540 - 250 * p, 1440);
      ctx.lineTo(470, 1390);
      ctx.lineTo(560, 1430);
      ctx.lineTo(540 + 240 * p, 1385);
      ctx.lineTo(620, 1490 + 40 * p);
      ctx.lineTo(500, 1470 + 60 * p);
      ctx.closePath();
      ink(ctx, "#02030a", 12);
    }
  }
  ctx.restore();
  rainStreaks(ctx, frame, 190, 17, 0.5);
  const flashAt = num(o.flashFrame, -100);
  if (frame >= flashAt && frame < flashAt + 8) {
    ctx.fillStyle = `rgba(214,230,255,${0.7 * (1 - (frame - flashAt) / 8)})`;
    ctx.fillRect(0, 0, 1080, 1920);
  }
}

function platformPlanksDark(ctx: Ctx, top: number): void {
  for (let i = 0, y = top; y < 1920; i++) {
    const h = 80 + i * 16;
    box(ctx, -40, y, 1160, h, 0, i % 2 ? "#232c48" : "#1c243c", 8);
    ctx.fillStyle = "rgba(150,186,240,0.16)";
    ctx.beginPath();
    ctx.ellipse(120 + rand(i + 3) * 840, y + h * 0.55, 90 + rand(i) * 130, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    y += h;
  }
}

// ------------------------------------------------------------- jendela hujan malam

function drawRainWindow(ctx: Ctx, frame: number): void {
  ctx.fillStyle = "#1a223c";
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  zoomTo(ctx, 540, 880, 1 + Math.min(0.09, frame * 0.0014));
  box(ctx, 100, 260, 880, 1140, 14, "#4a2c22", 18);
  box(ctx, 150, 310, 780, 1040, 6, "#16284c", 14);
  ctx.save();
  ctx.beginPath();
  ctx.rect(157, 317, 766, 1026);
  ctx.clip();
  glow(ctx, 300, 1110, 240, "rgba(255,190,96,0.5)");
  glow(ctx, 800, 1010, 260, "rgba(110,160,255,0.5)");
  glow(ctx, 610, 1190, 180, "rgba(255,190,96,0.36)");
  rainStreaks(ctx, frame, 60, 6, 0.28);
  // butir yang menempel bertambah: hujan baru mulai mengetuk
  const stuck = 14 + Math.floor(frame * 1.7);
  for (let i = 0; i < Math.min(stuck, 120); i++) {
    const x = 165 + rand(i + 4) * 750;
    const slide = i % 6 === 0;
    const y = 325 + ((rand(i + 40) * 1000 + (slide ? frame * (4 + (i % 4)) : 0)) % 1000);
    const r = 6 + rand(i + 9) * 11;
    if (slide) {
      ctx.fillStyle = "rgba(150,190,245,0.3)";
      ctx.fillRect(x - 3, y - 70, 6, 68);
    }
    ctx.fillStyle = "rgba(188,216,255,0.6)";
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.45, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
  }
  // ketukan: cincin percikan pada kaca
  for (const [at, x, y] of [[3, 420, 640], [12, 700, 520], [21, 330, 900], [28, 760, 820], [36, 520, 560], [44, 620, 960]]) {
    const p = (frame - at) / 9;
    if (p >= 0 && p < 1) {
      ctx.strokeStyle = `rgba(230,242,255,${1 - p})`;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(x, y, 12 + p * 58, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
  box(ctx, 527, 310, 26, 1040, 4, INK_COLOR, 3);
  box(ctx, 150, 817, 780, 26, 4, INK_COLOR, 3);
  box(ctx, 60, 1380, 960, 90, 16, "#6b4128", 14);
  ctx.restore();
}

// ------------------------------------------------------------- jam ponsel

function drawPhoneLock(ctx: Ctx, frame: number, o: Opts): void {
  ctx.fillStyle = vertical(ctx, [[0, "#0a1028"], [0.6, "#1a2748"], [1, "#140f16"]]);
  ctx.fillRect(0, 0, 1080, 1920);
  nightWindow(ctx, frame, 40, 170, 330, 420);
  glow(ctx, 960, 620, 300, "rgba(255,176,80,0.3)");
  ctx.save();
  zoomTo(ctx, 540, 860, 1 + Math.min(0.09, frame * 0.0011));
  const sleeve = "#3f473e";
  ctx.beginPath();
  ctx.moveTo(350, 2100);
  ctx.lineTo(430, 1470);
  ctx.lineTo(760, 1470);
  ctx.lineTo(920, 2100);
  ctx.closePath();
  ink(ctx, sleeve, 16);
  box(ctx, 300, 1140, 560, 400, 150, "#ecc4a7", 14);
  for (let i = 0; i < 4; i++) box(ctx, 190, 740 + i * 130, 150, 100, 50, "#e3b696", 13);
  box(ctx, 250, 250, 580, 1180, 80, "#171b27", 18);
  box(ctx, 284, 290, 512, 1100, 46, vertical(ctx, [[0, "#0d1d42"], [0.55, "#214680"], [1, "#0b1530"]], 290, 1390), 6);
  box(ctx, 470, 310, 140, 36, 18, "#05070d", 3);
  const hot = ease((frame - num(o.hotFrame, 34)) / 10);
  if (hot > 0) glow(ctx, 540, 600, 330, `rgba(150,200,255,${0.45 * hot})`);
  const colon = Math.floor(frame / 15) % 2 === 0;
  const [hh, mm] = String(o.time ?? "21:55").split(":");
  const size = 156 + hot * 8;
  ctx.fillStyle = "#f4f8ff";
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "right";
  ctx.fillText(hh, 514, 660);
  ctx.textAlign = "left";
  ctx.fillText(mm, 566, 660);
  ctx.globalAlpha = colon ? 1 : 0.2;
  label(ctx, ":", 540, 646, size, "#f4f8ff", 900);
  ctx.globalAlpha = 1;
  if (hot > 0) {
    box(ctx, 312, 712, 456, 74, 37, "#ffd36a", 0.01);
  }
  label(ctx, "25 DESEMBER 2026", 540, 764, 40, hot > 0 ? "#1b161e" : "#b8dcff", 800, 430);
  box(ctx, 316, 850, 448, 150, 34, "rgba(246,248,255,0.16)", 5);
  label(ctx, "Cuaca malam ini", 540, 908, 30, "#b8dcff", 700);
  label(ctx, "Hujan", 540, 966, 50, "#f4f8ff", 900);
  // ibu jari bertumpu di sisi kanan bodi ponsel
  ctx.save();
  ctx.translate(858, 1150);
  ctx.rotate(-0.42);
  box(ctx, -62, -150, 124, 300, 62, "#ecc4a7", 14);
  box(ctx, -36, -134, 72, 70, 32, "#f6d9c4", 7);
  ctx.restore();
  for (let i = 0; i < 14; i++) {
    const sliding = i % 3 === 0;
    ctx.fillStyle = "rgba(200,226,255,0.6)";
    ctx.beginPath();
    ctx.ellipse(300 + ((i * 211) % 470), 320 + ((i * 347 + (sliding ? frame * 4 : 0)) % 1040), 8 + (i % 3) * 3, (8 + (i % 3) * 3) * (sliding ? 1.9 : 1.1), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// -------------------------------------------------------------

const DRAW: Record<(typeof EPS03_INSERTS)[number], (ctx: Ctx, frame: number, o: Opts) => void> = {
  calendar_jump: drawCalendarJump,
  radio_desk: drawRadioDesk,
  radio_back: drawRadioBack,
  flea_market: drawFleaMarket,
  broken_plank: drawBrokenPlank,
  closure_archive: drawClosureArchive,
  storm_train: drawStormTrain,
  rain_window: (ctx, frame) => drawRainWindow(ctx, frame),
  phone_lock: drawPhoneLock,
};

export const Eps03Insert: React.FC<{ options: Opts }> = ({ options }) => {
  const frame = useCurrentFrame();
  const type = String(options.insertType) as (typeof EPS03_INSERTS)[number];
  const texture = useMemo(
    () => makeCanvasTex(1080, 1920, (ctx) => DRAW[type](ctx, frame, options)),
    [type, frame, options]
  );
  useEffect(() => () => texture.dispose(), [texture]);
  return <Layer map={texture} x={0} y={0} w={1080} h={1920} />;
};
