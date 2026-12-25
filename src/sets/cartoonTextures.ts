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

/**
 * Classic orange-cream diamond ceramic floor tile matching reference frames
 * (`01_v2_ruang_tamu_lampu`, `05_v2_ruang_gelap_sorot`, `12_v2_hujan_genangan_malam`).
 * Night mode keeps the unmistakable diamond motif tinted deep slate-blue so warm
 * spotlight pools reveal the warm ceramic tone underneath!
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
      const size = 512;
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      if (!ctx) return c;

      const cream = isNight ? "#c8b29b" : "#f4e3c6";
      const orange = isNight ? "#8f5130" : "#e37e3c";
      const orangeAlt = isNight ? "#7b4328" : "#d96c30";
      const grout = isNight ? "#1a1418" : "#5e3d28";

      const cells = 2;
      const step = size / cells;

      for (let r = 0; r < cells; r++) {
        for (let col = 0; col < cells; col++) {
          const x = col * step;
          const y = r * step;
          const isEven = (r + col) % 2 === 0;
          const bg = isEven ? orange : orangeAlt;
          ctx.fillStyle = bg;
          ctx.fillRect(x, y, step, step);

          // Inner cream border ring
          const cx = x + step / 2;
          const cy = y + step / 2;
          ctx.fillStyle = cream;
          ctx.beginPath();
          ctx.moveTo(cx, y + 26);
          ctx.lineTo(x + step - 26, cy);
          ctx.lineTo(cx, y + step - 26);
          ctx.lineTo(x + 26, cy);
          ctx.closePath();
          ctx.fill();

          // Inner diamond cutout + center dot
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(cx, y + 66);
          ctx.lineTo(x + step - 66, cy);
          ctx.lineTo(cx, y + step - 66);
          ctx.lineTo(x + 66, cy);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = cream;
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();

          // Crisp tile grout ink line
          ctx.strokeStyle = grout;
          ctx.lineWidth = 6;
          ctx.strokeRect(x, y, step, step);
        }
      }
      return c;
    },
    { wrap: true, repeatX, repeatY }
  );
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

      ctx.fillStyle = isNight ? "#1a2238" : "#5a5352";
      ctx.fillRect(0, 0, 512, 512);

      // Subtle glossy horizontal bands simulating wet concrete/tile paving
      ctx.strokeStyle = isNight ? "#0d1322" : "#3a3432";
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
 * Rusted signboard texture with crisp dark border & clean readable typography.
 */
export function rustedSignTexture(
  is2026: boolean,
  detailed = false
): THREE.CanvasTexture {
  const key = `rusted_sign_${is2026 ? "2026" : "2023"}_${detailed ? "det" : "std"}`;
  return makeCached(key, () => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = detailed ? 384 : 256;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    ctx.fillStyle = is2026 ? "#212e36" : "#1d5242";
    ctx.fillRect(0, 0, c.width, c.height);

    // Subtle horizontal metal shading bands (clean cartoon look!)
    ctx.fillStyle = is2026 ? "rgba(88, 52, 34, 0.24)" : "rgba(255, 240, 200, 0.06)";
    ctx.fillRect(0, 0, c.width, 32);
    if (is2026) {
      // Corner rust chips (no weird floating overlapping boxes!)
      ctx.fillStyle = "rgba(104, 52, 30, 0.42)";
      ctx.beginPath();
      ctx.ellipse(c.width - 70, 22, 95, 36, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(76, c.height - 20, 84, 34, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp outer ink border + inner trim
    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, c.width - 14, c.height - 14);
    ctx.strokeStyle = is2026 ? "#7c888c" : "#f0d69c";
    ctx.lineWidth = 7;
    ctx.strokeRect(22, 22, c.width - 44, c.height - 44);

    // Four clean corner bolts
    for (const [bx, by] of [
      [48, 48],
      [c.width - 48, 48],
      [48, c.height - 48],
      [c.width - 48, c.height - 48],
    ]) {
      ctx.fillStyle = "#525860";
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1b161e";
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (!is2026) {
      ctx.fillStyle = "#fff5d8";
      ctx.font = "900 84px system-ui, sans-serif";
      ctx.fillText("JALUR 3", c.width / 2, c.height / 2 + 4);
    } else if (detailed) {
      ctx.fillStyle = "#dce6ea";
      ctx.font = "900 94px system-ui, sans-serif";
      ctx.fillText("JALUR 3", c.width / 2, 114);
      ctx.fillStyle = "#6e7c82";
      ctx.fillRect(140, 174, c.width - 280, 6);
      ctx.fillStyle = "#f28172";
      ctx.font = "900 44px system-ui, sans-serif";
      ctx.fillText("DITUTUP PERMANEN", c.width / 2, 238);
      ctx.fillStyle = "#f7d2c8";
      ctx.font = "800 48px system-ui, sans-serif";
      ctx.fillText("SEJAK 2023", c.width / 2, 306);
    } else {
      ctx.fillStyle = "#dce6ea";
      ctx.font = "900 66px system-ui, sans-serif";
      ctx.fillText("JALUR 3", c.width / 2, 86);
      ctx.fillStyle = "#f28172";
      ctx.font = "800 28px system-ui, sans-serif";
      ctx.fillText("DITUTUP PERMANEN", c.width / 2, 148);
      ctx.fillStyle = "#f7d2c8";
      ctx.font = "800 32px system-ui, sans-serif";
      ctx.fillText("SEJAK 2023", c.width / 2, 192);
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

/** Crisp doorway volumetric warm trapezoid spill (`04_v2_door_spill_kembangapi`) */
export function doorSpillTexture(): THREE.CanvasTexture {
  return makeCached("door_spill", () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0.0, "rgba(255, 214, 120, 0.85)");
    g.addColorStop(0.42, "rgba(255, 178, 78, 0.42)");
    g.addColorStop(0.85, "rgba(255, 162, 64, 0.12)");
    g.addColorStop(1.0, "rgba(255, 160, 64, 0.0)");

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 162);
    ctx.lineTo(512, 20);
    ctx.lineTo(512, 492);
    ctx.lineTo(0, 352);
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
export function calendarTexture(): THREE.CanvasTexture {
  return makeCached("calendar_24_des_2026", () => {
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
    ctx.fillText("24", 128, 198);

    ctx.fillStyle = "#594836";
    ctx.font = "700 26px system-ui, sans-serif";
    ctx.fillText("KAMIS • MALAM", 128, 260);
    return c;
  });
}

/** Clean simple cartoon wall clock (22:14) */
export function wallClockTexture(): THREE.CanvasTexture {
  return makeCached("wall_clock_2214", () => {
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
    ctx.fillStyle = "#c93830";
    ctx.beginPath();
    ctx.arc(128, 128, 9, 0, Math.PI * 2);
    ctx.fill();
    return c;
  });
}

/** Minimarket bright clean fascia sign */
export function minimarketSignTexture(): THREE.CanvasTexture {
  return makeCached("minimarket_sign_24jam", () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 224;
    const ctx = c.getContext("2d");
    if (!ctx) return c;

    ctx.fillStyle = "#15528a";
    ctx.fillRect(0, 0, 1024, 224);
    ctx.fillStyle = "#e04638";
    ctx.fillRect(0, 134, 1024, 32);
    ctx.fillStyle = "#f7c244";
    ctx.fillRect(0, 166, 1024, 58);

    ctx.strokeStyle = "#1b161e";
    ctx.lineWidth = 16;
    ctx.strokeRect(8, 8, 1008, 208);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 72px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MINIMARKET 24 JAM", 512, 74);

    ctx.fillStyle = "#1b161e";
    ctx.font = "800 26px system-ui, sans-serif";
    ctx.fillText("KOPI  •  JAJAN  •  KEBUTUHAN HARIAN", 512, 195);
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
