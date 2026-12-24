// SAMOLET sets: the toon bomber (our own generic twin-engine design, no national markings), airfield, sea, hologram, study.
import * as THREE from "three";
import { Batch, boxGeo, V, lam } from "../penalty/build";
import { ctex, rng } from "../penalty/paint";
import { NOINK } from "../penalty/ink";
import { V3, clamp01, lerp } from "./story";

type M = THREE.Material;
export const col = (c: string) => lam(`sm_${c}`, () => ({ color: new THREE.Color(c) }));
const mesh = (g: THREE.BufferGeometry, m: M, p: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p: THREE.Object3D, m: M, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => mesh(boxGeo(V(x0, y0, z0), V(x1, y1, z1), 0, true), m, p);
const cyl = (r0: number, r1: number, h: number, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
const FONT = '"Inter Display", Inter, Arial, sans-serif';
/** body of revolution along z; pts = [z, r] */
const spin = (pts: number[][], n = 32) => new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), n).rotateX(Math.PI / 2);
/** flat plate from an (x, z) outline, top at y = 0 */
const plate = (pts: number[][], th: number, bev = 0.04) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), { depth: th - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, -bev, 0);

// ---------------- bomber ----------------
export const AX = 2.1, ENG = 2.45; // fuselage axis height, engine offset
const FUS = [[-4.7, 0.0], [-4.65, 0.28], [-4.4, 0.56], [-3.9, 0.8], [-3.0, 0.95], [-1, 1.0], [1.0, 0.96], [2.6, 0.78], [4.2, 0.5], [5.2, 0.28], [5.5, 0.0]];
const rAt = (z: number) => { for (let i = 1; i < FUS.length; i++) if (z <= FUS[i][0]) { const [a, b] = [FUS[i - 1], FUS[i]]; return lerp(a[1], b[1], (z - a[0]) / (b[0] - a[0])); } return 0; };
const holeTex = (k: number) => ctex(`smHole${k}`, 128, 128, (g) => {
  const r = rng(40 + k), star = (R: number, c: string) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i * Math.PI) / 9, q = R * (i % 2 ? 0.66 + 0.1 * r() : 0.86 + 0.14 * r()); g.lineTo(64 + q * Math.cos(a), 64 + q * Math.sin(a)); } g.closePath(); g.fill(); };
  g.clearRect(0, 0, 128, 128); star(62, "#241726"); star(54, "#d5d8d2"); star(38, "#120c14");
});
const holeMat = (k: number) => new THREE.MeshBasicMaterial({ map: holeTex(k), alphaTest: 0.5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const HM = [0, 1, 2].map(holeMat), HG = new THREE.PlaneGeometry(1, 1);
/** holes: wing [side, x, z, size], fuselage [side, z, angle, size], fin [side, y, z, size] */
const WH: number[][] = [], FH: number[][] = [], TH: number[][] = [];
{
  const W = [[1.75, 0.75], [3.35, 0.72], [3.8, -0.35], [4.55, 0.35], [5.2, -0.3], [5.75, 0.45], [4.2, 0.95], [6.0, -0.1], [3.45, 0.1], [5.0, 0.8]], r = rng(9);
  for (const s of [-1, 1]) for (const [x, z] of W) WH.push([s, x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.15, 0.4 + r() * 0.22]);
  for (const s of [-1, 1]) for (const [z, a, k] of [[1.6, 0.1, 0.46], [2.1, 0.55, 0.36], [2.55, -0.1, 0.42], [3.0, 0.4, 0.34], [3.6, 0.1, 0.32], [1.75, -0.45, 0.34], [2.3, 0.95, 0.36], [-2.6, 0.25, 0.4], [-2.2, 0.75, 0.34], [-3.2, -0.1, 0.34]]) FH.push([s, z, a, k]);
  for (const s of [-1, 1]) for (const [y, z, k] of [[1.0, 4.4, 0.36], [1.35, 4.95, 0.3], [1.75, 4.7, 0.34], [0.8, 5.0, 0.28], [2.1, 5.05, 0.26]]) TH.push([s, y, z, k]);
}
export class Bomber {
  g = new THREE.Group(); private props: THREE.Object3D[] = []; private discs: THREE.Mesh[] = []; private holes: THREE.Mesh[] = [];
  readonly armW: THREE.Group[] = []; readonly armE: THREE.Group[] = []; readonly dots: V3[] = []; private gear = new THREE.Group();
  constructor(holo = false) {
    const G = this.g, top = col("#7d8a4e"), dk = col("#5c6838"), metal = col("#3a3b46"), belly = col("#a9b3a4"), glass = col("#9fd4ea"), yel = col("#f0b52e"), steel = col("#b8c0ca");
    G.rotation.order = "YXZ";
    mesh(spin(FUS), top, G, 0, AX, 0);
    if (!holo) { const b = mesh(spin(FUS.map(([z, r]) => [z * 0.985, r * 1.0])), belly, G, 0, AX - 0.1, 0); b.scale.set(0.98, 0.985, 1); }
    // glass nose with frames, cockpit canopy, top turret
    mesh(spin([[-4.76, 0], [-4.7, 0.3], [-4.44, 0.59], [-3.95, 0.83], [-3.8, 0.85]]), glass, G, 0, AX, 0);
    for (const [z, r] of [[-4.42, 0.6], [-3.82, 0.86]]) mesh(new THREE.TorusGeometry(r, 0.035, 8, 32), dk, G, 0, AX, z);
    const c = mesh(new THREE.SphereGeometry(1, 24, 14), glass, G, 0, AX + 0.72, -2.3); c.scale.set(0.56, 0.62, 1.05);
    for (const z of [-2.85, -2.3, -1.75]) { const t = mesh(new THREE.TorusGeometry(0.57 * Math.sqrt(1 - ((z + 2.3) / 1.05) ** 2), 0.03, 6, 24, Math.PI), dk, G, 0, AX + 0.72, z); t.scale.y = 1.12; }
    // wings (each side its own tilted group)
    for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(0, AX - 0.12, 0); w.rotation.z = s * 0.05; G.add(w);
      mesh(plate([[0, -1.5], [s * 2.4, -1.4], [s * 6.0, -0.72], [s * 6.5, -0.35], [s * 6.5, 0.35], [s * 6.1, 0.72], [s * 0.6, 1.35], [0, 1.4]], 0.3, 0.07), top, w);
      if (!holo) { mesh(plate([[s * 3.2, 0.78], [s * 5.9, 0.5], [s * 5.9, 0.76], [s * 3.2, 1.07]], 0.05, 0.01), dk, w, 0, 0.035, 0); }
      // engine: nacelle, cowl, spinner, propeller
      const e = new THREE.Group(); e.position.set(s * ENG, -0.02, 0); w.add(e);
      mesh(spin([[-2.7, 0.0], [-2.7, 0.5], [-2.6, 0.62], [-2.1, 0.68], [-1.2, 0.62], [0.4, 0.4], [1.3, 0.0]]), dk, e);
      mesh(spin([[-2.74, 0.42], [-2.78, 0.56], [-2.62, 0.71], [-2.0, 0.76], [-1.96, 0.7]]), top, e);
      mesh(cyl(0.44, 0.44, 0.04), metal, e, 0, 0, -2.74).rotation.x = Math.PI / 2;
      const p = new THREE.Group(); p.position.z = -2.95; e.add(p); this.props.push(p);
      mesh(spin([[-0.34, 0], [-0.28, 0.11], [-0.1, 0.19], [0.2, 0.2]]), yel, p);
      for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.rotation.z = (i * 2 * Math.PI) / 3; p.add(b); box(b, metal, -0.09, 0.12, -0.025, 0.09, 0.95, 0.025); box(b, yel, -0.09, 0.95, -0.025, 0.09, 1.12, 0.025); }
      const d = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshBasicMaterial({ color: "#f3f1e6", transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })); d.layers.set(NOINK); d.position.z = -2.95; e.add(d); this.discs.push(d);
      // armour: wing slabs and engine jacket, both hidden until dropped
      const aw = new THREE.Group(); w.add(aw); this.armW.push(aw);
      const ae = new THREE.Group(); e.add(ae); this.armE.push(ae);
      if (!holo) {
        for (const x of [3.7, 5.2]) { box(aw, steel, s * x - 0.62, 0.02, -0.55, s * x + 0.62, 0.2, 0.6); for (const dx of [-0.48, 0.48]) for (const dz of [-0.42, 0.46]) mesh(new THREE.SphereGeometry(0.06, 10, 8), metal, aw, s * x + dx, 0.21, dz); }
        mesh(new THREE.CylinderGeometry(0.93, 0.93, 1.35, 8, 1, true, 0, Math.PI * 2), lam("smSteel2", () => ({ color: "#c3cbd6", side: THREE.DoubleSide })), ae, 0, 0, -1.95).rotation.set(Math.PI / 2, Math.PI / 8, 0);
        const rim = new THREE.TorusGeometry(0.93, 0.07, 6, 8);
        for (const z of [-2.62, -1.28]) mesh(rim, metal, ae, 0, 0, z).rotation.z = Math.PI / 8;
        for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; for (const z of [-2.35, -1.55]) mesh(new THREE.SphereGeometry(0.06, 10, 8), metal, ae, Math.cos(a) * 0.88, Math.sin(a) * 0.88, z); }
      }
    }
    // tail
    mesh(plate([[-2.3, 4.55], [2.3, 4.55], [2.4, 4.9], [2.2, 5.3], [-2.2, 5.3], [-2.4, 4.9]], 0.18, 0.05), top, G, 0, AX + 0.2, 0);
    mesh(plate([[0.3, 3.7], [1.6, 4.35], [2.45, 4.5], [2.55, 4.9], [2.4, 5.35], [0.2, 5.4]], 0.18, 0.05), top, G, 0.09, AX, 0).rotation.z = Math.PI / 2;
    mesh(plate([[0.7, 4.95], [2.3, 4.92], [2.3, 5.35], [0.7, 5.4]], 0.2, 0.02), dk, G, 0.1, AX, 0.02).rotation.z = Math.PI / 2;
    // gear
    const Q = this.gear; G.add(Q);
    if (!holo) for (const s of [-1, 1]) { box(Q, metal, s * ENG - 0.07, 0.4, -1.35, s * ENG + 0.07, AX - 0.4, -1.2); const w = mesh(cyl(0.45, 0.45, 0.3, 24), col("#2a2630"), Q, s * ENG, 0.45, -1.28); w.rotation.z = Math.PI / 2; mesh(cyl(0.2, 0.2, 0.33, 18), steel, Q, s * ENG, 0.45, -1.28).rotation.z = Math.PI / 2; }
    if (!holo) { box(Q, metal, -0.05, 0.25, 4.5, 0.05, AX - 0.3, 4.6); mesh(cyl(0.25, 0.25, 0.18, 18), col("#2a2630"), Q, 0, 0.25, 4.55).rotation.z = Math.PI / 2; }
    // squadron number
    if (!holo) for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.62), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: ctex("smNum", 256, 160, (g) => { g.clearRect(0, 0, 256, 160); g.fillStyle = "#f5e6b0"; g.font = `900 150px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("12", 128, 86); }) })); t.position.set(s * 1.03, AX + 0.12, -1.35 - 0.25); t.rotation.y = s * Math.PI / 2; t.layers.set(NOINK); G.add(t); }
    // damage
    G.updateMatrixWorld(true);
    const add = (p: V3, n: V3, k: number, i: number) => {
      this.dots.push(p); if (holo) return;
      const h = new THREE.Mesh(HG, HM[i % 3]); h.position.set(p[0] + n[0] * 0.02, p[1] + n[1] * 0.02, p[2] + n[2] * 0.02); h.lookAt(h.position.x + n[0], h.position.y + n[1], h.position.z + n[2]); h.rotateZ(i); h.scale.setScalar(k); h.layers.set(NOINK); G.add(h); this.holes.push(h);
    };
    WH.forEach(([s, x, z, k], i) => add([s * x * Math.cos(0.05), AX - 0.12 + x * Math.sin(0.05) + 0.012, z], [-s * 0.05, 1, 0], k, i));
    FH.forEach(([s, z, a, k], i) => { const r = rAt(z) + 0.015; add([s * r * Math.cos(a), AX + r * Math.sin(a), z], [s * Math.cos(a), Math.sin(a), -0.0], k, i); });
    TH.forEach(([s, y, z, k], i) => add([s * 0.12, AX + y, z], [s, 0, 0], k, i));
  }
  set(o: { p: V3; yaw?: number; pitch?: number; roll?: number; spin?: number; holes?: boolean; gear?: boolean; armW?: number[]; armE?: number[] }, t: number) {
    this.g.visible = true; this.g.position.set(...o.p); this.g.rotation.set(o.pitch ?? 0, o.yaw ?? 0, o.roll ?? 0);
    const fast = (o.spin ?? 0) > 0.5; this.props.forEach((p, i) => { p.rotation.z = (o.spin ?? 0) * t * 31 + 0.35 + i; }); this.discs.forEach((d) => { d.visible = fast; });
    this.holes.forEach((h) => { h.visible = o.holes !== false; }); this.gear.visible = o.gear !== false;
    this.armW.forEach((a, i) => { const u = o.armW?.[i] ?? -1; a.visible = u > 0; a.position.y = 7 * (1 - clamp01(u) ** 2); });
    this.armE.forEach((a, i) => { const u = o.armE?.[i] ?? -1; a.visible = u > 0; a.position.set(0, 0, -9 * (1 - clamp01(u) ** 2)); });
  }
}

// ---------------- airfield ----------------
export class Field {
  g = new THREE.Group(); mark: THREE.Mesh; crate = new THREE.Group(); parked: Bomber[] = [];
  constructor() {
    const G = this.g, b = new Batch(), r = rng(21);
    const gt = ctex("smGrass", 1024, 1024, (g, q) => { g.fillStyle = "#6fa84a"; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 9000; i++) { g.fillStyle = ["rgba(70,130,50,0.35)", "rgba(150,200,95,0.3)", "rgba(200,190,90,0.22)"][Math.floor(q() * 3)]; g.fillRect(q() * 1024, q() * 1024, 2 + q() * 3, 6 + q() * 9); } }); gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
    const ct = ctex("smConc", 512, 512, (g, q) => { g.fillStyle = "#c3bfb4"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 500; i++) { g.fillStyle = q() < 0.5 ? "rgba(120,112,110,0.14)" : "rgba(255,255,255,0.14)"; g.fillRect(q() * 512, q() * 512, 8 + q() * 40, 3 + q() * 10); } g.strokeStyle = "rgba(90,82,88,0.55)"; g.lineWidth = 6; g.strokeRect(0, 0, 512, 512); }); ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    const flat = (w: number, d: number, m: M, x: number, y: number, z: number, u: number, v: number) => { const q = new THREE.PlaneGeometry(w, d); const uv = q.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v); const o = mesh(q, m, G, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; return o; };
    flat(500, 500, lam("smGrass", () => ({ map: gt })), 0, -0.03, 0, 45, 45);
    flat(48, 72, lam("smConc", () => ({ map: ct })), 0, 0, -12, 10, 15);
    // hangar (arched, open front) + tower + windsock + barrels
    const wall = col("#c98f5a"), roof = col("#8a5f4a"), dark = col("#3d3440"), white = col("#f2ede0"), red = col("#d8432f");
    for (const [hx, hz] of [[-13, 32], [13, 34]] as const) {
      b.add(new THREE.RingGeometry(8, 10.2, 32, 1, 0, Math.PI).rotateY(Math.PI),  wall, new THREE.Matrix4().makeTranslation(hx, 0, hz));
      b.add(new THREE.CylinderGeometry(9.9, 9.9, 20, 28, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0), roof, new THREE.Matrix4().makeTranslation(hx, 0, hz + 11));
      b.add(new THREE.CircleGeometry(8, 28, 0, Math.PI).rotateY(Math.PI), dark, new THREE.Matrix4().makeTranslation(hx, 0, hz + 0.3));
    }
    b.add(boxGeo(V(-2.2, 0, 40), V(2.2, 11, 44)), white); b.add(boxGeo(V(-3.2, 11, 39), V(3.2, 14, 45)), col("#8fc9df")); b.add(boxGeo(V(-3.7, 14, 38.5), V(3.7, 14.6, 45.5)), red); b.add(cyl(0.08, 0.08, 5).translate(0, 17, 42), dark);
    for (let i = 0; i < 7; i++) b.add(cyl(0.42, 0.42, 1.15, 18).translate(-8 - (i % 4) * 0.95, 0.58 + (i > 3 ? 1.15 : 0), 7 + (i > 3 ? 0.4 : 0)), i % 3 ? red : col("#3f6ea8"));
    // trees and hills all around
    for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, d = 58 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d - 5, s = 3 + r() * 3; b.add(cyl(0.3, 0.4, 3, 8).translate(x, 1.5, z), roof); b.add(new THREE.IcosahedronGeometry(s, 1).scale(1, 1.15, 1).translate(x, 2.4 + s, z), col(["#e0a030", "#d9792e", "#7fae4a", "#c9bb42"][i % 4])); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.add(new THREE.SphereGeometry(60, 24, 12).scale(1.4, 0.32, 1), col(i % 2 ? "#7fae5a" : "#8fb866"), new THREE.Matrix4().makeTranslation(Math.cos(a) * 200, -3, Math.sin(a) * 200)); }
    b.add(cyl(0.08, 0.1, 6, 10).translate(-9.5, 3, 14), white); b.add(new THREE.CylinderGeometry(0.5, 0.25, 2.6, 14, 1).rotateZ(-1.35).translate(-10.8, 5.7, 14), red);
    b.build(G);
    // painted outline of a missing bomber
    const mk = ctex("smMark", 1024, 1024, (g) => {
      g.clearRect(0, 0, 1024, 1024); g.strokeStyle = "#ffffff"; g.lineWidth = 15; g.setLineDash([42, 24]); g.lineJoin = "round"; const X = (x: number) => 512 + x * 72, Z = (z: number) => 500 + z * 78, P = [[0, -4.7], [0.8, -3.9], [1, -1.5], [6.4, -0.6], [6.4, 0.6], [0.95, 1.35], [0.55, 4.4], [2.4, 4.8], [2.2, 5.4], [0, 5.5]];
      g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); [...P].reverse().forEach(([x, z]) => g.lineTo(X(-x), Z(z))); g.closePath(); g.fillStyle = "rgba(255,255,255,0.16)"; g.fill(); g.stroke();
    });
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(1024 / 72, 1024 / 78).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: mk, transparent: true, depthWrite: false })); this.mark.position.set(0, 0.03, 0.15); this.mark.layers.set(NOINK); G.add(this.mark);
    // crate with the only two armour plates
    const wood = col("#c98a52"), steel = col("#c3cbd6"), met = col("#3a3b46"), C = this.crate; C.position.set(0, 0, -6.9); G.add(C);
    box(C, wood, -0.6, 0, -0.4, 0.6, 0.62, 0.4); box(C, col("#a86e3e"), -0.64, 0.1, -0.44, 0.64, 0.2, 0.44); box(C, col("#a86e3e"), -0.64, 0.44, -0.44, 0.64, 0.54, 0.44);
    [0, 1].forEach((i) => { const p = new THREE.Group(); p.position.set(0.02 + i * 0.06, 0.64 + i * 0.02, -0.1 + i * 0.22); p.rotation.set(-0.16, 0, i ? -0.07 : 0.05); C.add(p); box(p, steel, -0.46, 0, -0.05, 0.46, 0.74, 0.05); for (const x of [-0.36, 0.36]) for (const y of [0.1, 0.64]) mesh(new THREE.SphereGeometry(0.045, 10, 8), met, p, x, y, -0.06); });
    for (const [x, z, yaw] of [[17, 12, 0.3], [-17, 11, -0.3]]) { const p = new Bomber(); p.set({ p: [x, 0, z], yaw }, 0); G.add(p.g); this.parked.push(p); }
  }
}
export const makeSea = () => { const t = ctex("smSea", 512, 512, (g, r) => { g.fillStyle = "#4a93b5"; g.fillRect(0, 0, 512, 512); g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 4; for (let i = 0; i < 60; i++) { const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 14, y - 8, x + 30, y); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); const m = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t })); m.layers.set(NOINK); return m; };

// ---------------- hologram ----------------
export class HoloPlane {
  g = new THREE.Group(); private tilt = new THREE.Group(); private dots: THREE.Mesh[] = [];
  constructor() {
    const grid = new THREE.GridHelper(80, 60, "#2fd6e0", "#1b5f86"), gm = grid.material as THREE.Material; gm.transparent = true; gm.opacity = 0.5; grid.layers.set(NOINK); this.g.add(grid);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#071a33", fog: false })); fl.position.y = -0.02; fl.layers.set(NOINK); this.g.add(fl);
    const B = new Bomber(true), fill = new THREE.MeshBasicMaterial({ color: "#38d8ee", transparent: true, opacity: 0.17, depthWrite: false, side: THREE.DoubleSide }), line = new THREE.LineBasicMaterial({ color: new THREE.Color("#7af0ff").multiplyScalar(1.15) });
    B.set({ p: [0, 0, 0] }, 0); const add: [THREE.Object3D, THREE.Object3D][] = [];
    B.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return; m.material = fill; m.castShadow = m.receiveShadow = false; m.layers.set(NOINK); const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), line); e.layers.set(NOINK); add.push([m, e]); }); add.forEach(([m, e]) => m.add(e));
    const red = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff3b3b").multiplyScalar(1.5) }), sg = new THREE.SphereGeometry(0.15, 14, 10);
    B.dots.forEach((p) => { const d = new THREE.Mesh(sg, red); d.position.set(...p); d.layers.set(NOINK); d.renderOrder = 4; B.g.add(d); this.dots.push(d); });
    B.g.position.y = -AX; this.tilt.add(B.g); this.tilt.scale.setScalar(0.47); this.tilt.position.y = 3.85; this.g.add(this.tilt); this.tilt.rotation.order = "ZXY";
  }
  update(lt: number) {
    this.tilt.rotation.set(-1.22 + 0.1 * Math.sin(lt * 0.9), 0.16 * Math.sin(lt * 0.7), Math.PI);
    this.dots.forEach((d, i) => { const k = clamp01((lt - 0.15 - (i % 20) * 0.05) / 0.2); d.scale.setScalar(Math.max(0.001, k * (1 + 0.16 * Math.sin(lt * 6 + i)))); });
  }
}

// ---------------- the mathematician's room ----------------
export const makeRoom = () => {
  const G = new THREE.Group(), wood = col("#8a5a3c"), wall = col("#d9b98a"), top = col("#b9793f");
  const fl = mesh(new THREE.PlaneGeometry(14, 12), col("#a8754a"), G, 0, 0, -3); fl.rotation.x = -Math.PI / 2;
  const w = mesh(new THREE.PlaneGeometry(14, 6), wall, G, 0, 3, 2.4); w.rotation.y = Math.PI; w.castShadow = false;
  for (const s of [-1, 1]) { const q = mesh(new THREE.PlaneGeometry(12, 6), wall, G, s * 4.6, 3, -3); q.rotation.y = -s * Math.PI / 2; q.castShadow = false; }
  box(G, wood, -4.6, 0, 2.25, 4.6, 0.7, 2.4);
  const t = ctex("smBoard", 1400, 900, (g) => {
    g.fillStyle = "#2f5a4a"; g.fillRect(0, 0, 1400, 900); g.fillStyle = "rgba(255,255,255,0.05)"; for (let i = 0; i < 9; i++) g.fillRect(80 + i * 150, 60 + (i % 3) * 200, 320, 90);
    g.strokeStyle = "#f3f1e6"; g.lineWidth = 9; g.lineJoin = "round"; g.lineCap = "round"; const X = (x: number) => 860 + x * 66, Z = (z: number) => 440 + z * 64, P = [[0, -4.7], [0.8, -3.9], [1, -1.5], [1.9, -1.4], [1.9, -2.7], [3, -2.7], [3, -1.2], [6.4, -0.6], [6.4, 0.6], [0.95, 1.35], [0.55, 4.4], [2.4, 4.8], [2.2, 5.4], [0, 5.5]];
    g.beginPath(); P.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); [...P].reverse().forEach(([x, z]) => g.lineTo(X(-x), Z(z))); g.closePath(); g.stroke();
    const r = rng(4); g.fillStyle = "#ff7a6a"; for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(X(s * (3.3 + r() * 2.8)), Z(-0.6 + r() * 1.2), 13, 0, 7); g.fill(); } for (let i = 0; i < 11; i++) { g.beginPath(); g.arc(X(-0.6 + r() * 1.2), Z(0.4 + r() * 4.6), 13, 0, 7); g.fill(); }
    g.strokeStyle = "#ffe14a"; g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(X(s * 2.45), Z(-2.1), 72, 92, 0, 0, 7); g.stroke(); }
    g.fillStyle = "#ffe14a"; g.font = `900 120px ${FONT}`; g.textAlign = "center"; g.fillText("?", 215, 260); g.strokeStyle = "#f3f1e6"; g.lineWidth = 7; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(90, 360 + i * 74); g.lineTo(230 + ((i * 97) % 130), 360 + i * 74); g.stroke(); }
  });
  box(G, wood, -2.35, 0.95, 2.2, 2.35, 3.85, 2.38); const f = mesh(new THREE.PlaneGeometry(4.45, 2.7), lam("smBoard", () => ({ map: t })), G, 0, 2.4, 2.185); f.rotation.y = Math.PI; f.castShadow = false;
  box(G, top, -2.4, 0.82, -0.2, -0.55, 0.92, 0.75); for (const x of [-2.3, -0.7]) for (const z of [-0.1, 0.6]) box(G, wood, x, 0, z, x + 0.1, 0.82, z + 0.1);
  for (let i = 0; i < 5; i++) box(G, col(["#d8432f", "#3f6ea8", "#f0b52e", "#5f9a5a", "#f2ede0"][i]), -2.2 + (i % 2) * 0.05, 0.92 + i * 0.09, 0.05, -1.55 + (i % 2) * 0.05, 1.005 + i * 0.09, 0.5);
  mesh(cyl(0.02, 0.02, 0.5), col("#3a3340"), G, -0.9, 1.17, 0.4); mesh(new THREE.ConeGeometry(0.2, 0.2, 20), col("#2f8a5a"), G, -0.9, 1.45, 0.4);
  return G;
};
