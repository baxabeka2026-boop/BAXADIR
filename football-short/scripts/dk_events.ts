// prints the event times (s) the Denmark 92 sound mix needs
import { HITS, SHOTS, TOTAL, sceneAt, VB_T } from "../src/videos/denmark92/story";
import V from "../src/videos/denmark92/voice.json";
const scenes: Record<string, number> = {}, hits: Record<string, number[]> = {};
for (const s of SHOTS) scenes[s.scene] ??= s.a / 30;
for (const [s, dt] of HITS) (hits[s] ??= []).push(sceneAt(s) + dt);
hits.vb = [sceneAt("vb") + VB_T];
hits.vk = [sceneAt("goal2") - 0.2];
console.log(JSON.stringify({ total: TOTAL, scenes, hits, whips: SHOTS.filter((s) => s.whip).map((s) => s.a / 30), lines: V.lines }));
