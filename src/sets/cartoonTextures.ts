import * as THREE from "three";

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCached(
  key: string,
  draw: () => HTMLCanvasElement,
  opts?: { repeatX?: number; repeatY?: number; wrap?: boolean }
): THREE.CanvasTexture {
  const existing = textureCache.get(key);
  if (existing) return existing;

  const canvas = draw();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (opts?.wrap) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeatX ?? 1, opts.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

// ---------------------------------------------------------------------------
// Deterministic procedural noise (tileable value-noise fbm)
// ---------------------------------------------------------------------------

function hash2(ix: number, iy: number, seed: number): number {
  let h = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function valueNoise(u: number, v: number, period: number, seed: number): number {
  const x = u * period;
  const y = v * period;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const w = (i: number) => ((i % period) + period) % period;
  const a = hash2(w(x0), w(y0), seed);
  const b = hash2(w(x0 + 1), w(y0), seed);
  const c = hash2(w(x0), w(y0 + 1), seed);
  const d = hash2(w(x0 + 1), w(y0 + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** Fractal noise in 0..1, seamless over u,v in [0,1) */
export function fbm(u: number, v: number, period = 4, octaves = 4, seed = 7): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise(u, v, period << o, seed + o * 101);
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Gentle fbm mottling painted over an existing canvas (cartoon clean: small amounts only) */
export function noiseOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount = 0.14,
  period = 6,
  seed = 7
): void {
  const image = ctx.getImageData(0, 0, width, height);
  const d = image.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const k = 1 + (fbm(x / width, y / height, period, 4, seed) - 0.5) * amount * 2;
      const i = (y * width + x) * 4;
      d[i] *= k;
      d[i + 1] *= k;
      d[i + 2] *= k;
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** Data textures (bump / roughness / masks) stay linear */
function makeData(
  key: string,
  size: number,
  value: (u: number, v: number) => number,
  repeatX = 1,
  repeatY = 1,
  overlay?: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const tex = makeCached(
    key,
    () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      if (!ctx) return c;
      const image = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const g = Math.round(Math.max(0, Math.min(1, value(x / size, y / size))) * 255);
          const i = (y * size + x) * 4;
          image.data[i] = g;
          image.data[i + 1] = g;
          image.data[i + 2] = g;
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
      overlay?.(ctx);
      return c;
    },
    { wrap: true, repeatX, repeatY }
  );
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

export type SurfaceKind = "wood" | "tile" | "asphalt" | "plaster";

/** Height map for `bumpMap` (mid grey = flat, dark = grooves) */
export function bumpTexture(kind: SurfaceKind, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const grain: Record<SurfaceKind, [number, number]> = {
    wood: [8, 0.18],
    tile: [10, 0.08],
    asphalt: [28, 0.55],
    plaster: [12, 0.35],
  };
  const [period, amount] = grain[kind];
  return makeData(
    `bump_${kind}_${repeatX}_${repeatY}`,
    256,
    (u, v) => 0.62 + (fbm(u, kind === "wood" ? v * 4 : v, period, 4, 31) - 0.5) * amount,
    repeatX,
    repeatY,
    (ctx) => {
      ctx.fillStyle = "#1c1c1c";
      if (kind === "wood") {
        // same plank seams / butt joints as woodPlankTexture (scaled 512 -> 256)
        const ph = 256 / 6;
        for (let i = 0; i < 6; i++) {
          ctx.fillRect(0, i * ph, 256, 3);
          ctx.fillRect((((i * 193 + 90) % 420) + 46) / 2, i * ph, 3, ph);
        }
      } else if (kind === "tile") {
        for (const at of [0, 128, 254]) {
          ctx.fillRect(at, 0, 3, 256);
          ctx.fillRect(0, at, 256, 3);
        }
      } else if (kind === "asphalt") {
        for (const at of [0, 64, 128, 192]) {
          ctx.fillRect(at, 0, 2, 256);
          ctx.fillRect(0, at, 256, 2);
        }
      }
    }
  );
}

/** 1 = standing water, 0 = dry. Same field drives roughness AND planar reflection. */
function wetness(u: number, v: number, seed: number): number {
  const n = fbm(u, v * 1.3, 5, 4, seed);
  const t = Math.max(0, Math.min(1, (n - 0.49) / 0.085));
  return t * t * (3 - 2 * t);
}

/** dry 0.9 vs wet 0.12 (use with material roughness = 1) */
export function roughnessTexture(seed = 5): THREE.CanvasTexture {
  return makeData(`rough_${seed}`, 256, (u, v) => 0.9 - 0.78 * wetness(u, v, seed));
}

export function puddleMaskTexture(seed = 5): THREE.CanvasTexture {
  return makeData(`puddle_${seed}`, 256, (u, v) => wetness(u, v, seed));
}

/** Ambient-occlusion strip: dark at one edge, fading out */
export function creviceTexture(): THREE.CanvasTexture {
  return makeCached("crevice_ao", () => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(8,6,16,0.85)");
    g.addColorStop(0.35, "rgba(8,6,16,0.38)");
    g.addColorStop(1, "rgba(8,6,16,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 128);
    return c;
  });
}

function paintDiamondTiles(
  ctx: CanvasRenderingContext2D,
  size: number,
  cream: string,
  orange: string,
  grout: string
): void {
  const step = size / 2;
  const diamond = (cx: number, cy: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fill();
  };
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * step;
      const y = row * step;
      const even = (row + col) % 2 === 0;
      ctx.fillStyle = even ? cream : orange;
      ctx.fillRect(x, y, step, step);
      const cx = x + step / 2;
      const cy = y + step / 2;
      diamond(cx, cy, step * 0.43, even ? orange : cream);
      diamond(cx, cy, step * 0.22, even ? cream : orange);
      diamond(cx, cy, step * 0.08, grout);
      ctx.strokeStyle = grout;
      ctx.lineWidth = size / 80;
      ctx.strokeRect(x, y, step, step);
    }
  }
}

/**
 * Orange-cream diamond ceramic floor tile. Night mode keeps the warm ceramic
 * hue (only darkened) so lamp pools read as real light on patterned tiles.
 */
export function diamondTileTexture(
  isNight: boolean,
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const key = `diamond_tile_${isNight ? "n" : "d"}_${repeatX}_${repeatY}`;
  return makeCached(
    key,
    () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      if (!ctx) return c;
      paintDiamondTiles(
        ctx,
        512,
        isNight ? "#c9a58a" : "#fbe8c4",
        isNight ? "#8c4a34" : "#e8773a",
        isNight ? "#24151a" : "#6a3a22"
      );
      return c;
    },
    { wrap: true, repeatX, repeatY }
  );
}

/** Moonlight through a window grille, falling on the patterned floor */
export function windowGoboTexture(): THREE.CanvasTexture {
  return makeCached("window_gobo", () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    const tile = document.createElement("canvas");
    tile.width = 256;
    tile.height = 256;
    const tctx = tile.getContext("2d");
    if (!tctx) return c;
    paintDiamondTiles(tctx, 256, "#eef6ff", "#8fb6ee", "#31507e");
    const pattern = ctx.createPattern(tile, "repeat");
    if (!pattern) return c;
    ctx.fillStyle = pattern;
    // Six slanted panes separated by the grille shadow
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const y0 = 40 + row * 222;
        const y1 = y0 + 190;
        const x0 = 26 + col * 138;
        const skew = 0.14;
        ctx.beginPath();
        ctx.moveTo(x0 + y0 * skew, y0);
        ctx.lineTo(x0 + 110 + y0 * skew, y0);
        ctx.lineTo(x0 + 110 + y1 * skew - 40, y1);
        ctx.lineTo(x0 + y1 * skew - 40, y1);
        ctx.closePath();
        ctx.fill();
      }
    }
    return c;
  });
}

/** Cartoon teardrop */
export function tearTexture(): THREE.CanvasTexture {
  return makeCached("tear", () => {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 96;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    const path = new Path2D("M 32 6 C 46 34 56 50 56 66 C 56 80 45 90 32 90 C 19 90 8 80 8 66 C 8 50 18 34 32 6 Z");
    ctx.fillStyle = "#a9e2ff";
    ctx.fill(path);
    ctx.strokeStyle = "#2f6d9c";
    ctx.lineWidth = 6;
    ctx.stroke(path);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(22, 60, 6, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    return c;
  });
}

/**
 * Clean cartoon wood planks with thick straight dark seam outlines
 * (`07_v2_back_view_dermaga`, `16_v1_macro_hp_alarm`).
 */
export function woodPlankTexture(
  baseHex = "#8c5935",
  lineHex = "#221614",
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const key = `wood_plank_${baseHex}_${lineHex}_${repeatX}_${repeatY}`;
  return makeCached(
    key,
    () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      if (!ctx) return c;

      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 512, 512);
      noiseOverlay(ctx, 512, 512, 0.16, 7, 11);

      const plankCount = 6;
      const ph = 512 / plankCount;
      for (let i = 0; i < plankCount; i++) {
        const y = i * ph;
        // Subtle plank value variation
        ctx.fillStyle =
          i % 3 === 0
            ? "rgba(255, 224, 180, 0.09)"
            : i % 3 === 1
              ? "rgba(20, 10, 6, 0.09)"
              : "rgba(0,0,0,0)";
        ctx.fillRect(0, y, 512, ph);

        // Simple flowing cartoon grain lines (no noisy bitmap!)
        ctx.strokeStyle = "rgba(38, 20, 14, 0.24)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        const gy1 = y + ph * 0.34;
        ctx.moveTo(0, gy1);
        ctx.bezierCurveTo(160, gy1 + ((i % 2) * 2 - 1) * 10, 340, gy1 - 8, 512, gy1 + 4);
        ctx.stroke();

        ctx.beginPath();
        const gy2 = y + ph * 0.7;
        ctx.moveTo(0, gy2);
        ctx.bezierCurveTo(180, gy2 - 6, 360, gy2 + 12, 512, gy2 - 2);
        ctx.stroke();

        // Bold straight horizontal plank seam
        ctx.fillStyle = lineHex;
        ctx.fillRect(0, y, 512, 6);

        // Staggered vertical plank butt joint
        const vx = ((i * 193 + 90) % 420) + 46;
        ctx.fillRect(vx, y, 5, ph);
      }
      return c;
    },
    { wrap: true, repeatX, repeatY }
  );
}

/**
 * Clean flat-gradient plaster wall with 2–3 crisp vector zigzag cracks
 * (`01_v2_ruang_tamu_lampu`, `03_v2_dapur_micro_props`).
 */
export function wallPlasterTexture(
  topHex: string,
  bottomHex: string,
  crackHex = "#594836",
  seed = 1
): THREE.CanvasTexture {
  const key = `wall_plaster_${topHex}_${bottomHex}_${crackHex}_${seed}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, topHex);
    g.addColorStop(1.0, bottomHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    noiseOverlay(ctx, 512, 512, 0.13, 5, 23);

    // Faint vertical paint brush tone stripes (cartoon charm)
    ctx.fillStyle = "rgba(0,0,0,0.035)";
    for (let x = 24; x < 512; x += 68) {
      ctx.fillRect(x, 0, 26, 512);
    }

    // 2–3 crisp vector zigzag cracks
    ctx.strokeStyle = crackHex;
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "miter";

    const drawCrack = (pts: Array<[number, number]>) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    };

    if (seed % 2 === 1) {
      drawCrack([
        [94, 42],
        [108, 88],
        [86, 134],
        [114, 178],
        [102, 224],
      ]);
      drawCrack([
        [86, 134],
        [62, 152],
      ]);
      drawCrack([
        [406, 70],
        [392, 118],
        [420, 156],
        [398, 206],
      ]);
    } else {
      drawCrack([
        [146, 52],
        [132, 96],
        [156, 138],
        [142, 182],
      ]);
      drawCrack([
        [384, 96],
        [368, 138],
        [392, 176],
      ]);
    }

    return c;
  });
}

/**
 * Clean flat-colored minimarket shelf boxes (NO noisy labels or text!)
 * matching `02_v2_minimarket_refleksi.png`.
 */
export function minimarketShelfTexture(isNight = true): THREE.CanvasTexture {
  const key = `minimarket_shelf_${isNight ? "n" : "d"}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    // Bright clean cool-white shop interior glow behind glass
    ctx.fillStyle = isNight ? "#d8dce6" : "#fff9ec";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle interior blue kick-strip base
    ctx.fillStyle = isNight ? "#3f6ca8" : "#4b82bd";
    ctx.fillRect(0, 444, 512, 68);

    const palette = [
      "#d94c3d", // red
      "#2d72bd", // blue
      "#f2b938", // yellow
      "#ee7f36", // orange
      "#7e4fa3", // purple
      "#47a65c", // green
      "#db5b92", // pink
    ];

    const shelfYs = [122, 224, 326, 424];
    shelfYs.forEach((sy, rowIdx) => {
      // Flat colored product boxes (zero text!)
      let x = 18;
      let idx = rowIdx * 7;
      while (x < 484) {
        const w = 32 + ((idx * 19) % 28);
        const h = 44 + ((idx * 13) % 34);
        const col = palette[idx % palette.length];
        ctx.fillStyle = col;
        ctx.fillRect(x, sy - h, w, h);
        // Simple crisp stripe band on box so it reads like packaged goods
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(x + 4, sy - h + 10, w - 8, 8);
        // Ink outline around every product box
        ctx.strokeStyle = "#1b161e";
        ctx.lineWidth = 3;
        ctx.strokeRect(x, sy - h, w, h);
        x += w + 8;
        idx++;
      }
      // Solid shelf bar
      ctx.fillStyle = "#5c6878";
      ctx.fillRect(0, sy, 512, 16);
      ctx.strokeStyle = "#1b161e";
      ctx.lineWidth = 3;
      ctx.strokeRect(0, sy, 512, 16);
    });

    // Subtle soft cool reflection streak across glass (NOT a heavy black trapezoid!)
    const streak = ctx.createLinearGradient(0, 0, 512, 512);
    streak.addColorStop(0.0, "rgba(255,255,255,0.0)");
    streak.addColorStop(0.32, "rgba(210,235,255,0.14)");
    streak.addColorStop(0.4, "rgba(255,255,255,0.0)");
    ctx.fillStyle = streak;
    ctx.fillRect(0, 0, 512, 512);

    return c;
  });
}

/**
 * Clean simple wet asphalt floor with faint curb texture & soft puddles.
 */
export function asphaltWetTexture(isNight: boolean): THREE.CanvasTexture {
  const key = `asphalt_wet_${isNight ? "n" : "d"}`;
  return makeCached(
    key,
    () => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d");
      if (!ctx) return c;

      ctx.fillStyle = isNight ? "#3a4a72" : "#6e6462";
      ctx.fillRect(0, 0, 512, 512);
      noiseOverlay(ctx, 512, 512, 0.24, 24, 41);

      // Subtle glossy horizontal bands simulating wet concrete/tile paving
      ctx.strokeStyle = isNight ? "#202b48" : "#463e3c";
      ctx.lineWidth = 4;
      for (let i = 0; i <= 4; i++) {
        const pos = i * 128;
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(512, pos);
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, 512);
        ctx.stroke();
      }
      return c;
    },
    { wrap: true, repeatX: 3, repeatY: 3 }
  );
}

/**
 * Vertical blurred neon/warm light streak reflection layer placed over wet
 * minimarket & station floors (`02_v2_minimarket_refleksi`, `12_v2_hujan_genangan_malam`).
 */
export function verticalReflectionTexture(
  variant: "minimarket" | "bridge_2026"
): THREE.CanvasTexture {
  const key = `v_refl_${variant}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.clearRect(0, 0, 512, 512);

    ctx.save();
    ctx.filter = "blur(12px)";
    if (variant === "minimarket") {
      // Reflected glowing shop windows + red/yellow/blue fascia bands!
      const drawStreak = (x: number, w: number, col: string, alpha: number) => {
        const g = ctx.createLinearGradient(0, 0, 0, 480);
        g.addColorStop(0.0, col);
        g.addColorStop(0.65, col);
        g.addColorStop(1.0, "rgba(0,0,0,0)");
        ctx.globalAlpha = alpha;
        ctx.fillStyle = g;
        ctx.fillRect(x, 0, w, 480);
      };
      drawStreak(42, 162, "#ffe5ad", 0.56);
      drawStreak(276, 162, "#ffe5ad", 0.56);
      drawStreak(10, 492, "#1967b2", 0.24);
      drawStreak(36, 90, "#f2b938", 0.28);
      drawStreak(330, 74, "#d94c3d", 0.24);
    } else {
      // Station bridge flickering warm lamp & cool blue sky streak reflections
      const g1 = ctx.createLinearGradient(0, 0, 0, 460);
      g1.addColorStop(0.0, "rgba(255, 198, 108, 0.58)");
      g1.addColorStop(0.55, "rgba(255, 162, 74, 0.26)");
      g1.addColorStop(1.0, "rgba(255, 162, 74, 0)");
      ctx.fillStyle = g1;
      ctx.fillRect(284, 0, 96, 460);

      const g2 = ctx.createLinearGradient(0, 0, 0, 420);
      g2.addColorStop(0.0, "rgba(110, 168, 255, 0.34)");
      g2.addColorStop(1.0, "rgba(40, 82, 168, 0)");
      ctx.fillStyle = g2;
      ctx.fillRect(72, 0, 150, 420);
    }
    ctx.restore();
    return c;
  });
}

/**
 * Station signboard: thick ink border, 4 corner bolts, generous text margins.
 * 2023 = one line "JALUR 3"; 2026 = 3 lines on weathered metal.
 */
export function rustedSignTexture(
  is2026: boolean,
  detailed = false
): THREE.CanvasTexture {
  const key = `rusted_sign_${is2026 ? "2026" : "2023"}_${detailed ? "det" : "std"}`;
  return makeCached(key, () => {
    const W = 1024;
    const H = detailed ? 660 : 440;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, is2026 ? "#44606c" : "#2c7a62");
    g.addColorStop(1, is2026 ? "#2a3c47" : "#1c5443");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    noiseOverlay(ctx, W, H, 0.13, 8, 57);

    if (is2026) {
      // Rust only at the edges so the lettering stays clean
      ctx.fillStyle = "#8a4a2a";
      for (const [x, y, rx, ry] of [
        [960, 30, 120, 44],
        [70, H - 24, 140, 40],
        [1000, H - 120, 40, 90],
        [24, 90, 34, 70],
        [520, 14, 90, 20],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 24;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    ctx.strokeStyle = is2026 ? "#b9c6c9" : "#f4dca0";
    ctx.lineWidth = 8;
    ctx.strokeRect(40, 40, W - 80, H - 80);

    for (const [bx, by] of [
      [78, 78],
      [W - 78, 78],
      [78, H - 78],
      [W - 78, H - 78],
    ]) {
      ctx.fillStyle = "#aab2b8";
      ctx.beginPath();
      ctx.arc(bx, by, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1b161e";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 9, by);
      ctx.lineTo(bx + 9, by);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const line = (text: string, y: number, size: number, color: string) => {
      ctx.font = `900 ${size}px system-ui, sans-serif`;
      ctx.lineWidth = Math.max(6, size * 0.1);
      ctx.strokeStyle = "#1b161e";
      ctx.lineJoin = "round";
      ctx.strokeText(text, W / 2, y, W - 190);
      ctx.fillStyle = color;
      ctx.fillText(text, W / 2, y, W - 190);
    };

    if (!is2026) {
      line("JALUR 3", H / 2 + 4, detailed ? 210 : 180, "#fff5d8");
    } else {
      const k = H / 660;
      line("JALUR 3", 176 * k, 170 * k, "#eef4f6");
      ctx.fillStyle = "#1b161e";
      ctx.fillRect(130, 288 * k, W - 260, 10);
      line("DITUTUP PERMANEN", 392 * k, 84 * k, "#ff8a76");
      line("SEJAK 2023", 512 * k, 92 * k, "#ffd9cf");
    }
    return c;
  });
}

/**
 * Smooth radial-gradient bokeh dot (NO sharp 8-sided polygon edges!).
 */
export function softBokehTexture(colorHex = "#ffd97d"): THREE.CanvasTexture {
  const key = `soft_bokeh_${colorHex}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, colorHex);
    g.addColorStop(0.55, `${colorHex}b0`);
    g.addColorStop(0.82, `${colorHex}33`);
    g.addColorStop(1.0, `${colorHex}00`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 62, 0, Math.PI * 2);
    ctx.fill();
    return c;
  });
}

/** Soft radial floor light pool so night interiors stay warmly readable */
export function lightPoolTexture(colorHex = "#ffca72"): THREE.CanvasTexture {
  const key = `light_pool_${colorHex}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    g.addColorStop(0.0, `${colorHex}cc`);
    g.addColorStop(0.45, `${colorHex}66`);
    g.addColorStop(0.8, `${colorHex}1e`);
    g.addColorStop(1.0, `${colorHex}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return c;
  });
}

/** Soft radial contact shadow under feet & furniture */
export function contactShadowTexture(): THREE.CanvasTexture {
  return makeCached("contact_shadow", () => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    g.addColorStop(0.0, "rgba(8, 6, 14, 0.72)");
    g.addColorStop(0.55, "rgba(8, 6, 14, 0.34)");
    g.addColorStop(1.0, "rgba(8, 6, 14, 0.0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return c;
  });
}

/** Warm trapezoid of door light on the floor: narrow at the door, wide toward camera */
export function doorSpillTexture(): THREE.CanvasTexture {
  return makeCached("door_spill", () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, "rgba(255, 214, 120, 1)");
    g.addColorStop(0.55, "rgba(255, 176, 76, 0.62)");
    g.addColorStop(1.0, "rgba(255, 150, 60, 0.0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(168, 0);
    ctx.lineTo(344, 0);
    ctx.lineTo(505, 512);
    ctx.lineTo(60, 512);
    ctx.closePath();
    ctx.fill();
    return c;
  });
}

/** Crisp bright window lattice gobo (`08_jendela_bulan`) */
export function moonGridTexture(colorHex: string): THREE.CanvasTexture {
  const key = `moon_grid_${colorHex}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.clearRect(0, 0, 512, 512);

    const rows = 2;
    const cols = 3;
    const pad = 26;
    const cellW = (512 - pad * (cols + 1)) / cols;
    const cellH = (512 - pad * (rows + 1)) / rows;

    ctx.fillStyle = colorHex;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillRect(pad + col * (cellW + pad), pad + r * (cellH + pad), cellW, cellH);
      }
    }
    return c;
  });
}

/** Crisp classic red-header torn wall calendar ("24 DES 2026") */
export function calendarTexture(day = "24", caption = "KAMIS • MALAM"): THREE.CanvasTexture {
  return makeCached(`calendar_${day}_${caption}_des_2026`, () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    ctx.fillStyle = "#f4ebd8";
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = "#b5362f";
    ctx.fillRect(0, 0, 256, 78);
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 246, 310);

    ctx.fillStyle = "#fff6e8";
    ctx.font = "800 32px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DES 2026", 128, 52);

    ctx.fillStyle = "#1b161e";
    ctx.font = "900 116px system-ui, sans-serif";
    ctx.fillText(day, 128, 198);

    ctx.fillStyle = "#594836";
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillText(caption, 128, 260, 220);
    return c;
  });
}

/** Clean simple cartoon wall clock (22:14) */
export function wallClockTexture(time = "22:14"): THREE.CanvasTexture {
  return makeCached(`wall_clock_${time}`, () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    ctx.fillStyle = "#f2eadb";
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.strokeStyle = "#1b161e";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 84, 128 + Math.sin(a) * 84);
      ctx.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100);
      ctx.stroke();
    }
    if (time === "22:14") {
      // gambar asli (dipertahankan agar Episode 1 identik)
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 - 46, 128 - 30);
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + 64, 128 - 18);
      ctx.stroke();
    } else {
      const [hh, mm] = time.split(":").map(Number);
      const hand = (turn: number, len: number, width: number) => {
        const a = turn * Math.PI * 2 - Math.PI / 2;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(128, 128);
        ctx.lineTo(128 + Math.cos(a) * len, 128 + Math.sin(a) * len);
        ctx.stroke();
      };
      hand(((hh % 12) + mm / 60) / 12, 54, 10);
      hand(mm / 60, 74, 6);
    }
    ctx.fillStyle = "#c93830";
    ctx.beginPath();
    ctx.arc(128, 128, 9, 0, Math.PI * 2);
    ctx.fill();
    return c;
  });
}

/** Minimarket fascia: red-yellow-blue bands, big centered name with safe margins */
export function minimarketSignTexture(): THREE.CanvasTexture {
  return makeCached("minimarket_sign_24jam", () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 288;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    ctx.fillStyle = "#d93a2f";
    ctx.fillRect(0, 0, 1024, 288);
    ctx.fillStyle = "#f7c244";
    ctx.fillRect(0, 176, 1024, 46);
    ctx.fillStyle = "#1b62ad";
    ctx.fillRect(0, 222, 1024, 66);
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 1006, 270);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 78px system-ui, sans-serif";
    ctx.lineJoin = "round";
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#1b161e";
    ctx.strokeText("MINIMARKET 24 JAM", 512, 96, 920);
    ctx.fillStyle = "#ffffff";
    ctx.fillText("MINIMARKET 24 JAM", 512, 96, 920);
    ctx.font = "800 30px system-ui, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText("KOPI  •  JAJAN  •  PAYUNG", 512, 257);
    return c;
  });
}

/** Old electronics shop sign for the 2023 radio flashback */
export function radioShopSignTexture(): THREE.CanvasTexture {
  return makeCached("radio_shop_sign", () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.fillStyle = "#2f6a5c";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, 1006, 238);
    ctx.strokeStyle = "#f3dfae";
    ctx.lineWidth = 6;
    ctx.strokeRect(30, 30, 964, 196);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff1cc";
    ctx.font = "900 112px system-ui, sans-serif";
    ctx.fillText("TOKO RADIO", 512, 112, 900);
    ctx.font = "700 36px system-ui, sans-serif";
    ctx.fillText("servis  •  bekas  •  antik", 512, 196);
    return c;
  });
}

/** Simple chalkboard menu for Kedai Naya */
export function kedaiMenuTexture(): THREE.CanvasTexture {
  return makeCached("kedai_menu", () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.fillStyle = "#2b3b34";
    ctx.fillRect(0, 0, 256, 384);
    ctx.strokeStyle = "#8a5a3c";
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, 234, 362);
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 376);

    ctx.fillStyle = "#ffe8b8";
    ctx.font = "800 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("Kedai Bukit", 128, 76);
    ctx.fillStyle = "rgba(255,232,184,0.6)";
    ctx.fillRect(46, 98, 164, 4);

    ctx.fillStyle = "#f7f1e3";
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillText("Teh Melati  8K", 128, 158);
    ctx.fillText("Teh Jahe   10K", 128, 210);
    ctx.fillText("Pisang Grg 12K", 128, 262);
    ctx.fillStyle = "#f8cf4e";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText("hangat saat hujan", 128, 326);
    return c;
  });
}
