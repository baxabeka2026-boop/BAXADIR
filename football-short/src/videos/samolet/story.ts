// SAMOLET: "where do you put the armour?" quiz (survivorship bias). The answer is NOT shown: it comes in the next video. Cuts sit on the voice (voice.json from audio/samolet/place.py).
// Axes: camera looks towards +z, so +x is on screen LEFT. The bomber's nose points to -z.
import VOICE from "./voice.json";
export const FPS = 30;
export type V3 = [number, number, number];
export type Light = "day" | "golden" | "night";
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

export const WORDS = VOICE.words;
const L = VOICE.lines as Record<string, number>;
export const word = (line: string, n: number) => { const i = WORDS.findIndex((w) => w.start >= L[line] - 0.001); return WORDS[i + n].start; };
export const COUNT_AT = VOICE.count;                   // 5 s countdown
export const CARD_AT = VOICE.end + 0.3;
export const TOTAL = Math.round((CARD_AT + 2.4) * FPS);

type Move = { a: [V3, V3]; b: [V3, V3]; fov?: number; roll?: [number, number] };
export type SetName = "field" | "sky" | "holo";
export type Cut = { at: number; scene: string; set: SetName; light: Light; sunAz: number; sunEl: number; m: Move; focus?: V3; cInf: number; whip?: number };
const G = { set: "field" as const, light: "day" as const, sunAz: 145, sunEl: 38 };
const Y = { set: "sky" as const, light: "day" as const, sunAz: 140, sunEl: 40 };
const H = { set: "holo" as const, light: "night" as const, sunAz: 120, sunEl: 40 };

const M = VOICE.marks as Record<string, number>;
const RAW: Cut[] = [
  { at: 0, scene: "hook", ...G, m: { a: [[7.5, 6.2, -15.5], [0.3, 1.3, 0]], b: [[5.2, 4.4, -13.2], [0.4, 1.2, -0.6]], fov: 44 }, cInf: 3, focus: [1, 2, -2] },
  { at: word("l1", 4), scene: "you", ...G, m: { a: [[1.9, 1.5, -10.4], [1.5, 1.45, -6.5]], b: [[1.7, 1.5, -9.3], [1.5, 1.5, -6.5]], roll: [0.05, 0.02] }, cInf: 9, focus: [1.5, 1.5, -6.5], whip: 1 },
  { at: L.l2, scene: "attn", ...G, m: { a: [[-1.6, 0.7, -13.4], [0, 1.9, -5]], b: [[-0.7, 0.8, -11.8], [0, 1.95, -5]], fov: 46 }, cInf: 5, focus: [0, 1.5, -6.4], whip: -1 },
  { at: L.l3, scene: "fly", ...Y, light: "golden", sunAz: 150, sunEl: 25, m: { a: [[7, 38.5, -24], [0.5, 40.6, 0]], b: [[4, 38.2, -21], [0.3, 41, 0]], fov: 46 }, cInf: 2, whip: 1 },
  { at: word("l3", 2), scene: "land", ...G, m: { a: [[6.5, 1.0, -17], [1, 2.6, 3]], b: [[5.2, 1.3, -15], [0, 2.2, -1]], fov: 44 }, cInf: 3, focus: [0, 2, 0] },
  { at: word("l3", 4), scene: "holes", ...G, m: { a: [[5.6, 2.3, 6.8], [0, 1.45, 2.4]], b: [[4.6, 2.2, 5.9], [0, 1.5, 2.6]], fov: 44, roll: [-0.03, 0.02] }, cInf: 5, focus: [0.9, 2, 2.4], whip: 1 },
  { at: L.l4, scene: "wing", ...G, m: { a: [[5.6, 6.6, -5.6], [4.2, 2.1, 0]], b: [[5.2, 6.0, -5.0], [4.2, 2.1, 0]], fov: 44 }, cInf: 3, focus: [3.8, 2.2, 0], whip: -1 },
  { at: word("l4", 1), scene: "tail", ...G, m: { a: [[5.8, 3.4, 0.2], [0, 3.1, 4.4]], b: [[5.0, 3.4, 0.6], [0, 3.1, 4.4]], fov: 42, roll: [0.05, 0] }, cInf: 4, focus: [0, 3, 4.3], whip: 1 },
  { at: word("l4", 2), scene: "fus", ...G, m: { a: [[4.8, 2.5, 6.4], [0, 2.1, 2.0]], b: [[4.2, 2.4, 5.8], [0, 2.1, 2.1]], fov: 40 }, cInf: 5, focus: [0.9, 2, 2.2], whip: -1 },
  { at: word("l4", 3), scene: "eng", ...G, m: { a: [[1.6, 1.7, -11.6], [3.1, 1.75, -2.8]], b: [[2.2, 1.7, -10.4], [3.15, 1.75, -2.8]], fov: 42 }, cInf: 5, focus: [2.6, 2, -3.2], whip: 1 },
  { at: M.l5, scene: "few", ...G, m: { a: [[0.9, 1.7, -14.0], [0, 1.35, -6.6]], b: [[0.4, 1.6, -12.9], [0, 1.35, -6.6]], fov: 42 }, cInf: 6, focus: [0, 1.2, -6.6], whip: -1 },
  { at: word("l5", 2), scene: "few2", ...G, m: { a: [[8.5, 8.0, -18], [0.3, 1.5, -1.5]], b: [[9.5, 9.5, -20.5], [0.2, 1.5, -1]], fov: 44 }, cInf: 2, focus: [0, 2, -3] },
  { at: L.l6, scene: "holo", ...H, m: { a: [[4.6, 5.0, -16.2], [0, 4.1, 0]], b: [[1.4, 4.2, -17.8], [0, 4.0, 0]], fov: 40 }, cInf: 0, whip: 1 },
  { at: L.l7, scene: "holo", ...H, m: { a: [[-2.2, 3.4, -11.5], [0, 4.1, 0]], b: [[-0.8, 3.6, -13.0], [0, 4.0, 0]], fov: 40, roll: [-0.05, 0] }, cInf: 0, whip: -1 },
  { at: COUNT_AT, scene: "holo", ...H, m: { a: [[2.6, 4.6, -17.2], [0, 4.0, 0]], b: [[-1.6, 4.2, -17.9], [0, 4.0, 0]], fov: 40 }, cInf: 0 },
  { at: COUNT_AT + 3, scene: "holo", ...H, m: { a: [[-3.4, 5.0, -16.0], [0, 4.0, 0]], b: [[-0.6, 4.2, -16.9], [0, 4.0, 0]], fov: 40 }, cInf: 0 },
  { at: L.l8, scene: "ans", ...G, m: { a: [[1.6, 1.4, -12.6], [0, 1.9, -6.2]], b: [[0.9, 1.5, -11.6], [0, 1.9, -6.2]], fov: 42 }, cInf: 5, focus: [0, 1.5, -6.5], whip: 1 },
  { at: word("l8", 2), scene: "ans2", ...G, m: { a: [[-0.7, 1.7, -10.6], [0.0, 1.62, -6.5]], b: [[-0.3, 1.7, -10.0], [0.0, 1.62, -6.5]], fov: 42, roll: [-0.04, 0] }, cInf: 8, focus: [0, 1.5, -6.5], whip: -1 },
  { at: L.l9, scene: "ten", ...G, m: { a: [[4.6, 2.6, -18.8], [0, 1.5, -5]], b: [[1.6, 2.3, -18.8], [0, 1.5, -5]], fov: 42 }, cInf: 3, focus: [0, 1.4, -6], whip: 1 },
  { at: word("l9", 5), scene: "ten2", ...G, m: { a: [[-1.4, 0.7, -13.0], [0, 1.9, -5.5]], b: [[-0.6, 0.8, -15.2], [0, 1.9, -5.5]], fov: 46, roll: [0.04, 0] }, cInf: 4, focus: [0, 1.4, -6] },
  { at: L.l10, scene: "list", ...G, m: { a: [[0.8, 1.7, -13.0], [-0.12, 1.6, -6.5]], b: [[0.3, 1.7, -11.9], [-0.1, 1.6, -6.5]], fov: 42 }, cInf: 7, focus: [0, 1.5, -6.5], whip: -1 },
  { at: L.l11, scene: "sub", ...G, m: { a: [[-1.3, 1.4, -11.8], [0, 1.95, -6.4]], b: [[-0.6, 1.4, -10.9], [0, 1.95, -6.4]], fov: 42 }, cInf: 7, focus: [0, 1.5, -6.5], whip: 1 },
  { at: word("l11", 4), scene: "like", ...G, m: { a: [[0.9, 1.0, -11.0], [0, 1.95, -6.4]], b: [[0.4, 1.0, -10.3], [0, 1.95, -6.4]], fov: 42, roll: [0.05, 0.02] }, cInf: 7, focus: [0, 1.5, -6.5], whip: -1 },
  { at: M.l12, scene: "end", ...G, m: { a: [[2.2, 1.2, -14.6], [0, 1.9, -5.5]], b: [[1.0, 1.2, -13.6], [0, 1.95, -5.5]], fov: 44 }, cInf: 4, focus: [0, 1.4, -6.6], whip: 1 },
  { at: word("l12", 2), scene: "end", ...G, m: { a: [[-1.6, 0.9, -12.0], [0, 2.0, -5.5]], b: [[-0.8, 1.0, -13.4], [0, 2.1, -5.5]], fov: 44, roll: [-0.03, 0] }, cInf: 4, focus: [0, 1.4, -6.6] },
  { at: CARD_AT, scene: "end", ...G, m: { a: [[-0.8, 1.0, -13.4], [0, 2.1, -5.5]], b: [[0, 1.6, -15.4], [0, 2.9, -5.5]], fov: 44 }, cInf: 4, focus: [0, 1.4, -6.6] },
];
export type ShotDef = Cut & { id: number; a: number; b: number };
const LEAD = 0.05;
export const SHOTS: ShotDef[] = RAW.map((c, i) => ({ ...c, id: i + 1, a: i ? Math.round((c.at - LEAD) * FPS) : 0, b: 0 }));
SHOTS.forEach((s, i) => { s.b = SHOTS[i + 1]?.a ?? TOTAL; });
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const sceneAt = (n: string) => SHOTS.find((s) => s.scene === n)!.a / FPS;
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];

/** key moments, seconds after the start of their scene */
export const LAND_T = 0.55, STAMP_T = 0.1, LIKE_T = word("l11", 4) + 0.25 - sceneAt("like"), SUB_T = 0.55;
export const HITS: [string, number, number][] = [["attn", STAMP_T, 1.5], ["land", LAND_T, 0.9], ["ten2", 0.08, 1.2], ["like", LIKE_T, 0.8]];
export const FLASHES = [Math.round((sceneAt("attn") + STAMP_T) * FPS)];
const shake = (f: number) => {
  let a = 0;
  for (const [s, dt, g] of HITS) { const n = Math.floor(f - (sceneAt(s) + dt) * FPS + 1e-6); if (n >= 0 && n < 8) a += g * (n % 2 ? -1 : 1) * (1 - n / 8) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], u = clamp01((f - s.a) / Math.max(1, s.b - s.a)), k = 0.65 * u + 0.35 * smooth(u), m = s.m;
  const pos = lerp3(m.a[0], m.b[0], k), look = lerp3(m.a[1], m.b[1], k), fov = m.fov ?? 40, r = m.roll ?? [0, 0];
  const d: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]], len = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const w = s.whip ? s.whip * (1 - clamp01((f - s.a) / 5)) ** 2 * 0.3 * len : 0;
  const a = shake(f), q = 0.006 * Math.tan((fov * Math.PI) / 360) * len * a, side = w + q;
  return { pos, look: [look[0] - (d[2] / h) * side, look[1] + 0.8 * q, look[2] + (d[0] / h) * side], fov, roll: lerp(r[0], r[1], k) + a * 0.006 };
};
export const whipAt = (f: number) => { const s = shotAt(f); return s.whip ? Math.max(0, 1 - (f - s.a) / 4) : 0; };
export const dofAt = (f: number) => { const s = shotAt(f); return { cInf: s.cInf, focus: s.focus ? () => s.focus! : undefined }; };
