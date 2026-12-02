// Timeline of the PENALTY short (34 s, 1020 f, no voice: meme captions + music). One world: a stadium, this end of
// the pitch. Goal line on z = 0 (goal mouth x -3.66..3.66, net to z = +2), the field runs to -z, penalty spot at
// z = -11. Camera grammar from the template: every hold creeps, glides 18-40 f, cuts on big reframes, 7-frame kicks.
export const FPS = 30;
export const TOTAL = 1020;
export const D0 = 0; // ground level (build.ts helpers read it)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;

// ---------------- places (metres) ----------------
export const GOAL_W = 7.32, GOAL_H = 2.44, GOAL_D = 2.0;
export const SPOT: V3 = [0, 0, -11];
export const KEEP: V3 = [0, 0, -0.45];      // keeper on his line
export const STR0: V3 = [0.35, 0, -12.6];    // striker behind the ball
export const RUN0: V3 = [-2.6, 0, -15.4];    // start of the run-up
export const REF: V3 = [3.4, 0, -10.8];
export const CELEB: V3 = [2.2, 0, -7.4];     // where the striker celebrates

// ---------------- key times (s) ----------------
export const W = {
  thinkL: 4.2, keeperL: 7.2, keeperR: 8.5, knows: 10.1, knows2: 12.0, broke: 14.2, whistle: 17.4,
  run: 19.0, dive: 21.2, kick: 21.75, cross: 26.3, rest: 26.75, sit: 25.9, celeb: 29.0,
};

/** the ball: on the spot until the kick, then a slow roll straight down the middle into the net */
export const ballAt = (t: number): { p: V3; spin: number; moving: boolean } => {
  if (t < W.kick) return { p: [SPOT[0], 0.11, SPOT[2]], spin: 0, moving: false };
  const T1 = W.rest, zEnd = 1.55, v0 = (zEnd - SPOT[2]) / (T1 - W.kick) * 1.35;
  const u = clamp01((t - W.kick) / (T1 - W.kick));
  // decelerating roll: z(u) = z0 + d * (1 - (1-u)^1.35 ...) normalised so it reaches the net at u = 1
  const k = 1 - (1 - u) ** 1.35;
  const z = SPOT[2] + (zEnd - SPOT[2]) * k;
  const spin = -(z - SPOT[2]) / 0.11;
  return { p: [0.05 * k, 0.11, z], spin, moving: u < 1 && v0 > 0 };
};
/** striker run-up: RUN0 -> just behind the ball by the kick, then a short follow-through */
export const runAt = (t: number): V3 => {
  const a = clamp01((t - W.run) / (W.kick - W.run)), e = a * a * (3 - 2 * a) * 0.6 + a * 0.4;
  const tgt: V3 = [-0.45, 0, SPOT[2] - 0.55];
  const after = clamp01((t - W.kick) / 0.6);
  return [RUN0[0] + (tgt[0] - RUN0[0]) * e + 0.5 * after, 0, RUN0[2] + (tgt[2] - RUN0[2]) * e + 0.7 * after];
};
/** keeper dive (to screen-left from the field side, i.e. -x): airborne arc, lands at x -2.9 */
export const diveAt = (t: number): { p: V3; roll: number; air: number } => {
  const u = clamp01((t - W.dive) / 0.75);
  const x = KEEP[0] - 1.3 * easeOut(u), y = 1.25 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (1 - u * 0.25);
  return { p: [x, Math.max(0, y), KEEP[2] - 0.1], roll: 1.35 * smooth(u * 1.6), air: u };
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Scene = "hook" | "striker" | "keeper" | "think" | "broke" | "wide" | "run" | "roll" | "goal" | "celeb";
export type ShotDef = { id: number; a: number; b: number; light: Light; scene: Scene; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 90, light: "golden", scene: "hook", sunAz: 150, sunEl: 14 },
  { id: 2, a: 90, b: 210, light: "golden", scene: "striker", sunAz: -150, sunEl: 14 },
  { id: 3, a: 210, b: 300, light: "golden", scene: "keeper", sunAz: 150, sunEl: 14 },
  { id: 4, a: 300, b: 420, light: "golden", scene: "think", sunAz: -150, sunEl: 14 },
  { id: 5, a: 420, b: 510, light: "golden", scene: "broke", sunAz: 150, sunEl: 14 },
  { id: 6, a: 510, b: 570, light: "golden", scene: "wide", sunAz: 120, sunEl: 16 },
  { id: 7, a: 570, b: 660, light: "golden", scene: "run", sunAz: 130, sunEl: 14 },
  { id: 8, a: 660, b: 780, light: "golden", scene: "roll", sunAz: 150, sunEl: 14 },
  { id: 9, a: 780, b: 870, light: "golden", scene: "goal", sunAz: -150, sunEl: 14 },
  { id: 10, a: 870, b: TOTAL, light: "golden", scene: "celeb", sunAz: 140, sunEl: 14 },
];
/** crossfades (frames); white flashes on the goal */
export const XFADE: Record<number, number> = { 6: 8 };
export const FLASHES = [790];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const K = KEEP, S = STR0;
const S1a = (f: number) => dolly([1.1, 1.45, -5.2], [0, 1.3, K[2]], pushK(f, 0, 0.0035), { fov: 40, roll: -0.02 });
const S2a = (f: number) => dolly([-1.3, 1.45, -6.6], [0.25, 1.05, S[2]], pushK(f, 90, 0.0025), { fov: 40 });
const S2b = (f: number) => dolly([-0.9, 1.5, -8.6], [0.3, 1.3, S[2]], pushK(f, 150, 0.003, 0.006, 26), { fov: 38, roll: 0.03 });
const S3a = (f: number) => dolly([-0.8, 1.5, -3.3], [0, 1.38, K[2]], pushK(f, 210, 0.0028), { fov: 36 });
const S3b = (f: number) => dolly([-0.55, 1.5, -2.6], [0, 1.4, K[2]], pushK(f, 255, 0.003, 0.007, 24), { fov: 34, roll: -0.04 });
const S4a = (f: number) => dolly([0.55, 1.55, -9.6], [0.35, 1.42, S[2]], pushK(f, 300, 0.0028), { fov: 36 });
const S4b = (f: number) => dolly([0.4, 1.55, -10.4], [0.35, 1.45, S[2]], pushK(f, 360, 0.0035, 0.008, 24), { fov: 34, roll: 0.05 });
const S5a = (f: number) => dolly([0.7, 1.45, -2.5], [0, 1.4, K[2]], pushK(f, 420, 0.004, 0.007, 22), { fov: 34, roll: -0.05 });
const S6a = (f: number) => {
  const u = glide((f - 506) / 64);
  return { pos: [7.6 - 0.6 * u, 7.5 - 0.5 * u, -22.6 + 0.6 * u] as V3, look: [0.6, 0.9, -8.0] as V3, fov: 44, roll: 0 };
};
const S7a = (f: number) => dolly([-4.5, 3.2, -24], [-0.6, 0.6, -6], pushK(f, 570, 0.0022), { fov: 40 });
const S8a = (f: number) => {
  const b = ballAt(T(f)).p;
  return { pos: [b[0] + 0.85, 0.55, Math.min(b[2] - 2.6, -3.2)] as V3, look: [b[0] - 0.4, 0.45, Math.min(b[2] + 3.5, 1.0)] as V3, fov: 42, roll: 0.02 };
};
const S9a = (f: number) => dolly([0.3, 1.05, -5.6], [-0.55, 0.6, 0.6], pushK(f, 780, 0.002, 0.007, 20), { fov: 50, roll: 0.03 });
const S10a = (f: number) => dolly([3.6, 1.55, -12.6], [0.4, 1.2, -4.0], pushK(f, 870, 0.0022), { fov: 40 });
const S10b = (f: number) => dolly([3.3, 1.5, -11.0], [CELEB[0] - 0.3, 1.3, CELEB[2] + 1.5], pushK(f, 950, 0.003, 0.006, 26), { fov: 38, roll: -0.03 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 86, s: S2a }, { f: 150, dur: 26, s: S2b }],
  3: [{ f: 206, s: S3a }, { f: 255, cut: true, s: S3b }],
  4: [{ f: 296, s: S4a }, { f: 360, cut: true, s: S4b }],
  5: [{ f: 416, s: S5a }],
  6: [{ f: 506, s: S6a }],
  7: [{ f: 566, s: S7a }],
  8: [{ f: 656, s: S8a }],
  9: [{ f: 776, s: S9a }],
  10: [{ f: 866, s: S10a }, { f: 950, dur: 30, s: S10b }],
};

/** impact kicks: the brain overload, the kick, the goal */
const KICKS: [number, number][] = [[W.knows2, 0.7], [W.kick, 0.8], [26.33, 1.5]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyesOn = (p: V3, h: number) => (): V3 => [p[0], p[1] + h, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: eyesOn(KEEP, 1.4) },
  { f: 90, cInf: 10, focus: eyesOn(STR0, 1.35) },
  { f: 210, cInf: 12, focus: eyesOn(KEEP, 1.4) },
  { f: 300, cInf: 12, focus: eyesOn(STR0, 1.45) },
  { f: 420, cInf: 13, focus: eyesOn(KEEP, 1.4) },
  { f: 510, cInf: 0 },
  { f: 570, cInf: 0 },
  { f: 660, cInf: 7, focus: (f) => ballAt(T(f)).p },
  { f: 780, cInf: 4, focus: () => [-0.5, 0.5, -0.2] },
  { f: 870, cInf: 9, focus: () => [CELEB[0], 1.35, CELEB[2]] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];

// ---------------- meme captions (frames) ----------------
export type Cap = { a: number; b: number; text: string; sub?: string; big?: boolean };
export const CAPTIONS: Cap[] = [
  { a: 4, b: 88, text: "LAST PENALTY 😰", sub: "4–4 · sudden death" },
  { a: 96, b: 150, text: "Striker: easy.", sub: "I'll shoot LEFT 😎" },
  { a: 152, b: 206, text: "100% left. No doubt 💅" },
  { a: 214, b: 254, text: "Keeper: he'll go left... 🧐" },
  { a: 256, b: 298, text: "...so I'll dive RIGHT 🧠" },
  { a: 304, b: 358, text: "...but what if he KNOWS? 🤔" },
  { a: 362, b: 418, text: "he knows that I know", sub: "that he knows 🤯" },
  { a: 424, b: 506, text: "keeper.exe has", sub: "stopped working 💀" },
  { a: 514, b: 568, text: "Ref: JUST. KICK. IT. 😤" },
  { a: 576, b: 636, text: "the run-up... 🏃" },
  { a: 638, b: 662, text: "Keeper: FULL SEND ✈️" },
  { a: 668, b: 778, text: "Ball: 🐌", sub: "straight down the middle" },
  { a: 790, b: 868, text: "GOAL!!! 😂", big: true },
  { a: 876, b: 950, text: "Overthinking 0 – 1 Vibes 😎" },
  { a: 952, b: 1018, text: "Follow for part 2 ⚽👇" },
];
