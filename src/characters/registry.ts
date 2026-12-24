import type { ChibiCharacterProfile } from "./types";

/**
 * Original character roster for "Hujan di Dua Tahun" (Faktama Series 2.5D).
 * Redesigned for 100% original silhouettes distinct from reference screenshots:
 * - Raka: dark brown-black messy comma hair, NO glasses, slate-navy hoodie jacket, clean rounded sneakers
 * - Naya: cream-sage layered asymmetrical hijab, NO mole, warm tea-shop apron cardigan, warm teacup prop
 */
export const RAKA: ChibiCharacterProfile = {
  id: "raka",
  displayName: "Raka",
  role: "Pekerja kota",
  skinTone: "#ecc4a7",
  skinShadow: "#cfa184",
  blushColor: "#ee8e86",
  eyeColor: "#3c2820",
  outlineColor: "#1b161e",
  hairStyle: "comma_messy",
  hairColor: "#281e1c", // deep dark espresso-black
  hairHighlight: "#5e4942",
  hairShadow: "#140e0d",
  glasses: "none",
  eyeStyle: "male_calm",
  faceShape: "soft_taper_male",
  eyeLayout: "tight_centered",
  outfitStyle: "hoodie_jacket",
  outfit: {
    top: "#c4cdd8", // muted heather gray inner tee
    outer: "#35465e", // slate-navy hoodie jacket
    bottom: "#232c3a", // charcoal tapered pants
    shoes: "#2a323f", // slate sneaker upper
    accent: "#ece6dc", // drawstrings & cream sneaker sole
  },
  accessories: ["drawstrings", "pocket"],
  heldProp: "none",
  defaultProp: "none",
};

export const NAYA: ChibiCharacterProfile = {
  id: "naya",
  displayName: "Naya",
  role: "Penjaga kedai teh bukit",
  skinTone: "#f7dcc7",
  skinShadow: "#dbb79c",
  blushColor: "#f09488",
  eyeColor: "#573220",
  outlineColor: "#231719",
  hairStyle: "hijab_layered",
  hairColor: "#8ea393", // calm dusty sage hijab
  hairHighlight: "#f3eadb", // warm cream-oat inner cap & highlight
  hairShadow: "#5e7464", // soft cel fold shadow
  glasses: "none",
  eyeStyle: "female_almond",
  faceShape: "oval_taper_female",
  eyeLayout: "tight_centered",
  outfitStyle: "tea_apron",
  outfit: {
    top: "#f6ece0", // cream knit sleeve/blouse
    outer: "#c48c62", // warm caramel cardigan
    bottom: "#6d5244", // warm cocoa-linen skirt
    shoes: "#3d2822",
    accent: "#e2cfb8", // tea-shop apron linen + tiny pin
  },
  accessories: ["hijab_pin", "buttons"],
  heldProp: "teacup",
  defaultProp: "teacup",
};

const characterMap = new Map<string, ChibiCharacterProfile>([
  [RAKA.id, RAKA],
  [NAYA.id, NAYA],
]);

export function registerCharacter(profile: ChibiCharacterProfile): void {
  characterMap.set(profile.id, profile);
}

export function getCharacter(id: string): ChibiCharacterProfile {
  const found = characterMap.get(id);
  if (!found) {
    throw new Error(
      `Unknown character id "${id}". Registered: ${Array.from(characterMap.keys()).join(", ")}`
    );
  }
  return found;
}

export function listCharacters(): ChibiCharacterProfile[] {
  return Array.from(characterMap.values());
}
