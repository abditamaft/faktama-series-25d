import React, { useEffect, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { INK_COLOR } from "./cartoonPrimitives";
import { rustedSignTexture } from "./cartoonTextures";
import type { SetProps } from "./types";

type InsertType =
  | "radio_closeup"
  | "sign_jalur3"
  | "phone_2026"
  | "teacup_steam";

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

/** Bold 2D outlined illustration: 2 ceramic teacups w/ handles on saucers on wood table */
function drawTeacupIllustration(ctx: CanvasRenderingContext2D): void {
  const W = 768;
  const H = 1024;
  // Warm dusk gradient sky backdrop
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0.0, "#75445f");
  sky.addColorStop(0.45, "#cf8268");
  sky.addColorStop(1.0, "#fad89e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Soft circular bokeh orbs in sky
  for (const [bx, by, br, col] of [
    [160, 260, 74, "rgba(255,232,174,0.34)"],
    [600, 220, 92, "rgba(255,214,160,0.30)"],
    [390, 180, 60, "rgba(255,244,210,0.28)"],
  ] as const) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outlined wooden table plane
  ctx.fillStyle = "#9e643a";
  ctx.fillRect(0, 560, W, H - 560);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.lineTo(W, 560);
  ctx.stroke();
  // Wood plank lines
  ctx.strokeStyle = "rgba(27,22,30,0.55)";
  ctx.lineWidth = 5;
  for (const py of [660, 770, 890]) {
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(W, py);
    ctx.stroke();
  }

  const drawCup = (cx: number, cy: number, bodyCol: string, bandCol: string, flipHandle: boolean) => {
    // Contact shadow ellipse
    ctx.fillStyle = "rgba(20,12,10,0.36)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + 16, 134, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ceramic saucer with thick dark outline
    ctx.fillStyle = "#f5ebd8";
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 128, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Curved handle
    const dir = flipHandle ? -1 : 1;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 24;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx + dir * 82, cy - 80, 34, flipHandle ? Math.PI * 0.55 : -Math.PI * 0.45, flipHandle ? Math.PI * 1.45 : Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = bodyCol;
    ctx.lineWidth = 12;
    ctx.stroke();

    // Cup body
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 86, cy - 140);
    ctx.lineTo(cx + 86, cy - 140);
    ctx.bezierCurveTo(cx + 86, cy - 42, cx + 62, cy - 4, cx, cy - 4);
    ctx.bezierCurveTo(cx - 62, cy - 4, cx - 86, cy - 42, cx - 86, cy - 140);
    ctx.closePath();
    ctx.fill();

    // Decorative stripe band
    ctx.save();
    ctx.clip();
    ctx.fillStyle = bandCol;
    ctx.fillRect(cx - 90, cy - 92, 180, 30);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(cx - 68, cy - 138, 22, 128);
    ctx.restore();
    ctx.stroke();

    // Rim ellipse + warm amber tea inside
    ctx.fillStyle = "#a85a2c";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 140, 86, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  };

  drawCup(258, 682, "#efe2cc", "#8ea393", true);
  drawCup(512, 718, "#f0dfcc", "#c98b5b", false);
}

/** Bold 2D outlined illustration: vintage wooden radio, needle clear of "FM" & "MHz"! */
function drawRadioIllustration(ctx: CanvasRenderingContext2D): void {
  const W = 768;
  const H = 1024;
  // Dark moody night wall backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, "#0b1428");
  bg.addColorStop(0.65, "#152544");
  bg.addColorStop(1.0, "#1c1312");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Warm ambient glow circle behind radio dial
  const glow = ctx.createRadialGradient(480, 520, 12, 480, 520, 360);
  glow.addColorStop(0.0, "rgba(255, 178, 72, 0.56)");
  glow.addColorStop(0.5, "rgba(255, 148, 48, 0.16)");
  glow.addColorStop(1.0, "rgba(255, 148, 48, 0.0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Outlined wooden desk surface
  ctx.fillStyle = "#4d3124";
  ctx.fillRect(0, 690, W, H - 690);
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 690);
  ctx.lineTo(W, 690);
  ctx.stroke();

  // Chromed antenna angled behind radio
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(528, 390);
  ctx.lineTo(662, 162);
  ctx.stroke();
  ctx.strokeStyle = "#cfd8e4";
  ctx.lineWidth = 8;
  ctx.stroke();

  // Carrying handle
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(192, 390);
  ctx.lineTo(192, 336);
  ctx.lineTo(576, 336);
  ctx.lineTo(576, 390);
  ctx.stroke();
  ctx.strokeStyle = "#6e4630";
  ctx.lineWidth = 10;
  ctx.stroke();

  // Contact shadow
  ctx.fillStyle = "rgba(8,6,10,0.48)";
  ctx.beginPath();
  ctx.ellipse(384, 728, 286, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main wooden radio cabinet
  ctx.fillStyle = "#6e442c";
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(84, 386, 600, 338, 26);
  ctx.fill();
  ctx.stroke();

  // Dark inner faceplate
  ctx.fillStyle = "#261814";
  ctx.beginPath();
  ctx.roundRect(114, 418, 540, 274, 16);
  ctx.fill();
  ctx.stroke();

  // Speaker grille slats (left side)
  ctx.strokeStyle = "#8a6850";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  for (let i = 0; i < 7; i++) {
    const sy = 456 + i * 33;
    ctx.beginPath();
    ctx.moveTo(148, sy);
    ctx.lineTo(340, sy);
    ctx.stroke();
  }

  // Glowing amber frequency window (right top)
  const dg = ctx.createLinearGradient(372, 444, 626, 560);
  dg.addColorStop(0.0, "#ffaa3b");
  dg.addColorStop(0.5, "#ffd87e");
  dg.addColorStop(1.0, "#ff9e2c");
  ctx.fillStyle = dg;
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(372, 444, 254, 118, 10);
  ctx.fill();
  ctx.stroke();

  // Labels placed cleanly in TOP row — separate from bottom tick area & needle!
  ctx.fillStyle = "#4d210e";
  ctx.font = "900 22px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("FM", 392, 472);
  ctx.textAlign = "right";
  ctx.fillText("MHz", 608, 472);

  // Horizontal scale ticks (88..108) tucked cleanly in lower band
  ctx.strokeStyle = "#3a1e10";
  const nums = ["88", "96", "104", "108"];
  for (let i = 0; i <= 12; i++) {
    const x = 398 + (i / 12) * 202;
    const major = i % 4 === 0;
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x, major ? 492 : 502);
    ctx.lineTo(x, 526);
    ctx.stroke();
    if (major) {
      ctx.font = "800 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText(nums[i / 4], x, 548);
    }
  }

  // Two crisp tuning knobs below dial
  for (const [kx, r] of [
    [440, 34],
    [558, 34],
  ] as const) {
    ctx.fillStyle = "#cfc0a8";
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(kx, 628, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kx, 628);
    ctx.lineTo(kx + r * 0.65, 628 - r * 0.45);
    ctx.stroke();
  }
}

/** Bold 2D outlined illustration: cartoon hand holding rain-wet smartphone (22:14 / 24 DESEMBER 2026) */
function drawPhoneIllustration(ctx: CanvasRenderingContext2D): void {
  const W = 768;
  const H = 1024;
  // Wet night blurred city backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, "#070e22");
  bg.addColorStop(0.55, "#11254c");
  bg.addColorStop(1.0, "#060b18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (const [bx, by, r, col] of [
    [130, 220, 96, "rgba(255,196,104,0.22)"],
    [640, 320, 110, "rgba(96,162,255,0.24)"],
    [140, 740, 82, "rgba(96,162,255,0.18)"],
  ] as const) {
    const g = ctx.createRadialGradient(bx, by, 8, bx, by, r);
    g.addColorStop(0.0, col);
    g.addColorStop(1.0, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cartoon sleeve & palm behind phone
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 10;
  ctx.fillStyle = "#3f473e"; // Raka olive-charcoal field jacket sleeve
  ctx.beginPath();
  ctx.moveTo(220, 1024);
  ctx.lineTo(290, 780);
  ctx.lineTo(540, 780);
  ctx.lineTo(620, 1024);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hand palm cupping bottom-right of phone
  ctx.fillStyle = "#ecc4a7";
  ctx.beginPath();
  ctx.roundRect(216, 610, 356, 250, 90);
  ctx.fill();
  ctx.stroke();

  // Fingers curling neatly around left edge of phone
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = "#e3b696";
    ctx.beginPath();
    ctx.roundRect(156, 360 + i * 76, 86, 56, 28);
    ctx.fill();
    ctx.stroke();
  }

  // Black smartphone chassis
  ctx.fillStyle = "#141822";
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.roundRect(202, 134, 364, 712, 46);
  ctx.fill();
  ctx.stroke();

  // Glowing lockscreen
  const sg = ctx.createLinearGradient(0, 164, 0, 816);
  sg.addColorStop(0.0, "#0b1a3a");
  sg.addColorStop(0.5, "#193668");
  sg.addColorStop(1.0, "#081228");
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.roundRect(226, 164, 316, 652, 28);
  ctx.fill();

  // Big crisp clock 22:14 + date 24 DESEMBER 2026
  ctx.textAlign = "center";
  ctx.fillStyle = "#f4f8ff";
  ctx.font = "900 98px system-ui, sans-serif";
  ctx.fillText("22:14", 384, 326);
  ctx.fillStyle = "#a2d0ff";
  ctx.font = "800 24px system-ui, sans-serif";
  ctx.fillText("24 DESEMBER 2026", 384, 378);

  // Notification card
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(252, 460, 264, 136, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#d94336";
  ctx.beginPath();
  ctx.arc(286, 504, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#1b161e";
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.fillText("Jalur 3 — Tidak Aktif", 306, 512);
  ctx.fillStyle = "#525866";
  ctx.font = "600 18px system-ui, sans-serif";
  ctx.fillText("Ditutup sejak 2023", 278, 558);

  // Tiny crisp glistening rain droplets on glass
  for (const [dx, dy, r] of [
    [264, 240, 8],
    [496, 286, 10],
    [298, 668, 7],
    [468, 742, 9],
  ] as const) {
    ctx.fillStyle = "rgba(210, 236, 255, 0.48)";
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Right thumb resting over lower-right frame edge
  ctx.fillStyle = "#ecc4a7";
  ctx.strokeStyle = INK_COLOR;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(496, 556, 102, 138, 48);
  ctx.fill();
  ctx.stroke();
}

/**
 * DiegeticInsertSet — Full 2D/Canvas Cartoon Diorama macro inserts (`reference/frames/`):
 * Zero low-poly bare cylinders! Crisp `#1b161e` outlines + animated steam/needle/rain.
 */
export const DiegeticInsertSet: React.FC<SetProps> = ({ options }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const insertType: InsertType =
    options?.insertType === "sign_jalur3" ||
    options?.insertType === "phone_2026" ||
    options?.insertType === "teacup_steam"
      ? options.insertType
      : "radio_closeup";

  const teacupTex = useMemo(() => makeCanvasTex(768, 1024, drawTeacupIllustration), []);
  const radioTex = useMemo(() => makeCanvasTex(768, 1024, drawRadioIllustration), []);
  const phoneTex = useMemo(() => makeCanvasTex(768, 1024, drawPhoneIllustration), []);
  const signTex = useMemo(() => rustedSignTexture(true, true), []);

  useEffect(() => {
    return () => {
      teacupTex.dispose();
      radioTex.dispose();
      phoneTex.dispose();
    };
  }, [teacupTex, radioTex, phoneTex]);

  if (insertType === "teacup_steam") {
    return (
      <group position={[0, 1.05, 0]}>
        <mesh>
          <planeGeometry args={[2.1, 2.8]} />
          <meshBasicMaterial map={teacupTex} />
        </mesh>
        {/* Animated soft rising steam wisps over BOTH teacups */}
        {[-0.29, 0.39].map((sx, ci) =>
          [0, 1, 2].map((si) => {
            const life = ((t * 0.48 + si * 0.33 + ci * 0.2) % 1 + 1) % 1;
            return (
              <mesh
                key={`sm-${ci}-${si}`}
                position={[
                  sx + Math.sin(life * 5.2 + si) * 0.08,
                  -0.02 + life * 0.72,
                  0.03,
                ]}
                scale={[0.11 + life * 0.14, 0.11 + life * 0.14, 1]}
              >
                <circleGeometry args={[1, 14]} />
                <meshBasicMaterial
                  color="#fff8f0"
                  transparent
                  opacity={Math.sin(life * Math.PI) * 0.34}
                  depthWrite={false}
                />
              </mesh>
            );
          })
        )}
      </group>
    );
  }

  if (insertType === "radio_closeup") {
    // Needle sits STRICTLY inside tick band [y: 492..526 -> local +0.055..-0.038], clear of FM/MHz and digits!
    const needleX = 0.31 + Math.sin(t * 2.2) * 0.16;
    return (
      <group position={[0, 1.02, 0]}>
        <mesh>
          <planeGeometry args={[2.1, 2.8]} />
          <meshBasicMaterial map={radioTex} />
        </mesh>
        <mesh position={[needleX, 0.01, 0.02]}>
          <planeGeometry args={[0.02, 0.088]} />
          <meshBasicMaterial color="#d92b24" />
        </mesh>
      </group>
    );
  }

  if (insertType === "phone_2026") {
    return (
      <group position={[0, 1.05, 0]}>
        <mesh>
          <planeGeometry args={[2.1, 2.8]} />
          <meshBasicMaterial map={phoneTex} />
        </mesh>
      </group>
    );
  }

  // sign_jalur3: crisp rusted metal plate with 4 bolts, clean border & animated sliding raindrops
  return (
    <group position={[0, 1.05, 0]}>
      {/* Twin iron mounting posts */}
      <mesh position={[-0.62, -0.82, -0.06]}>
        <planeGeometry args={[0.18, 2.2]} />
        <meshBasicMaterial color="#232024" />
      </mesh>
      <mesh position={[0.62, -0.82, -0.06]}>
        <planeGeometry args={[0.18, 2.2]} />
        <meshBasicMaterial color="#232024" />
      </mesh>
      {/* Crisp illustrated sign */}
      <mesh rotation={[0, 0, -0.025]}>
        <planeGeometry args={[1.64, 0.82]} />
        <meshBasicMaterial map={signTex} />
      </mesh>
      {/* Subtle animated raindrops sliding down sign face */}
      {[-0.52, -0.1, 0.34, 0.62].map((rx, i) => {
        const ry = 0.34 - (((t * 0.65 + i * 0.27) % 1) * 0.72);
        return (
          <mesh key={`dr-${i}`} position={[rx, ry, 0.02]}>
            <planeGeometry args={[0.012, 0.085]} />
            <meshBasicMaterial color="#bfe0ff" transparent opacity={0.55} />
          </mesh>
        );
      })}
    </group>
  );
};
