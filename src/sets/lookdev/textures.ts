/**
 * Tekstur prosedural PBR stylized (fbm): warna + bump + roughness, di-cache per tab.
 * Ukuran kecil (256–512) supaya aman untuk RTX 3050 4GB.
 */
import * as THREE from "three";

export interface PbrMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const hash = (x: number, y: number, s: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453123;
  return v - Math.floor(v);
};

/** value noise periodik (bisa diulang tanpa sambungan) */
function noise(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const w = (i: number) => ((i % period) + period) % period;
  const a = hash(w(xi), w(yi), seed);
  const b = hash(w(xi + 1), w(yi), seed);
  const c = hash(w(xi), w(yi + 1), seed);
  const d = hash(w(xi + 1), w(yi + 1), seed);
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(u: number, v: number, base: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let f = base;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(u * f, v * f, f, seed + i * 13);
    amp *= 0.5;
    f *= 2;
  }
  return sum / (1 - Math.pow(0.5, octaves));
}

type RGB = [number, number, number];
const rgb = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scale = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const step = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

type Sample = { color: RGB; height: number; rough: number };

const cache = new Map<string, PbrMaps>();

function build(key: string, size: number, fn: (u: number, v: number) => Sample, repeat: [number, number]): PbrMaps {
  const id = `${key}_${size}_${repeat.join("x")}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const canvases = [0, 1, 2].map(() => {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    return c;
  });
  const ctxs = canvases.map((c) => c.getContext("2d")!);
  const datas = ctxs.map((c) => c.createImageData(size, size));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = fn(x / size, y / size);
      const i = (y * size + x) * 4;
      const h = clamp01(s.height) * 255;
      const r = clamp01(s.rough) * 255;
      datas[0].data.set([s.color[0], s.color[1], s.color[2], 255], i);
      datas[1].data.set([h, h, h, 255], i);
      datas[2].data.set([r, r, r, 255], i);
    }
  }
  const [map, bumpMap, roughnessMap] = canvases.map((c, k) => {
    ctxs[k].putImageData(datas[k], 0, 0);
    const t = new THREE.CanvasTexture(c);
    if (k === 0) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 4;
    return t;
  });
  const maps = { map, bumpMap, roughnessMap };
  cache.set(id, maps);
  return maps;
}

/** Serat kayu: lingkar tahun, mata kayu, pori */
export const woodMaps = (hex: string, seed = 1, repeat: [number, number] = [1, 1], wet = 0) =>
  build(`wood_${hex}_${seed}_${wet}`, 384, (u, v) => {
    const warp = fbm(u, v, 3, seed) * 1.1;
    const ring = Math.abs(Math.sin((v * 15 + warp + fbm(u, v, 2, seed + 5) * 1.6) * Math.PI));
    const fiber = fbm(u * 0.25, v * 8, 8, seed + 9, 3);
    const grain = Math.pow(ring, 0.35);
    const k = 0.68 + grain * 0.28 + (fiber - 0.5) * 0.34 + (fbm(u, v, 5, seed + 2) - 0.5) * 0.28;
    const damp = wet * step(0.45, 0.62, fbm(u, v, 3, seed + 21));
    return {
      color: scale(rgb(hex), k * (1 - damp * 0.25)),
      height: grain * 0.6 + fiber * 0.4,
      rough: 0.82 - (grain - 0.5) * 0.12 - damp * 0.68,
    };
  }, repeat);

/** Plester / beton: bintik, noda lembap, retak halus */
export const plasterMaps = (hex: string, seed = 2, repeat: [number, number] = [1, 1], wet = 0) =>
  build(`plaster_${hex}_${seed}_${wet}`, 256, (u, v) => {
    const big = fbm(u, v, 3, seed);
    const fine = fbm(u, v, 40, seed + 4, 2);
    const crack = 1 - step(0, 0.018, Math.abs(fbm(u, v, 4, seed + 8) - 0.5));
    const damp = wet * step(0.45, 0.6, fbm(u, v, 2, seed + 30));
    return {
      color: scale(rgb(hex), 0.84 + big * 0.28 + (fine - 0.5) * 0.14 - crack * 0.28 - damp * 0.18),
      height: fine * 0.55 + big * 0.45 - crack * 0.5,
      rough: 0.94 - damp * 0.78,
    };
  }, repeat);

/** Logam berkarat: dasar mengilap, bercak karat kasar dan menonjol */
export const rustMaps = (hex: string, amount = 0.5, seed = 3, repeat: [number, number] = [1, 1]) =>
  build(`rust_${hex}_${amount}_${seed}`, 256, (u, v) => {
    const n = fbm(u, v, 5, seed);
    const r = step(0.66 - amount * 0.28, 0.76 - amount * 0.28, n);
    const pit = fbm(u, v, 28, seed + 6, 2);
    const rustColor = mix(rgb("#5a2a16"), rgb("#b4642c"), fbm(u, v, 14, seed + 3));
    return {
      color: mix(scale(rgb(hex), 0.9 + fbm(u, v * 6, 6, seed + 9) * 0.22), scale(rustColor, 0.8 + pit * 0.4), r),
      height: r * (0.45 + pit * 0.55) + 0.1,
      rough: 0.26 + r * 0.62,
    };
  }, repeat);

/** Cat terkelupas: cat halus menonjol di atas kayu/logam berkarat */
export const peeledPaintMaps = (paint: string, under: string, coverage = 0.6, seed = 4, repeat: [number, number] = [1, 1]) =>
  build(`paint_${paint}_${under}_${coverage}_${seed}`, 512, (u, v) => {
    const n = fbm(u, v, 4, seed, 5);
    const on = step(coverage - 0.02, coverage + 0.02, n);
    const edge = 1 - step(0, 0.035, Math.abs(n - coverage));
    const paintColor = scale(rgb(paint), 0.82 + fbm(u, v, 9, seed + 2) * 0.34);
    const rust = step(0.48, 0.62, fbm(u, v, 9, seed + 7));
    const grain = fbm(u * 6, v * 0.4, 8, seed + 11, 3);
    const underColor = mix(scale(rgb(under), 0.65 + grain * 0.6), rgb("#a4521f"), rust * 0.75);
    const color = mix(paintColor, underColor, on * 0.92);
    return {
      color: mix(color, rgb("#d9b48e"), edge * 0.45),
      height: (1 - on) * 0.75 + edge * 0.35 + grain * 0.2 * on,
      rough: (1 - on) * 0.55 + on * 0.9,
    };
  }, repeat);

/** Kertas: serat halus, noda teh, pinggir menguning */
export const paperMaps = (hex: string, seed = 5) =>
  build(`paper_${hex}_${seed}`, 256, (u, v) => {
    const fine = fbm(u, v, 64, seed, 2);
    const stain = step(0.56, 0.7, fbm(u, v, 3, seed + 4));
    const edge = step(0.3, 0.5, Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)));
    return {
      color: mix(scale(rgb(hex), 0.94 + fine * 0.12), rgb("#a47c46"), stain * 0.28 + edge * 0.3),
      height: fine * 0.6 + fbm(u, v, 6, seed + 9) * 0.4,
      rough: 0.92,
    };
  }, [1, 1]);

/** Anyaman kain */
export const fabricMaps = (hex: string, seed = 6, repeat: [number, number] = [4, 4]) =>
  build(`fabric_${hex}_${seed}`, 256, (u, v) => {
    const weave = (Math.sin(u * 256 * 0.9) * Math.sin(v * 256 * 0.9) + 1) / 2;
    const n = fbm(u, v, 6, seed);
    return { color: scale(rgb(hex), 0.82 + n * 0.3 + (weave - 0.5) * 0.14), height: weave * 0.7 + n * 0.3, rough: 0.96 };
  }, repeat);

/** Seng: kusam bergaris, bercak karat, basah mengilap */
export const zincMaps = (seed = 7, wet = true) =>
  build(`zinc_${seed}_${wet}`, 256, (u, v) => {
    const streak = fbm(u * 8, v * 0.6, 8, seed, 3);
    const r = step(0.56, 0.68, fbm(u, v, 5, seed + 5));
    return {
      color: mix(scale(rgb("#aeb8c0"), 0.78 + streak * 0.4), rgb("#8e4f2a"), r * 0.85),
      height: r * fbm(u, v, 30, seed + 2, 2) + streak * 0.15,
      rough: (wet ? 0.18 : 0.42) + r * 0.6,
    };
  }, [1, 1]);

/** Kerikil / tanah */
export const gravelMaps = (hex: string, seed = 8, repeat: [number, number] = [6, 6], wet = 0) =>
  build(`gravel_${hex}_${seed}_${wet}`, 256, (u, v) => {
    const stones = fbm(u, v, 22, seed, 3);
    const big = fbm(u, v, 4, seed + 3);
    return {
      color: scale(rgb(hex), 0.55 + stones * 0.8 + (big - 0.5) * 0.2),
      height: stones,
      rough: 0.95 - wet * step(0.45, 0.6, big) * 0.75,
    };
  }, repeat);

const envCache = new Map<string, THREE.CanvasTexture>();

/** Peta lingkungan equirect kecil untuk pantulan logam/kaca (dikonversi PMREM oleh three) */
export function envTexture(kind: "day" | "night" | "warm"): THREE.CanvasTexture {
  const hit = envCache.get(kind);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const stops = {
    day: ["#f4f7fb", "#b9c3cf", "#5a5048"],
    night: ["#14204a", "#3a4a7a", "#0a0a14"],
    warm: ["#fff0d4", "#c99a6a", "#3a2418"],
  }[kind];
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  stops.forEach((s, i) => g.addColorStop(i / 2, s));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  // "jendela" dan lampu sebagai titik pantul
  const spots: [number, number, number, number, string][] =
    kind === "night"
      ? [[40, 44, 10, 16, "#ffcf7a"], [150, 36, 8, 8, "#ffe6b0"], [208, 60, 30, 6, "#6f9cff"]]
      : [[34, 26, 36, 38, "#ffffff"], [150, 34, 22, 30, "#ffffff"]];
  for (const [x, y, w, h, color] of spots) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  envCache.set(kind, t);
  return t;
}
