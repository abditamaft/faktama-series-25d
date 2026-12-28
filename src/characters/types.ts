export type CharacterExpression =
  | "senyum"
  | "merem_tenang"
  | "tertawa"
  | "merem"
  | "datar"
  | "sedih"
  | "kaget"
  | "marah"
  | "bicara_O"
  | "kaget_tertahan"
  | "sendu"
  | "menangis"
  | "berkacak_pinggang";

export type CharacterFacing = "front" | "left" | "right" | "back";

export type TopStyle =
  | "blouse_collar"
  | "crewneck_tee"
  | "shirt_button"
  | "sweater_knit"
  | "hoodie"
  | "kurta";

export type OuterStyle =
  | "none"
  | "cardigan"
  | "field_jacket"
  | "coat_long"
  | "flannel_open"
  | "denim_jacket"
  | "blazer"
  | "apron";

export type BottomStyle = "pleated_skirt" | "trousers" | "jeans" | "shorts";

export type ShoeStyle = "sneakers" | "loafers" | "boots";

export interface OutfitDefinition {
  topStyle: TopStyle;
  topColor: string;
  outerStyle: OuterStyle;
  outerColor: string;
  scarfColor?: string | null;
  bottomStyle: BottomStyle;
  bottomColor: string;
  shoeStyle: ShoeStyle;
  shoeColor: string;
  bagStrapColor?: string | null;
  /** Optional trim/apron/drawstring/sole accent color */
  accentColor?: string | null;
}

export type FaceShape = "oval_taper_female" | "soft_taper_male" | "round_soft";

export type EyeStyle =
  | "female_almond"
  | "male_calm"
  | "sharp_cool"
  | "cheerful_round";

export type EyeLayout = "tight_centered" | "balanced";

export type HairStyle =
  | "bob_layered"
  | "ponytail"
  | "long_straight"
  | "wolf_cut"
  | "comma"
  | "short_textured"
  | "bun"
  | "hijab_layered"
  | "hijab_simple";

export type HairAccessory =
  | "none"
  | "ribbon_clip"
  | "hairpin"
  | "glasses_round"
  | "glasses_rect"
  | "cap"
  | "peci"
  | "headband";

export interface CharacterHair {
  style: HairStyle;
  color: string;
  highlightColor?: string;
  shadowColor?: string;
  accessory?: HairAccessory;
  accessoryColor?: string;
}

export interface CharacterEyeColors {
  upper: string;
  lower: string;
}

export type HeldProp =
  | "none"
  | "teacup"
  | "radio"
  | "sketchbook"
  | "umbrella"
  | "phone"
  | "cold_coffee"
  | "portable_radio"
  | "umbrella_closed"
  | "motor_key";

export type LegacyProp =
  | HeldProp
  | "tea_cup"
  | "coffee_cup"
  | "flower_bouquet";

export interface CharacterDefinition {
  id: string;
  displayName: string;
  storySlug?: string;
  gender: "male" | "female";
  skinTone: string;
  skinShadow?: string;
  blushColor?: string;
  outlineColor?: string;
  stickerBorderColor?: string;
  faceShape: FaceShape;
  eyeStyle: EyeStyle;
  eyeLayout: "tight_centered";
  eyeColors: CharacterEyeColors;
  /** Optional subtle under-eye fatigue lines rendered on sad/flat expressions */
  tiredLines?: boolean;
  /** Optional tiny beauty mark (default false) */
  mole?: boolean;
  hair: CharacterHair;
  defaultOutfit: OutfitDefinition;
  outfits?: Record<string, OutfitDefinition>;
  defaultHeldProp?: HeldProp;
}

export type MotionStyle =
  | "calm"
  | "walk_bob"
  | "run_bob"
  | "tremble"
  | "impact_pop";

export type RimSide = "left" | "right" | "top" | "both";

export type ArmPose =
  | "default_calm"
  | "hold_prop"
  | "hands_down"
  | "hands_chest"
  | "hand_reach"
  | "run_swing"
  | "crossed"
  | "hold_umbrella_radio";

export type NpcArchetype =
  | "casual"
  | "cashier"
  | "office_worker"
  | "student"
  | "vendor"
  | "neighbor_elder"
  | "commuter";

export type NpcHairOrHat =
  | "short"
  | "bob"
  | "ponytail"
  | "cap"
  | "peci"
  | "hijab_simple";

export type NpcAction = "idle" | "idle_talk" | "walk_across" | "seated_wait";

export type NpcLayer = "behind_glass" | "midground" | "background";

export interface NpcPlacement {
  id: string;
  archetype: NpcArchetype;
  gender: "male" | "female";
  hairOrHat: NpcHairOrHat;
  outfitColor: string;
  position: [number, number, number];
  facing: CharacterFacing;
  action: NpcAction;
  walkSpeed?: number;
  heldProp?: HeldProp;
  layer?: NpcLayer;
  blurPx?: number;
  opacity?: number;
  scale?: number;
  seed: number;
}

export interface CharacterRenderOptions {
  expression: CharacterExpression;
  facing?: CharacterFacing;
  outfit?: OutfitDefinition;
  heldProp?: HeldProp;
  /** Legacy prop override alias */
  prop?: LegacyProp;
  /** Optional arm posture override */
  armPose?: ArmPose;
  /** Deterministic closed-eyelid blink while keeping mouth/brows unchanged */
  blink?: boolean;
  /** Optional cached Gaussian blur in canvas px (for OTS foreground / distant NPCs) */
  blurPx?: number;
  /** Walk/run cycle pose: 0 = standing, 1..8 = cycle pose */
  gait?: number;
  /** Use the running pose table instead of the walking one */
  running?: boolean;
  /** Small open mouth for lip movement while this character is speaking */
  mouthOpen?: boolean;
  /** Thin one-sided rim light baked next to the ink outline */
  rimSide?: RimSide;
  rimColor?: string;
  /** Warm transparent memory silhouette (ending ghost) */
  goldSilhouette?: boolean;
  /** Soft directional self-shading on the side facing away from the key light */
  shade?: { side: "left" | "right" | "bottom"; color: string; strength: number };
  /** Warm lamp light bleeding through the lower umbrella canopy */
  canopyGlow?: string;
}

// Backward-compatibility type aliases
export type ChibiExpression = CharacterExpression;
export type ChibiFacing = CharacterFacing;
export type ChibiEyeStyle = EyeStyle;
export type ChibiFaceShape = FaceShape;
export type ChibiEyeLayout = EyeLayout;
export type ChibiHeldProp = HeldProp;
export type ChibiProp = LegacyProp;
export type ChibiCharacterProfile = CharacterDefinition;
export type ChibiRenderOptions = CharacterRenderOptions;
