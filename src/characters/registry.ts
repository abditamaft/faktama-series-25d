import type { CharacterDefinition, OutfitDefinition } from "./types";

/**
 * Parametric story-pack presets (decoupled from engine defaults).
 * New stories MUST define their own `episodes/<slug>/cast.json` instead of
 * reusing Naya/Raka.
 */
export const HUJAN_DUA_TAHUN_CAST: Record<string, CharacterDefinition> = {
  naya: {
    id: "naya",
    displayName: "Naya",
    storySlug: "hujan_dua_tahun",
    gender: "female",
    skinTone: "#f7dcc7",
    skinShadow: "#dbb79c",
    blushColor: "#f09488",
    outlineColor: "#231719",
    faceShape: "oval_taper_female",
    eyeStyle: "female_almond",
    eyeLayout: "tight_centered",
    eyeColors: {
      upper: "#1d100c",
      lower: "#c9884a",
    },
    hair: {
      style: "bob_layered",
      color: "#2b1b17",
      highlightColor: "#66463b",
      shadowColor: "#170d0b",
      accessory: "ribbon_clip",
      accessoryColor: "#c86d4d",
    },
    defaultOutfit: {
      topStyle: "blouse_collar",
      topColor: "#fbf6ef",
      outerStyle: "cardigan",
      outerColor: "#bda087",
      scarfColor: null,
      bottomStyle: "pleated_skirt",
      bottomColor: "#b86b64",
      shoeStyle: "loafers",
      shoeColor: "#3d2822",
      bagStrapColor: null,
      accentColor: "#e6d6c3",
    },
    outfits: {
      cafe_2023: {
        topStyle: "blouse_collar",
        topColor: "#fbf6ef",
        outerStyle: "cardigan",
        outerColor: "#bda087",
        scarfColor: null,
        bottomStyle: "pleated_skirt",
        bottomColor: "#b86b64",
        shoeStyle: "loafers",
        shoeColor: "#3d2822",
        bagStrapColor: null,
        accentColor: "#e6d6c3",
      },
      winter_2023: {
        topStyle: "sweater_knit",
        topColor: "#efe4d8",
        outerStyle: "coat_long",
        outerColor: "#c2a280",
        scarfColor: "#702634",
        bottomStyle: "pleated_skirt",
        bottomColor: "#4a3230",
        shoeStyle: "boots",
        shoeColor: "#2f1e1a",
        bagStrapColor: null,
        accentColor: "#d9c2a8",
      },
    },
    defaultHeldProp: "teacup",
  },
  raka: {
    id: "raka",
    displayName: "Raka",
    storySlug: "hujan_dua_tahun",
    gender: "male",
    skinTone: "#ecc4a7",
    skinShadow: "#cfa184",
    blushColor: "#ee8e86",
    outlineColor: "#1b161e",
    faceShape: "soft_taper_male",
    eyeStyle: "male_calm",
    eyeLayout: "tight_centered",
    eyeColors: {
      upper: "#18141c",
      lower: "#8d6342",
    },
    tiredLines: true,
    hair: {
      style: "wolf_cut",
      color: "#171c26",
      highlightColor: "#3c4b66",
      shadowColor: "#0c1017",
      accessory: "none",
    },
    defaultOutfit: {
      topStyle: "crewneck_tee",
      topColor: "#1d2028",
      outerStyle: "field_jacket",
      outerColor: "#3f473e",
      scarfColor: null,
      bottomStyle: "trousers",
      bottomColor: "#222730",
      shoeStyle: "sneakers",
      shoeColor: "#2c313b",
      bagStrapColor: "#171a20",
      accentColor: "#d7d0c4",
    },
    outfits: {
      commute_2026: {
        topStyle: "crewneck_tee",
        topColor: "#1d2028",
        outerStyle: "field_jacket",
        outerColor: "#3f473e",
        scarfColor: null,
        bottomStyle: "trousers",
        bottomColor: "#222730",
        shoeStyle: "sneakers",
        shoeColor: "#2c313b",
        bagStrapColor: "#171a20",
        accentColor: "#d7d0c4",
      },
      home_night: {
        topStyle: "crewneck_tee",
        topColor: "#f3f0ea",
        outerStyle: "flannel_open",
        outerColor: "#5e2733",
        scarfColor: null,
        bottomStyle: "trousers",
        bottomColor: "#232a36",
        shoeStyle: "sneakers",
        shoeColor: "#363b45",
        bagStrapColor: null,
        accentColor: "#252933",
      },
      flashback_2023: {
        topStyle: "crewneck_tee",
        topColor: "#f0e3ce",
        outerStyle: "denim_jacket",
        outerColor: "#5a7a9a",
        scarfColor: null,
        bottomStyle: "jeans",
        bottomColor: "#3c5470",
        shoeStyle: "sneakers",
        shoeColor: "#3b322e",
        bagStrapColor: "#6e4e35",
        accentColor: "#ebe2d2",
      },
    },
    defaultHeldProp: "none",
  },
};

export const STORY_PACKS: Record<string, Record<string, CharacterDefinition>> = {
  hujan_dua_tahun: HUJAN_DUA_TAHUN_CAST,
};

const characterMap = new Map<string, CharacterDefinition>();

export function registerCharacter(def: CharacterDefinition): void {
  characterMap.set(def.id, def);
}

export function registerCastPack(cast: Record<string, CharacterDefinition>): void {
  for (const def of Object.values(cast)) {
    characterMap.set(def.id, def);
  }
}

export function resolveCharacter(
  id: string,
  episodeCast?: Record<string, CharacterDefinition>,
  storyPackId?: string
): CharacterDefinition {
  if (episodeCast && episodeCast[id]) {
    return episodeCast[id];
  }
  const registered = characterMap.get(id);
  if (registered) {
    return registered;
  }
  if (storyPackId && STORY_PACKS[storyPackId]?.[id]) {
    return STORY_PACKS[storyPackId][id];
  }
  // Fallback lookup across story packs only for backwards-compatible demos (e.g. demo_scenes.json)
  for (const pack of Object.values(STORY_PACKS)) {
    if (pack[id]) {
      return pack[id];
    }
  }
  const known = Array.from(
    new Set([
      ...Object.keys(episodeCast ?? {}),
      ...characterMap.keys(),
      ...Object.values(STORY_PACKS).flatMap((p) => Object.keys(p)),
    ])
  );
  throw new Error(
    `Unknown character id "${id}". Provide it in EpisodeData.cast / cast.json or register it. Known: ${known.join(", ")}`
  );
}

export function getCharacter(id: string): CharacterDefinition {
  return resolveCharacter(id);
}

export function resolveCharacterOutfit(
  def: CharacterDefinition,
  outfitKey?: string,
  outfitOverride?: Partial<OutfitDefinition>
): OutfitDefinition {
  const base: OutfitDefinition =
    outfitKey && outfitKey !== "default" && def.outfits?.[outfitKey]
      ? def.outfits[outfitKey]
      : def.defaultOutfit;

  if (!outfitOverride) return base;

  const merged: OutfitDefinition = { ...base };
  (Object.keys(outfitOverride) as Array<keyof OutfitDefinition>).forEach(
    (key) => {
      const val = outfitOverride[key];
      if (val !== undefined) {
        (merged as unknown as Record<string, unknown>)[key] = val;
      }
    }
  );
  return merged;
}

export function listCharacters(
  episodeCast?: Record<string, CharacterDefinition>
): CharacterDefinition[] {
  const map = new Map<string, CharacterDefinition>();
  for (const [k, v] of characterMap.entries()) map.set(k, v);
  if (episodeCast) {
    for (const [k, v] of Object.entries(episodeCast)) map.set(k, v);
  }
  return Array.from(map.values());
}
