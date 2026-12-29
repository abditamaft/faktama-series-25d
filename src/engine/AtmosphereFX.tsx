import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { AtmosphereConfig, MoodPreset } from "../types/scene";

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

const RainLayer: React.FC<{
  intensity: number;
  color: string;
  frame: number;
  width: number;
  height: number;
}> = ({ intensity, color, frame, width, height }) => {
  const count = Math.round(58 * intensity);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x0: hash01(i * 1.13),
        y0: hash01(i * 2.71),
        speed: 0.032 + hash01(i * 3.17) * 0.024,
        len: 40 + hash01(i * 5.03) * 54,
        opacity: 0.2 + hash01(i * 7.19) * 0.3,
        strokeW: 1.2 + hash01(i * 9.41) * 1.1,
      })),
    [count]
  );

  const driftX = -0.14; // subtle angled wind slant

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {drops.map((d, i) => {
        const yNorm = (d.y0 + frame * d.speed) % 1.16 - 0.08;
        const xNorm = ((d.x0 + frame * d.speed * driftX) % 1.1 + 1.1) % 1.1 - 0.05;
        const x1 = xNorm * width;
        const y1 = yNorm * height;
        const x2 = x1 + d.len * driftX;
        const y2 = y1 + d.len;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={color}
            strokeWidth={d.strokeW}
            strokeLinecap="round"
            opacity={d.opacity}
          />
        );
      })}
    </svg>
  );
};

/** Little crown splashes where rain and running feet hit the ground */
const SplashLayer: React.FC<{
  intensity: number;
  frame: number;
  width: number;
  height: number;
}> = ({ intensity, frame, width, height }) => (
  <svg width={width} height={height} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {Array.from({ length: Math.round(16 * intensity) }, (_, i) => {
      const cycle = 12 + Math.floor(hash01(i * 2.1) * 10);
      const shifted = frame + Math.floor(hash01(i * 7.7) * cycle);
      const life = (shifted % cycle) / cycle;
      const round = Math.floor(shifted / cycle);
      const x = hash01(i * 3.3 + round * 1.7) * width;
      const y = height * (0.74 + hash01(i * 5.9 + round * 2.3) * 0.22);
      const r = 6 + life * 26;
      return (
        <g key={i} opacity={(1 - life) * 0.75} stroke="#cfe4ff" strokeWidth={2.4} fill="none" strokeLinecap="round">
          <ellipse cx={x} cy={y} rx={r} ry={r * 0.28} />
          <path d={`M ${x - 7} ${y - 3} q -5 ${-12 * (1 - life)} ${-11} ${-4}`} />
          <path d={`M ${x + 7} ${y - 3} q 5 ${-12 * (1 - life)} 11 ${-4}`} />
        </g>
      );
    })}
  </svg>
);

const PetalsLayer: React.FC<{
  intensity: number;
  frame: number;
  width: number;
  height: number;
}> = ({ intensity, frame, width, height }) => {
  const count = Math.round(18 * intensity);
  const petals = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x0: hash01(i * 4.13),
        y0: hash01(i * 1.97),
        speedY: 0.0042 + hash01(i * 2.53) * 0.0036,
        swayAmp: 36 + hash01(i * 6.31) * 44,
        swayFreq: 0.028 + hash01(i * 8.11) * 0.02,
        rotSpeed: (hash01(i * 3.77) - 0.5) * 4.2,
        scale: 0.65 + hash01(i * 11.2) * 0.72,
        color: ["#ffd9e4", "#ffc3b8", "#fff0dc", "#f7a8be"][i % 4],
        opacity: 0.52 + hash01(i * 5.83) * 0.34,
      })),
    [count]
  );

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {petals.map((p, i) => {
        const yNorm = (p.y0 + frame * p.speedY) % 1.12 - 0.06;
        const xBase =
          ((p.x0 + frame * 0.0014) % 1.12 + 1.12) % 1.12 - 0.06;
        const cx = xBase * width + Math.sin(frame * p.swayFreq + i) * p.swayAmp;
        const cy = yNorm * height;
        const rot = frame * p.rotSpeed + i * 35;
        return (
          <ellipse
            key={i}
            cx={0}
            cy={0}
            rx={11 * p.scale}
            ry={6 * p.scale}
            fill={p.color}
            opacity={p.opacity}
            transform={`translate(${cx} ${cy}) rotate(${rot})`}
          />
        );
      })}
    </svg>
  );
};

const DustMotesLayer: React.FC<{
  intensity: number;
  color: string;
  frame: number;
  width: number;
  height: number;
}> = ({ intensity, color, frame, width, height }) => {
  const count = Math.round(28 * intensity);
  const motes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x0: hash01(i * 2.19),
        y0: hash01(i * 3.83),
        r: 2.2 + hash01(i * 6.07) * 5.2,
        driftX: (hash01(i * 7.41) - 0.5) * 0.0012,
        driftY: -0.0005 - hash01(i * 4.59) * 0.0009,
        pulseFreq: 0.045 + hash01(i * 9.13) * 0.04,
        baseAlpha: 0.2 + hash01(i * 5.29) * 0.45,
      })),
    [count]
  );

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {motes.map((m, i) => {
        const cx =
          (((m.x0 + frame * m.driftX) % 1) + 1) % 1 * width +
          Math.sin(frame * 0.02 + i * 2.1) * 14;
        const cy = ((((m.y0 + frame * m.driftY) % 1) + 1) % 1) * height;
        const alpha =
          m.baseAlpha * (0.55 + 0.45 * Math.sin(frame * m.pulseFreq + i));
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={m.r * 2.1} fill={color} opacity={alpha * 0.28} />
            <circle cx={cx} cy={cy} r={m.r} fill={color} opacity={alpha} />
          </g>
        );
      })}
    </svg>
  );
};

const SteamLayer: React.FC<{
  intensity: number;
  origin?: [number, number, number];
  frame: number;
  width: number;
  height: number;
}> = ({ intensity, origin, frame, width, height }) => {
  // Normalized anchor: default sits cleanly right above centered teacup
  const ax = origin ? (0.5 + origin[0] * 0.22) * width : width * 0.5;
  const ay = origin ? (0.68 - origin[1] * 0.16) * height : height * 0.6;
  const puffs = 6;

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      <defs>
        <radialGradient id="faktama-steam-grad">
          <stop offset="0%" stopColor="rgba(255,248,240,0.40)" />
          <stop offset="62%" stopColor="rgba(255,244,234,0.14)" />
          <stop offset="100%" stopColor="rgba(255,244,234,0)" />
        </radialGradient>
      </defs>
      {Array.from({ length: puffs }, (_, i) => {
        const life = ((frame * 0.018 + i / puffs) % 1 + 1) % 1;
        const x = ax + Math.sin(life * 5.6 + i * 1.3) * (12 + life * 24);
        const y = ay - life * 175 * intensity;
        const r = 16 + life * 34 * intensity;
        const op = Math.sin(life * Math.PI) * 0.58 * Math.min(1.4, intensity);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={r}
            fill="url(#faktama-steam-grad)"
            opacity={op}
          />
        );
      })}
    </svg>
  );
};

const FireworksLayer: React.FC<{
  intensity: number;
  frame: number;
  width: number;
  height: number;
}> = ({ intensity, frame, width, height }) => {
  const bursts = useMemo(
    () => [
      { cx: 0.26, cy: 0.48, startOffset: 0, cycle: 76, color: "#ffd25a", sparks: 28 },
      { cx: 0.72, cy: 0.42, startOffset: 24, cycle: 84, color: "#ff4f78", sparks: 34 },
      { cx: 0.5, cy: 0.34, startOffset: 48, cycle: 92, color: "#ffe799", sparks: 24 },
    ],
    []
  );

  return (
    <svg
      width={width}
      height={height}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {bursts.map((b, bi) => {
        const local = ((frame + b.startOffset) % b.cycle) / b.cycle;
        const ease = 1 - Math.pow(1 - Math.min(1, local * 1.18), 3);
        const maxR = (175 + (bi % 2) * 58) * Math.min(1.3, intensity);
        const fade = local < 0.72 ? 1 - local * 0.38 : Math.max(0, (1 - local) / 0.28);
        const cx = b.cx * width;
        const cy = b.cy * height;

        return (
          <g key={bi} opacity={fade * 0.9}>
            {Array.from({ length: b.sparks }, (_, si) => {
              const angle = (si / b.sparks) * Math.PI * 2 + hash01(si + bi * 31) * 0.16;
              const ringMul = si % 3 === 0 ? 0.58 : si % 2 === 0 ? 0.85 : 1.05;
              const r = ease * maxR * ringMul;
              const gravity = local * local * 56;
              const px = cx + Math.cos(angle) * r;
              const py = cy + Math.sin(angle) * r + gravity;
              const tailR = Math.max(0, r - 22);
              const tx = cx + Math.cos(angle) * tailR;
              const ty = cy + Math.sin(angle) * tailR + gravity * 0.72;
              return (
                <g key={si}>
                  <line
                    x1={tx}
                    y1={ty}
                    x2={px}
                    y2={py}
                    stroke={b.color}
                    strokeWidth={3.2}
                    strokeLinecap="round"
                    opacity={0.72}
                  />
                  <circle cx={px} cy={py} r={3.6} fill="#fff7d8" />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};

export interface AtmosphereFXProps {
  effects?: AtmosphereConfig[];
  mood: MoodPreset;
  /** Skip 2D screen-space splashes when the set renders floor-plane 3D ripples instead */
  hideSplashes?: boolean;
}

/**
 * Deterministic SVG/Canvas-free modular atmosphere overlay.
 * Zero extra WebGL draw calls or VRAM cost on RTX 3050 4GB.
 */
export const AtmosphereFX: React.FC<AtmosphereFXProps> = ({
  effects,
  mood,
  hideSplashes = false,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  if (!effects || effects.length === 0) return null;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {effects.map((fx, i) => {
        const intensity = fx.intensity ?? 1;
        switch (fx.type) {
          case "rain":
            return (
              <RainLayer
                key={`${fx.type}-${i}`}
                intensity={intensity}
                color={fx.color ?? "#b8d9ff"}
                frame={frame}
                width={width}
                height={height}
              />
            );
          case "splashes":
            if (hideSplashes) return null;
            return (
              <SplashLayer
                key={`${fx.type}-${i}`}
                intensity={intensity}
                frame={frame}
                width={width}
                height={height}
              />
            );
          case "petals":
            return (
              <PetalsLayer
                key={`${fx.type}-${i}`}
                intensity={intensity}
                frame={frame}
                width={width}
                height={height}
              />
            );
          case "dust_motes":
            return (
              <DustMotesLayer
                key={`${fx.type}-${i}`}
                intensity={intensity}
                color={
                  fx.color ?? (mood === "golden_hour" ? "#ffe3a4" : "#b9dbff")
                }
                frame={frame}
                width={width}
                height={height}
              />
            );
          case "steam":
            return (
              <SteamLayer
                key={`${fx.type}-${i}`}
                intensity={intensity}
                origin={fx.origin}
                frame={frame}
                width={width}
                height={height}
              />
            );
          case "fireworks":
            return (
              <FireworksLayer
                key={`${fx.type}-${i}`}
                intensity={intensity}
                frame={frame}
                width={width}
                height={height}
              />
            );
          default:
            return null;
        }
      })}
    </div>
  );
};
