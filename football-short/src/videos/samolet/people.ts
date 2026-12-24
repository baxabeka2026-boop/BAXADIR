// Generic 1940s airfield crew: no real insignia, no likenesses. "wald" gets glasses in stage.ts.
import { Outfit, SKINS } from "../penalty/toon";
export const PEOPLE: Record<string, Outfit> = {
  mech: { jacket: "#3f6ea8", pants: "#345a8a", boots: "#3a2a24", hat: "cap", cap: "#e0a030", skin: SKINS[0], buttons: "#e8c45a" },
  officer: { jacket: "#a5824e", pants: "#7d6440", boots: "#3a2a24", hat: "cap", cap: "#7d6440", skin: SKINS[1], moustache: "#5a3a22", buttons: "#f0cf6a", build: "stout" },
  pilot: { jacket: "#7a4526", pants: "#5d5a4a", boots: "#3a2a24", hat: "cap", cap: "#5a321c", skin: SKINS[1], buttons: "#e9d9b0" },
  pilot2: { jacket: "#8a5330", pants: "#565444", boots: "#3a2a24", hat: "hair", hair: "#d9a441", skin: SKINS[0], buttons: "#e9d9b0" },
  wald: { jacket: "#3b4056", pants: "#2c3042", boots: "#2a1d18", hat: "hair", hair: "#3a2c28", skin: SKINS[0], buttons: "#8d93aa" },
};
