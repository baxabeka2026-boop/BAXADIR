// Interiors: 747 flight deck with three stations (captain, first officer, flight engineer), the control tower cab, the memorial staircase.
// Flight deck: -Z = forward, floor y = 0, captain on the left (x = -0.5). Stylised people, no real person depicted.
import * as THREE from "three";
import { figure } from "../eschede/Short3D";
import { mat } from "./jumbo";

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const F = '"Inter Display", Inter, sans-serif', FM = '"JetBrains Mono", monospace';
type Ctx = CanvasRenderingContext2D;
const cnv = (w: number, h: number, draw: (x: Ctx, W: number, H: number) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const box = (g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0, ry = 0, rz = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); g.add(b); return b; };
let sd = 11; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
const gauge = (x: Ctx, cx: number, cy: number, R: number, kind = 0) => {
  const g = x.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R * 1.1); g.addColorStop(0, "#23282d"); g.addColorStop(1, "#07090b"); x.fillStyle = "#101315"; x.beginPath(); x.arc(cx, cy, R * 1.12, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill(); x.strokeStyle = "#5a6066"; x.lineWidth = R * 0.07; x.beginPath(); x.arc(cx, cy, R * 1.05, 0, 7); x.stroke();
  if (kind === 1) { x.save(); x.beginPath(); x.arc(cx, cy, R * 0.86, 0, 7); x.clip(); x.fillStyle = "#3f8fd0"; x.fillRect(cx - R, cy - R, 2 * R, R); x.fillStyle = "#6d4526"; x.fillRect(cx - R, cy, 2 * R, R); x.strokeStyle = "#fff"; x.lineWidth = R * 0.04; for (let i = -3; i < 4; i++) { const w = R * (i ? 0.25 : 1); x.beginPath(); x.moveTo(cx - w, cy + i * R * 0.2); x.lineTo(cx + w, cy + i * R * 0.2); x.stroke(); } x.restore(); x.strokeStyle = "#ffc83a"; x.lineWidth = R * 0.08; x.beginPath(); x.moveTo(cx - R * 0.5, cy); x.lineTo(cx - R * 0.15, cy); x.moveTo(cx + R * 0.15, cy); x.lineTo(cx + R * 0.5, cy); x.stroke(); return; }
  x.strokeStyle = "#e6e2d2"; for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; x.lineWidth = R * (i % 4 ? 0.025 : 0.055); x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 0.88, cy + Math.sin(a) * R * 0.88); x.lineTo(cx + Math.cos(a) * R * (i % 4 ? 0.78 : 0.68), cy + Math.sin(a) * R * (i % 4 ? 0.78 : 0.68)); x.stroke(); }
  if (kind === 2) { x.strokeStyle = "#59d07a"; x.lineWidth = R * 0.09; x.beginPath(); x.arc(cx, cy, R * 0.93, 2.4, 4.8); x.stroke(); x.strokeStyle = "#e2463a"; x.beginPath(); x.arc(cx, cy, R * 0.93, 5.4, 5.8); x.stroke(); }
  const a = kind === 2 ? 3.6 + r() * 0.8 : r() * 6.28; x.strokeStyle = "#f7f3e4"; x.lineWidth = R * 0.075; x.lineCap = "round"; x.beginPath(); x.moveTo(cx - Math.cos(a) * R * 0.15, cy - Math.sin(a) * R * 0.15); x.lineTo(cx + Math.cos(a) * R * 0.72, cy + Math.sin(a) * R * 0.72); x.stroke(); x.fillStyle = "#c9c4b2"; x.beginPath(); x.arc(cx, cy, R * 0.09, 0, 7); x.fill();
  if (r() > 0.5) { x.fillStyle = "#0a0a0a"; x.fillRect(cx - R * 0.3, cy + R * 0.3, R * 0.6, R * 0.24); x.fillStyle = "#e8e2cc"; x.font = `600 ${R * 0.24}px ${FM}`; x.textAlign = "center"; x.fillText(String(Math.floor(r() * 900) + 100), cx, cy + R * 0.5); }
};
const bare = (x: Ctx, W: number, H: number, c = "#6f7468") => { x.fillStyle = c; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() > 0.5 ? "255,255,240" : "0,0,0"},${r() * 0.05})`; x.fillRect(r() * W, r() * H, r() * 60, 1 + r() * 2); } };
const mainPanel = () => cnv(3072, 768, (x, W, H) => { bare(x, W, H); const pilot = (cx: number) => { gauge(x, cx, H * 0.34, 104, 1); gauge(x, cx, H * 0.72, 100); gauge(x, cx - 230, H * 0.34, 82); gauge(x, cx + 230, H * 0.34, 82); gauge(x, cx - 215, H * 0.7, 74); gauge(x, cx + 215, H * 0.7, 74); gauge(x, cx - 385, H * 0.36, 52); gauge(x, cx - 385, H * 0.6, 52); }; pilot(W * 0.2); pilot(W * 0.8);
  for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) gauge(x, W * 0.425 + c * 152, H * 0.16 + k * 172, 62, 2); for (let i = 0; i < 16; i++) { x.fillStyle = ["#6b4a12", "#5a1712", "#174a2b", "#6b4a12"][i % 4]; x.fillRect(W * 0.07 + i * 64, H * 0.035, 52, 26); x.fillRect(W * 0.62 + i * 64, H * 0.035, 52, 26); } });
const engPanel = () => cnv(3072, 1900, (x, W, H) => { bare(x, W, H, "#737868"); x.strokeStyle = "rgba(20,24,20,0.7)"; x.lineWidth = 6; for (const y of [0.24, 0.5, 0.74]) { x.beginPath(); x.moveTo(0, H * y); x.lineTo(W, H * y); x.stroke(); } for (const q of [0.33, 0.67]) { x.beginPath(); x.moveTo(W * q, 0); x.lineTo(W * q, H); x.stroke(); }
  for (let i = 0; i < 15; i++) for (let k = 0; k < 7; k++) { const px = W * 0.045 + i * 203, py = H * 0.075 + k * 262; if (r() < 0.62) gauge(x, px, py, 62, r() > 0.45 ? 2 : 0); else for (let q = 0; q < 6; q++) { const sx = px - 52 + (q % 3) * 50, sy = py - 34 + Math.floor(q / 3) * 74; x.fillStyle = "#15181a"; x.beginPath(); x.arc(sx, sy, 15, 0, 7); x.fill(); x.fillStyle = "#c9cdd0"; x.fillRect(sx - 4, sy - 22, 8, 24); if (r() > 0.72) { x.fillStyle = ["#49e08a", "#ffb53a", "#6fb8ff"][q % 3]; x.fillRect(sx - 14, sy + 20, 28, 12); } } } });
const overhead = () => cnv(1200, 1200, (x, W, H) => { bare(x, W, H, "#565b52"); for (let i = 0; i < 15; i++) for (let k = 0; k < 15; k++) { const px = 45 + i * 79, py = 45 + k * 79; if (r() < 0.12) { gauge(x, px, py, 30, 2); continue; } x.fillStyle = "#121415"; x.beginPath(); x.arc(px, py, 14, 0, 7); x.fill(); x.fillStyle = "#d5d9db"; x.fillRect(px - 4, py - 20, 8, 22); if (r() > 0.8) { x.fillStyle = ["#49e08a", "#ffb53a", "#e8eef4"][(i + k) % 3]; x.fillRect(px - 12, py + 18, 24, 10); } } });

export type Person = ReturnType<typeof figure> & { mouth: THREE.Object3D; talk: (t: number, on: boolean) => void; aim: (a: "L" | "R", x: number, y: number, z: number) => void };
export const person = (o: Parameters<typeof figure>[0]): Person => {
  const p = figure(o), mouth = p.head.children.find((c) => Math.abs(c.position.y + 0.072) < 0.002)!, inv = new THREE.Quaternion(), q = new THREE.Vector3();
  // forehead visible, side parting, real hair volume instead of a smooth cap
  const hr = p.head.children[1] as THREE.Mesh, hm = (hr.material as THREE.Material); hr.rotation.x = -0.72; hr.scale.set(1.0, 0.98, 1.02); hr.position.set(0, 0.012, -0.006);
  for (const [x, y, z, sx, sy, sz, rz] of [[-0.03, 0.128, 0.055, 0.075, 0.03, 0.06, 0.18], [0.045, 0.122, 0.05, 0.055, 0.028, 0.055, -0.3], [0.0, 0.14, -0.01, 0.09, 0.03, 0.085, 0], [-0.105, 0.045, 0.012, 0.022, 0.055, 0.05, 0.1], [0.105, 0.045, 0.012, 0.022, 0.055, 0.05, -0.1], [0, 0.02, -0.105, 0.09, 0.1, 0.035, 0]] as const) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14).scale(sx, sy, sz), hm); b.position.set(x, y, z); b.rotation.z = rz; p.head.add(b); }
  return { ...p, mouth, talk: (t, on) => mouth.scale.set(1 + (on ? 0.25 * Math.sin(t * 19) : 0), on ? 1 + 1.1 * Math.abs(Math.sin(t * 13.3) * Math.sin(t * 5.1 + 1)) : 0.45, 1),
    /** straight arm towards a point given in the parent group's space (hand = world side as seen by the person) */
    aim: (a, x, y, z) => { const arm = a === "R" ? p.armL : p.armR; p.g.updateMatrix(); q.set(x, y, z).applyMatrix4(p.g.matrix.clone().invert()).sub(arm.position).normalize(); inv.setFromUnitVectors(V3(0, -1, 0), q); arm.quaternion.copy(inv); } };
};
const sit = (p: Person, x: number, z: number, y = -0.3, ry = Math.PI) => { p.legL.rotation.x = p.legR.rotation.x = -1.45; p.g.position.set(x, y, z); p.g.rotation.y = ry; };
const headset = (p: Person) => { const d = mat("#15181c", 0.5), a = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 10, 30, Math.PI), d); a.position.y = 0.01; p.head.add(a); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.035, 20).rotateZ(Math.PI / 2), d); e.position.set(s * 0.133, 0, 0); p.head.add(e); } const mic = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-0.14, -0.02, 0.02), V3(-0.12, -0.08, 0.1), V3(-0.045, -0.085, 0.145)]), 14, 0.005, 6), d); p.head.add(mic); };
const uniform = (p: Person, bars: number, tie: string) => { const gold = mat("#e8c04a", 0.35, 0.6); for (const s of [-1, 1]) for (let q = 0; q < bars; q++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.006, 8, 24).rotateX(Math.PI / 2), gold); c.position.y = -0.46 + q * 0.024; (s < 0 ? p.armL : p.armR).add(c); } const flat = (pts: [number, number][], z: number, m: THREE.Material, curve = 1) => { const y0 = Math.min(...pts.map((q) => q[1])), y1 = Math.max(...pts.map((q) => q[1])), hw = (y: number) => { const s = pts.filter((q) => q[0] >= 0).sort((a, b) => b[1] - a[1]); for (let i = 0; i < s.length - 1; i++) if (y <= s[i][1] + 1e-6 && y >= s[i + 1][1] - 1e-6) { const u = (s[i][1] - y) / Math.max(1e-6, s[i][1] - s[i + 1][1]); return s[i][0] + (s[i + 1][0] - s[i][0]) * u; } return 0; };
    const gg = new THREE.PlaneGeometry(2, 1, 10, 24), q = gg.attributes.position; for (let i = 0; i < q.count; i++) { const y = y0 + (q.getY(i) + 0.5) * (y1 - y0), x = q.getX(i) * hw(y), dy = Math.max(0, y - 1.34), r = Math.sqrt(Math.max(0, 0.0289 - dy * dy)); q.setXYZ(i, x, y, 0.78 * Math.sqrt(Math.max(0, r * r - (x / 1.12) ** 2)) + (z - 0.1326) * curve); } gg.computeVertexNormals(); (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide; p.g.add(new THREE.Mesh(gg, m)); };
  flat([[-0.075, 1.45], [0.075, 1.45], [0, 1.2]], 0.142, mat("#f4f5f6", 0.8)); flat([[-0.018, 1.445], [0.018, 1.445], [0.014, 1.41], [0.024, 1.25], [0, 1.215], [-0.024, 1.25], [-0.014, 1.41]], 0.1455, mat(tie, 0.6)); };
const chair = (g: THREE.Object3D, x: number, z: number, ry = 0) => { const c = new THREE.Group(), m = mat("#4d5a63", 0.9), k = mat("#22272b", 0.6); box(c, 0.52, 0.12, 0.5, 0, 0.43, 0, m); box(c, 0.5, 0.72, 0.11, 0, 0.84, 0.25, m, -0.05); box(c, 0.3, 0.2, 0.1, 0, 1.31, 0.27, m); for (const s of [-1, 1]) box(c, 0.06, 0.05, 0.36, s * 0.3, 0.68, 0.06, k); box(c, 0.24, 0.4, 0.24, 0, 0.2, 0, k); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); return c; };

export type Deck = ReturnType<typeof makeDeck>;
export const makeDeck = () => {
  const g = new THREE.Group(), dk = mat("#181b1d", 0.6), fr = mat("#5b6058", 0.8), wall = mat("#7b8073", 0.9), trim = mat("#30342f", 0.7);
  const pan = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, rx: number, ry: number, em = 0.12) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: "#ffdca8", emissiveMap: t, emissiveIntensity: em })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, "YXZ"); g.add(m); return m; };
  pan(2.36, 0.59, mainPanel(), 0, 0.86, -0.84, -0.13, 0, 0.2); box(g, 2.42, 0.06, 0.34, 0, 1.185, -0.95, trim); box(g, 2.42, 0.62, 0.05, 0, 0.85, -0.885, dk, -0.13); // glare shield
  for (let i = 0; i < 14; i++) box(g, 0.04, 0.03, 0.02, -0.55 + i * 0.085, 1.185, -0.775, new THREE.MeshBasicMaterial({ color: ["#ffb03a", "#e8eef4", "#59ffa8"][i % 3] }));
  // centre pedestal with four thrust levers
  box(g, 0.44, 0.62, 0.8, 0, 0.31, -0.4, fr); box(g, 0.44, 0.03, 0.8, 0, 0.63, -0.4, dk); const quad = new THREE.Group(); quad.position.set(0, 0.6, -0.42); g.add(quad);
  for (let k = 0; k < 4; k++) { const x = -0.105 + k * 0.07; box(quad, 0.018, 0.24, 0.022, x, 0.12, 0, mat("#c9ced2", 0.3, 0.7)); const kn = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.026, 6, 14).rotateZ(Math.PI / 2), mat("#eceff0", 0.35)); kn.position.set(x, 0.245, 0); quad.add(kn); }
  for (let k = 0; k < 24; k++) box(g, 0.024, 0.016, 0.024, -0.16 + (k % 6) * 0.064, 0.655, -0.16 + Math.floor(k / 6) * 0.05, new THREE.MeshBasicMaterial({ color: ["#ffb03a", "#2d3338", "#59ffa8", "#2d3338"][k % 4] }));
  const radio = cnv(360, 200, (x, W, H) => { x.fillStyle = "#0b0d0e"; x.fillRect(0, 0, W, H); x.fillStyle = "#ffb03a"; x.font = `700 74px ${FM}`; x.textAlign = "center"; x.fillText("119.70", W / 2, 92); x.fillText("121.50", W / 2, 176); }); const rd = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.095).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radio })); rd.position.set(0, 0.648, -0.72); g.add(rd);
  // shell: floor, side walls with side windows, window posts, overhead, bulkhead
  box(g, 2.9, 0.05, 4.4, 0, -0.03, 0.9, mat("#3a3d3b", 0.95));
  for (const s of [-1, 1]) { box(g, 0.08, 1.24, 4.2, s * 1.34, 0.6, 1.1, wall); box(g, 0.08, 0.6, 3.1, s * 1.3, 1.92, 1.66, wall, 0, 0, s * 0.18); box(g, 0.08, 0.62, 2.0, s * 1.34, 1.5, 2.2, wall); for (const z of [-0.92, -0.2, 0.62, 1.2]) box(g, 0.09, 0.66, 0.08, s * 1.32, 1.5, z, trim); box(g, 0.1, 0.05, 2.2, s * 1.32, 1.22, 0.1, trim); box(g, 0.1, 0.05, 2.2, s * 1.3, 1.8, 0.1, trim); }
  for (const [x, w] of [[0, 0.075], [-0.72, 0.06], [0.72, 0.06], [-1.28, 0.1], [1.28, 0.1]]) box(g, w, 0.72, 0.07, x, 1.52, -1.12 + Math.abs(x) * 0.12, trim, 0.32);
  box(g, 2.7, 0.1, 0.14, 0, 1.87, -0.98, trim); box(g, 2.7, 0.12, 0.14, 0, 1.17, -1.18, trim); box(g, 2.8, 0.06, 4.2, 0, 2.18, 1.2, wall); const oh = pan(0.95, 1.25, overhead(), 0, 2.0, -0.28, Math.PI / 2 - 0.28, 0, 0.18); oh.position.y = 2.0; box(g, 1.02, 0.05, 1.3, 0, 2.04, -0.28, dk, -0.28);
  box(g, 2.8, 2.3, 0.08, 0, 1.1, 2.75, wall); box(g, 0.72, 1.9, 0.05, -0.55, 0.95, 2.7, mat("#5f6459", 0.8));
  // flight engineer's station on the right wall
  const ep = pan(1.7, 1.05, engPanel(), 1.262, 1.28, 1.62, 0, -Math.PI / 2, 0.3); void ep; box(g, 0.5, 0.05, 1.6, 1.08, 0.72, 1.62, fr); const lamp2 = box(g, 0.05, 0.05, 0.12, 1.1, 1.86, 1.6, new THREE.MeshBasicMaterial({ color: "#ffdba0" })); void lamp2;
  // yokes
  const yokes = [-0.52, 0.52].map((x) => { const y = new THREE.Group(); y.position.set(x, 0.74, -0.46); box(y, 0.06, 0.56, 0.06, 0, -0.3, 0, dk); box(y, 0.3, 0.05, 0.05, 0, 0, 0, dk); for (const s of [-1, 1]) box(y, 0.045, 0.17, 0.05, s * 0.155, 0.055, 0, dk); g.add(y); return y; });
  // crews: 0 KLM (navy jackets), 1 Pan Am (white shirts)
  const crews = [["#1d2a44", "#141c30", "#1b2438"], ["#eef0f2", "#1c2230", "#141b2c"]].map(([coat, legs, tie], c) => {
    const cg = new THREE.Group(); g.add(cg); const mk = (hair: string, bars: number) => { const p = person({ coat, legs, hair }); headset(p); uniform(p, bars, tie); cg.add(p.g); return p; };
    const cap = mk(c ? "#8d8a84" : "#a8926c", 4), fo = mk(c ? "#4a3626" : "#5c4630", 3), fe = mk(c ? "#2d2620" : "#6b6258", 3); sit(cap, -0.52, 0.02); sit(fo, 0.52, 0.02); sit(fe, 0.2, 1.12, -0.24, Math.PI); return { g: cg, cap, fo, fe };
  });
  chair(g, -0.52, 0.06); chair(g, 0.52, 0.06); const fec = chair(g, 0.2, 1.18); fec.position.y = 0.06;
  const amb = new THREE.PointLight("#ffd9a8", 1, 4, 1.4); amb.position.set(0.1, 1.72, 0.12); const pnl = new THREE.PointLight("#ffe4bd", 0.5, 2.4, 1.6); pnl.position.set(0, 1.12, -0.6); const win = new THREE.PointLight("#cfdcec", 2, 5, 1.2); win.position.set(0, 1.55, -1.5); const eng = new THREE.PointLight("#ffd9a0", 0.8, 2.6, 1.5); eng.position.set(0.95, 1.7, 1.5); const warn = new THREE.PointLight("#ff3b2f", 0, 4, 1.4); warn.position.set(0, 1.35, -0.75); g.add(amb, pnl, win, eng, warn);
  return { g, quad, yokes, crews, amb, pnl, win, eng, warn };
};

export type Tower = ReturnType<typeof makeTower>;
export const makeTower = () => {
  const g = new THREE.Group(), con = mat("#8d887c", 0.9), desk = mat("#5f5648", 0.6), dk = mat("#17191b", 0.5), fr = mat("#4a4d4e", 0.6);
  box(g, 8, 0.1, 8, 0, -0.05, 0.6, mat("#4b4a45", 0.95)); box(g, 8, 0.1, 8, 0, 2.95, 0.6, mat("#77746a", 0.95)); box(g, 8, 3, 0.1, 0, 1.5, 3.3, con);
  // window band: sill, header, posts on three sides
  const side = (a: number, w: number, dist: number) => { const s = new THREE.Group(); s.rotation.y = a; box(s, w, 0.92, 0.14, 0, 0.46, -dist, con); box(s, w, 0.4, 0.14, 0, 2.76, -dist, con); for (let i = 0; i <= 3; i++) box(s, 0.08, 1.8, 0.1, -w / 2 + (i * w) / 3, 1.8, -dist, fr); box(s, w, 0.05, 0.24, 0, 0.94, -dist + 0.08, fr); g.add(s); };
  side(0, 4.2, 2.2); side(0.95, 3.4, 2.75); side(-0.95, 3.4, 2.75);
  box(g, 3.6, 0.06, 0.8, 0, 0.78, -1.5, desk); box(g, 3.6, 0.74, 0.06, 0, 0.38, -1.84, desk); // console
  const con2 = cnv(2048, 420, (x, W, H) => { bare(x, W, H, "#4c5148"); for (let i = 0; i < 6; i++) gauge(x, 130 + i * 180, 130, 74, i % 2 ? 2 : 0); for (let i = 0; i < 44; i++) { const px = 60 + (i % 22) * 90, py = 270 + Math.floor(i / 22) * 80; x.fillStyle = r() > 0.6 ? ["#ffb03a", "#59ffa8", "#ff5a48"][i % 3] : "#202426"; x.fillRect(px, py, 44, 30); } x.fillStyle = "#0b0d0e"; x.fillRect(1240, 50, 340, 150); x.fillStyle = "#ff5a48"; x.font = `800 118px ${FM}`; x.fillText("17:05", 1252, 166); x.fillStyle = "#0b0d0e"; x.fillRect(1640, 50, 340, 150); x.fillStyle = "#ffb03a"; x.font = `700 84px ${FM}`; x.fillText("119.7", 1674, 152); });
  const cp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.53), new THREE.MeshStandardMaterial({ map: con2, emissiveMap: con2, emissive: "#ffffff", emissiveIntensity: 0.3, roughness: 0.6 })); cp.position.set(0, 1.0, -1.66); cp.rotation.x = -0.5; g.add(cp); box(g, 2.66, 0.5, 0.04, 0, 0.985, -1.69, dk, -0.5);
  // flight strips, microphone, phone, binoculars, cup
  for (let i = 0; i < 9; i++) box(g, 0.3, 0.012, 0.045, 1.15, 0.82 + 0.004 * i, -1.62 + i * 0.052, mat(i % 3 ? "#efe6cf" : "#b9d3ea", 0.8), 0.1);
  const mic = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-0.42, 0.8, -1.35), V3(-0.4, 1.0, -1.34), V3(-0.3, 1.13, -1.2), V3(-0.2, 1.17, -1.06)]), 20, 0.009, 8), dk); g.add(mic); const mh = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.05, 8, 14).rotateX(1.3), mat("#2b2f33", 0.4, 0.5)); mh.position.set(-0.18, 1.17, -1.03); g.add(mh); box(g, 0.16, 0.05, 0.16, -0.42, 0.83, -1.35, dk); const red = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), new THREE.MeshBasicMaterial({ color: "#ff3b2f" })); red.position.set(-0.42, 0.862, -1.29); g.add(red);
  for (const x of [-1.15, -0.9]) { box(g, 0.18, 0.07, 0.22, x, 0.84, -1.4, mat("#b8352c", 0.4), 0.12); box(g, 0.05, 0.04, 0.23, x, 0.9, -1.4, mat("#8e2820", 0.4), 0.12); }
  for (const x of [0.62, 0.7]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.04, 0.16, 20).rotateX(Math.PI / 2), dk); b.position.set(x, 0.85, -1.3); g.add(b); }
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.09, 18), mat("#e9e4d8", 0.5)); cup.position.set(0.42, 0.855, -1.3); g.add(cup);
  const man = person({ coat: "#c9d6e2", legs: "#3a3f46", hair: "#1f1a16" }); headset(man); sit(man, 0, -0.72); g.add(man.g); { const ch = chair(g, 0, -0.68); ch.children[2].visible = false; } const col = person({ coat: "#8a6f52", legs: "#30343a", hair: "#2b221c" }); col.g.position.set(1.5, 0, -0.9); col.g.rotation.y = Math.PI - 0.5; g.add(col.g);
  const win = new THREE.PointLight("#c9d6e4", 6, 9, 1.2); win.position.set(0, 2.0, -2.0); const w2 = new THREE.PointLight("#c9d6e4", 4, 9, 1.2); w2.position.set(-2.1, 2.0, -1.2); const lamp = new THREE.PointLight("#ffd29a", 1.6, 5, 1.5); lamp.position.set(0.8, 2.5, 0.6); const cl = new THREE.PointLight("#ffcf9a", 0.5, 1.6, 1.6); cl.position.set(0, 1.1, -1.3); g.add(win, w2, lamp, cl);
  return { g, man, col, red };
};

/** memorial near La Laguna: an 18 m steel spiral staircase that breaks off in the sky */
export const makeStair = () => {
  const g = new THREE.Group(), st = mat("#8a5f45", 0.55, 0.45), dark = mat("#5c4234", 0.6, 0.4), n = 92, H = 18, turns = 2.6, R = (k: number) => 2.7 - 0.5 * k;
  for (let i = 0; i < n; i++) { const k = i / n, a = k * turns * Math.PI * 2, s = box(g, 1.75, 0.07, 0.56, Math.cos(a) * (R(k) - 0.75), k * H + 0.3, Math.sin(a) * (R(k) - 0.75), i % 2 ? st : dark, 0, -a); void s; box(g, 1.7, 0.2, 0.035, Math.cos(a) * (R(k) - 0.75) - Math.sin(a) * -0.27, k * H + 0.2, Math.sin(a) * (R(k) - 0.75) + Math.cos(a) * -0.27, dark, 0, -a); }
  const rail = (off: number, y: number, rad: number) => { const pts = Array.from({ length: 160 }, (_, i) => { const k = i / 159, a = k * turns * Math.PI * 2; return V3(Math.cos(a) * (R(k) + off), k * H + y, Math.sin(a) * (R(k) + off)); }); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, rad, 10), st)); };
  rail(0.12, 0.3, 0.13); rail(0.12, 1.25, 0.05); rail(-1.62, 0.3, 0.1);
  for (let i = 0; i < n; i += 2) { const k = i / n, a = k * turns * Math.PI * 2; box(g, 0.045, 0.95, 0.045, Math.cos(a) * (R(k) + 0.12), k * H + 0.8, Math.sin(a) * (R(k) + 0.12), dark); }
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.8, 0.4, 56), mat("#a39c8f", 0.9)); base.position.y = 0.05; g.add(base); return g;
};
export const LABEL = F;
