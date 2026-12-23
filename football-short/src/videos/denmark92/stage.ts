// DENMARK 1992 staging: who stands where, doing what, in every scene. Pure function of (scene, time).
import { CamInfo, Expr, FrontOpts, Stage, blob, fxBall, fxSpeed, fxStars, lidAt, person, q, setLight, viewOf, who } from "./cast";
import { Pen } from "../penalty/toon";
import { FALL_T, SAVE_T, SHOTS, VB_T, V3, clamp01, easeOut, lerp, lerp3, sceneAt, smooth } from "./story";

/** cartoon impact star: cream core, yellow points, ink edge */
const pow = (p: Pen, k: number) => {
  const pts = (r: number): [number, number][] => Array.from({ length: 22 }, (_, i) => { const a = (i * Math.PI) / 11 + 0.2, q2 = r * (i % 2 ? 0.52 : 0.85 + 0.15 * Math.sin(i * 2.7)); return [250 + q2 * Math.cos(a), 250 + q2 * Math.sin(a)]; });
  const r = 90 + 150 * easeOut(k), h = Math.max(0, (k - 0.35) / 0.65);
  const g = p.g; p.poly(pts(r), "#ffd23a", 9); p.poly(pts(r * 0.62), "#fff6d6", 0);
  if (h > 0) { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); pts(r * 1.08 * h).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); g.restore(); }
};
/** soft cartoon dust puff (k 0..1): a cluster of cream balls that swells and shrinks away */
const dust = (p: Pen, k: number) => {
  const g = p.g, r = 1 - k * k, B = [[170, 300, 78], [250, 255, 100], [335, 300, 82], [215, 335, 70], [300, 335, 70]];
  const all = (e: number, c: string) => { g.fillStyle = c; for (const [x, y, R] of B) { g.beginPath(); g.arc(250 + (x - 250) * (0.7 + 0.8 * k), y - 60 * k, Math.max(0, R * r + (r > 0.05 ? e : 0)), 0, Math.PI * 2); g.fill(); } };
  all(9, "#3a2a34"); all(0, "#e9dcc0"); g.save(); g.translate(-14 * r, -18 * r); all(-22, "#fff6df"); g.restore();
};
const FRONT = { side: false, mirror: false };
type Extra = { kitchen?: { roller: V3 | null; ear: V3 | null }; cup?: { p: V3; s: number; rot?: number } | null };
export const stage = (id: number, t: number, cam: CamInfo): Stage & Extra => {
  const out: Stage & Extra = { places: [], fx: [] };
  const s = SHOTS[id - 1], sc = s.scene, lt = t - sceneAt(sc);
  setLight(s.light, cam);
  const put = (n: string, p: V3, expr: Expr, fo: FrontOpts = {}, o: { scale?: number; roll?: number; shadow?: number; lid?: number } = {}) => {
    const w = who(n), sl = 0.035 * Math.sin(t * 2.1 + w.i);
    const pl = person(cam, w, p[0], p[1], p[2], FRONT, { mode: "stand", expr, blink: o.lid ?? lidAt(t, w.i), headTilt: 40 * sl, ...fo }, {}, o.scale);
    out.places.push({ ...pl, roll: o.roll });
    if (o.shadow !== 0) blob(out, p[0], 0, p[2], (o.scale ?? 1) * (o.shadow ?? 1));
  };
  /** running / kicking figure seen from its own direction of travel */
  const runner = (n: string, p: V3, dir: V3, phase: number, expr: Expr, o: { roll?: number; stride?: number; still?: boolean } = {}) => {
    const v = viewOf(cam, p[0], p[2], dir[0], dir[2]), mode = o.still ? "stand" : "march";
    const pl = person(cam, who(n), p[0], p[1], p[2], v, { mode, phase: q(phase % 1, 16), expr }, { mode, phase: q(phase % 1, 16), stride: (o.stride ?? 1.3) * v.fs, stomp: 1.6, expr });
    out.places.push({ ...pl, roll: o.roll }); blob(out, p[0], 0, p[2], 1);
  };
  const ball = (p: V3, spin: number, shadow = true) => {
    const sp = q((((spin % 6.2832) + 6.2832) % 6.2832), 6);
    out.fx.push({ key: `ball|${sp}`, cw: 256, ch: 256, draw: (g) => fxBall(g, sp), x: p[0], y: p[1], z: p[2], w: 0.25, h: 0.25 });
    if (shadow) blob(out, p[0], 0, p[2], 0.42, 0.8);
  };
  const burst = (p: V3, t0: number, w = 1.4, d = 0.4) => {
    const k = (lt - t0) / d; if (k < 0 || k >= 1) return; const u = q(k, 12);
    out.fx.push({ key: `pow${u}`, cw: 500, ch: 500, draw: (g) => pow(g, u), x: p[0], y: p[1], z: p[2], w, h: w });
  };
  const puff = (p: V3, t0: number, w: number, d = 0.55) => {
    const k = (lt - t0) / d; if (k < 0 || k >= 1) return; const u = q(k, 14);
    out.fx.push({ key: `dust${u}`, cw: 500, ch: 500, draw: (g) => dust(g, u), x: p[0], y: p[1] + 0.1 * u, z: p[2], w, h: w });
  };
  const stars = (p: V3) => { const v = q((t * 0.9) % 1, 20); out.fx.push({ key: `stars${v}`, cw: 420, ch: 210, draw: (g) => fxStars(g, v), x: p[0], y: p[1], z: p[2], w: 0.7, h: 0.35 }); };
  const speed = (p: V3, sgn: number) => { const u = q((t * 1.7) % 1, 12); out.fx.push({ key: `speed${u}`, cw: 600, ch: 300, draw: (g) => fxSpeed(g, u), x: p[0] - cam.right.x * 0.9 * sgn, y: 1, z: p[2] - cam.right.z * 0.9 * sgn, w: 1.3, h: 0.65, soft: true }); };
  /** keeper flying to `to` (body centre on the ball at contact), then landing */
  const dive = (n: string, x: number, y: number, t0: number, tc: number, expr: Expr = "stern") => {
    const u = clamp01((lt - t0) / (tc - t0)), after = clamp01((lt - tc) / 0.45), k = easeOut(u * 0.8) / easeOut(0.8);
    if (u <= 0) { put(n, [0, 0, -0.45], "stern", { spread: 0.35 }); return; }
    // the card turns about the feet: put them one body length short of the ball, so the hands meet it
    const px = (x - Math.sign(x) * 1.55) * k + Math.sign(x) * 0.25 * after, py = Math.max(0.02, Math.max(0.05, y - 0.62) * k * (1 - after * after));
    const side = cam.right.x < 0 ? 1 : -1;
    put(n, [px, py, -0.5], expr, { mode: "fall" }, { roll: side * Math.sign(x) * lerp(0, 1.25, smooth(k * 1.1)) * (Math.abs(x) > 0.3 ? 1 : 0), shadow: 1.2, lid: 0 });
  };
  const hop = (w: number, h = 0.16, ph = 0) => h * Math.abs(Math.sin(t * w + ph));

  switch (sc) {
    case "paint": {
      const v = 0.45 + 0.45 * Math.sin(t * 3.4);
      put("coach", [0.28, 0, 1.15], t < 1.4 ? "smile_closed" : "whistle", { wave: q(v, 20) });
      const hand: V3 = [0.28 + cam.right.x * (0.37 + 0.05 * v), 1.4, 1.15 + cam.right.z * 0.37 - 0.03];
      out.kitchen = { roller: [hand[0], hand[1], hand[2]], ear: null }; break;
    }
    case "phone": put("coach", [1.42, 0, 1.75], "shock", { look: -1 }); break;
    case "call": case "call2": {
      const ex: Expr = sc === "call" ? (lt < 0.7 ? "neutral" : "shock") : "nervous", p: V3 = [1.45, 0, 1.1];
      put("coach", p, ex, { wave: 0, headTilt: 5 }, { lid: ex === "shock" ? 0 : undefined });
      out.kitchen = { roller: null, ear: [p[0] + cam.right.x * 0.31, 1.58, p[2] + cam.right.z * 0.31 - 0.06] }; break;
    }
    case "team": {
      const u = clamp01(lt / 1.1);
      ["dk11", "gk", "dk7", "dk18"].forEach((n, i) => put(n, [(1.5 - i) * 0.74, 0, -9 + (i % 2) * 0.35], i === 1 ? "stern" : i === 2 ? "smile" : "neutral", { mode: u < 1 ? "march" : "stand", phase: q((t * 1.9 + i * 0.5) % 1, 16) })); break;
    }
    case "holo": put("dk7", [-0.75, 0, -1.1], lt < 1.2 ? "smile" : "nervous", { look: 1 }, {});
      put("gk", [0.75, 0, -1.1], "stern", {}); break;
    case "flags": case "gate": break;
    case "fall": { for (const [x, w, d] of [[-1.35, 0.9, 0], [-0.75, 0.6, 0.05], [0.8, 0.65, 0.04], [1.4, 0.95, 0.01]]) puff([x, 0.26, -11.75], FALL_T + d, w); break; }
    case "drop": for (const [x, w] of [[-1.25, 0.95], [-0.6, 0.55], [0.65, 0.6], [1.25, 0.95]]) puff([x, 0.24, -10.15], 0.42, w); break;
    case "speech": case "speech2": {
      const say = sc === "speech2";
      if (!say) put("coach", [0, 0, -10.2], "stern", { wave: q(0.5 + 0.5 * Math.sin(t * 7), 12) });
      ["dk11", "dk7", "gk", "dk18"].forEach((n, i) => put(n, [(1.5 - i) * (say ? 0.72 : 0.95), 0, say ? -9 + (i % 2) * 0.25 : -8.4], say ? (["nervous", "shock", "stern", "nervous"] as Expr[])[i] : "neutral", { look: say ? 0 : i < 2 ? 1 : -1 })); break;
    }
    case "eng": put("dk18", [0.55, 0, -9.2], "neutral", { spread: 0.25 }); put("eng", [-0.55, 0, -9.2], "neutral", { spread: 0.25 }); break;
    case "swe": put("dk18", [0.55, 0, -9.2], "pained", { headTilt: 8 }); put("swe", [-0.55, hop(8), -9.2], "laugh", { spread: q(0.85 + 0.12 * Math.sin(t * 8), 20) }); break;
    case "fra": put("dk18", [0.55, hop(9, 0.22), -9.2], "laugh", { spread: q(0.85 + 0.12 * Math.sin(t * 9), 20) }); put("fra", [-0.6, 0, -9.2], "dazed", { mode: "sit" }); stars([-0.6, 1.5, -9.2]); break;
    case "ned": ["ned1", "ned2", "ned3"].forEach((n, i) => put(n, [(1 - i) * 0.95, 0, -9 - (i === 1 ? 0.5 : 0)], i === 1 ? "smile" : "stern", {}, { scale: 1.12 })); break;
    case "spot": ball([0, 0.125, -11], 0.4); put("gk", [0, 0, -0.45], "stern", { spread: q(0.35 + 0.1 * Math.sin(t * 5), 20) }); break;
    case "vb": {
      const u = clamp01(lt / VB_T), k = Math.max(0, lt - VB_T), hit = k > 0, z = lerp(-14.6, -11.5, u) + 0.5 * k, x = lerp(-1.3, -0.3, u);
      runner("ned1", [x, 0, z], [0.3, 0, 1], hit ? 0.25 : t * 2.6, "stern", { roll: hit ? 0.16 : 0, stride: hit ? 1.7 : 1.35 }); ball([-0.5 * k, 0.125 + 1.6 * k, -11 + 16 * k], hit ? t * 16 : 0.4); burst([0, 0.3, -11.05], VB_T, 0.9, 0.25); put("gk", [0, 0, -0.45], "nervous", { spread: 0.4 }); break;
    }
    case "save": {
      const c: V3 = [-1.62, 1.18, -0.75], u = clamp01(lt / SAVE_T);
      if (lt < SAVE_T + 0.6) dive("gk", -1.62, 1.18, 0.02, SAVE_T, lt < SAVE_T ? "stern" : "grin");
      else put("gk", [-0.6, hop(9, 0.2), -0.8], "laugh", { spread: q(0.9 + 0.1 * Math.sin(t * 9), 20) });
      if (u < 1) ball(lerp3([-0.1, 0.4, -4.6], c, u), t * 14);
      else { const k = lt - SAVE_T; ball([c[0] - 2.2 * k, Math.max(0.125, c[1] + 2.2 * k - 6 * k * k), c[2] - 3.2 * k], t * 9); }
      burst(c, SAVE_T, 1.7); break;
    }
    case "ger": ["ger3", "ger1", "ger2"].forEach((n, i) => put(n, [(1 - i) * 1.12, 0, -9 - (i === 1 ? 0.6 : 0)], "stern", {}, { scale: 1.42 })); break;
    case "tiny": ["dk11", "dk7", "gk"].forEach((n, i) => put(n, [(1 - i) * 0.75, 0, -9.2], (["nervous", "shock", "nervous"] as Expr[])[i], {}, { scale: 0.8 })); break;
    case "shot": {
      const T = 0.62, u = clamp01(lt / T), z = lerp(-15.1, -13.55, u), hit = lt >= T, B: V3 = [1.0, 0.125, -13.0];
      const k = Math.max(0, lt - T);
      runner("dk7", [1.0, 0, z + 0.5 * Math.min(k, 0.6)], [0, 0, 1], hit ? 0.25 : t * 2.7, hit ? "grin" : "stern", { roll: hit ? 0.16 : 0, stride: hit ? 1.7 : 1.35 });
      if (!hit) speed([1.0, 0, z], 1);
      ball(hit ? [B[0] - k * 2, 0.125 + 5 * k, B[2] + 24 * k] : B, hit ? t * 16 : 0.4); burst([B[0] - 0.1, 0.3, B[2]], T, 1.1, 0.3); break;
    }
    case "goal1": {
      dive("ger3", 1.75, 1.35, 0.0, 0.42, "shock");
      const u = clamp01(lt / 0.34), k = clamp01((lt - 0.34) / 0.12), d = Math.max(0, lt - 0.46);
      const p: V3 = u < 1 ? lerp3([0.2, 0.7, -8], [2.55, 1.75, 0], u) : d <= 0 ? lerp3([2.55, 1.75, 0], [2.75, 1.7, 1.75], k) : [2.7, Math.max(0.125, 1.7 - 6 * d * d), 1.7 - 0.3 * d];
      ball(p, t * 12 * (d > 0.5 ? 0 : 1)); burst([2.55, 1.6, -0.1], 0.34, 1.7); break;
    }
    case "att1": case "att2": case "att3": {
      const c: V3 = sc === "att1" ? [1.65, 0.85, -0.8] : sc === "att2" ? [-1.65, 1.2, -0.8] : [0.05, 2.42, -0.8], T = 0.36, u = clamp01(lt / T);
      if (sc === "att3") put("gk", [0, 0.42 * Math.sin(Math.PI * clamp01((lt - 0.1) / 0.7)), -0.45], "pained", { spread: 1.15 }, { lid: 0 });
      else dive("gk", c[0], c[1], 0.02, T, "pained");
      if (u < 1) ball(lerp3([c[0] * 0.2 + 0.2, 0.5, -5.2], c, u), t * 14); else { const k = lt - T; ball([c[0] + Math.sign(c[0]) * 2.5 * k, Math.max(0.125, c[1] + 2 * k - 6 * k * k), c[2] - 3.5 * k], t * 10); }
      burst(c, T, 1.5); break;
    }
    case "wall": put("gk", [0, 0, -0.45], lt < 0.7 ? "stern" : "grin", { spread: q(0.3 + 0.55 * smooth((lt - 0.7) / 0.35), 20) });
      ([[1.5, -1.3], [-1.35, -1.0], [0.75, -2.0], [-0.65, -1.9], [2.1, -0.6], [-2.2, -1.7], [0.15, -2.7]] as const).forEach(([x, z], i) => ball([x, 0.125, z], i)); break;
    case "vil": {
      const T = sceneAt("goal2") - sceneAt("vil") - 0.2, u = clamp01(lt / T), z = lerp(-15.6, -11.4, u), x = 0.8, hit = lt >= T, k = Math.max(0, lt - T);
      runner("dk18", [x, 0, z], [0, 0, 1], hit ? 0.25 : t * 2.8, "stern", { roll: hit ? 0.16 : 0, stride: hit ? 1.7 : 1.35 }); speed([x, 0, z], 1);
      ball([x - 0.1 - k * 3, 0.125, z + 0.55 + 0.25 * Math.abs(Math.sin(t * 5.5)) + 22 * k], t * 11); break;
    }
    case "goal2": {
      const A: V3 = [0.6, 0.125, -7], P: V3 = [-3.52, 0.2, -0.05], N: V3 = [-3.0, 0.16, 1.5];
      dive("ger3", -2.1, 0.5, 0.0, 0.3, "shock");
      const p = lt < 0.24 ? lerp3(A, P, lt / 0.24) : lerp3(P, N, easeOut((lt - 0.24) / 0.5)); ball(p, lt < 0.9 ? t * 13 : 1);
      burst(P, 0.24, 0.7, 0.25); burst([-3.2, 0.4, 0.9], 0.46, 1.8); break;
    }
    case "win": {
      const h = hop(7.5, 0.2);
      put("dk7", [0, h, -9.4], "laugh", { spread: 1.12 });
      ([["dk11", 0.95, 0.3], ["dk18", -0.95, 1.1], ["gk", 1.75, 2], ["dk4", -1.75, 0.7]] as const).forEach(([n, x, ph], i) => put(n, [x, hop(7.5, 0.24, ph), -9 + (i > 1 ? 0.7 : 0)], i % 2 ? "laugh" : "relief_open", { spread: q(0.85 + 0.15 * Math.sin(t * 7.5 + ph), 20) }));
      out.cup = { p: [0, 1.98 + h, -9.5], s: 1.5, rot: 0.25 * Math.sin(t * 3) }; break;
    }
    case "after": case "after2": {
      put("coach", [0.68, 0.44, 0.88], sc === "after2" ? "smile_closed" : "relief", { mode: "sit", headTilt: 3 * Math.sin(t * 1.8) }, { shadow: 0 });
      const v = 0.45 + 0.45 * Math.sin(t * 3.4), p: V3 = [-1.3, 0.72, 1.5];
      put("painter", p, "whistle", { wave: q(v, 20) }, { shadow: 0 });
      out.kitchen = { roller: [p[0] + cam.right.x * (0.37 + 0.05 * v), 1.4 + p[1], p[2] + cam.right.z * 0.37 - 0.03], ear: null }; break;
    }
  }
  return out;
};
