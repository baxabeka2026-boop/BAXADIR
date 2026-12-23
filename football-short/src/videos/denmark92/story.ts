// DENMARK 1992 timeline. Every cut starts on a voice line (voice.json, written by audio/denmark92/tts.py), so a new
// recording only needs a new voice.json. Stadium axes: goal line z = 0, field to -z. A camera looking +z has +x on screen LEFT.
import VOICE from "./voice.json";
export const FPS = 30;
export const D0 = 0;
export type V3 = [number, number, number];
export type Light = "day" | "golden" | "night";
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const GOAL_W = 7.32, GOAL_H = 2.44, GOAL_D = 2.0;

export const WORDS = VOICE.words;
const L = VOICE.lines as Record<string, number>;
const word = (line: string, n: number) => { const i = WORDS.findIndex((w) => w.start >= L[line] - 0.001); return WORDS[i + n].start; };
export const VOICE_END = VOICE.end;
export const CARD_AT = VOICE_END + 0.1;                 // end card starts
export const TOTAL = Math.round((CARD_AT + 2.6) * FPS);

/** two-point camera move over the cut: a -> b, eased a little, never fully still */
type Move = { a: [V3, V3]; b: [V3, V3]; fov?: number; roll?: [number, number]; fast?: boolean };
export type SetName = "kitchen" | "stadium" | "flags" | "holo";
export type Cut = { at: number; scene: string; set: SetName; light: Light; sunAz: number; sunEl: number; m: Move; focus?: V3; cInf: number; whip?: number };
const K = { set: "kitchen" as const, light: "day" as const, sunAz: 150, sunEl: 40 };
const S = { set: "stadium" as const, light: "day" as const, sunAz: 140, sunEl: 34 };
const F = { set: "flags" as const, light: "day" as const, sunAz: 140, sunEl: 34 };
const H = { set: "holo" as const, light: "night" as const, sunAz: 120, sunEl: 40 };

const RAW: Cut[] = [
  { at: 0, scene: "paint", ...K, m: { a: [[0.9, 1.5, -4.3], [0.1, 1.45, 1]], b: [[0.45, 1.5, -3.2], [0.0, 1.45, 1]] }, cInf: 6, focus: [0, 1.4, 1] },
  { at: word("kitchen", 5), scene: "paint", ...K, m: { a: [[-0.9, 1.9, -1.7], [-0.25, 1.7, 1.4]], b: [[-0.6, 1.85, -1.3], [-0.2, 1.7, 1.4]], fov: 38, roll: [0.04, 0.02] }, cInf: 10, focus: [0, 1.6, 1], whip: 1 },
  { at: L.phone, scene: "phone", ...K, m: { a: [[1.55, 1.35, -0.75], [1.66, 1.5, 1.95]], b: [[1.75, 1.4, -0.1], [1.76, 1.52, 1.95]], fov: 40, roll: [-0.05, 0.04] }, cInf: 14, focus: [2.05, 1.5, 1.85], whip: -1 },
  { at: L.news, scene: "call", ...K, m: { a: [[1.0, 1.5, -2.6], [1.45, 1.4, 1.1]], b: [[1.15, 1.5, -1.7], [1.45, 1.45, 1.1]], fov: 38 }, cInf: 9, focus: [1.45, 1.4, 1.1], whip: 1 },
  { at: L.news2, scene: "call2", ...K, m: { a: [[1.55, 1.55, -1.3], [1.3, 1.5, 1.1]], b: [[1.45, 1.58, -0.9], [1.3, 1.52, 1.1]], fov: 38, roll: [-0.03, -0.06] }, cInf: 14, focus: [1.45, 1.5, 1.1] },
  { at: L.year, scene: "team", ...S, m: { a: [[1.3, 0.5, -17.4], [0, 1.5, -9]], b: [[0.3, 0.6, -16.2], [0, 1.5, -9]], fov: 42 }, cInf: 5, focus: [0, 1.3, -9], whip: -1 },
  { at: L.see, scene: "holo", ...H, m: { a: [[1.6, 1.5, -9.2], [0, 1.95, 0]], b: [[0.5, 1.7, -8.4], [0, 1.95, 0]], fov: 40 }, cInf: 0 },
  { at: L.see2, scene: "holo", ...H, m: { a: [[-1.2, 2.2, -7.6], [0, 2.5, 0]], b: [[-0.4, 2.2, -7.2], [0, 2.6, 0]], fov: 42 }, cInf: 0, whip: 1 },
  { at: L.see3, scene: "holo", ...H, m: { a: [[0.4, 1.0, -8.4], [0, 2.1, 0]], b: [[0.0, 0.9, -9.4], [0, 2.3, 0]], fov: 40 }, cInf: 0 },
  { at: L.war, scene: "flags", ...F, m: { a: [[7.4, 2.0, -18.6], [5.2, 0.9, -10]], b: [[0.5, 1.5, -17.6], [0, 0.75, -10]], fov: 40 }, cInf: 4, focus: [0, 1, -10], whip: -1 },
  { at: L.un, scene: "gate", ...F, m: { a: [[-0.9, 0.7, -18.6], [0, 0.8, -10.3]], b: [[-0.4, 0.8, -17.9], [0, 0.8, -10.3]], fov: 40, roll: [0.03, 0] }, cInf: 6, focus: [0, 1, -10.6], whip: 1 },
  { at: L.out, scene: "fall", ...F, m: { a: [[1.2, 1.9, -19.2], [0, 0.65, -10.4]], b: [[0.6, 1.7, -18.2], [0, 0.6, -10.4]], fov: 40 }, cInf: 3, focus: [0, 0.8, -10.6] },
  { at: L.in, scene: "drop", ...F, m: { a: [[-0.8, 0.5, -17.8], [0, 1.3, -9.6]], b: [[-0.3, 0.6, -17.0], [0, 0.85, -9.6]], fov: 42 }, cInf: 4, focus: [0, 1, -9.6], whip: -1 },
  { at: L.speech, scene: "speech", ...S, m: { a: [[2.0, 1.7, -14.6], [0, 1.35, -9.4]], b: [[1.3, 1.6, -13.7], [0, 1.35, -9.4]], fov: 40 }, cInf: 6, focus: [0, 1.3, -9.4], whip: 1 },
  { at: L.speech2, scene: "speech2", ...S, m: { a: [[-0.4, 1.4, -15.2], [0, 1.25, -9]], b: [[0.3, 1.4, -14.2], [0, 1.3, -9]], fov: 40, roll: [0.03, -0.03] }, cInf: 7, focus: [0, 1.35, -9] },
  { at: L.eng, scene: "eng", ...S, m: { a: [[0.5, 0.8, -16.4], [0, 1.6, -9]], b: [[0.15, 0.8, -15.7], [0, 1.6, -9]], fov: 42 }, cInf: 5, focus: [0, 1.3, -9.2], whip: -1 },
  { at: L.swe, scene: "swe", ...S, m: { a: [[-0.5, 0.8, -16.4], [0, 1.6, -9]], b: [[-0.15, 0.8, -15.7], [0, 1.6, -9]], fov: 42, roll: [-0.03, -0.03] }, cInf: 5, focus: [0, 1.3, -9.2], whip: 1 },
  { at: L.fra, scene: "fra", ...S, m: { a: [[0.5, 0.75, -16.4], [0, 1.6, -9]], b: [[0.05, 0.75, -15.3], [0, 1.6, -9]], fov: 42, roll: [0.04, 0] }, cInf: 5, focus: [0, 1.3, -9.2], whip: -1 },
  { at: L.semi, scene: "ned", ...S, m: { a: [[1.4, 0.35, -15.0], [0, 1.4, -9]], b: [[-0.5, 0.35, -14.2], [0, 1.4, -9]], fov: 44 }, cInf: 7, focus: [0, 1.3, -9.2], whip: 1 },
  { at: L.pens, scene: "spot", ...S, m: { a: [[0.3, 0.34, -13.3], [0, 0.12, -5]], b: [[0.1, 0.34, -12.6], [0, 0.12, -5]], fov: 42 }, cInf: 10, focus: [0, 0.11, -11] },
  { at: L.vb, scene: "vb", ...S, m: { a: [[-3.0, 2.3, -19.5], [-0.4, 1.0, -8]], b: [[-2.2, 1.9, -17.8], [-0.2, 0.9, -7]], fov: 38 }, cInf: 2, focus: [0, 0.8, -11], whip: -1 },
  { at: L.save, scene: "save", ...S, m: { a: [[-0.1, 0.8, -8.0], [-0.7, 0.95, -0.4]], b: [[-0.9, 0.85, -7.2], [-0.9, 0.95, -0.4]], fov: 40, roll: [0.02, -0.04] }, cInf: 5, focus: [-1.0, 1.1, -0.5] },
  { at: L.final, scene: "ger", ...S, m: { a: [[0.8, 0.3, -16.4], [0, 1.55, -9]], b: [[0.2, 0.3, -15.0], [0, 1.7, -9]], fov: 46 }, cInf: 5, focus: [0, 1.6, -9], whip: 1 },
  { at: word("final", 6), scene: "tiny", ...S, m: { a: [[0.5, 3.4, -15.0], [0, 0.6, -9.2]], b: [[0.2, 3.1, -14.2], [0, 0.65, -9.2]], fov: 38, roll: [0.03, 0.03] }, cInf: 6, focus: [0, 1.2, -9.2] },
  { at: L.jensen, scene: "shot", ...S, m: { a: [[-4.2, 0.55, -14.7], [1.0, 0.95, -14.9]], b: [[-3.9, 0.5, -12.6], [1.0, 0.9, -12.4]], fov: 44 }, cInf: 9, focus: [1.0, 1, -13.5], whip: -1 },
  { at: L.goal1, scene: "goal1", ...S, m: { a: [[0.4, 0.9, -8.8], [1.5, 1.0, 0.5]], b: [[1.0, 1.0, -7.8], [1.75, 1.05, 0.8]], fov: 42 }, cInf: 3, focus: [0.8, 1, 0] },
  { at: L.att1, scene: "att1", ...S, m: { a: [[1.0, 0.8, -7.9], [0.95, 0.95, -0.4]], b: [[1.0, 0.8, -7.1], [1.05, 0.95, -0.4]], fov: 40, roll: [0.03, 0.03] }, cInf: 4, focus: [0.9, 1, -0.5], whip: 1 },
  { at: L.att2, scene: "att2", ...S, m: { a: [[-1.0, 0.7, -7.9], [-0.95, 1.0, -0.4]], b: [[-1.0, 0.7, -7.1], [-1.05, 1.0, -0.4]], fov: 40, roll: [-0.04, -0.04] }, cInf: 4, focus: [-0.9, 1, -0.5], whip: -1 },
  { at: L.att3, scene: "att3", ...S, m: { a: [[0.4, 0.45, -6.8], [0, 1.4, -0.4]], b: [[0.2, 0.45, -6.0], [0, 1.45, -0.4]], fov: 44 }, cInf: 4, focus: [0, 1.4, -0.5], whip: 1 },
  { at: L.wall, scene: "wall", ...S, m: { a: [[1.4, 0.5, -5.8], [0, 1.15, -0.4]], b: [[0.4, 0.6, -4.4], [0, 1.2, -0.4]], fov: 42 }, cInf: 6, focus: [0, 1.2, -0.45] },
  { at: L.vil, scene: "vil", ...S, m: { a: [[-3.9, 0.45, -15.0], [0.8, 0.85, -14.9]], b: [[-3.5, 0.45, -11.6], [0.8, 0.85, -11.1]], fov: 40, roll: [0.03, 0] }, cInf: 9, focus: [0.8, 1, -12.5], whip: -1 },
  { at: L.goal2, scene: "goal2", ...S, m: { a: [[-1.4, 0.4, -7.6], [-2.4, 0.6, 0.2]], b: [[-1.9, 0.45, -6.4], [-2.5, 0.6, 0.4]], fov: 40, roll: [-0.03, 0.02] }, cInf: 5, focus: [-2.4, 0.4, 0.2] },
  { at: L.win, scene: "win", ...S, m: { a: [[1.2, 0.4, -17.6], [0, 1.6, -9]], b: [[0.3, 0.5, -16.0], [0, 1.7, -9]], fov: 42 }, cInf: 5, focus: [0, 1.6, -9.2], whip: 1 },
  { at: word("win", 5), scene: "win", ...S, m: { a: [[-1.1, 1.5, -12.6], [0, 2.25, -9.2]], b: [[-0.5, 1.55, -11.9], [0, 2.3, -9.2]], fov: 40, roll: [-0.05, 0] }, cInf: 9, focus: [0, 2.3, -9.2] },
  { at: L.end, scene: "after", ...K, m: { a: [[-0.9, 1.5, -6.1], [-0.35, 1.15, 1]], b: [[-0.5, 1.5, -5.3], [-0.3, 1.15, 1]], fov: 42 }, cInf: 5, focus: [0, 1.2, 1], whip: -1 },
  { at: L.end2, scene: "after2", ...K, m: { a: [[0.9, 1.35, -3.0], [0.4, 1.05, 0.8]], b: [[0.6, 1.35, -2.3], [0.38, 1.05, 0.8]], fov: 40 }, cInf: 11, focus: [0.6, 1.2, 0.7] },
  { at: CARD_AT, scene: "after2", ...K, m: { a: [[0.6, 1.35, -2.3], [0.38, 1.05, 0.8]], b: [[0.2, 1.4, -4.4], [0.1, 1.55, 0.8]], fov: 40 }, cInf: 11, focus: [0.6, 1.2, 0.7] },
];
export type ShotDef = Cut & { id: number; a: number; b: number };
const LEAD = 0.05; // the picture changes a touch before the word
export const SHOTS: ShotDef[] = RAW.map((c, i) => ({ ...c, id: i + 1, a: i ? Math.round((c.at - LEAD) * FPS) : 0, b: 0 }));
SHOTS.forEach((s, i) => { s.b = SHOTS[i + 1]?.a ?? TOTAL; });
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const sceneAt = (n: string) => SHOTS.find((s) => s.scene === n)!.a / FPS;
export const layersAt = (f: number) => [{ id: shotAt(f).id, alpha: 1 }];

/** impact moments tied to a spoken word: the slab lands on "out", the hand meets the ball on "saves" */
export const FALL_T = word("out", 8) + 0.06 - sceneAt("fall"), SAVE_T = word("save", 1) + 0.03 - sceneAt("save");
/** Van Basten strikes the ball this long after his cut starts; the ball is in flight at the cut to the save */
export const VB_T = sceneAt("save") - sceneAt("vb") - 0.4;
/** impacts (s after the start of a scene, strength): camera shake + white flash where flash = true */
export const HITS: [string, number, number][] = [["gate", 0.42, 1], ["fall", FALL_T, 1.6], ["drop", 0.42, 1.8], ["save", SAVE_T, 1.5], ["shot", 0.62, 0.9],
  ["goal1", 0.34, 1.6], ["att1", 0.36, 1], ["att2", 0.36, 1], ["att3", 0.36, 1.2], ["goal2", 0.24, 0.8], ["goal2", 0.46, 1.5], ["phone", 0.1, 0.4]];
export const FLASHES = [["save", SAVE_T], ["goal1", 0.34], ["goal2", 0.46]].map(([s, t]) => Math.round((sceneAt(s as string) + (t as number)) * FPS));
const shake = (f: number) => {
  let a = 0;
  for (const [s, dt, g] of HITS) { const n = Math.floor(f - (sceneAt(s) + dt) * FPS + 1e-6); if (n >= 0 && n < 8) a += g * (n % 2 ? -1 : 1) * (1 - n / 8) ** 1.5; }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1], u = clamp01((f - s.a) / Math.max(1, s.b - s.a)), k = 0.65 * u + 0.35 * smooth(u), m = s.m;
  const pos = lerp3(m.a[0], m.b[0], k), look = lerp3(m.a[1], m.b[1], k), fov = m.fov ?? 40, r = m.roll ?? [0, 0];
  const d: V3 = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]], len = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  // whip: the first 5 frames of a cut swing in from the side
  const w = s.whip ? s.whip * (1 - clamp01((f - s.a) / 5)) ** 2 * 0.3 * len : 0;
  const a = shake(f), q = 0.006 * Math.tan((fov * Math.PI) / 360) * len * a;
  const side = w + q;
  return { pos, look: [look[0] - (d[2] / h) * side, look[1] + 0.8 * q, look[2] + (d[0] / h) * side], fov, roll: lerp(r[0], r[1], k) + a * 0.006 };
};
export const whipAt = (f: number) => { const s = shotAt(f); return s.whip ? Math.max(0, 1 - (f - s.a) / 4) : 0; };
export const dofAt = (f: number) => { const s = shotAt(f); return { cInf: s.cInf, focus: s.focus ? () => s.focus! : undefined }; };
