/**
 * Prop 3D bersama untuk panggung insert & set dressing "unified3d".
 * Semua memakai MeshStandardMaterial (lampu, bayangan, fog, env) + outline tinta.
 */
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { Edges, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Glow, INK_COLOR } from "../cartoonPrimitives";
import { ContactAO, materialFx } from "../dioramaLighting";
import { envTexture, fabricMaps, plasterMaps, rustMaps, woodMaps, type PbrMaps } from "./textures";

export type V3 = [number, number, number];

export const hash = (i: number) => {
  const x = Math.sin(i * 91.7 + 47.3) * 43758.5453;
  return x - Math.floor(x);
};
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const ease = (v: number) => 1 - Math.pow(1 - clamp01(v), 3);

export function canvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export interface PbrProps {
  maps?: PbrMaps;
  color?: string;
  metalness?: number;
  roughness?: number;
  bump?: number;
  env?: "day" | "night" | "warm";
  envIntensity?: number;
  rim?: string;
  sss?: string;
  emissive?: string;
  emissiveIntensity?: number;
  side?: THREE.Side;
}

export const Pbr: React.FC<PbrProps> = ({
  maps,
  color = "#ffffff",
  metalness = 0.03,
  roughness,
  bump = 1.4,
  env,
  envIntensity = 0.8,
  rim,
  sss,
  emissive,
  emissiveIntensity,
  side,
}) => (
  <meshStandardMaterial
    color={color}
    map={maps?.map}
    bumpMap={maps?.bumpMap}
    bumpScale={bump}
    roughnessMap={maps?.roughnessMap}
    roughness={roughness ?? (maps ? 1 : 0.8)}
    metalness={metalness}
    envMap={env ? envTexture(env) : undefined}
    envMapIntensity={envIntensity}
    emissive={emissive}
    emissiveIntensity={emissiveIntensity}
    side={side}
    {...materialFx(rim, sss)}
  />
);

export const Box: React.FC<
  PbrProps & {
    args: V3;
    position?: V3;
    rotation?: V3;
    radius?: number;
    ink?: number;
    cast?: boolean;
  }
> = ({ args, position, rotation, radius = 0, ink = 1.2, cast = true, ...mat }) =>
  radius > 0 ? (
    <RoundedBox
      args={args}
      radius={radius}
      smoothness={3}
      position={position}
      rotation={rotation}
      castShadow={cast}
      receiveShadow
    >
      <Pbr {...mat} />
      {ink > 0 && <Edges threshold={40} color={INK_COLOR} lineWidth={ink} />}
    </RoundedBox>
  ) : (
    <mesh position={position} rotation={rotation} castShadow={cast} receiveShadow>
      <boxGeometry args={args} />
      <Pbr {...mat} />
      {ink > 0 && <Edges threshold={20} color={INK_COLOR} lineWidth={ink} />}
    </mesh>
  );

export const Cyl: React.FC<
  PbrProps & { r: number; r2?: number; h: number; position?: V3; rotation?: V3; seg?: number; ink?: number; open?: boolean }
> = ({ r, r2, h, position, rotation, seg = 24, ink = 1, open = false, ...mat }) => (
  <mesh position={position} rotation={rotation} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg, 1, open]} />
    <Pbr {...mat} />
    {ink > 0 && <Edges threshold={40} color={INK_COLOR} lineWidth={ink} />}
  </mesh>
);

export const Card: React.FC<{
  map: THREE.Texture;
  size: [number, number];
  position?: V3;
  rotation?: V3;
  bumpMap?: THREE.Texture;
  roughness?: number;
  emissive?: number;
  sss?: string;
}> = ({ map, size, position, rotation, bumpMap, roughness = 0.9, emissive = 0.12, sss }) => (
  <mesh position={position} rotation={rotation} receiveShadow castShadow>
    <planeGeometry args={size} />
    <meshStandardMaterial
      map={map}
      bumpMap={bumpMap}
      bumpScale={0.8}
      roughness={roughness}
      emissive="#ffffff"
      emissiveMap={map}
      emissiveIntensity={emissive}
      side={THREE.DoubleSide}
      {...materialFx(undefined, sss)}
    />
  </mesh>
);

/** Permukaan emisif HDR (memicu bloom) */
export const Emissive: React.FC<{ color: string; power?: number; map?: THREE.Texture; transparent?: boolean }> = ({
  color,
  power = 2,
  map,
  transparent,
}) => {
  const hdr = useMemo(() => new THREE.Color(color).multiplyScalar(power), [color, power]);
  return <meshBasicMaterial color={hdr} map={map} transparent={transparent} toneMapped={false} />;
};

export const Cable: React.FC<{ points: V3[]; radius?: number; color?: string }> = ({
  points,
  radius = 0.006,
  color = "#15121a",
}) => {
  const geo = useMemo(
    () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 48, radius, 6),
    [points, radius]
  );
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={color} roughness={0.55} />
    </mesh>
  );
};

/** Sebaran instanced deterministik (kerikil, daun, serpihan) */
export const Scatter: React.FC<{
  count: number;
  seed?: number;
  place: (r: (k: number) => number, i: number) => { p: V3; r?: V3; s?: V3 };
  children: React.ReactNode;
  cast?: boolean;
  colors?: string[];
}> = ({ count, seed = 1, place, children, cast = true, colors }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = place((k) => hash(seed * 1000 + i * 11 + k), i);
      o.position.set(...t.p);
      o.rotation.set(...(t.r ?? [0, 0, 0]));
      o.scale.set(...(t.s ?? [1, 1, 1]));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      if (colors) mesh.setColorAt(i, c.set(colors[Math.floor(hash(seed + i * 3.7) * colors.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, seed, place, colors]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow={cast} receiveShadow frustumCulled={false}>
      {children}
    </instancedMesh>
  );
};

/** Butir hujan 3D (garis tipis) di dalam kotak volume */
export const Rain3D: React.FC<{
  frame: number;
  count?: number;
  box: { x: [number, number]; y: [number, number]; z: [number, number] };
  slant?: number;
  opacity?: number;
  length?: number;
}> = ({ frame, count = 500, box, slant = 0.14, opacity = 0.5, length = 0.22 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    const h = box.y[1] - box.y[0];
    for (let i = 0; i < count; i++) {
      const speed = 0.2 + hash(i + 3) * 0.08;
      const fall = (hash(i + 7) * h + frame * speed) % h;
      const x = box.x[0] + hash(i) * (box.x[1] - box.x[0]) - fall * slant;
      o.position.set(x, box.y[1] - fall, box.z[0] + hash(i + 11) * (box.z[1] - box.z[0]));
      o.rotation.set(0, 0, -slant);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, count, box, slant]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
      <boxGeometry args={[0.006, length, 0.006]} />
      <meshBasicMaterial color="#b9d2ff" transparent opacity={opacity} depthWrite={false} />
    </instancedMesh>
  );
};

/** Tangan kartun 3D menggenggam tepi benda. Titik asal = tepi yang digenggam. */
export const Hand: React.FC<{ position: V3; rotation?: V3; side?: 1 | -1; sleeve?: string; scale?: number }> = ({
  position,
  rotation,
  side = 1,
  sleeve = "#3d6473",
  scale = 1,
}) => {
  const cloth = fabricMaps(sleeve);
  const skin = (
    <Pbr color="#ecc4a7" roughness={0.68} rim="#ffd9b8" sss="#c96a48" />
  );
  const capsule = (key: string, r: number, len: number, p: V3, rot: V3) => (
    <mesh key={key} position={p} rotation={rot} castShadow receiveShadow>
      <capsuleGeometry args={[r, len, 6, 14]} />
      {skin}
    </mesh>
  );
  return (
    <group position={position} rotation={rotation} scale={[side * scale, scale, scale]}>
      {/* telapak di belakang tepi */}
      <mesh position={[0.045, -0.03, -0.055]} scale={[1, 1.25, 0.62]} castShadow>
        <sphereGeometry args={[0.07, 20, 16]} />
        {skin}
      </mesh>
      {/* ibu jari di muka */}
      {capsule("thumb", 0.027, 0.085, [-0.004, -0.004, 0.038], [0, 0, 0.62])}
      {capsule("thumbBase", 0.033, 0.06, [0.045, -0.05, 0.012], [0.5, 0, 0.9])}
      {/* jari menggenggam dari belakang */}
      {[0, 1, 2, 3].map((i) =>
        capsule(`f${i}`, 0.022 - i * 0.0015, 0.075 - i * 0.006, [-0.012 + i * 0.006, 0.03 - i * 0.042, -0.045], [0, 0, 1.45])
      )}
      {/* lengan + lengan baju */}
      {capsule("wrist", 0.047, 0.07, [0.092, -0.12, -0.05], [0, 0, 0.62])}
      <mesh position={[0.27, -0.35, -0.04]} rotation={[0, 0, 0.66]} castShadow>
        <cylinderGeometry args={[0.068, 0.11, 0.42, 20]} />
        <Pbr maps={cloth} bump={2} />
        <Edges threshold={40} color={INK_COLOR} lineWidth={1.2} />
      </mesh>
      <mesh position={[0.142, -0.182, -0.045]} rotation={[0, 0, 0.66]}>
        <torusGeometry args={[0.068, 0.012, 10, 24]} />
        <Pbr color="#2c4854" />
      </mesh>
    </group>
  );
};

/** Ponsel fisik: bodi logam, layar emisif, pantulan kaca. Titik asal = pusat. */
export const Phone: React.FC<{ screen: THREE.Texture; width?: number; position?: V3; rotation?: V3; power?: number; edge?: string }> = ({
  screen,
  width = 0.42,
  position,
  rotation,
  power = 1,
  edge = "#8fbcff",
}) => {
  const h = width * 1.96;
  const glare = useMemo(
    () =>
      canvasTex(64, 128, (ctx, w, hh) => {
        const g = ctx.createLinearGradient(0, 0, w, hh * 0.6);
        g.addColorStop(0.2, "rgba(255,255,255,0)");
        g.addColorStop(0.36, "rgba(255,255,255,0.55)");
        g.addColorStop(0.42, "rgba(255,255,255,0.06)");
        g.addColorStop(0.55, "rgba(255,255,255,0.22)");
        g.addColorStop(0.62, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, hh);
      }),
    []
  );
  const hdr = useMemo(() => new THREE.Color("#ffffff").multiplyScalar(power), [power]);
  const sw = width * 0.9;
  const sh = h * 0.93;
  return (
    <group position={position} rotation={rotation}>
      <Box args={[width, h, 0.035]} radius={0.016} color="#262b38" metalness={0.75} roughness={0.28} env="warm" rim="#cfe0ff" />
      <mesh position={[0, 0, 0.019]}>
        <planeGeometry args={[width * 0.9, h * 0.93]} />
        <meshBasicMaterial map={screen} color={hdr} toneMapped={false} />
      </mesh>
      {(
        [
          [0, sh / 2 + 0.0025, sw + 0.008, 0.004],
          [0, -sh / 2 - 0.0025, sw + 0.008, 0.004],
          [-sw / 2 - 0.0025, 0, 0.004, sh],
          [sw / 2 + 0.0025, 0, 0.004, sh],
        ] as const
      ).map(([x, y, ew, eh]) => (
        <mesh key={`${x}_${y}`} position={[x, y, 0.0196]}>
          <planeGeometry args={[ew, eh]} />
          {/* garis tipis tepat di atas ambang bloom: layar memancar, teks tetap tajam */}
          <Emissive color={edge} power={1.35} />
        </mesh>
      ))}
      <mesh position={[0, h * 0.44, 0.021]}>
        <capsuleGeometry args={[0.009, 0.05, 4, 10]} />
        <meshBasicMaterial color="#05070c" />
      </mesh>
      <mesh position={[0, 0, 0.0225]}>
        <planeGeometry args={[width * 0.9, h * 0.93]} />
        <meshBasicMaterial map={glare} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {[0.14, 0.05].map((y) => (
        <Box key={y} args={[0.008, 0.075, 0.016]} position={[width / 2 + 0.003, y, 0]} color="#8b93a3" metalness={0.8} roughness={0.3} env="warm" ink={0} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------- radio_tua versi hero

export const RADIO_W = 0.46;
export const RADIO_H = 0.29;
export const RADIO_D = 0.14;

function dialTexture(): THREE.CanvasTexture {
  return canvasTex(384, 288, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 288);
    g.addColorStop(0, "#f3d79a");
    g.addColorStop(1, "#d99a4e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 384, 288);
    ctx.fillStyle = "#3a2116";
    ctx.textAlign = "center";
    ctx.font = "900 58px system-ui, sans-serif";
    ctx.fillText("FM · MHz", 192, 84);
    for (let i = 0; i <= 20; i++) ctx.fillRect(40 + i * 15.2, 112, 5, i % 5 === 0 ? 74 : 48);
    ctx.font = "800 52px system-ui, sans-serif";
    ["88", "98", "108"].forEach((n, i) => ctx.fillText(n, 72 + i * 120, 250));
  });
}

export interface HeroRadioProps {
  position: V3;
  rotation?: V3;
  lit?: boolean;
  frame?: number;
  /** pengali cahaya dial (turunkan di set yang sudah terang) */
  glow?: number;
}

/** radio_tua tampak depan (titik asal = pusat bodi). Tanpa kabel. */
export const HeroRadio: React.FC<HeroRadioProps> = ({ position, rotation, lit = false, frame = 0, glow = 1 }) => {
  const wood = woodMaps("#9a5c34", 11);
  const panel = woodMaps("#5a3320", 12);
  const dial = useMemo(dialTexture, []);
  const needle = lit ? Math.sin(frame / 5) * 0.035 + Math.sin(frame * 0.9) * 0.004 : -0.045;
  const dialHdr = useMemo(() => new THREE.Color("#ffffff").multiplyScalar(lit ? 1.55 : 0.55), [lit]);
  const front = RADIO_D / 2;
  return (
    <group position={position} rotation={rotation}>
      <Box args={[RADIO_W, RADIO_H, RADIO_D]} radius={0.032} maps={wood} bump={1.8} rim="#ffc98a" />
      {/* bezel logam */}
      <Box args={[RADIO_W - 0.035, RADIO_H - 0.04, 0.008]} position={[0, 0, front]} radius={0.003} color="#c9a26e" metalness={0.85} roughness={0.32} env="warm" />
      <Box args={[RADIO_W - 0.052, RADIO_H - 0.058, 0.01]} position={[0, 0, front + 0.002]} maps={panel} />
      {/* kisi speaker */}
      {Array.from({ length: 7 }, (_, i) => (
        <Box key={i} args={[0.16, 0.012, 0.012]} position={[-0.105, 0.075 - i * 0.025, front + 0.011]} radius={0.005} color="#d0a87e" metalness={0.35} roughness={0.45} env="warm" ink={0.6} />
      ))}
      {/* jendela dial */}
      <Box args={[0.17, 0.125, 0.016]} position={[0.1, 0.032, front + 0.006]} radius={0.006} color="#d8dde4" metalness={0.9} roughness={0.25} env="warm" />
      <mesh position={[0.1, 0.032, front + 0.0155]}>
        <planeGeometry args={[0.148, 0.104]} />
        <meshBasicMaterial map={dial} color={dialHdr} toneMapped={false} />
      </mesh>
      <mesh position={[0.1 + needle, 0.02, front + 0.0175]}>
        <planeGeometry args={[0.005, 0.064]} />
        <meshBasicMaterial color="#d92b24" toneMapped={false} />
      </mesh>
      {lit && (
        <>
          <Glow position={[0.1, 0.035, front + 0.05]} size={0.34} color="#ffb24a" opacity={0.42 * glow} />
          <pointLight position={[0.1, 0.05, front + 0.14]} color="#ffa53c" intensity={0.55 * glow} distance={1.6} decay={2} />
        </>
      )}
      {/* kenop */}
      {[0.062, 0.138].map((x) => (
        <group key={x} position={[x, -0.075, front + 0.018]} rotation={[Math.PI / 2, 0, 0]}>
          <Cyl r={0.025} h={0.028} color="#ead6b4" metalness={0.6} roughness={0.3} env="warm" rim="#fff0d0" />
          <Box args={[0.004, 0.004, 0.022]} position={[0, 0.016, -0.008]} color="#3a2116" ink={0} />
        </group>
      ))}
      {/* gagang & antena */}
      <mesh position={[0, RADIO_H / 2, 0]} scale={[1.6, 0.75, 1]} castShadow>
        <torusGeometry args={[0.09, 0.013, 12, 32, Math.PI]} />
        <Pbr maps={panel} rim="#ffc98a" />
      </mesh>
      <Cyl r={0.0055} h={0.27} position={[RADIO_W / 2 + 0.028, RADIO_H / 2 + 0.085, -0.02]} rotation={[0, 0, -0.55]} color="#dfe6ee" metalness={0.95} roughness={0.18} env="day" />
      <mesh position={[RADIO_W / 2 + 0.098, RADIO_H / 2 + 0.199, -0.02]} castShadow>
        <sphereGeometry args={[0.012, 12, 10]} />
        <Pbr color="#dfe6ee" metalness={0.9} roughness={0.2} env="day" />
      </mesh>
      {/* colokan daya samping: kosong */}
      <mesh position={[RADIO_W / 2 + 0.001, -0.08, 0]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.012, 16]} />
        <meshBasicMaterial color="#120a0a" />
      </mesh>
      {[-0.17, 0.17].map((x) => (
        <Box key={x} args={[0.05, 0.022, 0.1]} position={[x, -RADIO_H / 2 - 0.009, 0]} color="#241812" />
      ))}
    </group>
  );
};

// ------------------------------------------------------------- baterai berkarat

function batteryLabel(): THREE.CanvasTexture {
  return canvasTex(512, 256, (ctx) => {
    ctx.fillStyle = "#3f5874";
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#d9a441";
    ctx.fillRect(0, 0, 90, 256);
    ctx.fillStyle = "#eef2f8";
    ctx.font = "900 52px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (let k = 0; k < 2; k++) ctx.fillText("AA · 1,5V", 300, 80 + k * 128);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(150,82,40,${0.2 + hash(i) * 0.5})`;
      ctx.beginPath();
      ctx.arc(330 + hash(i + 2) * 200, hash(i + 5) * 256, 3 + hash(i + 9) * 16, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Kerak korosi: gumpalan kecil putih-kehijauan & karat */
export const Corrosion: React.FC<{ position: V3; spread: number; seed: number; count?: number }> = ({
  position,
  spread,
  seed,
  count = 46,
}) => {
  const place = useMemo(
    () => (r: (k: number) => number) => ({
      p: [
        position[0] + (r(1) - 0.5) * spread,
        position[1] + (r(2) - 0.5) * spread * 1.1,
        position[2] + r(3) * spread * 0.45,
      ] as V3,
      r: [r(4) * 3, r(5) * 3, 0] as V3,
      s: [0.5 + r(6), 0.5 + r(7), 0.5 + r(8) * 0.6] as V3,
    }),
    [position, spread]
  );
  return (
    <Scatter count={count} seed={seed} place={place} colors={["#dce8d2", "#a9c4a2", "#b4602c", "#7a3a1e", "#cf7c34"]}>
      <dodecahedronGeometry args={[spread * 0.085, 0]} />
      <meshStandardMaterial roughness={0.92} flatShading />
    </Scatter>
  );
};

export const Battery: React.FC<{ position: V3; flip?: boolean; length?: number; radius?: number }> = ({
  position,
  flip = false,
  length = 0.2,
  radius = 0.033,
}) => {
  const label = useMemo(batteryLabel, []);
  const rust = rustMaps("#b9bfc6", 0.75, 21);
  const s = flip ? -1 : 1;
  return (
    <group position={position}>
      <group scale={[s, 1, 1]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, length, 28, 1, true]} />
          <meshStandardMaterial map={label} roughness={0.46} metalness={0.22} envMap={envTexture("warm")} envMapIntensity={0.3} />
          <Edges threshold={40} color={INK_COLOR} lineWidth={1} />
        </mesh>
        {[-1, 1].map((e) => (
          <mesh key={e} position={[(e * length) / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[radius * 0.99, radius * 0.99, 0.008, 28]} />
            <Pbr maps={rust} metalness={0.55} env="warm" envIntensity={0.45} bump={3} />
          </mesh>
        ))}
        <Cyl r={radius * 0.34} h={0.018} position={[length / 2 + 0.011, 0, 0]} rotation={[0, 0, Math.PI / 2]} maps={rust} metalness={0.6} env="warm" envIntensity={0.45} />
      </group>
      <Corrosion position={[(s * length) / 2, 0, radius * 0.45]} spread={radius * 1.7} seed={flip ? 31 : 17} />
    </group>
  );
};

// ------------------------------------------------------------- bel peron

export const StationBell: React.FC<{ position: V3; swing?: number; size?: number }> = ({ position, swing = 0, size = 1 }) => {
  const profile = useMemo(
    () =>
      [
        [0.002, 0.2], [0.05, 0.196], [0.082, 0.17], [0.092, 0.11], [0.098, 0.04], [0.118, -0.02], [0.156, -0.058], [0.162, -0.072],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    []
  );
  const patina = rustMaps("#c8942f", 0.22, 41);
  return (
    <group position={position} scale={size}>
      <Box args={[0.05, 0.05, 0.08]} position={[0, 0.02, 0]} color="#3a4356" metalness={0.7} roughness={0.35} env="night" />
      <group rotation={[0, 0, swing]}>
        <group position={[0, -0.21, 0]}>
          <mesh castShadow receiveShadow>
            <latheGeometry args={[profile, 40]} />
            <Pbr maps={patina} metalness={0.82} env="warm" envIntensity={1.3} rim="#ffe2a0" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.072, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.158, 0.011, 10, 44]} />
            <Pbr color="#e6b752" metalness={0.9} roughness={0.22} env="warm" />
          </mesh>
          <mesh position={[-swing * 0.14, -0.092, 0]} castShadow>
            <sphereGeometry args={[0.03, 16, 12]} />
            <Pbr color="#6e4a28" metalness={0.75} roughness={0.35} env="warm" />
          </mesh>
          <Cyl r={0.022} h={0.035} position={[0, 0.205, 0]} color="#8a5a34" metalness={0.8} roughness={0.3} env="warm" />
        </group>
      </group>
    </group>
  );
};

/** Daun gugur + sampah kecil + baut di lantai */
export const Litter: React.FC<{ seed: number; x: [number, number]; z: [number, number]; y?: number; leaves?: number; bits?: number }> = ({
  seed,
  x,
  z,
  y = 0.006,
  leaves = 34,
  bits = 40,
}) => {
  const leafShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -0.05);
    s.quadraticCurveTo(0.034, -0.012, 0, 0.05);
    s.quadraticCurveTo(-0.034, -0.012, 0, -0.05);
    return s;
  }, []);
  const leafPlace = useMemo(
    () => (r: (k: number) => number) => ({
      p: [x[0] + r(1) * (x[1] - x[0]), y + r(2) * 0.006, z[0] + r(3) * (z[1] - z[0])] as V3,
      r: [-Math.PI / 2 + (r(4) - 0.5) * 0.35, (r(5) - 0.5) * 0.3, r(6) * 6.28] as V3,
      s: [0.7 + r(7) * 0.8, 0.7 + r(8) * 0.8, 1] as V3,
    }),
    [x, z, y]
  );
  const bitPlace = useMemo(
    () => (r: (k: number) => number) => ({
      p: [x[0] + r(9) * (x[1] - x[0]), y + 0.004, z[0] + r(10) * (z[1] - z[0])] as V3,
      r: [r(11), r(12) * 6, r(13)] as V3,
      s: [0.6 + r(14), 0.4 + r(15) * 0.5, 0.6 + r(16)] as V3,
    }),
    [x, z, y]
  );
  return (
    <group>
      <Scatter count={leaves} seed={seed} place={leafPlace} cast={false} colors={["#8a5a2a", "#a9742e", "#6b5a34", "#7c3f24"]}>
        <shapeGeometry args={[leafShape]} />
        <meshStandardMaterial roughness={0.86} side={THREE.DoubleSide} />
      </Scatter>
      <Scatter count={bits} seed={seed + 5} place={bitPlace} colors={["#4a3a34", "#8d8478", "#c9bca4", "#5c4a40"]}>
        <dodecahedronGeometry args={[0.014, 0]} />
        <meshStandardMaterial roughness={0.9} flatShading />
      </Scatter>
    </group>
  );
};

/** Gedung/rumah jauh dengan jendela kecil; kabut melunakkannya */
export const Skyline: React.FC<{ z: number; baseY: number; color: string; windows?: string; seed?: number; width?: number }> = ({
  z,
  baseY,
  color,
  windows = "#ffcf75",
  seed = 3,
  width = 9,
}) => (
  <group>
    {Array.from({ length: 13 }, (_, i) => {
      const w = 0.45 + hash(seed + i) * 0.55;
      const h = 0.6 + hash(seed + i + 20) * 1.3;
      const x = -width / 2 + (i * width) / 12 + (hash(seed + i + 40) - 0.5) * 0.3;
      const roof = i % 3 === 0;
      return (
        <group key={i} position={[x, baseY, z - hash(seed + i + 60) * 0.8]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, 0.2]} />
            <meshStandardMaterial color={color} roughness={0.95} />
          </mesh>
          {roof && (
            <mesh position={[0, h + 0.12, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[w * 0.72, 0.28, 4]} />
              <meshStandardMaterial color={color} roughness={0.95} />
            </mesh>
          )}
          {Array.from({ length: 4 }, (_, k) =>
            hash(seed + i * 5 + k) > 0.45 ? (
              <mesh key={k} position={[(k % 2 ? 0.2 : -0.2) * w, h * (0.35 + Math.floor(k / 2) * 0.33), 0.105]}>
                <planeGeometry args={[0.09, 0.12]} />
                <Emissive color={windows} power={1.5} />
              </mesh>
            ) : null
          )}
        </group>
      );
    })}
  </group>
);

/** Dinding belakang generik ber-plester + lantai untuk panggung kecil */
export const Backdrop: React.FC<{ color: string; z: number; y?: number }> = ({ color, z, y = 1.5 }) => (
  <mesh position={[0, y, z]} receiveShadow>
    <planeGeometry args={[7, 5]} />
    <Pbr maps={plasterMaps(color, 51, [3, 2])} />
  </mesh>
);

export const Shadow: React.FC<{ position: V3; size: [number, number]; opacity?: number }> = ({ position, size, opacity = 0.62 }) => (
  <ContactAO position={position} size={size} opacity={opacity} />
);
