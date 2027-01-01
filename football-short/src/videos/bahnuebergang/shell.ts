// Lofted vehicle bodies: a centre line from the front lip over the roof to the rear lip, side skins and a top skin with their own unrolled pictures (side: x/y, top: arc length/z).
import * as THREE from "three";
import { c01 } from "../wuppertal/kit";
export type P2 = [number, number];
export type ShellOpt = { line: P2[]; n: number; zs: (x: number, y: number) => number; y0: (x: number) => number; crown: (x: number, y: number, s: number) => number; bow: (x: number, y: number, s: number) => number; yMin: number; yMax: number; xMin: number; xMax: number; hw: number; seg?: number };
export type Shell = ReturnType<typeof makeShell>;
/** centripetal spline through 2D points, n samples evenly by arc length */
export const curve2 = (pts: P2[], n: number) => { const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal"); c.arcLengthDivisions = 1200; return { p: c.getSpacedPoints(n).map((v) => [v.x, v.y] as P2), L: c.getLength(), c }; };
export const makeShell = (o: ShellOpt) => {
  const { p: C, L } = curve2(o.line, o.n), M = o.seg ?? 18, Q = 20; let acc = 0; const S = C.map((q, i) => (i ? (acc += Math.hypot(q[0] - C[i - 1][0], q[1] - C[i - 1][1])) : 0) / L);
  const E = C.map(([x, y], i) => { const s = S[i], ye = y - o.crown(x, y, s), xe = x - o.bow(x, y, s); return { x: xe, y: Math.max(o.y0(xe) + 0.004, ye), z: 0 }; }); E.forEach((e) => (e.z = o.zs(e.x, e.y)));
  const grid = (f: (i: number, j: number) => [number, number, number, number, number], nj: number, flip: boolean) => { const P: number[] = [], U: number[] = [], I: number[] = []; for (let i = 0; i <= o.n; i++) for (let j = 0; j <= nj; j++) { const [x, y, z, u, v] = f(i, j); P.push(x, y, z); U.push(u, v); } for (let i = 0; i < o.n; i++) for (let j = 0; j < nj; j++) { const a = i * (nj + 1) + j, b = a + nj + 1; if (flip) I.push(a, b, a + 1, a + 1, b, b + 1); else I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const su = (x: number) => (x - o.xMin) / (o.xMax - o.xMin), sv = (y: number) => (y - o.yMin) / (o.yMax - o.yMin);
  const side = (sg: 1 | -1) => grid((i, j) => { const e = E[i], b = o.y0(e.x), y = b + (e.y - b) * (j / M), z = o.zs(e.x, y); return [e.x, y, z * sg, su(e.x), sv(y)]; }, M, sg < 0);
  const top = grid((i, j) => { const e = E[i], c = C[i], q = (j / Q) * 2 - 1, a = Math.abs(q), k = 0.55 * a * a + 0.45 * Math.pow(a, 7), kb = 0.7 * a * a + 0.3 * Math.pow(a, 6); return [c[0] + (e.x - c[0]) * kb, c[1] + (e.y - c[1]) * k, e.z * q, S[i], (e.z * q) / (2 * o.hw) + 0.5]; }, Q, true);
  const R = side(1), Lf = side(-1); // smooth the shared edge
  const nr = R.attributes.normal, nl = Lf.attributes.normal, nt = top.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i <= o.n; i++) for (const [n, j] of [[nr, Q], [nl, 0]] as const) { const a = i * (M + 1) + M, b = i * (Q + 1) + j; v.fromBufferAttribute(n, a); w.fromBufferAttribute(nt, b); v.add(w).normalize(); n.setXYZ(a, v.x, v.y, v.z); nt.setXYZ(b, v.x, v.y, v.z); }
  /** arc fraction of the centre line at a given x on the upper side (between two arc limits) */
  const sAt = (x: number, from = 0, to = 1) => { let b = 0, d = 1e9; C.forEach((q, i) => { if (S[i] < from || S[i] > to) return; const e = Math.abs(q[0] - x); if (e < d) { d = e; b = S[i]; } }); return b; };
  const sAtY = (y: number, front: boolean) => { let b = 0, d = 1e9; C.forEach((q, i) => { if (front ? S[i] > 0.4 : S[i] < 0.6) return; const e = Math.abs(q[1] - y); if (e < d) { d = e; b = S[i]; } }); return b; };
  return { right: R, left: Lf, top, C, S, L, su, sv, sAt, sAtY, E };
};
/** push a geometry in from one side (dz = depth, dir = side of the blow), folds and noise; k 0..1, base positions kept */
export const crumple = (g: THREE.BufferGeometry, k: number, dir: 1 | -1, x0: number, seed = 1) => { const p = g.attributes.position as THREE.BufferAttribute; const b: Float32Array = (g.userData.base ??= Float32Array.from(p.array as Float32Array)); if (g.userData.k === k) return; g.userData.k = k; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], a = Math.exp(-(((x - x0) / 1.05) ** 2)), near = c01((z * dir + 0.95) / 1.9), n = Math.sin(x * 9.1 + seed) * Math.sin(y * 11.3 + seed * 2) * 0.5 + Math.sin(x * 21 + y * 17 + seed * 3) * 0.3; p.setXYZ(i, x + k * (0.05 * n + 0.1 * (x - x0) * near * -a), y + k * (0.07 * n * near - 0.16 * a * near * c01((y - 0.9) / 0.5) + 0.05 * (1 - near) * a), z - dir * k * a * near * (0.62 + 0.14 * n) + k * 0.03 * n); } p.needsUpdate = true; g.computeVertexNormals(); };
