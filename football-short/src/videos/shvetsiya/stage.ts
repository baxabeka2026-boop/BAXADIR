// SHVETSIYA staging: who stands where and what every car and the moose do, as a pure function of (scene, time).
import { CamInfo, Expr, FrontOpts, Stage, blob, lidAt, person, q, setLight, who } from "./cast";
import { Pen, INK } from "../penalty/toon";
import { SHOTS, SKID_T, TICK_T, V3, clamp01, easeOut, sceneAt, smooth } from "./story";

const PAL = { dust: ["#3a2a34", "#e9dcc0", "#fff6df"], smoke: ["#1c1620", "#4a4450", "#6d6673"] } as const;
const cloud = (p: Pen, k: number, c: readonly string[]) => {
  const g = p.g, r = 1 - k * k, B = [[170, 300, 78], [250, 255, 100], [335, 300, 82], [215, 335, 70], [300, 335, 70]];
  const all = (e: number, s: string) => { g.fillStyle = s; for (const [x, y, R] of B) { g.beginPath(); g.arc(250 + (x - 250) * (0.7 + 0.8 * k), y - 60 * k, Math.max(0, R * r + (r > 0.05 ? e : 0)), 0, Math.PI * 2); g.fill(); } };
  all(9, c[0]); all(0, c[1]); g.save(); g.translate(-14 * r, -18 * r); all(-22, c[2]); g.restore();
};
export type CarState = { p: V3; yaw?: number; dip?: number; hop?: number; roll?: number; s?: V3 };
export type Out = Stage & { cars: CarState[]; moose?: { p: V3; yaw: number; walk: number; look?: number; nod?: number }; min: number };
const FRONT = { side: false, mirror: false };
const GAP = 5.4, RIDE = ["driver", "lady", "taxi"];

export const stage = (id: number, t: number, cam: CamInfo): Out => {
  const out: Out = { places: [], fx: [], cars: [], min: 290 }, s = SHOTS[id - 1], sc = s.scene, lt = t - sceneAt(sc);
  setLight(s.light, cam);
  const put = (n: string, p: V3, expr: Expr, fo: FrontOpts = {}, o: { scale?: number; roll?: number; shadow?: number; lid?: number } = {}) => {
    const w = who(n), pl = person(cam, w, p[0], p[1], p[2], FRONT, { mode: "stand", expr, blink: o.lid ?? lidAt(t, w.i), headTilt: 1.4 * Math.sin(t * 2.1 + w.i), ...fo }, {}, o.scale);
    out.places.push({ ...pl, roll: o.roll }); if (o.shadow !== 0) blob(out, p[0], 0, p[2], (o.scale ?? 1) * (o.shadow ?? 1));
  };
  const puff = (p: V3, k: number, w: number, c: keyof typeof PAL = "dust") => { if (k < 0 || k >= 1) return; const u = q(k, 14); out.fx.push({ key: `${c}${u}`, cw: 500, ch: 500, draw: (g) => cloud(g, u, PAL[c]), x: p[0], y: p[1] + 0.1 * u, z: p[2], w, h: w }); };
  const wave = (w: number, a = 0.45) => q(0.5 + a * Math.sin(t * w), 16), hop = (w: number, h = 0.16, ph = 0) => h * Math.abs(Math.sin(t * w + ph));
  const cheer = (ph: number) => q(0.88 + 0.12 * Math.sin(t * 7.5 + ph), 20);

  /** the column: first car's centre at z0; riders look out of the roof hatch */
  const column = (z0: number, o: (i: number) => Partial<CarState> = () => ({}), n = 6, ride?: (i: number) => [Expr, FrontOpts] | null) => {
    for (let i = 0; i < n; i++) { const c: CarState = { p: [0, 0, z0 + i * GAP], ...o(i) }; out.cars.push(c); const r = ride?.(i); if (r) put(RIDE[i % 3], [c.p[0], 0.52 + (c.hop ?? 0), c.p[2] - 0.05], r[0], r[1], { shadow: 0 }); }
  };
  const idle = (i: number) => ({ hop: 0.012 * Math.sin(t * 38 + i * 2) });

  switch (sc) {
    case "hook": column(10.5 - 3.9 * lt, (i) => ({ hop: 0.05 * Math.abs(Math.sin(t * 13 + i * 1.7)), roll: 0.015 * Math.sin(t * 9 + i) }), 6, (i) => [i === 1 ? "laugh" : "smile", { wave: i ? undefined : wave(8, 0.3) }]);
      for (let k = 0; k < 5; k++) { const v = (t * 1.6 + k / 5) % 1; puff([k % 2 ? -1.1 : 1.1, 0.3, 13 - 3.9 * lt + v * 3], 0.15 + v * 0.8, 0.8 + v); } break;
    case "brake": {
      const u = clamp01(lt / SKID_T), after = Math.max(0, lt - SKID_T), spring = Math.exp(-after * 5) * Math.cos(after * 17), dip = lt < SKID_T ? 0.1 * u : 0.1 * spring;
      column(4.2 * (1 - u) ** 2, (i) => ({ p: [0, 0, 4.2 * (1 - u) ** 2 + i * (GAP - 0.75 * u)], dip: dip * (1 - i * 0.12), s: [1, 1, 1 - 0.05 * Math.max(0, spring) * (lt < SKID_T ? 0 : 1)] }), 6, (i) => ["shock", { spread: i === 0 ? q(0.85 + 0.1 * Math.sin(t * 20), 20) : undefined }]);
      for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) puff([sx * (0.95 + 0.25 * k), 0.35, -1.6 + k * 1.1], (lt - 0.12 - 0.07 * k) / 0.85, 1.4); break;
    }
    case "attn": column(0, idle, 5); put("cop", [0, 0, -6.6], "laugh", { spread: q(0.95 + 0.08 * Math.sin(t * 12), 20) }); break;
    case "city": column(-9 + 1.2 * lt * -1, (i) => ({ hop: 0.03 * Math.abs(Math.sin(t * 12 + i)) }), 9); break;
    case "date": column(1.2 - 0.9 * lt, (i) => ({ hop: 0.02 * Math.abs(Math.sin(t * 12 + i)) }), 6, (i) => (i === 0 ? ["neutral", { headTilt: 5 * Math.sin(t * 2) }] : ["dazed", {}])); break;
    case "yawn": column(-0.4, idle, 5, (i) => (i === 0 ? [lt > 0.55 && lt < 1.5 ? "relief_open" : "dazed", { headTilt: 9 * Math.sin(t * 2.4), blink: lt > 0.5 ? 1 : 0.6 }] : ["neutral", {}])); break;
    case "clock": out.min = 290; column(0, idle, 5); break;
    case "row": { const u = easeOut(lt / 0.9); column(3.4 - 3.4 * u, (i) => ({ p: [0, 0, (3.4 + i * 0.5) * (1 - easeOut((lt - i * 0.07) / 0.8)) + i * (GAP - 0.7)], dip: 0.07 * Math.exp(-Math.max(0, lt - 0.35 - i * 0.07) * 6) * Math.cos(Math.max(0, lt - 0.35 - i * 0.07) * 15) * clamp01(lt / 0.2) }), 7, (i) => [i % 2 ? "nervous" : "shock", {}]); break; }
    case "stop": column(0, idle, 5); put("cop", [0, hop(5, 0.03), -5.8], lt < 0.55 ? "whistle" : "stern", { spread: q(0.98, 20) }); break;
    case "moose": { out.min = 298; column(1.0, undefined, 5, (i) => (i === 0 ? ["shock", { look: lt < 0.3 ? -1 : 1 }] : ["nervous", {}])); const x = -3.2 + 3.0 * lt; out.moose = { p: [x, 0.05 * Math.abs(Math.sin(x * 2.6)), -4.6], yaw: -Math.PI / 2 + 0.25, walk: x * 2.6, look: 0.35 + 0.15 * Math.sin(t * 3), nod: 0.06 * Math.sin(x * 5.2) }; break; }
    case "wait": out.min = 299; column(0, undefined, 5); (["driver", "cop", "lady"] as const).forEach((n, i) => put(n, [0.84 - i * 0.84, 0, -4.6 - (i === 1 ? 0.35 : 0)], i === 1 ? "stern" : "nervous", { look: 1, headTilt: 3 * Math.sin(t * 5 + i * 1.3) })); break;
    case "five": out.min = 299 + smooth((lt - TICK_T + 0.12) / 0.12); column(0, undefined, 5); break;
    case "go": { out.min = 300; const g = Math.max(0, lt - 0.25); column(-1.3 * g ** 1.6, (i) => ({ hop: 0.1 * Math.abs(Math.sin(t * 11 + i * 1.3)), dip: -0.06 * Math.exp(-g * 3), roll: 0.03 * Math.sin(t * 10 + i) }), 6, (i) => ["laugh", i % 2 ? { wave: wave(11, 0.4) } : { spread: cheer(i) }]);
      put("cop", [2.0, hop(9, 0.14), -6.2], "laugh", { wave: wave(13, 0.45) }); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) puff([sx * (1 + 0.3 * k), 0.4, 2.4 + k], (lt - 0.06 * k) / 0.8, 1.3, "smoke"); break; }
    case "but": out.min = 301; column(0, idle, 5); put("cop", [0, lt < 0.3 ? 0.35 * Math.sin((lt / 0.3) * Math.PI) : 0, -6], lt < 0.7 ? "shock" : "nervous", { headTilt: lt > 0.7 ? 8 * Math.sin(t * 3) : 0 }); break;
    case "odd": out.min = 301; column(1.5, idle, 5); (["taxi", "cop", "lady"] as const).forEach((n, i) => put(n, [1.0 - i * 1.0, 0, -6 - (i === 1 ? 0.3 : 0)], (["dazed", "nervous", "shock"] as const)[i], { look: ([1, -1, 1] as const)[i], headTilt: 8 * Math.sin(t * 3.2 + i * 2) })); break;
    case "hint": put("brit", [0, hop(9, 0.07), -6.4], "laugh", { headTilt: 6 * Math.sin(t * 9) }); break;
    case "hint2": put("brit", [0.1, hop(7, 0.06), -6.4], lt < 0.8 ? "grin" : "laugh", { wave: wave(9, 0.4) }); put("n6", [-1.3, hop(8, 0.08, 1), -5.6], "laugh", { spread: cheer(2) }); break;
    case "ans2": column(0, idle, 5); put("driver", [0, hop(6, 0.05), -6.5], "grin", { wave: wave(12, 0.4), headTilt: 5 }); break;
    case "ten": case "ten2": {
      column(2, idle, 5); const up = sc === "ten2";
      for (let i = 0; i < 10; i++) { const back = i > 4, x = ((i % 5) - 2) * 0.98 + (back ? 0.3 : -0.15), k = clamp01((lt - 0.12 - i * 0.12) / 0.22); if (!up && k <= 0) continue;
        const y = up ? hop(8, 0.3, i * 0.9) : 3.4 * (1 - k) ** 2 + (k >= 1 ? hop(7, 0.08, i) : 0);
        put(`n${i}`, [x, y, back ? -5.1 : -6.5], up || i % 3 ? "laugh" : "grin", { spread: up || i % 2 ? cheer(i) : undefined, wave: up || i % 2 ? undefined : wave(9, 0.35) }); }
      if (up) for (let i = 0; i < 90; i++) { const r = (n: number) => { const v = Math.sin(i * 91.7 + n * 47.3) * 9631.7; return v - Math.floor(v); }, u = (r(1) + lt * (0.22 + 0.15 * r(2))) % 1, c = Math.floor(r(3) * 4), rot = q((lt * (1 + 2 * r(4)) + r(5)) % 1, 12);
        out.fx.push({ key: `conf${c}|${rot}`, cw: 64, ch: 64, draw: (g) => { const w = 24 * Math.abs(Math.cos(rot * Math.PI)) + 4; g.g.save(); g.g.translate(32, 32); g.g.rotate(rot * 6.28); g.g.fillStyle = ["#ff5a5f", "#ffd84a", "#3fb8ff", "#5fd07a"][c]; g.g.fillRect(-w / 2, -26, w, 52); g.g.restore(); }, x: (r(6) - 0.5) * 8 + 0.3 * Math.sin(lt * 3 + i), y: 6.4 * (1 - u), z: -9 + 5 * r(7), w: 0.17, h: 0.17 }); }
      break;
    }
    case "list": {
      column(0, idle, 5); put("cop", [0.55, 0, -6.5], lt < 1.1 ? "smile" : "grin", { look: -1, wave: wave(4, 0.25) });
      const u = easeOut(lt / 0.4); out.fx.push({ key: "list", cw: 420, ch: 620, draw: roll, x: -0.55, y: 1.45, z: -6.7, w: 1.12 * u, h: 1.65 * u, rot: 0.05 * Math.sin(t * 2.2) }); break;
    }
    case "sub": case "like": column(0, idle, 5); put("lady", [0.6, sc === "like" ? hop(8, 0.18) : 0, -6.5], sc === "like" ? "laugh" : "smile", { wave: wave(7, 0.35) }); put("driver", [-0.6, sc === "like" ? hop(8, 0.18, 1.3) : 0, -6.5], "grin", sc === "like" ? { spread: cheer(1) } : { look: 1 }); break;
    case "end": column(1, idle, 5); out.moose = { p: [-2.15, 0, -1.2], yaw: -0.2, walk: 0, look: 0.3 * Math.sin(t * 1.7), nod: 0.12 * Math.sin(t * 7.5) };
      ([["cop", -1.0, "grin"], ["driver", 1.0, "laugh"], ["lady", 0, "laugh"]] as const).forEach(([n, x, e], i) => put(n, [x, hop(7.5, 0.13, i * 1.1), -6.6 + (i === 2 ? 0.4 : 0)], e, i === 1 ? { wave: wave(10, 0.4) } : { spread: cheer(i) })); break;
  }
  if (["ans2", "ten", "ten2", "list", "sub", "like", "end"].includes(sc)) out.min = 302;
  return out;
};
/** the winners' list: ten numbered rows, names still hidden */
const roll = (p: Pen) => {
  const g = p.g; g.fillStyle = INK; g.beginPath(); g.roundRect(14, 14, 392, 592, 26); g.fill(); g.fillStyle = "#fff8e4"; g.beginPath(); g.roundRect(24, 24, 372, 572, 20); g.fill();
  g.fillStyle = "#f0a52e"; g.fillRect(24, 44, 372, 72); g.fillStyle = "#fff"; g.font = '900 44px "Inter Display", Inter, sans-serif'; g.textAlign = "center"; g.fillText("ТОП 10", 210, 96);
  for (let i = 0; i < 10; i++) { const y = 156 + i * 44; g.fillStyle = "#241726"; g.font = '900 30px "Inter Display", Inter, sans-serif'; g.textAlign = "right"; g.fillText(`${i + 1}`, 82, y + 10); g.fillStyle = i < 3 ? "#ffd06a" : "#d9cdb4"; g.beginPath(); g.roundRect(100, y - 13, 150 + ((i * 67) % 110), 25, 12); g.fill(); g.fillStyle = "#241726"; g.textAlign = "left"; g.fillText("?", 364, y + 10); }
};
