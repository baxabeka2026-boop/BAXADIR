// SAMOLET staging: who stands where and what every bomber does, as a pure function of (scene, time).
import * as THREE from "three";
import { CamInfo, Expr, FrontOpts, Stage, blob, fxStars, lidAt, person, q, setLight, who } from "./cast";
import { Pen, INK } from "../penalty/toon";
import { LAND_T, SHOTS, V3, clamp01, easeOut, lerp, sceneAt } from "./story";
import { AX, ENG } from "./sets";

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
    const w = who(n), pl = person(cam, w, p[0], p[1], p[2], FRONT, { mode: "stand", expr, blink: o.lid ?? lidAt(t, w.i), headTilt: 1.4 * Math.sin(t * 2.1 + w.i), ...fo }, {}, o.scale);
    out.places.push({ ...pl, roll: o.roll }); if (o.shadow !== 0) blob(out, p[0], 0, p[2], (o.scale ?? 1) * (o.shadow ?? 1));
  };
  const puff = (p: V3, k: number, w: number, c: keyof typeof PAL = "dust") => { if (k < 0 || k >= 1) return; const u = q(k, 14); out.fx.push({ key: `${c}${u}`, cw: 500, ch: 500, draw: (g) => cloud(g, u, PAL[c]), x: p[0], y: p[1] + 0.1 * u, z: p[2], w, h: w }); };
  const wave = (w: number, a = 0.45) => q(0.5 + a * Math.sin(t * w), 16), hop = (w: number, h = 0.16, ph = 0) => h * Math.abs(Math.sin(t * w + ph));
  const cheer = (ph: number) => q(0.88 + 0.12 * Math.sin(t * 7.5 + ph), 20);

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
    case "attn": out.planes.push({ p: [0, 0, 0], spin: lt < 0.6 ? 0.4 : 1 }); put("officer", [0, 0, -6.6], "laugh", { spread: q(0.95 + 0.08 * Math.sin(t * 12), 20) }); break;
    case "ans": out.planes.push({ p: [0, 0, 0] }); put("mech", [0.62, 0, -6.5], "shock", { wave: wave(8, 0.3) }); put("pilot", [-0.62, 0, -6.4], "nervous", { look: 1 }); break;
    case "ans2": out.planes.push({ p: [0, 0, 0] }); put("mech", [0, hop(6, 0.05), -6.5], "grin", { wave: wave(12, 0.4), headTilt: 5 }); break;
    case "ten": case "ten2": {
      out.planes.push({ p: [0, 0, 1.5] }); const up = sc === "ten2";
      for (let i = 0; i < 10; i++) { const back = i > 4, x = ((i % 5) - 2) * 0.98 + (back ? 0.3 : -0.15), k = clamp01((lt - 0.12 - i * 0.12) / 0.22); if (!up && k <= 0) continue;
        const y = up ? hop(8, 0.3, i * 0.9) : 3.4 * (1 - k) ** 2 + (k >= 1 ? hop(7, 0.08, i) : 0);
        put(`n${i}`, [x, y, back ? -5.1 : -6.5], up || i % 3 ? "laugh" : "grin", { spread: up || i % 2 ? cheer(i) : undefined, wave: up || i % 2 ? undefined : wave(9, 0.35) }); }
      if (up) for (let i = 0; i < 90; i++) { const r = (n: number) => { const v = Math.sin(i * 91.7 + n * 47.3) * 9631.7; return v - Math.floor(v); }, u = (r(1) + lt * (0.22 + 0.15 * r(2))) % 1, c = Math.floor(r(3) * 4), rot = q((lt * (1 + 2 * r(4)) + r(5)) % 1, 12);
        out.fx.push({ key: `conf${c}|${rot}`, cw: 64, ch: 64, draw: (g) => { const w = 24 * Math.abs(Math.cos(rot * Math.PI)) + 4; g.g.save(); g.g.translate(32, 32); g.g.rotate(rot * 6.28); g.g.fillStyle = ["#ff5a5f", "#ffd84a", "#3fb8ff", "#5fd07a"][c]; g.g.fillRect(-w / 2, -26, w, 52); g.g.restore(); }, x: (r(6) - 0.5) * 8 + 0.3 * Math.sin(lt * 3 + i), y: 6.4 * (1 - u), z: -9 + 5 * r(7), w: 0.17, h: 0.17 }); }
      break;
    }
    case "list": {
      out.planes.push({ p: [0, 0, 0] }); put("officer", [0.55, 0, -6.5], lt < 1.1 ? "smile" : "grin", { look: -1, wave: wave(4, 0.25) });
      const u = easeOut(lt / 0.4); out.fx.push({ key: "list", cw: 420, ch: 620, draw: roll, x: -0.55, y: 1.45, z: -6.7, w: 1.12 * u, h: 1.65 * u, rot: 0.05 * Math.sin(t * 2.2) }); break;
    }
    case "sub": case "like": out.planes.push({ p: [0, 0, 0] }); put("pilot2", [0.6, sc === "like" ? hop(8, 0.18) : 0, -6.5], sc === "like" ? "laugh" : "smile", { wave: wave(7, 0.35) }); put("mech", [-0.6, sc === "like" ? hop(8, 0.18, 1.3) : 0, -6.5], "grin", sc === "like" ? { spread: cheer(1) } : { look: 1 }); break;
    case "end": out.planes.push({ p: [0, 0, 0] });
      ([["officer", -1.0, "grin"], ["mech", 1.0, "laugh"], ["pilot", 0, "laugh"]] as const).forEach(([n, x, e], i) => put(n, [x, hop(7.5, 0.13, i * 1.1), -6.6 + (i === 2 ? 0.4 : 0)], e, i === 1 ? { wave: wave(10, 0.4) } : { spread: cheer(i) })); break;
  }
  return out;
};
/** the winners' list: ten numbered rows, names still hidden */
const roll = (p: Pen) => {
  const g = p.g; g.fillStyle = INK; g.beginPath(); g.roundRect(14, 14, 392, 592, 26); g.fill(); g.fillStyle = "#fff8e4"; g.beginPath(); g.roundRect(24, 24, 372, 572, 20); g.fill();
  g.fillStyle = "#f0a52e"; g.fillRect(24, 44, 372, 72); g.fillStyle = "#fff"; g.font = '900 44px "Inter Display", Inter, sans-serif'; g.textAlign = "center"; g.fillText("ТОП 10", 210, 96);
  for (let i = 0; i < 10; i++) { const y = 156 + i * 44; g.fillStyle = "#241726"; g.font = '900 30px "Inter Display", Inter, sans-serif'; g.textAlign = "right"; g.fillText(`${i + 1}`, 82, y + 10); g.fillStyle = i < 3 ? "#ffd06a" : "#d9cdb4"; g.beginPath(); g.roundRect(100, y - 13, 150 + ((i * 67) % 110), 25, 12); g.fill(); g.fillStyle = "#241726"; g.textAlign = "left"; g.fillText("?", 364, y + 10); }
};
