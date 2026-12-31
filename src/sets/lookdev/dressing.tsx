/**
 * Set dressing 3 lapis (rules/10 §3), aktif bila setOptions.dressing === "rich".
 * Foreground framing gelap, midground mikro-properti, latar arsitektur berkabut.
 * Aset bersifat akumulatif: episode berikutnya menambah, bukan mengurangi.
 */
import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softBokehTexture, puddleMaskTexture } from "../cartoonTextures";
import { Glow } from "../cartoonPrimitives";
import { ContactAO, PuddleReflector } from "../dioramaLighting";
import { Box, Cable, canvasTex, Card, Cyl, Emissive, hash, Litter, Scatter, Skyline, type V3 } from "./props";
import { fabricMaps, gravelMaps, paperMaps, peeledPaintMaps, rustMaps, woodMaps } from "./textures";

const poster = (title: string, sub: string, bg: string) =>
  canvasTex(256, 340, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 340);
    ctx.fillStyle = "#3a2a1c";
    ctx.textAlign = "center";
    ctx.font = "900 46px system-ui, sans-serif";
    ctx.fillText(title, 128, 70);
    ctx.font = "700 24px system-ui, sans-serif";
    ctx.fillText(sub, 128, 112);
    for (let i = 0; i < 7; i++) ctx.fillRect(36, 144 + i * 24, 184 - (i % 3) * 34, 6);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = `rgba(235,226,205,${0.15 + hash(i) * 0.35})`;
      ctx.beginPath();
      ctx.arc(hash(i + 3) * 256, hash(i + 7) * 340, 3 + hash(i + 11) * 15, 0, Math.PI * 2);
      ctx.fill();
    }
  });

/** debu / kabut tipis yang melayang pelan */
const Drift: React.FC<{ count: number; center: V3; spread: V3; color: string; size: number; opacity: number }> = ({
  count,
  center,
  spread,
  color,
  size,
  opacity,
}) => {
  const frame = useCurrentFrame();
  const map = softBokehTexture(color);
  return (
    <group>
      {Array.from({ length: count }, (_, i) => (
        <mesh
          key={i}
          position={[
            center[0] + (hash(i + 1) - 0.5) * spread[0] + Math.sin(frame / 60 + i) * 0.08,
            center[1] + (((hash(i + 2) + frame * 0.0009 * (0.5 + hash(i + 4))) % 1) - 0.5) * spread[1],
            center[2] + (hash(i + 3) - 0.5) * spread[2],
          ]}
        >
          <planeGeometry args={[size * (0.6 + hash(i + 5)), size * (0.6 + hash(i + 5))]} />
          <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * Papan JALUR 3 menyala: lapisan aditif dari tekstur papan (huruf putih ikut bloom,
 * latar gelap nyaris tak berubah) + dua lampu sorot leher angsa di atas papan.
 * Dipasang di dalam group papan; `power` 0 = listrik padam.
 */
export const SignLamp: React.FC<{
  map: THREE.Texture;
  w: number;
  h: number;
  z: number;
  power?: number;
  lamps?: boolean;
  /** 0 untuk papan yang sudah diterangi penuh (makro), supaya huruf tidak meluber */
  backlit?: number;
}> = ({
  map,
  w,
  h,
  z,
  power = 1,
  lamps = true,
  backlit = 0.12,
}) => {
  const on = power > 0.05;
  return (
    <group>
      {on && backlit > 0 && (
        <mesh position={[0, 0, z]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={map} color={[backlit * power, backlit * power, backlit * power]} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {lamps &&
        [-0.26, 0.26].map((k) => (
          <group key={k} position={[k * w, h / 2 - 0.012, z]}>
            <Box args={[0.014, 0.014, 0.16]} position={[0, 0.055, 0.05]} color="#2c333f" metalness={0.7} roughness={0.35} />
            <Box args={[0.105, 0.04, 0.07]} position={[0, 0.045, 0.13]} radius={0.012} color="#2c333f" metalness={0.7} roughness={0.35} />
            <mesh position={[0, 0.018, 0.13]}>
              <sphereGeometry args={[0.022, 14, 10]} />
              {on ? <Emissive color="#ffdc9a" power={1.8 * power} /> : <meshStandardMaterial color="#4a5060" roughness={0.3} />}
            </mesh>
            {on && <Glow position={[0, -0.02, 0.15]} size={[0.3, 0.24]} color="#ffd48a" opacity={0.18 * power} />}
          </group>
        ))}
      {on && <pointLight position={[0, h / 2 + 0.04, z + 0.22]} color="#ffd9a0" intensity={0.12 * power} distance={1.5} decay={1} />}
    </group>
  );
};

export const BridgeDressing: React.FC<{ overcast: boolean; old: boolean }> = ({ overcast, old }) => {
  const rail = rustMaps("#77819a", 0.55, 201);
  const sleeper = woodMaps("#5a4640", 202, [1, 0.3], overcast ? 0.4 : 0.8);
  const ballast = gravelMaps(overcast ? "#8d8a84" : "#454a60", 203);
  const box = peeledPaintMaps(old ? "#5c6e7c" : "#4a6a58", "#5a4a40", 0.66, 204);
  const trunk = woodMaps("#3a2a22", 205);
  const notice = useMemo(() => poster("JADWAL", "Jalur 3 · Kereta Malam", "#e3d7b6"), []);
  const ad = useMemo(() => poster("TEH BUKIT", "hangat sejak dulu", "#d7b98a"), []);
  const puddles = useMemo(() => puddleMaskTexture(206), []);
  const far = overcast ? "#7c858c" : old ? "#0f1834" : "#1c2448";
  const gravelPlace = useMemo(
    () => (r: (k: number) => number) => ({
      p: [(r(1) - 0.5) * 7, -0.13 + r(2) * 0.04, -3.6 + (r(3) - 0.5) * 1.0] as V3,
      r: [r(4) * 3, r(5) * 3, r(6) * 3] as V3,
      s: [0.6 + r(7), 0.5 + r(8) * 0.7, 0.6 + r(9)] as V3,
    }),
    []
  );
  const boltPlace = useMemo(
    () => (r: (k: number) => number) => ({
      p: [-1.9 + r(1) * 3.8, 0.0, -1.95 + Math.floor(r(2) * 11) * 0.4] as V3,
    }),
    []
  );
  return (
    <group>
      {/* punggung bukit: tegakan pohon + pita kabut supaya gunung tidak jadi segitiga polos */}
      {[
        { z: -9.6, y: 0.55, color: overcast ? "#5f6e6a" : old ? "#0b1128" : "#101c3c", seed: 231 },
        { z: -8.1, y: -0.05, color: overcast ? "#48584f" : old ? "#080d20" : "#0b1430", seed: 232 },
      ].map((layer) => (
        <Scatter
          key={layer.seed}
          count={150}
          seed={layer.seed}
          cast={false}
          place={(r) => {
            const x = (r(1) - 0.5) * 11;
            const ridge = layer.y + Math.sin(x * 0.9 + layer.seed) * 0.28 + Math.sin(x * 2.3) * 0.12;
            return { p: [x, ridge + (r(2) - 0.7) * 0.5, layer.z + r(3) * 0.2], s: [0.6 + r(4) * 0.8, 0.6 + r(5) * 1.1, 0.6] };
          }}
        >
          <coneGeometry args={[0.13, 0.42, 6]} />
          <meshStandardMaterial color={layer.color} roughness={0.95} flatShading />
        </Scatter>
      ))}
      <Drift count={22} center={[0, 0.75, -8.8]} spread={[11, 1.3, 0.6]} color={overcast ? "#c9d1d8" : "#4a5c94"} size={2.1} opacity={0.34} />

      {/* latar: perumahan jauh, tiang listrik, kabel */}
      <Skyline z={-7.4} baseY={-0.9} color={far} windows={overcast ? "#e8d8a8" : "#ffcf75"} seed={207} width={10} />
      {[-2.3, 2.1].map((x) => (
        <group key={x} position={[x, 0, -6.2]}>
          <Cyl r={0.05} r2={0.07} h={5} position={[0, 1.6, 0]} maps={trunk} />
          {[3.6, 3.85].map((y) => (
            <Box key={y} args={[0.66, 0.05, 0.05]} position={[0, y, 0]} maps={trunk} />
          ))}
        </group>
      ))}
      {[3.62, 3.88].map((y) => (
        <Cable key={y} points={[[-2.6, y, -6.2], [-0.1, y - 0.3, -6.2], [2.4, y, -6.2]]} radius={0.008} />
      ))}
      <Drift count={14} center={[0, 1.1, -5.2]} spread={[7, 2, 2]} color={overcast ? "#e8ecee" : "#6a7cb0"} size={1.5} opacity={0.2} />

      {/* lintasan di balik pagar: ballast, bantalan, rel */}
      <Scatter count={520} seed={208} place={gravelPlace} cast={false}>
        <dodecahedronGeometry args={[0.04, 0]} />
        <meshStandardMaterial map={ballast.map} roughness={0.85} flatShading />
      </Scatter>
      {Array.from({ length: 17 }, (_, i) => (
        <Box key={i} args={[0.14, 0.05, 0.9]} position={[-3.2 + i * 0.4, -0.1, -3.6]} maps={sleeper} bump={3} ink={0.6} />
      ))}
      {[-3.3, -3.9].map((z) => (
        <Box key={z} args={[7, 0.055, 0.045]} position={[0, -0.05, z]} maps={rail} metalness={0.85} env={overcast ? "day" : "night"} ink={0.6} />
      ))}

      {/* midground: utilitas, pipa, poster, jadwal, kabel, pot, botol */}
      <Box args={[0.19, 0.28, 0.1]} position={[-1.53, 1.32, -2.24]} radius={0.015} maps={box} metalness={0.4} env="day" />
      <Box args={[0.03, 0.03, 0.012]} position={[-1.49, 1.34, -2.18]} color="#c9ced6" metalness={0.8} env="day" />
      <Cyl r={0.022} h={3.4} position={[-1.69, 1.7, -2.28]} maps={rail} metalness={0.7} env="day" />
      <Cable points={[[-1.53, 1.46, -2.22], [-1.56, 2.3, -2.22], [-1.1, 3.28, -2.2], [-0.2, 3.44, -2.2]]} radius={0.007} />
      <Cable points={[[-1.53, 1.18, -2.22], [-1.2, 0.86, -2.3], [-0.9, 1.0, -2.4], [-0.5, 1.02, -2.4]]} radius={0.006} />
      <Cable points={[[1.6, 3.3, -2.28], [1.2, 2.9, -2.26], [0.7, 3.2, -2.22]]} radius={0.007} />
      <Card map={notice} size={[0.26, 0.345]} position={[1.6, 1.78, -2.275]} rotation={[0, 0, -0.04]} bumpMap={paperMaps("#e3d7b6", 209).bumpMap} />
      <Card map={ad} size={[0.24, 0.32]} position={[-1.6, 2.0, -2.275]} rotation={[0, 0, 0.06]} bumpMap={paperMaps("#d7b98a", 210).bumpMap} />
      {[[1.62, -1.7], [-1.68, -1.62]].map(([x, z]) => (
        <group key={x} position={[x, 0, z]}>
          <Cyl r={0.09} r2={0.065} h={0.15} position={[0, 0.075, 0]} maps={rustMaps("#a86a4a", 0.3, 211)} />
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[(hash(i + x) - 0.5) * 0.13, 0.19 + hash(i + 3) * 0.09, (hash(i + 7) - 0.5) * 0.1]} rotation={[0, 0, (hash(i + 9) - 0.5) * 1.3]} castShadow>
              <coneGeometry args={[0.018, 0.14, 4]} />
              <meshStandardMaterial color={old ? "#5a6a3a" : "#4f7a44"} roughness={0.8} flatShading />
            </mesh>
          ))}
          <ContactAO position={[0, 0.012, 0]} size={[0.28, 0.24]} />
        </group>
      ))}
      <group position={[0.62, 0.035, -1.82]} rotation={[0, 0.5, Math.PI / 2]}>
        <Cyl r={0.032} h={0.17} color="#5a8a78" metalness={0.3} roughness={0.1} env="day" rim="#e6fff4" />
        <Cyl r={0.012} h={0.05} position={[0, 0.11, 0]} color="#5a8a78" metalness={0.3} roughness={0.1} env="day" />
      </group>
      <Box args={[0.19, 0.13, 0.012]} position={[-0.66, 1.28, -2.2]} maps={rail} metalness={0.6} env="day" />
      <Litter seed={212} x={[-1.9, 1.9]} z={[-1.9, 2.3]} leaves={old ? 46 : 22} bits={60} />
      <Scatter count={90} seed={213} place={boltPlace} cast={false}>
        <cylinderGeometry args={[0.013, 0.013, 0.007, 8]} />
        <meshStandardMaterial color="#7a5044" metalness={0.75} roughness={0.4} />
      </Scatter>
      {overcast && <PuddleReflector position={[0.1, -0.003, 0.5]} size={[3.6, 3.4]} mask={puddles} strength={0.34} />}

      {/* foreground: ranting berdaun & kabel gelap di tepi atas */}
      <group position={[-0.94, 2.66, 1.9]}>
        <Cable points={[[-0.3, 0.2, 0], [0.04, 0.06, 0], [0.34, 0.02, 0]]} radius={0.012} color="#171014" />
        {Array.from({ length: 16 }, (_, i) => (
          <mesh key={i} position={[-0.22 + i * 0.033, 0.11 - i * 0.008 - hash(i + 21) * 0.09, (hash(i + 23) - 0.5) * 0.08]} rotation={[0, 0, hash(i + 25) * 3 - 1.5]} scale={[0.5, 1, 1]}>
            <circleGeometry args={[0.046 + hash(i + 27) * 0.02, 7]} />
            <meshStandardMaterial color="#1d2418" roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <Cable points={[[-1.6, 3.02, 1.2], [0, 2.86, 1.2], [1.6, 3.06, 1.2]]} radius={0.008} color="#171014" />
    </group>
  );
};

export const RoomDressing: React.FC<{ night: boolean; dust?: boolean }> = ({ night, dust = true }) => {
  const wood = woodMaps(night ? "#6a4030" : "#9a6840", 221);
  const bag = fabricMaps(night ? "#33405a" : "#4a6a8a", 222);
  const mat = fabricMaps("#8a4a3a", 223, [5, 3]);
  const photo = useMemo(() => poster("BUKIT", "kenangan", "#cdbf98"), []);
  const notes = ["#ffd86a", "#9fd8c8", "#ffb0a0"];
  return (
    <group>
      {/* rak dinding di atas meja */}
      <Box args={[0.62, 0.035, 0.19]} position={[1.3, 1.62, -2.19]} maps={wood} bump={2} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Box key={i} args={[0.042, 0.19 - (i % 3) * 0.025, 0.14]} position={[1.08 + i * 0.05, 1.735 - (i % 3) * 0.012, -2.19]} rotation={[0, 0, i === 4 ? 0.22 : 0]} maps={paperMaps(["#3f6c9e", "#b5362f", "#d9a441", "#3f7466", "#7a5a76"][i], 224)} />
      ))}
      <Cyl r={0.055} h={0.13} position={[1.47, 1.7, -2.18]} color="#cfe4e8" metalness={0.45} roughness={0.08} env="warm" rim="#ffffff" />
      {/* catatan tempel & foto */}
      {notes.map((c, i) => (
        <group key={c} position={[0.68 + i * 0.14, 1.52 - (i % 2) * 0.09, -2.287]} rotation={[0, 0, (i - 1) * 0.12]}>
          <Box args={[0.1, 0.1, 0.004]} color={c} roughness={0.85} ink={0.5} />
          {[0.018, -0.008].map((y) => (
            <Box key={y} args={[0.064, 0.007, 0.002]} position={[0, y, 0.004]} color="#5a4636" ink={0} />
          ))}
        </group>
      ))}
      <Box args={[0.25, 0.32, 0.02]} position={[-0.98, 2.86, -2.27]} maps={wood} />
      <Card map={photo} size={[0.21, 0.28]} position={[-0.98, 2.86, -2.255]} />
      {/* kabel lampu & saklar ke meja */}
      <Cable points={[[-0.5, 1.5, -2.265], [-0.52, 2.5, -2.265], [-0.2, 3.45, -2.2], [0.02, 3.52, -1.4], [0.02, 3.5, -0.86]]} radius={0.007} />
      <Cable points={[[-0.5, 0.26, -2.24], [-0.2, 0.05, -2.14], [0.2, 0.02, -2.02], [0.5, 0.02, -2.1], [0.62, 0.3, -2.24]]} radius={0.007} />
      {/* barang di meja */}
      <group position={[1.33, 0.8, -1.6]}>
        <Cyl r={0.034} h={0.19} position={[0, 0.095, 0]} color="#4a8a68" metalness={0.3} roughness={0.08} env="warm" rim="#e6fff0" />
        <Cyl r={0.012} h={0.06} position={[0, 0.215, 0]} color="#4a8a68" metalness={0.3} roughness={0.08} env="warm" />
      </group>
      {[[0.58, -1.55, 0.3], [0.7, -1.57, -0.25]].map(([x, z, r]) => (
        <Box key={x} args={[0.15, 0.003, 0.11]} position={[x, 0.803, z]} rotation={[0, r, 0]} maps={paperMaps("#efe7d2", 225)} ink={0.5} />
      ))}
      <Box args={[0.15, 0.012, 0.012]} position={[0.66, 0.808, -1.52]} rotation={[0, 0.7, 0]} color="#c4442f" ink={0.5} />
      {/* lantai: tas, tumpukan buku, sandal, keset */}
      <group position={[1.3, 0, -1.15]} rotation={[0, -0.4, 0]}>
        <Box args={[0.3, 0.36, 0.18]} position={[0, 0.19, 0]} radius={0.07} maps={bag} bump={2.5} />
        <Box args={[0.22, 0.14, 0.04]} position={[0, 0.13, 0.11]} radius={0.015} maps={bag} />
        <ContactAO position={[0, 0.012, 0]} size={[0.46, 0.34]} />
      </group>
      {[0, 1, 2, 3, 4].map((i) => (
        <Box key={i} args={[0.24 - (i % 2) * 0.03, 0.038, 0.17]} position={[0.36, 0.022 + i * 0.04, -1.62]} rotation={[0, (hash(i) - 0.5) * 0.6, 0]} maps={paperMaps(["#7a2e26", "#efe4d0", "#3f6c9e", "#c9a24e", "#3f7466"][i], 226)} />
      ))}
      <ContactAO position={[0.36, 0.012, -1.62]} size={[0.38, 0.28]} />
      {[-0.82, -0.68].map((x, i) => (
        <Box key={x} args={[0.1, 0.028, 0.22]} position={[x, 0.016, -1.52 - i * 0.05]} rotation={[0, 0.2 - i * 0.3, 0]} radius={0.013} color="#3a5a7a" roughness={0.6} />
      ))}
      <Box args={[0.62, 0.012, 0.36]} position={[-0.98, 0.004, -1.9]} maps={mat} bump={3} ink={0.6} />
      <Scatter count={30} seed={227} cast={false} place={(r) => ({ p: [-1.3 + r(1) * 2.6, 0.004, -2.1 + r(2) * 2.6], r: [0, r(3) * 6, 0], s: [0.5 + r(4), 0.4, 0.5 + r(5)] })}>
        <dodecahedronGeometry args={[0.01, 0]} />
        <meshStandardMaterial color="#8a7a68" roughness={0.95} flatShading />
      </Scatter>
      {/* partikel debu pada cahaya */}
      {/* di belakang subjek makro supaya tidak pernah menempel di depan lensa */}
      {dust && (
        <Drift count={40} center={[0.1, 1.85, -1.35]} spread={[2, 1.8, 0.9]} color={night ? "#ffd9a0" : "#ffffff"} size={0.026} opacity={night ? 0.55 : 0.7} />
      )}
      {/* foreground: daun tanaman di sudut kiri bawah */}
      <group position={[-0.68, 0.12, 2.35]}>
        <Cyl r={0.11} r2={0.08} h={0.2} position={[0, 0.1, 0]} maps={rustMaps("#8a4a34", 0.3, 228)} />
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[(hash(i + 31) - 0.5) * 0.24, 0.26 + hash(i + 33) * 0.3, (hash(i + 35) - 0.5) * 0.12]} rotation={[0, 0, (hash(i + 37) - 0.5) * 1.9]} scale={[0.45, 1.5, 1]} castShadow>
            <circleGeometry args={[0.058, 9]} />
            <meshStandardMaterial color={night ? "#16281e" : "#2f5a3a"} roughness={0.75} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      {night && (
        <mesh position={[1.47, 1.75, -2.12]}>
          <sphereGeometry args={[0.012, 10, 8]} />
          <Emissive color="#ffd58a" power={2.4} />
        </mesh>
      )}
    </group>
  );
};
