// Boeing 747-100/200 at real size in metres (forward = +X, up = +Y, left wing = -Z). Origin = fuselage centre line, wheels touch y = -H0.
// Neutral liveries (stripe colours of the time, registrations only, no airline names or logos).
import * as THREE from "three";
import { soften } from "./field";
import { glow } from "../eschede/world";

export const L = 70.7, H0 = 5.6;
export const mat = (color: string, roughness = 0.5, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** monotone interpolation through [s, v] knots (s = metres behind the nose) */
const curve = (k: [number, number][]) => {
  const n = k.length, d = k.slice(1).map((p, i) => (p[1] - k[i][1]) / (p[0] - k[i][0])), m = k.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (s: number) => { let i = 0; while (i < n - 2 && s > k[i + 1][0]) i++; const h = k[i + 1][0] - k[i][0], t = cl((s - k[i][0]) / h), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
};
const TOP = curve([[0, -0.75], [0.35, 0.2], [1.2, 1.15], [2.6, 2.05], [4.4, 2.85], [5.8, 3.4], [7.6, 4.32], [9.4, 4.62], [12, 4.66], [18.5, 4.64], [22, 4.3], [25.5, 3.65], [29, 3.25], [46, 3.25], [54, 3.2], [61, 3.0], [66, 2.7], [70.7, 2.25]]);
const BOT = curve([[0, -0.75], [0.35, -1.45], [1.2, -2.05], [2.6, -2.6], [4.4, -2.98], [7, -3.2], [10, -3.25], [46, -3.25], [50, -3.0], [55, -2.2], [60, -0.95], [65, 0.45], [70.7, 1.85]]);
const HW = curve([[0, 0], [0.35, 0.82], [1.2, 1.5], [2.6, 2.15], [4.4, 2.68], [7, 3.08], [10, 3.25], [46, 3.25], [51, 3.1], [56, 2.6], [61, 1.85], [66, 0.95], [70.7, 0.16]]);
/** surface point: s metres behind the nose, v 0 = top, .25 = right side, .5 = belly, .75 = left */
const skin = (s: number, v: number): [number, number, number] => {
  const top = TOP(s), bot = BOT(s), hw = Math.max(0.001, HW(s)), a = v * Math.PI * 2, sy = Math.cos(a), sz = Math.sin(a);
  const hh = Math.min((top - bot) / 2, hw), cy = bot + hh; // lower lobe
  let r = 1 / Math.sqrt((sy / Math.max(0.001, hh)) ** 2 + (sz / hw) ** 2);
  const ru = hw * 0.7, uy = top - ru - cy; // upper deck lobe
  if (top > cy + hh + 0.01 && sy > -0.2) { const b = uy * sy, c = uy * uy - ru * ru, D = b * b - c; if (D > 0) { const q = b + Math.sqrt(D), k = 0.35; const h = Math.max(k - Math.abs(r - q), 0) / k; r = Math.max(r, q) + h * h * k * 0.25; } }
  return [L / 2 - s, cy + sy * r, sz * r];
};
const geoOf = (pos: number[], idx: number[], uv?: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };

type Ctx = CanvasRenderingContext2D;
export type Livery = { base: string; belly: string; top?: string; stripes: [number, number, string][]; reg: string; tail: string; rudder?: string; eng: string };
export const KLM: Livery = { base: "#eef2f5", belly: "#aeb8c2", top: "#5fb2e0", stripes: [[0.196, 0.022, "#0d2a63"], [0.221, 0.007, "#ffffff"]], reg: "PH-BUF", tail: "#f1f4f6", rudder: "#5fb2e0", eng: "#e6eaee" };
export const PAN: Livery = { base: "#f2f4f5", belly: "#a9b1b9", stripes: [[0.206, 0.03, "#1762b8"]], reg: "N736PA", tail: "#f2f4f5", rudder: "#1762b8", eng: "#dfe4e8" };
const fuselage = (o: Livery) => {
  const S: number[] = []; for (let s = 0; s < 1.2; s += 0.12) S.push(s); for (let s = 1.2; s < 30; s += 0.45) S.push(s); for (let s = 30; s <= L; s += 1.1) S.push(s); S.push(L);
  const nv = 72, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  S.forEach((s, i) => { for (let j = 0; j <= nv; j++) { pos.push(...skin(s, j / nv)); uv.push(1 - s / L, 1 - j / nv); if (i < S.length - 1 && j < nv) { const p = i * (nv + 1) + j; idx.push(p, p + nv + 1, p + 1, p + 1, p + nv + 1, p + nv + 2); } } });
  const W = 8192, H = 2048, U = (s: number) => (1 - s / L) * W;
  const tex = (w: number, h: number, draw: (x: Ctx) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d")!; x.scale(w / W, h / H); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
  const mirror = (x: Ctx, f: (V: (v: number) => number, side: 1 | -1) => void) => { f((v) => v * H, 1); f((v) => (1 - v) * H, -1); };
  const DOORS = [10.6, 18.2, 29.8, 41.5, 53.6];
  const windows = (x: Ctx, lit: boolean) => mirror(x, (V) => {
    for (let i = 0, s = 8.2; s < 57; i++, s += 0.51) { if (DOORS.some((q) => Math.abs(q - s) < 0.85)) continue; x.fillStyle = lit ? (i * 7) % 6 ? "#ffe0a4" : "#5d4c30" : "#18202a"; x.beginPath(); x.roundRect(U(s) - 13, V(0.2215) - 16, 26, 32, 10); x.fill(); }
    for (let i = 0; i < 3; i++) { x.fillStyle = lit ? "#ffd894" : "#18202a"; x.beginPath(); x.roundRect(U(13.4 + i * 1.5) - 14, V(0.098) - 15, 28, 30, 10); x.fill(); }
    // windscreen: two front panes and two side panes, raked back
    const pane = (s0: number, s1: number, a0: number, a1: number, k: number) => { x.fillStyle = lit ? "#24363f" : "#080c11"; x.beginPath(); x.moveTo(U(s0 + k * a0 * 26), V(a0)); x.lineTo(U(s1 + k * a0 * 18), V(a0)); x.lineTo(U(s1 + k * a1 * 18), V(a1)); x.lineTo(U(s0 + k * a1 * 26), V(a1)); x.closePath(); x.fill(); };
    pane(6.05, 7.25, 0.004, 0.047, 0.35); pane(6.35, 7.6, 0.053, 0.088, 0.35); pane(6.9, 8.1, 0.094, 0.118, 0.3);
  });
  const map = tex(W, H, (x) => {
    x.fillStyle = o.base; x.fillRect(0, 0, W, H); x.fillStyle = o.belly; x.fillRect(0, 0.31 * H, W, 0.38 * H);
    if (o.top) { x.fillStyle = o.top; x.fillRect(0, 0, W, 0.196 * H); x.fillRect(0, 0.804 * H, W, 0.2 * H); }
    mirror(x, (V, sd) => o.stripes.forEach(([v, h, c]) => { x.fillStyle = c; x.fillRect(0, sd > 0 ? V(v) : V(v + h), W, h * H); }));
    let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    x.strokeStyle = "rgba(20,30,45,0.13)"; x.lineWidth = 2; for (let s = 6; s < 66; s += 2.54) { x.beginPath(); x.moveTo(U(s), 0); x.lineTo(U(s), H); x.stroke(); } for (const v of [0.12, 0.29, 0.38, 0.62, 0.71, 0.88]) { x.beginPath(); x.moveTo(U(66), v * H); x.lineTo(U(6), v * H); x.stroke(); }
    for (let i = 0; i < 420; i++) { const s = 6 + r() * 60, v = 0.3 + r() * 0.4, w = 60 + r() * 320; x.fillStyle = `rgba(40,45,50,${0.02 + r() * 0.05})`; x.fillRect(U(s) - w, v * H, w, 2 + r() * 7); } // grime streaks on the belly
    mirror(x, (V, k) => { x.strokeStyle = "rgba(15,25,40,0.55)"; x.lineWidth = 4; for (const s of DOORS) x.strokeRect(U(s) - 60, k > 0 ? V(0.192) : V(0.256), 120, 0.064 * H); });
    mirror(x, (V, k) => { x.save(); x.translate(U(60.5), V(0.19)); x.scale(1, 1); if (k < 0) x.rotate(0); x.fillStyle = "#14243f"; x.font = '800 74px "Inter Display", Inter, sans-serif'; x.textAlign = "center"; x.textBaseline = "middle"; if (k > 0) { x.scale(1, 1); } else { x.rotate(Math.PI); } x.fillText(o.reg, 0, 0); x.restore(); });
    windows(x, false);
  });
  const em = tex(4096, 1024, (x) => { x.fillStyle = "#000"; x.fillRect(0, 0, W, H); windows(x, true); });
  return new THREE.Mesh(geoOf(pos, idx, uv), new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: "#ffffff", emissiveIntensity: 0.8, roughness: 0.34, metalness: 0.14 }));
};
/** airfoil loft between sections [x of leading edge, y, z, chord] */
const foil = (secs: [number, number, number, number][], th: number, m: THREE.Material, vertical = false) => {
  const prof: [number, number][] = [], N = 16, yt = (c: number) => 0.2969 * Math.sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c ** 3 - 0.1036 * c ** 4;
  for (let i = 0; i <= N; i++) { const c = (1 + Math.cos((i / N) * Math.PI)) / 2; prof.push([c, th * 5.6 * yt(c)]); }
  for (let i = 1; i < N; i++) { const c = (1 - Math.cos((i / N) * Math.PI)) / 2; prof.push([c, -th * (vertical ? 5.6 : 3.8) * yt(c)]); }
  const P = prof.length, pos: number[] = [], idx: number[] = [];
  secs.forEach(([x, y, z, c], s) => prof.forEach(([u, w], i) => { const t = w * c; if (vertical) pos.push(x - u * c, y, z + t); else pos.push(x - u * c, y + t, z); if (s < secs.length - 1) { const a = s * P + i, b = s * P + ((i + 1) % P); idx.push(a, b, a + P, b, b + P, a + P); } }));
  const e = (secs.length - 1) * P; for (let i = 1; i < P - 1; i++) idx.push(e, e + i, e + i + 1);
  const mm = m.clone(); mm.side = THREE.DoubleSide; return new THREE.Mesh(geoOf(pos, idx), mm);
};
const both = (g: THREE.Object3D, secs: [number, number, number, number][], th: number, m: THREE.Material) => { g.add(foil(secs, th, m)); g.add(foil(secs.map(([x, y, z, c]) => [x, y, -z, c]), th, m)); };
const box = (g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
/** short-duct JT9D style engine, intake lip at x = 0, extends to -X */
const engine = (skinM: THREE.Material) => {
  const g = new THREE.Group(), sm = (skinM as THREE.MeshStandardMaterial).clone(); sm.side = THREE.DoubleSide;
  const lathe = (p: [number, number][], m: THREE.Material) => { const me = new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, r]) => new THREE.Vector2(r, x)), 40).rotateZ(-Math.PI / 2), m); g.add(me); return me; };
  lathe([[-3.7, 1.12], [-3.0, 1.28], [-1.6, 1.36], [-0.5, 1.33], [-0.12, 1.24]], sm);
  lathe([[-0.12, 1.24], [0.02, 1.17], [-0.02, 1.08], [-0.4, 1.05], [-1.2, 1.12]], mat("#d5dbe1", 0.16, 0.92));
  lathe([[-5.9, 0.44], [-5.2, 0.62], [-3.6, 0.86], [-2.6, 0.9]], mat("#7d8489", 0.32, 0.85)); lathe([[-7.0, 0.02], [-5.9, 0.36], [-5.2, 0.4]], mat("#4a4d50", 0.4, 0.8));
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40).rotateY(Math.PI / 2), mat("#090b0e", 0.7, 0.4)); disc.position.x = -1.22; g.add(disc);
  const fan = new THREE.Group(); fan.position.x = -1.1; for (let i = 0; i < 23; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.13).translate(0, 0.72, 0), mat("#878f97", 0.3, 0.85)); b.rotation.set((i / 23) * Math.PI * 2, 0, 0); (b.geometry as THREE.BufferGeometry).rotateY(0.6); fan.add(b); }
  const sp = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.62, 24).rotateZ(-Math.PI / 2), mat("#3a4046", 0.4, 0.6)); sp.position.x = 0.2; fan.add(sp); g.add(fan);
  return { g, fan };
};
const beamMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0.5 }, c: { value: new THREE.Color("#fff0d0") } },
  vertexShader: `varying float u; varying float e; void main(){ u = uv.y; vec3 n = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); e = abs(dot(n, normalize(-p.xyz))); gl_Position = projectionMatrix*p; }`,
  fragmentShader: `varying float u; varying float e; uniform float k; uniform vec3 c; void main(){ float a = pow(clamp(e,0.,1.),1.6)*pow(clamp(u,0.,1.),2.2)*k; /* at the silhouette the varyings overshoot */ gl_FragColor = vec4(c*a, a); }` });
/** light cone from the lamp towards +X */
export const beam = (len: number, r: number) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, r, len, 40, 1, true).translate(0, -len / 2, 0).rotateZ(Math.PI / 2), beamMat()); return m; };

export type Jumbo = { head: THREE.Sprite[]; group: THREE.Group; gear: THREE.Group; wheels: THREE.Object3D[]; fans: THREE.Group[]; beams: THREE.Mesh[]; lights: (t: number, landing: number, k?: number, haze?: number) => void };
export const makeJumbo = (o: Livery): Jumbo => {
  const g = new THREE.Group(), white = mat(o.tail, 0.38), grey = mat("#a7b0b9", 0.42, 0.4), dk = mat("#1b1e22", 0.7), steel = mat("#9aa2aa", 0.35, 0.8);
  g.add(fuselage(o));
  const X = (s: number) => L / 2 - s;
  // belly fairing, wings, tail
  const fair = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24).scale(11, 1.75, 3.7), mat(o.belly, 0.45, 0.2)); fair.position.set(X(29), -2.1, 0); g.add(fair);
  both(g, [[X(17.6), -2.0, 0, 18.4], [X(20.2), -1.95, 3.0, 15.9], [X(28), -0.85, 12.2, 9.7], [X(42.9), 1.55, 29.8, 4.0]], 0.055, grey);
  both(g, [[X(57), 1.7, 0, 9.6], [X(59.2), 1.85, 1.8, 8.6], [X(67.4), 2.95, 11.1, 2.6]], 0.045, white);
  g.add(foil([[X(47), 2.2, 0, 17.5], [X(53), 3.6, 0, 12.8], [X(66.2), 13.75, 0, 4.7]], 0.048, white, true));
  if (o.rudder) g.add(foil([[X(62.4), 4.3, 0, 3.9], [X(68.8), 13.3, 0, 2.0]], 0.075, mat(o.rudder, 0.4), true));
  const fans: THREE.Group[] = [];
  for (const s of [-1, 1]) for (const [z, sx, y] of [[11.7, 22.2, -3.0], [20.8, 30.2, -1.85]]) { const e = engine(mat(o.eng, 0.34, 0.25)); e.g.position.set(X(sx), y, s * z); g.add(e.g); fans.push(e.fan);
    const sh = new THREE.Shape(); sh.moveTo(-1.0, 1.1); sh.lineTo(-3.2, 2.05); sh.lineTo(-8.2, 1.9); sh.lineTo(-6.6, 0.55); sh.lineTo(-3.4, 0.8); sh.closePath(); const py = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.36, bevelEnabled: false }).translate(0, 0, -0.18), mat(o.eng, 0.4, 0.2)); e.g.add(py); }
  // flap track fairings
  for (const s of [-1, 1]) for (const [z, sx, y] of [[6.6, 35.2, -1.95], [15.4, 38.4, -0.75], [20, 40.2, -0.2]]) { const c = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 3.2, 8, 16).rotateZ(Math.PI / 2), grey); c.position.set(X(sx), y, s * z); g.add(c); }
  // landing gear
  const gear = new THREE.Group(), wheels: THREE.Object3D[] = []; g.add(gear);
  const wheel = (x: number, z: number, r: number) => { const w = new THREE.Group(); const ty = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, r * 0.3, 12, 28), dk); ty.scale.z = 1.25; w.add(ty); const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.3, 20).rotateX(Math.PI / 2), steel); w.add(h); box(w, r * 0.8, 0.08, 0.32, 0, 0, 0, dk); w.position.set(x, -H0 + r, z); gear.add(w); wheels.push(w); };
  box(gear, 0.26, 3.4, 0.26, X(8), -3.4, 0, steel); wheel(X(8), 0.42, 0.6); wheel(X(8), -0.42, 0.6);
  for (const s of [-1, 1]) for (const [z, sx] of [[5.5, 33.2], [1.95, 36.2]]) { box(gear, 0.42, 3.2, 0.42, X(sx), -3.2, s * z, steel); box(gear, 1.7, 0.24, 0.24, X(sx), -4.95, s * z, steel); for (const dx of [-0.75, 0.75]) for (const dz of [-0.56, 0.56]) wheel(X(sx) + dx, s * z + dz, 0.64); }
  // lamps
  const mk = (c: string, s: number, x: number, y: number, z: number) => { const q = glow(c, s); q.position.set(x, y, z); q.userData.s = s; g.add(q); return q; };
  const nav = [mk("#ff3020", 3, X(45), 1.6, -29.9), mk("#30ff70", 3, X(45), 1.6, 29.9), mk("#ffffff", 2.4, X(71), 2.1, 0)], bea = [mk("#ff2a18", 7, X(27), 4.2, 0), mk("#ff2a18", 7, X(27), -3.8, 0)];
  const halo = [mk("#ffe9c8", 46, X(19.6), -1.7, 4.0), mk("#ffe9c8", 46, X(19.6), -1.7, -4.0)]; halo.forEach((q) => q.material.color.multiplyScalar(0.8)); halo.forEach((q) => soften(q.material, 5)); // no hard line where a glow meets the ground
  const land = [mk("#fff0d2", 15, X(19.6), -1.7, 4.0), mk("#fff0d2", 15, X(19.6), -1.7, -4.0), mk("#fff6e4", 9, X(7.4), -3.1, 0)]; land.forEach((q) => q.material.color.multiplyScalar(2.4));
  const beams = [[X(19.6), -1.7, 4.0], [X(19.6), -1.7, -4.0]].map(([x, y, z]) => { const b = beam(150, 17); b.position.set(x, y, z); b.rotation.z = -0.035; g.add(b); return b; });
  land.forEach((q) => soften(q.material, 1.2));
  return { group: g, gear, wheels, fans, beams, head: [...halo, ...land], lights: (t, landing, k = 1, haze = 1) => {
    nav.forEach((q) => { q.scale.setScalar(q.userData.s * k); q.material.opacity = 0.9; }); bea.forEach((q) => { q.scale.setScalar(q.userData.s * k); q.material.opacity = t % 1.1 < 0.16 ? 1 : 0.03; });
    land.forEach((q) => { q.scale.setScalar(q.userData.s * k * (0.4 + 0.6 * landing)); q.material.opacity = landing > 0 ? 0.95 : 0; }); halo.forEach((q) => { q.scale.setScalar(q.userData.s * k * landing); q.material.opacity = landing > 0 ? haze * 0.34 * landing : 0; }); beams.forEach((b) => { b.visible = landing > 0; (b.material as THREE.ShaderMaterial).uniforms.k.value = (0.12 + 0.55 * haze) * landing; });
  } };
};
/** cheap narrow-body for the crowded apron */
export const makeSmall = (stripe: string, len = 34): THREE.Group => {
  const g = new THREE.Group(), r = 1.9, w = mat("#edf0f2", 0.42), s = mat(stripe, 0.45), grey = mat("#aab2ba", 0.45, 0.35), k = len / 34;
  const b = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0.75], [1.4, 1.3], [3, 1.75], [5, 1.9], [22, 1.9], [27, 1.55], [31, 0.85], [34, 0.2]].map(([x, q]) => new THREE.Vector2(q, 17 - x)), 36).rotateZ(-Math.PI / 2), w); b.scale.x = k; g.add(b);
  for (const z of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(22 * k, 0.55, 0.05), s); st.position.set(-0.5, 0.35, z * 1.88); g.add(st); const wi = new THREE.Mesh(new THREE.BoxGeometry(18 * k, 0.22, 0.06), mat("#1a222c", 0.3)); wi.position.set(0, 0.78, z * 1.78); g.add(wi); const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 3.4, 8, 18).rotateZ(Math.PI / 2), w); e.position.set(-10 * k, 0.6, z * 2.9); g.add(e); }
  const ws = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 2.1), mat("#0a0e13", 0.2)); ws.position.set(14.2 * k, 0.95, 0); ws.rotation.z = -0.6; g.add(ws);
  both(g, [[4 * k, -1.2, 0, 7.5], [-6.5 * k, -0.4, 14.5 * k, 2]], 0.05, grey); g.add(foil([[-9 * k, 1.2, 0, 6.5], [-14.2 * k, 6.6, 0, 3.2]], 0.05, s, true)); both(g, [[-13.6 * k, 6.4, 0, 3.6], [-16.4 * k, 6.5, 5, 1.6]], 0.05, w);
  const dk = mat("#1b1e22", 0.8); for (const [x, z] of [[11 * k, 0], [-2.5 * k, 2.2], [-2.5 * k, -2.2]]) { box(g, 0.2, 1.4, 0.2, x, -2.2, z, grey); const q = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.7, 20).rotateX(Math.PI / 2), dk); q.position.set(x, -2.8, z); g.add(q); }
  g.userData.h = 3.3; return g;
};
