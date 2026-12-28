/**
 * RADIO TUA — canonical hero prop of Episode 1.
 *
 * ONE geometry for every appearance (carried sprite, desk / shop 3D prop,
 * close-up inserts). All views derive from these units, so the aspect ratio
 * (1.55 : 1), handle, speaker grille, FM · MHz dial, two round knobs and
 * telescopic antenna can never drift between scenes.
 */

export type RadioView = "front" | "back" | "side";

const UNIT_W = 155;
const UNIT_H = 100;
const UNIT_D = 56;

/** Body width when carried, in character sprite view px (512 × 682 space) */
const SPRITE_WIDTH = 120;

export const RADIO_TUA = {
  id: "radio_tua",
  unitsW: UNIT_W,
  unitsH: UNIT_H,
  unitsD: UNIT_D,
  aspect: UNIT_W / UNIT_H,
  spriteWidth: SPRITE_WIDTH,
  /** Face width of the chibi head is ~210 sprite px, shoulders ~150 px */
  widthRatioToHead: 0.57,
  widthRatioToShoulder: 0.8,
  /** Same size in the 3D sets: sprite px -> world units at character scale 1 */
  worldWidth: (SPRITE_WIDTH * (2.38 * 0.75)) / 512,
  handle: { x0: 30, x1: 125, rise: 22, thick: 11 },
  antenna: { x0: 138, y0: 2, x1: 176, y1: -52 },
  grille: { x: 12, y: 16, w: 60, h: 68 },
  dial: { x: 80, y: 12, w: 64, h: 48, needleTop: 28, needleBottom: 44 },
  knobs: [
    [96, 78],
    [130, 78],
  ] as const,
  knobRadius: 10.5,
} as const;

export interface RadioDrawOptions {
  /** Centre of the BODY (handle and antenna extend above it) */
  x: number;
  y: number;
  /** Width of the FRONT body in target px (other views derive from it) */
  width: number;
  view?: RadioView;
  /** Outline thickness in target px */
  line?: number;
  lit?: boolean;
  /** false = only the body face (3D prop textures) */
  attachments?: boolean;
  /** false = leave the dial needle to an animated layer */
  needle?: boolean;
  ink?: string;
}

/** Profile view = side panel plus the front face seen at a steep angle */
const SIDE_FORESHORTEN = 0.46;

const WOOD_LIGHT = "#a9683e";
const WOOD = "#8a5334";
const WOOD_DARK = "#5f3420";

function box(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  ink: string,
  lw: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lw;
  ctx.strokeStyle = ink;
  ctx.stroke();
}

function rod(
  ctx: CanvasRenderingContext2D,
  points: ReadonlyArray<readonly [number, number]>,
  color: string,
  thick: number,
  ink: string,
  lw: number
): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [stroke, width] of [
    [ink, thick + lw * 1.6],
    [color, thick],
  ] as const) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  }
}

/** Speaker grille, FM · MHz dial and two round knobs, in radio units */
function paintFrontFace(
  ctx: CanvasRenderingContext2D,
  lw: number,
  lit: boolean,
  needle: boolean,
  ink: string
): void {
  const { grille, dial } = RADIO_TUA;
  box(ctx, 6, 7, UNIT_W - 12, UNIT_H - 14, 9, "#3a2116", ink, lw * 0.6);
  box(ctx, grille.x, grille.y, grille.w, grille.h, 6, "#4d2f21", ink, lw * 0.6);
  ctx.strokeStyle = "#c49a74";
  ctx.lineWidth = 4.4;
  ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) {
    const gy = grille.y + 10 + i * 9.6;
    ctx.beginPath();
    ctx.moveTo(grille.x + 7, gy);
    ctx.lineTo(grille.x + grille.w - 7, gy);
    ctx.stroke();
  }

  let face: string | CanvasGradient = "#7d6a4a";
  if (lit) {
    const g = ctx.createLinearGradient(dial.x, dial.y, dial.x + dial.w, dial.y + dial.h);
    g.addColorStop(0, "#ffb646");
    g.addColorStop(0.5, "#ffe391");
    g.addColorStop(1, "#ffa22e");
    face = g;
  }
  box(ctx, dial.x, dial.y, dial.w, dial.h, 5, face, ink, lw * 0.7);
  const cx = dial.x + dial.w / 2;
  ctx.fillStyle = "#4d210e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 10.5px system-ui, sans-serif";
  ctx.fillText("FM · MHz", cx, dial.y + 9);
  ctx.strokeStyle = "#4d210e";
  for (let i = 0; i <= 10; i++) {
    const tx = dial.x + 7 + (i / 10) * (dial.w - 14);
    ctx.lineWidth = i % 5 === 0 ? 2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(tx, i % 5 === 0 ? 30 : 34);
    ctx.lineTo(tx, 42);
    ctx.stroke();
  }
  ctx.font = "800 8px system-ui, sans-serif";
  ["88", "98", "108"].forEach((n, i) => ctx.fillText(n, dial.x + 10 + i * 22, dial.y + 41));
  if (needle) {
    ctx.fillStyle = "#d92b24";
    ctx.fillRect(cx + 8, dial.needleTop, 2.8, dial.needleBottom - dial.needleTop);
  }

  for (const [kx, ky] of RADIO_TUA.knobs) {
    ctx.beginPath();
    ctx.arc(kx, ky, RADIO_TUA.knobRadius, 0, Math.PI * 2);
    ctx.fillStyle = "#e3d3b8";
    ctx.fill();
    ctx.lineWidth = lw * 0.75;
    ctx.strokeStyle = ink;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(kx, ky);
    ctx.lineTo(kx + 6.5, ky - 6.5);
    ctx.lineWidth = lw * 0.6;
    ctx.stroke();
  }
}

export function drawRadioTua(ctx: CanvasRenderingContext2D, options: RadioDrawOptions): void {
  const {
    x,
    y,
    width,
    view = "front",
    line = 4.6,
    lit = true,
    attachments = true,
    needle = true,
    ink = "#1b161e",
  } = options;
  const k = width / UNIT_W;
  const lw = line / k;
  const bodyW = view === "side" ? UNIT_D + UNIT_W * SIDE_FORESHORTEN : UNIT_W;
  const { handle, antenna } = RADIO_TUA;

  ctx.save();
  ctx.translate(x - (bodyW * k) / 2, y - (UNIT_H * k) / 2);
  ctx.scale(k, k);

  if (attachments) {
    // Telescopic antenna: right of the front, mirrored when seen from behind
    const foot: [number, number] =
      view === "back"
        ? [UNIT_W - antenna.x0, antenna.y0]
        : view === "side"
          ? [UNIT_D + antenna.x0 * SIDE_FORESHORTEN, antenna.y0]
          : [antenna.x0, antenna.y0];
    const tip: [number, number] =
      view === "back"
        ? [UNIT_W - antenna.x1, antenna.y1]
        : view === "side"
          ? [UNIT_D + antenna.x1 * SIDE_FORESHORTEN, antenna.y1]
          : [antenna.x1, antenna.y1];
    const mid: [number, number] = [(foot[0] + tip[0]) / 2, (foot[1] + tip[1]) / 2];
    rod(ctx, [foot, mid], "#c9d3df", 6, ink, lw * 0.7);
    rod(ctx, [mid, tip], "#e6edf5", 3.6, ink, lw * 0.6);
    ctx.fillStyle = "#e6edf5";
    ctx.beginPath();
    ctx.arc(tip[0], tip[1], 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = lw * 0.6;
    ctx.strokeStyle = ink;
    ctx.stroke();
    // Top handle (seen end-on from the side)
    if (view === "side") {
      const x1 = UNIT_D + handle.x1 * SIDE_FORESHORTEN - 8;
      rod(
        ctx,
        [
          [UNIT_D * 0.55, 4],
          [UNIT_D * 0.62, -handle.rise],
          [x1 - 4, -handle.rise],
          [x1, 4],
        ],
        WOOD_DARK,
        handle.thick,
        ink,
        lw
      );
    } else {
      rod(
        ctx,
        [
          [handle.x0, 4],
          [handle.x0 + 4, -handle.rise],
          [handle.x1 - 4, -handle.rise],
          [handle.x1, 4],
        ],
        WOOD_DARK,
        handle.thick,
        ink,
        lw
      );
    }
  }

  const grain = ctx.createLinearGradient(0, 0, 0, UNIT_H);
  grain.addColorStop(0, WOOD_LIGHT);
  grain.addColorStop(1, "#6f3f26");

  if (view === "side") {
    // Plain wooden end panel...
    box(ctx, 0, 0, UNIT_D + 12, UNIT_H, 11, "#6f3f26", ink, lw);
    box(ctx, 9, 13, UNIT_D - 18, 74, 7, WOOD, ink, lw * 0.6);
    // ...and the front turned towards the walking direction
    ctx.translate(UNIT_D, 0);
    ctx.scale(SIDE_FORESHORTEN, 1);
    box(ctx, 0, 0, UNIT_W, UNIT_H, 16, grain, ink, lw);
    paintFrontFace(ctx, lw, lit, needle, ink);
    ctx.restore();
    return;
  }

  box(ctx, 0, 0, UNIT_W, UNIT_H, 13, grain, ink, lw);

  if (view === "back") {
    box(ctx, 9, 9, UNIT_W - 18, UNIT_H - 18, 8, WOOD, ink, lw * 0.6);
    box(ctx, 46, 34, 63, 44, 6, "#744229", ink, lw * 0.75); // battery cover
    box(ctx, 68, 68, 19, 6, 3, "#c9b08a", ink, lw * 0.5);
    for (const [sx, sy] of [
      [18, 18],
      [UNIT_W - 18, 18],
      [18, UNIT_H - 18],
      [UNIT_W - 18, UNIT_H - 18],
    ]) {
      ctx.fillStyle = "#cfc4b4";
      ctx.beginPath();
      ctx.arc(sx, sy, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = lw * 0.55;
      ctx.strokeStyle = ink;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx - 3, sy + 2);
      ctx.lineTo(sx + 3, sy - 2);
      ctx.stroke();
    }
    if (lit) {
      // Faint amber spill from the dial on the far side
      ctx.strokeStyle = "rgba(255,188,84,0.75)";
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(4, 84);
      ctx.lineTo(4, 14);
      ctx.quadraticCurveTo(4, 4, 16, 4);
      ctx.lineTo(70, 4);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ---- front ----
  paintFrontFace(ctx, lw, lit, needle, ink);
  ctx.restore();
}
