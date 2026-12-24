import React, { useEffect, useRef } from "react";
import type {
  ChibiCharacterProfile,
  ChibiExpression,
  ChibiEyeLayout,
  ChibiEyeStyle,
  ChibiFaceShape,
  ChibiFacing,
  ChibiProp,
  ChibiRenderOptions,
} from "./types";

/** Logical drawing coordinate system (1.5x supersampled to 768x1024 canvas) */
export const SPRITE_VIEW_W = 512;
export const SPRITE_VIEW_H = 682;
export const SPRITE_CANVAS_W = 768;
export const SPRITE_CANVAS_H = 1024;
export const SPRITE_ASPECT = SPRITE_CANVAS_W / SPRITE_CANVAS_H; // 0.75

/** Feet baseline in normalized UV space (from bottom of texture) */
export const SPRITE_FEET_BOTTOM_FRAC = (SPRITE_VIEW_H - 636) / SPRITE_VIEW_H;

const OUTLINE_W = 6.4;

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

function hasAcc(profile: ChibiCharacterProfile, name: string): boolean {
  return Boolean(profile.accessories?.includes(name as never));
}

function resolveFaceShape(profile: ChibiCharacterProfile): ChibiFaceShape {
  if (profile.faceShape) return profile.faceShape;
  return profile.hairStyle === "hijab_layered" ||
    profile.hairStyle === "hijab_draped" ||
    profile.hairStyle === "straight_bob" ||
    profile.hairStyle === "bun"
    ? "oval_taper_female"
    : "soft_taper_male";
}

function resolveEyeLayout(profile: ChibiCharacterProfile): ChibiEyeLayout {
  return profile.eyeLayout ?? "tight_centered";
}

/**
 * Calibrated front face geometry:
 * - `oval_taper_female`: inverted-egg vertical oval tapering delicately into a small rounded chin
 *     width = 180px (166..346), height = 218px (140..358) -> H:W = 1.21:1 (target 1.18–1.25:1)
 * - `soft_taper_male`: wider temples/upper cheeks with soft tapered jaw & appealing chin
 *     width = 204px (154..358), height = 220px (138..358) -> H:W = 1.08:1 (target 1.05–1.12:1)
 */
function buildFrontHeadPath(faceShape: ChibiFaceShape): Path2D {
  if (faceShape === "oval_taper_female") {
    return p2d(
      "M 256 140 C 314 140 346 178 346 232 C 346 286 322 330 284 350 C 270 357 262 358 256 358 C 250 358 242 357 228 350 C 190 330 166 286 166 232 C 166 178 198 140 256 140 Z"
    );
  }
  return p2d(
    "M 256 138 C 320 138 358 176 358 228 C 358 282 334 326 292 349 C 276 357 264 358 256 358 C 248 358 236 357 220 349 C 178 326 154 282 154 228 C 154 176 192 138 256 138 Z"
  );
}

/**
 * Smooth continuous side-profile head facing right:
 * clean rounded forehead, gentle subtle nose curve, soft chin — zero stray lines!
 */
function buildSideHeadPath(): Path2D {
  return p2d(
    "M 258 136 C 314 136 348 176 350 226 C 351 246 356 256 359 266 C 362 276 354 282 348 286 C 349 298 346 312 340 322 C 326 346 298 358 264 358 C 204 358 172 316 172 252 C 172 184 206 136 258 136 Z"
  );
}

// ---------------------------------------------------------------------------
// Back Hair / Back Hijab Layers (with Soft Cel Shading)
// ---------------------------------------------------------------------------

function drawHairBack(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  sideProfile: boolean
): void {
  const { hairStyle, hairColor, hairShadow, outlineColor } = profile;

  if (hairStyle === "hijab_layered" || hairStyle === "hijab_draped") {
    if (sideProfile) {
      const back = p2d(
        "M 244 104 C 164 108 124 174 128 266 C 132 340 162 406 208 424 L 302 414 C 334 388 348 308 338 198 C 330 136 296 100 244 104 Z"
      );
      drawFillStrokePath(ctx, back, hairColor, outlineColor);
      ctx.save();
      ctx.clip(back);
      drawFillStrokePath(
        ctx,
        p2d("M 134 268 C 148 344 190 398 272 414 L 194 428 C 138 398 118 332 126 268 Z"),
        hairShadow,
        outlineColor,
        0
      );
      ctx.restore();
      return;
    }

    // Slimmer vertical flowing sage-cream hijab silhouette framing inverted-egg face
    const outer = p2d(
      "M 256 92 C 176 92 130 156 128 258 C 126 334 140 406 170 442 L 342 442 C 372 406 386 334 384 258 C 382 156 336 92 256 92 Z"
    );
    drawFillStrokePath(ctx, outer, hairColor, outlineColor);

    // Soft cel shadow along lower-right contour inside outer hijab
    ctx.save();
    ctx.clip(outer);
    const shade = p2d(
      "M 294 104 C 366 146 384 248 368 358 C 358 404 342 436 320 454 L 398 454 L 398 104 Z"
    );
    ctx.fillStyle = "rgba(38, 56, 44, 0.22)";
    ctx.fill(shade);
    ctx.restore();
    setupStroke(ctx, outlineColor);
    ctx.stroke(outer);
    return;
  }

  if (hairStyle === "comma_messy") {
    if (sideProfile) {
      const back = p2d(
        "M 248 100 C 186 102 146 150 144 218 C 142 266 154 304 176 326 L 160 338 L 194 344 L 184 358 L 222 352 C 266 348 332 326 350 232 C 362 172 324 98 248 100 Z"
      );
      drawFillStrokePath(ctx, back, hairColor, outlineColor);
      ctx.save();
      ctx.clip(back);
      ctx.fillStyle = hairShadow;
      ctx.fill(
        p2d("M 136 226 C 154 276 178 320 226 348 L 146 364 Z")
      );
      ctx.restore();
      setupStroke(ctx, outlineColor);
      ctx.stroke(back);
      return;
    }

    // Layered messy-straight dark espresso silhouette with soft nape tufts
    const base = p2d(
      "M 256 96 C 182 96 130 146 124 226 C 122 254 128 286 144 304 L 136 292 C 132 268 136 246 142 232 L 154 294 L 358 294 L 370 232 C 376 246 380 268 376 292 L 368 304 C 384 286 390 254 388 226 C 382 146 330 96 256 96 Z"
    );
    drawFillStrokePath(ctx, base, hairColor, outlineColor);
    // Soft cel underside shadow
    ctx.save();
    ctx.clip(base);
    ctx.fillStyle = hairShadow;
    ctx.fill(p2d("M 118 244 Q 256 268 394 244 L 394 316 L 118 316 Z"));
    ctx.restore();
    return;
  }

  if (hairStyle === "curly_short") {
    const cx = sideProfile ? 238 : 256;
    const puffs: Array<[number, number, number]> = [
      [132, 260, 40],
      [126, 210, 44],
      [142, 162, 46],
      [182, 128, 48],
      [230, 108, 50],
      [284, 108, 50],
      [332, 128, 46],
      [368, 166, 44],
      [382, 216, 42],
      [374, 264, 38],
    ];
    ctx.save();
    ctx.fillStyle = outlineColor;
    for (const [px, py, r] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, r + OUTLINE_W, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = hairColor;
    for (const [px, py, r] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(cx, 206, sideProfile ? 94 : 128, 88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (hairStyle === "straight_bob") {
    drawFillStrokePath(
      ctx,
      p2d(
        "M 256 98 C 168 98 118 156 116 254 C 114 318 126 352 148 368 L 364 368 C 386 352 398 318 396 254 C 394 156 344 98 256 98 Z"
      ),
      hairColor,
      outlineColor
    );
    return;
  }

  if (hairStyle === "bun") {
    drawEllipse(ctx, 256, 86, 46, 40, hairColor, outlineColor);
    drawFillStrokePath(
      ctx,
      p2d(
        "M 256 106 C 170 106 128 164 128 248 C 128 310 156 352 256 352 C 356 352 384 310 384 248 C 384 164 342 106 256 106 Z"
      ),
      hairColor,
      outlineColor
    );
    return;
  }

  // spiky_short
  drawFillStrokePath(
    ctx,
    p2d(
      "M 136 252 L 114 214 L 140 198 L 124 152 L 166 144 L 176 98 L 222 118 L 258 84 L 290 116 L 338 96 L 346 144 L 388 152 L 372 198 L 398 214 L 376 252 Z"
    ),
    hairColor,
    outlineColor
  );
}

// ---------------------------------------------------------------------------
// Front Hair Bangs & Hijab Layered Drapes (Soft Cel Highlights & Shadows)
// ---------------------------------------------------------------------------

function drawHairFront(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  sideProfile: boolean
): void {
  const { hairStyle, hairColor, hairHighlight, hairShadow, outlineColor } = profile;

  if (hairStyle === "hijab_layered" || hairStyle === "hijab_draped") {
    if (sideProfile) {
      // Soft cream inner cap band peeking around forehead
      drawFillStrokePath(
        ctx,
        p2d("M 262 142 C 306 142 336 172 344 218 C 326 184 298 164 256 160 Z"),
        hairHighlight,
        outlineColor,
        4.2
      );
      // Draped shoulder wrap curving softly down chest
      const wrap = p2d(
        "M 140 304 C 170 364 238 386 322 368 C 344 364 352 388 342 422 C 326 462 246 476 178 446 C 142 428 128 362 140 304 Z"
      );
      drawFillStrokePath(ctx, wrap, hairColor, outlineColor);
      setupStroke(ctx, outlineColor, 3.8);
      ctx.beginPath();
      ctx.moveTo(166, 378);
      ctx.quadraticCurveTo(250, 412, 336, 386);
      ctx.stroke();
      return;
    }

    // Soft cream-oat inner cap framing slimmer vertical oval forehead snugly
    drawFillStrokePath(
      ctx,
      p2d(
        "M 166 226 C 168 164 206 134 256 134 C 306 134 344 164 346 226 C 330 176 296 156 256 156 C 216 156 182 176 166 226 Z"
      ),
      hairHighlight,
      outlineColor,
      4.2
    );

    // Subtle soft highlight ribbon on upper-left hijab crown (catches dusk sun!)
    ctx.save();
    ctx.globalAlpha = 0.42;
    setupStroke(ctx, hairHighlight, 7.0);
    ctx.beginPath();
    ctx.arc(254, 214, 114, -Math.PI * 0.82, -Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();

    // Vertical snug cheek wrap curving underneath the dainty rounded chin
    const mainDrape = p2d(
      "M 130 282 C 148 358 200 398 256 398 C 312 398 364 358 382 282 C 392 320 384 378 358 412 C 328 450 286 468 254 470 C 208 472 164 494 146 472 C 128 446 120 356 130 282 Z"
    );
    drawFillStrokePath(ctx, mainDrape, hairColor, outlineColor);

    // Soft cel shadow layered beneath chin & inside folds
    ctx.save();
    ctx.clip(mainDrape);
    ctx.fillStyle = hairShadow;
    ctx.globalAlpha = 0.42;
    ctx.fill(
      p2d(
        "M 142 332 C 198 394 294 408 378 340 L 378 398 C 296 456 196 452 140 406 Z"
      )
    );
    ctx.restore();

    // Long asymmetrical left-chest scarf tail (very distinct silhouette!)
    const leftTail = p2d(
      "M 148 372 C 172 406 216 420 258 416 C 244 466 218 504 178 508 C 152 510 136 486 134 446 C 132 416 138 394 148 372 Z"
    );
    drawFillStrokePath(ctx, leftTail, hairColor, outlineColor, 5.2);

    // Gentle fabric crease lines
    setupStroke(ctx, outlineColor, 3.8);
    ctx.beginPath();
    ctx.moveTo(166, 382);
    ctx.quadraticCurveTo(256, 420, 358, 368);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(166, 434);
    ctx.quadraticCurveTo(208, 444, 240, 430);
    ctx.stroke();

    // Tiny subtle gold-brass hijab pin on left shoulder fold
    if (hasAcc(profile, "hijab_pin")) {
      drawEllipse(ctx, 214, 412, 5.5, 5.5, "#f0cb78", outlineColor, 2.8);
      drawEllipse(ctx, 212, 410, 2.0, 2.0, "#fff8e0");
    }
    return;
  }

  if (hairStyle === "comma_messy") {
    if (sideProfile) {
      // Flowing front comma bang sweeping gently over forehead
      const sideBang = p2d(
        "M 232 104 C 298 98 348 134 360 198 C 362 214 352 232 340 236 C 344 210 336 184 318 168 C 314 190 296 208 274 216 C 280 196 278 176 266 164 C 254 188 238 206 218 220 C 216 186 220 142 232 104 Z"
      );
      drawFillStrokePath(ctx, sideBang, hairColor, outlineColor, 5.4);

      // Soft warm highlight ribbon across side hair
      ctx.save();
      ctx.globalAlpha = 0.6;
      setupStroke(ctx, hairHighlight, 6.2);
      ctx.beginPath();
      ctx.arc(254, 178, 56, -Math.PI * 0.85, -Math.PI * 0.28);
      ctx.stroke();
      ctx.restore();

      // Tiny casual crown strand (messy charm!)
      setupStroke(ctx, outlineColor, 5.2);
      ctx.beginPath();
      ctx.moveTo(222, 108);
      ctx.quadraticCurveTo(212, 84, 240, 88);
      ctx.stroke();
      return;
    }

    // Soft forehead shadow under bangs
    ctx.save();
    ctx.fillStyle = "rgba(80, 46, 38, 0.16)";
    ctx.fill(
      p2d("M 152 198 Q 256 232 360 198 L 352 162 L 160 162 Z")
    );
    ctx.restore();

    // Signature stylish comma-hair bangs + messy layered side locks
    const bangs = p2d(
      "M 140 218 C 142 146 192 102 256 102 C 320 102 370 146 372 218 L 358 240 C 356 206 348 184 334 172 C 334 198 320 220 296 228 C 304 206 300 184 286 168 C 280 202 256 226 222 232 C 204 234 190 226 184 214 C 194 218 210 214 218 202 C 216 184 208 172 196 164 C 186 192 170 216 152 234 Z"
    );
    drawFillStrokePath(ctx, bangs, hairColor, outlineColor, 5.4);

    // Subtle soft highlight sheen band across crown
    ctx.save();
    ctx.globalAlpha = 0.55;
    setupStroke(ctx, hairHighlight, 7.5);
    ctx.beginPath();
    ctx.arc(256, 184, 72, -Math.PI * 0.82, -Math.PI * 0.24);
    ctx.stroke();
    ctx.restore();

    // Subtle stray ahoge tuft on top crown
    const tuft = p2d("M 244 106 C 234 78 266 72 276 86 C 260 88 256 96 258 106 Z");
    drawFillStrokePath(ctx, tuft, hairColor, outlineColor, 4.4);
    return;
  }

  // Fallback for curly_short / straight_bob / bun / spiky_short
  drawFillStrokePath(
    ctx,
    p2d(
      "M 144 214 C 148 152 194 120 256 120 C 318 120 364 152 368 214 C 338 176 298 182 266 170 C 232 184 184 176 144 214 Z"
    ),
    hairColor,
    outlineColor,
    5.2
  );
}

// ---------------------------------------------------------------------------
// Expressive Eyes (1/6–1/7 face width, open bottom, wing flick & half-lidded)
// ---------------------------------------------------------------------------

function resolveEyeStyle(profile: ChibiCharacterProfile): ChibiEyeStyle {
  if (profile.eyeStyle) return profile.eyeStyle;
  return profile.hairStyle === "hijab_layered" ||
    profile.hairStyle === "hijab_draped" ||
    profile.hairStyle === "straight_bob" ||
    profile.hairStyle === "bun"
    ? "female_almond"
    : "male_calm";
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  expression: ChibiExpression,
  eyeColor: string,
  outline: string,
  eyeStyle: ChibiEyeStyle,
  opts: { isLeftEye?: boolean; sideProfile?: boolean } = {}
): void {
  const isLeft = Boolean(opts.isLeftEye);
  const side = Boolean(opts.sideProfile);
  // On side profile (drawn facing right), outer corner toward ear is -x; on front view mirror left/right outward
  const flipSign = side ? -1 : isLeft ? -1 : 1;
  const isFemale = eyeStyle === "female_almond";

  ctx.save();
  ctx.translate(cx, cy);

  // Side profile: ~35–40% shorter vertically so it tucks cleanly inside contour
  const heightScale = side ? 0.62 : 1.0;
  const widthScale = side ? 0.72 : 1.0;

  // --- Closed eyes: split into `merem_tenang` (calm/melancholic) vs `tertawa` (joyful) ---
  if (
    expression === "merem_tenang" ||
    expression === "tertawa" ||
    expression === "merem"
  ) {
    const isCalmClosed = expression === "merem_tenang";
    ctx.save();
    ctx.scale(flipSign * widthScale, heightScale);
    setupStroke(ctx, outline, isFemale ? 4.2 : 4.5);
    ctx.beginPath();
    if (isCalmClosed) {
      // Gentle downward relaxed/melancholic closed eyelid curve
      ctx.moveTo(-17, -2);
      ctx.quadraticCurveTo(0, 8.5, 17, -2);
    } else {
      // Joyful upturned ^ ^ laugh curve
      ctx.moveTo(-18, 4.5);
      ctx.quadraticCurveTo(0, isFemale ? -12.5 : -10, 18, 4.5);
    }
    ctx.stroke();

    // Sweet delicate outer lash flick for female closed eyes
    if (isFemale) {
      setupStroke(ctx, outline, 2.8);
      ctx.beginPath();
      if (isCalmClosed) {
        ctx.moveTo(15, -1);
        ctx.quadraticCurveTo(19, 1.5, 22, -1);
      } else {
        ctx.moveTo(15, 2.5);
        ctx.quadraticCurveTo(20, 0, 22, -4.5);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    return;
  }

  const isWide = expression === "kaget";
  const isAngry = expression === "marah" || expression === "berkacak_pinggang";
  const isSad = expression === "sedih" || expression === "menangis";
  const isHalfLidded = !isFemale && (expression === "datar" || isSad);

  // Balanced fuller vertical oval eyes (~39px wide -> tight_centered gap ~1.1x width!)
  const rx = (isFemale ? (isWide ? 19.8 : 19.5) : isWide ? 19.0 : 19.0) * widthScale;
  const ry =
    (isFemale
      ? isWide
        ? 21.8
        : isAngry
          ? 18.2
          : 20.2
      : isWide
        ? 22.8
        : isHalfLidded
          ? 16.5
          : 19.6) * heightScale;

  // Build soft vertical almond / calm half-lidded sclera shape (NO thick closed black ring!)
  const buildScleraPath = (): Path2D => {
    const p = new Path2D();
    if (isHalfLidded) {
      // Calm clean top lid slicing softly across upper iris, delicate curved base
      p.moveTo(-rx, -ry * 0.42);
      p.lineTo(rx, -ry * 0.36);
      p.quadraticCurveTo(rx * 0.94, ry * 0.96, 0, ry * 0.96);
      p.quadraticCurveTo(-rx * 0.94, ry * 0.96, -rx, -ry * 0.42);
      p.closePath();
      return p;
    }
    if (isFemale) {
      // Graceful vertical almond opening with slightly lifted outer wing corner
      const lift = isAngry ? -2.4 * heightScale : -1.4 * heightScale;
      p.moveTo(-rx * flipSign, 1.8 * heightScale);
      p.quadraticCurveTo(0, -ry * 1.18, rx * flipSign, lift);
      p.quadraticCurveTo(rx * 0.80 * flipSign, ry * 0.96, 0, ry * 0.96);
      p.quadraticCurveTo(-rx * 0.80 * flipSign, ry * 0.96, -rx * flipSign, 1.8 * heightScale);
      p.closePath();
      return p;
    }
    // Proportional vertical oval for male calm normal & kaget
    p.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    return p;
  };

  const scleraPath = buildScleraPath();
  ctx.fillStyle = "#fffdfa";
  ctx.fill(scleraPath);

  // Clip rich two-tone iris cleanly inside sclera (leaves crisp white margins left & right!)
  ctx.save();
  ctx.clip(scleraPath);

  // Two-tone vertical oval iris; on male `kaget` expand +14% & center cleanly in socket
  const kagetBoost = !isFemale && isWide ? 1.14 : 1.0;
  const irisRx = (isFemale ? 11.2 : 10.6) * kagetBoost * widthScale;
  const irisRy = (isFemale ? 14.5 : 13.8) * kagetBoost * heightScale;
  const irisY = isHalfLidded ? -ry * 0.06 : isWide ? 0.0 : 1.0 * heightScale;

  // Two-tone gradient: dark espresso-black top (#2a1812) -> warm amber/caramel bottom (#9e6032 -> #c9884a)
  const irisGrad = ctx.createLinearGradient(0, irisY - irisRy, 0, irisY + irisRy);
  irisGrad.addColorStop(0.0, "#1d100c");
  irisGrad.addColorStop(0.42, "#2a1812");
  irisGrad.addColorStop(0.74, "#9e6032");
  irisGrad.addColorStop(1.0, "#c9884a");

  ctx.beginPath();
  ctx.ellipse(0, irisY, irisRx, irisRy, 0, 0, Math.PI * 2);
  ctx.fillStyle = irisGrad;
  ctx.fill();

  // Deep dark pupil centered cleanly inside iris
  ctx.beginPath();
  ctx.ellipse(0, irisY - irisRy * 0.06, irisRx * 0.44, irisRy * 0.44, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#120906";
  ctx.fill();

  // Compact sharp highlights: 1 angled white oval upper-left + 1 tiny micro dot lower-right
  const hlRx = (isFemale ? 3.5 : 3.2) * Math.min(1, widthScale + 0.16);
  const hlRy = (isFemale ? 4.2 : 3.8) * Math.min(1, heightScale + 0.18);
  drawEllipse(
    ctx,
    -irisRx * 0.40,
    irisY - irisRy * 0.34,
    hlRx,
    hlRy,
    "#ffffff",
    undefined,
    0,
    -0.28
  );
  if (!side) {
    drawEllipse(ctx, irisRx * 0.36, irisY + irisRy * 0.44, 1.5, 1.5, "#fffcf5");
  }
  ctx.restore();

  // Upper eyelid & lashes (flipped outward symmetrically on left/right!)
  ctx.save();
  ctx.scale(flipSign, 1);
  if (isHalfLidded) {
    // Calm straight slightly thick upper lid cutting cleanly over top of iris
    setupStroke(ctx, outline, side ? 4.6 : 5.2);
    ctx.beginPath();
    ctx.moveTo(-rx - 2, -ry * 0.42);
    ctx.lineTo(rx + 2, -ry * 0.34);
    ctx.stroke();

    // Very thin/transparent lower edge separating sclera delicately from pale skin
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

    // Crisp upturned wing flick lashes (1–2 delicate strokes at outer corner)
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

    // Open clean bottom! Whisper-thin short accent only
    setupStroke(ctx, "#3d2c28", 1.3);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.38, ry * 0.98);
    ctx.quadraticCurveTo(rx * 0.12, ry * 1.04, rx * 0.55, ry * 0.90);
    ctx.stroke();
  } else {
    // Male clean curved upper lid (NOT saucer round) + very thin bottom sclera separation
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

  // Delicate teardrop on menangis
  if (expression === "menangis") {
    const tear = p2d("M -4 10 C -11 19 -10 30 -3 31 C 3 31 5 21 -4 10 Z");
    drawFillStrokePath(ctx, tear, "#8fd8ff", "#3472a1", 2.2);
    drawEllipse(ctx, -4, 19, 1.8, 3.0, "#ffffff");
  }

  ctx.restore();
}

function drawBrows(
  ctx: CanvasRenderingContext2D,
  expression: ChibiExpression,
  outline: string,
  eyeStyle: ChibiEyeStyle,
  eyeLayout: ChibiEyeLayout,
  sideProfile: boolean
): void {
  const isFemale = eyeStyle === "female_almond";
  setupStroke(ctx, outline, isFemale ? 3.8 : 4.4);

  if (sideProfile) {
    ctx.beginPath();
    if (expression === "marah") {
      ctx.moveTo(286, 214);
      ctx.lineTo(322, 224);
    } else if (expression === "sedih" || expression === "menangis") {
      ctx.moveTo(286, 224);
      ctx.quadraticCurveTo(304, 213, 322, 216);
    } else if (expression === "kaget") {
      ctx.moveTo(284, 208);
      ctx.quadraticCurveTo(304, 195, 324, 207);
    } else {
      ctx.moveTo(286, 216);
      ctx.quadraticCurveTo(304, 208, 322, 215);
    }
    ctx.stroke();
    return;
  }

  const leftBrowX = eyeLayout === "tight_centered" ? 215 : 204;
  const rightBrowX = eyeLayout === "tight_centered" ? 297 : 308;

  const drawOne = (cx: number, sign: -1 | 1): void => {
    ctx.beginPath();
    if (expression === "marah" || expression === "berkacak_pinggang") {
      ctx.moveTo(cx + sign * 18, 212);
      ctx.quadraticCurveTo(cx, 216, cx - sign * 18, 226);
    } else if (expression === "sedih" || expression === "menangis") {
      ctx.moveTo(cx + sign * 18, 222);
      ctx.quadraticCurveTo(cx, 212, cx - sign * 18, 208);
    } else if (expression === "datar") {
      ctx.moveTo(cx - 16, 216);
      ctx.lineTo(cx + 16, 216);
    } else if (expression === "kaget") {
      ctx.moveTo(cx - 18, 208);
      ctx.quadraticCurveTo(cx, 194, cx + 18, 208);
    } else {
      ctx.moveTo(cx - 17, 215);
      ctx.quadraticCurveTo(cx, isFemale ? 204 : 207, cx + 17, 215);
    }
    ctx.stroke();
  };

  drawOne(leftBrowX, -1);
  drawOne(rightBrowX, 1);
}

function drawMouth(
  ctx: CanvasRenderingContext2D,
  expression: ChibiExpression,
  outline: string,
  eyeStyle: ChibiEyeStyle,
  sideProfile: boolean
): void {
  const isFemale = eyeStyle === "female_almond";
  const mx = sideProfile ? 334 : 256;
  const my = sideProfile ? 304 : 300;

  ctx.save();
  ctx.translate(mx, my);
  if (sideProfile) ctx.scale(0.62, 1);

  if (expression === "senyum") {
    // Petite gentle smile (sweeter & smaller than before!)
    setupStroke(ctx, outline, isFemale ? 3.8 : 4.2);
    ctx.beginPath();
    ctx.moveTo(-12.5, -2);
    ctx.quadraticCurveTo(0, isFemale ? 10 : 8.5, 12.5, -2);
    ctx.stroke();
  } else if (expression === "merem_tenang") {
    // Soft quiet/melancholic thin closed mouth for reflective/sad moments
    setupStroke(ctx, outline, 3.8);
    ctx.beginPath();
    ctx.moveTo(-10.5, 4);
    ctx.quadraticCurveTo(0, -1.5, 10.5, 4);
    ctx.stroke();
  } else if (expression === "tertawa" || expression === "merem") {
    // Compact cheerful open "D" laugh mouth for joyful scenes
    const w = isFemale ? 16.5 : 18;
    const h = isFemale ? 15.5 : 17;
    const d = p2d(`M ${-w} -5 Q 0 -7 ${w} -5 Q ${w * 0.72} ${h} 0 ${h + 1} Q ${-w * 0.72} ${h} ${-w} -5 Z`);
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
    // Crisp expressive "O" mouth (proportional)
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

function drawGlasses(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  sideProfile: boolean
): void {
  if (profile.glasses === "none" || sideProfile) return;
  const gColor = profile.glassesColor ?? "#8a9ab0";
  const strokeW = profile.glasses === "round_thin" ? 3.2 : 5.4;

  setupStroke(ctx, gColor, strokeW);
  ctx.beginPath();
  ctx.moveTo(234, 248);
  ctx.quadraticCurveTo(256, 240, 278, 248);
  ctx.stroke();

  if (profile.glasses === "round_thin") {
    drawEllipse(ctx, 204, 248, 34, 33, "rgba(255,255,255,0.06)", gColor, strokeW);
    drawEllipse(ctx, 308, 248, 34, 33, "rgba(255,255,255,0.06)", gColor, strokeW);
  } else {
    drawRoundedRect(ctx, 166, 218, 72, 62, 12, "rgba(255,255,255,0.06)", gColor, strokeW);
    drawRoundedRect(ctx, 274, 218, 72, 62, 12, "rgba(255,255,255,0.06)", gColor, strokeW);
  }
}

// ---------------------------------------------------------------------------
// Body, Outfits (Tea Apron & Slate-Navy Hoodie), Arms & Teacup Prop
// ---------------------------------------------------------------------------

function drawShoes(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  sideProfile: boolean
): void {
  const { shoes, accent } = profile.outfit;
  const outline = profile.outlineColor;

  if (profile.outfitStyle === "hoodie_jacket") {
    // Neat rounded sneakers with cream rubber sole!
    if (sideProfile) {
      const shoe = p2d(
        "M 232 608 C 232 592 254 590 278 598 C 296 604 304 614 300 626 L 232 626 Z"
      );
      drawFillStrokePath(ctx, shoe, shoes, outline, 5.2);
      drawRoundedRect(ctx, 232, 620, 69, 10, 4, accent, outline, 4.0);
      return;
    }
    for (const sx of [218, 294]) {
      drawEllipse(ctx, sx, 616, 28, 16, shoes, outline, 5.0);
      drawRoundedRect(ctx, sx - 27, 620, 54, 10, 5, accent, outline, 3.8);
    }
    return;
  }

  // Cozy flat shoes
  if (sideProfile) {
    drawEllipse(ctx, 264, 620, 32, 14, shoes, outline, 5.2);
    return;
  }
  drawEllipse(ctx, 222, 618, 27, 13, shoes, outline, 5.2);
  drawEllipse(ctx, 290, 618, 27, 13, shoes, outline, 5.2);
}

function drawLegsAndBottom(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  sideProfile: boolean
): void {
  const { bottom, accent } = profile.outfit;
  const outline = profile.outlineColor;

  if (sideProfile) {
    // Smooth tapered trousers/skirt (soft front-back curve instead of rigid rectangle)
    const leg =
      profile.outfitStyle === "tea_apron" || profile.outfitStyle === "cardigan_skirt"
        ? p2d("M 218 488 C 254 484 286 488 296 498 L 304 612 Q 260 620 208 612 Z")
        : p2d("M 222 492 C 256 486 286 492 292 504 L 288 608 L 234 608 C 224 574 220 532 222 492 Z");
    drawFillStrokePath(ctx, leg, bottom, outline);
    ctx.save();
    ctx.clip(leg);
    ctx.fillStyle = "rgba(12, 16, 28, 0.22)";
    ctx.fill(p2d("M 210 490 L 246 490 L 242 620 L 200 620 Z"));
    ctx.restore();
    return;
  }

  if (
    profile.outfitStyle === "tea_apron" ||
    profile.outfitStyle === "cardigan_skirt" ||
    profile.outfitStyle === "koko_sarong"
  ) {
    const skirt = p2d(
      "M 192 492 L 320 492 C 330 538 336 578 334 612 Q 256 622 178 612 C 176 578 182 538 192 492 Z"
    );
    drawFillStrokePath(ctx, skirt, bottom, outline);

    // Subtle soft cel shadow across right side of skirt
    ctx.save();
    ctx.clip(skirt);
    ctx.fillStyle = "rgba(28, 16, 12, 0.16)";
    ctx.fill(p2d("M 280 488 L 348 488 L 348 624 L 266 624 Z"));
    ctx.restore();

    if (profile.outfitStyle === "tea_apron") {
      // Cozy linen apron skirt front panel over skirt!
      const apronSkirt = p2d(
        "M 206 492 L 306 492 L 314 574 Q 256 584 198 574 Z"
      );
      drawFillStrokePath(ctx, apronSkirt, accent, outline, 4.8);
      // Stitched pocket curve
      drawRoundedRect(ctx, 232, 514, 48, 38, 10, "#d4be9f", outline, 3.2);
    }
    return;
  }

  // Smooth tapered trousers for Raka
  const pants = p2d(
    "M 192 490 L 320 490 C 324 532 320 572 314 608 L 268 608 L 261 548 L 251 548 L 244 608 L 198 608 C 192 572 188 532 192 490 Z"
  );
  drawFillStrokePath(ctx, pants, bottom, outline);
  // Soft inner shadow fold
  ctx.save();
  ctx.clip(pants);
  ctx.fillStyle = "rgba(10, 14, 24, 0.24)";
  ctx.fill(p2d("M 278 486 L 332 486 L 328 618 L 266 618 Z"));
  ctx.restore();
}

function drawTorso(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  sideProfile: boolean
): void {
  const { top, outer, accent } = profile.outfit;
  const outline = profile.outlineColor;

  if (sideProfile) {
    // Hood resting behind Raka's neck collar (distinct hoodie silhouette!)
    if (profile.outfitStyle === "hoodie_jacket") {
      const hood = p2d(
        "M 224 352 C 186 352 178 386 206 404 L 248 394 Z"
      );
      drawFillStrokePath(ctx, hood, outer, outline, 5.2);
    }

    // Soft curved neck tucked naturally under chin
    drawFillStrokePath(
      ctx,
      p2d("M 244 344 L 274 344 L 278 378 L 240 378 Z"),
      profile.skinShadow,
      outline,
      4.4
    );

    // Smooth curved torso profile
    const body = p2d(
      "M 218 368 Q 260 356 296 376 C 312 414 312 464 300 502 L 210 502 C 200 462 202 410 218 368 Z"
    );
    drawFillStrokePath(ctx, body, outer, outline);

    // Soft cel shading on back edge of jacket/cardigan
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = "rgba(14, 18, 30, 0.2)";
    ctx.fill(p2d("M 196 360 L 244 360 L 242 508 L 194 508 Z"));
    ctx.restore();
    return;
  }

  // Front view: subtle neck shadow
  drawFillStrokePath(
    ctx,
    p2d("M 238 346 L 274 346 L 278 378 L 234 378 Z"),
    profile.skinShadow,
    outline,
    4.0
  );

  // Soft curved shoulder torso
  const torso = p2d(
    "M 186 376 C 204 358 308 358 326 376 C 334 422 332 464 326 500 Q 256 510 186 500 C 180 464 178 422 186 376 Z"
  );
  drawFillStrokePath(
    ctx,
    torso,
    profile.outfitStyle === "hoodie_jacket" ? outer : top,
    outline
  );

  if (profile.outfitStyle === "hoodie_jacket") {
    // Cozy hoodie collar & heather tee peek
    const collarV = p2d("M 232 362 Q 256 382 280 362 L 266 394 L 246 394 Z");
    drawFillStrokePath(ctx, collarV, top, outline, 4.2);

    // Soft cel shading on right side of hoodie
    ctx.save();
    ctx.clip(torso);
    ctx.fillStyle = "rgba(10, 14, 24, 0.22)";
    ctx.fill(p2d("M 284 356 L 342 356 L 342 512 L 266 512 Z"));
    ctx.restore();

    // Subtle zipper seam & rounded kangaroo pocket
    setupStroke(ctx, outline, 3.8);
    ctx.beginPath();
    ctx.moveTo(256, 394);
    ctx.lineTo(256, 502);
    ctx.stroke();

    if (hasAcc(profile, "pocket")) {
      const kPocket = p2d("M 210 448 L 302 448 L 308 492 Q 256 498 204 492 Z");
      drawFillStrokePath(ctx, kPocket, "#2b3a4f", outline, 3.6);
    }

    // Hoodie cream drawstrings
    if (hasAcc(profile, "drawstrings")) {
      setupStroke(ctx, accent, 3.8);
      ctx.beginPath();
      ctx.moveTo(243, 384);
      ctx.quadraticCurveTo(239, 412, 242, 430);
      ctx.moveTo(269, 384);
      ctx.quadraticCurveTo(273, 412, 270, 428);
      ctx.stroke();
    }
    return;
  }

  if (profile.outfitStyle === "tea_apron") {
    // Warm cardigan outer panels framing cream blouse & tea-shop apron bib
    const leftCard = p2d(
      "M 184 376 C 194 366 212 362 222 366 L 222 502 L 184 500 Z"
    );
    const rightCard = p2d(
      "M 328 376 C 318 366 300 362 290 366 L 290 502 L 328 500 Z"
    );
    drawFillStrokePath(ctx, leftCard, outer, outline);
    drawFillStrokePath(ctx, rightCard, outer, outline);

    // Linen apron bib & shoulder straps
    const bib = p2d("M 224 410 L 288 410 L 296 496 L 216 496 Z");
    drawFillStrokePath(ctx, bib, accent, outline, 4.4);
    setupStroke(ctx, accent, 9.0);
    ctx.beginPath();
    ctx.moveTo(230, 412);
    ctx.lineTo(222, 368);
    ctx.moveTo(282, 412);
    ctx.lineTo(290, 368);
    ctx.stroke();
    setupStroke(ctx, outline, 3.6);
    ctx.beginPath();
    ctx.moveTo(226, 412);
    ctx.lineTo(218, 368);
    ctx.moveTo(286, 412);
    ctx.lineTo(294, 368);
    ctx.stroke();

    // Subtle soft cel shadow under hijab edge on cardigan
    ctx.save();
    ctx.clip(torso);
    ctx.fillStyle = "rgba(42, 24, 18, 0.14)";
    ctx.fill(p2d("M 176 356 L 336 356 L 336 410 L 176 410 Z"));
    ctx.restore();
    return;
  }

  // Generic outer panels fallback
  drawFillStrokePath(
    ctx,
    p2d("M 182 374 L 228 374 L 230 502 L 182 500 Z"),
    outer,
    outline
  );
  drawFillStrokePath(
    ctx,
    p2d("M 330 374 L 284 374 L 282 502 L 330 500 Z"),
    outer,
    outline
  );
}

function drawTeacupFront(
  ctx: CanvasRenderingContext2D,
  outline: string,
  cx: number,
  cupBottomY: number
): void {
  const cupTopY = cupBottomY - 46;
  const cupHalfW = 30;
  // Warm cream ceramic saucer
  drawEllipse(ctx, cx, cupBottomY + 2, 39, 10, "#f5ebe0", outline, 4.2);
  // Curved mug handle on right side
  setupStroke(ctx, "#8c5742", 5.2);
  ctx.beginPath();
  ctx.arc(cx + cupHalfW + 1, cupTopY + 22, 10, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  setupStroke(ctx, outline, 2.2);
  ctx.beginPath();
  ctx.arc(cx + cupHalfW + 1, cupTopY + 22, 12.2, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  // Ceramic mug body (warm cream stoneware with sage glaze stripe)
  const mug = p2d(
    `M ${cx - cupHalfW} ${cupTopY} L ${cx + cupHalfW} ${cupTopY} C ${cx + cupHalfW} ${cupBottomY - 12} ${cx + 21} ${cupBottomY} ${cx} ${cupBottomY} C ${cx - 21} ${cupBottomY} ${cx - cupHalfW} ${cupBottomY - 12} ${cx - cupHalfW} ${cupTopY} Z`
  );
  drawFillStrokePath(ctx, mug, "#efe2cf", outline, 4.6);
  // Warm amber tea surface inside rim
  drawEllipse(ctx, cx, cupTopY, cupHalfW, 8.2, "#b56a3b", outline, 3.8);
  // Subtle cream rim glint & sage ceramic decorative band
  ctx.save();
  ctx.clip(mug);
  ctx.fillStyle = "#c98b5b";
  ctx.fillRect(cx - cupHalfW - 2, cupTopY + 14, cupHalfW * 2 + 4, 12);
  ctx.fillStyle = "rgba(255, 252, 246, 0.35)";
  ctx.fillRect(cx - cupHalfW + 6, cupTopY + 4, 9, 34);
  ctx.restore();
  setupStroke(ctx, outline, 4.4);
  ctx.stroke(mug);
  // Soft highlight sheen on ceramic front
  drawEllipse(ctx, cx - 15, cupTopY + 22, 3.4, 8.5, "rgba(255,255,255,0.68)");

  // 3 delicate painted steam wisps rising clearly above the warm cup
  ctx.save();
  ctx.lineCap = "round";
  ctx.globalAlpha = 0.72;
  setupStroke(ctx, "#fffaf0", 3.6);
  // Left wisp
  ctx.beginPath();
  ctx.moveTo(cx - 14, cupTopY - 12);
  ctx.bezierCurveTo(cx - 22, cupTopY - 26, cx - 6, cupTopY - 36, cx - 14, cupTopY - 50);
  // Center taller wisp
  ctx.moveTo(cx + 1, cupTopY - 14);
  ctx.bezierCurveTo(cx + 10, cupTopY - 30, cx - 8, cupTopY - 42, cx + 2, cupTopY - 58);
  // Right wisp
  ctx.moveTo(cx + 16, cupTopY - 11);
  ctx.bezierCurveTo(cx + 24, cupTopY - 24, cx + 10, cupTopY - 34, cx + 18, cupTopY - 46);
  ctx.stroke();
  ctx.restore();
}

function drawArmsAndProp(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  expression: ChibiExpression,
  prop: ChibiProp,
  sideProfile: boolean
): void {
  const sleeveColor = profile.outfit.outer;
  const outline = profile.outlineColor;

  if (sideProfile) {
    // Organic gently bent sleeve resting smoothly near hip/pocket
    const arm = p2d(
      "M 244 388 C 228 422 232 466 254 490 L 274 480 C 260 458 260 426 268 396 Z"
    );
    drawFillStrokePath(ctx, arm, sleeveColor, outline, 5.4);
    drawEllipse(ctx, 265, 492, 13, 12, profile.skinTone, outline, 4.6);
    return;
  }

  if (expression === "berkacak_pinggang") {
    const leftArm = p2d(
      "M 188 386 C 146 408 118 428 118 446 C 118 464 148 482 186 496 L 198 474 C 166 462 150 450 152 444 C 154 434 174 420 200 406 Z"
    );
    const rightArm = p2d(
      "M 324 386 C 366 408 394 428 394 446 C 394 464 364 482 326 496 L 314 474 C 346 462 362 450 360 444 C 358 434 338 420 312 406 Z"
    );
    drawFillStrokePath(ctx, leftArm, sleeveColor, outline, 5.4);
    drawFillStrokePath(ctx, rightArm, sleeveColor, outline, 5.4);
    drawEllipse(ctx, 192, 488, 14, 12, profile.skinTone, outline, 4.6);
    drawEllipse(ctx, 320, 488, 14, 12, profile.skinTone, outline, 4.6);
    return;
  }

  // Offset teacup slightly right-of-center on chest so it sits cleanly past hijab tail
  const isTeacup = prop === "teacup" || prop === "tea_cup";
  const cupCx = 266;
  const cupBottomY = 486;

  // Smooth rounded organically curving arms hugging waist / heldProp
  const leftArm = isTeacup
    ? p2d("M 186 388 C 140 422 146 476 226 488 L 232 462 C 180 454 176 432 200 412 Z")
    : p2d("M 186 382 C 138 414 140 462 214 474 L 222 448 C 174 442 174 422 200 404 Z");
  const rightArm = isTeacup
    ? p2d("M 326 388 C 374 422 368 476 304 488 L 298 462 C 342 454 342 432 316 412 Z")
    : p2d("M 326 382 C 374 414 372 462 298 474 L 290 448 C 338 442 338 422 312 404 Z");
  drawFillStrokePath(ctx, leftArm, sleeveColor, outline, 5.4);
  drawFillStrokePath(ctx, rightArm, sleeveColor, outline, 5.4);

  if (isTeacup) {
    drawTeacupFront(ctx, outline, cupCx, cupBottomY);
    // Both holding hands clearly cradling the warm mug in front of hijab drape
    drawEllipse(ctx, cupCx - 34, cupBottomY - 12, 13.5, 11.5, profile.skinTone, outline, 4.6);
    drawEllipse(ctx, cupCx + 36, cupBottomY - 12, 13.5, 11.5, profile.skinTone, outline, 4.6);
    return;
  }

  if (prop === "radio") {
    // Vintage portable amber-dial radio (key recurring motif for Episode 1!)
    // Telescoping antenna angled neatly behind radio
    setupStroke(ctx, "#cfd8e4", 3.4);
    ctx.beginPath();
    ctx.moveTo(276, 432);
    ctx.lineTo(298, 392);
    ctx.stroke();
    drawEllipse(ctx, 298, 391, 3.5, 3.5, "#ffd07a", outline, 2.2);
    // Carrying handle loop
    setupStroke(ctx, outline, 4.6);
    ctx.beginPath();
    ctx.moveTo(230, 432);
    ctx.lineTo(230, 418);
    ctx.lineTo(282, 418);
    ctx.lineTo(282, 432);
    ctx.stroke();
    // Wooden/bakelite vintage body
    drawRoundedRect(ctx, 214, 432, 84, 52, 9, "#6e4732", outline, 4.4);
    // Speaker grille slats on left
    setupStroke(ctx, "#2c1a12", 2.8);
    for (let gy = 444; gy <= 472; gy += 7) {
      ctx.beginPath();
      ctx.moveTo(226, gy);
      ctx.lineTo(254, gy);
      ctx.stroke();
    }
    // Warm amber glowing frequency dial on right
    drawRoundedRect(ctx, 262, 442, 28, 18, 3, "#ffbc52", outline, 3.0);
    setupStroke(ctx, "#c8463e", 2.0);
    ctx.beginPath();
    ctx.moveTo(274, 444);
    ctx.lineTo(274, 458);
    ctx.stroke();
    // Tuning knob
    drawEllipse(ctx, 276, 471, 6.2, 6.2, "#d8c4a8", outline, 2.8);
  } else if (prop === "sketchbook") {
    // Cozy linen-bound sketchbook with pencil tucked diagonally
    drawRoundedRect(ctx, 220, 424, 72, 62, 7, "#efe3cf", outline, 4.4);
    drawRoundedRect(ctx, 220, 424, 14, 62, 4, "#8ea393", outline, 4.0);
    // Subtle stitched binding lines
    setupStroke(ctx, "#b8a084", 2.4);
    ctx.beginPath();
    ctx.moveTo(246, 444);
    ctx.lineTo(280, 444);
    ctx.moveTo(246, 456);
    ctx.lineTo(274, 456);
    ctx.stroke();
    // Cute wooden pencil tucked at top-right
    ctx.save();
    ctx.translate(278, 434);
    ctx.rotate(0.45);
    drawRoundedRect(ctx, -4, -22, 8, 42, 2, "#f4b942", outline, 2.8);
    ctx.restore();
  } else if (prop === "umbrella") {
    // Compact folded umbrella resting vertically inside hands
    setupStroke(ctx, outline, 4.2);
    // J-hook wooden handle
    ctx.beginPath();
    ctx.moveTo(256, 466);
    ctx.lineTo(256, 488);
    ctx.arc(246, 488, 10, 0, Math.PI);
    ctx.stroke();
    // Canopy cone wrapped snugly
    const canopy = p2d(
      "M 244 468 L 256 368 L 268 468 Z"
    );
    drawFillStrokePath(ctx, canopy, "#4d6784", outline, 4.2);
    // Umbrella strap band
    drawRoundedRect(ctx, 246, 434, 20, 8, 3, "#e8c468", outline, 3.0);
    // Tip ferrule
    setupStroke(ctx, outline, 4.2);
    ctx.beginPath();
    ctx.moveTo(256, 368);
    ctx.lineTo(256, 354);
    ctx.stroke();
  } else if (prop === "coffee_cup") {
    const cup = p2d("M 238 434 L 274 434 L 270 482 L 242 482 Z");
    drawFillStrokePath(ctx, cup, "#f6eadb", outline, 4.4);
    drawRoundedRect(ctx, 239, 449, 34, 17, 2, "#8e5432", outline, 3.0);
    drawRoundedRect(ctx, 234, 428, 44, 9, 4, "#fff8f0", outline, 3.6);
  } else if (prop === "phone") {
    drawRoundedRect(ctx, 240, 426, 32, 54, 6, "#1f2738", outline, 4.2);
    drawRoundedRect(ctx, 244, 431, 24, 42, 3, "#8ce0ff", outline, 2.0);
  }

  // Smooth rounded hands cradling cup / waist
  drawEllipse(ctx, 224, 462, 13.5, 11.5, profile.skinTone, outline, 4.6);
  drawEllipse(ctx, 288, 462, 13.5, 11.5, profile.skinTone, outline, 4.6);
}

// ---------------------------------------------------------------------------
// Core Synchronous Character Drawing Function
// ---------------------------------------------------------------------------

function drawChibiBase(
  ctx: CanvasRenderingContext2D,
  profile: ChibiCharacterProfile,
  expression: ChibiExpression,
  facing: ChibiFacing,
  prop: ChibiProp
): void {
  const sideProfile = facing !== "front";
  const flipX = facing === "left";
  const outline = profile.outlineColor;

  ctx.save();
  if (flipX) {
    ctx.translate(SPRITE_VIEW_W, 0);
    ctx.scale(-1, 1);
  }

  // 1. Hair / hijab rear layer
  drawHairBack(ctx, profile, sideProfile);

  // 2. Shoes + legs/skirt/apron + torso
  drawShoes(ctx, profile, sideProfile);
  drawLegsAndBottom(ctx, profile, sideProfile);
  drawTorso(ctx, profile, sideProfile);

  // 3. Arms + held prop (only behind head/hijab when no front heldProp overlay is active)
  const renderPropInFront =
    !sideProfile && prop !== "none" && expression !== "berkacak_pinggang";
  if (!renderPropInFront) {
    drawArmsAndProp(ctx, profile, expression, prop, sideProfile);
  }

  // 4. Ears (hidden under hijab; tucked snugly against soft_taper_male temples)
  const faceShape = resolveFaceShape(profile);
  const eyeLayout = resolveEyeLayout(profile);
  const eyeStyle = resolveEyeStyle(profile);
  if (
    profile.hairStyle !== "hijab_layered" &&
    profile.hairStyle !== "hijab_draped"
  ) {
    if (sideProfile) {
      drawEllipse(ctx, 206, 258, 19, 23, profile.skinTone, outline, 5.4);
      setupStroke(ctx, outline, 3.6);
      ctx.beginPath();
      ctx.arc(204, 259, 8.5, -Math.PI * 0.4, Math.PI * 0.65);
      ctx.stroke();
    } else {
      const earXOffset = faceShape === "oval_taper_female" ? 90 : 104;
      drawEllipse(ctx, 256 - earXOffset, 256, 17, 21, profile.skinTone, outline, 5.4);
      drawEllipse(ctx, 256 + earXOffset, 256, 17, 21, profile.skinTone, outline, 5.4);
    }
  }

  // 5. Inverted-egg / soft tapered jaw head with subtle chin cel shadow
  const headPath = sideProfile ? buildSideHeadPath() : buildFrontHeadPath(faceShape);
  drawFillStrokePath(ctx, headPath, profile.skinTone, outline, OUTLINE_W);

  ctx.save();
  ctx.clip(headPath);
  ctx.fillStyle = "rgba(155, 92, 66, 0.11)";
  ctx.fill(
    sideProfile
      ? p2d("M 164 294 Q 262 344 366 306 L 366 370 L 164 370 Z")
      : p2d("M 148 302 Q 256 346 364 302 L 364 372 L 148 372 Z")
  );
  ctx.restore();
  setupStroke(ctx, outline, OUTLINE_W);
  ctx.stroke(headPath);

  // 6. Central face triangle coordinates (tight_centered gap ~1.1x eye width!)
  const leftEyeX = eyeLayout === "tight_centered" ? 215 : 204;
  const rightEyeX = eyeLayout === "tight_centered" ? 297 : 308;

  // Soft radial-gradient blush nestled right under outer corner of each eye
  if (sideProfile) {
    drawSoftBlush(ctx, 310, 286, 24, 13, profile.blushColor);
  } else {
    drawSoftBlush(ctx, leftEyeX - 18, 284, 24, 13, profile.blushColor);
    drawSoftBlush(ctx, rightEyeX + 18, 284, 24, 13, profile.blushColor);
  }

  // 7. Tiny curved cute nose mark right beneath midpoint between eyes
  if (!sideProfile) {
    setupStroke(ctx, profile.skinShadow, 3.0);
    ctx.beginPath();
    ctx.arc(256, 276, 3.8, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }

  // 8. Optional mole (Naya remains mole-free!)
  if (hasAcc(profile, "mole") && !sideProfile) {
    drawEllipse(ctx, 294, 306, 3.4, 3.4, outline);
  }

  // 9. Eyes & mouth
  if (sideProfile) {
    drawEye(ctx, 305, 250, expression, profile.eyeColor, outline, eyeStyle, {
      sideProfile: true,
    });
  } else {
    drawEye(ctx, leftEyeX, 252, expression, profile.eyeColor, outline, eyeStyle, {
      isLeftEye: true,
    });
    drawEye(ctx, rightEyeX, 252, expression, profile.eyeColor, outline, eyeStyle, {
      isLeftEye: false,
    });
  }
  drawMouth(ctx, expression, outline, eyeStyle, sideProfile);

  // 10. Optional glasses (front only; Raka uses none)
  drawGlasses(ctx, profile, sideProfile);

  // 11. Front hair bangs / snug vertical hijab drape
  drawHairFront(ctx, profile, sideProfile);

  // 12. Render eyebrows AFTER front bangs so BOTH brows always remain clearly visible
  drawBrows(ctx, expression, outline, eyeStyle, eyeLayout, sideProfile);

  // 13. Render front arms + holding hands + heldProp (teacup, steam, radio, etc.) IN FRONT of hijab drape
  if (renderPropInFront) {
    drawArmsAndProp(ctx, profile, expression, prop, sideProfile);
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// Public Canvas Texture Factories + Blurred Floor Reflection Generator
// ---------------------------------------------------------------------------

const spriteCanvasCache = new Map<string, HTMLCanvasElement>();
const silhouetteCache = new Map<string, HTMLCanvasElement>();
const reflectionCache = new Map<string, HTMLCanvasElement>();

function resolveHeldProp(
  profile: ChibiCharacterProfile,
  options: ChibiRenderOptions
): ChibiProp {
  return (
    options.heldProp ??
    options.prop ??
    profile.heldProp ??
    profile.defaultProp ??
    "none"
  );
}

function getCacheKey(
  profile: ChibiCharacterProfile,
  options: ChibiRenderOptions
): string {
  return [
    profile.id,
    profile.hairStyle,
    profile.hairColor,
    profile.glasses,
    profile.eyeStyle ?? "auto",
    profile.faceShape ?? "auto",
    profile.eyeLayout ?? "tight_centered",
    profile.outfitStyle,
    profile.outfit.top,
    profile.outfit.outer,
    profile.outfit.bottom,
    options.expression,
    options.facing ?? "front",
    resolveHeldProp(profile, options),
    options.dieCutBorder ? "border" : "clean",
    options.borderWidthPx ?? 0,
  ].join("|");
}

/**
 * Synchronously renders a crisp supersampled 2D vector chibi sprite onto an
 * offscreen canvas (768x1024). By default `dieCutBorder` is FALSE so characters
 * blend cinematically via CutoutCharacter25D's thin mood-synced 2.5D rim.
 */
export function renderChibiSpriteCanvas(
  profile: ChibiCharacterProfile,
  options: ChibiRenderOptions
): HTMLCanvasElement {
  const key = getCacheKey(profile, options);
  const cached = spriteCanvasCache.get(key);
  if (cached) return cached;

  const facing = options.facing ?? "front";
  const prop = resolveHeldProp(profile, options);
  const includeBorder = Boolean(options.dieCutBorder);
  const borderWidth = options.borderWidthPx ?? 0;

  const artCanvas = document.createElement("canvas");
  artCanvas.width = SPRITE_CANVAS_W;
  artCanvas.height = SPRITE_CANVAS_H;
  const artCtx = artCanvas.getContext("2d");
  if (!artCtx) return artCanvas;

  const sx = SPRITE_CANVAS_W / SPRITE_VIEW_W;
  const sy = SPRITE_CANVAS_H / SPRITE_VIEW_H;
  artCtx.save();
  artCtx.scale(sx, sy);
  drawChibiBase(artCtx, profile, options.expression, facing, prop);
  artCtx.restore();

  if (!includeBorder || borderWidth <= 0) {
    spriteCanvasCache.set(key, artCanvas);
    return artCanvas;
  }

  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = SPRITE_CANVAS_W;
  finalCanvas.height = SPRITE_CANVAS_H;
  const finalCtx = finalCanvas.getContext("2d");
  if (!finalCtx) return artCanvas;

  const silCanvas = document.createElement("canvas");
  silCanvas.width = SPRITE_CANVAS_W;
  silCanvas.height = SPRITE_CANVAS_H;
  const silCtx = silCanvas.getContext("2d");
  if (silCtx) {
    silCtx.drawImage(artCanvas, 0, 0);
    silCtx.globalCompositeOperation = "source-in";
    silCtx.fillStyle = profile.stickerBorderColor ?? "#fff8ee";
    silCtx.fillRect(0, 0, SPRITE_CANVAS_W, SPRITE_CANVAS_H);
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      finalCtx.drawImage(
        silCanvas,
        Math.cos(a) * borderWidth,
        Math.sin(a) * borderWidth
      );
    }
  }
  finalCtx.drawImage(artCanvas, 0, 0);
  spriteCanvasCache.set(key, finalCanvas);
  return finalCanvas;
}

/** Solid white alpha-matched silhouette canvas for thin 2.5D mood-synced rim slices */
export function renderChibiSilhouetteCanvas(
  profile: ChibiCharacterProfile,
  options: ChibiRenderOptions
): HTMLCanvasElement {
  const key = `${getCacheKey(profile, options)}|sil`;
  const cached = silhouetteCache.get(key);
  if (cached) return cached;

  const sprite = renderChibiSpriteCanvas(profile, options);
  const sil = document.createElement("canvas");
  sil.width = sprite.width;
  sil.height = sprite.height;
  const ctx = sil.getContext("2d");
  if (ctx) {
    ctx.drawImage(sprite, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sil.width, sil.height);
  }
  silhouetteCache.set(key, sil);
  return sil;
}

/**
 * Generates a softly blurred, vertically faded version of the character sprite
 * for real mirrored floor reflections over glossy midnight/wet floors.
 */
export function renderChibiReflectionCanvas(
  profile: ChibiCharacterProfile,
  options: ChibiRenderOptions
): HTMLCanvasElement {
  const key = `${getCacheKey(profile, options)}|refl`;
  const cached = reflectionCache.get(key);
  if (cached) return cached;

  const sprite = renderChibiSpriteCanvas(profile, options);
  const refl = document.createElement("canvas");
  refl.width = sprite.width;
  refl.height = sprite.height;
  const ctx = refl.getContext("2d");
  if (ctx) {
    // Soft glossy blur
    ctx.save();
    ctx.filter = "blur(5px)";
    ctx.drawImage(sprite, 0, 0);
    ctx.restore();

    // Vertical fade mask: crispest near feet (bottom of source sprite), fading toward head
    ctx.globalCompositeOperation = "destination-in";
    const g = ctx.createLinearGradient(0, refl.height * 0.94, 0, refl.height * 0.14);
    g.addColorStop(0.0, "rgba(255,255,255,0.92)");
    g.addColorStop(0.38, "rgba(255,255,255,0.54)");
    g.addColorStop(0.75, "rgba(255,255,255,0.16)");
    g.addColorStop(1.0, "rgba(255,255,255,0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, refl.width, refl.height);
  }
  reflectionCache.set(key, refl);
  return refl;
}

/** Lightweight 2D React preview component for inspecting chibi characters */
export const ChibiSpritePreview: React.FC<{
  profile: ChibiCharacterProfile;
  expression: ChibiExpression;
  facing?: ChibiFacing;
  prop?: ChibiProp;
  width?: number;
}> = ({ profile, expression, facing = "front", prop, width = 240 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const height = Math.round(width / SPRITE_ASPECT);

  useEffect(() => {
    const dest = canvasRef.current;
    if (!dest) return;
    const src = renderChibiSpriteCanvas(profile, {
      expression,
      facing,
      prop,
      dieCutBorder: false,
    });
    const ctx = dest.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, dest.width, dest.height);
    ctx.drawImage(src, 0, 0, dest.width, dest.height);
  }, [profile, expression, facing, prop]);

  return (
    <canvas
      ref={canvasRef}
      width={SPRITE_CANVAS_W}
      height={SPRITE_CANVAS_H}
      style={{ width, height, display: "block" }}
    />
  );
};
