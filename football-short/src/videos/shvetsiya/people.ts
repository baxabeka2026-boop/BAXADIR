// Stockholm, 1967: generic townspeople, no likenesses, no real insignia. n0-n9 are the ten winners.
import { Outfit, SKINS } from "../penalty/toon";
export const PEOPLE: Record<string, Outfit> = {
  cop: { jacket: "#2f3f73", pants: "#27335c", boots: "#1f1a24", hat: "cap", cap: "#f4f1e8", skin: SKINS[1], moustache: "#8a5a34", buttons: "#f0cf6a", belt: "#f4f1e8", build: "stout" },
  driver: { jacket: "#f0b52e", pants: "#4a4f78", boots: "#3a2a24", hat: "hair", hair: "#e3b552", skin: SKINS[0], buttons: "#fff3d0" },
  lady: { jacket: "#d9558f", pants: "#7a3f78", boots: "#3a2030", hat: "hair", hair: "#b5532e", skin: SKINS[0], buttons: "#ffe2ee" },
  taxi: { jacket: "#6a7a52", pants: "#4c4a3e", boots: "#3a2a24", hat: "cap", cap: "#3f4a35", skin: SKINS[1], moustache: "#4a3324", buttons: "#e9d9b0" },
  brit: { jacket: "#3b3f52", pants: "#5a5f74", boots: "#1f1a24", hat: "tophat", skin: SKINS[0], moustache: "#c9762e", buttons: "#d8432f" },
};
const J = ["#e2453c", "#3f8fd2", "#2fa66a", "#f0a52e", "#8a5ac9", "#2fa6a6", "#d9558f", "#5f7ad2", "#c9762e", "#6aa83e"], HAIR = ["#3a2c28", "#d9a441", "#8a5a34", "#1f1d26", "#b5532e"];
for (let i = 0; i < 10; i++) PEOPLE[`n${i}`] = { jacket: J[i], pants: ["#3b3f52", "#4a4038", "#34506a"][i % 3], boots: "#2a1d18", hat: i % 3 === 1 ? "cap" : "hair", cap: J[(i + 3) % 10], hair: HAIR[i % 5], skin: SKINS[i % 4], buttons: "#fff3d0", build: i % 4 === 2 ? "stout" : undefined };
