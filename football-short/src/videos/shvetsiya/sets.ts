// SHVETSIYA sets: a one-way Stockholm-like street at dawn, generic 1960s cars (our own design), a street clock, a moose, a London corner, a hologram car.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../penalty/build";
import { ctex, rng } from "../penalty/paint";
import { NOINK } from "../penalty/ink";
import { V3, clamp01 } from "./story";

type M = THREE.Material;
export const col = (c: string) => lam(`sv_${c}`, () => ({ color: new THREE.Color(c) }));
const mesh = (g: THREE.BufferGeometry, m: M, p: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p: THREE.Object3D, m: M, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0, true), m, p);
const cyl = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
const ball = (r: number, n = 20) => new THREE.SphereGeometry(r, n, Math.round(n * 0.7));
/** side profile (z, y) extruded across the car, centred on x = 0 */
const profile = (pts: number[][], w: number, bev: number) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); s.splineThru(pts.slice(1).map(([z, y]) => new THREE.Vector2(z, y))); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 4, curveSegments: 28 }).translate(0, 0, -(w - 2 * bev) / 2).rotateY(-Math.PI / 2); };

// ---------------- car: nose towards -z ----------------
export class Car {
  g = new THREE.Group(); private body = new THREE.Group(); private wheels: THREE.Object3D[] = [];
  constructor(c: string, holo = false) {
    const B = this.body, paint = col(c), glass = col("#8fd0ea"), chrome = col("#dfe3e8"), dark = col("#2a2630"), lamp = lam("svLamp", () => ({ color: "#fff6cf", emissive: "#ffe9a0", emissiveIntensity: 0.55 })), red = col("#d8432f");
    this.g.add(B); this.g.rotation.order = "YXZ";
    mesh(profile([[-2.0, 0.34], [-2.12, 0.6], [-1.95, 0.86], [-1.1, 0.99], [0.2, 1.0], [1.3, 0.98], [2.0, 0.84], [2.12, 0.58], [2.0, 0.34]], 1.76, 0.14), paint, B);
    mesh(profile([[-0.98, 0.9], [-0.5, 1.4], [0.1, 1.58], [0.8, 1.48], [1.5, 0.92]], 1.42, 0.12), paint, B);
    // windows: windscreen, rear, sides
    const ws = mesh(new THREE.BoxGeometry(1.14, 0.44, 0.04), glass, B, 0, 1.2, -0.86); ws.rotation.x = 0.72;
    const rw = mesh(new THREE.BoxGeometry(1.0, 0.36, 0.04), glass, B, 0, 1.24, 1.3); rw.rotation.x = -0.88;
    for (const s of [-1, 1]) for (const [z0, z1] of [[-0.42, 0.18], [0.28, 0.84]]) box(B, glass, s * 0.72 - 0.02, 1.06, z0, s * 0.72 + 0.02, 1.36, z1);
    // face: two round lamps, smiling grille, bumpers
    for (const s of [-1, 1]) {
      mesh(cyl(0.2, 0.2, 0.12, 24).rotateX(Math.PI / 2), chrome, B, s * 0.58, 0.72, -2.24); mesh(ball(0.155), lamp, B, s * 0.58, 0.72, -2.3).scale.z = 0.5;
      mesh(ball(0.09, 14), red, B, s * 0.62, 0.68, 2.27);
    }
    if (!holo) { const gr = mesh(new THREE.TorusGeometry(0.3, 0.05, 10, 24, Math.PI), chrome, B, 0, 0.74, -2.27); gr.rotation.z = Math.PI; box(B, dark, -0.27, 0.6, -2.285, 0.27, 0.74, -2.2); }
    box(B, chrome, -0.9, 0.34, -2.42, 0.9, 0.46, -2.2); box(B, chrome, -0.9, 0.34, 2.2, 0.9, 0.46, 2.42);
    if (!holo) for (const s of [-1, 1]) box(B, chrome, s * 0.89 - 0.015, 0.7, -1.5, s * 0.89 + 0.015, 0.74, 1.6);
    for (const s of [-1, 1]) for (const z of [-1.28, 1.3]) { const w = new THREE.Group(); w.position.set(s * 0.76, 0.34, z); this.g.add(w); this.wheels.push(w); mesh(cyl(0.34, 0.34, 0.24, 24).rotateZ(Math.PI / 2), dark, w); mesh(cyl(0.17, 0.17, 0.27, 16).rotateZ(Math.PI / 2), chrome, w); if (!holo) box(w, chrome, -0.13, -0.02, -0.16, 0.13, 0.02, 0.16); }
  }
  /** dip > 0: nose down (braking); hop: body bounce */
  set(o: { p: V3; yaw?: number; dip?: number; hop?: number; roll?: number; s?: V3 }) { this.g.visible = true; this.g.position.set(...o.p); this.g.rotation.set(0, o.yaw ?? 0, 0); this.body.rotation.set(-(o.dip ?? 0), 0, o.roll ?? 0); this.body.position.y = o.hop ?? 0; this.g.scale.set(...(o.s ?? [1, 1, 1])); this.wheels.forEach((w) => { w.rotation.x = -o.p[2] / 0.34; }); }
}

// ---------------- moose ----------------
export class Moose {
  g = new THREE.Group(); private legs: THREE.Object3D[] = []; private head = new THREE.Group();
  constructor() {
    const G = this.g, br = col("#7a4f32"), dk = col("#4f3322"), lt = col("#c9a27a"), an = col("#e6c48e"), wh = col("#ffffff"), bk = col("#1b1420");
    const b = mesh(ball(0.72, 26), br, G, 0, 1.72, 0.1); b.scale.set(0.8, 0.86, 1.4); const h = mesh(ball(0.55, 22), dk, G, 0, 2.05, -0.5); h.scale.set(0.8, 0.8, 1);
    for (const s of [-1, 1]) for (const z of [-0.6, 0.8]) { const l = new THREE.Group(); l.position.set(s * 0.32, 1.4, z); G.add(l); this.legs.push(l); mesh(cyl(0.14, 0.09, 1.3, 12), lt, l, 0, -0.68, 0); mesh(cyl(0.12, 0.14, 0.14, 12), bk, l, 0, -1.33, 0); }
    mesh(ball(0.13, 12), dk, G, 0, 1.95, 1.12);
    const H = this.head; H.position.set(0, 2.25, -1.0); G.add(H);
    const f = mesh(ball(0.36, 22), br, H, 0, 0.05, -0.1); f.scale.set(0.85, 0.95, 1); const mz = mesh(ball(0.32, 22), lt, H, 0, -0.22, -0.5); mz.scale.set(0.95, 0.8, 1.15);
    for (const s of [-1, 1]) {
      mesh(ball(0.045, 10), bk, H, s * 0.12, -0.14, -0.84); mesh(ball(0.12, 16), wh, H, s * 0.17, 0.2, -0.38); mesh(ball(0.055, 12), bk, H, s * 0.16, 0.2, -0.49);
      const e = mesh(ball(0.13, 12), br, H, s * 0.42, 0.22, 0.02); e.scale.set(1.4, 0.55, 0.4); e.rotation.z = s * 0.4;
      const sh = new THREE.Shape(); [[0, 0], [0.35, 0.02], [0.6, 0.12], [0.98, 0.02], [0.9, 0.2], [1.2, 0.24], [1.02, 0.4], [1.24, 0.56], [0.96, 0.6], [1.0, 0.86], [0.74, 0.7], [0.62, 0.92], [0.46, 0.58], [0.24, 0.2], [0, 0.12]].forEach(([x, y], i) => (i ? sh.lineTo(s * x, y) : sh.moveTo(s * x, y)));
      mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }), an, H, s * 0.14, 0.32, 0);
    }
    const bl = mesh(ball(0.1, 12), dk, H, 0, -0.55, -0.2); bl.scale.y = 1.6;
  }
  set(o: { p: V3; yaw: number; walk: number; look?: number; nod?: number }) { this.g.visible = true; this.g.position.set(...o.p); this.g.rotation.y = o.yaw; this.head.rotation.set(o.nod ?? 0, o.look ?? 0, 0); this.legs.forEach((l, i) => { l.rotation.x = 0.42 * Math.sin(o.walk + (i === 0 || i === 3 ? 0 : Math.PI)); }); }
}

// ---------------- street ----------------
const FONT = '"Inter Display", Inter, Arial, sans-serif';
export const CLOCK: V3 = [3.1, 3.5, -2.2];
const facade = (k: number, c: string) => ctex(`svFac${k}`, 512, 768, (g, r) => {
  g.fillStyle = c; g.fillRect(0, 0, 512, 768); for (let i = 0; i < 160; i++) { g.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.05)" : "rgba(80,30,20,0.05)"; g.fillRect(r() * 512, r() * 768, 30 + r() * 80, 8 + r() * 20); }
  g.fillStyle = "#fff4dc"; g.fillRect(0, 560, 512, 16); g.fillRect(0, 0, 512, 22);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const X = 52 + x * 156, Y = 60 + y * 168; g.fillStyle = "#fff4dc"; g.fillRect(X - 10, Y - 10, 116, 134); g.fillStyle = (x * 3 + y * 5 + k) % 4 === 0 ? "#ffd880" : "#4a6b8c"; g.fillRect(X, Y, 96, 112); g.fillStyle = "#fff4dc"; g.fillRect(X + 44, Y, 8, 112); g.fillRect(X, Y + 50, 96, 7); }
  g.fillStyle = "#4a2f2a"; g.fillRect(206, 612, 100, 156); g.fillStyle = "#e8b84a"; g.beginPath(); g.arc(288, 694, 7, 0, 7); g.fill(); for (const X of [36, 340]) { g.fillStyle = "#fff4dc"; g.fillRect(X - 8, 604, 152, 116); g.fillStyle = "#6fa3b8"; g.fillRect(X, 612, 136, 100); g.fillStyle = ["#d8432f", "#2f7a5a", "#3f6ea8"][k % 3]; g.fillRect(X - 14, 590, 164, 34); }
});
export class Street {
  g = new THREE.Group(); private hm = new THREE.Group(); private hh = new THREE.Group();
  constructor() {
    const G = this.g, b = new Batch(), r = rng(5);
    const rep = (t: THREE.Texture) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
    const cob = rep(ctex("svCob", 512, 512, (g, q) => { g.fillStyle = "#8d8790"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = 0; x < 17; x++) { const v = 150 + q() * 45; g.fillStyle = `rgb(${v + 6},${v},${v + 4})`; g.beginPath(); g.roundRect(x * 32 - (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 8); g.fill(); } }));
    const slab = rep(ctex("svSlab", 256, 256, (g) => { g.fillStyle = "#d8cdbb"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "rgba(110,90,90,0.5)"; g.lineWidth = 6; g.strokeRect(0, 0, 256, 256); }));
    const flat = (w: number, d: number, m: M, x: number, y: number, z: number, u: number, v: number) => { const q = new THREE.PlaneGeometry(w, d); const uv = q.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); const o = mesh(q, m, G, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
    flat(600, 600, col("#7fae5a"), 0, -0.05, 0, 1, 1); flat(8.4, 150, lam("svCob", () => ({ map: cob })), 0, 0, 40, 3, 52); flat(30, 30, lam("svCob", () => ({ map: cob })), 0, -0.01, -26, 10, 10);
    for (const s of [-1, 1]) { const w = mesh(new THREE.BoxGeometry(3, 0.16, 130), lam("svSlab", () => ({ map: slab })), G, s * 5.7, 0.08, 50); const uv = w.geometry.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 60); }
    // houses: painted fronts, pitched roofs, chimneys
    const C = ["#e8a552", "#d9694a", "#f0cf7a", "#8fb39a", "#e3b0a0", "#c9553f", "#f2dca8", "#7fa3b8"], roofs = ["#8a4a3a", "#4a4654", "#a85a3c"].map(col);
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
      const k = (i * 3 + (s > 0 ? 4 : 0)) % 8, z = -11 + i * 7.6 + (s > 0 ? 1.5 : 0), h = 9.5 + ((i * 5 + (s > 0 ? 2 : 0)) % 4) * 1.1, x = s * 7.2;
      const f = mesh(new THREE.PlaneGeometry(7.6, h), lam(`svF${k}`, () => ({ map: facade(k, C[k]) })), G, x, h / 2 + 0.1, z + 3.8); f.rotation.y = -s * Math.PI / 2;
      b.add(boxGeo(V(Math.min(x + s * 0.02, x + s * 8), 0, z), V(Math.max(x + s * 0.02, x + s * 8), h, z + 7.6)), col(C[k]));
      const rf = new THREE.Shape(); rf.moveTo(-4.4, 0); rf.lineTo(0, 3); rf.lineTo(4.4, 0); b.add(new THREE.ExtrudeGeometry(rf, { depth: 7.6, bevelEnabled: false }), roofs[(i + (s > 0 ? 1 : 0)) % 3], new THREE.Matrix4().makeTranslation(x + s * 4, h, z));
      b.add(boxGeo(V(x + s * 2.4 - 0.4, h, z + 1.6), V(x + s * 2.4 + 0.4, h + 2.6, z + 2.5)), col("#b5674a"));
    }
    // church at the end of the street, trees, hills
    b.add(boxGeo(V(-4, 0, 74), V(4, 17, 82)), col("#c9694a")); b.add(new THREE.ConeGeometry(5.2, 17, 8).translate(0, 25.5, 78), col("#4f8f7e")); b.add(ball(0.6).translate(0, 34.4, 78), col("#f0c040")); b.add(cyl(1.7, 1.7, 0.2, 28).rotateX(Math.PI / 2).translate(0, 12, 73.9), col("#fff4dc"));
    for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, x = s * (14 + r() * 26), z = -4 + r() * 90 + (Math.abs(x) < 18 ? 66 : 0), q = 2.6 + r() * 2; b.add(cyl(0.3, 0.4, 3, 8).translate(x, 1.5, z), roofs[0]); b.add(new THREE.IcosahedronGeometry(q, 1).translate(x, 3 + q, z), col(["#7fae4a", "#e0a030", "#5f9a4a"][i % 3])); }
    for (let i = 0; i < 8; i++) { const a = 0.35 + (i / 7) * 2.4; b.add(new THREE.SphereGeometry(60, 24, 12).scale(1.4, 0.3, 1), col(i % 2 ? "#7fae5a" : "#8fb866"), new THREE.Matrix4().makeTranslation(Math.cos(a) * 200, -3, Math.sin(a) * 200)); }
    // lamps, flower boxes, flags
    const iron = col("#33404a"), glow = lam("svGlow", () => ({ color: "#fff0b8", emissive: "#ffd880", emissiveIntensity: 0.7 }));
    for (const s of [-1, 1]) for (const z of [3, 17, 31, 45]) { b.add(cyl(0.06, 0.09, 3.6, 10).translate(s * 4.6, 1.9, z), iron); b.add(ball(0.24, 14).translate(s * 4.6, 3.85, z), glow); b.add(boxGeo(V(s * 5.4 - 0.3, 0.16, z - 3), V(s * 5.4 + 0.3, 0.6, z - 1.6)), col("#a86e3e")); for (let i = 0; i < 5; i++) b.add(ball(0.2, 10).translate(s * 5.4 + (i % 2 ? 0.12 : -0.12), 0.72, z - 2.8 + i * 0.26), col(["#e2453c", "#ffd84a", "#f28fb0"][i % 3])); }
    b.build(G);
    const flag = ctex("svFlag", 320, 200, (g) => { g.fillStyle = "#1f6fb5"; g.fillRect(0, 0, 320, 200); g.fillStyle = "#ffd02e"; g.fillRect(100, 0, 40, 200); g.fillRect(0, 80, 320, 40); });
    for (const [s, z] of [[1, 5], [-1, 12], [1, 27]]) { const p = mesh(cyl(0.04, 0.05, 2.4, 8), iron, G, s * 6.2, 5.6, z); p.rotation.z = s * 0.95; const f = mesh(new THREE.PlaneGeometry(1.7, 1.06, 10, 1), lam("svFlag", () => ({ map: flag, side: THREE.DoubleSide })), G, s * 4.75, 5.75, z); const q = f.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < q.count; i++) q.setZ(i, 0.1 * Math.sin(q.getX(i) * 4)); f.geometry.computeVertexNormals(); f.rotation.y = Math.PI; }
    // street clock
    const [cx, cy, cz] = CLOCK, K = new THREE.Group(); K.position.set(cx, 0, cz); G.add(K);
    mesh(cyl(0.09, 0.14, cy - 0.8, 14), iron, K, 0, (cy - 0.8) / 2, 0); mesh(cyl(0.3, 0.36, 0.3, 18), iron, K, 0, 0.15, 0); const D = new THREE.Group(); D.position.y = cy; K.add(D);
    mesh(cyl(0.94, 0.94, 0.34, 44).rotateX(Math.PI / 2), iron, D); mesh(ball(0.14), col("#f0c040"), D, 0, 1.05, 0);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.84, 48).rotateY(Math.PI), lam("svFace", () => ({ map: ctex("svFace", 768, 768, (g) => { g.fillStyle = "#fff8e6"; g.fillRect(0, 0, 768, 768); g.fillStyle = "#241726"; g.font = `900 92px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; g.fillText(`${i}`, 384 + 272 * Math.sin(a), 390 - 272 * Math.cos(a)); } for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, l = i % 5 ? 12 : 26; g.save(); g.translate(384, 384); g.rotate(a); g.fillRect(-4, -372, 8, l); g.restore(); } }) }))); face.position.z = -0.18; face.receiveShadow = true; D.add(face);
    const ink = col("#241726"), rd = col("#e2352c"); this.hh.position.z = this.hm.position.z = -0.22; D.add(this.hh, this.hm);
    box(this.hh, ink, -0.05, -0.1, -0.015, 0.05, 0.42, 0.015); box(this.hm, rd, -0.035, -0.12, -0.05, 0.035, 0.7, -0.02); mesh(cyl(0.08, 0.08, 0.08, 18).rotateX(Math.PI / 2), ink, D, 0, 0, -0.24);
  }
  /** minutes after midnight; the face looks towards -z, so clockwise on screen is a positive turn about +z */
  clock(min: number) { this.hm.rotation.z = (min / 60) * Math.PI * 2; this.hh.rotation.z = (min / 720) * Math.PI * 2; }
}

// ---------------- London corner ----------------
export class London {
  g = new THREE.Group();
  constructor() {
    const G = this.g, red = col("#d6322c"), glass = col("#a9dcee"), white = col("#fff6e6"), gold = col("#e8b84a"), stone = col("#d9b985"), dk = col("#2a2630");
    const gr = mesh(new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), col("#b9b2ac"), G); gr.castShadow = false; const lawn = mesh(new THREE.PlaneGeometry(500, 260).rotateX(-Math.PI / 2), col("#7fae5a"), G, 0, 0.02, 134); lawn.castShadow = false;
    // phone box
    const P = new THREE.Group(); P.position.set(1.75, 0, -4.6); G.add(P); box(P, red, -0.55, 0, -0.55, 0.55, 0.2, 0.55); box(P, glass, -0.44, 0.2, -0.44, 0.44, 2.3, 0.44); for (const x of [-1, 1]) for (const z of [-1, 1]) box(P, red, x * 0.46 - 0.08, 0.2, z * 0.46 - 0.08, x * 0.46 + 0.08, 2.3, z * 0.46 + 0.08);
    for (let i = 1; i < 6; i++) box(P, red, -0.46, 0.2 + i * 0.35 - 0.02, -0.5, 0.46, 0.2 + i * 0.35 + 0.02, -0.45); for (const x of [-0.15, 0.15]) box(P, red, x - 0.02, 0.2, -0.5, x + 0.02, 2.3, -0.45); box(P, red, -0.58, 2.3, -0.58, 0.58, 2.62, 0.58); mesh(ball(0.6, 24), red, P, 0, 2.55, 0).scale.set(0.85, 0.42, 0.85); box(P, white, -0.42, 2.36, -0.6, 0.42, 2.54, -0.57);
    // double-decker, seen from the front
    const B = new THREE.Group(); B.position.set(-2.3, 0, 4); G.add(B); mesh(new THREE.BoxGeometry(2.7, 4.3, 8, 1, 1, 1), red, B, 0, 2.55, 2); box(B, glass, -1.15, 1.6, -2.05, 1.15, 2.4, -1.98); box(B, glass, -1.15, 3.2, -2.05, 1.15, 4.1, -1.98); box(B, white, -1.36, 2.62, -2.03, 1.36, 2.76, 6.02); box(B, dk, -0.06, 1.6, -2.08, 0.06, 4.1, -2.0); box(B, dk, -0.5, 0.75, -2.05, 0.5, 1.3, -1.98);
    for (const s of [-1, 1]) { mesh(ball(0.2), white, B, s * 0.9, 1.0, -2.02); mesh(cyl(0.5, 0.5, 0.3, 24).rotateZ(Math.PI / 2), dk, B, s * 1.2, 0.5, -0.6); for (let i = 0; i < 4; i++) for (const y of [1.6, 3.2]) box(B, glass, s * 1.36 - 0.02, y, -1.4 + i * 1.8, s * 1.36 + 0.02, y + 0.85, 0.05 + i * 1.8); }
    // clock tower
    const T = new THREE.Group(); T.position.set(7, 0, 34); G.add(T); box(T, stone, -3, 0, -3, 3, 26, 3); box(T, gold, -3.3, 26, -3.3, 3.3, 27, 3.3); mesh(new THREE.ConeGeometry(4.4, 9, 4).rotateY(Math.PI / 4), col("#4a5a6a"), T, 0, 31.5, 0); mesh(cyl(2.3, 2.3, 0.3, 32).rotateX(Math.PI / 2), white, T, 0, 21.6, -3.05); mesh(new THREE.TorusGeometry(2.3, 0.2, 8, 36), gold, T, 0, 21.6, -3.2); box(T, dk, -0.12, 21.5, -3.4, 0.12, 23.4, -3.25); box(T, dk, -1.3, 21.5, -3.4, 0.1, 21.75, -3.25); for (const x of [-2, 0, 2]) box(T, col("#b8945e"), x - 0.25, 2, -3.06, x + 0.25, 17, -3);
    for (let i = 0; i < 16; i++) { const x = -34 + i * 4.6, z = 44 + (i % 3) * 5; if (Math.abs(x - 7) < 5) continue; mesh(cyl(0.3, 0.4, 3, 8), col("#8a5f4a"), G, x, 1.5, z); mesh(new THREE.IcosahedronGeometry(3 + (i % 3), 1), col(i % 2 ? "#5f9a4a" : "#7fae4a"), G, x, 5.6, z); }
  }
}

// ---------------- hologram ----------------
export class HoloCar {
  g = new THREE.Group(); private tilt = new THREE.Group(); private q: THREE.Mesh[] = [];
  constructor() {
    const grid = new THREE.GridHelper(80, 60, "#2fd6e0", "#1b5f86"), gm = grid.material as THREE.Material; gm.transparent = true; gm.opacity = 0.5; grid.layers.set(NOINK); this.g.add(grid);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#071a33", fog: false })); fl.position.y = -0.02; fl.layers.set(NOINK); this.g.add(fl);
    const B = new Car("#ffffff", true), fill = new THREE.MeshBasicMaterial({ color: "#38d8ee", transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), line = new THREE.LineBasicMaterial({ color: new THREE.Color("#7af0ff").multiplyScalar(1.15) });
    B.set({ p: [0, 0, 0] }); const add: [THREE.Object3D, THREE.Object3D][] = [];
    B.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.material = fill; m.castShadow = m.receiveShadow = false; m.layers.set(NOINK); const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 24), line); e.layers.set(NOINK); add.push([m, e]); }); add.forEach(([m, e]) => m.add(e));
    B.g.position.y = -0.8; this.tilt.add(B.g); this.tilt.scale.setScalar(1.35); this.tilt.position.y = 3.7; this.g.add(this.tilt);
    const qt = ctex("svQ", 256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.font = `900 230px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText("?", 128, 140); });
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: qt, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: new THREE.Color(i % 2 ? "#ffd84a" : "#ff5a5f").multiplyScalar(1.15) })); m.layers.set(NOINK); m.renderOrder = 6; this.g.add(m); this.q.push(m); }
  }
  update(lt: number, cam: THREE.Camera) {
    this.tilt.rotation.set(0.42, 0.5 + lt * 0.75, 0.0); this.tilt.position.y = 3.7 + 0.12 * Math.sin(lt * 1.6);
    this.q.forEach((m, i) => { const a = (i / 7) * Math.PI * 2 + lt * 0.5, k = clamp01((lt - 0.3 - i * 0.12) / 0.25); m.position.set(Math.cos(a) * 2.35, 3.7 + 1.7 * Math.sin(a * 2 + i) * 0.7, Math.sin(a) * 2.0); m.quaternion.copy(cam.quaternion); m.scale.setScalar(Math.max(0.001, k * (0.85 + 0.12 * Math.sin(lt * 5 + i)))); });
  }
}
