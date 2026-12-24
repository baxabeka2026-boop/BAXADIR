// SAMOLET: "where do you put the armour?" quiz (survivorship bias). Cuts sit on the voice (voice.json from audio/samolet/place.py).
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
export const CARD_AT = VOICE.end + 0.35;
export const TOTAL = Math.round((CARD_AT + 2.7) * FPS);

type Move = { a: [V3, V3]; b: [V3, V3]; fov?: number; roll?: [number, number] };
export type SetName = "field" | "sky" | "holo" | "room";
export type Cut = { at: number; scene: string; set: SetName; light: Light; sunAz: number; sunEl: number; m: Move; focus?: V3; cInf: number; whip?: number };
const G = { set: "field" as const, light: "day" as const, sunAz: 145, sunEl: 38 };
const E = { set: "field" as const, light: "golden" as const, sunAz: 40, sunEl: 12 };
const Y = { set: "sky" as const, light: "day" as const, sunAz: 140, sunEl: 40 };
const H = { set: "holo" as const, light: "night" as const, sunAz: 120, sunEl: 40 };
const R = { set: "room" as const, light: "day" as const, sunAz: 150, sunEl: 45 };

const RAW: Cut[] = [
  { at: 0, scene: "hook", ...G, m: { a: [[7.5, 6.2, -15.5], [0.6, 2.0, 0]], b: [[5.2, 4.4, -12.6], [0.7, 1.9, -0.6]], fov: 44 }, cInf: 3, focus: [1, 2, -2] },
  { at: word("l1", 4), scene: "you", ...G, m: { a: [[1.9, 1.5, -10.4], [1.5, 1.45, -6.5]], b: [[1.7, 1.5, -9.3], [1.5, 1.5, -6.5]], roll: [0.05, 0.02] }, cInf: 9, focus: [1.5, 1.5, -6.5], whip: 1 },
  { at: L.l2, scene: "fly", ...Y, light: "golden", sunAz: 150, sunEl: 25, m: { a: [[7, 38.5, -24], [0.5, 40.6, 0]], b: [[4, 38.2, -21], [0.3, 41, 0]], fov: 46 }, cInf: 2, whip: -1 },
  { at: word("l2", 2), scene: "land", ...G, m: { a: [[6.5, 1.0, -17], [1, 2.6, 3]], b: [[5.2, 1.3, -15], [0, 2.2, -1]], fov: 44 }, cInf: 3, focus: [0, 2, 0] },
  { at: word("l2", 5), scene: "holes", ...G, m: { a: [[5.6, 2.3, 6.8], [0, 2.0, 2.2]], b: [[4.6, 2.2, 5.9], [0, 2.1, 2.4]], fov: 44, roll: [-0.03, 0.02] }, cInf: 5, focus: [0.9, 2, 2.4], whip: 1 },
  { at: L.l3, scene: "wing", ...G, m: { a: [[5.6, 6.6, -5.6], [4.2, 2.1, 0]], b: [[5.2, 6.0, -5.0], [4.2, 2.1, 0]], fov: 44 }, cInf: 3, focus: [3.8, 2.2, 0], whip: -1 },
  { at: word("l3", 1), scene: "tail", ...G, m: { a: [[5.8, 3.4, 0.2], [0, 3.1, 4.4]], b: [[5.0, 3.4, 0.6], [0, 3.1, 4.4]], fov: 42, roll: [0.05, 0] }, cInf: 4, focus: [0, 3, 4.3], whip: 1 },
  { at: word("l3", 2), scene: "fus", ...G, m: { a: [[4.8, 2.5, 6.4], [0, 2.1, 2.0]], b: [[4.2, 2.4, 5.8], [0, 2.1, 2.1]], fov: 40 }, cInf: 5, focus: [0.9, 2, 2.2], whip: -1 },
  { at: word("l3", 3), scene: "eng", ...G, m: { a: [[1.6, 1.7, -11.6], [3.1, 1.75, -2.8]], b: [[2.2, 1.7, -10.6], [3.15, 1.75, -2.8]], fov: 42 }, cInf: 5, focus: [2.6, 2, -3.2], whip: 1 },
  { at: L.l4, scene: "few", ...G, m: { a: [[0.9, 1.7, -14.0], [0, 1.35, -6.6]], b: [[0.4, 1.6, -12.9], [0, 1.35, -6.6]], fov: 42 }, cInf: 6, focus: [0, 1.2, -6.6], whip: -1 },
  { at: word("l4", 2), scene: "few2", ...G, m: { a: [[8.5, 8.0, -18], [0.3, 1.5, -1.5]], b: [[9.5, 9.5, -20.5], [0.2, 1.5, -1]], fov: 44 }, cInf: 2, focus: [0, 2, -3] },
  { at: L.l5, scene: "holo", ...H, m: { a: [[3.4, 4.6, -16.5], [0, 4.1, 0]], b: [[1.4, 4.2, -17.8], [0, 4.0, 0]], fov: 40 }, cInf: 0, whip: 1 },
  { at: COUNT_AT, scene: "holo", ...H, m: { a: [[1.4, 4.2, -17.8], [0, 4.0, 0]], b: [[-3.6, 4.6, -16.6], [0, 4.0, 0]], fov: 40 }, cInf: 0 },
  { at: L.l6, scene: "wrong", ...G, m: { a: [[3.2, 12.6, -20], [0, 1.6, -1.6]], b: [[2.4, 11.4, -18.4], [0, 1.6, -1.6]], fov: 44 }, cInf: 3, focus: [1, 2, -1], whip: -1 },
  { at: L.l7, scene: "back", ...G, m: { a: [[-3.6, 1.0, -14.6], [0, 1.9, -5]], b: [[-2.2, 1.1, -13.0], [0, 1.9, -5]], fov: 44 }, cInf: 4, focus: [0, 1.5, -6.4], whip: 1 },
  { at: L.l8, scene: "hit", ...Y, m: { a: [[7.5, 44, -15], [1.2, 40.9, -0.5]], b: [[6.2, 43, -12.5], [1.4, 40.9, -0.8]], fov: 46 }, cInf: 2, focus: [2, 41, -2], whip: -1 },
  { at: word("l8", 6), scene: "empty", ...E, m: { a: [[1.6, 5.2, -15.5], [0, 0.7, -2.0]], b: [[0.6, 4.4, -13.8], [0, 0.75, -2.2]], fov: 44 }, cInf: 2, focus: [0, 1, -3.5] },
  { at: L.l9, scene: "arm", ...G, m: { a: [[1.2, 1.5, -20], [0, 2.1, -2]], b: [[0.6, 1.6, -17.5], [0, 2.1, -2]], fov: 40 }, cInf: 3, focus: [0, 2, -3], whip: 1 },
  { at: word("l9", 3), scene: "arm2", ...G, m: { a: [[1.4, 1.5, -12.0], [3.0, 1.9, -2.8]], b: [[1.9, 1.6, -11.0], [3.1, 1.9, -2.8]], fov: 42, roll: [0.04, 0] }, cInf: 5, focus: [2.6, 2, -3.2] },
  { at: L.l10, scene: "wald", ...R, m: { a: [[1.3, 1.6, -5.2], [0.1, 1.6, 1]], b: [[0.7, 1.6, -4.4], [0.1, 1.6, 1]], fov: 42 }, cInf: 4, focus: [0.6, 1.5, 0.8], whip: -1 },
  { at: word("l10", 3), scene: "wald", ...R, m: { a: [[0.2, 1.65, -2.6], [0.45, 1.6, 0.9]], b: [[0.3, 1.65, -2.0], [0.5, 1.62, 0.9]], fov: 40, roll: [-0.03, 0] }, cInf: 8, focus: [0.65, 1.6, 0.8] },
  { at: L.l11, scene: "end", ...G, m: { a: [[1.6, 1.2, -13.8], [0, 1.6, -5.5]], b: [[0.7, 1.2, -12.6], [0, 1.7, -5.5]], fov: 44 }, cInf: 4, focus: [0, 1.4, -6.6], whip: 1 },
  { at: CARD_AT, scene: "end", ...G, m: { a: [[0.7, 1.2, -12.6], [0, 1.7, -5.5]], b: [[0, 1.6, -15.0], [0, 2.9, -5.5]], fov: 44 }, cInf: 4, focus: [0, 1.4, -6.6] },
];
export type ShotDef = Cut & { id: number; a: number; b: number };
const LEAD = 0.05;
export const SHOTS: ShotDef[] = RAW.map((c, i) => ({ ...c, id: i + 1, a: i ? Math.round((c.at - LEAD) * FPS) : 0, b: 0 }));
SHOTS.forEach((s, i) => { s.b = SHOTS[i + 1]?.a ?? TOTAL; });
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const sceneAt = (n: string) => SHOTS.find((s) => s.scene === n)!.a / FPS;
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];

/** key moments, seconds after the start of their scene */
export const LAND_T = 0.55, WPLATE_T = [0.22, 0.4], WRONG_T = word("l6", 1) - sceneAt("wrong"), HIT_T = word("l8", 5) - sceneAt("hit") - 0.1;
export const EPLATE_T = [word("l9", 1) - sceneAt("arm") + 0.1, word("l9", 2) - sceneAt("arm") + 0.12];
export const HITS: [string, number, number][] = [["land", LAND_T, 0.9], ["wrong", WPLATE_T[0], 0.8], ["wrong", WPLATE_T[1], 0.8], ["wrong", WRONG_T, 1.5], ["hit", HIT_T, 1.7],
  ["arm", EPLATE_T[0], 1.3], ["arm", EPLATE_T[1], 1.5]];
export const FLASHES = [Math.round((sceneAt("hit") + HIT_T) * FPS)];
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
