import React, { useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { CutoutCharacter25D } from "../engine/CutoutCharacter25D";
import type { MoodTheme } from "../engine/mood";
import type {
  CharacterDefinition,
  CharacterExpression,
  HairAccessory,
  HairStyle,
  MotionStyle,
  NpcArchetype,
  NpcPlacement,
  OutfitDefinition,
} from "./types";

function seeded01(seed: number): number {
  const x = Math.sin(seed * 91.7 + 419.3) * 29712.1357;
  return x - Math.floor(x);
}

function hexToRgb(hex: string): [number, number, number] | null {
  const c = hex.trim().replace(/^#/, "");
  if (c.length === 3) {
    return [
      parseInt(c[0] + c[0], 16),
      parseInt(c[1] + c[1], 16),
      parseInt(c[2] + c[2], 16),
    ];
  }
  if (c.length >= 6) {
    return [
      parseInt(c.slice(0, 2), 16),
      parseInt(c.slice(2, 4), 16),
      parseInt(c.slice(4, 6), 16),
    ];
  }
  return null;
}

function desaturateHex(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const lum = rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114;
  const mix = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v + (lum - v) * amount)));
  return (
    "#" +
    [mix(rgb[0]), mix(rgb[1]), mix(rgb[2])]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

function mapHairAndAccessory(
  npc: NpcPlacement
): { style: HairStyle; accessory: HairAccessory; color: string; accessoryColor?: string } {
  const hairPalette = ["#1f1b1c", "#2d201c", "#191f2a", "#3a2923", "#252124"];
  const baseHair = hairPalette[Math.abs(Math.round(npc.seed)) % hairPalette.length];

  switch (npc.hairOrHat) {
    case "bob":
      return { style: "bob_layered", accessory: "none", color: baseHair };
    case "ponytail":
      return { style: "ponytail", accessory: "none", color: baseHair };
    case "hijab_simple":
      return {
        style: "hijab_simple",
        accessory: "none",
        color: desaturateHex(npc.outfitColor, 0.35),
      };
    case "cap":
      return {
        style: "short_textured",
        accessory: "cap",
        color: baseHair,
        accessoryColor: desaturateHex("#3b4658", 0.28),
      };
    case "peci":
      return {
        style: "short_textured",
        accessory: "peci",
        color: baseHair,
        accessoryColor: "#1d1d22",
      };
    case "short":
    default:
      return {
        style: npc.seed % 2 === 0 ? "short_textured" : "comma",
        accessory: "none",
        color: baseHair,
      };
  }
}

function buildArchetypeOutfit(
  archetype: NpcArchetype,
  gender: "male" | "female",
  baseColor: string,
  desat: number
): OutfitDefinition {
  const c = desaturateHex(baseColor, desat);
  const darkPants = desaturateHex("#2b303a", desat + 0.15);
  const lightTop = desaturateHex("#dad5cd", desat + 0.1);
  const shoe = "#272426";

  switch (archetype) {
    case "cashier":
      return {
        topStyle: "shirt_button",
        topColor: lightTop,
        outerStyle: "apron",
        outerColor: c,
        bottomStyle: "trousers",
        bottomColor: darkPants,
        shoeStyle: "sneakers",
        shoeColor: shoe,
      };
    case "office_worker":
      return {
        topStyle: "shirt_button",
        topColor: lightTop,
        outerStyle: "blazer",
        outerColor: c,
        bottomStyle: "trousers",
        bottomColor: darkPants,
        shoeStyle: "loafers",
        shoeColor: "#2e2420",
        bagStrapColor: "#262220",
      };
    case "student":
      return {
        topStyle: gender === "female" ? "blouse_collar" : "shirt_button",
        topColor: lightTop,
        outerStyle: gender === "female" ? "cardigan" : "none",
        outerColor: c,
        bottomStyle: gender === "female" ? "pleated_skirt" : "trousers",
        bottomColor: c,
        shoeStyle: "sneakers",
        shoeColor: "#2c3138",
        bagStrapColor: "#333842",
      };
    case "vendor":
      return {
        topStyle: "crewneck_tee",
        topColor: c,
        outerStyle: "apron",
        outerColor: desaturateHex("#5c4a3c", desat + 0.1),
        bottomStyle: "trousers",
        bottomColor: darkPants,
        shoeStyle: "loafers",
        shoeColor: "#2d2520",
      };
    case "neighbor_elder":
      return gender === "male"
        ? {
            topStyle: "kurta",
            topColor: c,
            outerStyle: "none",
            outerColor: c,
            bottomStyle: "trousers",
            bottomColor: desaturateHex("#34302d", desat + 0.1),
            shoeStyle: "loafers",
            shoeColor: "#322622",
          }
        : {
            topStyle: "blouse_collar",
            topColor: lightTop,
            outerStyle: "cardigan",
            outerColor: c,
            bottomStyle: "pleated_skirt",
            bottomColor: desaturateHex("#4c423f", desat + 0.1),
            shoeStyle: "loafers",
            shoeColor: "#322622",
          };
    case "commuter":
      return {
        topStyle: "crewneck_tee",
        topColor: desaturateHex("#c7c4be", desat),
        outerStyle: "field_jacket",
        outerColor: c,
        bottomStyle: "jeans",
        bottomColor: desaturateHex("#354454", desat + 0.15),
        shoeStyle: "sneakers",
        shoeColor: "#282c34",
        bagStrapColor: "#1f2228",
      };
    case "casual":
    default:
      return {
        topStyle: "crewneck_tee",
        topColor: c,
        outerStyle: "none",
        outerColor: c,
        bottomStyle: "jeans",
        bottomColor: desaturateHex("#394654", desat + 0.12),
        shoeStyle: "sneakers",
        shoeColor: "#2d323a",
      };
  }
}

export interface NpcFigureProps {
  npc: NpcPlacement;
  mood: MoodTheme;
}

/**
 * Data-driven dynamic background/midground NPC renderer.
 * Driven strictly by `shot.npcs[]` (never hardcoded into 3D set files):
 * - Automatically muted/desaturated by layer so heroes stay focal
 * - Inherits scene mood lighting & directional rim tint
 * - Deterministic autoBlink, idle_talk mouth toggle, walk_across, and seated_wait
 */
export const NpcFigure: React.FC<NpcFigureProps> = ({ npc, mood }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const layer = npc.layer ?? "midground";
  const desat =
    layer === "background" ? 0.56 : layer === "behind_glass" ? 0.48 : 0.34;
  const defaultOpacity =
    layer === "background" ? 0.9 : 1;
  const defaultBlur =
    layer === "background" ? 2.2 : 0;
  const renderOrderBase =
    layer === "behind_glass" ? 2 : layer === "background" ? 2 : 3;

  const definition = useMemo((): CharacterDefinition => {
    const skins = ["#ecc9ae", "#e0b392", "#f2d6be", "#d8a888"];
    const skinTone = skins[Math.abs(Math.round(npc.seed * 3)) % skins.length];
    const hairCfg = mapHairAndAccessory(npc);
    const outfit = buildArchetypeOutfit(
      npc.archetype,
      npc.gender,
      npc.outfitColor,
      desat
    );
    return {
      id: `npc_${npc.id}_${npc.seed}`,
      displayName: npc.id,
      gender: npc.gender,
      skinTone,
      outlineColor: layer === "background" ? "#2d2a34" : "#221c24",
      faceShape: npc.gender === "female" ? "oval_taper_female" : "soft_taper_male",
      eyeStyle: npc.gender === "female" ? "female_almond" : "male_calm",
      eyeLayout: "tight_centered",
      eyeColors: {
        upper: "#1c181b",
        lower: "#5a463c",
      },
      hair: {
        style: hairCfg.style,
        color: hairCfg.color,
        accessory: hairCfg.accessory,
        accessoryColor: hairCfg.accessoryColor,
      },
      defaultOutfit: outfit,
      defaultHeldProp: npc.heldProp ?? "none",
    };
  }, [npc, desat, layer]);

  // Small lip movement while talking (never a wide "O")
  const expression: CharacterExpression = npc.action === "idle_talk" ? "senyum" : "datar";
  const talkPhase = 40 + Math.round(seeded01(npc.seed * 4.3) * 30);
  const talkRanges: [number, number][] | undefined =
    npc.action === "idle_talk"
      ? Array.from({ length: 8 }, (_, i): [number, number] => [
          i * talkPhase + (npc.seed % 9),
          i * talkPhase + (npc.seed % 9) + Math.round(talkPhase * 0.55),
        ])
      : undefined;

  // Deterministic position offset for walk_across / seated_wait
  const speed = npc.walkSpeed ?? 0.65;
  const walkDir =
    npc.facing === "left"
      ? -1
      : npc.facing === "right"
        ? 1
        : seeded01(npc.seed * 5.7) > 0.5
          ? 1
          : -1;
  const xPos =
    npc.action === "walk_across"
      ? npc.position[0] + walkDir * speed * t
      : npc.position[0];
  const npcScale = npc.scale ?? 0.92 + seeded01(npc.seed * 2.3) * 0.08;
  const yPos =
    npc.action === "seated_wait"
      ? npc.position[1] - 0.14 * npcScale
      : npc.position[1];

  const motionStyle: MotionStyle =
    npc.action === "walk_across" ? "walk_bob" : "calm";

  const layerTint =
    layer === "behind_glass"
      ? "#fff3d6" // naturally warm interior glow inside 24h minimarket glass
      : mood.id === "midnight_teal"
        ? layer === "background"
          ? "#a0b6d6"
          : "#dbe4f2"
        : layer === "background"
          ? "#e8d6c4"
          : "#f6ece0";

  return (
    <CutoutCharacter25D
      profile={definition}
      expression={expression}
      talkRanges={talkRanges}
      facing={npc.facing}
      heldProp={npc.heldProp ?? "none"}
      mood={mood}
      position={[xPos, yPos, npc.position[2]]}
      scale={npcScale}
      swayDeg={npc.action === "seated_wait" ? 0.7 : 1.0}
      autoBlink={true}
      motionStyle={motionStyle}
      opacity={npc.opacity ?? defaultOpacity}
      blurPx={npc.blurPx ?? defaultBlur}
      phaseOffset={seeded01(npc.seed) * Math.PI * 2}
      reflect={false}
      renderOrderBase={renderOrderBase}
      tintColor={layerTint}
    />
  );
};
