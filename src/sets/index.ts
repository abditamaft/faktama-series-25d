import type React from "react";
import type { SetId } from "../types/scene";
import { DiegeticInsertSet } from "./DiegeticInsertSet";
import { GoldenFieldSet } from "./GoldenFieldSet";
import { JembatanStasiunSet } from "./JembatanStasiunSet";
import { KamarRakaSet } from "./KamarRakaSet";
import { KedaiNayaSet } from "./KedaiNayaSet";
import { MidnightVoidSet } from "./MidnightVoidSet";
import { MinimarketSet } from "./MinimarketSet";
import { TokoRadioSet } from "./TokoRadioSet";
import type { SetProps } from "./types";

export const SET_REGISTRY: Record<SetId, React.FC<SetProps>> = {
  golden_field: GoldenFieldSet,
  midnight_void: MidnightVoidSet,
  kamar_raka: KamarRakaSet,
  minimarket: MinimarketSet,
  kedai_naya: KedaiNayaSet,
  jembatan_stasiun: JembatanStasiunSet,
  toko_radio: TokoRadioSet,
  diegetic_insert: DiegeticInsertSet,
};
