// Detailed aircraft for the Short (forward = +X, up = +Y, left wing = -Z). Lofted fuselage with cabin lights, airfoil wings. No logos.
import * as THREE from "three";
import { glow } from "../eschede/world";
export const mat = (color: string, roughness = 0.45, metalness = 0.15) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const geoOf = (pos: number[], idx: number[], uv?: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };

type Livery = { L: number; R: number; nose: number; tail: number; paint: (x: CanvasRenderingContext2D, W: number, H: number) => void; win: [number, number]; n: number };
/** u = 0 tail .. 1 nose, v = 0 top .. 0.25 right side .. 0.5 belly .. 0.75 left side */
const fuselage = (o: Livery) => {
  const nu = 96, nv = 48, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= nu; i++) {
    const x = (i / nu) * o.L, fromNose = o.L - x; let r = o.R, dy = 0;
    if (fromNose < o.nose) { const s = fromNose / o.nose; r = o.R * Math.pow(Math.max(0, 1 - (1 - s) * (1 - s)), 0.62); dy = -0.32 * o.R * Math.pow(1 - s, 2); }
    if (x < o.tail) { const s = 1 - x / o.tail; r = o.R * (1 - 0.86 * Math.pow(s, 1.5)); dy = o.R * 0.62 * Math.pow(s, 1.5); }
    for (let j = 0; j <= nv; j++) { const a = (j / nv) * Math.PI * 2; pos.push(x - o.L / 2, dy + Math.cos(a) * r, Math.sin(a) * r); uv.push(i / nu, 1 - j / nv); if (i < nu && j < nv) { const p = i * (nv + 1) + j; idx.push(p, p + 1, p + nv + 1, p + 1, p + nv + 2, p + nv + 1); } }
  }
  const tex = (draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => { const c = document.createElement("canvas"); c.width = 4096; c.height = 1024; draw(c.getContext("2d")!, 4096, 1024); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
  const windows = (x: CanvasRenderingContext2D, W: number, H: number, lit: boolean) => {
    for (const v of [0.225, 0.775]) {
      for (let i = 0; i < o.n; i++) { const u = o.win[0] + ((o.win[1] - o.win[0]) * i) / (o.n - 1); x.fillStyle = lit ? (i * 7) % 5 ? "#ffdf9e" : "#6d5a38" : "#1b222b"; x.beginPath(); x.roundRect(u * W - 9, v * H - 13, 18, 26, 8); x.fill(); }
    }
    // cockpit panes wrap around the front
    const u0 = 1 - 3.55 / o.L, u1 = 1 - 2.35 / o.L;
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = (0.008 + k * 0.062), b = a + 0.052, vv = (q: number) => ((s * q + 1) % 1) * H; x.fillStyle = lit ? "#2c4550" : "#0b1015"; x.beginPath(); const sh = k * 0.006; const y0 = vv(a), y1 = vv(b); if (Math.abs(y1 - y0) > H / 2) continue; x.moveTo((u0 - sh + 0.004) * W, y0); x.lineTo((u1 - sh) * W, y0); x.lineTo((u1 - sh * 1.5) * W, y1); x.lineTo((u0 - sh) * W, y1); x.closePath(); x.fill(); }
  };
  const map = tex((x, W, H) => { o.paint(x, W, H); x.strokeStyle = "rgba(20,30,45,0.16)"; x.lineWidth = 2; for (let i = 1; i < 22; i++) { x.beginPath(); x.moveTo((i / 22) * W, 0); x.lineTo((i / 22) * W, H); x.stroke(); } windows(x, W, H, false);
    x.strokeStyle = "rgba(20,30,45,0.5)"; x.lineWidth = 3; for (const u of [o.win[1] + 0.025, o.win[0] - 0.02]) for (const v of [0.2, 0.74]) x.strokeRect(u * W - 34, v * H - 8, 68, 82); });
  const em = tex((x, W, H) => { x.fillStyle = "#000"; x.fillRect(0, 0, W, H); windows(x, W, H, true); });
  return new THREE.Mesh(geoOf(pos, idx, uv), new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: "#ffffff", emissiveIntensity: 1.7, roughness: 0.36, metalness: 0.12 }));
};
/** airfoil loft between sections [x of leading edge, y, z, chord] */
const foil = (secs: [number, number, number, number][], th: number, m: THREE.Material, vertical = false) => {
  const prof: [number, number][] = []; const N = 14;
  for (let i = 0; i <= N; i++) { const c = 1 - i / N; prof.push([c, th * 2.6 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4) * 2]); }
  for (let i = 1; i < N; i++) { const c = i / N; prof.push([c, -th * 1.8 * (0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4) * 2]); }
  const P = prof.length, pos: number[] = [], idx: number[] = [];
  secs.forEach(([x, y, z, c], s) => prof.forEach(([u, w], i) => { const t = w * c; if (vertical) pos.push(x - u * c, y, z + t); else pos.push(x - u * c, y + t, z); if (s < secs.length - 1) { const a = s * P + i, b = s * P + ((i + 1) % P); idx.push(a, b, a + P, b, b + P, a + P); } }));
  const e = (secs.length - 1) * P; for (let i = 1; i < P - 1; i++) idx.push(e, e + i, e + i + 1);
  const mm = m.clone(); mm.side = THREE.DoubleSide; return new THREE.Mesh(geoOf(pos, idx), mm);
};
const both = (g: THREE.Group, secs: [number, number, number, number][], th: number, m: THREE.Material) => { g.add(foil(secs, th, m)); g.add(foil(secs.map(([x, y, z, c]) => [x, y, -z, c]), th, m)); };
const nacelle = (L: number, r: number, skin: THREE.Material) => {
  const g = new THREE.Group(), pts = [[0.72, 0], [0.86, 0.06], [1, 0.35], [1.02, 0.55], [0.93, 0.85], [0.88, 1.0], [0.97, 1.02], [0.9, 0.93]].map(([q, u]) => new THREE.Vector2(q * r, u * L)); // tail -> intake lip
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 32).rotateZ(-Math.PI / 2), skin); (m.material as THREE.Material).side = THREE.DoubleSide; g.add(m);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.93, r * 0.07, 10, 36).rotateY(Math.PI / 2), mat("#cfd6de", 0.18, 0.9)); lip.position.x = L * 1.01; g.add(lip);
  const fan = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 30).rotateY(Math.PI / 2), mat("#0b0e12", 0.6, 0.5)); fan.position.x = L * 0.86; g.add(fan);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, r * 0.6, 18).rotateZ(-Math.PI / 2), mat("#8b949e", 0.4, 0.6)); cone.position.x = L * 0.9; g.add(cone);
  const ex = new THREE.Mesh(new THREE.ConeGeometry(r * 0.6, L * 0.4, 20).rotateZ(Math.PI / 2), mat("#30353b", 0.5, 0.7)); ex.position.x = -L * 0.08; g.add(ex);
  return g;
};
export type Jet = { group: THREE.Group; lights: (t: number, scale?: number) => void };
const lamps = (g: THREE.Group, tip: [number, number, number], tailX: number, tailY: number, beac: [number, number]): Jet["lights"] => {
  const mk = (c: string, s: number, x: number, y: number, z: number) => { const q = glow(c, s); q.position.set(x, y, z); q.userData.s = s; g.add(q); return q; };
  const [x, y, z] = tip, nav = [mk("#ff3020", 3.2, x, y, -z), mk("#30ff70", 3.2, x, y, z), mk("#ffffff", 2.4, tailX, tailY, 0)];
  const b = [mk("#ff2a18", 6, beac[0], beac[1], 0), mk("#ff2a18", 6, beac[0] + 2, -2.2, 0)], st = [mk("#ffffff", 9, x, y, -z), mk("#ffffff", 9, x, y, z)], land = [mk("#fff2d6", 4.5, 9, -0.9, 2.1), mk("#fff2d6", 4.5, 9, -0.9, -2.1)];
  return (t, k = 1) => { [...nav, ...b, ...st, ...land].forEach((q) => q.scale.setScalar(q.userData.s * k)); const u = t % 1.2; b.forEach((q) => (q.material.opacity = t % 1 < 0.14 ? 1 : 0.06)); st.forEach((q) => (q.material.opacity = u < 0.06 || (u > 0.16 && u < 0.22) ? 1 : 0)); land.forEach((q) => (q.material.opacity = 0.8)); };
};
export const makeTu = (): Jet => {
  const g = new THREE.Group(), white = mat("#eef1f4", 0.36), blue = mat("#1f57b0", 0.4), grey = mat("#a9b2bc", 0.4, 0.45);
  g.add(fuselage({ L: 47, R: 1.9, nose: 6.4, tail: 13, win: [0.3, 0.86], n: 44, paint: (x, W, H) => {
    x.fillStyle = "#f1f3f5"; x.fillRect(0, 0, W, H); x.fillStyle = "#c4cbd3"; x.fillRect(0, 0.36 * H, W, 0.28 * H);
    x.fillStyle = "#1f57b0"; x.fillRect(0, 0.262 * H, W, 0.034 * H); x.fillRect(0, 0.704 * H, W, 0.034 * H); x.fillStyle = "#2f9a5c"; x.fillRect(0, 0.3 * H, W, 0.012 * H); x.fillRect(0, 0.688 * H, W, 0.012 * H); } }));
  both(g, [[4.5, -1.0, 1.2, 11], [-1.2, -1.05, 7, 6.6], [-10.6, -1.3, 18.8, 2.7]], 0.06, grey);
  for (const s of [-1, 1]) { const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.85, 6.5, 10, 22).rotateZ(Math.PI / 2).scale(1, 0.8, 1), white); pod.position.set(-7.2, -1.15, s * 6.1); g.add(pod);
    const n = nacelle(6.2, 1.12, white.clone()); n.position.set(-17.6, 0.75, s * 2.95); g.add(n); const py = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 1.3), white); py.position.set(-14.6, 0.75, s * 1.9); g.add(py); }
  const c = nacelle(5, 0.95, white.clone()); c.position.set(-17.5, 2.75, 0); g.add(c);
  g.add(foil([[-12.4, 1.5, 0, 9.4], [-20.2, 9.6, 0, 5.0]], 0.05, white, true)); g.add(foil([[-15.4, 3.6, 0, 7.4], [-18.6, 7.4, 0, 5.6]], 0.056, blue, true));
  both(g, [[-19.6, 9.6, 0, 5.2], [-24.2, 9.5, 6.7, 2.0]], 0.05, white);
  const sp = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 5.4, 8, 14).rotateZ(Math.PI / 2), white); sp.position.set(-21.6, 9.65, 0); g.add(sp);
  return { group: g, lights: lamps(g, [-11.4, -1.2, 18.9], -25.4, 9.6, [2, 2.1]) };
};
export const makeBoeing = (): Jet => {
  const g = new THREE.Group(), yel = mat("#f0b90e", 0.38), red = mat("#c21522", 0.4), grey = mat("#b4bcc5", 0.4, 0.45);
  g.add(fuselage({ L: 47, R: 1.9, nose: 5.6, tail: 13.5, win: [0.8, 0.86], n: 2, paint: (x, W, H) => {
    x.fillStyle = "#f3bd12"; x.fillRect(0, 0, W, H); x.fillStyle = "#c9ced4"; x.fillRect(0, 0.4 * H, W, 0.2 * H); x.fillStyle = "#c21522"; x.fillRect(0, 0.27 * H, W, 0.03 * H); x.fillRect(0, 0.7 * H, W, 0.03 * H);
    x.strokeStyle = "rgba(60,40,0,0.55)"; x.lineWidth = 4; x.strokeRect(0.72 * W, 0.13 * H, 0.07 * W, 0.12 * H); x.strokeRect(0.72 * W, 0.75 * H, 0.07 * W, 0.12 * H); } }));
  both(g, [[7, -1.1, 1.2, 9.6], [2.4, -0.7, 7, 5.6], [-4.4, 0.7, 19, 2.1]], 0.058, grey);
  for (const s of [-1, 1]) { const n = nacelle(6, 1.35, yel.clone()); n.position.set(2.6, -2.55, s * 6.5); g.add(n); const py = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 0.35), yel); py.position.set(3.4, -1.25, s * 6.5); g.add(py); }
  g.add(foil([[-11.6, 1.5, 0, 8.6], [-19, 10.4, 0, 3.4]], 0.05, yel, true)); g.add(foil([[-15.6, 4, 0, 4.4], [-19.4, 9, 0, 2.6]], 0.075, red, true));
  both(g, [[-16.4, 1.0, 0.6, 5.6], [-21.4, 1.7, 7.6, 1.9]], 0.05, yel);
  return { group: g, lights: lamps(g, [-5, 0.7, 19.1], -23.6, 1.3, [2, 2.1]) };
};
