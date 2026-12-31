/**
 * Panggung insert 3D (rules/10: NO FLAT CUTAWAY). Setiap cutaway adalah angle macro
 * di dalam set yang sama (kamar / jembatan) atau sub-stage Three.js kecil, sehingga
 * lampu, bayangan, AO, fog, rim, env reflection, bloom, ACES dan grain tetap aktif.
 * Kamera diatur per shot di scenes.json. Aktif bila setOptions.stage === "3d".
 */
import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Glow } from "../cartoonPrimitives";
import { puddleMaskTexture, rustedSignTexture, wallClockTexture } from "../cartoonTextures";
import { ContactAO, PuddleReflector } from "../dioramaLighting";
import { JembatanStasiunSet, FENCE_POST_X } from "../JembatanStasiunSet";
import { KamarRakaSet } from "../KamarRakaSet";
import type { SetProps } from "../types";
import { Foreground } from "../../engine/PostFx";
import {
  Battery,
  Box,
  Cable,
  canvasTex,
  Card,
  clamp01,
  Cyl,
  ease,
  Emissive,
  Hand,
  hash,
  HeroRadio,
  Litter,
  Pbr,
  Phone,
  Rain3D,
  Scatter,
  Skyline,
  StationBell,
  type V3,
} from "./props";
import {
  envTexture,
  fabricMaps,
  gravelMaps,
  paperMaps,
  peeledPaintMaps,
  plasterMaps,
  rustMaps,
  woodMaps,
  zincMaps,
} from "./textures";
import { SignLamp } from "./dressing";

type Opts = Record<string, unknown>;
const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);
type Ctx = CanvasRenderingContext2D;

const text = (ctx: Ctx, s: string, x: number, y: number, size: number, color: string, weight = 800, max?: number) => {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(s, x, y, max);
};

// ------------------------------------------------------------- set dasar

const Room: React.FC<SetProps & { extra?: Opts }> = ({ mood, durationInFrames, options, extra }) => (
  <KamarRakaSet
    mood={mood}
    durationInFrames={durationInFrames}
    options={{ ...options, radioOnDesk: false, radioOn: false, dressing: "rich", ...extra }}
  />
);

const Bridge: React.FC<SetProps & { extra?: Opts }> = ({ mood, durationInFrames, options, extra }) => (
  <JembatanStasiunSet
    mood={mood}
    durationInFrames={durationInFrames}
    options={{ era: "2026", clockTime: "15:20", dressing: "rich", ...options, ...extra }}
  />
);

/** fill lembut dari arah kamera untuk subjek makro */
const Fill: React.FC<{ position: V3; color?: string; intensity?: number }> = ({ position, color = "#fff0dc", intensity = 0.5 }) => (
  <pointLight position={position} color={color} intensity={intensity} distance={3.2} decay={2} />
);

// ------------------------------------------------------------- layar ponsel

function ribbon(ctx: Ctx, cx: number, cy: number, s: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.lineWidth = 9;
  ctx.strokeStyle = "#1b161e";
  for (const side of [-1, 1]) {
    ctx.fillStyle = "#c4704c";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(side * 60, -80, side * 170, -90, side * 160, -6);
    ctx.bezierCurveTo(side * 165, 74, side * 70, 66, 0, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#a9583a";
    ctx.beginPath();
    ctx.moveTo(side * 12, 18);
    ctx.lineTo(side * 98, 122);
    ctx.lineTo(side * 62, 112);
    ctx.lineTo(side * 40, 140);
    ctx.lineTo(0, 30);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#e2926c";
  ctx.beginPath();
  ctx.roundRect(-34, -28, 68, 56, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function wetPlanks(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = "#4a4258";
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? "#554a62" : "#40384e";
    ctx.fillRect(x, y + i * (h / 12), w, h / 12 - 5);
  }
  for (let i = 0; i < 70; i++) {
    ctx.strokeStyle = "rgba(200,220,255,0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x + hash(i) * w, y + hash(i + 9) * h, 6 + hash(i + 3) * 18, 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function statusBar(ctx: Ctx, time: string, color: string): void {
  ctx.textAlign = "left";
  ctx.fillStyle = color;
  ctx.font = "800 30px system-ui, sans-serif";
  ctx.fillText(time, 34, 56);
  ctx.textAlign = "right";
  ctx.fillText("4G ▮▮▮", 478, 56);
}

function galleryScreen(): THREE.CanvasTexture {
  return canvasTex(512, 1000, (ctx) => {
    ctx.fillStyle = "#0d0f16";
    ctx.fillRect(0, 0, 512, 1000);
    statusBar(ctx, "07:12", "#eef2f8");
    text(ctx, "26 DESEMBER 2023", 256, 140, 40, "#eef2f8", 800);
    wetPlanks(ctx, 16, 240, 480, 520);
    ribbon(ctx, 256, 470, 1.15);
    text(ctx, "Jepit pita terakota", 256, 208, 32, "#c9d2e0", 700);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i === 2 ? "#c4704c" : "#2a3040";
      ctx.fillRect(68 + i * 80, 880, 64, 64);
    }
  });
}

function articleScreen(mode: string, hot: number): THREE.CanvasTexture {
  return canvasTex(512, 1000, (ctx) => {
    ctx.fillStyle = "#f3f0e8";
    ctx.fillRect(0, 0, 512, 1000);
    statusBar(ctx, "07:12", "#1b161e");
    ctx.fillStyle = "#7a2e26";
    ctx.fillRect(0, 84, 512, 78);
    text(ctx, "WARTA KOTA · ARSIP", 256, 136, 32, "#fff6e8", 800);
    ctx.fillStyle = "#ffcf4a";
    ctx.fillRect(28, 190, 350 * hot, 50);
    ctx.textAlign = "left";
    ctx.fillStyle = "#7a2e26";
    ctx.font = "800 32px system-ui, sans-serif";
    ctx.fillText("26 DESEMBER 2023", 34, 226, 340);
    ctx.fillStyle = "#1b161e";
    ctx.font = "900 37px system-ui, sans-serif";
    ["Gangguan di Jalur Tiga —", "Malam 25 Desember —", "1 Penumpang Hilang"].forEach((l, i) => ctx.fillText(l, 34, 300 + i * 48, 446));
    const py = mode === "photo" ? 450 : 660;
    if (mode !== "photo") {
      ctx.fillStyle = "#b9b4aa";
      for (let i = 0; i < 6; i++) ctx.fillRect(34, 456 + i * 32, i % 3 === 2 ? 300 : 444, 13);
    }
    wetPlanks(ctx, 34, py, 444, 330);
    ribbon(ctx, 256, py + 155, 0.82);
    text(ctx, "Jepit pita di peron Jalur Tiga", 256, py + 376, 26, "#6b6258", 700);
  });
}

function lockScreen(time: string, hot: number, colon: boolean): THREE.CanvasTexture {
  return canvasTex(512, 1000, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 1000);
    g.addColorStop(0, "#0b1a40");
    g.addColorStop(0.55, "#1f4278");
    g.addColorStop(1, "#08102a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 1000);
    statusBar(ctx, time, "#dbe7ff");
    const [hh, mm] = time.split(":");
    ctx.fillStyle = "#f4f8ff";
    ctx.font = `900 ${156 + hot * 10}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillText(hh, 232, 330);
    ctx.textAlign = "left";
    ctx.fillText(mm, 280, 330);
    ctx.globalAlpha = colon ? 1 : 0.2;
    text(ctx, ":", 256, 316, 150, "#f4f8ff", 900);
    ctx.globalAlpha = 1;
    if (hot > 0) {
      ctx.fillStyle = `rgba(255,211,106,${hot})`;
      ctx.beginPath();
      ctx.roundRect(36, 376, 440, 72, 36);
      ctx.fill();
    }
    text(ctx, "25 DESEMBER 2026", 256, 426, 40, hot > 0.5 ? "#1b161e" : "#b8dcff", 800);
    ctx.fillStyle = "rgba(246,248,255,0.14)";
    ctx.beginPath();
    ctx.roundRect(36, 560, 440, 190, 34);
    ctx.fill();
    text(ctx, "Cuaca malam ini", 256, 630, 30, "#b8dcff", 700);
    text(ctx, "Hujan", 256, 710, 62, "#f4f8ff", 900);
  });
}

const PhoneStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const lock = o.insertType === "phone_lock";
  const hot = lock
    ? ease((frame - num(o.hotFrame, 34)) / 10)
    : ease((frame - num(o.dateFrame, 30)) / 10);
  const colon = Math.floor(frame / 15) % 2 === 0;
  const screen = useMemo(
    () =>
      lock
        ? lockScreen(String(o.time ?? "21:55"), hot, colon)
        : o.insertType === "ribbon_photo"
          ? galleryScreen()
          : articleScreen(String(o.mode ?? "article"), hot),
    [lock, o.insertType, o.mode, o.time, hot, colon]
  );
  const night = props.mood.id === "midnight_teal";
  const bob = Math.sin(frame / 17) * 0.004;
  return (
    <group>
      <Room
        {...props}
        extra={night ? { rainWindow: true, calendarDay: "25", calendarCaption: "JUMAT • MALAM", clockTime: "21:55" } : { morning: true }}
      />
      <Foreground>
        <group position={[0.02, 1.43 + bob, 1.7]} rotation={[-0.04, -0.1, 0.035]}>
          <Phone screen={screen} edge={night ? "#d4e4ff" : "#fff0da"} />
          <Hand position={[0.212, -0.2, 0]} sleeve={night ? "#3f473e" : "#3d6473"} scale={1.1} />
          <Glow position={[0, 0.05, -0.08]} size={[0.9, 1.3]} color={night ? "#4f86e8" : "#ffe2bc"} opacity={night ? 0.34 : 0.13} />
        </group>
        <Fill position={[-0.5, 1.8, 2.4]} color={night ? "#9fb8ff" : "#fff2e0"} intensity={night ? 0.45 : 0.55} />
      </Foreground>
    </group>
  );
};

// ------------------------------------------------------------- kalender diegetik

function calendarFace(year: string, hot: boolean): THREE.CanvasTexture {
  return canvasTex(256, 320, (ctx) => {
    ctx.fillStyle = "#f6ecd8";
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = hot ? "#d98a2e" : "#b5362f";
    ctx.fillRect(0, 0, 256, 80);
    text(ctx, "DESEMBER", 128, 56, 34, "#fff6e8");
    text(ctx, "25", 128, 204, 118, "#1b161e", 900);
    text(ctx, year, 128, 286, 60, hot ? "#9a5a12" : "#594836", 900);
  });
}

const DeskCalendar: React.FC<{ year: string; hot?: boolean; position: V3; rise?: number; yaw?: number }> = ({
  year,
  hot = false,
  position,
  rise = 1,
  yaw = 0,
}) => {
  const face = useMemo(() => calendarFace(year, hot), [year, hot]);
  const paper = paperMaps("#f6ecd8", 61);
  if (rise <= 0) return null;
  return (
    <group position={[position[0], position[1] + (1 - rise) * 0.09, position[2]]} rotation={[0, yaw, 0]} scale={rise}>
      <group position={[0, 0.09, 0]} rotation={[-0.16, 0, 0]}>
        <Box args={[0.138, 0.178, 0.018]} radius={0.006} maps={paper} />
        <Card map={face} size={[0.128, 0.166]} position={[0, -0.002, 0.0105]} bumpMap={paper.bumpMap} />
        {[-0.035, 0.035].map((x) => (
          <mesh key={x} position={[x, 0.09, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.014, 0.0035, 8, 20]} />
            <Pbr color="#d7dee6" metalness={0.9} roughness={0.2} env="day" />
          </mesh>
        ))}
      </group>
      <ContactAO position={[0, 0.003, 0]} size={[0.18, 0.08]} />
    </group>
  );
};

const Plaque: React.FC<{ label: string; position: V3; hot?: boolean; width?: number; scale?: number }> = ({
  label,
  position,
  hot = false,
  width = 0.34,
  scale = 1,
}) => {
  const face = useMemo(
    () =>
      canvasTex(512, 140, (ctx) => {
        ctx.fillStyle = hot ? "#ffd36a" : "#fff8e6";
        ctx.fillRect(0, 0, 512, 140);
        text(ctx, label, 256, 98, 76, hot ? "#8a1f18" : "#1b161e", 900, 490);
      }),
    [label, hot]
  );
  const wood = woodMaps("#8a5a34", 63);
  return (
    <group position={position} scale={scale}>
      <Box args={[width + 0.02, width * 0.273 + 0.02, 0.035]} radius={0.008} maps={wood} />
      <Card map={face} size={[width, width * 0.273]} position={[0, 0, 0.019]} emissive={0.2} />
      <ContactAO position={[0, -width * 0.137 - 0.008, 0]} size={[width * 1.15, 0.09]} />
    </group>
  );
};

const TABLE_Y = 1.0;

const CalendarStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const mode = String(o.mode ?? "jump");
  const hotAt = num(o.hotFrame, 30);
  const hot = frame >= hotAt;
  const wood = woodMaps("#a86c40", 65, [1, 1]);

  const arc = ease((frame - 30) / 22);
  const arcGeo = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.24, 1.19, 1.53),
          new THREE.Vector3(-0.1, 1.31, 1.56),
          new THREE.Vector3(0.08, 1.32, 1.56),
          new THREE.Vector3(0.24, 1.19, 1.53),
        ]),
        60,
        0.006,
        8
      ),
    []
  );
  arcGeo.setDrawRange(0, Math.floor(arc * (arcGeo.index?.count ?? 0)));

  const drop = ease((frame - hotAt - 6) / 22);
  const cut = ease((frame - hotAt + 10) / 10);
  const photo = useMemo(
    () =>
      ["#8a5a76", "#4a5670", "#5f7a86"].map((c, i) =>
        canvasTex(160, 200, (ctx) => {
          ctx.fillStyle = "#f6ecd8";
          ctx.fillRect(0, 0, 160, 200);
          ctx.fillStyle = c;
          ctx.fillRect(12, 12, 136, 140);
          ctx.fillStyle = "#ffd9a0";
          ctx.beginPath();
          ctx.arc(70, 66, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#332c44";
          ctx.beginPath();
          ctx.roundRect(36, 96, 90, 56, 22);
          ctx.fill();
          text(ctx, i === 1 ? "? ? ?" : "kenangan", 80, 185, 26, "#1b161e");
        })
      ),
    []
  );

  return (
    <group>
      <Room {...props} extra={{ morning: true }} />
      <Foreground>
        {/* meja baca di depan kamera */}
        <Box args={[1.0, 0.05, 0.62]} position={[0, TABLE_Y - 0.025, 1.62]} radius={0.01} maps={wood} bump={2} rim="#ffc98a" />
        {mode === "two" && (
          <>
            <DeskCalendar year="2023" position={[-0.14, TABLE_Y, 1.53]} yaw={0.16} />
            <DeskCalendar year="2025" hot={hot} position={[0.14, TABLE_Y, 1.53]} yaw={-0.16} />
            <Plaque label="2 TAHUN?" position={[0, TABLE_Y + 0.06, 1.75]} scale={0.9 + ease((frame - hotAt) / 8) * 0.1} />
          </>
        )}
        {mode === "jump" && (
          <>
            {["2023", "2024", "2025", "2026"].map((year, i) => (
              <DeskCalendar
                key={year}
                year={year}
                hot={i === 0 || (i === 3 && hot)}
                position={[-0.24 + i * 0.16, TABLE_Y, 1.53 - (i % 2) * 0.03]}
                rise={ease((frame - i * 9) / 12)}
                yaw={(1.5 - i) * 0.09}
              />
            ))}
            {arc > 0.02 && (
              <mesh geometry={arcGeo} castShadow>
                <meshStandardMaterial color="#c0342c" roughness={0.7} emissive="#c0342c" emissiveIntensity={0.25} />
              </mesh>
            )}
            <Plaque label={hot ? "2023→2026 · 3 TAHUN" : "2023 → ?"} hot={hot} width={0.44} position={[0, TABLE_Y + 0.07, 1.76]} />
          </>
        )}
        {mode === "cut" && (
          <group>
            {/* filmstrip fisik digantung pada benang */}
            <Cable points={[[-0.36, 1.4, 1.5], [0, 1.375, 1.52], [0.36, 1.4, 1.5]]} radius={0.003} color="#8a7a5c" />
            {[-0.19, 0, 0.19].map((x, i) => {
              const lost = i === 1;
              const y = 1.265 - (lost ? drop * 0.21 : 0);
              return (
                <group key={x} position={[x + (lost ? 0 : (i === 0 ? -1 : 1) * drop * 0.02), y, lost ? 1.52 + drop * 0.17 : 1.52]} rotation={[lost ? -drop * 0.5 : 0, 0, lost ? drop * 0.5 : Math.sin(frame / 20 + i) * 0.015]}>
                  <Box args={[0.182, 0.235, 0.008]} color="#17121c" roughness={0.35} metalness={0.2} env="warm" />
                  <Card map={photo[i]} size={[0.146, 0.182]} position={[0, -0.004, 0.0055]} />
                  {[-0.07, -0.025, 0.025, 0.07].map((hx) => (
                    <Box key={hx} args={[0.018, 0.012, 0.01]} position={[hx, 0.102, 0]} color="#e8dccb" ink={0} />
                  ))}
                </group>
              );
            })}
            {/* gunting */}
            <group position={[0.096, 1.45 - cut * 0.08, 1.57]} rotation={[0, 0, Math.PI]}>
              {[-1, 1].map((s) => (
                <group key={s} rotation={[0, 0, s * (0.34 - cut * 0.3)]}>
                  <Box args={[0.012, 0.14, 0.008]} position={[0, 0.06, 0]} color="#dfe6ee" metalness={0.95} roughness={0.18} env="day" />
                  <mesh position={[s * 0.018, -0.035, 0]} castShadow>
                    <torusGeometry args={[0.022, 0.006, 8, 20]} />
                    <Pbr color="#b5362f" roughness={0.4} env="warm" />
                  </mesh>
                </group>
              ))}
            </group>
            {drop > 0.4 && <Plaque label="1 TAHUN HILANG" hot width={0.44} position={[0, TABLE_Y + 0.07, 1.78]} scale={ease((drop - 0.4) / 0.6)} />}
          </group>
        )}
        <Fill position={[-0.6, 1.9, 2.4]} intensity={0.6} />
      </Foreground>
    </group>
  );
};

// ------------------------------------------------------------- radio di meja kamar

const RADIO_POS: V3 = [0.9, 0.958, -1.74];

const WallSocket: React.FC<{ ring: number }> = ({ ring }) => (
  <group position={[0.57, 1.3, -2.27]}>
    <Box args={[0.11, 0.14, 0.02]} radius={0.008} color="#ece8de" roughness={0.35} env="warm" />
    {[0.025, -0.025].map((y) => (
      <mesh key={y} position={[0, y, 0.012]}>
        <circleGeometry args={[0.012, 16]} />
        <meshBasicMaterial color="#1a141c" />
      </mesh>
    ))}
    {ring > 0 && (
      <mesh position={[0, 0, 0.02]} scale={1.5 - ring * 0.5}>
        <torusGeometry args={[0.1, 0.006, 8, 48]} />
        <Emissive color="#ffb51e" power={1.8} />
      </mesh>
    )}
  </group>
);

const PaperTag: React.FC<{ label: string; position: V3; sway: number }> = ({ label, position, sway }) => {
  const face = useMemo(
    () =>
      canvasTex(384, 192, (ctx) => {
        ctx.fillStyle = "#f2e2bc";
        ctx.fillRect(0, 0, 384, 192);
        text(ctx, label, 192, 122, 62, "#8a1f18", 900, 360);
      }),
    [label]
  );
  return (
    <group position={position} rotation={[0, 0, sway]}>
      <Box args={[0.003, 0.07, 0.003]} position={[0, -0.035, 0]} color="#3a2a1c" ink={0} />
      <Card map={face} size={[0.16, 0.08]} position={[0, -0.11, 0.004]} bumpMap={paperMaps("#f2e2bc", 67).bumpMap} sss="#c89a5a" />
    </group>
  );
};

const RadioDeskStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const night = props.mood.id === "midnight_teal";
  const igniteAt = num(o.igniteFrame, -1);
  const lit =
    igniteAt >= 0 &&
    frame >= igniteAt &&
    !(frame >= igniteAt + 3 && frame < igniteAt + 6) &&
    !(frame >= igniteAt + 9 && frame < igniteAt + 11);
  const ringAt = num(o.ringSocketAt, -1);
  const ringsAt = num(o.ringsAt, -1);
  return (
    <group>
      <Room
        {...props}
        extra={night ? { rainWindow: true, calendarDay: "25", calendarCaption: "JUMAT • MALAM", clockTime: "21:55", noDust: true } : { morning: true, noDust: true }}
      />
      <Foreground>
        <WallSocket ring={ringAt >= 0 ? ease((frame - ringAt) / 10) : 0} />
        <HeroRadio position={RADIO_POS} rotation={[0, -0.1, 0]} lit={lit} frame={frame} glow={night ? 0.3 : 1} />
        <ContactAO position={[0.9, 0.803, -1.74]} size={[0.66, 0.3]} opacity={0.85} />
        {ringsAt >= 0 &&
          frame >= ringsAt &&
          [0, 1, 2].map((i) => {
            const p = ((frame - ringsAt + i * 9) % 27) / 27;
            return (
              <mesh key={i} position={[0.78, 0.99, -1.62]} scale={0.5 + p * 1.6}>
                <torusGeometry args={[0.09, 0.0035, 8, 48]} />
                <meshBasicMaterial color={[1.25, 0.95, 0.45]} transparent opacity={(1 - p) * 0.75} depthWrite={false} toneMapped={false} />
              </mesh>
            );
          })}
        {typeof o.tag === "string" && frame >= num(o.tagFrame, 8) && (
          <PaperTag
            label={o.tag}
            position={[0.79, 1.15, -1.66]}
            sway={Math.sin(frame / 11) * 0.09 + (1 - ease((frame - num(o.tagFrame, 8)) / 10)) * 0.6}
          />
        )}
        <Fill position={[0.3, 1.45, -0.8]} color={night ? "#9fb0ff" : "#fff2e2"} intensity={night ? 0.3 : 0.45} />
      </Foreground>
    </group>
  );
};

// ------------------------------------------------------------- punggung radio, baterai, stiker

function stickerTexture(codeP: number, dateP: number): THREE.CanvasTexture {
  return canvasTex(680, 470, (ctx) => {
    ctx.fillStyle = "#e7d6aa";
    ctx.fillRect(0, 0, 680, 470);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(138,96,50,${0.07 + hash(i) * 0.16})`;
      ctx.beginPath();
      ctx.arc(hash(i + 3) * 680, hash(i + 9) * 470, 3 + hash(i + 5) * 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = "rgba(146,92,40,0.4)";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(130, 385, 74, 0.2, Math.PI * 1.75);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,196,50,0.8)";
    if (codeP > 0) ctx.fillRect(32, 152, 140 * codeP, 110);
    if (dateP > 0) ctx.fillRect(248, 152, 418 * dateP, 110);
    text(ctx, "KODE FREKUENSI", 340, 88, 42, "#7a5a32");
    ctx.fillStyle = "#7a5a32";
    ctx.fillRect(50, 110, 580, 6);
    text(ctx, "J3 / DES-23", 345, 245, 112, "#2c2018", 900, 640);
    // cap kedai teh bukit yang pudar
    ctx.save();
    ctx.translate(500, 362);
    ctx.rotate(-0.18);
    ctx.globalAlpha = 0.68;
    ctx.strokeStyle = "#9a3a2c";
    ctx.lineWidth = 8;
    for (const r of [96, 68]) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#9a3a2c";
    ctx.font = "900 21px system-ui, sans-serif";
    ctx.textAlign = "center";
    const ring = (s: string, from: number, span: number, below: boolean) =>
      [...s].forEach((ch, i) => {
        ctx.save();
        ctx.rotate(from + (span * i) / Math.max(1, s.length - 1));
        ctx.fillText(ch, 0, below ? 89 : -75);
        ctx.restore();
      });
    ring("KEDAI TEH", -1.0, 2.0, false);
    ring("BUKIT", 0.55, -1.1, true);
    ctx.beginPath();
    ctx.moveTo(-32, -8);
    ctx.lineTo(26, -8);
    ctx.quadraticCurveTo(22, 34, -3, 34);
    ctx.quadraticCurveTo(-28, 34, -32, -8);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(28, 8, 12, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "rgba(231,214,170,0.55)";
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc(410 + hash(i + 7) * 180, 270 + hash(i + 17) * 180, 4 + hash(i) * 9, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Radio tampak belakang dengan rongga baterai sungguhan (titik asal = pusat) */
const RadioRear: React.FC<{ cover: number; showCover: boolean; hot: number }> = ({ cover, showCover, hot }) => {
  const wood = woodMaps("#9a5c34", 71);
  const inner = plasterMaps("#2a1a14", 72);
  const rust = rustMaps("#aab0b8", 0.6, 73);
  return (
    <group>
      {(
        [
          [[0.52, 0.075, 0.15], [0, 0.1325, 0]],
          [[0.52, 0.075, 0.15], [0, -0.1325, 0]],
          [[0.105, 0.19, 0.15], [-0.2075, 0, 0]],
          [[0.105, 0.19, 0.15], [0.2075, 0, 0]],
        ] as [V3, V3][]
      ).map(([args, p], i) => (
        <Box key={i} args={args} position={p} radius={0.012} maps={wood} bump={2} rim="#ffc98a" />
      ))}
      <Box args={[0.33, 0.2, 0.012]} position={[0, 0, -0.064]} maps={inner} bump={2.5} ink={0} />
      {[
        [-0.232, 0.135],
        [0.232, 0.135],
        [-0.232, -0.135],
        [0.232, -0.135],
      ].map(([x, y]) => (
        <group key={`${x}${y}`} position={[x, y, 0.077]} rotation={[Math.PI / 2, 0, 0]}>
          <Cyl r={0.013} h={0.008} maps={rust} metalness={0.8} env="warm" />
          <Box args={[0.017, 0.004, 0.003]} position={[0, 0.005, 0]} color="#1b161e" ink={0} />
        </group>
      ))}
      <group position={[0, 0.15, -0.02]} scale={[1.6, 0.75, 1]}>
        <mesh castShadow>
          <torusGeometry args={[0.095, 0.014, 12, 32, Math.PI]} />
          <Pbr maps={wood} rim="#ffc98a" />
        </mesh>
      </group>
      <Battery position={[-0.012, 0.042, 0.005]} length={0.22} radius={0.034} />
      <Battery position={[0.012, -0.042, 0.005]} length={0.22} radius={0.034} flip />
      {hot > 0 &&
        [
          [0.11, 0.045],
          [-0.11, -0.04],
        ].map(([x, y]) => (
          <mesh key={x} position={[x, y, 0.06]} scale={1.5 - hot * 0.5}>
            <torusGeometry args={[0.042, 0.0028, 8, 40]} />
            <Emissive color="#ffb020" power={1.15} />
          </mesh>
        ))}
      {showCover && (
        <group position={[0, -cover * 0.2, 0.085 + cover * 0.03]} rotation={[cover * 0.45, 0, cover * 0.12]}>
          <Box args={[0.34, 0.21, 0.016]} radius={0.006} maps={wood} bump={2} />
          {[-0.05, -0.02, 0.01, 0.04].map((y) => (
            <Box key={y} args={[0.22, 0.008, 0.006]} position={[0, y, 0.01]} color="#3a2116" ink={0} />
          ))}
          <Box args={[0.08, 0.022, 0.012]} position={[0, -0.078, 0.012]} radius={0.005} color="#5f3420" />
        </group>
      )}
    </group>
  );
};

const RadioBackStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const mode = String(o.mode ?? "open");
  const held = mode === "sticker" || mode === "code" || mode === "stamp";
  const codeP = ease((frame - num(o.codeFrame, 1e9)) / 10);
  const dateP = ease((frame - num(o.dateFrame, 1e9)) / 10);
  const sticker = useMemo(() => (held ? stickerTexture(codeP, dateP) : null), [held, codeP, dateP]);
  const cover = ease((frame - num(o.openFrame, 8)) / 24);
  const hot = mode === "battery" ? ease((frame - num(o.hotFrame, 30)) / 10) : 0;
  const wood = woodMaps("#8a5334", 74);
  const paper = paperMaps("#e7d6aa", 75);
  const rise = mode === "sticker" ? ease(frame / 14) : 1;
  const stampP = mode === "stamp" ? ease((frame - num(o.hotFrame, 26)) / 10) : 0;
  return (
    <group>
      <Room {...props} extra={{ morning: true, noDust: true }} />
      <Foreground>
        {!held ? (
          <group>
            <group position={[0.9, 0.975, -1.72]}>
              <RadioRear cover={mode === "open" ? cover : 1} showCover={mode === "open"} hot={hot} />
              {mode === "open" && (
                <Hand position={[0.04, -0.08 - cover * 0.2, 0.1 + cover * 0.03]} rotation={[0, 0, -0.9]} scale={0.95} />
              )}
            </group>
            <ContactAO position={[0.9, 0.803, -1.72]} size={[0.72, 0.3]} opacity={0.85} />
            <Fill position={[0.45, 1.35, -0.9]} intensity={0.45} />
          </group>
        ) : (
          <group position={[0.9, 1.15 - (1 - rise) * 0.3, -0.75]} rotation={[-0.05, -0.05, -0.02]}>
            {/* bagian dalam tutup baterai yang dibalik */}
            <Box args={[0.46, 0.36, 0.026]} radius={0.012} maps={wood} bump={2.2} rim="#ffc98a" />
            {[-0.15, 0.15].map((x) => (
              <Box key={x} args={[0.05, 0.03, 0.02]} position={[x, -0.192, 0]} radius={0.005} maps={wood} />
            ))}
            <Card map={sticker!} size={[0.38, 0.263]} position={[0, 0.012, 0.0145]} bumpMap={paper.bumpMap} emissive={0.14} sss="#d8a45a" />
            {[
              [-0.17, 0.14, 0.4],
              [0.175, -0.11, 0.5],
            ].map(([x, y, r]) => (
              <mesh key={x} position={[x, y, 0.017]} rotation={[0, 0, r]}>
                <planeGeometry args={[0.085, 0.03]} />
                <meshStandardMaterial color="#e8d9ae" transparent opacity={0.65} roughness={0.2} />
              </mesh>
            ))}
            {stampP > 0 && (
              <mesh position={[0.091, -0.043, 0.022]} scale={1.4 - stampP * 0.4}>
                <torusGeometry args={[0.063, 0.0032, 8, 48]} />
                <Emissive color="#ffb51e" power={1.8} />
              </mesh>
            )}
            <Hand position={[0.215, -0.11, 0]} scale={1.05} />
            <Hand position={[-0.215, -0.11, 0]} side={-1} scale={1.05} />
            <Fill position={[-0.4, 0.4, 0.8]} intensity={0.45} />
          </group>
        )}
      </Foreground>
    </group>
  );
};

// ------------------------------------------------------------- lapak bekas

const Corrugated: React.FC<{
  size: [number, number];
  position: V3;
  rotation?: V3;
  waves?: number;
  depth?: number;
  color?: string;
  wet?: boolean;
  env?: "day" | "night" | "warm";
  envIntensity?: number;
}> = ({ size, position, rotation, waves = 9, depth = 0.014, color = "#ffffff", wet = true, env = "day", envIntensity = 1.1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1], waves * 10, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / size[0]) * waves * Math.PI * 2) * depth);
    g.computeVertexNormals();
    return g;
  }, [size[0], size[1], waves, depth]);
  const maps = zincMaps(81, wet);
  return (
    <mesh geometry={geo} position={position} rotation={rotation} castShadow receiveShadow>
      <Pbr maps={maps} color={color} metalness={0.72} env={env} envIntensity={envIntensity} bump={2.5} side={THREE.DoubleSide} rim="#e6eefc" />
    </mesh>
  );
};

const FleaStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const lockAt = num(o.lockFrame, 50);
  const locked = ease((frame - lockAt) / 9);
  const wood = woodMaps("#7a5234", 83);
  const cloth = fabricMaps("#6f7d5c", 84, [6, 3]);
  const ground = gravelMaps("#8a735c", 85);
  const sign = useMemo(
    () =>
      canvasTex(640, 160, (ctx) => {
        ctx.fillStyle = "#6b4a2c";
        ctx.fillRect(0, 0, 640, 160);
        text(ctx, "LAPAK BEKAS", 320, 110, 78, "#f6ecd8", 900);
      }),
    []
  );
  const tag = useMemo(
    () =>
      canvasTex(256, 128, (ctx) => {
        ctx.fillStyle = "#f2e2bc";
        ctx.fillRect(0, 0, 256, 128);
        text(ctx, "BEKAS", 128, 86, 62, "#8a1f18", 900);
      }),
    []
  );
  const clock = useMemo(() => wallClockTexture("16:05"), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <Pbr maps={ground} bump={3} />
      </mesh>
      <Skyline z={-4.5} baseY={0} color="#8d7a72" windows="#ffd98a" seed={87} width={8} />
      <Corrugated size={[3.4, 1.9]} position={[0, 0.95, -0.72]} waves={20} color="#c9c4b8" wet={false} env="warm" />
      {Array.from({ length: 9 }, (_, i) => (
        <Box
          key={i}
          args={[0.24, 0.025, 0.62]}
          position={[-0.96 + i * 0.24, 1.82, -0.42]}
          rotation={[0.35, 0, 0]}
          maps={fabricMaps(i % 2 ? "#e9dcc0" : "#a85440", 86)}
        />
      ))}
      {[-0.9, 0.9].map((x) => (
        <Box key={x} args={[0.06, 1.9, 0.06]} position={[x, 0.95, -0.62]} maps={wood} />
      ))}
      <Card map={sign} size={[0.62, 0.155]} position={[0, 1.55, -0.6]} bumpMap={woodMaps("#6b4a2c", 88).bumpMap} />
      <Cable points={[[-1, 1.74, -0.6], [-0.3, 1.66, -0.55], [0.4, 1.7, -0.55], [1, 1.78, -0.6]]} />
      {/* lampu gantung lapak */}
      <group position={[-0.34, 1.52, -0.3]}>
        <Box args={[0.006, 0.3, 0.006]} position={[0, 0.17, 0]} color="#15121a" ink={0} />
        <mesh>
          <sphereGeometry args={[0.035, 16, 12]} />
          <Emissive color="#ffd58a" power={1.7} />
        </mesh>
        <Glow position={[0, 0, 0.03]} size={0.24} color="#ffcb70" opacity={0.28} />
        <pointLight color="#ffc474" intensity={0.3} distance={2.2} decay={2} />
      </group>
      <Box args={[1.7, 0.07, 0.72]} position={[0, 0.765, 0]} maps={wood} bump={2} />
      <Box args={[1.72, 0.014, 0.74]} position={[0, 0.806, 0]} maps={cloth} bump={2.4} ink={0.8} />
      <Box args={[1.72, 0.3, 0.014]} position={[0, 0.66, 0.372]} maps={cloth} bump={2.4} />
      <Foreground>
        <HeroRadio position={[0, 0.977, 0.06]} rotation={[0, -0.12, 0]} lit={locked > 0} frame={frame} glow={0.35} />
        <ContactAO position={[0, 0.816, 0.06]} size={[0.66, 0.3]} opacity={0.85} />
        <group position={[-0.08, 1.16, 0.14]} rotation={[0, 0, 0.14 + Math.sin(frame / 13) * 0.07]}>
          <Box args={[0.003, 0.07, 0.003]} position={[0, -0.035, 0]} color="#3a2a1c" ink={0} />
          <Card map={tag} size={[0.12, 0.06]} position={[0, -0.095, 0.004]} sss="#c89a5a" />
        </group>
        {locked > 0 && (
          <group position={[0.11, 1.17 + (1 - locked) * 0.14, 0.17]} scale={locked}>
            <mesh position={[0, 0.032, 0]} castShadow>
              <torusGeometry args={[0.032, 0.009, 10, 28, Math.PI]} />
              <Pbr color="#dfe6ee" metalness={0.95} roughness={0.2} env="day" />
            </mesh>
            <Box args={[0.1, 0.075, 0.034]} position={[0, -0.006, 0]} radius={0.01} color="#ffd36a" metalness={0.85} roughness={0.25} env="warm" emissive="#c8891e" emissiveIntensity={0.55} rim="#fff0c0" />
          </group>
        )}
      </Foreground>
      {/* jam weker */}
      <group position={[-0.43, 0.93, -0.08]}>
        <Cyl r={0.11} h={0.06} rotation={[Math.PI / 2, 0, 0]} maps={rustMaps("#b5362f", 0.25, 89)} metalness={0.5} env="warm" />
        <mesh position={[0, 0, 0.032]}>
          <circleGeometry args={[0.088, 28]} />
          <meshStandardMaterial map={clock} roughness={0.15} envMap={envTexture("warm")} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.075, 0.108, 0]} castShadow>
            <sphereGeometry args={[0.04, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Pbr color="#d7dee6" metalness={0.9} roughness={0.22} env="day" />
          </mesh>
        ))}
      </group>
      {/* ceret */}
      <group position={[0.45, 0.93, -0.12]}>
        <mesh scale={[1, 0.85, 1]} castShadow>
          <sphereGeometry args={[0.12, 28, 20]} />
          <Pbr maps={rustMaps("#8aa0a8", 0.3, 90)} metalness={0.65} env="warm" bump={2} rim="#e6f0ff" />
        </mesh>
        <Cyl r={0.016} r2={0.028} h={0.14} position={[-0.13, 0.03, 0]} rotation={[0, 0, 0.9]} color="#8aa0a8" metalness={0.7} env="warm" />
        <mesh position={[0, 0.09, 0]}>
          <torusGeometry args={[0.075, 0.012, 8, 28, Math.PI]} />
          <Pbr color="#3a2a22" roughness={0.6} />
        </mesh>
      </group>
      {/* kaset, buku, botol, gelas, koin, kabel */}
      {[0, 1, 2].map((i) => (
        <Box key={i} args={[0.16, 0.026, 0.1]} position={[-0.3 + i * 0.012, 0.828 + i * 0.028, 0.23]} rotation={[0, 0.2 - i * 0.16, 0]} radius={0.004} color={["#3f6c9e", "#d9a441", "#7a5a76"][i]} roughness={0.3} env="warm" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} args={[0.2 - i * 0.014, 0.032, 0.14]} position={[0.42, 0.83 + i * 0.033, 0.2]} rotation={[0, -0.25 + i * 0.13, 0]} maps={paperMaps(["#7a2e26", "#efe4d0", "#3f7466", "#c9a24e"][i], 91)} />
      ))}
      {[[-0.66, -0.2, "#4a7a5c"], [-0.6, -0.04, "#8a5a2a"]].map(([x, z, c]) => (
        <group key={String(c)} position={[x as number, 0.91, z as number]}>
          <Cyl r={0.032} h={0.19} color={c as string} metalness={0.3} roughness={0.12} env="warm" rim="#e6fff0" />
          <Cyl r={0.012} h={0.07} position={[0, 0.125, 0]} color={c as string} metalness={0.3} roughness={0.12} env="warm" />
        </group>
      ))}
      <Cyl r={0.036} r2={0.03} h={0.09} position={[0.66, 0.86, 0.05]} color="#d4e4ec" metalness={0.4} roughness={0.08} env="day" />
      <Scatter
        count={16}
        seed={93}
        place={(r) => ({ p: [-0.6 + r(1) * 1.2, 0.817, 0.14 + r(2) * 0.2], r: [0, r(3) * 6, 0] })}
      >
        <cylinderGeometry args={[0.014, 0.014, 0.004, 14]} />
        <meshStandardMaterial color="#d9a441" metalness={0.85} roughness={0.28} envMap={envTexture("warm")} />
      </Scatter>
      <Cable points={[[0.18, 0.82, 0.18], [0.3, 0.822, 0.3], [0.22, 0.822, 0.34], [0.08, 0.82, 0.28]]} />
      <Litter seed={95} x={[-1, 1]} z={[0.45, 1.2]} leaves={22} bits={30} />
    </group>
  );
};

// ------------------------------------------------------------- tiang pagar NR 23

function scratchDecal(): { map: THREE.CanvasTexture; groove: THREE.CanvasTexture } {
  const draw = (fill: (ctx: Ctx, mark: string, y: number) => void) =>
    canvasTex(256, 512, (ctx) => {
      ctx.textAlign = "center";
      ctx.lineCap = "round";
      ctx.font = "700 156px system-ui, sans-serif";
      ["N", "R", "23"].forEach((mark, i) => fill(ctx, mark, 150 + i * 160));
    });
  return {
    map: draw((ctx, mark, y) => {
      ctx.lineWidth = 24;
      ctx.strokeStyle = "rgba(18,8,4,0.95)";
      ctx.strokeText(mark, 131, y + 4);
      ctx.lineWidth = 11;
      ctx.strokeStyle = "#b85f2c";
      ctx.strokeText(mark, 128, y);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#f2c490";
      ctx.strokeText(mark, 126, y - 3);
    }),
    groove: draw((ctx, mark, y) => {
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#ffffff";
      ctx.strokeText(mark, 128, y);
    }),
  };
}

const HeroPost: React.FC<{ x: number; hero: boolean; lit: number[]; frame: number }> = ({ x, hero, lit, frame }) => {
  const paint = peeledPaintMaps("#6e4436", "#4c3226", hero ? 0.66 : 0.7, hero ? 101 : 102, [1, 3]);
  const rust = rustMaps("#5a6478", 0.7, 103);
  const decal = useMemo(() => (hero ? scratchDecal() : null), [hero]);
  return (
    <group position={[x, 0, -2.34]}>
      <ContactAO position={[0, 0.017, 0.06]} size={[0.42, 0.3]} />
      <Box args={[0.2, 1.22, 0.14]} position={[0, 0.61, 0]} radius={0.014} maps={paint} bump={5} rim="#e8eefa" />
      <Box args={[0.26, 0.085, 0.19]} position={[0, 1.262, 0]} radius={0.016} maps={rust} metalness={0.55} env="day" bump={3} rim="#e8eefa" />
      {[0.14, 1.06].map((y) => (
        <group key={y} position={[0.062, y, 0.078]} rotation={[Math.PI / 2, 0, 0]}>
          <Cyl r={0.019} h={0.016} seg={6} maps={rust} metalness={0.7} env="day" />
        </group>
      ))}
      {hero && decal && (
        <>
          <mesh position={[-0.004, 0.72, 0.0725]} receiveShadow>
            <planeGeometry args={[0.165, 0.33]} />
            <meshStandardMaterial map={decal.map} bumpMap={decal.groove} bumpScale={-3} transparent roughness={0.45} metalness={0.3} envMap={envTexture("day")} />
          </mesh>
          {lit.map((at, i) => {
            const k = ease((frame - at) / 8);
            return k > 0 ? (
              <Glow key={i} position={[-0.004, 0.825 - i * 0.102, 0.085]} size={[0.18, 0.1]} color="#ffc46a" opacity={0.17 * k} />
            ) : null;
          })}
          {/* serpih cat menggulung */}
          {Array.from({ length: 7 }, (_, i) => (
            <mesh
              key={i}
              position={[(i % 2 ? 0.092 : -0.096) + hash(i) * 0.008, 0.28 + hash(i + 5) * 0.86, 0.072]}
              rotation={[hash(i + 2) * 0.9 - 0.45, (i % 2 ? 1 : -1) * 0.5, hash(i + 8) * 2]}
              castShadow
            >
              <circleGeometry args={[0.016 + hash(i + 9) * 0.012, 5]} />
              <meshStandardMaterial color="#8c6a54" roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
};

const FencePostStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const lit = Array.isArray(o.litAt) ? (o.litAt as number[]) : [];
  return (
    <group>
      <Bridge {...props} extra={{ thirdPost: undefined }} />
      <HeroPost x={FENCE_POST_X[0]} hero={false} lit={[]} frame={frame} />
      <HeroPost x={FENCE_POST_X[1]} hero={false} lit={[]} frame={frame} />
      <Foreground>
        <HeroPost x={FENCE_POST_X[2]} hero lit={lit} frame={frame} />
        <Fill position={[-0.3, 1.2, -1.3]} color="#fff4e4" intensity={0.5} />
      </Foreground>
    </group>
  );
};

// ------------------------------------------------------------- papan patah & seng

const DECK_Y = 0.2;

const Plank: React.FC<{ x0: number; x1: number; z: number; seed: number; splinterAt?: "left" | "right" | "both" }> = ({
  x0,
  x1,
  z,
  seed,
  splinterAt,
}) => {
  const wood = woodMaps(["#6f5a4a", "#7a6452", "#66534a"][seed % 3], 111 + (seed % 3), [1, 0.5], 0.45);
  const w = x1 - x0;
  const lift = (hash(seed) - 0.5) * 0.008;
  return (
    <group position={[0, DECK_Y - 0.03 + lift, z]}>
      <Box args={[w, 0.06, 0.19]} position={[(x0 + x1) / 2, 0, 0]} radius={0.007} maps={wood} bump={5} env="day" envIntensity={0.16} rim="#dfe8f6" />
      {[x0 + 0.06, x1 - 0.06].map((x, i) => (
        <mesh key={i} position={[x, 0.033, (i ? 1 : -1) * 0.045]}>
          <cylinderGeometry args={[0.011, 0.011, 0.006, 10]} />
          <Pbr maps={rustMaps("#8d8f96", 0.7, 112)} metalness={0.7} env="day" />
        </mesh>
      ))}
      {[
        ["right", x1, 1],
        ["left", x0, -1],
      ]
        .filter(([side]) => splinterAt === "both" || splinterAt === side)
        .map(([side, x, dir]) =>
          [0, 1].map((k) => {
            const len = 0.025 + hash(seed + k * 7 + (dir as number)) * 0.16;
            return (
              <mesh
                key={`${side}${k}`}
                position={[(x as number) + ((dir as number) * len) / 2 - (dir as number) * 0.006, -0.004 - hash(seed + k) * 0.03, -0.045 + k * 0.08 + (hash(seed + k + 9) - 0.5) * 0.04]}
                rotation={[0, (hash(seed + k + 4) - 0.5) * 0.5, -(dir as number) * Math.PI / 2 - (dir as number) * hash(seed + k * 3) * 0.45]}
                scale={[1, 1, 0.55]}
                castShadow
              >
                <coneGeometry args={[0.022 + hash(seed + k + 2) * 0.022, len, 5]} />
                <meshStandardMaterial color={k ? "#7d6450" : "#94775c"} roughness={0.9} flatShading />
              </mesh>
            );
          })
        )}
    </group>
  );
};

const BrokenPlankStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const mode = String(o.mode ?? "break");
  const soil = gravelMaps("#5a4436", 114, [3, 3]);
  const rust = rustMaps("#8d8f96", 0.75, 115);
  const slide = mode === "patch" ? ease((frame - 2) / 16) : mode === "danger" ? 1 : 0;
  const crack = mode === "danger" ? ease((frame - num(o.crackFrame, 26)) / 18) : 0;
  const pulse = 0.55 + 0.45 * Math.sin(frame / 4);
  const wetMask = useMemo(() => puddleMaskTexture(116), []);
  // lubang: batas kiri-kanan per papan (indeks papan -> [x0, x1])
  const holes: Record<number, [number, number]> = { 6: [-0.24, 0.12], 7: [-0.4, 0.34], 8: [-0.34, 0.42], 9: [-0.08, 0.2] };
  return (
    <group>
      <Bridge {...props} />
      <group position={[0.3, 0, -0.5]}>
        {Array.from({ length: 16 }, (_, i) => {
          const z = -1.5 + i * 0.2;
          const hole = holes[i];
          const joint = (hash(i + 3) - 0.5) * 1.4;
          if (hole)
            return (
              <group key={i}>
                <Plank x0={-1.6} x1={hole[0]} z={z} seed={i * 5} splinterAt="right" />
                <Plank x0={hole[1]} x1={1.6} z={z} seed={i * 5 + 1} splinterAt="left" />
              </group>
            );
          return (
            <group key={i}>
              <Plank x0={-1.6} x1={joint} z={z} seed={i * 5} />
              <Plank x0={joint + 0.012} x1={1.6} z={z} seed={i * 5 + 1} />
            </group>
          );
        })}
        {/* rongga ambles: dinding gelap, tanah turun, batu */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
          <planeGeometry args={[1.1, 0.95]} />
          <Pbr maps={soil} color="#4a3a32" bump={4} />
        </mesh>
        <Scatter count={70} seed={117} place={(r) => ({ p: [(r(1) - 0.5) * 0.85, 0.012 + r(2) * 0.02, (r(3) - 0.5) * 0.7], r: [r(4) * 3, r(5) * 3, 0], s: [0.5 + r(6), 0.4 + r(7) * 0.6, 0.5 + r(8)] })}>
          <dodecahedronGeometry args={[0.03, 0]} />
          <meshStandardMaterial color="#5c4a40" roughness={0.95} flatShading />
        </Scatter>
        <ContactAO position={[0.0, 0.016, 0]} size={[1.15, 0.85]} opacity={0.95} />
        <Foreground>
          {mode !== "break" && (
            <group position={[0.14 + (1 - slide) * 1.1, DECK_Y + 0.022, 0.04]} rotation={[0, -0.1, 0.015]}>
              <ContactAO position={[0, -0.018, 0]} size={[0.82, 0.66]} opacity={0.75} />
              <Corrugated size={[0.64, 0.52]} position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} waves={8} depth={0.014} color="#8b959e" envIntensity={0.42} />
              {[
                [-0.28, -0.22],
                [0.28, -0.22],
                [-0.28, 0.22],
                [0.28, 0.22],
                [0, -0.22],
                [0, 0.22],
              ].map(([x, z]) => (
                <mesh key={`${x}${z}`} position={[x, 0.031, z]} castShadow>
                  <sphereGeometry args={[0.018, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
                  <Pbr maps={rust} metalness={0.75} env="day" />
                </mesh>
              ))}
            </group>
          )}
          {mode === "break" &&
            [
              [0.5, -0.34, 0.7],
              [-0.55, 0.3, -0.5],
              [0.36, 0.38, 2.1],
            ].map(([x, z, r]) => (
              <group key={x} position={[x, DECK_Y + 0.012, z]} rotation={[0, r, 0]}>
                <Box args={[0.11, 0.012, 0.012]} maps={rust} metalness={0.7} env="day" />
                <Cyl r={0.018} h={0.01} position={[-0.06, 0.002, 0]} rotation={[0, 0, Math.PI / 2]} maps={rust} metalness={0.7} env="day" />
              </group>
            ))}
        </Foreground>
        {/* genangan memantul di atas papan */}
        <PuddleReflector position={[0.0, DECK_Y + 0.004, 0.62]} size={[2.4, 0.9]} mask={wetMask} strength={0.42} />
        {mode === "danger" && (
          <group>
            <mesh position={[0, DECK_Y + 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.25, 0.85, 1]}>
              <torusGeometry args={[0.46, 0.004, 8, 96]} />
              <Emissive color="#ff3a24" power={0.9 + pulse * 0.9} />
            </mesh>
            <pointLight position={[0, 0.55, 0]} color="#ff4a2c" intensity={0.5 * pulse} distance={1.8} decay={2} />
            {[
              [-0.46, 0.22, 2.5],
              [0.48, 0.16, 0.45],
              [0.12, 0.34, 1.45],
              [-0.3, -0.34, 4.1],
            ].map(([x, z, a], i) => (
              <group key={i} position={[x, DECK_Y + 0.012, z]} rotation={[0, -a, 0]}>
                {[0, 1, 2].map((k) => {
                  const p = clamp01(crack * 3 - k);
                  return p > 0 ? (
                    <mesh key={k} position={[k * 0.11 + 0.055 * p, 0, (k % 2) * 0.028]} rotation={[0, (k % 2 ? 0.3 : -0.3), 0]}>
                      <boxGeometry args={[0.12 * p, 0.003, 0.008 - k * 0.002]} />
                      <meshBasicMaterial color="#140c0c" />
                    </mesh>
                  ) : null;
                })}
              </group>
            ))}
          </group>
        )}
        <Litter seed={118} x={[-0.95, -0.52]} z={[-1.1, 1.1]} y={DECK_Y + 0.006} leaves={9} bits={20} />
        <Litter seed={119} x={[0.55, 0.95]} z={[-1.1, 1.1]} y={DECK_Y + 0.006} leaves={9} bits={20} />
        <Litter seed={120} x={[-0.5, 0.52]} z={[-1.1, -0.46]} y={DECK_Y + 0.006} leaves={6} bits={14} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------- arsip petugas

function archiveTexture(dateP: number, stormP: number, slumpP: number): THREE.CanvasTexture {
  return canvasTex(760, 1000, (ctx) => {
    ctx.fillStyle = "#e9d9ae";
    ctx.fillRect(0, 0, 760, 1000);
    for (let i = 0; i < 110; i++) {
      ctx.fillStyle = `rgba(138,96,50,${0.06 + hash(i) * 0.13})`;
      ctx.beginPath();
      ctx.arc(hash(i + 3) * 760, hash(i + 9) * 1000, 3 + hash(i + 5) * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, "CATATAN PETUGAS", 380, 110, 66, "#3a2a1c", 900);
    text(ctx, "Peron Jalur 3 · Ujung Selatan", 380, 174, 38, "#6b5640", 700);
    ctx.fillStyle = "#6b5640";
    ctx.fillRect(60, 205, 640, 7);
    const lines: [string, number, number][] = [
      ["Malam 25 Desember 2023", 300, dateP],
      ["Badai.", 405, stormP],
      ["Tanah ambles.", 510, slumpP],
      ["Listrik padam.", 615, 0],
      ["Kereta terakhir melintas.", 720, 0],
    ];
    for (const [line, y, p] of lines) {
      ctx.font = "800 54px system-ui, sans-serif";
      const w = Math.min(660, ctx.measureText(line).width);
      if (p > 0) {
        ctx.fillStyle = "rgba(255,190,50,0.75)";
        ctx.fillRect(380 - w / 2 - 10, y - 46, (w + 20) * p, 62);
      }
      text(ctx, line, 380, y, 54, "#1b161e", 800, 660);
    }
    ctx.save();
    ctx.translate(380, 870);
    ctx.rotate(-0.2);
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = "#9a3a2c";
    ctx.lineWidth = 8;
    ctx.strokeRect(-90, -44, 180, 88);
    text(ctx, "ARSIP", 0, 18, 52, "#9a3a2c", 900);
    ctx.restore();
  });
}

const CurledSheet: React.FC<{ map: THREE.Texture; size: [number, number]; curl?: number; position?: V3; rotation?: V3 }> = ({
  map,
  size,
  curl = 0.02,
  position,
  rotation,
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1], 18, 18);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / size[0];
      const v = p.getY(i) / size[1];
      p.setZ(i, curl * (u * u * 3 + Math.pow(Math.max(0, -v), 2) * 2) + Math.sin(u * 19 + v * 13) * curl * 0.08);
    }
    g.computeVertexNormals();
    return g;
  }, [size[0], size[1], curl]);
  const paper = paperMaps("#e9d9ae", 121);
  return (
    <mesh geometry={geo} position={position} rotation={rotation} castShadow receiveShadow>
      <meshStandardMaterial map={map} bumpMap={paper.bumpMap} bumpScale={2} roughness={0.92} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.12} side={THREE.DoubleSide} />
    </mesh>
  );
};

const ArchiveStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const mode = String(o.mode ?? "board");
  const sign = useMemo(() => rustedSignTexture(true, false), []);
  const dateP = ease((frame - num(o.dateFrame, 1e9)) / 10);
  const stormP = ease((frame - num(o.stormFrame, 1e9)) / 10);
  const slumpP = ease((frame - num(o.slumpFrame, 1e9)) / 10);
  const sheet = useMemo(
    () => (mode === "paper" ? archiveTexture(dateP, stormP, slumpP) : archiveTexture(0, 0, 0)),
    [mode, dateP, stormP, slumpP]
  );
  const pullAt = num(o.pullFrame, 40);
  const pull = ease((frame - pullAt) / 22);
  const reach = ease((frame - pullAt + 14) / 14);
  const rust = rustMaps("#3c5560", 0.45, 122);
  return (
    <group>
      <Bridge {...props} extra={{ hideSign: true }} />
      {mode === "board" ? (
        <Foreground>
          {[-0.34, 0.34].map((x) => (
            <Box key={x} args={[0.06, 1.55, 0.06]} position={[x, 0.775, -2.22]} maps={rust} metalness={0.6} env="day" rim="#e8eefa" />
          ))}
          <group position={[0, 1.56, -2.16]} rotation={[0, 0, -0.022]}>
            <Box args={[0.96, 0.45, 0.05]} radius={0.014} maps={rust} metalness={0.6} env="day" bump={3} rim="#e8eefa" />
            <mesh position={[0, 0, 0.027]} receiveShadow>
              <planeGeometry args={[0.9, 0.39]} />
              <meshStandardMaterial map={sign} bumpMap={rust.bumpMap} bumpScale={1.5} roughness={0.42} metalness={0.25} envMap={envTexture("day")} envMapIntensity={0.5} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.1} />
            </mesh>
            <SignLamp map={sign} w={0.9} h={0.39} z={0.029} backlit={0} />
            {[
              [-0.45, 0.19],
              [0.45, 0.19],
              [-0.45, -0.19],
              [0.45, -0.19],
            ].map(([x, y]) => (
              <mesh key={`${x}${y}`} position={[x, y, 0.035]}>
                <sphereGeometry args={[0.014, 12, 10]} />
                <Pbr color="#c9d2da" metalness={0.9} roughness={0.25} env="day" />
              </mesh>
            ))}
          </group>
          <group>
            <group position={[0.14 - pull * 0.14, 1.31 - pull * 0.17, -2.1 + pull * 0.4]} rotation={[0, 0, -0.24 + pull * 0.2]} scale={0.8 + pull * 0.35}>
              <CurledSheet map={sheet} size={[0.25, 0.33]} curl={0.012} />
              {reach > 0 && (
                <group position={[0.1 + (1 - reach) * 0.4, -0.12 - (1 - reach) * 0.35, 0.03]}>
                  <Hand position={[0, 0, 0]} sleeve="#3f473e" scale={1.15} />
                </group>
              )}
            </group>
            <Fill position={[-0.5, 1.7, -0.9]} color="#f2f4ff" intensity={0.4} />
          </group>
        </Foreground>
      ) : (
        <Foreground>
          <group position={[0, 1.28, 0.6]} rotation={[-0.08, 0.04, -0.015]}>
            <CurledSheet map={sheet} size={[0.57, 0.75]} curl={0.022} />
            <Hand position={[0.27, -0.31, 0.01]} sleeve="#3f473e" scale={1.1} />
            <Hand position={[-0.27, -0.31, 0.01]} side={-1} sleeve="#3f473e" scale={1.1} />
            <Fill position={[-0.5, 0.4, 0.9]} color="#f6f4ee" intensity={0.35} />
          </group>
        </Foreground>
      )}
    </group>
  );
};

// ------------------------------------------------------------- stasiun badai malam

const HeadlightBeam: React.FC<{ length: number; radius: number; opacity: number }> = ({ length, radius, opacity }) => {
  const fade = useMemo(
    () =>
      canvasTex(16, 128, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(1, "#000000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    []
  );
  // apex di lampu, melebar ke arah +Z lokal
  return (
    <mesh position={[0, 0, length / 2]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
      <coneGeometry args={[radius, length, 32, 1, true]} />
      <meshBasicMaterial color="#ffedbc" alphaMap={fade} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Muka lokomotif (menghadap +Z) + badan memanjang ke -Z, berdiri di atas rel y=0.14 */
const Locomotive: React.FC<{ beam: number }> = ({ beam }) => {
  const paint = peeledPaintMaps("#33456e", "#3a3a46", 0.66, 131);
  const metal = rustMaps("#6a7488", 0.4, 132);
  return (
    <group>
      <Box args={[1.42, 1.5, 4.4]} position={[0, 1.08, -2.2]} radius={0.17} maps={paint} metalness={0.45} env="night" bump={2} rim="#9dc0ff" />
      <Box args={[1.3, 0.16, 4.2]} position={[0, 1.9, -2.2]} radius={0.06} maps={metal} metalness={0.7} env="night" rim="#9dc0ff" />
      {/* kaca depan hangat */}
      {[-0.31, 0.31].map((x) => (
        <group key={x} position={[x, 1.38, 0.012]}>
          <Box args={[0.52, 0.42, 0.03]} radius={0.05} color="#141c2e" metalness={0.8} roughness={0.2} env="night" />
          <mesh position={[0, 0, 0.018]}>
            <planeGeometry args={[0.44, 0.34]} />
            <Emissive color="#ffcf7a" power={0.95} />
          </mesh>
        </group>
      ))}
      <Box args={[1.5, 0.11, 0.1]} position={[0, 0.83, 0.02]} radius={0.02} color="#a8423a" metalness={0.4} roughness={0.35} env="night" />
      <Box args={[1.52, 0.17, 0.16]} position={[0, 0.42, 0.04]} radius={0.04} maps={metal} metalness={0.75} env="night" rim="#9dc0ff" />
      {[-0.42, -0.21, 0, 0.21, 0.42].map((x) => (
        <Box key={x} args={[0.05, 0.24, 0.07]} position={[x * 1.15, 0.25, 0.09]} rotation={[-0.35, 0, x * 0.35]} maps={metal} metalness={0.7} env="night" />
      ))}
      {[-0.46, 0.46].map((x) => (
        <group key={x} position={[x, 0.64, 0.03]}>
          <Cyl r={0.13} h={0.07} rotation={[Math.PI / 2, 0, 0]} maps={metal} metalness={0.8} env="night" rim="#cfe0ff" />
          <mesh position={[0, 0, 0.04]}>
            <circleGeometry args={[0.098, 28]} />
            <Emissive color="#fff4d0" power={4.2} />
          </mesh>
          <Glow position={[0, 0, 0.08]} size={0.75} color="#fff0c0" opacity={0.75 * beam} />
          <group position={[0, 0, 0.06]}>
            <HeadlightBeam length={4.2} radius={0.7} opacity={0.3 * beam} />
          </group>
        </group>
      ))}
      <mesh position={[0, 1.74, 0.02]}>
        <circleGeometry args={[0.065, 24]} />
        <Emissive color="#fff4d0" power={3.4} />
      </mesh>
      <spotLight position={[0, 0.85, 0.3]} angle={0.55} penumbra={0.8} intensity={9 * beam} distance={14} decay={1.4} color="#ffe6b0" />
      {[-0.62, 0.62].map((x) =>
        [-0.5, -1.3, -3.0, -3.8].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.34, z]} rotation={[0, 0, Math.PI / 2]}>
            <Cyl r={0.2} h={0.09} color="#1a1a22" metalness={0.8} roughness={0.35} env="night" />
          </group>
        ))
      )}
    </group>
  );
};

/** Rangkaian gerbong tampak samping (maju ke -X) di atas rel sejajar X */
const SideTrain: React.FC = () => {
  const paint = peeledPaintMaps("#33456e", "#3a3a46", 0.66, 133);
  const metal = rustMaps("#6a7488", 0.4, 134);
  return (
    <group>
      {[0, 1, 2, 3].map((c) => (
        <group key={c} position={[c * 2.14 + 1.0, 0, 0]}>
          <Box args={[2.0, 0.94, 0.8]} position={[0, 0.92, 0]} radius={0.12} maps={paint} metalness={0.45} env="night" rim="#9dc0ff" />
          <Box args={[1.86, 0.1, 0.7]} position={[0, 1.43, 0]} radius={0.04} maps={metal} metalness={0.7} env="night" />
          {[-0.66, -0.22, 0.22, 0.66].map((x) => (
            <group key={x} position={[x, 1.05, 0.403]}>
              <Box args={[0.34, 0.38, 0.015]} radius={0.04} color="#141c2e" metalness={0.8} roughness={0.2} env="night" />
              <mesh position={[0, 0, 0.012]}>
                <planeGeometry args={[0.28, 0.31]} />
                <Emissive color="#ffd184" power={1.7} />
              </mesh>
              <Glow position={[0, 0, 0.06]} size={0.6} color="#ffc86e" opacity={0.3} />
            </group>
          ))}
          <Box args={[2.02, 0.07, 0.02]} position={[0, 0.66, 0.41]} color="#a8423a" metalness={0.4} env="night" />
          {[-0.7, -0.42, 0.42, 0.7].map((x) => (
            <group key={x} position={[x, 0.3, 0.34]} rotation={[Math.PI / 2, 0, 0]}>
              <Cyl r={0.155} h={0.08} color="#1a1a22" metalness={0.8} roughness={0.35} env="night" />
            </group>
          ))}
        </group>
      ))}
      <group position={[-0.02, 0.66, 0.24]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <circleGeometry args={[0.11, 24]} />
          <Emissive color="#fff4d0" power={4} />
        </mesh>
        <Glow position={[0, 0, 0.1]} size={0.9} color="#fff0c0" opacity={0.7} />
        <HeadlightBeam length={2.6} radius={0.55} opacity={0.24} />
        <pointLight position={[0, 0, 0.6]} color="#ffe6b0" intensity={2.6} distance={4} decay={1.6} />
      </group>
    </group>
  );
};

const PlatformLamp: React.FC<{ position: V3; on: boolean; arm: 1 | -1 }> = ({ position, on, arm }) => (
  <group position={position}>
    <Cyl r={0.035} r2={0.05} h={2.2} position={[0, 1.1, 0]} maps={rustMaps("#4a5670", 0.45, 135)} metalness={0.7} env="night" rim="#9dc0ff" />
    <Box args={[0.34, 0.035, 0.035]} position={[arm * 0.16, 2.18, 0]} color="#3a4356" metalness={0.7} env="night" />
    <Box args={[0.17, 0.08, 0.14]} position={[arm * 0.32, 2.14, 0]} radius={0.02} color="#3a4356" metalness={0.7} env="night" />
    <mesh position={[arm * 0.32, 2.07, 0]}>
      <sphereGeometry args={[0.052, 16, 12]} />
      {on ? <Emissive color="#ffd28a" power={3} /> : <meshStandardMaterial color="#3c4458" roughness={0.2} />}
    </mesh>
    {on && (
      <>
        <Glow position={[arm * 0.32, 2.07, 0.07]} size={0.85} color="#ffc474" opacity={0.6} />
        <pointLight position={[arm * 0.32, 1.95, 0.15]} color="#ffb862" intensity={2.2} distance={4.5} decay={2} />
      </>
    )}
    <ContactAO position={[0, 0.006, 0]} size={[0.3, 0.3]} />
  </group>
);

/** Rel baja + bantalan + kerikil ballast. axis "z" = menuju kamera, "x" = menyamping */
const Track: React.FC<{ axis: "x" | "z"; offset?: number }> = ({ axis, offset = 0 }) => {
  const wood = woodMaps("#3a2e34", 141, [1, 0.3], 0.9);
  const stone = gravelMaps("#4a4e62", 142, [2, 2], 0.9);
  const bed = gravelMaps("#2e3244", 143, [30, 30], 0.7);
  const along = axis === "z";
  const sleeperPlace = useMemo(
    () => (_: unknown, i: number) => {
      const s = along ? 3 - i * 0.4 : -9 + i * 0.4;
      return { p: (along ? [0, 0.05, s] : [s, 0.05, offset]) as V3 };
    },
    [along, offset]
  );
  const stonePlace = useMemo(
    () => (r: (k: number) => number) => {
      const across = (r(1) - 0.5) * 2.0;
      const s = along ? 3.2 - r(2) * r(2) * 22 : (r(2) - 0.5) * 12;
      return {
        p: (along ? [across, 0.02 + r(3) * 0.035, s] : [s, 0.02 + r(3) * 0.035, offset + across * 0.6]) as V3,
        r: [r(4) * 3, r(5) * 3, r(6) * 3] as V3,
        s: [0.5 + r(7), 0.4 + r(8) * 0.7, 0.5 + r(9)] as V3,
      };
    },
    [along, offset]
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <Pbr maps={bed} color="#8890a8" bump={3} />
      </mesh>
      <Scatter count={along ? 1500 : 800} seed={144} place={stonePlace} cast={false}>
        <dodecahedronGeometry args={[0.038, 0]} />
        <meshStandardMaterial map={stone.map} roughness={0.55} metalness={0.15} flatShading />
      </Scatter>
      <Scatter count={along ? 100 : 46} seed={145} place={sleeperPlace}>
        <boxGeometry args={along ? [1.5, 0.06, 0.18] : [0.18, 0.06, 1.3]} />
        <meshStandardMaterial map={wood.map} bumpMap={wood.bumpMap} bumpScale={3} roughness={0.45} metalness={0.1} envMap={envTexture("night")} />
      </Scatter>
      {[-0.48, 0.48].map((g) =>
        [
          [0.105, 0.075, 0.03],
          [0.135, 0.028, 0.05],
        ].map(([y, w, h]) => (
          <mesh key={`${g}${y}`} position={along ? [g, y, -19] : [0, y, offset + g]} castShadow receiveShadow>
            <boxGeometry args={along ? [w, h, 46] : [24, h, w]} />
            <Pbr maps={rustMaps("#8e9ab2", y > 0.12 ? 0.05 : 0.8, 146, [1, 1])} metalness={0.9} env="night" envIntensity={1.5} />
          </mesh>
        ))
      )}
    </group>
  );
};

const StationNightStage: React.FC<SetProps> = (props) => {
  const frame = useCurrentFrame();
  const o = props.options ?? {};
  const bell = o.mode === "bell";
  const dieAt = num(o.dieFrame, 1e9);
  const trainAt = num(o.trainFrame, 30);
  const bellAt = num(o.bellFrame, 20);
  const slumpAt = num(o.slumpFrame, 1e9);
  const flashAt = num(o.flashFrame, -100);
  const stutter = frame >= dieAt - 12 && Math.floor(frame / 3) % 2 === 0;
  const lampOn = frame < dieAt && !stutter;
  const flash = frame >= flashAt && frame < flashAt + 8 ? 1 - (frame - flashAt) / 8 : 0;
  const concrete = plasterMaps("#39435e", 151, [3, 3], 1);
  const planks = woodMaps("#3d4c6c", 152, [4, 3], 1);
  const wet = useMemo(() => puddleMaskTexture(153), []);
  const approach = clamp01((frame - trainAt) / (props.durationInFrames - trainAt));
  const t = frame - bellAt;
  const swing = t >= 0 ? Math.sin(t * 0.55) * 0.38 * Math.max(0.35, 1 - t / 90) : 0;
  const slump = ease((frame - slumpAt) / 14);
  const sign = useMemo(() => rustedSignTexture(true, false), []);
  return (
    <group>
      <Skyline z={-24} baseY={0} color="#121a38" windows="#ffcf75" seed={154} width={18} />
      <Skyline z={-34} baseY={0} color="#0d1430" windows="#8fc0ff" seed={155} width={30} />
      <Cable points={[[-6, 3.3, -5], [0, 3.05, -5], [6, 3.3, -5]]} radius={0.01} />
      <Cable points={[[-6, 3.55, -6], [0, 3.35, -6], [6, 3.55, -6]]} radius={0.01} />
      {bell ? (
        <group>
          <Track axis="z" />
          {[-1, 1].map((s) => (
            <group key={s}>
              <Box args={[2.4, 0.34, 40]} position={[s * 2.4, 0.17, -17]} maps={concrete} bump={3} env="night" envIntensity={0.7} />
              <Box args={[0.09, 0.012, 40]} position={[s * 1.28, 0.345, -17]} color="#b8a04c" roughness={0.35} env="night" ink={0} />
              <PuddleReflector position={[s * 2.4, 0.343, -5]} size={[2.3, 16]} mask={wet} strength={0.6} />
            </group>
          ))}
          <PuddleReflector position={[0, 0.062, -5]} size={[1.9, 16]} mask={wet} strength={0.45} />
          {[-3, -8, -15].map((z) =>
            [-1, 1].map((s) => <PlatformLamp key={`${z}${s}`} position={[s * 1.75, 0.34, z]} on arm={s > 0 ? -1 : 1} />)
          )}
          {/* kereta meluncur di sumbu rel menuju kamera */}
          {frame >= trainAt && (
            <Foreground>
              <group position={[0, 0, -26 + ease(approach) * 21]}>
                <Locomotive beam={0.45 + approach * 0.55} />
              </group>
            </Foreground>
          )}
          {/* bel peron pada tiang + kanopi sisi kanan atas */}
          <Foreground>
            <Cyl r={0.032} r2={0.042} h={2.2} position={[0.74, 1.4, 0.15]} maps={rustMaps("#4a5670", 0.5, 156)} metalness={0.75} env="night" rim="#9dc0ff" />
            <Box args={[0.46, 0.035, 0.04]} position={[0.51, 1.96, 0.17]} color="#3a4356" metalness={0.75} roughness={0.35} env="night" rim="#9dc0ff" />
            <Box args={[0.025, 0.3, 0.025]} position={[0.6, 1.83, 0.17]} rotation={[0, 0, -0.82]} color="#3a4356" metalness={0.75} env="night" />
            <StationBell position={[0.31, 1.92, 0.19]} swing={swing} size={0.9} />
            <Box args={[1.4, 0.07, 0.8]} position={[0.9, 2.36, 0]} rotation={[0, 0, 0.05]} maps={peeledPaintMaps("#5e3c32", "#3a2c28", 0.68, 157)} rim="#9dc0ff" />
            <pointLight position={[0.15, 1.95, 0.75]} color="#ffd9a0" intensity={0.55} distance={2.2} decay={2} />
          </Foreground>
          <group position={[-1.5, 1.6, -3.2]} rotation={[0, 0.25, 0]}>
            <Box args={[0.08, 1.4, 0.08]} position={[0, -0.6, 0]} color="#3a4356" metalness={0.7} env="night" />
            <Box args={[0.95, 0.44, 0.06]} radius={0.015} color="#26333e" metalness={0.6} env="night" rim="#9dc0ff" />
            <mesh position={[0, 0, 0.034]}>
              <planeGeometry args={[0.9, 0.39]} />
              <Emissive color="#c8d6f0" power={0.8} map={sign} />
            </mesh>
            <SignLamp map={sign} w={0.9} h={0.39} z={0.037} />
          </group>
          <Rain3D frame={frame} count={700} box={{ x: [-2.4, 2.8], y: [0, 3.2], z: [-9, 2.4] }} opacity={0.42} />
        </group>
      ) : (
        <group>
          <Track axis="x" offset={-2.5} />
          {/* peron di depan */}
          <Box args={[9, 0.3, 4.6]} position={[0, 0.12, 0.6]} maps={planks} bump={4} env="night" envIntensity={0.8} />
          <Box args={[9, 0.014, 0.12]} position={[0, 0.277, -1.56]} color="#b8a04c" roughness={0.35} env="night" ink={0} />
          <PuddleReflector position={[0, 0.274, 0.6]} size={[9, 4.6]} mask={wet} strength={0.62} />
          {[-1.15, 1.15].map((x) => (
            <PlatformLamp key={x} position={[x, 0.27, -1.3]} on={lampOn} arm={x > 0 ? -1 : 1} />
          ))}
          {frame >= trainAt && (
            <Foreground>
              <group position={[0.9 - (frame - trainAt) * 0.1, 0, -2.5]}>
                <SideTrain />
              </group>
            </Foreground>
          )}
          {/* retakan tanah ambles di peron */}
          {slump > 0 && (
            <group position={[0.05, 0.282, 0.35]} scale={slump}>
              {[
                [-0.34, 0.05, 0.3],
                [-0.08, -0.04, -0.35],
                [0.18, 0.03, 0.4],
                [0.42, -0.05, -0.25],
              ].map(([x, z, a]) => (
                <mesh key={x} position={[x, 0, z]} rotation={[-Math.PI / 2, 0, a]}>
                  <planeGeometry args={[0.34, 0.055]} />
                  <meshBasicMaterial color="#020308" />
                </mesh>
              ))}
              <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 1, 1]}>
                <circleGeometry args={[0.16, 7]} />
                <meshBasicMaterial color="#020308" />
              </mesh>
            </group>
          )}
          <group position={[-0.95, 1.05, -1.5]}>
            <Box args={[0.06, 1.0, 0.06]} position={[0, -0.35, -0.04]} color="#3a4356" metalness={0.7} env="night" />
          </group>
          <Litter seed={158} x={[-1.6, 1.6]} z={[-1.2, 1.6]} y={0.278} leaves={30} bits={36} />
          <Box args={[0.34, 0.26, 0.16]} position={[1.05, 0.41, -0.6]} radius={0.03} color="#5a4652" roughness={0.35} env="night" rim="#9dc0ff" />
          <Cyl r={0.11} r2={0.09} h={0.46} position={[-1.2, 0.5, -0.5]} color="#40525c" metalness={0.6} roughness={0.3} env="night" rim="#9dc0ff" />
          <Rain3D frame={frame} count={800} box={{ x: [-2.4, 2.6], y: [0.2, 3.4], z: [-3.2, 2.6] }} slant={0.3} opacity={0.32} />
        </group>
      )}
      {flash > 0 && <directionalLight position={[2, 6, 3]} color="#dbe8ff" intensity={4.5 * flash} />}
    </group>
  );
};

// ------------------------------------------------------------- jendela hujan

/**
 * Jendela hujan sebagai sub-stage sendiri (rules/10 §1): dinding, kusen, ambang, tirai
 * dan butir air tajam di foreground; kota malam di luar kaca diburamkan DOF.
 */
const RainWindowStage: React.FC<SetProps> = () => {
  const frame = useCurrentFrame();
  const count = Math.min(130, 30 + Math.floor(frame * 2));
  const wall = plasterMaps("#4a3f52", 171, [2, 2]);
  const wood = woodMaps("#7a4a30", 172);
  const curtain = fabricMaps("#8a3f4a", 173, [3, 6]);
  const sky = useMemo(
    () =>
      canvasTex(64, 256, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#050b1f");
        g.addColorStop(0.6, "#10214a");
        g.addColorStop(1, "#1d3566");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    []
  );
  const rainBox = useMemo(() => ({ x: [-1, 1] as [number, number], y: [0.3, 2.6] as [number, number], z: [-1.1, -0.25] as [number, number] }), []);
  return (
    <group>
      {/* luar: langit malam, gedung berjendela, lampu kota, hujan */}
      <mesh position={[0, 1.6, -3]}>
        <planeGeometry args={[6, 7]} />
        <meshBasicMaterial map={sky} fog={false} />
      </mesh>
      <group position={[0, 0.62, -1.9]} scale={0.5}>
        <Skyline z={0} baseY={0} color="#131c3c" windows="#ffc46a" seed={174} width={4} />
      </group>
      {(
        [
          [-0.34, 1.22, "#ffb45a"],
          [0.3, 1.34, "#69a6ff"],
          [0.08, 1.12, "#ffd58a"],
          [-0.12, 1.5, "#ff7a6a"],
          [0.42, 1.14, "#ffb45a"],
        ] as const
      ).map(([x, y, c]) => (
        <group key={`${x}${y}`} position={[x, y, -1.3]}>
          <mesh>
            <sphereGeometry args={[0.028, 12, 10]} />
            <Emissive color={c} power={2.6} />
          </mesh>
          <Glow position={[0, 0, 0.04]} size={0.24} color={c} opacity={0.4} />
        </group>
      ))}
      <Rain3D frame={frame} count={160} box={rainBox} slant={0.22} opacity={0.3} length={0.14} />

      <Foreground>
        {/* dinding dalam di sekeliling lubang jendela */}
        {(
          [
            [[0.9, 2.6], [-0.72, 1.43]],
            [[0.9, 2.6], [0.72, 1.43]],
            [[0.54, 0.8], [0, 2.26]],
            [[0.54, 0.8], [0, 0.6]],
          ] as const
        ).map(([size, p]) => (
          <mesh key={`${p[0]}${p[1]}`} position={[p[0], p[1], -0.035]} receiveShadow>
            <planeGeometry args={[size[0], size[1]]} />
            <Pbr maps={wall} bump={2.5} />
          </mesh>
        ))}
        {/* kusen & palang */}
        {[-0.27, 0.27].map((x) => (
          <Box key={x} args={[0.05, 0.9, 0.08]} position={[x, 1.43, 0]} radius={0.008} maps={wood} bump={2} rim="#ffc98a" />
        ))}
        {[1.005, 1.855].map((y) => (
          <Box key={y} args={[0.59, 0.055, 0.08]} position={[0, y, 0]} radius={0.008} maps={wood} bump={2} rim="#ffc98a" />
        ))}
        <Box args={[0.02, 0.83, 0.03]} position={[0, 1.43, -0.008]} maps={wood} />
        <Box args={[0.5, 0.02, 0.03]} position={[0, 1.47, -0.008]} maps={wood} />
        {/* kaca: pantulan tipis */}
        <mesh position={[0, 1.43, -0.004]}>
          <planeGeometry args={[0.49, 0.81]} />
          <meshStandardMaterial color="#24407a" transparent opacity={0.16} roughness={0.06} metalness={0.5} envMap={envTexture("night")} depthWrite={false} />
        </mesh>
        {/* butir air menempel & meluncur */}
        {Array.from({ length: count }, (_, i) => {
          const slide = i % 6 === 0;
          const x = (hash(i + 4) - 0.5) * 0.47;
          const y = 1.83 - ((hash(i + 40) * 0.79 + (slide ? frame * (0.0035 + (i % 4) * 0.001) : 0)) % 0.79);
          const r = 0.0035 + hash(i + 9) * 0.0065;
          return (
            <group key={i} position={[x, y, 0.01]}>
              <mesh scale={[1, slide ? 1.55 : 1.15, 0.5]}>
                <sphereGeometry args={[r, 12, 10]} />
                <meshStandardMaterial color="#8fb8f4" transparent opacity={0.6} roughness={0.04} metalness={0.35} envMap={envTexture("night")} envMapIntensity={1.8} />
              </mesh>
              <mesh position={[-r * 0.3, r * 0.45, r * 0.55]}>
                <circleGeometry args={[r * 0.24, 8]} />
                <Emissive color="#e6f1ff" power={1.35} />
              </mesh>
              {slide && (
                <mesh position={[0, 0.032, -0.003]}>
                  <planeGeometry args={[r * 0.7, 0.06]} />
                  <meshBasicMaterial color="#9fc2f6" transparent opacity={0.32} depthWrite={false} />
                </mesh>
              )}
            </group>
          );
        })}
        {/* ketukan butir pada kaca, selaras SFX window_tap */}
        {(
          [
            [3, -0.12, 1.55],
            [12, 0.09, 1.66],
            [21, -0.17, 1.27],
            [28, 0.14, 1.36],
            [36, -0.03, 1.72],
            [44, 0.05, 1.19],
          ] as const
        ).map(([at, x, y]) => {
          const p = (frame - at) / 9;
          return p >= 0 && p < 1 ? (
            <mesh key={at} position={[x, y, 0.022]}>
              <ringGeometry args={[0.007 + p * 0.034, 0.01 + p * 0.037, 32]} />
              <meshBasicMaterial color={[0.85, 0.95, 1.2]} transparent opacity={(1 - p) * 0.85} depthWrite={false} toneMapped={false} />
            </mesh>
          ) : null;
        })}
        {/* ambang & barang kecil */}
        <Box args={[0.66, 0.045, 0.17]} position={[0, 0.955, 0.055]} radius={0.01} maps={wood} bump={2} rim="#ffc98a" />
        <group position={[-0.16, 0.98, 0.07]}>
          <Cyl r={0.038} r2={0.029} h={0.058} position={[0, 0.029, 0]} maps={rustMaps("#a86a4a", 0.25, 175)} />
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[(hash(i + 51) - 0.5) * 0.06, 0.078 + hash(i + 53) * 0.035, (hash(i + 55) - 0.5) * 0.04]} rotation={[0, 0, (hash(i + 57) - 0.5) * 1.4]} castShadow>
              <coneGeometry args={[0.009, 0.064, 4]} />
              <meshStandardMaterial color="#35603f" roughness={0.75} flatShading />
            </mesh>
          ))}
        </group>
        <group position={[0.15, 0.978, 0.075]}>
          <Cyl r={0.03} r2={0.026} h={0.064} position={[0, 0.032, 0]} color="#e8dcc4" roughness={0.25} env="warm" rim="#fff2d8" />
          <mesh position={[0.036, 0.034, 0]}>
            <torusGeometry args={[0.018, 0.005, 8, 20]} />
            <Pbr color="#e8dcc4" roughness={0.3} />
          </mesh>
        </group>
        {[0, 1].map((i) => (
          <Box key={i} args={[0.11 - i * 0.012, 0.018, 0.08]} position={[0.02, 0.987 + i * 0.019, 0.07]} rotation={[0, 0.18 - i * 0.3, 0]} maps={paperMaps(i ? "#3f6c9e" : "#7a2e26", 176)} />
        ))}
        <ContactAO position={[0, 0.979, 0.07]} size={[0.56, 0.13]} />
        {/* tirai berlipat di kiri */}
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[-0.36 + i * 0.022, 1.45, 0.045 + (i % 2) * 0.022]} rotation={[0, 0, (hash(i + 61) - 0.5) * 0.025]} castShadow>
            <cylinderGeometry args={[0.016, 0.024, 1.02, 12]} />
            <Pbr maps={curtain} bump={3} sss="#e07a5a" />
          </mesh>
        ))}
        <Cyl r={0.008} h={0.82} position={[0, 1.965, 0.06]} rotation={[0, 0, Math.PI / 2]} color="#c9a26e" metalness={0.85} roughness={0.3} env="warm" />
        {/* hangat dari dalam kamar, dingin dari kota */}
        <pointLight position={[0.55, 1.75, 0.45]} color="#ffb46a" intensity={0.5} distance={1.9} decay={2} />
        <pointLight position={[0, 1.4, -0.3]} color="#6f9cff" intensity={0.55} distance={1.4} decay={2} />
      </Foreground>
    </group>
  );
};

// -------------------------------------------------------------

export const STAGES: Record<string, React.FC<SetProps>> = {
  ribbon_photo: PhoneStage,
  phone_news: PhoneStage,
  phone_lock: PhoneStage,
  calendar_jump: CalendarStage,
  radio_desk: RadioDeskStage,
  radio_back: RadioBackStage,
  flea_market: FleaStage,
  fence_post: FencePostStage,
  broken_plank: BrokenPlankStage,
  closure_archive: ArchiveStage,
  storm_train: StationNightStage,
  rain_window: RainWindowStage,
};
