import type {
  ChibiExpression,
  ChibiEyeLayout,
  ChibiFaceShape,
  ChibiFacing,
  ChibiHeldProp,
  ChibiProp,
} from "../characters/types";

export type MoodPreset = "golden_hour" | "midnight_teal";

export type CameraPreset =
  | "eye_level"
  | "low_angle"
  | "high_angle"
  | "ots_left"
  | "ots_right";

export type FramingPreset =
  | "hero_waist_up"
  | "thigh_up_opening"
  | "slow_push_in_crop"
  | "close_up_chest"
  | "full_body_establish";

export type AtmosphereEffectType =
  | "rain"
  | "petals"
  | "dust_motes"
  | "steam"
  | "fireworks";

export interface ExpressionKeyframe {
  /** Frame relative to the start of the shot (0-indexed) */
  frame: number;
  expression: ChibiExpression;
  /** Optional modular hand-held prop override on cue */
  heldProp?: ChibiHeldProp;
  /** Legacy prop override alias */
  prop?: ChibiProp;
}

export interface CharacterPlacement {
  /** Character ID from src/characters/registry.ts */
  id: string;
  /** World X position in 3D scene units */
  x: number;
  /** World Y position (feet sit at y = 0) */
  y?: number;
  /** World Z position */
  z: number;
  /** Uniform scale multiplier (default: 1) */
  scale?: number;
  /** Facing direction */
  facing?: ChibiFacing;
  /** Initial expression/pose for this shot */
  expression: ChibiExpression;
  /** Optional instant animatic expression swaps keyed by shot-local frame */
  expressionKeyframes?: ExpressionKeyframe[];
  /** Preferred modular hand-held prop ("none" | "teacup" | "radio" | "sketchbook" | "umbrella") */
  heldProp?: ChibiHeldProp;
  /** Legacy prop override alias */
  prop?: ChibiProp;
  /** Optional per-shot face contour preset override */
  faceShape?: ChibiFaceShape;
  /** Optional per-shot eye spacing layout override */
  eyeLayout?: ChibiEyeLayout;
  /** Override sway amplitude in degrees (default 1.8°, range 1.5°–2°) */
  swayDeg?: number;
  /** Show real blurred mirrored reflection below the floor */
  reflect?: boolean;
  /** Phase offset in radians so multiple characters don't move identically */
  phaseOffset?: number;
}

export interface CameraConfig {
  preset?: CameraPreset;
  /** Optional framing preset documented in reference/STYLE_BIBLE.md */
  framingPreset?: FramingPreset;
  /** Custom camera start position override [x, y, z] */
  from?: [number, number, number];
  /** Custom camera look-at target [x, y, z] */
  lookAt?: [number, number, number];
  /** Camera dolly zoom percentage (positive = push-in 6%..12%, negative = pull-back) */
  dollyPercent?: number;
  /** Field of view in degrees (default: 38 for vertical framing) */
  fov?: number;
  /** Enable subtle foreground edge blur ONLY for over-the-shoulder framing */
  otsBlur?: boolean;
  /** Side of the blurred foreground edge when otsBlur is true */
  otsBlurSide?: "left" | "right" | "both";
}

export interface AtmosphereConfig {
  type: AtmosphereEffectType;
  /** Relative density/intensity (0.2 – 2.0, default 1.0) */
  intensity?: number;
  /** Optional accent color override */
  color?: string;
  /** Optional normalized screen anchor or world origin [x, y, z] */
  origin?: [number, number, number];
}

export interface SubtitleSegment {
  /** Frame relative to shot start (inclusive) */
  startFrame: number;
  /** Frame relative to shot start (exclusive) */
  endFrame: number;
  /** Short 2–3 word phrase */
  text: string;
  /** Words in `text` rendered in golden serif italic (#f8cf4e) */
  highlightWords?: string[];
}

export interface HookTitleConfig {
  /** Small top white sans line (e.g. "dua tahun lalu") */
  kicker?: string;
  /** Big white sans phrase before highlighted italic word */
  mainLead: string;
  /** Highlighted golden serif italic word(s) on the main line */
  mainHighlight?: string;
  /** Optional second block for paired contrast hooks */
  subKicker?: string;
  subLead?: string;
  subHighlight?: string;
  /** Global start/end frames (when attached to EpisodeData) or shot-local frames */
  startFrame?: number;
  endFrame?: number;
  /** Optional global frame when the second contrast line joins underneath */
  subRevealFrame?: number;
}

export interface AudioVoConfig {
  /** Public-relative path (e.g. "vo/eps01.mp3") or absolute URL */
  src: string;
  /** Playback volume (0..1, default 1.0) */
  volume?: number;
  /** Global frame where VO starts (default 0) */
  startFrame?: number;
  /** Optional duration in frames used to drive BGM auto-ducking window */
  durationFrames?: number;
}

export interface AudioBgmConfig {
  /** Public-relative path (e.g. "audio/bgm/theme_rain.mp3") or absolute URL */
  src: string;
  /** Base volume when VO is silent (default 0.28) */
  baseVolume?: number;
  /** Ducked volume while VO is playing (default 0.09) */
  duckVolume?: number;
  /** Fade-in length in frames (default 24) */
  fadeInFrames?: number;
  /** Fade-out length in frames (default 36) */
  fadeOutFrames?: number;
  /** Optional loop toggle (default true) */
  loop?: boolean;
}

export interface AudioSfxEvent {
  /** Stable identifier (e.g. "radio_static", "glass_crack", "rain_loop") */
  id: string;
  /** Public-relative path (e.g. "audio/sfx/glass_crack.mp3") or absolute URL */
  src: string;
  /** Global start frame */
  frame: number;
  /** Playback volume (0..1, default 0.65) */
  volume?: number;
  /** Optional clip length in frames */
  durationFrames?: number;
  /**
   * Optional procedural recipe name in scripts/build_sfx.py
   * (e.g. "rain_ambience", "radio_static"). When set, running
   * `python scripts/build_sfx.py <scenes.json>` generates the .wav at `src`.
   * Metadata only at render time; AudioTrackLayer ignores it.
   */
  recipe?: string;
  /** Optional generated clip length in seconds (build_sfx.py) */
  durationSec?: number;
  /** Optional recipe parameters: intensity, pitch, seed, surface, pace, ... */
  params?: Record<string, string | number | boolean>;
}

export interface EpisodeAudioConfig {
  /** Master toggle for audio layer (false = silent mode) */
  enabled?: boolean;
  /** Explicit availability guard so ungenerated audio never breaks Studio/render */
  audioAvailable?: boolean;
  vo?: AudioVoConfig;
  bgm?: AudioBgmConfig;
  sfx?: AudioSfxEvent[];
}

export type SetId =
  | "golden_field"
  | "midnight_void"
  | "kamar_raka"
  | "minimarket"
  | "kedai_naya"
  | "jembatan_stasiun";

export interface ShotConfig {
  id: string;
  /** Starting global frame (inclusive) */
  startFrame: number;
  /** Duration in frames (typically 60–150 = 2–5s @ 30fps) */
  durationInFrames: number;
  /** Mood lighting preset */
  mood: MoodPreset;
  /** Set component ID registered in src/sets/index.ts */
  setId: SetId;
  /** Characters placed in this shot */
  characters: CharacterPlacement[];
  /** Camera dolly and framing */
  camera?: CameraConfig;
  /** Modular atmosphere layers */
  atmosphere?: AtmosphereConfig[];
  /** Dual-font bottom-safe subtitles */
  subtitles?: SubtitleSegment[];
  /** Optional per-shot upper-third Hook Title Card */
  hookTitle?: HookTitleConfig;
  /** Optional per-shot set props (e.g. { era: "2023" | "2026" }) */
  setOptions?: Record<string, unknown>;
}

export interface EpisodeData {
  title: string;
  series: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  showWatermark?: boolean;
  /** Persistent episode-level Hook Title Card (can span across hard-cuts) */
  hookTitle?: HookTitleConfig;
  /** Optional modular audio configuration (Stage 2) */
  audio?: EpisodeAudioConfig;
  shots: ShotConfig[];
}
