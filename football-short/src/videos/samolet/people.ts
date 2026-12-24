// Generic 1940s airfield crew: no real insignia, no likenesses. n0-n9 are the ten winners.
import { Outfit, SKINS } from "../penalty/toon";
export const PEOPLE: Record<string, Outfit> = {
  mech: { jacket: "#3f6ea8", pants: "#345a8a", boots: "#3a2a24", hat: "cap", cap: "#e0a030", skin: SKINS[0], buttons: "#e8c45a" },
  officer: { jacket: "#a5824e", pants: "#7d6440", boots: "#3a2a24", hat: "cap", cap: "#7d6440", skin: SKINS[1], moustache: "#5a3a22", buttons: "#f0cf6a", build: "stout" },
  pilot: { jacket: "#7a4526", pants: "#5d5a4a", boots: "#3a2a24", hat: "cap", cap: "#5a321c", skin: SKINS[1], buttons: "#e9d9b0" },
  pilot2: { jacket: "#8a5330", pants: "#565444", boots: "#3a2a24", hat: "hair", hair: "#d9a441", skin: SKINS[0], buttons: "#e9d9b0" },
};
const J = ["#e2453c", "#3f8fd2", "#2fa66a", "#f0a52e", "#8a5ac9", "#2fa6a6", "#d9558f", "#5f7ad2", "#c9762e", "#6aa83e"], HAIR = ["#3a2c28", "#d9a441", "#8a5a34", "#1f1d26", "#b5532e"];
for (let i = 0; i < 10; i++) PEOPLE[`n${i}`] = { jacket: J[i], pants: ["#3b3f52", "#4a4038", "#34506a"][i % 3], boots: "#2a1d18", hat: i % 3 === 1 ? "cap" : "hair", cap: J[(i + 3) % 10], hair: HAIR[i % 5], skin: SKINS[i % 4], buttons: "#fff3d0", build: i % 4 === 2 ? "stout" : undefined };
