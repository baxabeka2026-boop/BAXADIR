// DENMARK 1992 cast: generic cartoon footballers in plain team colours (no crests, sponsors or real likenesses).
import { Outfit, SKINS } from "../penalty/toon";
const kit = (jacket: string, pants: string, socks: string, num: string, hair: string, skin = 0, x: Partial<Outfit> = {}): Outfit =>
  ({ jacket, pants, boots: "#1f1d26", socks, shorts: true, num, hat: "hair", hair, skin: SKINS[skin], ...x });
const RED = "#d8232f", WHITE = "#f6f4ee";
export const PEOPLE: Record<string, Outfit> = {
  coach: { jacket: "#3c4a6e", pants: "#2f3448", boots: "#4a3222", hat: "hair", hair: "#b9b2aa", skin: SKINS[1], buttons: "#e8c45a", build: "stout" },
  painter: { jacket: "#f4f1e8", pants: "#e6e2d6", boots: "#6a5240", hat: "cap", cap: "#3f8fd2", skin: SKINS[0], moustache: "#7a4a24", buttons: "#c8c2b4" },
  gk: kit("#2fa66a", "#1f3a34", "#2fa66a", "1", "#e9c46a", 0, { gloves: "#f6f3ea", build: "stout" }),
  dk7: kit(RED, WHITE, RED, "7", "#d9a441"),
  dk18: kit(RED, WHITE, RED, "18", "#8a5a34", 1),
  dk11: kit(RED, WHITE, RED, "11", "#c98a3c", 0),
  dk4: kit(RED, WHITE, RED, "4", "#4a3020", 1),
  eng: kit(WHITE, "#27335e", WHITE, "10", "#6a4a30", 0),
  swe: kit("#f7cf2e", "#2a5fb8", "#f7cf2e", "9", "#efd27a", 0),
  fra: kit("#2a4fb4", WHITE, "#d8232f", "9", "#2a1d18", 1),
  ned1: kit("#f47a1f", WHITE, "#f47a1f", "12", "#5a3b2a", 0),
  ned2: kit("#f47a1f", WHITE, "#f47a1f", "10", "#2a1d18", 3),
  ned3: kit("#f47a1f", WHITE, "#f47a1f", "4", "#d9a441", 1),
  ger1: kit(WHITE, "#25242c", WHITE, "8", "#d9b35a", 0, { build: "stout" }),
  ger2: kit(WHITE, "#25242c", WHITE, "18", "#c98a3c", 1),
  ger3: kit(WHITE, "#25242c", WHITE, "3", "#4a3020", 0),
};
