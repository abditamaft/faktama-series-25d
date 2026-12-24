import React from "react";
import { FONT_SANS } from "./fonts";

/**
 * Non-intrusive brand watermark in top-left safe area:
 * ALL CAPS `SUGOINIME` with NO dot/period and clean subtle shadow.
 */
export const WatermarkFaktama: React.FC = () => {
  return (
    <div
      style={{
        position: "absolute",
        top: 64,
        left: 42,
        pointerEvents: "none",
        fontFamily: FONT_SANS,
        fontWeight: 600,
        fontSize: "24px",
        letterSpacing: "0.14em",
        color: "rgba(255, 255, 255, 0.55)",
        lineHeight: 1,
        textShadow: "0 2px 8px rgba(0, 0, 0, 0.55)",
      }}
    >
      SUGOINIME
    </div>
  );
};

export const WatermarkSugoinime = WatermarkFaktama;
