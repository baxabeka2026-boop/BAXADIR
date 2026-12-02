// PENALTY cast: our own cartoon players (fictional clubs, no real kits, no sponsor logos).
import { Outfit, SKINS } from "./toon";

/** the striker: blue shirt #9, white shorts, blue socks, short dark hair */
export const STRIKER: Outfit = {
  jacket: "#2f62d6", pants: "#f4f2ec", boots: "#1f1d26", socks: "#2f62d6", shorts: true, num: "9",
  hat: "hair", hair: "#2a1d18", skin: SKINS[1],
};
/** the keeper: lime shirt #1, black shorts, white gloves, ginger hair */
export const KEEPER: Outfit = {
  jacket: "#9ccf2f", pants: "#2a2830", boots: "#1f1d26", socks: "#9ccf2f", shorts: true, num: "1", gloves: "#f6f3ea",
  hat: "hair", hair: "#c8612a", skin: SKINS[0], build: "stout",
};
/** the referee: black kit, yellow socks, moustache */
export const REF: Outfit = {
  jacket: "#25242c", pants: "#25242c", boots: "#1f1d26", socks: "#f2c230", shorts: true, num: "",
  hat: "hair", hair: "#5a4a40", skin: SKINS[3], moustache: "#2a201a",
};
