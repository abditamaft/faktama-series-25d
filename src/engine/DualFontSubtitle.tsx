import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { HookTitleConfig, SubtitleSegment } from "../types/scene";
import { FONT_SANS, FONT_SERIF_ITALIC } from "./fonts";

const HIGHLIGHT_GOLD = "#f8cf4e";
const CLEAN_SHADOW =
  "0 4px 18px rgba(0, 0, 0, 0.92), 0 2px 8px rgba(0, 0, 0, 0.88), 0 1px 3px rgba(0, 0, 0, 0.96)";

function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/[^a-z0-9\u00C0-\u024F-]/gi, "");
}

export interface DualFontSubtitleProps {
  segments?: SubtitleSegment[];
}

/**
 * Bottom-safe dual-font subtitle (no solid box, no heavy stroke):
 * - Positioned ~16% from bottom of 1080×1920 vertical frame
 * - Explicit flex columnGap (`0.28em`) so sans white & serif italic gold never collide
 * - Regular words: bold white sans-serif (Plus Jakarta Sans / Inter, 700–800)
 * - Highlight words: warm golden serif italic (#f8cf4e, Playfair Display Italic)
 */
export const DualFontSubtitle: React.FC<DualFontSubtitleProps> = ({
  segments,
}) => {
  const frame = useCurrentFrame();
  if (!segments || segments.length === 0) return null;

  const active = segments.find(
    (seg) => frame >= seg.startFrame && frame < seg.endFrame
  );
  if (!active) return null;

  const fadeIn = interpolate(
    frame,
    [active.startFrame, active.startFrame + 4],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const highlightSet = new Set(
    (active.highlightWords ?? []).map((w) => normalizeWord(w))
  );
  const words = active.text.split(/\s+/).filter(Boolean);

  return (
    <>
      {/* Ultra-subtle bottom gradient scrim for crisp readability over bright golden_hour paths */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "28%",
          pointerEvents: "none",
          background:
            "linear-gradient(180deg, rgba(0, 0, 0, 0) 0%, rgba(10, 8, 16, 0.30) 48%, rgba(6, 5, 12, 0.50) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 64,
          right: 64,
          bottom: "16%",
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          opacity: fadeIn,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            columnGap: "0.28em",
            rowGap: "0.1em",
            fontSize: 52,
            lineHeight: 1.2,
            textShadow: CLEAN_SHADOW,
          }}
        >
          {words.map((word, idx) => {
            const isHighlight = highlightSet.has(normalizeWord(word));
            return (
              <span
                key={`${word}-${idx}`}
                style={{
                  display: "inline-block",
                  fontFamily: isHighlight ? FONT_SERIF_ITALIC : FONT_SANS,
                  fontStyle: isHighlight ? "italic" : "normal",
                  fontWeight: isHighlight ? 700 : 800,
                  fontSize: isHighlight ? 58 : 52,
                  color: isHighlight ? HIGHLIGHT_GOLD : "#ffffff",
                  letterSpacing: isHighlight ? "0.015em" : "0.005em",
                  paddingRight: isHighlight ? "0.06em" : 0,
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      </div>
    </>
  );
};

export interface HookTitleCardProps {
  config?: HookTitleConfig;
  durationInFrames: number;
}

/**
 * Upper-third editorial Hook Title Card:
 * - Explicit flex columnGap (`0.28em`) between sans white phrase & serif italic gold
 * - Supports persistent contrast reveal across hard-cuts via `subRevealFrame`
 */
export const HookTitleCard: React.FC<HookTitleCardProps> = ({
  config,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  if (!config) return null;

  const start = config.startFrame ?? 0;
  const end = config.endFrame ?? durationInFrames;
  if (frame < start || frame >= end) return null;

  const topOpacity = interpolate(
    frame,
    [start, start + 6, Math.max(start + 7, end - 5), end],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const topTranslateY = interpolate(frame, [start, start + 10], [14, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const subReveal = config.subRevealFrame ?? start;
  const showSub = Boolean(config.subLead) && frame >= subReveal;
  // Snap cleanly ON the exact hard-cut frame (no 0.25-0.5s delayed fade!)
  const subOpacity = showSub ? 1 : 0;
  const subTranslateY = 0;

  const renderPair = (
    kicker: string | undefined,
    lead: string,
    highlight: string | undefined,
    marginTop: number,
    opacity: number,
    translateY: number
  ): React.ReactNode => {
    const leadWords = lead.split(/\s+/).filter(Boolean);
    return (
      <div
        style={{
          marginTop,
          textAlign: "center",
          opacity,
          transform: `translateY(${translateY}px)`,
        }}
      >
        {kicker && (
          <div
            style={{
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: 39,
              lineHeight: 1.12,
              color: "#ffffff",
              letterSpacing: "0.01em",
              textShadow: CLEAN_SHADOW,
              marginBottom: 6,
            }}
          >
            {kicker}
          </div>
        )}
        <div
          style={{
            display: "inline-flex",
            flexWrap: "wrap",
            justifyContent: "center",
            alignItems: "baseline",
            columnGap: "0.28em",
            fontSize: 78,
            lineHeight: 1.04,
            textShadow: CLEAN_SHADOW,
          }}
        >
          {leadWords.map((word, idx) => (
            <span
              key={`${word}-${idx}`}
              style={{
                display: "inline-block",
                fontFamily: FONT_SANS,
                fontWeight: 800,
                fontSize: 78,
                color: "#ffffff",
                letterSpacing: "-0.01em",
              }}
            >
              {word}
            </span>
          ))}
          {highlight && (
            <span
              style={{
                display: "inline-block",
                fontFamily: FONT_SERIF_ITALIC,
                fontStyle: "italic",
                fontWeight: 700,
                fontSize: 88,
                color: HIGHLIGHT_GOLD,
                letterSpacing: "0.015em",
                paddingRight: "0.08em",
              }}
            >
              {highlight}
            </span>
          )}
        </div>
      </div>
    );
  };

  // Lift card ~28px higher above the zoom-in hair line of Raka in midnight_teal
  const cardLiftY = showSub ? -56 : -24;

  return (
    <div
      style={{
        position: "absolute",
        top: "10.6%",
        left: 52,
        right: 52,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
        transform: `translateY(${cardLiftY}px)`,
      }}
    >
      {renderPair(
        config.kicker,
        config.mainLead,
        config.mainHighlight,
        0,
        topOpacity,
        topTranslateY
      )}
      {showSub &&
        config.subLead &&
        renderPair(
          config.subKicker,
          config.subLead,
          config.subHighlight,
          24,
          subOpacity,
          subTranslateY
        )}
    </div>
  );
};
