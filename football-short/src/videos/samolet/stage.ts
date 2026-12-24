// SAMOLET staging: who stands where and what every bomber does, as a pure function of (scene, time).
import * as THREE from "three";
import { CamInfo, Expr, FrontOpts, Stage, blob, fxStars, lidAt, person, q, setLight, who } from "./cast";
import { Pen, INK } from "../penalty/toon";
import { EPLATE_T, HIT_T, LAND_T, SHOTS, V3, WPLATE_T, WRONG_T, clamp01, easeOut, lerp, sceneAt, smooth } from "./story";
import { AX, ENG } from "./sets";

const pow = (p: Pen, k: number) => {
  const pts = (r: number): [number, number][] => Array.from({ length: 22 }, (_, i) => { const a = (i * Math.PI) / 11 + 0.2, q2 = r * (i % 2 ? 0.52 : 0.85 + 0.15 * Math.sin(i * 2.7)); return [250 + q2 * Math.cos(a), 250 + q2 * Math.sin(a)]; });
  const r = 90 + 150 * easeOut(k), h = Math.max(0, (k - 0.35) / 0.65), g = p.g; p.poly(pts(r), "#ffb02a", 9); p.poly(pts(r * 0.62), "#fff6d6", 0);
  if (h > 0) { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); pts(r * 1.08 * h).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.restore(); }
};
const PAL = { dust: ["#3a2a34", "#e9dcc0", "#fff6df"], smoke: ["#1c1620", "#4a4450", "#6d6673"], fire: ["#3a1410", "#ff7a1f", "#ffd84a"] } as const;
const cloud = (p: Pen, k: number, c: readonly string[]) => {
  const g = p.g, r = 1 - k * k, B = [[170, 300, 78], [250, 255, 100], [335, 300, 82], [215, 335, 70], [300, 335, 70]];
  const all = (e: number, s: string) => { g.fillStyle = s; for (const [x, y, R] of B) { g.beginPath(); g.arc(250 + (x - 250) * (0.7 + 0.8 * k), y - 60 * k, Math.max(0, R * r + (r > 0.05 ? e : 0)), 0, Math.PI * 2); g.fill(); } };
  all(9, c[0]); all(0, c[1]); g.save(); g.translate(-14 * r, -18 * r); all(-22, c[2]); g.restore();
};
export type PlaneState = { p: V3; yaw?: number; pitch?: number; roll?: number; spin?: number; holes?: boolean; gear?: boolean; armW?: number[]; armE?: number[] };
export type Out = Stage & { planes: PlaneState[]; crate?: boolean; mark?: boolean };
const FRONT = { side: false, mirror: false }, EU = new THREE.Euler(0, 0, 0, "YXZ");
const local = (s: PlaneState, l: V3): V3 => { const v = new THREE.Vector3(...l).applyEuler(EU.set(s.pitch ?? 0, s.yaw ?? 0, s.roll ?? 0, "YXZ")); return [v.x + s.p[0], v.y + s.p[1], v.z + s.p[2]]; };

export const stage = (id: number, t: number, cam: CamInfo): Out => {
  const out: Out = { places: [], fx: [], planes: [] }, s = SHOTS[id - 1], sc = s.scene, lt = t - sceneAt(sc);
  setLight(s.light, cam);
  const put = (n: string, p: V3, expr: Expr, fo: FrontOpts = {}, o: { scale?: number; roll?: number; shadow?: number; lid?: number } = {}) => {
    const w = who(n), pl = person(cam, w, p[0], p[1], p[2], FRONT, { mode: "stand", expr, blink: o.lid ?? lidAt(t, w.i), headTilt: 1.4 * Math.sin(t * 2.1 + w.i), ...fo }, {}, o.scale), base = pl.draw;
    // round glasses for the mathematician, drawn over the finished face
    if (n === "wald") { pl.key += "|gl"; pl.draw = (pen: Pen) => { base(pen); glasses(pen); }; }
    out.places.push({ ...pl, roll: o.roll }); if (o.shadow !== 0) blob(out, p[0], 0, p[2], (o.scale ?? 1) * (o.shadow ?? 1));
  };
  const burst = (p: V3, t0: number, w = 1.4, d = 0.4) => { const k = (lt - t0) / d; if (k < 0 || k >= 1) return; const u = q(k, 12); out.fx.push({ key: `pow${u}`, cw: 500, ch: 500, draw: (g) => pow(g, u), x: p[0], y: p[1], z: p[2], w, h: w }); };
  const puff = (p: V3, k: number, w: number, c: keyof typeof PAL = "dust") => { if (k < 0 || k >= 1) return; const u = q(k, 14); out.fx.push({ key: `${c}${u}`, cw: 500, ch: 500, draw: (g) => cloud(g, u, PAL[c]), x: p[0], y: p[1] + 0.1 * u, z: p[2], w, h: w }); };
  const wave = (w: number, a = 0.45) => q(0.5 + a * Math.sin(t * w), 16), hop = (w: number, h = 0.16, ph = 0) => h * Math.abs(Math.sin(t * w + ph));
  const cheer = (ph: number) => q(0.88 + 0.12 * Math.sin(t * 7.5 + ph), 20);
  const drop = (T: number, d = 0.28) => (lt < T - d ? -1 : (lt - T + d) / d + 0.001);

  switch (sc) {
    case "hook": out.planes.push({ p: [0, 0, 0], yaw: 0.28 }); put("mech", [2.1, 0, -5.9], lt < 0.9 ? "shock" : "nervous", { look: -1 }); put("officer", [0.6, 0, -6.3], "stern", { look: 1 }); break;
    case "you": out.planes.push({ p: [0, 0, 0], yaw: 0.28 }); put("mech", [1.5, 0, -6.5], "grin", { wave: wave(11, 0.35), headTilt: 7 }); break;
    case "fly": [[0, 40, 3], [5.6, 43.6, 13], [-5.6, 42.8, 11]].forEach(([x, y, z], i) => {
      const P: PlaneState = { p: [x, y + 0.35 * Math.sin(t * 2 + i * 2), z - 3.5 * lt], roll: 0.05 * Math.sin(t * 1.7 + i), spin: 1, gear: false }; out.planes.push(P);
      if (i === 1) for (let k = 0; k < 9; k++) { const u = ((t * 1.3 + k / 9) % 1); puff(local(P, [4.4, AX + 0.4 + u, 1 + u * 7]), 0.1 + u * 0.85, 1.2 + u, "smoke"); }
    }); break;
    case "land": {
      const u = clamp01(lt / LAND_T), z = lerp(15, 5, u) - Math.max(0, 9 * easeOut((lt - LAND_T) / 2.4)), P: PlaneState = { p: [0, 3.6 * (1 - u) ** 1.4 + 0.16 * Math.abs(Math.sin(Math.max(0, lt - LAND_T) * 9)) * Math.exp(-Math.max(0, lt - LAND_T) * 3), z], pitch: 0.07 * (1 - u), roll: 0.07 * Math.sin(t * 3) * (1 - 0.6 * u), spin: 1 }; out.planes.push(P);
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) puff([sx * (ENG + 0.4 * k), 0.4, 4.5 - k], (lt - LAND_T - 0.06 * k) / 0.7, 1.5);
      for (let k = 0; k < 6; k++) { const v = (t * 1.2 + k / 6) % 1; puff(local(P, [-4.2, AX + 0.4 + 1.6 * v, 1 + v * 4]), 0.1 + v * 0.85, 0.9 + v, "smoke"); } break;
    }
    case "holes": out.planes.push({ p: [0, 0, 0] }); put("pilot", [1.7, 0, 3.4], "dazed", { headTilt: 9 * Math.sin(t * 3) }); { const v = q((t * 0.9) % 1, 20); out.fx.push({ key: `stars${v}`, cw: 420, ch: 210, draw: (g) => fxStars(g, v), x: 1.7, y: 1.98, z: 3.4, w: 0.8, h: 0.4 }); } break;
    case "wing": case "tail": case "fus": out.planes.push({ p: [0, 0, 0] }); break;
    case "eng": out.planes.push({ p: [0, 0, 0] }); put("mech", [3.75, 0, -4.3], "smile", { wave: wave(6, 0.3), look: -1 }); break;
    case "few": out.planes.push({ p: [0, 0, 0] }); out.crate = true; put("mech", [0.98, 0, -6.6], "nervous", { look: -1 }); put("officer", [-1.0, 0, -6.6], "stern", { look: 1, headTilt: -3 }); break;
    case "few2": out.planes.push({ p: [0, 0, 0] }); out.crate = true; put("mech", [0.98, 0, -6.6], "shock", {}); put("officer", [-1.0, 0, -6.6], "nervous", {}); break;
    case "wrong": {
      out.planes.push({ p: [0, 0, 0], armW: [drop(WPLATE_T[0]), drop(WPLATE_T[1])] }); const bad = lt > WRONG_T;
      put("officer", [1.9, 0, -5.6], bad ? "shock" : "grin", { wave: bad ? 0 : wave(9, 0.3) }); put("mech", [0.4, 0, -5.9], bad ? "pained" : "neutral", {});
      for (const [i, sx] of [[0, -1], [1, 1]] as const) for (const x of [3.6, 5.2]) puff([sx * x, AX + 0.4, -0.6], (lt - WPLATE_T[i]) / 0.5, 1.2); break;
    }
    case "back": out.planes.push({ p: [0, 0, 1], yaw: -0.18 }); put("pilot", [0.75, hop(8, 0.26), -6.6], "laugh", { spread: cheer(0) }); put("pilot2", [-0.55, hop(8, 0.26, 1.2), -6.3], "relief_open", { spread: cheer(1.5) }); break;
    case "hit": {
      const k = Math.max(0, lt - HIT_T), P: PlaneState = { p: [0, 39 - 2.2 * k * k, -1.0 * lt], roll: 0.04 * Math.sin(t * 3) + 0.42 * smooth(k / 0.9), pitch: -0.32 * smooth(k / 1.0), spin: 1, gear: false, holes: false }; out.planes.push(P);
      const e: V3 = local(P, [ENG, AX, -2.2]); burst([e[0], e[1], e[2] - 0.8], HIT_T, 4.2, 0.45);
      for (let i = 0; i < 5; i++) { const u = (lt * 1.1 + i * 0.37) % 1; puff([[-5, 6, -8, 8, 3][i], 39 + [5, -3, 0, 6, 9][i], 8 + i * 5], 0.15 + u * 0.8, 3.2, "smoke"); }
      if (k > 0) { for (let i = 0; i < 12; i++) { const u = (t * 1.5 + i / 12) % 1; if (u < k * 2.5) puff(local(P, [ENG + 0.3 * Math.sin(i * 9), AX + 0.5 + 1.6 * u, -1.6 + u * 8]), 0.08 + u * 0.85, 1.6 + 1.6 * u, "smoke"); }
        for (let i = 0; i < 5; i++) { const u = (t * 2.6 + i / 5) % 1; puff(local(P, [ENG + 0.2 * Math.sin(i * 7), AX + 0.45 + 0.5 * u, -2.3 + u * 2.2]), 0.05 + u * 0.8, 1.7, "fire"); } } break;
    }
    case "empty": out.mark = true; put("mech", [0.8, 0, -4.0], "pained", { headTilt: 6 }, { shadow: 1 }); put("officer", [-0.8, 0, -4.0], "nervous", { headTilt: -5 }, { shadow: 1 }); break;
    case "arm": case "arm2": {
      const l2 = sc === "arm" ? lt : 9, d = (T: number) => (l2 < T - 0.3 ? -1 : (l2 - T + 0.3) / 0.3 + 0.001);
      out.planes.push({ p: [0, 0, 0], armE: [d(EPLATE_T[0]), d(EPLATE_T[1])] });
      if (sc === "arm") { burst([-ENG, AX, -3.4], EPLATE_T[0], 3); burst([ENG, AX, -3.4], EPLATE_T[1], 3); put("officer", [0, 0, -5.6], lt > EPLATE_T[1] ? "grin" : "neutral", {}); }
      else put("mech", [3.85, 0, -4.3], "laugh", { spread: cheer(0) }); break;
    }
    case "wald": put("wald", [0.65, 0, 0.8], lt < 1.2 ? "neutral" : "smile_closed", { wave: q(0.25 + 0.2 * Math.sin(t * 3), 16) }); break;
    case "end": out.planes.push({ p: [0, 0, 0], armE: [2, 2] });
      ([["officer", -1.05, "laugh"], ["mech", 1.05, "grin"], ["pilot", 0, "laugh"]] as const).forEach(([n, x, e], i) => put(n, [x, hop(7.5, 0.18, i * 1.1), -6.6 + (i === 2 ? 0.5 : 0)], e, i === 1 ? { wave: wave(10, 0.4) } : { spread: cheer(i) })); break;
  }
  return out;
};
const GL = { x: 300, y: 331, dx: 32, r: 29 };
const glasses = (p: Pen) => { for (const s of [-1, 1]) p.arc(GL.x + s * GL.dx, GL.y, GL.r, GL.r, 0, 360, 6); p.arc(GL.x, GL.y, 7, 6, 180, 360, 6); void INK; };
