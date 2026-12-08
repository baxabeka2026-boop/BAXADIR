// Cast of the Trautmann short: our own cartoon players (generic 1950s kits, no crests, no sponsors).
import { Outfit, SKINS } from "./toon";

/** the keeper (Bert Trautmann): dark green wool jersey #1, black shorts, blond hair, no gloves (1956) */
export const KEEPER: Outfit = {
  jacket: "#3e6a52", pants: "#24232b", boots: "#1f1d26", socks: "#3e6a52", shorts: true, num: "1",
  hat: "hair", hair: "#e2bf6a", skin: SKINS[0],
};
/** his team-mates: sky blue shirts, white shorts */
export const mate = (i: number): Outfit => ({
  jacket: "#86bde8", pants: "#f4f2ec", boots: "#1f1d26", socks: "#86bde8", shorts: true, num: ["4", "6", "8", "10"][i % 4],
  hat: "hair", hair: ["#2a1d18", "#5a3b2a", "#c8612a", "#1d1a22"][i % 4], skin: SKINS[(i + 1) % 4], build: i === 1 ? "stout" : "adult",
});
/** the opposing striker: white shirt #9, royal blue shorts */
export const STRIKER: Outfit = {
  jacket: "#f4f2ec", pants: "#2f4fa0", boots: "#1f1d26", socks: "#2f4fa0", shorts: true, num: "9",
  hat: "hair", hair: "#2a1d18", skin: SKINS[2],
};
/** the referee: black kit, moustache */
export const REF: Outfit = {
  jacket: "#25242c", pants: "#25242c", boots: "#1f1d26", socks: "#25242c", shorts: true, num: "",
  hat: "hair", hair: "#5a4a40", skin: SKINS[3], moustache: "#2a201a",
};
/** the club doctor: white coat, grey hair, moustache */
export const DOCTOR: Outfit = {
  jacket: "#f3f1ea", pants: "#3b3f52", boots: "#3a2a22", hat: "hair", hair: "#b9b4ae", skin: SKINS[1], moustache: "#8a8278", build: "stout",
};
/** the viewer with a stiff neck (night cutaway): striped pyjamas */
export const SLEEPER: Outfit = {
  jacket: "#7b9ad0", pants: "#7b9ad0", boots: "#c9c3d0", hat: "hair", hair: "#5a3b2a", skin: SKINS[2],
};
