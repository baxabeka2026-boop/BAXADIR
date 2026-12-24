// prints the event times (s) the Samolet sound mix needs
import { CARD_AT, COUNT_AT, HITS, SHOTS, SUB_T, TOTAL, sceneAt, word } from "../src/videos/samolet/story";
import V from "../src/videos/samolet/voice.json";
const scenes: Record<string, number> = {}, hits: Record<string, number[]> = {};
for (const s of SHOTS) scenes[s.scene] ??= s.a / 30;
for (const [s, dt] of HITS) (hits[s] ??= []).push(sceneAt(s) + dt);
console.log(JSON.stringify({ total: TOTAL, scenes, hits, count: COUNT_AT, card: CARD_AT, sub: SUB_T, w12: word("l12", 2), whips: SHOTS.filter((s) => s.whip).map((s) => s.a / 30), lines: V.lines }));
