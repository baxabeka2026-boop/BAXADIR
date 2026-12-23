// DENMARK 1992 sets: kitchen, qualifying-table hologram, the row of flag slabs, scoreboard, trophy, confetti.
import * as THREE from "three";
import { boxGeo, V, lam } from "../penalty/build";
import { ctex, rng } from "../penalty/paint";
import { NOINK } from "../penalty/ink";
import { clamp01, easeOut, lerp, smooth, sceneAt, FALL_T } from "./story";

type M = THREE.Material;
const col = (c: string, k = 1) => lam(`dk_${c}`, () => ({ color: new THREE.Color(c).multiplyScalar(k) }));
const mesh = (g: THREE.BufferGeometry, m: M, p: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o;
};
const box = (p: THREE.Object3D, m: M, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0, true), m, p);
const cyl = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
const FONT = '"Inter Display", Inter, Arial, sans-serif';

/** gold cup (our own shape, not the real trophy) */
export const makeCup = () => {
  const g = new THREE.Group(), gold = col("#f2b92e"), pts = [[0, 0], [0.13, 0], [0.13, 0.05], [0.05, 0.09], [0.035, 0.2], [0.08, 0.26], [0.15, 0.38], [0.17, 0.52], [0.155, 0.52], [0.13, 0.4], [0, 0.3]];
  mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28), gold, g);
  for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 20), gold, g, s * 0.18, 0.41, 0); t.scale.y = 1.2; }
  mesh(cyl(0.15, 0.17, 0.09), col("#3a2a24"), g, 0, -0.045, 0);
  return g;
};

// ---------------- kitchen ----------------
const wallTex = (done: boolean) => ctex(done ? "dkWallDone" : "dkWallOld", 1024, 640, (g, r) => {
  g.fillStyle = done ? "#5fb7ae" : "#e9c77c"; g.fillRect(0, 0, 1024, 640);
  if (!done) { // faded little diamonds of an old wallpaper
    g.fillStyle = "rgba(190,120,60,0.45)";
    for (let y = 20; y < 640; y += 46) for (let x = 20 + (Math.floor(y / 46) % 2) * 23; x < 1024; x += 46) { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 6, y); g.lineTo(x, y + 9); g.lineTo(x - 6, y); g.fill(); }
  } else for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(r() * 1024, 0, 20 + r() * 30, 640); }
});
export class Kitchen {
  g = new THREE.Group(); phone = new THREE.Group(); handset = new THREE.Group(); roller = new THREE.Group();
  before = new THREE.Group(); after = new THREE.Group(); private patch: THREE.Mesh;
  constructor() {
    const G = this.g, wood = col("#c98a52"), top = col("#f0ebe0"), blue = col("#3f6ea8"), steel = col("#b9c0c9"), dark = col("#3a3340");
    const floor = ctex("dkFloor", 512, 512, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#f3ead8" : "#c8563f"; g.fillRect(i * 64, j * 64, 64, 64); } });
    const fl = mesh(new THREE.PlaneGeometry(12, 12), lam("dkFloor", () => ({ map: floor })), G, 0, 0, -3.5); fl.rotation.x = -Math.PI / 2;
    const walls: [THREE.Group, boolean][] = [[this.before, false], [this.after, true]];
    for (const [gr, done] of walls) {
      const wm = lam(done ? "dkWallDone" : "dkWallOld", () => ({ map: wallTex(done) }));
      const w = mesh(new THREE.PlaneGeometry(10, 5), wm, gr, 0, 2.5, 2.2); w.rotation.y = Math.PI; w.castShadow = false;
      for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(9, 5), wm, gr, s * 4.2, 2.5, -2.3); sw.rotation.y = -s * Math.PI / 2; sw.castShadow = false; }
      G.add(gr);
    }
    // freshly painted patch that grows with the roller
    const pt = ctex("dkPatch", 512, 512, (g, r) => { g.fillStyle = "#5fb7ae"; g.fillRect(30, 40, 452, 440); for (let i = 0; i < 26; i++) { g.fillRect(20 + i * 18, 20 + r() * 30, 20, 470 - r() * 40); } });
    this.patch = mesh(new THREE.PlaneGeometry(1.7, 1.9), new THREE.MeshLambertMaterial({ map: pt, transparent: true, alphaTest: 0.4 }), this.before, -0.75, 1.85, 2.185);
    this.patch.rotation.y = Math.PI; this.patch.castShadow = false;
    box(G, col("#8a5a3c"), -4.2, 0, 2.1, 4.2, 0.14, 2.2);
    // cabinets, worktop, sink on the right of the frame (-x), cooker, wall cupboards, window
    box(G, blue, -4.1, 0.1, 1.45, -1.75, 0.9, 2.18); box(G, top, -4.15, 0.9, 1.4, -1.7, 0.97, 2.18);
    for (const x of [-3.9, -3.15, -2.4]) { box(G, col("#4f82bf"), x, 0.17, 1.42, x + 0.62, 0.83, 1.45); box(G, steel, x + 0.5, 0.5, 1.39, x + 0.55, 0.68, 1.42); }
    box(G, blue, -4.1, 1.95, 1.75, -2.0, 2.75, 2.18);
    // window (sky glow) on the left (+x)
    box(G, top, 0.72, 1.25, 2.12, 1.72, 2.45, 2.2);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.04), new THREE.MeshBasicMaterial({ color: new THREE.Color("#a9dcf5") })); sky.position.set(1.22, 1.85, 2.11); sky.rotation.y = Math.PI; G.add(sky);
    box(G, top, 1.2, 1.3, 2.08, 1.24, 2.4, 2.12); box(G, top, 0.8, 1.83, 2.08, 1.64, 1.87, 2.12);
    // lamp
    mesh(cyl(0.01, 0.01, 1.4), dark, G, 0.3, 3.7, 0.9); mesh(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), lam("dkLamp", () => ({ color: "#d8432f", side: THREE.DoubleSide })), G, 0.3, 2.95, 0.9);
    // step ladder
    const lad = new THREE.Group(); lad.position.set(-1.35, 0, 1.35); G.add(lad);
    for (const s of [-1, 1]) { const a = mesh(boxGeo(V(-0.03, 0, -0.03), V(0.03, 1.5, 0.03), 0, true), wood, lad, s * 0.27, 0, -0.35); a.rotation.x = 0.2; const b = mesh(boxGeo(V(-0.03, 0, -0.03), V(0.03, 1.5, 0.03), 0, true), wood, lad, s * 0.27, 0, 0.3); b.rotation.x = -0.18; }
    for (let i = 0; i < 4; i++) box(lad, wood, -0.27, 0.3 + i * 0.33, -0.34 + i * 0.066, 0.27, 0.34 + i * 0.33, -0.12 + i * 0.05);
    // paint buckets
    for (const [x, z, c] of [[0.75, 0.75, "#5fb7ae"], [-0.8, 0.55, "#e8e2d4"]] as const) {
      mesh(cyl(0.15, 0.13, 0.28), steel, G, x, 0.14, z); mesh(cyl(0.135, 0.135, 0.01), col(c), G, x, 0.283, z);
      const h = mesh(new THREE.TorusGeometry(0.15, 0.008, 6, 20, Math.PI), dark, G, x, 0.28, z); h.rotation.x = 0.5;
    }
    // red wall phone
    const red = col("#d92f2f"), P = this.phone; P.position.set(2.05, 1.5, 2.12); G.add(P);
    box(P, red, -0.13, -0.2, -0.09, 0.13, 0.2, 0.06);
    const dial = mesh(cyl(0.085, 0.085, 0.02, 28), col("#f5efe2"), P, 0, -0.04, -0.1); dial.rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) { const a = i * 0.55 + 0.6, d = mesh(cyl(0.013, 0.013, 0.01, 10), dark, P, Math.cos(a) * 0.06, -0.04 + Math.sin(a) * 0.06, -0.112); d.rotation.x = Math.PI / 2; }
    const hs = this.handset; G.add(hs);
    const grip = mesh(new THREE.CapsuleGeometry(0.026, 0.2, 6, 12), red, hs); grip.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) mesh(cyl(0.05, 0.055, 0.06, 18), red, hs, s * 0.12, -0.03, 0);
    // paint roller
    const R = this.roller; G.add(R);
    const rl = mesh(cyl(0.055, 0.055, 0.26, 18), col("#5fb7ae"), R, 0, 0.42, 0.08); rl.rotation.z = Math.PI / 2;
    mesh(cyl(0.012, 0.012, 0.3, 8), steel, R, 0, 0.27, 0.05); mesh(cyl(0.022, 0.022, 0.16, 10), col("#d9552f"), R, 0, 0.08, 0.02);
    // after: table, chair, cup, coffee
    const A = this.after;
    box(A, wood, -0.55, 0.72, 0.15, 0.25, 0.78, 0.75); for (const [x, z] of [[-0.5, 0.2], [0.2, 0.2], [-0.5, 0.7], [0.2, 0.7]]) box(A, wood, x - 0.03, 0, z - 0.03, x + 0.03, 0.72, z + 0.03);
    box(A, col("#d9552f"), 0.4, 0.42, 0.65, 0.95, 0.48, 1.15); box(A, col("#d9552f"), 0.4, 0.48, 1.1, 0.95, 1.1, 1.16);
    for (const [x, z] of [[0.43, 0.7], [0.92, 0.7], [0.43, 1.1], [0.92, 1.1]]) box(A, wood, x - 0.025, 0, z - 0.025, x + 0.025, 0.42, z + 0.025);
    const cup = makeCup(); cup.position.set(-0.05, 0.87, 0.45); A.add(cup);
    mesh(cyl(0.045, 0.04, 0.09), col("#f5efe2"), A, -0.38, 0.825, 0.35);
  }
  update(scene: string, t: number, lt: number, rollerPos: [number, number, number] | null, ear: [number, number, number] | null, yaw: number) {
    const fin = scene.startsWith("after");
    this.before.visible = !fin; this.after.visible = fin;
    const k = clamp01(0.35 + t / 5); this.patch.scale.set(k, 1, 1); this.patch.position.x = -0.2 - 0.85 * k;
    const ring = scene === "phone" && lt % 0.62 < 0.42 ? 1 : 0;
    this.phone.rotation.z = ring * 0.06 * Math.sin(t * 95);
    this.handset.rotation.set(0, 0, ring * 0.12 * Math.sin(t * 80 + 1));
    this.handset.position.set(2.05, 1.73 + ring * 0.018 * Math.abs(Math.sin(t * 60)), 2.0);
    if (ear) { this.handset.position.set(...ear); this.handset.rotation.set(0, yaw, Math.PI / 2 - 0.15); }
    this.roller.visible = !!rollerPos;
    if (rollerPos) { this.roller.position.set(...rollerPos); this.roller.rotation.y = yaw; }
  }
}

// ---------------- hologram: the qualifying table ----------------
const TABLE: [string, string][] = [["YUGOSLAVIA", "14"], ["DENMARK", "13"], ["N. IRELAND", "7"], ["AUSTRIA", "3"], ["FAROE ISL.", "3"]];
export class Holo {
  g = new THREE.Group(); private rows: THREE.Group[] = []; private arrow: THREE.Mesh; private gap: THREE.Mesh; private ticket: THREE.Mesh;
  constructor() {
    const grid = new THREE.GridHelper(60, 60, "#2fd6e0", "#1b5f86"); (grid.material as THREE.Material).transparent = true; (grid.material as THREE.Material).opacity = 0.5; grid.layers.set(NOINK); this.g.add(grid);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: "#071a33", fog: false })); fl.rotation.x = -Math.PI / 2; fl.position.y = -0.02; fl.layers.set(NOINK); this.g.add(fl);
    TABLE.forEach(([n, p], i) => {
      const r = new THREE.Group(); r.position.set(0, 3.65 - i * 0.44, 0); this.g.add(r); this.rows.push(r);
      const c = i === 0 ? "#ffd84a" : i === 1 ? "#ff5a5f" : "#36d9e8", geo = new THREE.BoxGeometry(2.7, 0.4, 0.22);
      const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: i < 2 ? 0.3 : 0.16, depthWrite: false, side: THREE.DoubleSide })); b.layers.set(NOINK); r.add(b);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: c })); e.layers.set(NOINK); r.add(e);
      const tx = ctex(`holo_${n}`, 1024, 152, (g) => { g.font = `900 92px ${FONT}`; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(`${i + 1}  ${n}`, 36, 80); g.textAlign = "right"; g.fillText(p, 990, 80); });
      const l = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.4), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); l.rotation.y = Math.PI; l.position.z = -0.13; l.layers.set(NOINK); l.renderOrder = 3; r.add(l);
    });
    const yel = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe14a").multiplyScalar(1.3) });
    const s = new THREE.Shape(); ([[-0.35, -0.07], [0.05, -0.07], [0.05, -0.18], [0.35, 0], [0.05, 0.18], [0.05, 0.07], [-0.35, 0.07]] as const).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const ag = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
    this.arrow = new THREE.Mesh(ag, yel); this.arrow.layers.set(NOINK); this.g.add(this.arrow);
    const tag = (txt: string, w: number, bg: string, fg: string) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.42), new THREE.MeshBasicMaterial({ map: ctex(`tag_${txt}`, Math.round(w * 420), 176, (g) => { g.fillStyle = bg; g.fillRect(0, 0, 4000, 200); g.fillStyle = fg; g.font = `900 112px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w * 210, 94); }), transparent: true }));
      m.rotation.y = Math.PI; m.layers.set(NOINK); m.renderOrder = 6; this.g.add(m); return m;
    };
    this.gap = tag("1 POINT", 1.15, "#ffe14a", "#14203a"); this.ticket = tag("SWEDEN ’92", 1.75, "#ffffff", "#14203a");
  }
  update(t: number, see: number, see2: number, see3: number) {
    this.rows.forEach((r, i) => {
      const k = easeOut((t - see - i * 0.09) / 0.5);
      r.position.x = (1 - k) * (i % 2 ? -4 : 4); r.position.y = 3.65 - i * 0.44; r.scale.setScalar(1);
      if (i === 1 && t < see2) r.scale.setScalar(1 + 0.05 * Math.max(0, Math.sin((t - see - 0.9) * 8)) * (t > see + 0.9 ? 1 : 0));
      if (i === 0) { const u = smooth((t - see3 - 0.25) / 0.7); r.position.y += 0.62 * u; r.scale.setScalar(1 + 0.06 * u); }
      if (i > 0 && t > see3 + 0.5) r.position.y -= 0.6 * smooth((t - see3 - 0.5) / 0.7) * (0.15 + 0.12 * i);
    });
    const g2 = t >= see2 - 0.05 && t < see3 - 0.05;
    this.gap.visible = g2; this.gap.position.set(-0.72, 4.12, -0.35); this.gap.scale.setScalar(easeOut((t - see2 - 0.05) / 0.3));
    this.ticket.visible = t >= see3 - 0.05; this.ticket.position.set(0, 4.72, -0.1); this.ticket.scale.setScalar(easeOut((t - see3 - 0.45) / 0.3) + 0.001);
    this.arrow.visible = t >= see3 - 0.05; this.arrow.rotation.z = Math.PI / 2; this.arrow.position.set(1.6, 3.75 + 0.12 * Math.sin(t * 7) + 0.4 * smooth((t - see3) / 0.6), -0.4);
  }
}

// ---------------- the flags ----------------
type G2 = CanvasRenderingContext2D;
const cross = (g: G2, bg: string, c: string, inner?: string) => { g.fillStyle = bg; g.fillRect(0, 0, 600, 400); g.fillStyle = c; g.fillRect(170, 0, 76, 400); g.fillRect(0, 162, 600, 76); if (inner) { g.fillStyle = inner; g.fillRect(190, 0, 36, 400); g.fillRect(0, 182, 600, 36); } };
const FLAG: Record<string, (g: G2) => void> = {
  DEN: (g) => cross(g, "#d0142c", "#ffffff"), SWE: (g) => cross(g, "#1f66b0", "#fccc1c"),
  ENG: (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 600, 400); g.fillStyle = "#d0142c"; g.fillRect(262, 0, 76, 400); g.fillRect(0, 162, 600, 76); },
  SCO: (g) => { g.fillStyle = "#1f5eb8"; g.fillRect(0, 0, 600, 400); g.strokeStyle = "#fff"; g.lineWidth = 70; g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 400); g.moveTo(600, 0); g.lineTo(0, 400); g.stroke(); },
  FRA: (g) => ["#1f3f94", "#ffffff", "#e0303a"].forEach((c, i) => { g.fillStyle = c; g.fillRect(i * 200, 0, 200, 400); }),
  NED: (g) => ["#b8202f", "#ffffff", "#24488e"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 133.4, 600, 134); }),
  GER: (g) => ["#201d22", "#d9202a", "#fbca20"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 133.4, 600, 134); }),
  CIS: (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 600, 400); g.fillStyle = "#2a5fb8"; g.font = `900 190px ${FONT}`; g.textAlign = "center"; g.fillText("CIS", 300, 265); },
  YUG: (g) => {
    ["#24488e", "#ffffff", "#d0202a"].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 133.4, 600, 134); });
    const star = (r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.4 : r; g.lineTo(300 + q * Math.cos(a), 206 + q * Math.sin(a)); } g.closePath(); g.fill(); };
    g.fillStyle = "#fbca20"; star(128); g.fillStyle = "#d0202a"; star(104);
  },
};
export const slab = (n: string, w = 2.3, h = 1.55) => {
  const g = new THREE.Group(), t = ctex(`flag_${n}`, 600, 400, (c) => FLAG[n](c));
  box(g, col("#ece7dc"), -w / 2 - 0.06, 0, -0.14, w / 2 + 0.06, h + 0.12, 0.14);
  const f = mesh(new THREE.PlaneGeometry(w, h), lam(`flag_${n}`, () => ({ map: t })), g, 0, 0.06 + h / 2, -0.147); f.rotation.y = Math.PI;
  return g;
};
export class Flags {
  g = new THREE.Group(); private yug = slab("YUG"); private den = slab("DEN"); private arm = new THREE.Group(); private gate = new THREE.Group();
  constructor() {
    ["SWE", "ENG", "FRA", "GER", "NED", "SCO", "CIS"].forEach((n, i) => { const s = slab(n), k = i < 4 ? i + 1 : -(i - 3); s.position.set(k * 2.75, 0, -10 + Math.abs(k) * 0.35); s.rotation.y = k * 0.04; this.g.add(s); });
    this.g.add(this.yug, this.den, this.gate);
    // level-crossing style gate
    this.gate.position.set(1.75, 0, -11.1); box(this.gate, col("#f2c230"), -0.16, 0, -0.16, 0.16, 1.05, 0.16); this.arm.position.set(0, 0.92, -0.2); this.gate.add(this.arm);
    for (let i = 0; i < 9; i++) box(this.arm, col(i % 2 ? "#ffffff" : "#d9262e"), -3.6 + i * 0.4, -0.08, -0.05, -3.2 + i * 0.4, 0.08, 0.05);
    const sg = ctex("sanctions", 900, 200, (g) => { g.fillStyle = "#d9262e"; g.fillRect(0, 0, 900, 200); g.strokeStyle = "#fff"; g.lineWidth = 12; g.strokeRect(12, 12, 876, 176); g.fillStyle = "#fff"; g.font = `900 124px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("SANCTIONS", 450, 108); });
    const s = mesh(new THREE.PlaneGeometry(1.8, 0.4), lam("sanctions", () => ({ map: sg })), this.arm, -1.75, 0.02, -0.07); s.rotation.y = Math.PI;
  }
  update(scene: string, lt: number, t: number) {
    const after = scene === "drop", g = scene === "gate" ? smooth((lt - 0.12) / 0.3) ** 2 : scene === "fall" ? 1 : 0;
    this.gate.visible = scene === "gate" || scene === "fall";
    this.arm.rotation.z = -(1 - g) * 1.45;
    const u = scene === "fall" ? clamp01((lt - FALL_T + 0.45) / 0.45) ** 2 : after ? 1 : 0;
    this.gate.visible = this.gate.visible && !(scene === "fall" && lt > FALL_T - 0.6);
    this.yug.visible = !after; this.yug.position.set(0, 0.02, -10); this.yug.rotation.set(-u * (Math.PI / 2 - 0.05), 0, scene === "flags" && lt > 0.7 ? 0.025 * Math.sin(t * 42) : 0);
    this.den.visible = after; const d = clamp01(lt / 0.42);
    this.den.position.set(0, 5 * (1 - d * d) + (lt > 0.42 ? 0.16 * Math.abs(Math.sin((lt - 0.42) * 12)) * Math.exp(-(lt - 0.42) * 7) : 0), -9.8); this.den.rotation.z = 0.12 * (1 - d);
  }
}

// ---------------- scoreboard ----------------
export class Board {
  g = new THREE.Group(); private face: THREE.Mesh;
  constructor() {
    const fr = col("#2c2a38"); box(this.g, fr, -1.62, 2.35, 0, 1.62, 3.55, 0.18); for (const s of [-1, 1]) box(this.g, col("#8e95a3"), s * 1.2 - 0.05, 0, 0.05, s * 1.2 + 0.05, 2.35, 0.15);
    this.face = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.06), new THREE.MeshBasicMaterial()); this.face.position.set(0, 2.95, -0.01); this.face.rotation.y = Math.PI; this.g.add(this.face); this.g.position.z = -6.6;
  }
  set(a: string, sa: string, b: string, sb: string) {
    (this.face.material as THREE.MeshBasicMaterial).map = ctex(`board_${a}${sa}${b}${sb}`, 1240, 424, (g) => {
      g.fillStyle = "#15131d"; g.fillRect(0, 0, 1240, 424); g.textBaseline = "middle";
      [[a, sa, 118], [b, sb, 306]].forEach(([n, s, y]) => { g.fillStyle = "#ffffff"; g.font = `900 128px ${FONT}`; g.textAlign = "left"; g.fillText(n as string, 50, y as number, 900); g.fillStyle = "#ffd23a"; g.font = `900 168px ${FONT}`; g.textAlign = "right"; g.fillText(s as string, 1190, y as number); });
      g.fillStyle = "#3a3648"; g.fillRect(40, 208, 1160, 6);
    });
    (this.face.material as THREE.MeshBasicMaterial).needsUpdate = true;
  }
}

// ---------------- confetti ----------------
export class Confetti {
  m: THREE.InstancedMesh; private d: number[][] = []; private o = new THREE.Object3D();
  constructor(n = 260) {
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.11), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n);
    const r = rng(5), c = ["#d8232f", "#ffffff", "#f2b92e", "#d8232f"];
    for (let i = 0; i < n; i++) { this.d.push([r() * 7 - 3.5, r() * 6, -13 + r() * 7, r() * 6.28, 0.7 + r() * 0.8, 2 + r() * 5]); this.m.setColorAt(i, new THREE.Color(c[i % 4])); }
    this.m.frustumCulled = false; this.m.layers.set(NOINK);
  }
  update(lt: number) {
    this.d.forEach(([x, y, z, p, v, w], i) => { this.o.position.set(x + 0.25 * Math.sin(lt * 1.6 + p), ((y - lt * v) % 6 + 6) % 6, z); this.o.rotation.set(lt * w + p, p, lt * w * 0.7); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); });
    this.m.instanceMatrix.needsUpdate = true;
  }
}
export { lerp, sceneAt };
