import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import type { EndingCardConfig } from "../types/scene";
import { FONT_SANS, FONT_SERIF, FONT_SERIF_ITALIC } from "./fonts";

const GOLD_BRIGHT = "#ffe58a";
const GOLD_MID = "#f8cf4e";
const WARM_WHITE = "#fffdf8";
const HERO_SHADOW_FILTER =
  "drop-shadow(0 8px 22px rgba(0, 0, 0, 0.92)) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.95))";
const SUB_TEXT_SHADOW =
  "0 6px 24px rgba(0, 0, 0, 0.92), 0 2px 8px rgba(0, 0, 0, 0.94)";

const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

function resolveMainLabel(config: EndingCardConfig): string {
  const custom = config.label?.trim();
  if (custom) return custom;
  if (config.mode === "continue") {
    return typeof config.nextEpisode === "number" && config.nextEpisode > 0
      ? `BERSAMBUNG KE EPISODE ${config.nextEpisode}`
      : "BERSAMBUNG";
  }
  return "TAMAT";
}

function segmentProgress(
  localFrame: number,
  startOffset: number,
  duration: number
): number {
  return interpolate(
    localFrame,
    [startOffset, startOffset + Math.max(1, duration)],
    [0, 1],
    {
      ...CLAMP,
      easing: Easing.out(Easing.cubic),
    }
  );
}

/** 4-point diamond star used in the divider and flanking the pill badge. */
const StarGlyph: React.FC<{
  size: number;
  color: string;
  opacity?: number;
  glowStrength?: number;
}> = ({ size, color, opacity = 1, glowStrength = 0 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    style={{
      display: "block",
      flexShrink: 0,
      opacity,
      filter:
        glowStrength > 0
          ? `drop-shadow(0 0 ${8 * glowStrength}px rgba(248, 207, 78, ${0.75 * glowStrength})) drop-shadow(0 0 ${16 * glowStrength}px rgba(255, 229, 138, ${0.4 * glowStrength}))`
          : undefined,
    }}
  >
    <path
      d="M12 1.5 L14.6 9.4 L22.5 12 L14.6 14.6 L12 22.5 L9.4 14.6 L1.5 12 L9.4 9.4 Z"
      fill={color}
    />
  </svg>
);

export interface EndingCardProps {
  config?: EndingCardConfig;
  durationInFrames: number;
}

/**
 * Reusable cinematic Ending Card for 1080×1920 vertical video.
 * Rendered above the 3D world / dim-out and strictly below `WatermarkFaktama`.
 *
 * Uses only the 2 official composition fonts (`Playfair Display` & `Plus Jakarta Sans`).
 * 100% deterministic from `useCurrentFrame()` (no CSS transitions).
 *
 * Modes:
 * - `continue`: 2-line hero teaser + gold star divider + glowing `BERSAMBUNG KE EPISODE {N+1}` pill
 * - `finale`: closing series line + gold star divider + monumental `TAMAT`
 * - `oneshot`: monumental `TAMAT` + gold star divider + short reflective line
 */
export const EndingCard: React.FC<EndingCardProps> = ({
  config,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  if (!config) return null;

  const end = Math.min(durationInFrames, config.endFrame ?? durationInFrames);
  const start = Math.max(0, config.startFrame ?? Math.max(0, end - 75));
  const span = end - start;
  if (span <= 1 || frame < start || frame >= end) return null;

  const rawFadeIn = Math.max(1, config.fadeInFrames ?? 24);
  const rawFadeOut = Math.max(0, config.fadeOutFrames ?? 22);
  const maxFadeSum = Math.max(1, span - 1);
  const fadeScale =
    rawFadeIn + rawFadeOut > maxFadeSum
      ? maxFadeSum / (rawFadeIn + rawFadeOut)
      : 1;
  const fadeInFrames = Math.max(1, Math.round(rawFadeIn * fadeScale));
  const fadeOutFrames =
    rawFadeOut > 0 ? Math.max(1, Math.round(rawFadeOut * fadeScale)) : 0;

  const fadeOutGain =
    fadeOutFrames > 0
      ? interpolate(
          frame,
          [Math.max(start + 1, end - fadeOutFrames), end - 1],
          [1, 0],
          {
            ...CLAMP,
            easing: Easing.inOut(Easing.cubic),
          }
        )
      : 1;

  if (fadeOutGain <= 0.002) return null;

  const local = frame - start;
  const t = (frac: number) => Math.round(fadeInFrames * frac);

  // Staggered reveal (all complete by `start + fadeInFrames`, e.g. frame 4256):
  // 1. Scrim & primary hero line (0% -> 62%)
  // 2. Secondary italic line (12% -> 75%)
  // 3. Gold fading SVG divider expanding from center + star (28% -> 92%)
  // 4. Glowing pill badge (42% -> 100%)
  const scrimP = segmentProgress(local, 0, Math.max(1, t(0.75)));
  const heroP = segmentProgress(local, 0, Math.max(1, t(0.62)));
  const subP = segmentProgress(local, t(0.12), Math.max(1, t(0.62)));
  const dividerP = segmentProgress(local, t(0.28), Math.max(1, t(0.64)));
  const starP = segmentProgress(local, t(0.36), Math.max(1, t(0.56)));
  const badgeP = segmentProgress(local, t(0.42), Math.max(1, t(0.58)));

  // Calm deterministic glow/gradient shimmer during hold (~3.3s cycle)
  const holdWave = 0.5 + 0.5 * Math.sin((local / 30) * 1.9);
  const shimmerShift = interpolate(holdWave, [0, 1], [15, 85]);
  const glowPulse = interpolate(holdWave, [0, 1], [0.84, 1.0]);

  const mainLabel = resolveMainLabel(config);
  const teaserHighlight = config.teaserHighlight?.trim();
  const teaser = config.teaser?.trim();

  const goldGradientTextStyle = (
    fontSize: number,
    letterSpacing: string
  ): React.CSSProperties => ({
    display: "inline-block",
    fontFamily: FONT_SERIF,
    fontStyle: "normal",
    fontWeight: 700,
    fontSize,
    lineHeight: 1.06,
    letterSpacing,
    fontVariantNumeric: "lining-nums",
    backgroundImage:
      "linear-gradient(115deg, #d49424 0%, #f8cf4e 28%, #fff2c2 50%, #f8cf4e 72%, #d49424 100%)",
    backgroundSize: "200% 100%",
    backgroundPosition: `${shimmerShift}% 50%`,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    color: "transparent",
    WebkitTextFillColor: "transparent",
    padding: "0.04em 0.1em",
    filter: HERO_SHADOW_FILTER,
    textAlign: "center",
  });

  const renderGoldDivider = (marginTop: number, marginBottom: number) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 420,
        marginTop,
        marginBottom,
        position: "relative",
      }}
    >
      <svg
        width={420}
        height={28}
        viewBox="0 0 420 28"
        style={{
          display: "block",
          overflow: "visible",
          transform: `scaleX(${dividerP})`,
          transformOrigin: "center",
          opacity: dividerP,
        }}
      >
        <defs>
          <linearGradient
            id="endingDividerLeft"
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="14"
            x2="188"
            y2="14"
          >
            <stop offset="0%" stopColor={GOLD_MID} stopOpacity="0" />
            <stop offset="68%" stopColor={GOLD_MID} stopOpacity="0.88" />
            <stop offset="100%" stopColor={GOLD_BRIGHT} stopOpacity="1" />
          </linearGradient>
          <linearGradient
            id="endingDividerRight"
            gradientUnits="userSpaceOnUse"
            x1="232"
            y1="14"
            x2="420"
            y2="14"
          >
            <stop offset="0%" stopColor={GOLD_BRIGHT} stopOpacity="1" />
            <stop offset="32%" stopColor={GOLD_MID} stopOpacity="0.88" />
            <stop offset="100%" stopColor={GOLD_MID} stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect
          x="0"
          y="13"
          width="188"
          height="2"
          rx="1"
          fill="url(#endingDividerLeft)"
        />
        <rect
          x="232"
          y="13"
          width="188"
          height="2"
          rx="1"
          fill="url(#endingDividerRight)"
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: `translate(-50%, -50%) scale(${0.25 + starP * 0.75})`,
          opacity: starP,
        }}
      >
        <StarGlyph size={24} color={GOLD_BRIGHT} glowStrength={glowPulse} />
      </div>
    </div>
  );

  const renderBadge = (text: string, reveal: number) => (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        columnGap: 16,
        padding: "18px 40px",
        borderRadius: 999,
        border: "1.5px solid rgba(248, 207, 78, 0.72)",
        background: "rgba(14, 15, 22, 0.72)",
        boxShadow: `0 10px 32px rgba(0, 0, 0, 0.8), 0 0 ${24 * glowPulse}px rgba(248, 207, 78, ${0.24 * glowPulse}), inset 0 1px 0 rgba(255, 242, 194, 0.22)`,
        fontFamily: FONT_SANS,
        fontWeight: 700,
        fontSize: 28,
        lineHeight: 1.15,
        letterSpacing: "0.15em",
        color: GOLD_BRIGHT,
        textAlign: "center",
        textTransform: "uppercase",
        textShadow: "0 2px 12px rgba(0, 0, 0, 0.92), 0 0 14px rgba(248, 207, 78, 0.28)",
        whiteSpace: "nowrap",
        opacity: reveal,
        transform: `translateY(${(1 - reveal) * 10}px)`,
      }}
    >
      <StarGlyph size={14} color={GOLD_BRIGHT} glowStrength={0.75 * glowPulse} />
      <span style={{ display: "inline-block", paddingLeft: "0.15em" }}>
        {text}
      </span>
      <StarGlyph size={14} color={GOLD_BRIGHT} glowStrength={0.75 * glowPulse} />
    </div>
  );

  const heroMotionStyle: React.CSSProperties = {
    opacity: heroP,
    transform: `translateY(${(1 - heroP) * 16}px) scale(${0.96 + heroP * 0.04})`,
  };

  const subMotionStyle: React.CSSProperties = {
    opacity: subP,
    transform: `translateY(${(1 - subP) * 16}px) scale(${0.96 + subP * 0.04})`,
  };

  const renderContinue = () => (
    <>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          maxWidth: 920,
        }}
      >
        {teaserHighlight && (
          <div style={heroMotionStyle}>
            <span style={goldGradientTextStyle(96, "-0.01em")}>
              {teaserHighlight}
            </span>
          </div>
        )}
        {teaser && (
          <div
            style={{
              ...(teaserHighlight ? subMotionStyle : heroMotionStyle),
              marginTop: teaserHighlight ? 2 : 0,
              fontFamily: FONT_SERIF_ITALIC,
              fontStyle: "italic",
              fontWeight: 700,
              fontSize: teaserHighlight ? 60 : 66,
              lineHeight: 1.18,
              letterSpacing: "0.005em",
              color: WARM_WHITE,
              textAlign: "center",
              textShadow: SUB_TEXT_SHADOW,
            }}
          >
            {teaser}
          </div>
        )}
      </div>
      {renderGoldDivider(34, 34)}
      {renderBadge(mainLabel, badgeP)}
    </>
  );

  const renderFinale = () => (
    <>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          maxWidth: 900,
        }}
      >
        {teaserHighlight && (
          <div
            style={{
              ...heroMotionStyle,
              fontFamily: FONT_SERIF,
              fontStyle: "normal",
              fontWeight: 700,
              fontSize: 64,
              lineHeight: 1.12,
              letterSpacing: "-0.005em",
              color: WARM_WHITE,
              textAlign: "center",
              textShadow: SUB_TEXT_SHADOW,
            }}
          >
            {teaserHighlight}
          </div>
        )}
        {teaser && (
          <div
            style={{
              ...(teaserHighlight ? subMotionStyle : heroMotionStyle),
              marginTop: teaserHighlight ? 8 : 0,
              fontFamily: FONT_SERIF_ITALIC,
              fontStyle: "italic",
              fontWeight: 700,
              fontSize: teaserHighlight ? 52 : 56,
              lineHeight: 1.22,
              letterSpacing: "0.01em",
              color: WARM_WHITE,
              textAlign: "center",
              textShadow: SUB_TEXT_SHADOW,
            }}
          >
            {teaser}
          </div>
        )}
      </div>
      {renderGoldDivider(30, 28)}
      <div
        style={{
          opacity: badgeP,
          transform: `translateY(${(1 - badgeP) * 12}px) scale(${0.96 + badgeP * 0.04})`,
          marginBottom: 14,
        }}
      >
        <span style={goldGradientTextStyle(112, "0.14em")}>{mainLabel}</span>
      </div>
    </>
  );

  const renderOneshot = () => (
    <>
      <div style={heroMotionStyle}>
        <span style={goldGradientTextStyle(112, "0.14em")}>{mainLabel}</span>
      </div>
      {renderGoldDivider(24, 30)}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          maxWidth: 900,
          opacity: badgeP,
          transform: `translateY(${(1 - badgeP) * 10}px)`,
        }}
      >
        {teaserHighlight && (
          <div
            style={{
              fontFamily: FONT_SERIF,
              fontStyle: "normal",
              fontWeight: 700,
              fontSize: 60,
              lineHeight: 1.15,
              letterSpacing: "-0.005em",
              color: GOLD_BRIGHT,
              textAlign: "center",
              textShadow: SUB_TEXT_SHADOW,
            }}
          >
            {teaserHighlight}
          </div>
        )}
        {teaser && (
          <div
            style={{
              marginTop: teaserHighlight ? 8 : 0,
              fontFamily: FONT_SERIF_ITALIC,
              fontStyle: "italic",
              fontWeight: 700,
              fontSize: teaserHighlight ? 52 : 56,
              lineHeight: 1.24,
              letterSpacing: "0.01em",
              color: WARM_WHITE,
              textAlign: "center",
              textShadow: SUB_TEXT_SHADOW,
            }}
          >
            {teaser}
          </div>
        )}
      </div>
    </>
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingLeft: 56,
        paddingRight: 56,
        // Balanced slightly below center: stays clear of top FAKTAMA watermark & JALUR 3 sign
        paddingTop: "12%",
        opacity: fadeOutGain,
      }}
    >
      {/* Subtle localized radial scrim behind text block (kept behind WatermarkFaktama) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: scrimP,
          background:
            "radial-gradient(ellipse 84% 28% at 50% 56%, rgba(3, 5, 14, 0.72) 0%, rgba(3, 5, 14, 0.42) 52%, rgba(3, 5, 14, 0) 100%)",
        }}
      />

      <div
        style={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {config.mode === "continue" && renderContinue()}
        {config.mode === "finale" && renderFinale()}
        {config.mode === "oneshot" && renderOneshot()}
      </div>
    </div>
  );
};
