export type ChibiExpression =
  | "senyum"
  | "merem_tenang"
  | "tertawa"
  | "merem"
  | "datar"
  | "sedih"
  | "kaget"
  | "marah"
  | "bicara_O"
  | "menangis"
  | "berkacak_pinggang";

export type ChibiFacing = "front" | "left" | "right";

export type ChibiHairStyle =
  | "comma_messy"
  | "curly_short"
  | "straight_bob"
  | "hijab_layered"
  | "hijab_draped"
  | "spiky_short"
  | "bun";

export type ChibiGlassesStyle = "none" | "square_dark" | "round_thin";

export type ChibiEyeStyle = "female_almond" | "male_calm";

export type ChibiFaceShape = "oval_taper_female" | "soft_taper_male";

export type ChibiEyeLayout = "tight_centered" | "balanced";

export type ChibiOutfitStyle =
  | "hoodie_jacket"
  | "tea_apron"
  | "shirt_jacket"
  | "cardigan_skirt"
  | "koko_sarong"
  | "office_shirt";

export type ChibiHeldProp =
  | "none"
  | "teacup"
  | "radio"
  | "sketchbook"
  | "umbrella";

export type ChibiProp =
  | ChibiHeldProp
  | "tea_cup"
  | "coffee_cup"
  | "flower_bouquet"
  | "phone";

export type ChibiAccessory =
  | "lanyard_id"
  | "pocket"
  | "buttons"
  | "mole"
  | "collar"
  | "sarong_grid"
  | "ear_studs"
  | "hijab_pin"
  | "drawstrings";

export interface ChibiOutfitPalette {
  /** Inner shirt / blouse / tee */
  top: string;
  /** Hoodie / jacket / cardigan / outer layer */
  outer: string;
  /** Pants / skirt / sarong / apron skirt base */
  bottom: string;
  /** Shoes / sneakers / flats */
  shoes: string;
  /** Secondary trim / apron / sole / strings / buttons */
  accent: string;
}

export interface ChibiCharacterProfile {
  id: string;
  displayName: string;
  role?: string;
  skinTone: string;
  /** Slightly darker warm tone for subtle chin/neck cel shadow */
  skinShadow: string;
  blushColor: string;
  eyeColor: string;
  outlineColor: string;
  /** Optional die-cut sticker border color (unused when dieCutBorder is false) */
  stickerBorderColor?: string;
  hairStyle: ChibiHairStyle;
  hairColor: string;
  /** Highlight ribbon color on hair, or inner cream cap accent on hijab */
  hairHighlight: string;
  /** Deep cel shade color for hair/hijab folds */
  hairShadow: string;
  glasses: ChibiGlassesStyle;
  glassesColor?: string;
  /** Eye anatomy preset (female soft almond with wing flick vs male calm half-lidded) */
  eyeStyle?: ChibiEyeStyle;
  /** Face contour geometry (inverted-egg taper for hijabi female vs soft tapered jaw for male) */
  faceShape?: ChibiFaceShape;
  /** Horizontal eye spacing layout (default: tight_centered = 1.0–1.2x eye width gap) */
  eyeLayout?: ChibiEyeLayout;
  outfitStyle: ChibiOutfitStyle;
  outfit: ChibiOutfitPalette;
  accessories?: ChibiAccessory[];
  /** Preferred modular hand-held prop */
  heldProp?: ChibiHeldProp;
  /** Legacy prop alias (kept for backwards compatibility) */
  defaultProp?: ChibiProp;
}

export interface ChibiRenderOptions {
  expression: ChibiExpression;
  facing?: ChibiFacing;
  /** Preferred modular hand-held prop */
  heldProp?: ChibiHeldProp;
  /** Legacy prop override alias */
  prop?: ChibiProp;
  /** Include optional thick white die-cut sticker rim (default FALSE — thin 2.5D mood rim instead!) */
  dieCutBorder?: boolean;
  /** Die-cut border thickness in canvas px when dieCutBorder is true */
  borderWidthPx?: number;
}
