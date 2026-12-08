// Timeline of THE KEEPER WITH A BROKEN NECK (history-reels-3d, 69 s, 2070 f @ 30 fps, narrated).
// True story: Bert Trautmann, 1956 FA Cup final. One world: a 1950s stadium end + a small night bedroom set far
// off-pitch (x = 300). Goal line on z = 0 (goal mouth x -3.66..3.66, net to z = +2), the field runs to -z.
// Shot times follow the narration (trautmann/voice/lines_at.json); every hold creeps, cuts on reframes.
export const FPS = 30;
export const TOTAL = 2070;
export const D0 = 0;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---------------- places (metres) ----------------
export const GOAL_W = 7.32, GOAL_H = 2.44, GOAL_D = 2.0;
export const SPOT: V3 = [0, 0, -11];
export const KEEP: V3 = [0, 0, -0.6];          // keeper on his line
export const REF: V3 = [4.2, 0, -9.5];
export const MATES: V3[] = [[-2.4, 0, -4.2], [2.1, 0, -3.6], [-0.9, 0, -5.8], [3.4, 0, -6.4]];
export const BED: V3 = [300, 0, 0];             // bedroom set (night cutaway)
export const DOC: V3 = [1.25, 0, -1.6];         // doctor next to the keeper

// ---------------- key times (s), from the voice ----------------
export const W = {
  run: 18.9, dive: 21.0, crack: 22.66, up: 29.5, save1: 42.3, whistle: 50.4, again: 64.6,
};

/** first tackle: striker dribbles in from the right side of the box, keeper dives at his feet */
const RUN_A: V3 = [5.5, 0, -13.5], RUN_B: V3 = [0.9, 0, -2.4];
export const strikerRunAt = (t: number, t0 = W.run, t1 = W.crack): V3 => {
  const u = clamp01((t - t0) / (t1 - t0));
  const p = lerp3(RUN_A, RUN_B, u * (0.55 + 0.45 * u));
  const after = clamp01((t - t1) / 0.5);
  return [p[0] + 1.4 * after, 0, p[2] - 0.5 * after];
};
/** ball just ahead of the striker's feet, then squirts loose after the block */
export const ballRunAt = (t: number, t0 = W.run, t1 = W.crack): { p: V3; spin: number } => {
  const s = strikerRunAt(Math.min(t, t1), t0, t1), d = [RUN_B[0] - RUN_A[0], RUN_B[2] - RUN_A[2]], L = Math.hypot(d[0], d[1]);
  const lead = 0.55 + 0.12 * Math.sin(t * 9);
  let x = s[0] + (d[0] / L) * lead, z = s[2] + (d[1] / L) * lead;
  const after = Math.max(0, t - t1);
  x += 2.8 * (1 - Math.exp(-after * 2.2)); z -= 1.2 * (1 - Math.exp(-after * 2.2));
  return { p: [x, 0.11, z], spin: (t - t0) * 14 };
};
/** keeper dive toward the striker's feet: from his line to the ball, airborne, lands flat */
export const diveAt = (t: number, t0 = W.dive, to: V3 = [0.55, 0, -2.0], dur = 0.75): { p: V3; roll: number; air: number } => {
  const u = clamp01((t - t0) / dur);
  const p = lerp3(KEEP, to, easeOut(u));
  const y = 0.9 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (1 - u * 0.3);
  return { p: [p[0], Math.max(0, y), p[2]], roll: 1.4 * smooth(u * 1.6), air: u };
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "night";
export type Scene = "hook" | "party" | "board" | "play" | "hero" | "award" | "run" | "dive" | "crack" | "down" | "nosubs"
  | "getsup" | "xray" | "save" | "vase" | "bed" | "whistle" | "doctor" | "film" | "again" | "end";
export type ShotDef = { id: number; a: number; b: number; light: Light; scene: Scene; sunAz?: number; sunEl?: number };
const sec = (s: number) => Math.round(s * FPS);
const CUTS: [number, Light, Scene][] = [
  [0, "golden", "hook"], [3.6, "golden", "party"], [7.9, "day", "board"], [10.5, "day", "play"], [13.1, "day", "hero"],
  [15.8, "day", "award"], [18.9, "day", "run"], [20.4, "day", "dive"], [22.6, "day", "crack"], [23.4, "day", "down"],
  [26.0, "day", "nosubs"], [28.6, "day", "getsup"], [30.7, "day", "xray"], [40.5, "day", "save"], [44.6, "day", "vase"],
  [47.2, "night", "bed"], [50.3, "golden", "whistle"], [54.5, "golden", "doctor"], [58.2, "golden", "film"],
  [61.9, "day", "again"], [66.5, "golden", "end"],
];
export const SHOTS: ShotDef[] = CUTS.map(([s, light, scene], i) => ({
  id: i + 1, a: sec(s), b: i + 1 < CUTS.length ? sec(CUTS[i + 1][0]) : TOTAL, light, scene,
  sunAz: light === "golden" ? 145 : 130, sunEl: light === "golden" ? 16 : light === "night" ? 50 : 38,
}));
const ID = (sc: Scene) => SHOTS.find((s) => s.scene === sc)!;
/** crossfades (frames); white flashes */
export const XFADE: Record<number, number> = { [ID("hero").id]: 8, [ID("end").id]: 10 };
export const FLASHES = [sec(W.crack), sec(58.4)];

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
export const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const orbit = (c: V3, r: number, h: number, az: number, lookY: number, fov = 40, roll = 0): Shot =>
  ({ pos: [c[0] + r * Math.sin(az), h, c[2] - r * Math.cos(az)], look: [c[0], lookY, c[2]], fov, roll });

const K = KEEP;
const S = (sc: Scene) => ID(sc).a;
export const CAMS: Record<number, Key[]> = {};
const cam = (sc: Scene, keys: Key[]) => { CAMS[ID(sc).id] = keys; };
cam("hook", [{ f: 0, s: (f) => dolly([0.9, 1.5, -3.4], [0, 1.45, K[2]], pushK(f, 0, 0.004), { fov: 36, roll: -0.03 }) }]);
cam("party", [{ f: S("party"), s: (f) => orbit([0, 0, -2.6], 6.5, 2.0, -0.35 + 0.0025 * (f - S("party")), 1.2, 40) }]);
cam("board", [{ f: S("board"), s: (f) => { const u = glide((f - S("board")) / 80); return { pos: [14 - 3 * u, 16 - 3 * u, -34 + 4 * u], look: [0, 6 - 2 * u, 4], fov: 46 }; } }]);
cam("play", [{ f: S("play"), s: (f) => { const x = -6 + 0.035 * (f - S("play")); return { pos: [x + 3, 0.9, -24], look: [x, 0.8, -15], fov: 42, roll: 0.02 }; } }]);
cam("hero", [{ f: S("hero") - 4, s: (f) => dolly([0.6, 0.35, -4.0], [0, 1.5, K[2]], pushK(f, S("hero"), 0.003), { fov: 42 }) }]);
cam("award", [{ f: S("award"), s: (f) => dolly([-0.5, 1.55, -2.9], [0, 1.5, K[2]], pushK(f, S("award"), 0.003, 0.008, 24), { fov: 34, roll: 0.03 }) }]);
cam("run", [{ f: S("run"), s: (f) => { const p = strikerRunAt(T(f)); return { pos: [p[0] + 3.2, 1.0, p[2] - 1.6], look: [p[0] - 0.4, 0.8, p[2] + 1.0], fov: 44, roll: -0.02 }; } }]);
cam("dive", [{ f: S("dive"), s: (f) => dolly([-2.6, 0.45, -4.4], [0.5, 0.6, -1.6], pushK(f, S("dive"), 0.003), { fov: 46, roll: 0.03 }) }]);
cam("crack", [{ f: S("crack"), s: (f) => dolly([-2.9, 0.7, -5.0], [0.05, 0.5, -1.3], pushK(f, S("crack"), 0.006, 0.02, 14), { fov: 44, roll: -0.06 }) }]);
cam("down", [{ f: S("down"), s: (f) => dolly([-2.2, 0.9, -5.6], [-0.15, 0.45, -1.43], pushK(f, S("down"), 0.0035), { fov: 40, roll: 0.02 }) }]);
cam("nosubs", [{ f: S("nosubs"), s: (f) => dolly([6.5, 1.6, -11], [0.6, 0.6, -2.2], pushK(f, S("nosubs"), 0.0022), { fov: 40 }) }]);
cam("getsup", [{ f: S("getsup"), s: (f) => dolly([-0.9, 1.0, -4.6], [0.4, 1.0, -1.9], pushK(f, S("getsup"), 0.003), { fov: 40, roll: 0.02 }) }]);
cam("xray", [{ f: S("xray"), s: (f) => dolly([0.0, 1.6, -2.0], [0, 1.65, K[2]], pushK(f, S("xray"), 0.0012), { fov: 34 }) }]);
cam("save", [{ f: S("save"), s: (f) => dolly([1.8, 0.7, -6.2], [-1.0, 1.0, K[2]], pushK(f, S("save"), 0.003), { fov: 44, roll: -0.03 }) }]);
cam("vase", [{ f: S("vase"), s: (f) => orbit([K[0], 0, K[2]], 3.2, 1.5, 0.25 - 0.004 * (f - S("vase")), 1.4, 36) }]);
cam("bed", [{ f: S("bed"), s: (f) => dolly([BED[0] + 0.4, 1.3, BED[2] - 3.2], [BED[0], 0.95, BED[2] + 0.2], pushK(f, S("bed"), 0.004), { fov: 40 }) }]);
cam("whistle", [{ f: S("whistle"), s: (f) => orbit([0, 0, -3.2], 7.0, 1.7, 0.3 - 0.003 * (f - S("whistle")), 1.3, 40) }]);
cam("doctor", [{ f: S("doctor"), s: (f) => dolly([-2.0, 1.5, -8.0], [0.62, 1.2, -1.1], pushK(f, S("doctor"), 0.0025), { fov: 38 }) },
  { f: sec(55.8), cut: true, s: (f) => dolly([-1.2, 1.5, -6.6], [0.62, 1.25, -1.1], pushK(f, sec(55.8), 0.003, 0.008, 22), { fov: 38, roll: -0.03 }) }]);
cam("film", [{ f: S("film"), s: (f) => dolly([0.0, 1.6, -2.4], [0, 1.6, K[2]], pushK(f, S("film"), 0.002), { fov: 36 }) }]);
cam("again", [{ f: S("again"), s: (f) => { const p = strikerRunAt(T(f), 63.0, W.again + 0.6); return { pos: [-3.3 + 0.1 * p[0], 0.6, -5.6], look: [0.02, 0.6, -1.28], fov: 48, roll: 0.02 }; } }]);
cam("end", [{ f: S("end") - 5, s: (f) => { const u = glide((f - S("end")) / 70); return { pos: [5 + 4 * u, 3 + 6 * u, -12 - 8 * u], look: [0, 1.2, -1.5], fov: 42 }; } }]);

/** impact kicks: the crack, the save, the second dive */
const KICKS: [number, number][] = [[W.crack, 1.6], [W.save1 + 0.5, 0.7], [W.again + 0.6, 0.9]];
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

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyes = (p: V3, h: number) => (): V3 => [p[0], p[1] + h, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 12, focus: eyes(KEEP, 1.4) },
  { f: S("party"), cInf: 6, focus: () => [0, 1.2, -3.2] },
  { f: S("board"), cInf: 0 },
  { f: S("play"), cInf: 5 },
  { f: S("hero"), cInf: 10, focus: eyes(KEEP, 1.3) },
  { f: S("award"), cInf: 12, focus: eyes(KEEP, 1.45) },
  { f: S("run"), cInf: 8, focus: (f) => strikerRunAt(T(f)) },
  { f: S("dive"), cInf: 7, focus: () => [0.5, 0.5, -1.8] },
  { f: S("crack"), cInf: 10, focus: () => [0.6, 0.5, -2.0] },
  { f: S("down"), cInf: 6, focus: () => [0.5, 0.2, -1.95] },
  { f: S("nosubs"), cInf: 4 },
  { f: S("getsup"), cInf: 8, focus: () => [0.4, 1.2, -1.9] },
  { f: S("xray"), cInf: 14, focus: eyes(KEEP, 1.5) },
  { f: S("save"), cInf: 7, focus: () => [-1.2, 1.0, K[2]] },
  { f: S("vase"), cInf: 11, focus: eyes(KEEP, 1.4) },
  { f: S("bed"), cInf: 8, focus: () => [BED[0], 1.0, BED[2] + 0.2] },
  { f: S("whistle"), cInf: 7, focus: () => [0, 1.3, -3.2] },
  { f: S("doctor"), cInf: 9, focus: () => [0.6, 1.4, -1.3] },
  { f: S("film"), cInf: 16, focus: eyes(KEEP, 1.5) },
  { f: S("again"), cInf: 6, focus: () => [0.3, 0.6, -2.0] },
  { f: S("end"), cInf: 3 },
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

/** overlay windows (s): the Manim X-ray insert and the X-ray film, end card */
export const XRAY = { a: 30.7, b: 40.5 };
export const FILM = { a: 58.2, b: 61.9 };
export const ENDCARD = { a: 66.5, b: 69.0 };
