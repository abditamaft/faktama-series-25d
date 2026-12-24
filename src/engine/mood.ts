import type { MoodPreset } from "../types/scene";

export interface MoodTheme {
  id: MoodPreset;
  /** Sky vertical gradient stops (horizon → low → mid → zenith) */
  skyHorizon: string;
  skyLow: string;
  skyMid: string;
  skyZenith: string;
  /** Fog matching horizon atmospheric depth */
  fogColor: string;
  fogNear: number;
  fogFar: number;
  /** Hemisphere light */
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  /** Primary directional key light */
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  /** Warm/cool rim light behind standee edges */
  rimColor: string;
  rimIntensity: number;
  rimPosition: [number, number, number];
  /** Balanced standee self-illumination so cel colors stay rich & legible */
  characterEmissiveIntensity: number;
  /** Thin 2.5D edge rim tint synced to scene lighting */
  characterRimTint: string;
  characterRimOpacity: number;
  /** Thin 2.5D extrusion edge base color synced to scene mood */
  standeeEdgeColor: string;
  /** Low soft atmospheric sun bloom settings (golden_hour only) */
  showSun: boolean;
  sunColor: string;
  sunGlowColor: string;
  sunPosition: [number, number, number];
  /** Lightweight CSS vignette overlay */
  vignetteGradient: string;
  /** Scene clear/background color */
  backgroundColor: string;
}

export const MOOD_THEMES: Record<MoodPreset, MoodTheme> = {
  golden_hour: {
    id: "golden_hour",
    // Nostalgic dusk palette: deep mauve zenith → rose-coral → amber-peach → warm cream
    skyHorizon: "#fce5b4",
    skyLow: "#f0ad70",
    skyMid: "#b9757e",
    skyZenith: "#4e2e4f",
    fogColor: "#ebb487",
    fogNear: 5.5,
    fogFar: 20,
    hemiSky: "#f2c6b4",
    hemiGround: "#6f5b3a",
    hemiIntensity: 1.08,
    keyColor: "#ffdfac",
    keyIntensity: 1.85,
    keyPosition: [-4.2, 3.8, 4.4],
    rimColor: "#ffdca0",
    rimIntensity: 2.0,
    rimPosition: [-2.4, 2.0, -3.2],
    characterEmissiveIntensity: 0.44,
    characterRimTint: "#ffdca0",
    characterRimOpacity: 0.92,
    standeeEdgeColor: "#ffdca0",
    showSun: true,
    sunColor: "#fff4d8",
    sunGlowColor: "#f6bd78",
    sunPosition: [-1.45, 1.55, -8.5],
    vignetteGradient:
      "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 54%, rgba(44,20,36,0.42) 100%)",
    backgroundColor: "#4e2e4f",
  },
  midnight_teal: {
    id: "midnight_teal",
    skyHorizon: "#132752",
    skyLow: "#0b1938",
    skyMid: "#060e26",
    skyZenith: "#030612",
    fogColor: "#050c22",
    fogNear: 6.5,
    fogFar: 22,
    hemiSky: "#4d78b8",
    hemiGround: "#081228",
    hemiIntensity: 0.68,
    keyColor: "#9cc0f2",
    keyIntensity: 1.25,
    keyPosition: [3.0, 4.4, 4.2],
    rimColor: "#6f96c8",
    rimIntensity: 1.8,
    rimPosition: [-2.8, 2.0, -3.2],
    characterEmissiveIntensity: 0.56,
    characterRimTint: "#6f96c8",
    characterRimOpacity: 0.88,
    standeeEdgeColor: "#6f96c8",
    showSun: false,
    sunColor: "#9ecfff",
    sunGlowColor: "#2e5c9e",
    sunPosition: [0, 3, -10],
    vignetteGradient:
      "radial-gradient(ellipse at 50% 48%, rgba(2,6,18,0) 44%, rgba(1,4,14,0.72) 100%)",
    backgroundColor: "#040818",
  },
};
