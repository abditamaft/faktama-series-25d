import React, { useEffect, useRef } from "react";
import type {
  ArmPose,
  CharacterDefinition,
  CharacterExpression,
  CharacterFacing,
  CharacterRenderOptions,
  EyeLayout,
  EyeStyle,
  FaceShape,
  HairStyle,
  LegacyProp,
  OutfitDefinition,
  RimSide,
} from "./types";
import { drawRadioTua, RADIO_TUA } from "../props/radioTua";

/** Logical drawing coordinate system (1.5x supersampled to 768x1024 canvas) */
export const SPRITE_VIEW_W = 512;
export const SPRITE_VIEW_H = 682;
export const SPRITE_CANVAS_W = 768;
export const SPRITE_CANVAS_H = 1024;
export const SPRITE_ASPECT = SPRITE_CANVAS_W / SPRITE_CANVAS_H; // 0.75

/** Feet baseline in normalized UV space (from bottom of texture) */
export const SPRITE_FEET_BOTTOM_FRAC = (SPRITE_VIEW_H - 636) / SPRITE_VIEW_H;

const OUTLINE_W = 6.2;

function p2d(d: string): Path2D {
  return new Path2D(d);
}

function setupStroke(
  ctx: CanvasRenderingContext2D,
  color: string,
  width = OUTLINE_W
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

function drawFillStrokePath(
  ctx: CanvasRenderingContext2D,
  path: Path2D,
  fill: string,
  strokeColor: string,
  strokeWidth = OUTLINE_W
): void {
  ctx.fillStyle = fill;
  ctx.fill(path);
  if (strokeWidth > 0) {
    setupStroke(ctx, strokeColor, strokeWidth);
    ctx.stroke(path);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  strokeColor: string,
  strokeWidth = OUTLINE_W
): void {
  const path = new Path2D();
  path.roundRect(x, y, w, h, r);
  drawFillStrokePath(ctx, path, fill, strokeColor, strokeWidth);
}

function drawEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fill: string,
  strokeColor?: string,
  strokeWidth = OUTLINE_W,
  rotation = 0
): void {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeColor && strokeWidth > 0) {
    setupStroke(ctx, strokeColor, strokeWidth);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSoftBlush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
  grad.addColorStop(0.0, color);
  grad.addColorStop(0.55, `${color}77`);
  grad.addColorStop(1.0, `${color}00`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? null : [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) ? null : [r, g, b];
  }
  return null;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function shadeHex(hex: string, factor: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  if (factor < 1) {
    return rgbToHex(rgb[0] * factor, rgb[1] * factor, rgb[2] * factor);
  }
  const t = Math.min(1, factor - 1);
  return rgbToHex(
    rgb[0] + (255 - rgb[0]) * t,
    rgb[1] + (255 - rgb[1]) * t,
    rgb[2] + (255 - rgb[2]) * t
  );
}

function isHijab(style: HairStyle): boolean {
  return style === "hijab_layered" || style === "hijab_simple";
}

function isLongHair(style: HairStyle): boolean {
  return (
    style === "long_straight" ||
    style === "bob_layered" ||
    style === "hijab_layered" ||
    style === "hijab_simple"
  );
}

interface DerivedPalette {
  outline: string;
  skinShadow: string;
  blush: string;
  hairShadow: string;
  hairHighlight: string;
  accent: string;
}

function derivePalette(
  def: CharacterDefinition,
  outfit: OutfitDefinition
): DerivedPalette {
  return {
    outline: def.outlineColor ?? "#1d161b",
    skinShadow: def.skinShadow ?? shadeHex(def.skinTone, 0.84),
    blush: def.blushColor ?? "#ef9088",
    hairShadow: def.hair.shadowColor ?? shadeHex(def.hair.color, 0.65),
    hairHighlight: def.hair.highlightColor ?? shadeHex(def.hair.color, 1.32),
    accent: outfit.accentColor ?? "#ece5d8",
  };
}

// ---------------------------------------------------------------------------
// Head Geometry
// ---------------------------------------------------------------------------

function buildFrontHeadPath(faceShape: FaceShape): Path2D {
  if (faceShape === "oval_taper_female") {
    // Soft round face with a small rounded chin
    return p2d(
      "M 256 141 C 317 141 350 181 350 237 C 350 301 311 355 256 355 C 201 355 162 301 162 237 C 162 181 195 141 256 141 Z"
    );
  }
  if (faceShape === "round_soft") {
    // Gentle soft cheeks: slightly rounder silhouette
    return p2d(
      "M 256 144 C 324 144 361 184 361 240 C 361 304 320 356 256 356 C 192 356 151 304 151 240 C 151 184 188 144 256 144 Z"
    );
  }
  // soft_taper_male: near-round with a broad soft chin
  return p2d(
    "M 256 139 C 322 139 361 180 361 234 C 361 299 319 354 256 354 C 193 354 151 299 151 234 C 151 180 190 139 256 139 Z"
  );
}

/** Side profile facing right: rounded forehead, tiny nose, soft lips and chin */
function buildSideHeadPath(): Path2D {
  return p2d(
    "M 258 137 C 312 137 345 171 348 222 C 349 242 346 254 349 264 C 357 272 357 281 348 284 C 345 289 348 294 346 301 C 343 308 345 313 340 323 C 328 344 303 357 270 357 C 208 359 172 316 172 252 C 172 184 206 137 258 137 Z"
  );
}

/** Cartoon ear sitting between the eye line and the nose base */
function drawSideEar(ctx: CanvasRenderingContext2D, def: CharacterDefinition, outline: string): void {
  drawEllipse(ctx, 224, 272, 15, 20, def.skinTone, outline, 4.8, -0.08);
  setupStroke(ctx, outline, 3.0);
  ctx.beginPath();
  ctx.arc(225, 272, 8, Math.PI * 0.62, Math.PI * 1.65);
  ctx.stroke();
}

/**
 * Side hair that is painted OVER the head: it covers the whole skull from the
 * forehead to the nape and comes down at the temple, so no bare "bald" wedge can
 * ever appear. Short styles leave a real ear visible; long styles cover it.
 */
function drawSideHair(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  pal: DerivedPalette
): void {
  const { style, color } = def.hair;
  const { hairShadow, hairHighlight, outline } = pal;
  const isScarf = style === "hijab_layered" || style === "hijab_simple";
  const coversEar = isScarf || style === "bob_layered" || style === "long_straight";

  let cap: Path2D;
  if (isScarf) {
    cap = p2d(
      "M 338 178 C 326 130 292 108 250 108 C 172 108 138 170 138 250 C 138 316 158 366 200 388 C 240 402 300 388 330 358 C 296 362 264 346 252 312 C 240 270 248 226 278 196 C 298 180 318 176 338 178 Z"
    );
  } else if (style === "bob_layered") {
    cap = p2d(
      "M 338 172 C 326 128 294 101 250 101 C 166 101 126 162 124 244 C 122 302 134 348 156 376 C 176 388 200 378 214 366 C 232 380 258 378 274 362 C 258 336 250 300 254 270 C 260 234 278 208 302 192 C 314 183 327 176 338 172 Z"
    );
  } else if (style === "long_straight") {
    cap = p2d(
      "M 338 172 C 326 126 294 99 250 99 C 164 99 124 164 122 252 C 118 340 128 440 144 490 L 220 478 C 248 420 262 340 254 278 C 258 236 278 208 302 192 C 314 183 327 176 338 172 Z"
    );
  } else if (style === "wolf_cut") {
    cap = p2d(
      "M 336 166 C 322 130 294 116 262 116 C 244 108 214 108 198 124 C 170 126 150 150 152 172 C 134 186 130 214 140 232 C 130 254 134 282 150 296 C 144 312 148 326 158 334 L 140 356 L 168 350 L 162 380 L 190 358 L 198 382 L 214 350 C 204 330 200 306 206 288 C 204 264 210 246 224 244 C 238 242 248 252 248 268 C 250 284 250 296 256 308 L 264 282 C 260 252 268 222 290 202 C 302 188 320 174 336 166 Z"
    );
  } else {
    cap = p2d(
      "M 336 166 C 322 130 296 114 258 114 C 190 114 150 166 150 232 C 150 272 164 302 188 320 L 210 308 C 204 292 204 276 208 262 C 210 248 218 244 228 244 C 240 244 248 254 248 268 L 252 290 L 262 270 C 260 244 268 220 290 200 C 302 188 320 174 336 166 Z"
    );
  }

  drawFillStrokePath(ctx, cap, color, outline, 5.4);
  ctx.save();
  ctx.clip(cap);
  ctx.fillStyle = hairShadow;
  ctx.globalAlpha = 0.6;
  ctx.fill(p2d("M 100 292 Q 180 330 236 318 Q 262 312 290 330 L 290 500 L 100 500 Z"));
  if (!isScarf) {
    // Soft layered locks following the flow of the hair
    ctx.globalAlpha = 0.5;
    setupStroke(ctx, hairHighlight, 3.6);
    ctx.beginPath();
    ctx.moveTo(262, 128);
    ctx.bezierCurveTo(206, 140, 170, 184, 158, 236);
    ctx.moveTo(266, 130);
    ctx.bezierCurveTo(238, 156, 214, 188, 206, 232);
    if (style === "wolf_cut") {
      ctx.moveTo(146, 262);
      ctx.quadraticCurveTo(170, 292, 196, 286);
      ctx.moveTo(158, 312);
      ctx.quadraticCurveTo(178, 336, 196, 330);
    }
    ctx.stroke();
  }
  ctx.restore();
  drawCrownHighlight(ctx, hairHighlight, 246, 214, 98, -Math.PI * 0.86, -Math.PI * 0.4, 0.55, 6);
  if (!coversEar) drawSideEar(ctx, def, outline);
}

// ---------------------------------------------------------------------------
// Hair & Hijab (Back, Front, Side, & Full Rear View)
// ---------------------------------------------------------------------------

function drawHairBack(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  pal: DerivedPalette,
  sideProfile: boolean
): void {
  const { style, color } = def.hair;
  const { hairShadow, outline } = pal;

  if (style === "hijab_layered" || style === "hijab_simple") {
    const hemY = style === "hijab_simple" ? 416 : 442;
    if (sideProfile) {
      const back = p2d(
        `M 244 104 C 164 108 124 174 128 266 C 132 332 162 ${hemY - 36} 208 ${hemY - 18} L 302 ${hemY - 28} C 334 ${hemY - 54} 348 308 338 198 C 330 136 296 100 244 104 Z`
      );
      drawFillStrokePath(ctx, back, color, outline);
      ctx.save();
      ctx.clip(back);
      ctx.fillStyle = hairShadow;
      ctx.globalAlpha = 0.35;
      ctx.fill(
        p2d(`M 134 268 C 148 344 190 ${hemY - 40} 272 ${hemY - 24} L 194 ${hemY} C 138 ${hemY - 24} 118 332 126 268 Z`)
      );
      ctx.restore();
      setupStroke(ctx, outline);
      ctx.stroke(back);
      return;
    }

    const outer = p2d(
      `M 256 92 C 176 92 130 156 128 258 C 126 334 140 ${hemY - 36} 170 ${hemY} L 342 ${hemY} C 372 ${hemY - 36} 386 334 384 258 C 382 156 336 92 256 92 Z`
    );
    drawFillStrokePath(ctx, outer, color, outline);
    ctx.save();
    ctx.clip(outer);
    ctx.fillStyle = hairShadow;
    ctx.globalAlpha = 0.28;
    ctx.fill(
      p2d(`M 294 104 C 366 146 384 248 368 358 C 358 404 342 ${hemY} 320 ${hemY + 12} L 398 ${hemY + 12} L 398 104 Z`)
    );
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(outer);
    return;
  }

  if (style === "bob_layered") {
    if (sideProfile) {
      const back = p2d(
        "M 248 100 C 178 102 132 154 128 232 C 124 294 134 342 158 372 L 182 364 L 198 376 C 242 368 308 352 332 288 C 352 214 334 104 248 100 Z"
      );
      drawFillStrokePath(ctx, back, color, outline);
      ctx.save();
      ctx.clip(back);
      ctx.fillStyle = hairShadow;
      ctx.fill(p2d("M 118 292 C 154 334 202 356 266 364 L 122 390 Z"));
      ctx.restore();
      setupStroke(ctx, outline);
      ctx.stroke(back);
      return;
    }

    // Soft chin-length layered bob curving delicately inward toward neck (NOT boxy!)
    const bob = p2d(
      "M 256 94 C 172 94 120 150 116 244 C 114 300 124 344 152 372 L 166 356 L 184 374 L 328 374 L 346 356 L 360 372 C 388 344 398 300 396 244 C 392 150 340 94 256 94 Z"
    );
    drawFillStrokePath(ctx, bob, color, outline);
    ctx.save();
    ctx.clip(bob);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 108 306 Q 256 336 404 306 L 404 388 L 108 388 Z"));
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(bob);
    return;
  }

  if (style === "long_straight") {
    if (sideProfile) {
      const back = p2d(
        "M 244 98 C 174 100 128 156 126 248 C 122 352 132 454 156 502 L 246 492 C 266 436 286 352 326 264 C 344 184 320 100 244 98 Z"
      );
      drawFillStrokePath(ctx, back, color, outline);
      ctx.save();
      ctx.clip(back);
      ctx.fillStyle = hairShadow;
      ctx.fill(p2d("M 122 330 L 208 330 L 210 510 L 122 510 Z"));
      ctx.restore();
      setupStroke(ctx, outline);
      ctx.stroke(back);
      return;
    }

    const longHair = p2d(
      "M 256 94 C 172 94 124 148 122 248 C 120 356 126 456 146 506 L 194 494 L 256 508 L 318 494 L 366 506 C 386 456 392 356 390 248 C 388 148 340 94 256 94 Z"
    );
    drawFillStrokePath(ctx, longHair, color, outline);
    ctx.save();
    ctx.clip(longHair);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 118 332 Q 256 354 394 332 L 394 520 L 118 520 Z"));
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(longHair);
    return;
  }

  if (style === "ponytail") {
    if (sideProfile) {
      // Swinging rear ponytail + elastic tie behind crown
      const tail = p2d(
        "M 164 176 C 118 192 94 256 106 340 C 112 374 124 394 134 402 C 138 362 146 318 164 282 C 176 254 182 212 174 186 Z"
      );
      drawFillStrokePath(ctx, tail, color, outline);
      drawEllipse(ctx, 166, 184, 13, 18, def.hair.accessoryColor ?? "#c86d4d", outline, 3.6, -0.4);
    } else {
      // Soft side peek of ponytail behind right shoulder
      const tail = p2d(
        "M 340 164 C 382 184 396 244 388 326 C 384 358 370 384 356 396 C 350 350 352 296 342 248 Z"
      );
      drawFillStrokePath(ctx, tail, color, outline, 5.2);
    }
    const crown = p2d(
      "M 256 96 C 176 96 130 150 128 228 C 128 286 154 328 256 328 C 358 328 384 286 384 228 C 382 150 336 96 256 96 Z"
    );
    drawFillStrokePath(ctx, crown, color, outline);
    return;
  }

  if (style === "wolf_cut") {
    if (sideProfile) {
      // Layered locks with soft volume, matching the front and rear views
      const back = p2d(
        "M 250 100 C 226 88 192 96 178 112 C 150 110 128 134 132 158 C 112 170 106 202 120 220 C 106 240 110 270 128 284 C 116 302 122 326 142 332 L 118 358 L 150 354 L 138 386 L 172 370 L 180 396 L 204 368 C 262 366 328 332 346 236 C 358 164 318 96 250 100 Z"
      );
      drawFillStrokePath(ctx, back, color, outline);
      ctx.save();
      ctx.clip(back);
      ctx.fillStyle = hairShadow;
      ctx.fill(p2d("M 100 250 Q 130 290 156 270 Q 172 320 210 310 Q 232 350 262 340 L 262 404 L 100 404 Z"));
      setupStroke(ctx, pal.hairHighlight, 3.4);
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(122, 226);
      ctx.quadraticCurveTo(140, 250, 162, 244);
      ctx.moveTo(132, 290);
      ctx.quadraticCurveTo(152, 314, 178, 306);
      ctx.stroke();
      ctx.restore();
      setupStroke(ctx, outline);
      ctx.stroke(back);
      return;
    }

    // Layered wolf cut: voluminous crown + jagged flared nape tails framing neck
    const wolf = p2d(
      "M 256 90 C 174 90 122 142 118 220 C 116 254 128 284 146 302 L 126 322 L 154 328 L 136 364 L 176 346 L 168 386 L 204 352 L 308 352 L 344 386 L 336 346 L 376 364 L 358 328 L 386 322 L 366 302 C 384 284 396 254 394 220 C 390 142 338 90 256 90 Z"
    );
    drawFillStrokePath(ctx, wolf, color, outline);
    ctx.save();
    ctx.clip(wolf);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 112 272 Q 256 302 400 272 L 400 398 L 112 398 Z"));
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(wolf);
    return;
  }

  if (style === "bun") {
    drawEllipse(ctx, sideProfile ? 196 : 256, 86, 46, 40, color, outline);
    drawEllipse(
      ctx,
      sideProfile ? 202 : 256,
      110,
      28,
      9,
      def.hair.accessoryColor ?? shadeHex(color, 1.3),
      outline,
      3.4
    );
    drawFillStrokePath(
      ctx,
      p2d(
        "M 256 106 C 170 106 128 164 128 248 C 128 310 156 348 256 348 C 356 348 384 310 384 248 C 384 164 342 106 256 106 Z"
      ),
      color,
      outline
    );
    return;
  }

  if (style === "short_textured") {
    if (sideProfile) {
      drawFillStrokePath(
        ctx,
        p2d(
          "M 248 104 C 186 106 146 152 146 216 C 146 266 164 300 186 318 L 222 316 C 282 312 332 282 346 218 C 356 164 318 102 248 104 Z"
        ),
        color,
        outline
      );
      return;
    }
    drawFillStrokePath(
      ctx,
      p2d(
        "M 256 100 C 184 100 134 148 132 222 C 132 260 144 282 158 296 L 354 296 C 368 282 380 260 380 222 C 378 148 328 100 256 100 Z"
      ),
      color,
      outline
    );
    return;
  }

  // comma (default layered messy-straight)
  if (sideProfile) {
    const back = p2d(
      "M 248 100 C 186 102 146 150 144 218 C 142 266 154 304 176 326 L 160 338 L 194 344 L 184 358 L 222 352 C 266 348 332 326 350 232 C 362 172 324 98 248 100 Z"
    );
    drawFillStrokePath(ctx, back, color, outline);
    ctx.save();
    ctx.clip(back);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 136 226 C 154 276 178 320 226 348 L 146 364 Z"));
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(back);
    return;
  }

  const base = p2d(
    "M 256 96 C 182 96 130 146 124 226 C 122 254 128 286 144 304 L 154 294 L 358 294 L 368 304 C 384 286 390 254 388 226 C 382 146 330 96 256 96 Z"
  );
  drawFillStrokePath(ctx, base, color, outline);
  ctx.save();
  ctx.clip(base);
  ctx.fillStyle = hairShadow;
  ctx.fill(p2d("M 118 244 Q 256 268 394 244 L 394 316 L 118 316 Z"));
  ctx.restore();
  setupStroke(ctx, outline);
  ctx.stroke(base);
}

function drawCrownHighlight(
  ctx: CanvasRenderingContext2D,
  color: string,
  cx: number,
  cy: number,
  r: number,
  startAng = -Math.PI * 0.82,
  endAng = -Math.PI * 0.28,
  alpha = 0.28,
  _width = 4.6
): void {
  // Soft translucent sheen (two blurred glints), never a hard or dashed arc
  ctx.save();
  ctx.fillStyle = color;
  ctx.filter = "blur(3.5px)";
  const base = Math.max(0.34, Math.min(0.62, alpha));
  for (const [k, len, thick, strength] of [
    [0.24, 0.27, 0.1, 1],
    [0.66, 0.1, 0.055, 0.75],
  ]) {
    const a = startAng + (endAng - startAng) * k;
    ctx.globalAlpha = base * strength;
    ctx.beginPath();
    ctx.ellipse(
      cx + Math.cos(a) * r * 0.8,
      cy + Math.sin(a) * r * 0.8,
      r * len,
      r * thick,
      a + Math.PI / 2,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  ctx.restore();
}

function drawHairFront(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  pal: DerivedPalette,
  sideProfile: boolean
): void {
  const { style, color } = def.hair;
  const { hairHighlight, hairShadow, outline } = pal;

  if (style === "hijab_layered" || style === "hijab_simple") {
    const capColor = def.hair.highlightColor ?? "#f3eadb";
    if (sideProfile) {
      drawFillStrokePath(
        ctx,
        p2d("M 262 142 C 306 142 336 172 344 218 C 326 184 298 164 256 160 Z"),
        capColor,
        outline,
        4.0
      );
      const wrap = p2d(
        "M 140 304 C 170 364 238 386 322 368 C 344 364 352 388 342 422 C 326 456 246 468 178 440 C 142 422 128 362 140 304 Z"
      );
      drawFillStrokePath(ctx, wrap, color, outline);
      return;
    }

    drawFillStrokePath(
      ctx,
      p2d(
        "M 166 226 C 168 164 206 134 256 134 C 306 134 344 164 346 226 C 330 176 296 156 256 156 C 216 156 182 176 166 226 Z"
      ),
      capColor,
      outline,
      4.0
    );
    drawCrownHighlight(ctx, capColor, 254, 214, 114, -Math.PI * 0.82, -Math.PI * 0.42, 0.36, 6.6);

    const mainDrape = p2d(
      "M 130 282 C 148 358 200 398 256 398 C 312 398 364 358 382 282 C 392 320 384 378 358 412 C 328 444 286 458 254 460 C 208 462 164 468 146 446 C 128 424 120 356 130 282 Z"
    );
    drawFillStrokePath(ctx, mainDrape, color, outline);

    ctx.save();
    ctx.clip(mainDrape);
    ctx.fillStyle = hairShadow;
    ctx.globalAlpha = 0.38;
    ctx.fill(
      p2d("M 142 332 C 198 394 294 408 378 340 L 378 398 C 296 452 196 448 140 402 Z")
    );
    ctx.restore();

    if (style === "hijab_layered") {
      const leftTail = p2d(
        "M 148 372 C 172 406 216 420 258 416 C 244 466 218 504 178 508 C 152 510 136 486 134 446 C 132 416 138 394 148 372 Z"
      );
      drawFillStrokePath(ctx, leftTail, color, outline, 5.0);
    }
    setupStroke(ctx, outline, 3.6);
    ctx.beginPath();
    ctx.moveTo(166, 382);
    ctx.quadraticCurveTo(256, 418, 358, 368);
    ctx.stroke();
    return;
  }

  // Subtle forehead shadow beneath bangs
  ctx.save();
  ctx.fillStyle = "rgba(80, 46, 38, 0.14)";
  ctx.fill(
    sideProfile
      ? p2d("M 230 160 L 348 160 L 344 206 L 230 200 Z")
      : p2d("M 152 194 Q 256 226 360 194 L 352 158 L 160 158 Z")
  );
  ctx.restore();

  if (style === "bob_layered") {
    if (sideProfile) {
      const bang = p2d(
        "M 236 104 C 300 98 348 136 356 200 C 358 214 352 224 344 226 C 340 196 328 176 308 164 C 296 188 278 204 254 212 C 238 184 230 142 236 104 Z"
      );
      drawFillStrokePath(ctx, bang, color, outline, 5.2);
      return;
    }

    // Soft curtain bangs parting naturally over forehead + wispy face-framing cheek locks (NO headband arc!)
    const bangs = p2d(
      "M 136 226 C 138 148 190 102 256 102 C 322 102 374 148 376 226 L 354 316 C 346 286 346 244 338 202 C 324 184 298 182 276 198 C 272 178 264 164 256 156 C 248 164 240 178 236 198 C 214 182 188 184 174 202 C 166 244 166 286 158 316 Z"
    );
    drawFillStrokePath(ctx, bangs, color, outline, 5.2);
    // Delicate wispy curtain center strands
    setupStroke(ctx, outline, 3.0);
    ctx.beginPath();
    ctx.moveTo(256, 156);
    ctx.quadraticCurveTo(246, 178, 224, 198);
    ctx.moveTo(256, 156);
    ctx.quadraticCurveTo(266, 178, 288, 198);
    ctx.stroke();
    drawCrownHighlight(ctx, hairHighlight, 256, 196, 84, -Math.PI * 0.86, -Math.PI * 0.3, 0.4, 5.2);
    return;
  }

  if (style === "wolf_cut") {
    if (sideProfile) {
      const sideBang = p2d(
        "M 232 102 C 300 94 352 132 362 198 C 364 214 354 228 340 232 C 342 204 334 182 314 168 C 308 192 290 212 268 220 C 274 196 270 176 258 164 C 250 186 240 200 226 206 C 218 172 218 130 232 102 Z"
      );
      drawFillStrokePath(ctx, sideBang, color, outline, 5.2);
      drawCrownHighlight(ctx, hairHighlight, 254, 178, 60, -Math.PI * 0.85, -Math.PI * 0.26, 0.64, 6.0);
      return;
    }

    // Dynamic shaggy parted bangs + spiky side ear wisps (distinct from comma!)
    const bangs = p2d(
      "M 138 222 C 140 146 190 98 256 98 C 322 98 372 146 374 222 L 368 248 L 355 232 C 350 208 340 182 324 166 C 326 196 314 216 294 228 C 296 202 288 180 274 168 C 266 188 256 206 244 214 C 246 194 242 174 232 162 C 218 190 202 214 182 228 C 184 202 180 180 172 166 C 166 194 156 222 144 248 Z"
    );
    drawFillStrokePath(ctx, bangs, color, outline, 5.2);
    // Textured stray crown tuft
    drawFillStrokePath(
      ctx,
      p2d("M 238 100 C 224 72 258 64 274 82 C 258 84 252 92 254 102 Z"),
      color,
      outline,
      4.2
    );
    drawCrownHighlight(ctx, hairHighlight, 256, 180, 74, -Math.PI * 0.82, -Math.PI * 0.24, 0.66, 7.0);
    return;
  }

  if (style === "long_straight") {
    const bangs = p2d(
      sideProfile
        ? "M 238 102 C 302 100 348 136 356 200 C 340 176 316 164 282 168 C 272 186 254 198 232 204 Z"
        : "M 140 218 C 142 146 192 102 256 102 C 320 102 370 146 372 218 C 350 184 328 176 300 188 C 292 168 278 164 256 184 C 234 164 220 168 212 188 C 184 176 162 184 140 218 Z"
    );
    drawFillStrokePath(ctx, bangs, color, outline, 5.2);
    drawCrownHighlight(ctx, hairHighlight, 256, 186, 78, -Math.PI * 0.8, -Math.PI * 0.22, 0.52, 7.0);
    return;
  }

  if (style === "ponytail" || style === "bun") {
    const bangs = p2d(
      sideProfile
        ? "M 238 106 C 298 104 344 138 352 198 C 334 174 304 166 272 178 C 258 190 242 200 226 206 Z"
        : "M 142 212 C 146 146 194 106 256 106 C 318 106 366 146 370 212 C 344 176 316 174 286 188 C 272 168 242 168 228 188 C 198 174 170 176 142 212 Z"
    );
    drawFillStrokePath(ctx, bangs, color, outline, 5.2);
    drawCrownHighlight(ctx, hairHighlight, 256, 186, 74, -Math.PI * 0.8, -Math.PI * 0.25, 0.5, 6.6);
    return;
  }

  if (style === "short_textured") {
    const bangs = p2d(
      sideProfile
        ? "M 238 108 C 298 106 346 138 354 194 C 336 172 308 166 274 176 C 258 186 244 194 226 198 Z"
        : "M 146 204 C 150 144 196 106 256 106 C 316 106 362 144 366 204 L 348 188 L 324 198 L 302 180 L 272 196 L 246 178 L 222 196 L 194 180 L 166 196 Z"
    );
    drawFillStrokePath(ctx, bangs, color, outline, 5.0);
    drawCrownHighlight(ctx, hairHighlight, 256, 184, 70, -Math.PI * 0.8, -Math.PI * 0.25, 0.5, 6.2);
    return;
  }

  // comma
  if (sideProfile) {
    const sideBang = p2d(
      "M 234 106 C 298 98 348 134 360 198 C 362 214 352 232 340 236 C 344 210 336 184 318 168 C 314 190 296 208 274 216 C 280 196 278 176 266 164 C 254 182 244 196 228 204 C 222 172 224 134 234 106 Z"
    );
    drawFillStrokePath(ctx, sideBang, color, outline, 5.2);
    drawCrownHighlight(ctx, hairHighlight, 254, 178, 56, -Math.PI * 0.85, -Math.PI * 0.28, 0.58, 6.2);
    return;
  }

  const bangs = p2d(
    "M 140 218 C 142 146 192 102 256 102 C 320 102 370 146 372 218 L 358 240 C 356 206 348 184 334 172 C 334 198 320 220 296 228 C 304 206 300 184 286 168 C 280 202 256 226 222 232 C 204 234 190 226 184 214 C 194 218 210 214 218 202 C 216 184 208 172 196 164 C 186 192 170 216 152 234 Z"
  );
  drawFillStrokePath(ctx, bangs, color, outline, 5.2);
  drawCrownHighlight(ctx, hairHighlight, 256, 184, 72, -Math.PI * 0.82, -Math.PI * 0.24, 0.55, 7.2);
}

function drawHairBackView(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  pal: DerivedPalette
): void {
  const { style, color } = def.hair;
  const { hairShadow, hairHighlight, outline } = pal;

  // Neck peeking cleanly behind shorter hairstyles
  drawFillStrokePath(
    ctx,
    p2d("M 234 316 L 278 316 L 282 378 L 230 378 Z"),
    pal.skinShadow,
    outline,
    4.6
  );

  // Ears visible behind short hair
  if (!isLongHair(style)) {
    drawEllipse(ctx, 156, 254, 17, 21, def.skinTone, outline, 5.0);
    drawEllipse(ctx, 356, 254, 17, 21, def.skinTone, outline, 5.0);
  }

  if (style === "hijab_layered" || style === "hijab_simple") {
    const hemY = style === "hijab_simple" ? 418 : 458;
    const outer = p2d(
      `M 256 92 C 170 92 126 158 124 256 C 122 332 138 ${hemY - 36} 166 ${hemY} Q 256 ${hemY + 24} 346 ${hemY} C 374 ${hemY - 36} 390 332 388 256 C 386 158 342 92 256 92 Z`
    );
    drawFillStrokePath(ctx, outer, color, outline);
    ctx.save();
    ctx.clip(outer);
    ctx.fillStyle = hairShadow;
    ctx.globalAlpha = 0.26;
    ctx.fill(p2d(`M 294 98 L 404 98 L 404 ${hemY + 30} L 266 ${hemY + 30} Z`));
    ctx.restore();
    setupStroke(ctx, outline, 3.6);
    ctx.beginPath();
    ctx.moveTo(156, 360);
    ctx.quadraticCurveTo(256, 396, 356, 360);
    ctx.stroke();
    drawCrownHighlight(ctx, hairHighlight, 256, 198, 98, -Math.PI * 0.82, -Math.PI * 0.28, 0.36, 7.0);
    return;
  }

  if (style === "bob_layered") {
    const bob = p2d(
      "M 256 94 C 166 94 118 152 116 244 C 114 306 126 348 156 376 L 180 362 L 210 380 L 256 374 L 302 380 L 332 362 L 356 376 C 386 348 398 306 396 244 C 394 152 346 94 256 94 Z"
    );
    drawFillStrokePath(ctx, bob, color, outline);
    ctx.save();
    ctx.clip(bob);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 108 310 Q 256 342 404 310 L 404 396 L 108 396 Z"));
    ctx.restore();
    setupStroke(ctx, outline, 3.0);
    ctx.beginPath();
    ctx.moveTo(192, 316);
    ctx.quadraticCurveTo(188, 348, 180, 362);
    ctx.moveTo(320, 316);
    ctx.quadraticCurveTo(324, 348, 332, 362);
    ctx.stroke();
    drawCrownHighlight(ctx, hairHighlight, 256, 196, 90, -Math.PI * 0.82, -Math.PI * 0.22, 0.56, 7.5);
    return;
  }

  if (style === "long_straight") {
    const longBack = p2d(
      "M 256 94 C 168 94 122 152 120 248 C 118 358 124 456 144 508 L 200 496 L 256 512 L 312 496 L 368 508 C 388 456 394 358 392 248 C 390 152 344 94 256 94 Z"
    );
    drawFillStrokePath(ctx, longBack, color, outline);
    ctx.save();
    ctx.clip(longBack);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 112 362 Q 256 382 400 362 L 400 520 L 112 520 Z"));
    ctx.restore();
    drawCrownHighlight(ctx, hairHighlight, 256, 196, 90, -Math.PI * 0.82, -Math.PI * 0.22, 0.5, 7.5);
    return;
  }

  if (style === "wolf_cut") {
    // Three layered tiers: crown mass -> mid flicks -> nape tail tucked into the
    // jacket collar (no smooth "helmet" ball, no floating side spikes).
    const nape = p2d(
      "M 188 300 C 186 338 196 364 190 394 L 218 378 L 226 404 L 244 382 L 256 408 L 268 382 L 286 404 L 294 378 L 322 394 C 316 364 326 338 324 300 Z"
    );
    drawFillStrokePath(ctx, nape, hairShadow, outline, 5.0);
    // Scalloped outer locks instead of a smooth ball
    const crown = p2d(
      "M 256 98 C 228 92 206 102 196 112 C 168 110 146 134 146 156 C 128 170 122 198 130 216 C 118 240 122 270 136 284 C 130 304 140 322 150 328 L 138 350 L 170 338 L 176 364 L 198 340 L 216 362 L 236 338 L 256 364 L 276 338 L 296 362 L 314 340 L 336 364 L 342 338 L 374 348 L 362 326 C 374 318 384 302 376 284 C 392 268 394 240 382 216 C 390 198 384 170 366 156 C 366 132 344 110 316 112 C 304 100 284 92 256 98 Z"
    );
    drawFillStrokePath(ctx, crown, color, outline);
    ctx.save();
    ctx.clip(crown);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 110 268 L 150 292 L 176 274 L 200 300 L 228 276 L 256 306 L 286 278 L 312 302 L 338 272 L 366 290 L 404 264 L 404 390 L 110 390 Z"));
    // Zig-zag anime sheen across the crown
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = hairHighlight;
    ctx.fill(
      p2d("M 154 196 Q 178 152 226 136 L 214 168 L 244 142 L 246 176 L 272 140 L 280 172 L 306 148 L 308 176 Q 338 180 360 210 Q 320 190 292 204 L 288 186 L 264 208 L 254 188 L 232 212 L 226 190 L 200 216 L 198 196 Q 172 208 154 236 Z")
    );
    // Tier separation so the layers stay readable in night light
    ctx.globalAlpha = 0.6;
    setupStroke(ctx, hairHighlight, 4.2);
    ctx.beginPath();
    ctx.moveTo(132, 258);
    ctx.quadraticCurveTo(160, 290, 176, 274);
    ctx.quadraticCurveTo(196, 306, 228, 276);
    ctx.quadraticCurveTo(250, 314, 286, 278);
    ctx.quadraticCurveTo(310, 310, 338, 272);
    ctx.quadraticCurveTo(360, 296, 384, 258);
    ctx.moveTo(170, 316);
    ctx.quadraticCurveTo(182, 340, 176, 360);
    ctx.moveTo(236, 318);
    ctx.quadraticCurveTo(232, 338, 236, 360);
    ctx.moveTo(296, 318);
    ctx.quadraticCurveTo(304, 340, 296, 360);
    ctx.stroke();
    setupStroke(ctx, outline, 3.0);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(270, 118);
    ctx.quadraticCurveTo(238, 108, 222, 126);
    ctx.moveTo(146, 216);
    ctx.quadraticCurveTo(160, 228, 158, 248);
    ctx.moveTo(368, 216);
    ctx.quadraticCurveTo(352, 232, 356, 252);
    ctx.stroke();
    ctx.restore();
    // Stray crown tuft keeps the silhouette recognisable from behind
    drawFillStrokePath(ctx, p2d("M 244 100 C 232 72 264 66 280 84 C 264 84 258 92 262 100 Z"), color, outline, 4.0);
    return;
  }

  if (style === "ponytail") {
    const crown = p2d(
      "M 256 96 C 174 96 130 154 130 232 C 130 296 168 338 256 340 C 344 338 382 296 382 232 C 382 154 338 96 256 96 Z"
    );
    drawFillStrokePath(ctx, crown, color, outline);
    drawCrownHighlight(ctx, hairHighlight, 256, 194, 86, -Math.PI * 0.82, -Math.PI * 0.24, 0.52, 6.8);
    // Centered back ponytail hanging over upper back
    drawEllipse(ctx, 256, 206, 24, 15, def.hair.accessoryColor ?? "#c86d4d", outline, 4.2);
    const tail = p2d(
      "M 244 214 C 218 244 212 318 228 388 L 256 376 L 284 388 C 300 318 294 244 268 214 Z"
    );
    drawFillStrokePath(ctx, tail, color, outline, 5.2);
    return;
  }

  if (style === "bun") {
    const crown = p2d(
      "M 256 106 C 172 106 130 162 130 242 C 130 304 166 344 256 344 C 346 344 382 304 382 242 C 382 162 340 106 256 106 Z"
    );
    drawFillStrokePath(ctx, crown, color, outline);
    drawEllipse(ctx, 256, 98, 48, 42, color, outline);
    drawEllipse(ctx, 256, 124, 30, 10, def.hair.accessoryColor ?? shadeHex(color, 1.3), outline, 3.6);
    drawCrownHighlight(ctx, hairHighlight, 256, 202, 86, -Math.PI * 0.82, -Math.PI * 0.24, 0.48, 6.8);
    return;
  }

  // comma / short_textured back crown
  const crown = p2d(
    "M 256 98 C 174 98 130 152 130 232 C 130 294 164 334 256 336 C 348 334 382 294 382 232 C 382 152 338 98 256 98 Z"
  );
  drawFillStrokePath(ctx, crown, color, outline);
  ctx.save();
  ctx.clip(crown);
  ctx.fillStyle = hairShadow;
  ctx.fill(p2d("M 122 276 Q 256 306 390 276 L 390 348 L 122 348 Z"));
  ctx.restore();
  drawCrownHighlight(ctx, hairHighlight, 256, 194, 86, -Math.PI * 0.82, -Math.PI * 0.24, 0.52, 6.8);
}

// ---------------------------------------------------------------------------
// Hair Accessories, Hats & Glasses (Front, Side, & Back)
// ---------------------------------------------------------------------------

function drawRibbonBow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  outline: string,
  scale = 1,
  rotation = -0.25
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  // Subtle hanging tails
  drawFillStrokePath(ctx, p2d("M -4 4 L -15 24 L -4 20 Z"), color, outline, 3.0);
  drawFillStrokePath(ctx, p2d("M 4 4 L 15 24 L 4 20 Z"), color, outline, 3.0);
  // Left & right loops
  drawFillStrokePath(ctx, p2d("M 0 0 C -14 -14 -28 -6 -24 6 C -20 14 -6 10 0 2 Z"), color, outline, 3.2);
  drawFillStrokePath(ctx, p2d("M 0 0 C 14 -14 28 -6 24 6 C 20 14 6 10 0 2 Z"), color, outline, 3.2);
  // Center knot
  drawEllipse(ctx, 0, 1, 6.2, 5.5, shadeHex(color, 0.82), outline, 2.8);
  ctx.restore();
}

function drawAccessory(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  pal: DerivedPalette,
  sideProfile: boolean,
  backView: boolean
): void {
  const acc = def.hair.accessory ?? "none";
  if (acc === "none") return;
  const col = def.hair.accessoryColor ?? "#c86d4d";
  const outline = pal.outline;

  if (acc === "ribbon_clip") {
    if (backView) {
      drawRibbonBow(ctx, 184, 198, col, outline, 0.92, -0.22);
    } else if (sideProfile) {
      drawRibbonBow(ctx, 224, 186, col, outline, 0.88, -0.18);
    } else {
      drawRibbonBow(ctx, 178, 178, col, outline, 0.92, -0.34);
    }
    return;
  }

  if (acc === "hairpin") {
    if (backView) return;
    const px = sideProfile ? 236 : 182;
    const py = sideProfile ? 196 : 194;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.32);
    setupStroke(ctx, col, 4.8);
    ctx.beginPath();
    ctx.moveTo(-16, -4);
    ctx.lineTo(14, -4);
    ctx.moveTo(-12, 4);
    ctx.lineTo(18, 4);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (acc === "headband") {
    if (sideProfile) {
      setupStroke(ctx, col, 14);
      ctx.beginPath();
      ctx.arc(248, 226, 108, -Math.PI * 0.72, -Math.PI * 0.16);
      ctx.stroke();
      setupStroke(ctx, outline, 3.2);
      ctx.stroke();
      return;
    }
    setupStroke(ctx, col, 16);
    ctx.beginPath();
    ctx.arc(256, 226, 118, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();
    return;
  }

  if (acc === "cap") {
    if (backView) {
      const dome = p2d("M 134 196 C 138 110 192 84 256 84 C 320 84 374 110 378 196 Z");
      drawFillStrokePath(ctx, dome, col, outline);
      // Rear cutout + adjuster strap
      drawFillStrokePath(ctx, p2d("M 218 196 A 38 26 0 0 1 294 196 Z"), shadeHex(col, 0.72), outline, 3.6);
      drawRoundedRect(ctx, 212, 184, 88, 12, 5, "#2b2f38", outline, 3.2);
      return;
    }
    const dome = p2d("M 134 188 C 138 108 192 82 256 82 C 320 82 374 108 378 188 Z");
    drawFillStrokePath(ctx, dome, col, outline);
    if (sideProfile) {
      const brim = p2d("M 282 178 C 334 176 382 184 402 198 C 362 206 312 200 264 194 Z");
      drawFillStrokePath(ctx, brim, shadeHex(col, 0.82), outline, 4.6);
    } else {
      const brim = p2d("M 132 186 Q 256 164 380 186 Q 256 206 132 186 Z");
      drawFillStrokePath(ctx, brim, shadeHex(col, 0.82), outline, 4.6);
    }
    return;
  }

  if (acc === "peci") {
    // Classic Indonesian black velvet songkok / peci
    const pCol = def.hair.accessoryColor ?? "#1d1d22";
    const peci = p2d(
      sideProfile
        ? "M 164 166 L 176 104 Q 258 92 332 108 L 340 166 Q 252 152 164 166 Z"
        : "M 156 166 L 166 102 Q 256 90 346 102 L 356 166 Q 256 150 156 166 Z"
    );
    drawFillStrokePath(ctx, peci, pCol, outline, 5.2);
    // Subtle satin sheen along top rim
    ctx.save();
    ctx.globalAlpha = 0.28;
    setupStroke(ctx, "#8c96ab", 3.5);
    ctx.beginPath();
    ctx.moveTo(176, 114);
    ctx.quadraticCurveTo(256, 104, 336, 114);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Glasses (front view only)
  if ((acc === "glasses_round" || acc === "glasses_rect") && !sideProfile && !backView) {
    const gColor = def.hair.accessoryColor ?? "#5b6472";
    const strokeW = acc === "glasses_round" ? 3.4 : 4.8;
    setupStroke(ctx, gColor, strokeW);
    ctx.beginPath();
    ctx.moveTo(234, 248);
    ctx.quadraticCurveTo(256, 240, 278, 248);
    ctx.stroke();
    if (acc === "glasses_round") {
      drawEllipse(ctx, 215, 250, 31, 31, "rgba(255,255,255,0.06)", gColor, strokeW);
      drawEllipse(ctx, 297, 250, 31, 31, "rgba(255,255,255,0.06)", gColor, strokeW);
    } else {
      drawRoundedRect(ctx, 180, 222, 68, 56, 10, "rgba(255,255,255,0.06)", gColor, strokeW);
      drawRoundedRect(ctx, 264, 222, 68, 56, 10, "rgba(255,255,255,0.06)", gColor, strokeW);
    }
  }
}

// ---------------------------------------------------------------------------
// Eyes (2-tone parametric iris), Brows, Tired Lines, & Mouth
// ---------------------------------------------------------------------------

function drawEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  def: CharacterDefinition,
  expression: CharacterExpression,
  outline: string,
  opts: { isLeftEye?: boolean; sideProfile?: boolean; blink?: boolean } = {}
): void {
  const isLeft = Boolean(opts.isLeftEye);
  const side = Boolean(opts.sideProfile);
  const flipSign = side ? -1 : isLeft ? -1 : 1;
  const eyeStyle: EyeStyle = def.eyeStyle;
  const isFemale = eyeStyle === "female_almond";
  const isSharp = eyeStyle === "sharp_cool";
  const isRound = eyeStyle === "cheerful_round";

  ctx.save();
  ctx.translate(cx, cy);

  const heightScale = side ? 0.9 : 1.08;
  const widthScale = side ? 0.7 : 1.08;

  // Deterministic blink or closed expressions
  if (
    opts.blink ||
    expression === "merem_tenang" ||
    expression === "tertawa" ||
    expression === "merem"
  ) {
    const isJoy =
      !opts.blink && (expression === "tertawa" || expression === "merem");
    ctx.save();
    ctx.scale(flipSign * widthScale, heightScale);
    setupStroke(ctx, outline, isFemale ? 4.2 : 4.5);
    ctx.beginPath();
    if (isJoy) {
      ctx.moveTo(-18, 4.5);
      ctx.quadraticCurveTo(0, isFemale ? -12.5 : -10, 18, 4.5);
    } else {
      ctx.moveTo(-17, -2);
      ctx.quadraticCurveTo(0, 8.5, 17, -2);
    }
    ctx.stroke();

    if (isFemale) {
      setupStroke(ctx, outline, 2.8);
      ctx.beginPath();
      if (isJoy) {
        ctx.moveTo(15, 2.5);
        ctx.quadraticCurveTo(20, 0, 22, -4.5);
      } else {
        ctx.moveTo(15, -1);
        ctx.quadraticCurveTo(19, 1.5, 22, -1);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  const isWide = expression === "kaget" || expression === "kaget_tertahan";
  const isAngry = expression === "marah" || expression === "berkacak_pinggang";
  const isSad = expression === "sedih" || expression === "menangis";
  const isHalfLidded =
    (!isFemale && !isRound && isSad) ||
    (isSharp && !isWide);

  const rx =
    (isFemale
      ? isWide
        ? 19.8
        : 19.5
      : isRound
        ? 20.5
        : isSharp
          ? 18.8
          : 19.0) * widthScale;
  const ry =
    (isFemale
      ? isWide
        ? 21.8
        : isAngry
          ? 18.2
          : 20.2
      : isRound
        ? isWide
          ? 23.0
          : 21.8
        : isSharp
          ? isWide
            ? 20.5
            : 15.6
          : isWide
            ? 22.8
            : isHalfLidded
              ? 16.5
              : 19.6) * heightScale;

  // Neutral male face: a relaxed upper lid instead of the old sleepy half-lid
  const isCalmLid = !isFemale && !isRound && !isSharp && expression === "datar";

  const buildScleraPath = (): Path2D => {
    const p = new Path2D();
    if (isCalmLid) {
      p.moveTo(-rx, -ry * 0.56);
      p.quadraticCurveTo(0, -ry * 0.86, rx, -ry * 0.56);
      p.quadraticCurveTo(rx * 1.04, ry * 0.96, 0, ry * 0.96);
      p.quadraticCurveTo(-rx * 1.04, ry * 0.96, -rx, -ry * 0.56);
      p.closePath();
      return p;
    }
    if (isHalfLidded) {
      p.moveTo(-rx, -ry * 0.42);
      p.lineTo(rx, -ry * (isSharp ? 0.24 : 0.36));
      p.quadraticCurveTo(rx * 0.94, ry * 0.96, 0, ry * 0.96);
      p.quadraticCurveTo(-rx * 0.94, ry * 0.96, -rx, -ry * 0.42);
      p.closePath();
      return p;
    }
    if (isFemale) {
      const lift = isAngry ? -2.4 * heightScale : -1.4 * heightScale;
      p.moveTo(-rx * flipSign, 1.8 * heightScale);
      p.quadraticCurveTo(0, -ry * 1.18, rx * flipSign, lift);
      p.quadraticCurveTo(rx * 0.8 * flipSign, ry * 0.96, 0, ry * 0.96);
      p.quadraticCurveTo(-rx * 0.8 * flipSign, ry * 0.96, -rx * flipSign, 1.8 * heightScale);
      p.closePath();
      return p;
    }
    p.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    return p;
  };

  const scleraPath = buildScleraPath();
  ctx.fillStyle = "#fffdfa";
  ctx.fill(scleraPath);

  ctx.save();
  ctx.clip(scleraPath);

  const kagetBoost = !isFemale && isWide ? 1.14 : 1.0;
  const irisRx = (isFemale ? 11.2 : isRound ? 11.8 : 10.6) * kagetBoost * widthScale;
  const irisRy = (isFemale ? 14.5 : isRound ? 15.2 : 13.8) * kagetBoost * heightScale;
  const irisY = isHalfLidded ? -ry * 0.06 : isWide ? 0.0 : 1.0 * heightScale;

  // Parametric two-tone iris gradient from def.eyeColors
  const upper = def.eyeColors.upper;
  const lower = def.eyeColors.lower;
  const irisGrad = ctx.createLinearGradient(0, irisY - irisRy, 0, irisY + irisRy);
  irisGrad.addColorStop(0.0, shadeHex(upper, 0.72));
  irisGrad.addColorStop(0.42, upper);
  irisGrad.addColorStop(0.76, shadeHex(lower, 0.86));
  irisGrad.addColorStop(1.0, lower);

  ctx.beginPath();
  ctx.ellipse(0, irisY, irisRx, irisRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(0, irisY - irisRy * 0.06, irisRx * 0.44, irisRy * 0.44, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#100807";
  ctx.fill();

  const hlRx = (isFemale || isRound ? 3.6 : 3.2) * Math.min(1, widthScale + 0.16);
  const hlRy = (isFemale || isRound ? 4.3 : 3.8) * Math.min(1, heightScale + 0.18);
  drawEllipse(ctx, -irisRx * 0.4, irisY - irisRy * 0.34, hlRx, hlRy, "#ffffff", undefined, 0, -0.28);
  if (!side) {
    drawEllipse(ctx, irisRx * 0.36, irisY + irisRy * 0.44, isRound ? 2.1 : 1.5, isRound ? 2.1 : 1.5, "#fffcf5");
  }
  ctx.restore();

  ctx.save();
  ctx.scale(flipSign, 1);
  if (isHalfLidded) {
    setupStroke(ctx, outline, side ? 4.6 : 5.2);
    ctx.beginPath();
    ctx.moveTo(-rx - 2, -ry * 0.42);
    ctx.lineTo(rx + 2, -ry * (isSharp ? 0.24 : 0.34));
    ctx.stroke();
    setupStroke(ctx, "#3d2c28", 1.5);
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.62, ry * 0.96);
    ctx.quadraticCurveTo(0, ry * 1.05, rx * 0.62, ry * 0.94);
    ctx.stroke();
  } else if (isFemale) {
    const outerLift = isAngry ? -2.4 * heightScale : -1.4 * heightScale;
    setupStroke(ctx, outline, side ? 4.6 : 5.4);
    ctx.beginPath();
    ctx.moveTo(-rx - 1, 1.8 * heightScale);
    ctx.quadraticCurveTo(0, -ry * 1.24, rx + 2, outerLift);
    ctx.stroke();

    setupStroke(ctx, outline, side ? 2.8 : 3.5);
    ctx.beginPath();
    ctx.moveTo(rx - 0.5, outerLift + 0.5);
    ctx.quadraticCurveTo(rx + 5.8, outerLift - 2.0, rx + 8.0, outerLift - 6.8 * heightScale);
    ctx.stroke();

    if (!side) {
      setupStroke(ctx, outline, 2.2);
      ctx.beginPath();
      ctx.moveTo(rx + 1.5, outerLift + 3.0);
      ctx.quadraticCurveTo(rx + 6.2, outerLift + 1.8, rx + 8.2, outerLift - 1.5);
      ctx.stroke();
    }

    setupStroke(ctx, "#3d2c28", 1.3);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.38, ry * 0.98);
    ctx.quadraticCurveTo(rx * 0.12, ry * 1.04, rx * 0.55, ry * 0.9);
    ctx.stroke();
  } else {
    setupStroke(ctx, outline, side ? 4.6 : 5.2);
    ctx.beginPath();
    if (isAngry) {
      ctx.moveTo(-rx - 1.5, -ry * 0.44);
      ctx.quadraticCurveTo(0, -ry * 0.92, rx + 2, -ry * 0.12);
    } else {
      ctx.moveTo(-rx - 1.5, -ry * 0.08);
      ctx.quadraticCurveTo(0, -ry * 1.12, rx + 1.5, -ry * 0.08);
    }
    ctx.stroke();

    setupStroke(ctx, "#3d2c28", 1.5);
    ctx.globalAlpha = 0.42;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.65, ry * 0.96);
    ctx.quadraticCurveTo(0, ry * 1.05, rx * 0.65, ry * 0.96);
    ctx.stroke();
  }
  ctx.restore();

  // Very subtle under-eye fatigue line on sedih/datar (soft, NOT dark bruised bags!)
  if (def.tiredLines && (expression === "sedih" || expression === "datar" || expression === "sendu")) {
    ctx.save();
    ctx.globalAlpha = 0.13;
    setupStroke(ctx, shadeHex(def.skinTone, 0.72), 1.3);
    ctx.beginPath();
    ctx.moveTo(-rx * 0.3, ry * 1.26);
    ctx.quadraticCurveTo(0, ry * 1.34, rx * 0.26, ry * 1.25);
    ctx.stroke();
    ctx.restore();
  }

  if (expression === "menangis") {
    const tear = p2d("M -4 10 C -11 19 -10 30 -3 31 C 3 31 5 21 -4 10 Z");
    drawFillStrokePath(ctx, tear, "#8fd8ff", "#3472a1", 2.2);
    drawEllipse(ctx, -4, 19, 1.8, 3.0, "#ffffff");
  }

  ctx.restore();
}

function drawBrows(
  ctx: CanvasRenderingContext2D,
  expression: CharacterExpression,
  outline: string,
  eyeStyle: EyeStyle,
  eyeLayout: EyeLayout,
  sideProfile: boolean
): void {
  const isFemale = eyeStyle === "female_almond";
  setupStroke(ctx, outline, isFemale ? 3.8 : 4.4);

  if (sideProfile) {
    ctx.beginPath();
    if (expression === "marah") {
      ctx.moveTo(286, 214);
      ctx.lineTo(322, 224);
    } else if (expression === "sedih" || expression === "menangis" || expression === "sendu") {
      ctx.moveTo(286, 224);
      ctx.quadraticCurveTo(304, 213, 322, 216);
    } else if (expression === "kaget" || expression === "kaget_tertahan") {
      ctx.moveTo(284, 208);
      ctx.quadraticCurveTo(304, 195, 324, 207);
    } else {
      ctx.moveTo(286, 216);
      ctx.quadraticCurveTo(304, 208, 322, 215);
    }
    ctx.stroke();
    return;
  }

  const leftBrowX = eyeLayout === "tight_centered" ? 213 : 203;
  const rightBrowX = eyeLayout === "tight_centered" ? 299 : 309;

  const drawOne = (cx: number, sign: -1 | 1): void => {
    ctx.save();
    ctx.translate(0, 3);
    ctx.beginPath();
    if (expression === "marah" || expression === "berkacak_pinggang") {
      ctx.moveTo(cx + sign * 18, 212);
      ctx.quadraticCurveTo(cx, 216, cx - sign * 18, 226);
    } else if (expression === "sedih" || expression === "menangis") {
      ctx.moveTo(cx + sign * 18, 222);
      ctx.quadraticCurveTo(cx, 212, cx - sign * 18, 208);
    } else if (expression === "sendu") {
      ctx.moveTo(cx + sign * 19, 222);
      ctx.quadraticCurveTo(cx + sign * 2, 214, cx - sign * 16, 204);
    } else if (expression === "datar") {
      ctx.moveTo(cx - 16, 216);
      ctx.lineTo(cx + 16, 216);
    } else if (expression === "kaget" || expression === "kaget_tertahan") {
      ctx.moveTo(cx - 18, 208);
      ctx.quadraticCurveTo(cx, 194, cx + 18, 208);
    } else {
      ctx.moveTo(cx - 17, 215);
      ctx.quadraticCurveTo(cx, isFemale ? 204 : 207, cx + 17, 215);
    }
    ctx.stroke();
    ctx.restore();
  };

  drawOne(leftBrowX, -1);
  drawOne(rightBrowX, 1);
}

function drawMouth(
  ctx: CanvasRenderingContext2D,
  expression: CharacterExpression,
  outline: string,
  eyeStyle: EyeStyle,
  sideProfile: boolean,
  mouthOpen = false
): void {
  const isFemale = eyeStyle === "female_almond";
  const mx = sideProfile ? 331 : 256;
  const my = sideProfile ? 305 : 303;

  ctx.save();
  ctx.translate(mx, my);
  if (sideProfile) ctx.scale(0.62, 1);

  const canTalk =
    expression === "senyum" ||
    expression === "datar" ||
    expression === "sedih" ||
    expression === "sendu" ||
    expression === "merem_tenang" ||
    expression === "kaget_tertahan";
  if (mouthOpen && canTalk) {
    const d = p2d("M -9 -2 Q 0 1 9 -2 Q 7 9 0 10 Q -7 9 -9 -2 Z");
    drawFillStrokePath(ctx, d, "#8c2c34", outline, 3.4);
    drawEllipse(ctx, 0, 6.4, 5, 2.6, "#ee8484");
  } else if (expression === "sendu") {
    setupStroke(ctx, outline, 3.8);
    ctx.beginPath();
    ctx.moveTo(-9.5, 4);
    ctx.quadraticCurveTo(0, -1, 9.5, 4);
    ctx.stroke();
  } else if (expression === "kaget_tertahan") {
    drawEllipse(ctx, 0, 3, 6.2, 7, "#8c2c34", outline, 3.6);
  } else if (expression === "senyum") {
    setupStroke(ctx, outline, isFemale ? 3.8 : 4.2);
    ctx.beginPath();
    ctx.moveTo(-12.5, -2);
    ctx.quadraticCurveTo(0, isFemale ? 10 : 8.5, 12.5, -2);
    ctx.stroke();
  } else if (expression === "merem_tenang") {
    setupStroke(ctx, outline, 3.8);
    ctx.beginPath();
    ctx.moveTo(-10.5, 4);
    ctx.quadraticCurveTo(0, -1.5, 10.5, 4);
    ctx.stroke();
  } else if (expression === "tertawa" || expression === "merem") {
    const w = isFemale ? 16.5 : 18;
    const h = isFemale ? 15.5 : 17;
    const d = p2d(
      `M ${-w} -5 Q 0 -7 ${w} -5 Q ${w * 0.72} ${h} 0 ${h + 1} Q ${-w * 0.72} ${h} ${-w} -5 Z`
    );
    drawFillStrokePath(ctx, d, "#a6383e", outline, 3.8);
    ctx.save();
    ctx.clip(d);
    drawEllipse(ctx, 0, h * 0.78, w * 0.68, h * 0.42, "#ee8682");
    ctx.restore();
  } else if (expression === "datar") {
    setupStroke(ctx, outline, 4.0);
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.lineTo(11, 2);
    ctx.stroke();
  } else if (expression === "sedih") {
    setupStroke(ctx, outline, 4.0);
    ctx.beginPath();
    ctx.moveTo(-12.5, 7);
    ctx.quadraticCurveTo(0, -5.5, 12.5, 7);
    ctx.stroke();
  } else if (expression === "kaget") {
    drawEllipse(ctx, 0, 3, 10.5, 15.0, "#8c2c34", outline, 4.0);
    drawEllipse(ctx, 0, 11.5, 6.8, 4.2, "#ee8484");
  } else if (expression === "marah" || expression === "berkacak_pinggang") {
    const f = p2d("M -10.5 7 Q 0 -9 10.5 7 Q 0 1 -10.5 7 Z");
    drawFillStrokePath(ctx, f, "#df8b86", outline, 3.8);
  } else if (expression === "bicara_O") {
    drawEllipse(ctx, 0, 3, 12, 10.5, "#8c2c34", outline, 3.8);
    drawEllipse(ctx, 0, 8, 7.2, 4.2, "#ee8484");
  } else if (expression === "menangis") {
    setupStroke(ctx, outline, 4.0);
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.quadraticCurveTo(-6, 1, 0, 6);
    ctx.quadraticCurveTo(6, 11, 14, 3);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Parametric Outfit Rendering (Shoes, Bottoms, Tops, Outers, Scarf, Bag Strap)
// ---------------------------------------------------------------------------

function drawShoes(
  ctx: CanvasRenderingContext2D,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  sideProfile: boolean,
  backView: boolean
): void {
  const { shoeStyle, shoeColor } = outfit;
  const { outline, accent } = pal;

  if (shoeStyle === "boots") {
    if (sideProfile) {
      const boot = p2d(
        "M 232 574 L 272 574 L 278 600 C 296 604 304 614 300 626 L 230 626 Z"
      );
      drawFillStrokePath(ctx, boot, shoeColor, outline, 5.0);
      drawRoundedRect(ctx, 230, 620, 71, 8, 3, shadeHex(shoeColor, 0.55), outline, 3.4);
      return;
    }
    for (const sx of [218, 294]) {
      drawRoundedRect(ctx, sx - 22, 576, 44, 42, 8, shoeColor, outline, 4.6);
      drawEllipse(ctx, sx, 616, 26, 14, shoeColor, outline, 4.6);
      drawRoundedRect(ctx, sx - 25, 620, 50, 8, 3, shadeHex(shoeColor, 0.55), outline, 3.4);
    }
    return;
  }

  if (shoeStyle === "sneakers") {
    if (sideProfile) {
      const shoe = p2d(
        "M 232 608 C 232 592 254 590 278 598 C 296 604 304 614 300 626 L 232 626 Z"
      );
      drawFillStrokePath(ctx, shoe, shoeColor, outline, 5.0);
      drawRoundedRect(ctx, 232, 620, 69, 10, 4, accent, outline, 3.8);
      return;
    }
    for (const sx of [218, 294]) {
      drawEllipse(ctx, sx, 616, 28, 16, shoeColor, outline, 4.8);
      drawRoundedRect(ctx, sx - 27, 620, 54, 10, 5, accent, outline, 3.6);
      if (backView) {
        drawRoundedRect(ctx, sx - 10, 606, 20, 14, 3, shadeHex(shoeColor, 0.8), outline, 2.8);
      }
    }
    return;
  }

  // loafers
  if (sideProfile) {
    drawEllipse(ctx, 264, 620, 32, 14, shoeColor, outline, 5.0);
    setupStroke(ctx, shadeHex(shoeColor, 1.35), 3.0);
    ctx.beginPath();
    ctx.moveTo(256, 610);
    ctx.lineTo(278, 612);
    ctx.stroke();
    return;
  }
  for (const sx of [220, 292]) {
    drawEllipse(ctx, sx, 618, 26, 13, shoeColor, outline, 4.8);
    if (!backView) {
      drawRoundedRect(ctx, sx - 14, 607, 28, 7, 3, shadeHex(shoeColor, 0.72), outline, 2.6);
    }
  }
}

function drawLegsAndBottom(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  sideProfile: boolean,
  backView: boolean
): void {
  const { bottomStyle, bottomColor } = outfit;
  const { outline } = pal;

  if (bottomStyle === "shorts") {
    if (sideProfile) {
      // Bare lower legs + short socks
      drawFillStrokePath(ctx, p2d("M 238 548 L 274 548 L 276 610 L 238 610 Z"), def.skinTone, outline, 4.4);
      drawFillStrokePath(ctx, p2d("M 237 590 L 275 590 L 276 610 L 237 610 Z"), "#f2eee8", outline, 3.2);
      const s = p2d("M 218 490 L 292 490 L 296 558 L 222 558 Z");
      drawFillStrokePath(ctx, s, bottomColor, outline);
      return;
    }
    for (const lx of [200, 268]) {
      drawFillStrokePath(
        ctx,
        p2d(`M ${lx} 546 L ${lx + 42} 546 L ${lx + 40} 612 L ${lx + 2} 612 Z`),
        def.skinTone,
        outline,
        4.4
      );
      drawFillStrokePath(
        ctx,
        p2d(`M ${lx + 1} 592 L ${lx + 41} 592 L ${lx + 40} 612 L ${lx + 2} 612 Z`),
        "#f2eee8",
        outline,
        3.0
      );
    }
    const shorts = p2d(
      "M 192 490 L 320 490 L 322 558 L 266 558 L 259 532 L 253 532 L 246 558 L 190 558 Z"
    );
    drawFillStrokePath(ctx, shorts, bottomColor, outline);
    if (backView) {
      setupStroke(ctx, shadeHex(bottomColor, 0.72), 2.8);
      ctx.beginPath();
      ctx.moveTo(256, 492);
      ctx.lineTo(256, 532);
      ctx.stroke();
    }
    return;
  }

  if (bottomStyle === "pleated_skirt") {
    if (sideProfile) {
      const skirt = p2d("M 214 488 C 254 484 288 488 298 498 L 314 606 Q 260 618 200 606 Z");
      drawFillStrokePath(ctx, skirt, bottomColor, outline);
      ctx.save();
      ctx.clip(skirt);
      ctx.fillStyle = "rgba(18, 12, 16, 0.18)";
      ctx.fill(p2d("M 194 488 L 242 488 L 232 618 L 186 618 Z"));
      setupStroke(ctx, shadeHex(bottomColor, 0.72), 3.0);
      for (const px of [234, 258, 282]) {
        ctx.beginPath();
        ctx.moveTo(px, 494);
        ctx.lineTo(px + 6, 610);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const skirt = p2d(
      "M 192 492 L 320 492 C 334 536 342 574 342 606 Q 256 620 170 606 C 170 574 178 536 192 492 Z"
    );
    drawFillStrokePath(ctx, skirt, bottomColor, outline);
    ctx.save();
    ctx.clip(skirt);
    ctx.fillStyle = "rgba(24, 14, 16, 0.14)";
    ctx.fill(p2d("M 284 488 L 354 488 L 354 624 L 270 624 Z"));
    setupStroke(ctx, shadeHex(bottomColor, 0.68), 3.0);
    for (let i = -3; i <= 3; i++) {
      const topX = 256 + i * 17;
      const botX = 256 + i * 24;
      ctx.beginPath();
      ctx.moveTo(topX, 494);
      ctx.lineTo(botX, 612);
      ctx.stroke();
    }
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(skirt);
    return;
  }

  // trousers / jeans
  const isJeans = bottomStyle === "jeans";
  if (sideProfile) {
    const leg = p2d(
      "M 222 492 C 256 486 286 492 292 504 L 288 608 L 234 608 C 224 574 220 532 222 492 Z"
    );
    drawFillStrokePath(ctx, leg, bottomColor, outline);
    ctx.save();
    ctx.clip(leg);
    ctx.fillStyle = "rgba(10, 14, 24, 0.2)";
    ctx.fill(p2d("M 210 490 L 246 490 L 242 620 L 200 620 Z"));
    if (isJeans) {
      ctx.fillStyle = shadeHex(bottomColor, 1.24);
      ctx.fillRect(228, 594, 68, 16);
    }
    ctx.restore();
    return;
  }

  const pants = p2d(
    "M 192 490 L 320 490 C 324 532 320 572 314 608 L 268 608 L 261 548 L 251 548 L 244 608 L 198 608 C 192 572 188 532 192 490 Z"
  );
  drawFillStrokePath(ctx, pants, bottomColor, outline);
  ctx.save();
  ctx.clip(pants);
  ctx.fillStyle = "rgba(10, 14, 24, 0.22)";
  ctx.fill(p2d("M 278 486 L 332 486 L 328 618 L 266 618 Z"));
  if (isJeans) {
    ctx.fillStyle = shadeHex(bottomColor, 1.22);
    ctx.fillRect(190, 594, 134, 16);
    setupStroke(ctx, shadeHex(bottomColor, 0.65), 2.2);
    ctx.beginPath();
    ctx.moveTo(202, 496);
    ctx.lineTo(202, 608);
    ctx.moveTo(310, 496);
    ctx.lineTo(310, 608);
    ctx.stroke();
  }
  ctx.restore();
  if (backView) {
    setupStroke(ctx, shadeHex(bottomColor, 0.7), 2.6);
    ctx.beginPath();
    ctx.moveTo(256, 492);
    ctx.lineTo(256, 548);
    ctx.stroke();
    drawRoundedRect(ctx, 206, 502, 32, 26, 4, shadeHex(bottomColor, 0.88), outline, 2.6);
    drawRoundedRect(ctx, 274, 502, 32, 26, 4, shadeHex(bottomColor, 0.88), outline, 2.6);
  }
  setupStroke(ctx, outline);
  ctx.stroke(pants);
}

/** Tartan checks shared by torso AND sleeves so flannel stays flannel in every view */
function paintPlaid(ctx: CanvasRenderingContext2D, clip: Path2D, base: string): void {
  ctx.save();
  ctx.clip(clip);
  ctx.lineCap = "butt";
  for (const [color, width, offset, alpha] of [
    [shadeHex(base, 0.5), 11, 0, 0.62],
    [shadeHex(base, 1.45), 2.2, 13, 0.55],
  ] as const) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let y = 376 + offset; y < 576; y += 27) {
      ctx.moveTo(40, y);
      ctx.lineTo(472, y);
    }
    for (let x = 64 + offset; x < 470; x += 27) {
      ctx.moveTo(x, 340);
      ctx.lineTo(x, 580);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawTorsoAndOuter(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  sideProfile: boolean,
  backView: boolean
): void {
  const { topStyle, topColor, outerStyle, outerColor, scarfColor, bagStrapColor } = outfit;
  const { outline, accent } = pal;

  const isLongCoat = outerStyle === "coat_long";
  const coatBottomY = isLongCoat ? 566 : 502;

  if (sideProfile) {
    if (topStyle === "hoodie" || outerStyle === "field_jacket") {
      const hood = p2d("M 224 352 C 186 352 178 386 206 404 L 248 394 Z");
      drawFillStrokePath(ctx, hood, outerStyle === "none" ? topColor : outerColor, outline, 4.8);
    }
    drawFillStrokePath(ctx, p2d("M 244 344 L 274 344 L 278 378 L 240 378 Z"), pal.skinShadow, outline, 4.2);

    const hasOpenOuter =
      outerStyle === "cardigan" ||
      outerStyle === "flannel_open" ||
      outerStyle === "field_jacket" ||
      outerStyle === "coat_long" ||
      outerStyle === "denim_jacket" ||
      outerStyle === "blazer";

    const bodyFill = outerStyle !== "none" ? outerColor : topColor;
    const body = p2d(
      `M 218 368 Q 260 356 296 376 C 312 414 314 ${coatBottomY - 38} 302 ${coatBottomY} L 208 ${coatBottomY} C 198 ${coatBottomY - 40} 202 410 218 368 Z`
    );
    drawFillStrokePath(ctx, body, bodyFill, outline);
    ctx.save();
    ctx.clip(body);

    // Subtle back cel shadow
    ctx.fillStyle = "rgba(14, 18, 30, 0.2)";
    ctx.fill(p2d(`M 192 360 L 242 360 L 240 ${coatBottomY + 8} L 190 ${coatBottomY + 8} Z`));

    // Keep plaid flannel & cardigan/jacket details 100% consistent in side profile!
    if (outerStyle === "flannel_open") {
      paintPlaid(ctx, body, outerColor);
    } else if (outerStyle === "denim_jacket" || outerStyle === "field_jacket") {
      setupStroke(ctx, shadeHex(outerColor, 0.68), 3.0);
      ctx.beginPath();
      ctx.moveTo(206, 412);
      ctx.lineTo(310, 412);
      ctx.stroke();
    } else if (outerStyle === "cardigan") {
      setupStroke(ctx, shadeHex(outerColor, 0.72), 3.0);
      ctx.beginPath();
      ctx.moveTo(280, 372);
      ctx.lineTo(286, coatBottomY);
      ctx.moveTo(200, coatBottomY - 14);
      ctx.lineTo(312, coatBottomY - 14);
      ctx.stroke();
      for (const by of [424, 454, 482]) {
        drawEllipse(ctx, 276, by, 3.6, 3.6, shadeHex(outerColor, 0.55));
      }
    }

    // Inner shirt / blouse front strip visible when wearing an open outer!
    if (hasOpenOuter) {
      const innerStrip = p2d(
        `M 284 366 L 318 372 L 318 ${Math.min(502, coatBottomY)} L 288 ${Math.min(502, coatBottomY)} Z`
      );
      drawFillStrokePath(ctx, innerStrip, topColor, outline, 3.6);
    }
    ctx.restore();

    // Visible crisp collar peek (blouse_collar / shirt_button) on side profile!
    if (topStyle === "blouse_collar" || topStyle === "shirt_button") {
      drawFillStrokePath(
        ctx,
        p2d("M 264 360 L 296 368 L 284 388 L 258 374 Z"),
        topColor,
        outline,
        3.4
      );
    } else if (outerStyle === "denim_jacket" || outerStyle === "field_jacket" || outerStyle === "coat_long") {
      drawFillStrokePath(
        ctx,
        p2d("M 252 356 L 286 364 L 276 388 L 246 372 Z"),
        shadeHex(outerColor, 0.9),
        outline,
        3.4
      );
    }
    setupStroke(ctx, outline);
    ctx.stroke(body);
  } else if (backView) {
    // Full back torso silhouette
    const fill = outerStyle !== "none" && outerStyle !== "apron" ? outerColor : topColor;
    const torso = p2d(
      `M 184 374 C 204 358 308 358 328 374 C 336 420 336 ${coatBottomY - 30} ${isLongCoat ? 342 : 326} ${coatBottomY} Q 256 ${coatBottomY + 12} ${isLongCoat ? 170 : 186} ${coatBottomY} C 176 ${coatBottomY - 30} 176 420 184 374 Z`
    );
    drawFillStrokePath(ctx, torso, fill, outline);
    ctx.save();
    ctx.clip(torso);
    ctx.fillStyle = "rgba(12, 16, 26, 0.16)";
    ctx.fill(p2d(`M 278 358 L 352 358 L 352 ${coatBottomY + 20} L 266 ${coatBottomY + 20} Z`));
    if (outerStyle === "flannel_open") {
      paintPlaid(ctx, torso, outerColor);
    } else if (outerStyle === "field_jacket" || outerStyle === "denim_jacket") {
      setupStroke(ctx, shadeHex(outerColor, 0.65), 3.4);
      ctx.beginPath();
      ctx.moveTo(176, 408);
      ctx.lineTo(336, 408);
      ctx.moveTo(222, 408);
      ctx.lineTo(222, coatBottomY);
      ctx.moveTo(290, 408);
      ctx.lineTo(290, coatBottomY);
      ctx.stroke();
    } else if (outerStyle === "coat_long") {
      setupStroke(ctx, shadeHex(outerColor, 0.65), 3.2);
      ctx.beginPath();
      ctx.moveTo(256, 480);
      ctx.lineTo(256, coatBottomY);
      ctx.stroke();
    } else if (outerStyle === "apron") {
      // Apron cross-straps + bow knot tied at back waist
      setupStroke(ctx, outerColor, 11);
      ctx.beginPath();
      ctx.moveTo(214, 368);
      ctx.lineTo(296, 466);
      ctx.moveTo(298, 368);
      ctx.lineTo(216, 466);
      ctx.stroke();
      drawRibbonBow(ctx, 256, 466, outerColor, outline, 0.9, 0);
    }
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(torso);

    // Back collar / hood drape
    if (topStyle === "hoodie") {
      const hood = p2d("M 206 364 Q 256 420 306 364 Q 256 352 206 364 Z");
      drawFillStrokePath(ctx, hood, outerStyle !== "none" ? outerColor : topColor, outline, 4.6);
    } else if (outerStyle === "field_jacket" || outerStyle === "coat_long" || outerStyle === "denim_jacket" || outerStyle === "blazer") {
      drawFillStrokePath(
        ctx,
        p2d("M 218 358 L 294 358 L 288 378 L 224 378 Z"),
        shadeHex(outerColor, 0.85),
        outline,
        4.0
      );
    }
  } else {
    // Front view
    drawFillStrokePath(ctx, p2d("M 238 346 L 274 346 L 278 378 L 234 378 Z"), pal.skinShadow, outline, 4.0);

    const torso = p2d(
      "M 186 376 C 204 358 308 358 326 376 C 334 422 332 464 326 500 Q 256 510 186 500 C 180 464 178 422 186 376 Z"
    );
    drawFillStrokePath(ctx, torso, topColor, outline);

    // Top details (blouse_collar, crewneck_tee, shirt_button, sweater_knit, hoodie, kurta)
    ctx.save();
    ctx.clip(torso);
    if (topStyle === "sweater_knit") {
      setupStroke(ctx, shadeHex(topColor, 0.86), 2.8);
      for (let kx = 200; kx <= 312; kx += 16) {
        ctx.beginPath();
        ctx.moveTo(kx, 372);
        ctx.lineTo(kx, 502);
        ctx.stroke();
      }
    } else if (topStyle === "shirt_button" || topStyle === "kurta") {
      setupStroke(ctx, shadeHex(topColor, 0.72), 2.6);
      ctx.beginPath();
      ctx.moveTo(256, 372);
      ctx.lineTo(256, topStyle === "kurta" ? 446 : 500);
      ctx.stroke();
      for (const by of [394, 418, 442]) {
        drawEllipse(ctx, 256, by, 3.0, 3.0, shadeHex(topColor, 0.62));
      }
    } else if (topStyle === "hoodie") {
      setupStroke(ctx, outline, 3.6);
      ctx.beginPath();
      ctx.moveTo(256, 392);
      ctx.lineTo(256, 500);
      ctx.stroke();
      drawFillStrokePath(
        ctx,
        p2d("M 210 448 L 302 448 L 308 492 Q 256 498 204 492 Z"),
        shadeHex(topColor, 0.86),
        outline,
        3.4
      );
      setupStroke(ctx, accent, 3.6);
      ctx.beginPath();
      ctx.moveTo(243, 384);
      ctx.quadraticCurveTo(239, 410, 242, 428);
      ctx.moveTo(269, 384);
      ctx.quadraticCurveTo(273, 410, 270, 426);
      ctx.stroke();
    }
    ctx.restore();
    setupStroke(ctx, outline);
    ctx.stroke(torso);

    // Neat blouse collar or crewneck rim
    if (topStyle === "blouse_collar" || topStyle === "shirt_button") {
      drawFillStrokePath(ctx, p2d("M 230 364 L 256 382 L 240 392 L 222 374 Z"), topColor, outline, 3.6);
      drawFillStrokePath(ctx, p2d("M 282 364 L 256 382 L 272 392 L 290 374 Z"), topColor, outline, 3.6);
    } else if (topStyle === "crewneck_tee") {
      setupStroke(ctx, shadeHex(topColor, 0.7), 3.6);
      ctx.beginPath();
      ctx.arc(256, 358, 22, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (topStyle === "sweater_knit") {
      drawRoundedRect(ctx, 232, 356, 48, 20, 8, shadeHex(topColor, 0.94), outline, 3.8);
    }

    // Outer layer overlays
    if (outerStyle === "cardigan") {
      drawFillStrokePath(
        ctx,
        p2d("M 184 374 C 194 364 218 360 228 364 L 226 502 L 184 500 Z"),
        outerColor,
        outline,
        5.0
      );
      drawFillStrokePath(
        ctx,
        p2d("M 328 374 C 318 364 294 360 284 364 L 286 502 L 328 500 Z"),
        outerColor,
        outline,
        5.0
      );
      for (const by of [422, 452, 480]) {
        drawEllipse(ctx, 217, by, 3.2, 3.2, shadeHex(outerColor, 0.6));
      }
    } else if (outerStyle === "field_jacket") {
      const leftJ = p2d("M 182 372 C 194 360 224 358 234 366 L 234 506 L 182 504 Z");
      const rightJ = p2d("M 330 372 C 318 360 288 358 278 366 L 278 506 L 330 504 Z");
      drawFillStrokePath(ctx, leftJ, outerColor, outline, 5.0);
      drawFillStrokePath(ctx, rightJ, outerColor, outline, 5.0);
      // Utility flap pockets
      drawRoundedRect(ctx, 190, 444, 34, 28, 4, shadeHex(outerColor, 0.88), outline, 3.0);
      drawRoundedRect(ctx, 288, 444, 34, 28, 4, shadeHex(outerColor, 0.88), outline, 3.0);
      // High collar flaps
      drawFillStrokePath(ctx, p2d("M 218 358 L 242 366 L 232 390 L 210 374 Z"), shadeHex(outerColor, 0.84), outline, 3.6);
      drawFillStrokePath(ctx, p2d("M 294 358 L 270 366 L 280 390 L 302 374 Z"), shadeHex(outerColor, 0.84), outline, 3.6);
    } else if (outerStyle === "coat_long") {
      const leftC = p2d("M 180 372 C 194 358 228 358 238 368 L 238 566 L 170 564 Z");
      const rightC = p2d("M 332 372 C 318 358 284 358 274 368 L 274 566 L 342 564 Z");
      drawFillStrokePath(ctx, leftC, outerColor, outline, 5.0);
      drawFillStrokePath(ctx, rightC, outerColor, outline, 5.0);
      // Tailored lapels
      drawFillStrokePath(ctx, p2d("M 222 360 L 242 382 L 228 424 L 204 396 Z"), shadeHex(outerColor, 0.9), outline, 3.6);
      drawFillStrokePath(ctx, p2d("M 290 360 L 270 382 L 284 424 L 308 396 Z"), shadeHex(outerColor, 0.9), outline, 3.6);
    } else if (outerStyle === "flannel_open") {
      const drawPanel = (p: Path2D) => {
        drawFillStrokePath(ctx, p, outerColor, outline, 5.0);
        paintPlaid(ctx, p, outerColor);
        setupStroke(ctx, outline, 4.6);
        ctx.stroke(p);
      };
      drawPanel(p2d("M 182 374 C 194 364 222 360 232 366 L 232 504 L 182 502 Z"));
      drawPanel(p2d("M 330 374 C 318 364 290 360 280 366 L 280 504 L 330 502 Z"));
    } else if (outerStyle === "denim_jacket") {
      const leftD = p2d("M 182 372 C 196 360 226 358 234 366 L 234 498 L 182 496 Z");
      const rightD = p2d("M 330 372 C 316 360 286 358 278 366 L 278 498 L 330 496 Z");
      drawFillStrokePath(ctx, leftD, outerColor, outline, 5.0);
      drawFillStrokePath(ctx, rightD, outerColor, outline, 5.0);
      setupStroke(ctx, shadeHex(outerColor, 0.65), 2.8);
      ctx.beginPath();
      ctx.moveTo(192, 414);
      ctx.lineTo(226, 414);
      ctx.moveTo(286, 414);
      ctx.lineTo(320, 414);
      ctx.stroke();
      for (const by of [396, 428, 460]) {
        drawEllipse(ctx, 226, by, 3.0, 3.0, "#dcd6c8", outline, 1.8);
      }
      drawFillStrokePath(ctx, p2d("M 218 358 L 240 366 L 228 386 L 208 370 Z"), shadeHex(outerColor, 1.12), outline, 3.4);
      drawFillStrokePath(ctx, p2d("M 294 358 L 272 366 L 284 386 L 304 370 Z"), shadeHex(outerColor, 1.12), outline, 3.4);
    } else if (outerStyle === "blazer") {
      const leftB = p2d("M 182 372 C 196 360 228 358 242 368 L 254 504 L 182 500 Z");
      const rightB = p2d("M 330 372 C 316 360 284 358 270 368 L 258 504 L 330 500 Z");
      drawFillStrokePath(ctx, leftB, outerColor, outline, 5.0);
      drawFillStrokePath(ctx, rightB, outerColor, outline, 5.0);
      drawFillStrokePath(ctx, p2d("M 224 360 L 248 398 L 234 428 L 206 386 Z"), shadeHex(outerColor, 0.85), outline, 3.6);
      drawFillStrokePath(ctx, p2d("M 288 360 L 264 398 L 278 428 L 306 386 Z"), shadeHex(outerColor, 0.85), outline, 3.6);
    } else if (outerStyle === "apron") {
      const bib = p2d("M 218 408 L 294 408 L 308 564 Q 256 574 204 564 Z");
      drawFillStrokePath(ctx, bib, outerColor, outline, 4.4);
      setupStroke(ctx, outerColor, 9.0);
      ctx.beginPath();
      ctx.moveTo(226, 410);
      ctx.lineTo(218, 368);
      ctx.moveTo(286, 410);
      ctx.lineTo(294, 368);
      ctx.stroke();
      drawRoundedRect(ctx, 232, 488, 48, 38, 8, shadeHex(outerColor, 0.88), outline, 3.0);
    }
  }

  // Optional diagonal crossbody bag strap
  if (bagStrapColor) {
    setupStroke(ctx, bagStrapColor, sideProfile ? 13 : 14);
    ctx.beginPath();
    if (sideProfile) {
      ctx.moveTo(234, 364);
      ctx.lineTo(276, 496);
    } else if (backView) {
      ctx.moveTo(298, 362);
      ctx.lineTo(192, 496);
    } else {
      ctx.moveTo(214, 362);
      ctx.lineTo(318, 496);
    }
    ctx.stroke();
    setupStroke(ctx, outline, 2.8);
    ctx.stroke();
  }

  // Optional cozy scarf around neck (+ hanging tail)
  if (scarfColor) {
    if (backView) {
      drawFillStrokePath(
        ctx,
        p2d("M 212 350 Q 256 368 300 350 L 308 386 Q 256 404 204 386 Z"),
        scarfColor,
        outline,
        4.4
      );
      drawFillStrokePath(
        ctx,
        p2d("M 268 382 L 298 378 L 304 440 L 274 444 Z"),
        shadeHex(scarfColor, 0.88),
        outline,
        4.0
      );
    } else if (sideProfile) {
      drawFillStrokePath(
        ctx,
        p2d("M 224 348 Q 268 360 302 354 L 302 388 Q 258 398 220 384 Z"),
        scarfColor,
        outline,
        4.4
      );
      drawFillStrokePath(
        ctx,
        p2d("M 278 382 L 302 382 L 308 446 L 284 446 Z"),
        scarfColor,
        outline,
        4.0
      );
    } else {
      drawFillStrokePath(
        ctx,
        p2d("M 206 350 Q 256 372 306 350 L 314 388 Q 256 410 198 388 Z"),
        scarfColor,
        outline,
        4.4
      );
      drawFillStrokePath(
        ctx,
        p2d("M 262 388 L 294 384 L 300 456 L 268 458 Z"),
        scarfColor,
        outline,
        4.0
      );
      setupStroke(ctx, shadeHex(scarfColor, 0.7), 2.8);
      ctx.beginPath();
      ctx.moveTo(270, 444);
      ctx.lineTo(298, 444);
      ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------------------
// Held Props (Teacup, Radio, Sketchbook, Umbrella, Phone, Cold Coffee)
// ---------------------------------------------------------------------------

function drawTeacupFront(
  ctx: CanvasRenderingContext2D,
  outline: string,
  cx: number,
  cupBottomY: number
): void {
  const cupTopY = cupBottomY - 46;
  const cupHalfW = 30;
  drawEllipse(ctx, cx, cupBottomY + 2, 39, 10, "#f5ebe0", outline, 4.2);
  setupStroke(ctx, "#8c5742", 5.2);
  ctx.beginPath();
  ctx.arc(cx + cupHalfW + 1, cupTopY + 22, 10, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  const mug = p2d(
    `M ${cx - cupHalfW} ${cupTopY} L ${cx + cupHalfW} ${cupTopY} C ${cx + cupHalfW} ${cupBottomY - 12} ${cx + 21} ${cupBottomY} ${cx} ${cupBottomY} C ${cx - 21} ${cupBottomY} ${cx - cupHalfW} ${cupBottomY - 12} ${cx - cupHalfW} ${cupTopY} Z`
  );
  drawFillStrokePath(ctx, mug, "#efe2cf", outline, 4.6);
  drawEllipse(ctx, cx, cupTopY, cupHalfW, 8.2, "#b56a3b", outline, 3.8);
  ctx.save();
  ctx.clip(mug);
  ctx.fillStyle = "#c98b5b";
  ctx.fillRect(cx - cupHalfW - 2, cupTopY + 14, cupHalfW * 2 + 4, 12);
  ctx.restore();
  setupStroke(ctx, outline, 4.4);
  ctx.stroke(mug);
  drawEllipse(ctx, cx - 15, cupTopY + 22, 3.4, 8.5, "rgba(255,255,255,0.68)");

  ctx.save();
  ctx.globalAlpha = 0.72;
  setupStroke(ctx, "#fffaf0", 3.4);
  ctx.beginPath();
  ctx.moveTo(cx - 14, cupTopY - 12);
  ctx.bezierCurveTo(cx - 22, cupTopY - 26, cx - 6, cupTopY - 36, cx - 14, cupTopY - 50);
  ctx.moveTo(cx + 1, cupTopY - 14);
  ctx.bezierCurveTo(cx + 10, cupTopY - 30, cx - 8, cupTopY - 42, cx + 2, cupTopY - 58);
  ctx.moveTo(cx + 16, cupTopY - 11);
  ctx.bezierCurveTo(cx + 24, cupTopY - 24, cx + 10, cupTopY - 34, cx + 18, cupTopY - 46);
  ctx.stroke();
  ctx.restore();
}

function drawColdCoffee(
  ctx: CanvasRenderingContext2D,
  outline: string,
  cx: number,
  bottomY: number
): void {
  const topY = bottomY - 56;
  // Straw
  setupStroke(ctx, "#523222", 6.2);
  ctx.beginPath();
  ctx.moveTo(cx + 4, topY + 6);
  ctx.lineTo(cx + 16, topY - 24);
  ctx.stroke();
  // Clear plastic tapered cup (es kopi susu!)
  const cup = p2d(
    `M ${cx - 22} ${topY} L ${cx + 22} ${topY} L ${cx + 16} ${bottomY} L ${cx - 16} ${bottomY} Z`
  );
  drawFillStrokePath(ctx, cup, "#e8d2b8", outline, 4.2);
  ctx.save();
  ctx.clip(cup);
  const g = ctx.createLinearGradient(0, topY, 0, bottomY);
  g.addColorStop(0.0, "#4a2818");
  g.addColorStop(0.45, "#9c6d48");
  g.addColorStop(1.0, "#f0dfc8");
  ctx.fillStyle = g;
  ctx.fillRect(cx - 24, topY + 8, 48, 52);
  // Ice cubes
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(cx - 10, topY + 12, 10, 9);
  ctx.fillRect(cx + 2, topY + 16, 9, 9);
  ctx.restore();
  setupStroke(ctx, outline, 4.0);
  ctx.stroke(cup);
  // Dome lid
  drawFillStrokePath(
    ctx,
    p2d(`M ${cx - 25} ${topY + 2} Q ${cx} ${topY - 20} ${cx + 25} ${topY + 2} Z`),
    "rgba(240, 248, 255, 0.72)",
    outline,
    3.4
  );
}

function drawPhone(ctx: CanvasRenderingContext2D, outline: string, cx: number, cy: number): void {
  drawRoundedRect(ctx, cx - 18, cy - 30, 36, 60, 7, "#1b2130", outline, 4.2);
  ctx.save();
  const sGrad = ctx.createLinearGradient(cx, cy - 24, cx, cy + 24);
  sGrad.addColorStop(0.0, "#9be0ff");
  sGrad.addColorStop(1.0, "#3d6aa3");
  drawRoundedRect(ctx, cx - 13, cy - 24, 26, 48, 3, "#6db4e8", outline, 1.8);
  ctx.fillStyle = sGrad;
  ctx.fillRect(cx - 12, cy - 23, 24, 46);
  // Subtle diegetic clock/message lines
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillRect(cx - 7, cy - 17, 14, 4);
  ctx.fillStyle = "rgba(255,255,255,0.58)";
  ctx.fillRect(cx - 9, cy - 6, 18, 5);
  ctx.fillRect(cx - 9, cy + 3, 14, 5);
  ctx.restore();
}

type Pt = [number, number];

/** Kunci motor kecil: cincin, bilah logam bergerigi, dan gantungan terakota */
function drawMotorKey(ctx: CanvasRenderingContext2D, outline: string, hx: number, hy: number): void {
  setupStroke(ctx, outline, 7);
  ctx.beginPath();
  ctx.arc(hx, hy + 8, 11, 0, Math.PI * 2);
  ctx.stroke();
  setupStroke(ctx, "#dfe6ee", 3);
  ctx.stroke();
  drawRoundedRect(ctx, hx - 16, hy + 14, 18, 24, 6, "#2a2d36", outline, 3.4);
  drawFillStrokePath(
    ctx,
    p2d(`M ${hx - 11} ${hy + 36} L ${hx - 3} ${hy + 36} L ${hx - 3} ${hy + 60} L ${hx - 7} ${hy + 66} L ${hx - 11} ${hy + 60} L ${hx - 11} ${hy + 55} L ${hx - 16} ${hy + 52} L ${hx - 11} ${hy + 48} Z`),
    "#dfe6ee",
    outline,
    3.0
  );
  drawRoundedRect(ctx, hx + 4, hy + 16, 15, 30, 7, "#c86d4d", outline, 3.4);
}

/** Thick tapered sleeve along a curve shoulder -> elbow -> wrist, as a closed path */
function limbPath(sh: Pt, elbow: Pt, wrist: Pt, w0 = 34, w1 = 24): Path2D {
  const cx = 2 * elbow[0] - (sh[0] + wrist[0]) / 2;
  const cy = 2 * elbow[1] - (sh[1] + wrist[1]) / 2;
  const left: Pt[] = [];
  const right: Pt[] = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const u = 1 - t;
    const x = u * u * sh[0] + 2 * u * t * cx + t * t * wrist[0];
    const y = u * u * sh[1] + 2 * u * t * cy + t * t * wrist[1];
    const dx = 2 * u * (cx - sh[0]) + 2 * t * (wrist[0] - cx);
    const dy = 2 * u * (cy - sh[1]) + 2 * t * (wrist[1] - cy);
    const len = Math.hypot(dx, dy) || 1;
    const half = (w0 + (w1 - w0) * t) / 2;
    left.push([x - (dy / len) * half, y + (dx / len) * half]);
    right.push([x + (dy / len) * half, y - (dx / len) * half]);
  }
  const path = new Path2D();
  path.moveTo(left[0][0], left[0][1]);
  for (const [x, y] of left) path.lineTo(x, y);
  for (const [x, y] of right.reverse()) path.lineTo(x, y);
  path.closePath();
  return path;
}

interface Arm {
  sh: Pt;
  elbow: Pt;
  hand: Pt;
}

const HELD_IN_BOTH_HANDS = new Set<string>([
  "teacup",
  "tea_cup",
  "radio",
  "portable_radio",
  "sketchbook",
  "phone",
  "cold_coffee",
  "coffee_cup",
  "flower_bouquet",
]);

/** Radio carried by its handle: body centre relative to the gripping hand */
const HANDLE_DROP = 56;

function frontArms(pose: ArmPose, prop: LegacyProp, gait: number, angry: boolean): Arm[] {
  const L: Pt = [202, 392];
  const R: Pt = [310, 392];
  const arm = (elbowL: Pt, handL: Pt, elbowR: Pt, handR: Pt): Arm[] => [
    { sh: L, elbow: elbowL, hand: handL },
    { sh: R, elbow: elbowR, hand: handR },
  ];
  const umbrellaElbow: Pt = [360, 448];
  const umbrellaHand: Pt = [390, 428];
  if (angry) return arm([134, 440], [186, 482], [378, 440], [326, 482]);
  if (prop === "motor_key" && pose !== "hand_reach") return arm([160, 440], [164, 490], [368, 446], [338, 418]);
  if (pose === "hold_umbrella_radio") {
    const leftElbow: Pt = prop === "phone" ? [164, 446] : [162, 424];
    const leftHand: Pt = prop === "phone" ? [236, 454] : [172, 452];
    return prop === "umbrella_closed"
      ? arm(leftElbow, leftHand, [350, 438], [352, 476])
      : arm(leftElbow, leftHand, umbrellaElbow, umbrellaHand);
  }
  if (prop === "umbrella") return arm([170, 446], [172, 494], umbrellaElbow, umbrellaHand);
  if (prop === "radio" || prop === "portable_radio")
    return arm([158, 448], [196, 478], [354, 448], [316, 478]);
  if (HELD_IN_BOTH_HANDS.has(prop)) return arm([156, 452], [226, 466], [356, 452], [286, 466]);
  switch (pose) {
    case "hands_chest":
      return arm([160, 456], [232, 428], [352, 456], [280, 432]);
    case "hand_reach":
      return arm([170, 444], [176, 494], [372, 424], [420, 374]);
    case "crossed":
      return arm([158, 448], [288, 446], [354, 448], [224, 456]);
    case "run_swing":
      return gait === 2
        ? arm([162, 448], [160, 494], [382, 420], [338, 398])
        : arm([130, 420], [174, 398], [350, 448], [352, 494]);
    case "hands_down":
      return arm([174, 444], [176, 498], [338, 444], [336, 498]);
    case "hold_prop":
      return arm([156, 452], [226, 466], [356, 452], [286, 466]);
    default: {
      // Relaxed, slightly open arms (never the "hands glued to the belly" pose)
      const swing = gait === 1 ? 12 : gait === 2 ? -12 : 0;
      return arm([160, 440], [164, 490 - swing], [350, 436], [346, 488 + swing]);
    }
  }
}

/** Near arm in profile. `swing` runs -1..1 with the opposite leg. */
function sideArm(pose: ArmPose, prop: LegacyProp, swing: number, running: boolean): Arm {
  const sh: Pt = [252, 390];
  if (prop === "umbrella_closed") return { sh, elbow: [244, 446], hand: [268, 484] };
  if (prop === "motor_key" && pose !== "hand_reach") return { sh, elbow: [262, 446], hand: [316, 430] };
  if (prop === "umbrella" || pose === "hold_umbrella_radio")
    return { sh, elbow: [262, 450], hand: [308, 426] };
  if (HELD_IN_BOTH_HANDS.has(prop)) return { sh, elbow: [246, 452], hand: [298, 458] };
  if (pose === "hand_reach") return { sh, elbow: [298, 420], hand: [344, 398] };
  if (running || pose === "run_swing")
    return { sh, elbow: [252 + swing * 36, 442], hand: [262 + swing * 62, 462 - Math.max(0, swing) * 52] };
  return { sh, elbow: [250 + swing * 16, 444], hand: [258 + swing * 34, 492 - Math.abs(swing) * 6] };
}

function backArms(pose: ArmPose, prop: LegacyProp, swing: number, running: boolean): Arm[] {
  const L: Pt = [202, 390];
  const R: Pt = [310, 390];
  const lift = running ? 30 : 14;
  let left: Arm = { sh: L, elbow: [170, 440 - swing * 8], hand: [172, 494 - swing * lift] };
  let right: Arm = { sh: R, elbow: [342, 440 + swing * 8], hand: [340, 494 + swing * lift] };
  if (pose === "hand_reach") {
    right = { sh: R, elbow: [372, 424], hand: [416, 376] };
    if (prop === "umbrella") left = { sh: L, elbow: [152, 444], hand: [150, 426] };
    return [left, right];
  }
  if (pose === "hold_umbrella_radio") left = { sh: L, elbow: [162, 424], hand: [172, 450] };
  if (prop === "umbrella_closed") right = { sh: R, elbow: [350, 438], hand: [352, 474] };
  else if (prop === "umbrella" || pose === "hold_umbrella_radio")
    right = { sh: R, elbow: [362, 448], hand: [392, 426] };
  return [left, right];
}

/**
 * Sleeve from shoulder to wrist. Sharply bent arms are drawn as two jointed
 * segments (a single curve would loop outward and read as a stray tube).
 */
function drawSleeveAndHand(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  outline: string,
  arm: Arm,
  drawHand = true
): void {
  const sleeveColor =
    outfit.outerStyle !== "none" && outfit.outerStyle !== "apron"
      ? outfit.outerColor
      : outfit.topColor;
  const { sh, elbow, hand } = arm;
  const ux = elbow[0] - sh[0];
  const uy = elbow[1] - sh[1];
  const fx = hand[0] - elbow[0];
  const fy = hand[1] - elbow[1];
  const bend = (ux * fx + uy * fy) / ((Math.hypot(ux, uy) || 1) * (Math.hypot(fx, fy) || 1));
  const shapes: Path2D[] = [];
  if (bend < 0.45) {
    const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    shapes.push(limbPath(sh, mid(sh, elbow), elbow, 34, 29));
    shapes.push(limbPath(elbow, mid(elbow, hand), hand, 29, 24));
    const joint = new Path2D();
    joint.arc(elbow[0], elbow[1], 14.4, 0, Math.PI * 2);
    shapes.push(joint);
  } else {
    shapes.push(limbPath(sh, elbow, hand));
  }
  setupStroke(ctx, outline, 10.4);
  for (const shape of shapes) ctx.stroke(shape);
  ctx.fillStyle = sleeveColor;
  for (const shape of shapes) ctx.fill(shape);
  if (outfit.outerStyle === "flannel_open") {
    for (const shape of shapes) paintPlaid(ctx, shape, outfit.outerColor);
  }
  // Cuff band just before the wrist
  const len = Math.hypot(fx, fy) || 1;
  const cx = hand[0] - (fx / len) * 13;
  const cy = hand[1] - (fy / len) * 13;
  setupStroke(ctx, shadeHex(sleeveColor, 0.7), 5);
  ctx.beginPath();
  ctx.moveTo(cx - (fy / len) * 10, cy + (fx / len) * 10);
  ctx.lineTo(cx + (fy / len) * 10, cy - (fx / len) * 10);
  ctx.stroke();
  if (drawHand) drawHandShape(ctx, def, outline, hand);
}

function drawHandShape(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outline: string,
  hand: Pt
): void {
  drawEllipse(ctx, hand[0], hand[1], 13.5, 12, def.skinTone, outline, 4.4);
}

function drawStrap(ctx: CanvasRenderingContext2D, outline: string, from: Pt, to: Pt, sag = 18): void {
  const mx = (from[0] + to[0]) / 2;
  const my = (from[1] + to[1]) / 2 + sag;
  setupStroke(ctx, outline, 11.5);
  ctx.beginPath();
  ctx.moveTo(from[0], from[1]);
  ctx.quadraticCurveTo(mx, my, to[0], to[1]);
  ctx.stroke();
  setupStroke(ctx, "#a86a35", 6.5);
  ctx.stroke();
}

/** The one canonical radio (its dial halo is a real additive plane, see CutoutCharacter25D) */
function drawCarriedRadio(
  ctx: CanvasRenderingContext2D,
  outline: string,
  cx: number,
  cy: number,
  view: "front" | "back" | "side"
): void {
  drawRadioTua(ctx, { x: cx, y: cy, width: RADIO_TUA.spriteWidth, view, line: 4.6, ink: outline });
}

/** Umbrella shaft with its J handle (drawn behind the body and head) */
function drawUmbrellaShaft(
  ctx: CanvasRenderingContext2D,
  outline: string,
  hand: Pt,
  domeCx: number
): void {
  setupStroke(ctx, outline, 9.5);
  ctx.beginPath();
  ctx.moveTo(hand[0], hand[1] + 14);
  ctx.lineTo(domeCx, 24);
  ctx.stroke();
  setupStroke(ctx, "#cfd8e6", 3.8);
  ctx.stroke();
  setupStroke(ctx, outline, 10);
  ctx.beginPath();
  ctx.moveTo(hand[0], hand[1] + 6);
  ctx.lineTo(hand[0], hand[1] + 26);
  ctx.arc(hand[0] - 10, hand[1] + 26, 10, 0, Math.PI);
  ctx.stroke();
  setupStroke(ctx, "#a86a3c", 5.4);
  ctx.stroke();
}

/** Folded umbrella hanging from the hand (indoors, before stepping into rain) */
function drawClosedUmbrella(
  ctx: CanvasRenderingContext2D,
  outline: string,
  hand: Pt,
  angle: number
): void {
  ctx.save();
  ctx.translate(hand[0], hand[1]);
  ctx.rotate(angle);
  setupStroke(ctx, outline, 10);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -22);
  ctx.arc(-10, -22, 10, 0, Math.PI, true);
  ctx.stroke();
  setupStroke(ctx, "#a86a3c", 5.4);
  ctx.stroke();
  drawFillStrokePath(ctx, p2d("M -17 8 C -20 48 -9 100 -3 132 L 3 132 C 9 100 20 48 17 8 Z"), "#3d6390", outline, 5.0);
  setupStroke(ctx, "#2b4a72", 3.0);
  ctx.beginPath();
  ctx.moveTo(-6, 14);
  ctx.lineTo(-2, 124);
  ctx.moveTo(8, 14);
  ctx.lineTo(3, 120);
  ctx.stroke();
  drawRoundedRect(ctx, -16, 46, 32, 9, 3, "#24405f", outline, 3.0);
  setupStroke(ctx, outline, 7);
  ctx.beginPath();
  ctx.moveTo(0, 132);
  ctx.lineTo(0, 146);
  ctx.stroke();
  ctx.restore();
}

/** Wide scalloped canopy (drawn above the head so the face stays clear) */
function drawUmbrellaCanopy(
  ctx: CanvasRenderingContext2D,
  outline: string,
  cx: number,
  halfW: number,
  glow?: string
): void {
  const y = 112;
  const top = 18;
  const seg = (halfW * 2) / 4;
  const canopy = new Path2D();
  canopy.moveTo(cx - halfW, y);
  canopy.bezierCurveTo(cx - halfW * 0.92, top - 6, cx + halfW * 0.92, top - 6, cx + halfW, y);
  for (let i = 0; i < 4; i++) {
    const x1 = cx + halfW - seg * (i + 1);
    canopy.quadraticCurveTo(x1 + seg / 2, y - 26, x1, y);
  }
  canopy.closePath();
  drawFillStrokePath(ctx, canopy, "#3d6390", outline, 5.6);
  ctx.save();
  ctx.clip(canopy);
  ctx.fillStyle = "#2b4a72";
  ctx.fill(
    p2d(`M ${cx} ${top} Q ${cx + seg * 0.5} ${(top + y) / 2} ${cx} ${y} L ${cx + seg} ${y} Q ${cx + seg} ${(top + y) / 2 - 20} ${cx} ${top} Z`)
  );
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fill(p2d(`M ${cx - halfW * 0.72} ${y - 30} Q ${cx - halfW * 0.5} ${top + 14} ${cx - 14} ${top + 8} Q ${cx - halfW * 0.45} ${top + 30} ${cx - halfW * 0.72} ${y - 30} Z`));
  if (glow) {
    // stylized subsurface: lamp light soaking through the thin fabric near the rim
    const wrap = ctx.createLinearGradient(0, y - 40, 0, y);
    wrap.addColorStop(0, `${glow}00`);
    wrap.addColorStop(1, `${glow}55`);
    ctx.fillStyle = wrap;
    ctx.fillRect(cx - halfW, y - 40, halfW * 2, 40);
  }
  ctx.restore();
  setupStroke(ctx, outline, 3.0);
  ctx.beginPath();
  for (const k of [-1, 0, 1]) {
    ctx.moveTo(cx, top + 4);
    ctx.quadraticCurveTo(cx + seg * k * 0.72, (top + y) / 2 - 14, cx + seg * k, y);
  }
  ctx.stroke();
  setupStroke(ctx, outline, 7);
  ctx.beginPath();
  ctx.moveTo(cx, top + 6);
  ctx.lineTo(cx, 4);
  ctx.stroke();
}

function drawArmsAndProp(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  expression: CharacterExpression,
  prop: LegacyProp,
  armPose: ArmPose,
  sideProfile: boolean,
  backView: boolean,
  gait: number,
  swing: number,
  running: boolean
): void {
  const outline = pal.outline;
  const carriesRadio = armPose === "hold_umbrella_radio";
  const holdsRadio = prop === "radio" || prop === "portable_radio";

  if (backView) {
    const arms = backArms(armPose, prop, swing, running);
    const reachUmbrella = armPose === "hand_reach" && prop === "umbrella";
    for (const arm of arms) drawSleeveAndHand(ctx, def, outfit, outline, arm, false);
    if (prop === "umbrella_closed") drawClosedUmbrella(ctx, outline, arms[1].hand, -0.05);
    if (carriesRadio) {
      const [hx, hy] = arms[0].hand;
      drawStrap(ctx, outline, [306, 366], [hx + 34, hy + 18], 30);
      drawCarriedRadio(ctx, outline, hx, hy + HANDLE_DROP, "back");
    } else if (reachUmbrella) {
      // Reaching with right hand, umbrella in left hand: radio stays slung on the strap (rear view)
      drawStrap(ctx, outline, [306, 366], [248, 480], 22);
      drawCarriedRadio(ctx, outline, 224, 514, "back");
    }
    if (prop === "motor_key") drawMotorKey(ctx, outline, arms[1].hand[0], arms[1].hand[1]);
    for (const arm of arms) drawHandShape(ctx, def, outline, arm.hand);
    return;
  }

  if (sideProfile) {
    const arm = sideArm(armPose, prop, swing, running);
    if (carriesRadio) {
      // Worn on the rear hip: in profile we see the radio's side thickness
      drawStrap(ctx, outline, [264, 364], [214, 452], 6);
      drawCarriedRadio(ctx, outline, 208, 500, "side");
    }
    drawSleeveAndHand(ctx, def, outfit, outline, arm, false);
    if (prop === "umbrella_closed") drawClosedUmbrella(ctx, outline, arm.hand, 0.3);
    if (prop === "phone") drawPhone(ctx, outline, 308, 446);
    else if (prop === "cold_coffee") drawColdCoffee(ctx, outline, 306, 474);
    else if (prop === "teacup" || prop === "tea_cup") drawTeacupFront(ctx, outline, 312, 462);
    else if (holdsRadio) drawCarriedRadio(ctx, outline, 316, 470, "side");
    else if (prop === "motor_key") drawMotorKey(ctx, outline, arm.hand[0], arm.hand[1]);
    drawHandShape(ctx, def, outline, arm.hand);
    return;
  }

  const angry = expression === "berkacak_pinggang";
  const arms = frontArms(armPose, prop, gait, angry);
  if (carriesRadio) {
    // Carried by the handle; if the left hand is busy it hangs from the strap
    const [rx, ry]: Pt = prop === "phone" ? [170, 510] : [arms[0].hand[0], arms[0].hand[1] + HANDLE_DROP];
    drawStrap(ctx, outline, [308, 368], [rx + 30, ry - 36], 22);
    drawCarriedRadio(ctx, outline, rx, ry, "front");
  }
  for (const arm of arms) drawSleeveAndHand(ctx, def, outfit, outline, arm, false);
  if (prop === "umbrella_closed") drawClosedUmbrella(ctx, outline, arms[1].hand, -0.08);
  if (prop === "motor_key") drawMotorKey(ctx, outline, arms[1].hand[0], arms[1].hand[1]);

  if (!angry) {
    if (prop === "teacup" || prop === "tea_cup") {
      drawTeacupFront(ctx, outline, 256, 486);
    } else if (holdsRadio) {
      drawCarriedRadio(ctx, outline, 256, 470, "front");
    } else if (prop === "sketchbook") {
      // Detailed year-end pocket notebook: cream pages, warm cover, stitched spine, label & bookmark
      drawRoundedRect(ctx, 224, 428, 70, 64, 7, "#fff7e6", outline, 4.0);
      setupStroke(ctx, "#c8b698", 2.0);
      ctx.beginPath();
      ctx.moveTo(291, 434);
      ctx.lineTo(291, 486);
      ctx.moveTo(234, 489);
      ctx.lineTo(288, 489);
      ctx.stroke();
      // Bookmark ribbon tail peeking beneath the notebook
      drawFillStrokePath(
        ctx,
        p2d("M 268 486 L 278 486 L 278 504 L 273 498 L 268 504 Z"),
        "#c86d4d",
        outline,
        3.2
      );
      // Warm cream-tan hardcover
      drawRoundedRect(ctx, 218, 421, 74, 65, 7, "#f0dfc2", outline, 4.4);
      // Stitched spine binding (sage-olive harmonizing with warm coat & scarf)
      drawRoundedRect(ctx, 218, 421, 16, 65, 5, "#6f8c7a", outline, 4.0);
      setupStroke(ctx, "#e8f0e6", 2.4);
      for (const sy of [435, 453, 471]) {
        ctx.beginPath();
        ctx.moveTo(222, sy);
        ctx.lineTo(230, sy);
        ctx.stroke();
      }
      // Subtle vertical elastic closure strap on the right
      drawRoundedRect(ctx, 279, 421, 6, 65, 2, "#8a5a44", outline, 2.2);
      // Title label patch with neat ink lines
      drawRoundedRect(ctx, 240, 434, 34, 22, 4, "#fffaf0", "#8a6d52", 2.4);
      setupStroke(ctx, "#6e5542", 2.0);
      ctx.beginPath();
      ctx.moveTo(246, 442);
      ctx.lineTo(268, 442);
      ctx.moveTo(246, 449);
      ctx.lineTo(262, 449);
      ctx.stroke();
      // Subtle cover note flourish underneath label
      setupStroke(ctx, "#b89c7a", 2.0);
      ctx.beginPath();
      ctx.moveTo(242, 466);
      ctx.lineTo(271, 466);
      ctx.moveTo(242, 473);
      ctx.lineTo(264, 473);
      ctx.stroke();
    } else if (prop === "phone") {
      drawPhone(ctx, outline, carriesRadio ? 240 : 256, 446);
    } else if (prop === "cold_coffee") {
      drawColdCoffee(ctx, outline, 256, 482);
    } else if (prop === "coffee_cup") {
      drawFillStrokePath(ctx, p2d("M 238 434 L 274 434 L 270 482 L 242 482 Z"), "#f6eadb", outline, 4.4);
      drawRoundedRect(ctx, 239, 449, 34, 17, 2, "#8e5432", outline, 3.0);
    }
  }

  for (const arm of arms) drawHandShape(ctx, def, outline, arm.hand);
}

// ---------------------------------------------------------------------------
// Locomotion: 8-pose walk / run cycle with real hip-knee-ankle joints
// ---------------------------------------------------------------------------

/** [thigh angle (+ forward), knee bend] in degrees, one leg over a full cycle */
const WALK_CYCLE: ReadonlyArray<readonly [number, number]> = [
  [26, 4], // contact
  [16, 18], // down
  [2, 6], // passing
  [-12, 4], // up
  [-26, 10],
  [-14, 46], // toe off
  [6, 62], // passing (swing)
  [24, 20], // reach
];
const RUN_CYCLE: ReadonlyArray<readonly [number, number]> = [
  [30, 22], // contact
  [10, 44], // down
  [-16, 22], // push off
  [-36, 42], // flight
  [-32, 92], // back kick
  [-4, 110], // recover
  [34, 90], // knee drive
  [44, 34], // reach
];

const HIP_X = 254;
const HIP_Y = 500;
const THIGH = 58;
const SHIN = 54;
const GROUND_ANKLE = 610;

interface LegPose {
  knee: Pt;
  ankle: Pt;
  foot: number;
}

function legPose(cycle: ReadonlyArray<readonly [number, number]>, index: number, hipX: number): LegPose {
  const [thigh, bend] = cycle[((index % 8) + 8) % 8];
  const a = (thigh * Math.PI) / 180;
  const b = ((thigh - bend) * Math.PI) / 180;
  const knee: Pt = [hipX + THIGH * Math.sin(a), HIP_Y + THIGH * Math.cos(a)];
  const ankle: Pt = [knee[0] + SHIN * Math.sin(b), knee[1] + SHIN * Math.cos(b)];
  const foot = (Math.max(-20, Math.min(40, -(thigh - bend) * 0.45)) * Math.PI) / 180;
  return { knee, ankle, foot };
}

interface SideGait {
  near: LegPose;
  far: LegPose;
  /** Body bob: keeps the planted foot on the ground */
  dy: number;
  lean: number;
  /** Arm swing -1..1, opposite to the near leg */
  swing: number;
}

function sideGait(phase: number, running: boolean): SideGait {
  const cycle = running ? RUN_CYCLE : WALK_CYCLE;
  const i = phase - 1;
  const near = legPose(cycle, i, HIP_X + 3);
  const far = legPose(cycle, i + 4, HIP_X - 5);
  const flight = running && (phase === 4 || phase === 8) ? 12 : 0;
  return {
    near,
    far,
    dy: GROUND_ANKLE - Math.max(near.ankle[1], far.ankle[1]) - flight,
    lean: ((running ? 9 : 2.5) * Math.PI) / 180,
    swing: -Math.cos((i / 8) * Math.PI * 2),
  };
}

function segment(a: Pt, b: Pt, w0: number, w1: number): Path2D {
  return limbPath(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b, w0, w1);
}

function drawLegSide(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  pose: LegPose,
  hipX: number,
  shade: number
): void {
  const { outline } = pal;
  const bare = outfit.bottomStyle === "pleated_skirt" || outfit.bottomStyle === "shorts";
  const thighColor = shadeHex(outfit.bottomStyle === "pleated_skirt" ? def.skinTone : outfit.bottomColor, shade);
  const shinColor = shadeHex(bare ? def.skinTone : outfit.bottomColor, shade);
  const thigh = segment([hipX, HIP_Y], pose.knee, 40, 31);
  const shin = segment(pose.knee, pose.ankle, 31, 27);
  const joint = new Path2D();
  joint.arc(pose.knee[0], pose.knee[1], 15.4, 0, Math.PI * 2);

  // Shoe first so the trouser hem overlaps the ankle
  ctx.save();
  ctx.translate(pose.ankle[0], pose.ankle[1]);
  ctx.rotate(pose.foot);
  ctx.translate(-252, -604);
  drawShoes(ctx, { ...outfit, shoeColor: shadeHex(outfit.shoeColor, shade) }, pal, true, false);
  ctx.restore();

  setupStroke(ctx, outline, 10.4);
  for (const shape of [thigh, shin, joint]) ctx.stroke(shape);
  ctx.fillStyle = shinColor;
  ctx.fill(shin);
  ctx.fillStyle = thighColor;
  ctx.fill(thigh);
  ctx.fill(joint);
}

function drawWalkingLegsSide(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  gait: SideGait
): void {
  drawLegSide(ctx, def, outfit, pal, gait.far, HIP_X - 5, 0.66);
  drawRoundedRect(ctx, HIP_X - 30, HIP_Y - 16, 62, 34, 14, outfit.bottomColor, pal.outline, 4.6);
  drawLegSide(ctx, def, outfit, pal, gait.near, HIP_X + 3, 1);
  if (outfit.bottomStyle === "pleated_skirt") {
    drawLegsAndBottom(ctx, def, outfit, pal, true, false);
  }
}

/** Seen from behind: the swinging leg foreshortens and shows its sole */
function drawWalkingLegsBack(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  pal: DerivedPalette,
  phase: number
): void {
  const swingHalf = phase <= 4 ? 1 : 0;
  const lift = Math.sin((((phase - 1) % 4) + 0.5) / 4 * Math.PI) * 30;
  for (const half of [0, 1]) {
    const up = half === swingHalf ? lift : 0;
    const sx = half === 0 ? 220 : 292;
    ctx.save();
    ctx.beginPath();
    ctx.rect(half * 256, 0, 256, SPRITE_VIEW_H);
    ctx.clip();
    if (up > 4) {
      // Rubber sole tipped towards the viewer
      drawEllipse(ctx, sx, 618 - up * 0.9, 23, 9 + up * 0.22, shadeHex(outfit.shoeColor, 0.5), pal.outline, 4.6);
      setupStroke(ctx, "#cdbfae", 2.8);
      ctx.beginPath();
      for (const k of [-6, 2, 10]) {
        ctx.moveTo(sx - 13, 618 - up * 0.9 + k);
        ctx.lineTo(sx + 13, 618 - up * 0.9 + k);
      }
      ctx.stroke();
      ctx.translate(0, -up);
    } else {
      drawShoes(ctx, outfit, pal, false, true);
    }
    drawLegsAndBottom(ctx, def, outfit, pal, false, true);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Core Synchronous Character Renderer
// ---------------------------------------------------------------------------

function drawChibiBase(
  ctx: CanvasRenderingContext2D,
  def: CharacterDefinition,
  outfit: OutfitDefinition,
  expression: CharacterExpression,
  facing: CharacterFacing,
  prop: LegacyProp,
  armPose: ArmPose,
  blink: boolean,
  gait: number,
  running: boolean,
  mouthOpen: boolean,
  canopyGlow?: string
): void {
  const pal = derivePalette(def, outfit);
  const backView = facing === "back";
  const sideProfile = facing === "left" || facing === "right";
  const flipX = facing === "left";
  const outline = pal.outline;

  const wearsUmbrella =
    prop === "umbrella" || (armPose === "hold_umbrella_radio" && prop !== "umbrella_closed");
  const half = gait === 0 ? 0 : gait <= 4 ? 1 : 2;
  const walk = sideProfile && gait > 0 ? sideGait(gait, running) : null;
  const swing = walk ? walk.swing : gait > 0 ? Math.cos(((gait - 1) / 8) * Math.PI * 2) : 0;

  ctx.save();
  if (flipX) {
    ctx.translate(SPRITE_VIEW_W, 0);
    ctx.scale(-1, 1);
  }

  /** Torso, arms, head and umbrella ride the gait (bob + forward lean) */
  const ride = (): void => {
    if (!walk) return;
    ctx.translate(HIP_X, HIP_Y + walk.dy);
    ctx.rotate(walk.lean);
    ctx.translate(-HIP_X, -HIP_Y);
  };

  if (backView) {
    const reachUmbrella = armPose === "hand_reach" && prop === "umbrella";
    if (gait > 0) {
      drawWalkingLegsBack(ctx, def, outfit, pal, gait);
      // hip sway + shoulder bob
      ctx.translate(Math.sin(((gait - 1) / 8) * Math.PI * 2) * 6, -Math.abs(Math.sin((gait / 4) * Math.PI)) * 7);
    } else {
      drawShoes(ctx, outfit, pal, false, true);
      drawLegsAndBottom(ctx, def, outfit, pal, false, true);
    }
    drawTorsoAndOuter(ctx, def, outfit, pal, false, true);
    if (wearsUmbrella)
      drawUmbrellaShaft(
        ctx,
        outline,
        reachUmbrella ? [150, 426] : [392, 426],
        reachUmbrella ? 250 : 292
      );
    drawArmsAndProp(ctx, def, outfit, pal, expression, prop, armPose, false, true, half, swing, running);
    drawHairBackView(ctx, def, pal);
    drawAccessory(ctx, def, pal, false, true);
    if (wearsUmbrella) drawUmbrellaCanopy(ctx, outline, reachUmbrella ? 250 : 286, 176, canopyGlow);
    ctx.restore();
    return;
  }

  const shaftHand: Pt = sideProfile ? [308, 426] : [390, 428];
  const domeCx = sideProfile ? 276 : 292;

  // 1. Shaft + rear hair
  ctx.save();
  ride();
  if (wearsUmbrella) drawUmbrellaShaft(ctx, outline, shaftHand, domeCx);
  drawHairBack(ctx, def, pal, sideProfile);
  ctx.restore();

  // 2. Legs
  if (walk) {
    ctx.save();
    ctx.translate(0, walk.dy);
    drawWalkingLegsSide(ctx, def, outfit, pal, walk);
    ctx.restore();
  } else {
    if (gait === 0) {
      drawShoes(ctx, outfit, pal, sideProfile, false);
    } else {
      // front view step: alternate feet lift
      for (const foot of [0, 1]) {
        const lifted = (half === 1 && foot === 0) || (half === 2 && foot === 1);
        ctx.save();
        ctx.beginPath();
        ctx.rect(foot * 256, 0, 256, SPRITE_VIEW_H);
        ctx.clip();
        ctx.translate(0, lifted ? -18 : 2);
        drawShoes(ctx, outfit, pal, false, false);
        ctx.restore();
      }
    }
    drawLegsAndBottom(ctx, def, outfit, pal, sideProfile, false);
  }

  ride();
  drawTorsoAndOuter(ctx, def, outfit, pal, sideProfile, false);

  // 3. Arms + held prop
  drawArmsAndProp(ctx, def, outfit, pal, expression, prop, armPose, sideProfile, false, half, swing, running);
  // 4. Ears (hidden under hijab)
  const faceShape: FaceShape = def.faceShape;
  const eyeLayout: EyeLayout = def.eyeLayout ?? "tight_centered";
  const eyeStyle: EyeStyle = def.eyeStyle;
  if (!isHijab(def.hair.style)) {
    if (sideProfile) {
      // side ear is painted on top of the side hair (see drawSideHair)
    } else {
      const earXOffset =
        faceShape === "oval_taper_female" ? 90 : faceShape === "round_soft" ? 105 : 104;
      for (const dir of [-1, 1]) {
        const ex = 256 + dir * (earXOffset + 3);
        drawEllipse(ctx, ex, 263, 18, 22, def.skinTone, outline, 5.2);
        setupStroke(ctx, outline, 3.0);
        ctx.beginPath();
        ctx.arc(ex + dir * 2, 263, 8.5, dir > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, dir > 0 ? Math.PI * 1.5 : Math.PI * 0.4);
        ctx.stroke();
      }
    }
  }

  // 5. Head contour + chin cel shadow
  const headPath = sideProfile ? buildSideHeadPath() : buildFrontHeadPath(faceShape);
  drawFillStrokePath(ctx, headPath, def.skinTone, outline, OUTLINE_W);
  ctx.save();
  ctx.clip(headPath);
  const glow = ctx.createRadialGradient(214, 208, 8, 236, 236, 150);
  glow.addColorStop(0, "rgba(255,246,228,0.42)");
  glow.addColorStop(0.55, "rgba(255,238,214,0.08)");
  glow.addColorStop(1, "rgba(150,84,70,0.16)");
  ctx.fillStyle = glow;
  ctx.fillRect(120, 110, 280, 270);
  ctx.fillStyle = "rgba(155, 92, 66, 0.11)";
  ctx.fill(
    sideProfile
      ? p2d("M 164 294 Q 262 344 366 306 L 366 370 L 164 370 Z")
      : p2d("M 148 302 Q 256 346 364 302 L 364 372 L 148 372 Z")
  );
  ctx.restore();
  setupStroke(ctx, outline, OUTLINE_W);
  ctx.stroke(headPath);

  // 6. Central face triangle coordinates
  const leftEyeX = eyeLayout === "tight_centered" ? 213 : 203;
  const rightEyeX = eyeLayout === "tight_centered" ? 299 : 309;

  if (sideProfile) {
    drawSoftBlush(ctx, 304, 292, 22, 13, pal.blush);
  } else {
    drawSoftBlush(ctx, leftEyeX - 17, 291, 25, 14, pal.blush);
    drawSoftBlush(ctx, rightEyeX + 17, 291, 25, 14, pal.blush);
  }

  // 7. Nose mark
  if (!sideProfile) {
    setupStroke(ctx, pal.skinShadow, 3.0);
    ctx.beginPath();
    ctx.arc(256, 281, 3.8, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }

  // 8. Optional mole (off by default!)
  if (def.mole && !sideProfile) {
    drawEllipse(ctx, 294, 306, 3.4, 3.4, outline);
  }

  // 9. Eyes & mouth
  if (sideProfile) {
    drawEye(ctx, 309, 254, def, expression, outline, { sideProfile: true, blink });
  } else {
    drawEye(ctx, leftEyeX, 256, def, expression, outline, { isLeftEye: true, blink });
    drawEye(ctx, rightEyeX, 256, def, expression, outline, { isLeftEye: false, blink });
  }
  drawMouth(ctx, expression, outline, eyeStyle, sideProfile, mouthOpen);

  // 10. Skull-covering side hair, then front bangs / hijab drape
  if (sideProfile) drawSideHair(ctx, def, pal);
  drawHairFront(ctx, def, pal, sideProfile);

  // 11. Eyebrows over bangs so always crisp & readable
  drawBrows(ctx, expression, outline, eyeStyle, eyeLayout, sideProfile);

  // 12. Hair accessories / glasses / hats
  drawAccessory(ctx, def, pal, sideProfile, false);

  if (wearsUmbrella) {
    drawUmbrellaCanopy(ctx, outline, domeCx, sideProfile ? 168 : 176, canopyGlow);
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Public Canvas Texture Factories + Caching (Full Definition Hash!)
// ---------------------------------------------------------------------------

const spriteCanvasCache = new Map<string, HTMLCanvasElement>();
const reflectionCache = new Map<string, HTMLCanvasElement>();

function resolveHeldProp(
  def: CharacterDefinition,
  options: CharacterRenderOptions
): LegacyProp {
  return options.heldProp ?? options.prop ?? def.defaultHeldProp ?? "none";
}

function getCacheKey(
  def: CharacterDefinition,
  options: CharacterRenderOptions
): string {
  const outfit = options.outfit ?? def.defaultOutfit;
  const blurRounded = Math.round((options.blurPx ?? 0) * 2) / 2;
  return [
    def.id,
    def.gender,
    def.skinTone,
    def.faceShape,
    def.eyeStyle,
    def.eyeLayout,
    def.eyeColors.upper,
    def.eyeColors.lower,
    def.tiredLines ? "t" : "f",
    def.mole ? "m" : "f",
    def.hair.style,
    def.hair.color,
    def.hair.highlightColor ?? "",
    def.hair.accessory ?? "none",
    def.hair.accessoryColor ?? "",
    outfit.topStyle,
    outfit.topColor,
    outfit.outerStyle,
    outfit.outerColor,
    outfit.scarfColor ?? "",
    outfit.bottomStyle,
    outfit.bottomColor,
    outfit.shoeStyle,
    outfit.shoeColor,
    outfit.bagStrapColor ?? "",
    outfit.accentColor ?? "",
    options.expression,
    options.facing ?? "front",
    resolveHeldProp(def, options),
    options.armPose ?? "default_calm",
    options.blink ? "b1" : "b0",
    `g${options.gait ?? 0}${options.running ? "r" : ""}`,
    options.mouthOpen ? "m1" : "m0",
    options.rimSide ?? "",
    options.rimColor ?? "",
    options.goldSilhouette ? "gold" : "",
    options.shade ? `${options.shade.side}${options.shade.color}${options.shade.strength}` : "",
    options.canopyGlow ?? "",
    blurRounded,
  ].join("|");
}

const MAX_CACHED_SPRITES = 180;

/**
 * Thin gradient over the side turned away from the key light. Only solid pixels
 * are shaded, so soft glows (radio dial) never turn into dark discs.
 */
function shadeStandee(
  ctx: CanvasRenderingContext2D,
  shade: NonNullable<CharacterRenderOptions["shade"]>
): void {
  const W = SPRITE_CANVAS_W;
  const H = SPRITE_CANVAS_H;
  const strength = Math.max(0, Math.min(0.24, shade.strength));
  const n = parseInt(shade.color.slice(1), 16);
  const tone = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const image = ctx.getImageData(0, 0, W, H);
  const d = image.data;
  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  for (let y = 0; y < H; y++) {
    const vertical = shade.side === "bottom" ? clamp01((y / H - 0.46) / 0.44) : 0;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      if (d[i + 3] < 170) continue;
      const amount =
        strength *
        (shade.side === "right"
          ? clamp01((x / W - 0.47) / 0.25)
          : shade.side === "left"
            ? clamp01((0.53 - x / W) / 0.25)
            : vertical);
      if (amount <= 0) continue;
      d[i] += (tone[0] - d[i]) * amount;
      d[i + 1] += (tone[1] - d[i + 1]) * amount;
      d[i + 2] += (tone[2] - d[i + 2]) * amount;
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** Keep sprite memory bounded on long renders (oldest entry is dropped first) */
function remember(cache: Map<string, HTMLCanvasElement>, key: string, canvas: HTMLCanvasElement): void {
  cache.set(key, canvas);
  if (cache.size > MAX_CACHED_SPRITES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

function makeSpriteCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = SPRITE_CANVAS_W;
  c.height = SPRITE_CANVAS_H;
  return c;
}

function tintSilhouette(source: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = makeSpriteCanvas();
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  return c;
}

export function renderChibiSpriteCanvas(
  def: CharacterDefinition,
  options: CharacterRenderOptions
): HTMLCanvasElement {
  const key = getCacheKey(def, options);
  const cached = spriteCanvasCache.get(key);
  if (cached) return cached;

  const outfit = options.outfit ?? def.defaultOutfit;
  const facing = options.facing ?? "front";
  const prop = resolveHeldProp(def, options);
  const armPose: ArmPose = options.armPose ?? "default_calm";
  const blink = Boolean(options.blink);
  const blurPx = options.blurPx ?? 0;

  const artCanvas = makeSpriteCanvas();
  const artCtx = artCanvas.getContext("2d");
  if (!artCtx) return artCanvas;

  const sx = SPRITE_CANVAS_W / SPRITE_VIEW_W;
  const sy = SPRITE_CANVAS_H / SPRITE_VIEW_H;
  artCtx.save();
  artCtx.scale(sx, sy);
  drawChibiBase(
    artCtx,
    def,
    outfit,
    options.expression,
    facing,
    prop,
    armPose,
    blink,
    options.gait ?? 0,
    Boolean(options.running),
    Boolean(options.mouthOpen),
    options.canopyGlow
  );
  artCtx.restore();

  if (options.goldSilhouette) {
    artCtx.save();
    artCtx.globalCompositeOperation = "source-atop";
    const gold = artCtx.createLinearGradient(0, 0, 0, SPRITE_CANVAS_H);
    gold.addColorStop(0, "rgba(255,236,184,0.90)");
    gold.addColorStop(1, "rgba(255,190,104,0.86)");
    artCtx.fillStyle = gold;
    artCtx.fillRect(0, 0, SPRITE_CANVAS_W, SPRITE_CANVAS_H);
    artCtx.restore();
  }

  if (options.shade && !options.goldSilhouette) {
    shadeStandee(artCtx, options.shade);
  }

  // Finishing pass: one-sided rim light (behind) + unified #1b161e ink silhouette
  let outCanvas = makeSpriteCanvas();
  const outCtx = outCanvas.getContext("2d");
  if (!outCtx) return artCanvas;

  if (options.rimSide && blurPx <= 0.05) {
    const rim = tintSilhouette(artCanvas, options.rimColor ?? "#bcd6ff");
    const d = 9;
    const offsets: Array<[number, number]> =
      options.rimSide === "left"
        ? [[-d, -2]]
        : options.rimSide === "right"
          ? [[d, -2]]
          : options.rimSide === "top"
            ? [[0, -d]]
            : [
                [-d, -2],
                [d, -2],
              ];
    for (const [dx, dy] of offsets) outCtx.drawImage(rim, dx, dy);
  }
  const ink = tintSilhouette(artCanvas, options.goldSilhouette ? "#d99b4e" : "#1b161e");
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    outCtx.drawImage(ink, Math.cos(a) * 3.2, Math.sin(a) * 3.2);
  }
  outCtx.drawImage(artCanvas, 0, 0);

  if (blurPx > 0.05) {
    const blurred = makeSpriteCanvas();
    const bCtx = blurred.getContext("2d");
    if (bCtx) {
      bCtx.filter = `blur(${blurPx}px)`;
      bCtx.drawImage(outCanvas, 0, 0);
      outCanvas = blurred;
    }
  }

  remember(spriteCanvasCache, key, outCanvas);
  return outCanvas;
}

export function renderChibiReflectionCanvas(
  def: CharacterDefinition,
  options: CharacterRenderOptions
): HTMLCanvasElement {
  const key = `${getCacheKey(def, options)}|refl`;
  const cached = reflectionCache.get(key);
  if (cached) return cached;

  const sprite = renderChibiSpriteCanvas(def, options);
  const refl = document.createElement("canvas");
  refl.width = sprite.width;
  refl.height = sprite.height;
  const ctx = refl.getContext("2d");
  if (ctx) {
    ctx.save();
    ctx.filter = "blur(5px)";
    ctx.drawImage(sprite, 0, 0);
    ctx.restore();

    ctx.globalCompositeOperation = "destination-in";
    const g = ctx.createLinearGradient(0, refl.height * 0.94, 0, refl.height * 0.14);
    g.addColorStop(0.0, "rgba(255,255,255,0.92)");
    g.addColorStop(0.38, "rgba(255,255,255,0.54)");
    g.addColorStop(0.75, "rgba(255,255,255,0.16)");
    g.addColorStop(1.0, "rgba(255,255,255,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, refl.width, refl.height);
  }
  remember(reflectionCache, key, refl);
  return refl;
}

/** Lightweight 2D preview helper */
export const ChibiSpritePreview: React.FC<{
  profile: CharacterDefinition;
  expression: CharacterExpression;
  facing?: CharacterFacing;
  outfit?: OutfitDefinition;
  prop?: LegacyProp;
  width?: number;
}> = ({ profile, expression, facing = "front", outfit, prop, width = 240 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const height = Math.round(width / SPRITE_ASPECT);

  useEffect(() => {
    const dest = canvasRef.current;
    if (!dest) return;
    const src = renderChibiSpriteCanvas(profile, {
      expression,
      facing,
      outfit,
      prop,
    });
    const ctx = dest.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(src, 0, 0, dest.width, dest.height);
  }, [profile, expression, facing, outfit, prop]);

  return (
    <canvas
      ref={canvasRef}
      width={SPRITE_CANVAS_W}
      height={SPRITE_CANVAS_H}
      style={{ width, height, display: "block" }}
    />
  );
};
