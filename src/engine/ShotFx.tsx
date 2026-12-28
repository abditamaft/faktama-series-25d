import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { ShotFxConfig } from "../types/scene";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Data-driven transitions and light reactions above the 3D world and below
 * typography: dip-to-black, light flashes, petal wipe, radio-wave rings and a
 * warm faded flashback grade. 100% driven by useCurrentFrame().
 */
export const ShotFx: React.FC<{ fx?: ShotFxConfig; durationInFrames: number }> = ({
  fx,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  if (!fx) return null;

  const fadeIn = fx.fadeInFrames
    ? interpolate(frame, [0, fx.fadeInFrames], [1, 0], clamp)
    : 0;
  const fadeOut = fx.fadeOutFrames
    ? interpolate(frame, [durationInFrames - fx.fadeOutFrames, durationInFrames - 1], [0, 1], clamp)
    : 0;
  const black = Math.max(fadeIn, fadeOut);
  const wipeFrames = fx.petalWipeFrames ?? 0;
  const rings = fx.radioRings;
  const noise = fx.staticNoise;
  const noiseAge = noise ? frame - noise.startFrame : -1;
  const noiseLen = noise?.durationFrames ?? durationInFrames;
  const noiseGain =
    noise && noiseAge >= 0 && noiseAge < noiseLen
      ? (noise.opacity ?? 0.6) * Math.min(1, (noiseAge + 1) / 14)
      : 0;

  return (
    <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      {fx.grade === "memory" && (
        <>
          <div style={{ position: "absolute", inset: 0, background: "rgba(206,140,70,0.20)", mixBlendMode: "multiply" }} />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "radial-gradient(ellipse at 50% 46%, rgba(255,236,200,0.10) 30%, rgba(92,52,30,0.55) 100%)",
            }}
          />
        </>
      )}

      {fx.flashes?.map((f, i) => {
        const d = frame - f.frame;
        const len = f.durationFrames ?? 10;
        if (d < 0 || d >= len) return null;
        // double-pulse, like distant lightning or a lamp arcing
        const pulse = (1 - d / len) * (d % 5 === 3 ? 0.35 : 1);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              background: f.color ?? "#cfe0ff",
              opacity: (f.opacity ?? 0.3) * pulse,
              mixBlendMode: "screen",
            }}
          />
        );
      })}

      {rings && frame >= rings.startFrame && frame < rings.startFrame + 40 && (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {[0, 1, 2].map((i) => {
            const p = (frame - rings.startFrame - i * 6) / 26;
            if (p < 0 || p > 1) return null;
            return (
              <circle
                key={i}
                cx={(rings.x ?? 0.5) * width}
                cy={(rings.y ?? 0.55) * height}
                r={60 + p * 420}
                fill="none"
                stroke={rings.color ?? "#ffd27a"}
                strokeWidth={9 * (1 - p) + 2}
                opacity={(1 - p) * 0.75}
              />
            );
          })}
        </svg>
      )}

      {noiseGain > 0 && (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: noiseGain }}>
          <rect width={width} height={height} fill="#c9d4e4" opacity={0.16} />
          {Array.from({ length: 1100 }, (_, i) => (
            <rect
              key={i}
              x={hash01(i * 3.1 + frame * 17.3) * width}
              y={hash01(i * 5.7 + frame * 29.1) * height}
              width={6 + hash01(i * 1.9 + frame) * 16}
              height={4 + (i % 3) * 3}
              fill={i % 4 === 0 ? "#0a0e18" : "#f4f8ff"}
              opacity={0.75}
            />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={`band-${i}`}
              x={0}
              y={(hash01(i * 8.8) * height + frame * (19 + i * 7)) % height}
              width={width}
              height={8 + hash01(i + frame * 3.3) * 46}
              fill="#e8f0fc"
              opacity={0.22}
            />
          ))}
        </svg>
      )}

      {wipeFrames > 0 && frame < wipeFrames && (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 96 }, (_, i) => {
            const p = frame / wipeFrames;
            const lag = hash01(i * 2.3) * 0.45;
            const x = width * (-1.15 + lag + p * 2.6 + hash01(i * 4.1) * 0.55);
            const y = height * hash01(i * 7.9) + Math.sin(frame * 0.2 + i) * 40;
            const s = 0.7 + hash01(i * 5.3) * 1.5;
            return (
              <path
                key={i}
                d="M -30 0 C -14 -22 22 -22 30 -4 C 22 -2 22 2 30 4 C 22 22 -14 22 -30 0 Z"
                fill={["#ffd9e4", "#ffc3b8", "#fff0dc", "#f7a8be"][i % 4]}
                stroke="#1b161e"
                strokeWidth={3}
                opacity={0.94}
                transform={`translate(${x} ${y}) rotate(${frame * 7 + i * 37}) scale(${s})`}
              />
            );
          })}
        </svg>
      )}

      {black > 0.001 && (
        <div style={{ position: "absolute", inset: 0, background: "#04030a", opacity: black }} />
      )}
    </div>
  );
};
