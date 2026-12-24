// prints the event times (s) the Samolet sound mix needs
import { CARD_AT, COUNT_AT, HITS, SHOTS, TOTAL, sceneAt } from "../src/videos/samolet/story";
import V from "../src/videos/samolet/voice.json";
const scenes: Record<string, number> = {}, hits: Record<string, number[]> = {};
for (const s of SHOTS) scenes[s.scene] ??= s.a / 30;
for (const [s, dt] of HITS) (hits[s] ??= []).push(sceneAt(s) + dt);
console.log(JSON.stringify({ total: TOTAL, scenes, hits, count: COUNT_AT, card: CARD_AT, whips: SHOTS.filter((s) => s.whip).map((s) => s.a / 30), lines: V.lines }));
