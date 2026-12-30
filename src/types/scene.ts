import type {
  ArmPose,
  CharacterDefinition,
  CharacterExpression,
  CharacterFacing,
  EyeLayout,
  EyeStyle,
  FaceShape,
  HeldProp,
  LegacyProp,
  MotionStyle,
  NpcPlacement,
  OutfitDefinition,
  RimSide,
} from "../characters/types";

export type MoodPreset = "golden_hour" | "midnight_teal" | "overcast_day";

export type CameraPreset =
  | "eye_level"
  | "low_angle"
  | "high_angle"
  | "ots_left"
  | "ots_right";

export type FramingPreset =
  | "hero_waist_up"
  | "thigh_up_opening" // backward-compat alias for hero_waist_up
  | "slow_push_in_crop"
  | "close_up_chest"
  | "full_body_establish"
  | "back_view"
  | "ots_left"
  | "ots_right"
  | "frame_in_frame"
  | "prop_insert_macro"
  | "mirror_reflection"
  | "split_screen_era"
  | "dutch_empty"
  | "low_angle_power"
  | "off_center_left"
  | "off_center_right"
  | "high_angle_top";

export type AtmosphereEffectType =
  | "rain"
  | "petals"
  | "dust_motes"
  | "steam"
  | "fireworks"
  | "splashes";

export interface ExpressionKeyframe {
  /** Frame relative to the start of the shot (0-indexed) */
  frame: number;
  expression: CharacterExpression;
  /** Optional modular hand-held prop override on cue */
  heldProp?: HeldProp;
  /** Legacy prop override alias */
  prop?: LegacyProp;
  /** Optional body language change on cue */
  armPose?: ArmPose;
  motionStyle?: MotionStyle;
}

export interface CharacterPlacement {
  /** Character ID resolved from EpisodeData.cast / cast.json (or story-pack fallback) */
  id: string;
  /** World X position in 3D scene units */
  x: number;
  /** World Y position (feet sit at y = 0) */
  y?: number;
  /** World Z position */
  z: number;
  /** Uniform scale multiplier (default: 1) */
  scale?: number;
  /** Facing direction (supports rear "back" view) */
  facing?: CharacterFacing;
  /** Initial expression/pose for this shot */
  expression: CharacterExpression;
  /** Optional instant animatic expression swaps keyed by shot-local frame */
  expressionKeyframes?: ExpressionKeyframe[];
  /** Named outfit preset key from CharacterDefinition.outfits (default: defaultOutfit) */
  outfit?: string;
  /** Partial outfit field overrides for this shot without editing cast.json */
  outfitOverride?: Partial<OutfitDefinition>;
  /** Preferred modular hand-held prop */
  heldProp?: HeldProp;
  /** Legacy prop override alias */
  prop?: LegacyProp;
  /** Optional arm posture variation */
  armPose?: ArmPose;
  /** Optional warm/cool color multiply tint (e.g. warm cream-gold ghost "#ffdf9e") */
  tintColor?: string;
  /** Optional per-shot face contour preset override */
  faceShape?: FaceShape;
  /** Optional per-shot eye style override */
  eyeStyle?: EyeStyle;
  /** Optional per-shot eye spacing layout override */
  eyeLayout?: EyeLayout;
  /** Override sway amplitude in degrees (default calm: 1.3°) */
  swayDeg?: number;
  /** Deterministic auto-blink every ~3.0–4.5s (default true) */
  autoBlink?: boolean;
  /** Subtle deterministic micro-motion profile */
  motionStyle?: MotionStyle;
  /** Shot-local trigger frame for one-shot impact_pop (1.0 -> 1.035 -> 1.0) */
  motionTriggerFrame?: number;
  /** Character opacity (0..1) for ghost memory silhouettes */
  opacity?: number;
  /** Optional sprite blur in canvas px (for foreground OTS silhouettes) */
  blurPx?: number;
  /** Directional rim highlight side synced to scene mood */
  rimSide?: RimSide;
  /** Show real blurred mirrored reflection below the floor */
  reflect?: boolean;
  /** Travel across the set while the shot plays (walking / running) */
  moveTo?: { x?: number; z?: number; startFrame?: number; endFrame?: number };
  /** Phase offset in radians so multiple characters don't move identically */
  phaseOffset?: number;
  /** Shot-local [start, end) frames where the mouth moves (from word timings) */
  talkRanges?: [number, number][];
  /** Shot-local frame where a soft tear starts rolling down */
  tearStartFrame?: number;
  /** "gold" = warm transparent memory silhouette */
  ghost?: "gold";
}

export interface CameraConfig {
  preset?: CameraPreset;
  /** 16 canonical framing & POV presets (reference/rules/02_camera_pov_and_framing.md) */
  framingPreset?: FramingPreset;
  /** Custom camera start position override [x, y, z] */
  from?: [number, number, number];
  /** Custom camera look-at target [x, y, z] */
  lookAt?: [number, number, number];
  /** Camera dolly zoom percentage (positive = push-in 6%..12%, negative = pull-back) */
  dollyPercent?: number;
  /** Field of view in degrees (default: 38 for vertical framing) */
  fov?: number;
  /** Optional Dutch roll angle in degrees */
  rollDeg?: number;
  /** Enable subtle foreground edge blur ONLY for over-the-shoulder framing */
  otsBlur?: boolean;
  /** Side of the blurred foreground edge when otsBlur is true */
  otsBlurSide?: "left" | "right" | "both";
  /** Pan-reveal: camera starts here and eases into `from` / `lookAt` */
  panFrom?: [number, number, number];
  panLookAt?: [number, number, number];
  /** Duration of the pan-reveal (default 36 frames) */
  panFrames?: number;
  /** Deterministic impact shakes, shot-local frames */
  shake?: { frame: number; durationFrames?: number; strength?: number }[];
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

export type EndingCardMode = "continue" | "finale" | "oneshot";

export interface EndingCardConfig {
  /** Ending variant: continue (next episode), finale (series end), oneshot (standalone end) */
  mode: EndingCardMode;
  /** Optional hero highlight line (bold gold gradient above `teaser`, e.g. short hook phrase) */
  teaserHighlight?: string;
  /** Optional teaser (`continue`), closing line (`finale`), or short reflective line (`oneshot`) */
  teaser?: string;
  /** Optional explicit main label override (e.g. "BERSAMBUNG KE EPISODE 2" or "TAMAT") */
  label?: string;
  /** Used when mode === "continue" and `label` is omitted to produce `BERSAMBUNG KE EPISODE {nextEpisode}` */
  nextEpisode?: number;
  /** Global start frame (inclusive; defaults to ~75 frames before durationInFrames) */
  startFrame?: number;
  /** Global end frame (exclusive; defaults to durationInFrames) */
  endFrame?: number;
  /** Fade-in duration in frames (default 24) */
  fadeInFrames?: number;
  /** Fade-out duration in frames (default 18) */
  fadeOutFrames?: number;
}

export interface LightingDimOutConfig {
  /** Shot-local frame when dim-out starts */
  startFrame: number;
  /** Frames until targetOpacity is reached (default 30) */
  durationFrames?: number;
  /** Final darkness opacity 0..1 (default 0.72) */
  targetOpacity?: number;
  /** Optional tint color (default "#020510") */
  color?: string;
}

export interface SplitScreenPaneConfig {
  mood: MoodPreset;
  setId: SetId;
  characters: CharacterPlacement[];
  npcs?: NpcPlacement[];
  camera?: CameraConfig;
  atmosphere?: AtmosphereConfig[];
  setOptions?: Record<string, unknown>;
  /** Optional compact era label (e.g. "2023" / "2026") */
  label?: string;
  labelColor?: string;
}

export interface SplitScreenConfig {
  /** Split orientation (default "vertical": left vs right) */
  orientation?: "vertical" | "horizontal";
  /** Ratio of first pane (0.25..0.75, default 0.5) */
  splitRatio?: number;
  /** Crisp divider line width in px (default 4) */
  dividerWidthPx?: number;
  /** Crisp divider line color (default "#f8cf4e") */
  dividerColor?: string;
  left: SplitScreenPaneConfig;
  right: SplitScreenPaneConfig;
}

export interface AudioVoConfig {
  src: string;
  volume?: number;
  startFrame?: number;
  durationFrames?: number;
}

export interface AudioBgmConfig {
  src: string;
  baseVolume?: number;
  duckVolume?: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  loop?: boolean;
}

export interface AudioSfxEvent {
  id: string;
  src: string;
  frame: number;
  volume?: number;
  durationFrames?: number;
  /** Procedural recipe name in scripts/build_sfx.py */
  recipe?: string;
  /** Linear volume ramps at the start / end of the cue */
  fadeInFrames?: number;
  fadeOutFrames?: number;
  /** Volume multiplier while narration is speaking (see audio.speech) */
  duck?: number;
  /** Generated clip length in seconds (build_sfx.py) */
  durationSec?: number;
  /** Recipe parameters: intensity, pitch, seed, surface, pace, ... */
  params?: Record<string, string | number | boolean>;
}

export interface EpisodeAudioConfig {
  enabled?: boolean;
  audioAvailable?: boolean;
  vo?: AudioVoConfig;
  bgm?: AudioBgmConfig;
  sfx?: AudioSfxEvent[];
  /** Global [start, end) frames with narration, used to duck SFX */
  speech?: [number, number][];
}

export type SetId =
  | "golden_field"
  | "midnight_void"
  | "kamar_raka"
  | "minimarket"
  | "kedai_naya"
  | "jembatan_stasiun"
  | "toko_radio"
  | "diegetic_insert";

export interface ShotFxConfig {
  /** Dip from black over N frames at the start of the shot */
  fadeInFrames?: number;
  /** Dip to black over the last N frames of the shot */
  fadeOutFrames?: number;
  /** Lightning / lamp / radio-ignite light pulses */
  flashes?: {
    frame: number;
    durationFrames?: number;
    color?: string;
    opacity?: number;
  }[];
  /** Foreground petals sweeping across at the start (memory transition) */
  petalWipeFrames?: number;
  /** Expanding radio-wave rings, anchor in 0..1 screen space */
  radioRings?: { startFrame: number; x?: number; y?: number; color?: string };
  /** Derau radio: bintik dan garis putih yang "menelan" gambar, deterministik */
  staticNoise?: { startFrame: number; durationFrames?: number; opacity?: number };
  /** Warm faded flashback color grade */
  grade?: "memory";
}

export interface ShotConfig {
  id: string;
  /** Starting global frame (inclusive) */
  startFrame: number;
  /** Duration in frames (recommended 75–120 = 2.5–4s @ 30fps) */
  durationInFrames: number;
  /** Mood lighting preset */
  mood: MoodPreset;
  /** Set component ID registered in src/sets/index.ts */
  setId: SetId;
  /** Main characters placed in this shot */
  characters: CharacterPlacement[];
  /** Data-driven background/midground NPCs (never hardcoded inside sets) */
  npcs?: NpcPlacement[];
  /** Optional split-screen dual-era composition */
  splitScreen?: SplitScreenConfig;
  /** Optional dramatic dim-out overlay above 3D world and below typography */
  lightingDimOut?: LightingDimOutConfig;
  /** Camera dolly and framing */
  camera?: CameraConfig;
  /** Modular atmosphere layers */
  atmosphere?: AtmosphereConfig[];
  /** Dual-font bottom-safe subtitles */
  subtitles?: SubtitleSegment[];
  /** Optional per-shot upper-third Hook Title Card */
  hookTitle?: HookTitleConfig;
  /** Hide episode-level HookTitleCard during this shot to avoid overlap */
  hideHookTitle?: boolean;
  /** Transitions and light reactions layered above the 3D world */
  fx?: ShotFxConfig;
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
  /** Optional story-specific parametric cast definitions (overrides defaults) */
  cast?: Record<string, CharacterDefinition>;
  /** "unified3d" = compositor bloom + ACES + grain (rules/10); wajib untuk episode baru */
  lookdev?: "unified3d";
  /** Optional story-pack identifier (e.g. "hujan_dua_tahun") */
  storySlug?: string;
  /** Persistent episode-level Hook Title Card (can span across hard-cuts) */
  hookTitle?: HookTitleConfig;
  /** Optional reusable Ending Card (`continue` | `finale` | `oneshot`) */
  endingCard?: EndingCardConfig;
  /** Optional modular audio configuration */
  audio?: EpisodeAudioConfig;
  shots: ShotConfig[];
}
