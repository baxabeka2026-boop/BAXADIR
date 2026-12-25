// Portrait (9:16) camera set for the Bad Aibling Short. The valley, track and train motion come from world.ts; this file adds
// what a phone-sized close-up needs: a detailed EMU, blue-hour light with shadows, the relay signal box with the dispatcher,
// the control desk, the driver's cab. Zs 1 (three white lamps) is always a STEADY light - a blinking one would be Zs 8.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { glow, makeOutdoor, makeSignal, makeTrain, tangentAt, trackAt, Train, TRACK_LEN } from "./world";
import { figure } from "../eschede/Short3D";

export type BShot = "hook" | "rush" | "date" | "red" | "tech" | "man" | "press" | "lamps" | "darf" | "go" | "other" | "curve" | "err" | "deaf" | "hit" | "why" | "cover";
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const M = (color: string, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const B = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
const box = (g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const SPEED = 27 / TRACK_LEN, SIG = 0.13, m2u = (m: number) => m / TRACK_LEN;
const CAR = 19.5, HW = 1.42, TOP = 3.85, BOT = 0.55, NL = 2.75;

// ---------------------------------------------------------------- detailed EMU car: lofted shell, windscreen, lit windows with passengers, doors, bogies
const sect = (k: number) => ({ hw: HW * (1 - 0.17 * Math.pow(k, 2.2)), top: lerp(TOP, 1.72, ease((k - 0.06) / 0.98)), n: lerp(6, 4.6, k) });
const loft = (S: { z: number; hw: number; top: number; bot: number; n: number }[], m: THREE.Material, cap = false) => {
  const N = 56, pos: number[] = [], idx: number[] = [];
  S.forEach((s) => { const mid = (s.top + s.bot) / 2, hh = (s.top - s.bot) / 2; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); pos.push(s.hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / s.n), mid + hh * Math.sign(q) * Math.pow(Math.abs(q), 2 / s.n), s.z); } });
  for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  if (cap) { const s = S[S.length - 1], c = pos.length / 3; pos.push(0, (s.top + s.bot) / 2, s.z); const a = (S.length - 1) * (N + 1); for (let i = 0; i < N; i++) idx.push(a + i, a + i + 1, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return new THREE.Mesh(g, m);
};
let winTex: THREE.CanvasTexture | null = null;
const windows = () => (winTex ??= canvasTex(3584, 200, (x, W, H) => {
  x.fillStyle = "#0a0e13"; x.fillRect(0, 0, W, H); const px = W / 18.4; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) { const a = (0.35 + i * 2.0) * px, w = 1.68 * px; const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ffe9c2"); g.addColorStop(0.35, "#ffd79a"); g.addColorStop(1, "#b9814a"); x.fillStyle = g; x.beginPath(); x.roundRect(a, 16, w, H - 32, 14); x.fill(); x.save(); x.clip();
    x.fillStyle = "#fff6df"; x.fillRect(a, 22, w, 8); // ceiling light strip
    for (const o of [0.2, 0.68]) { x.fillStyle = "#39465c"; x.beginPath(); x.roundRect(a + o * w, H * 0.46, w * 0.16, H, 10); x.fill(); // seat backs
      if (r() > 0.45) { x.fillStyle = "#241d1a"; const hx = a + (o + 0.21) * w, hy = H * 0.5; x.beginPath(); x.arc(hx, hy, 15, 0, 7); x.fill(); x.beginPath(); x.roundRect(hx - 26, hy + 14, 52, 120, 20); x.fill(); } }
    x.fillStyle = "rgba(10,14,19,0.85)"; x.fillRect(a + w / 2 - 3, 0, 6, H); x.restore(); }
}));
const dressCar = (car: THREE.Group, cab: boolean, panto: boolean) => {
  car.children.forEach((c) => (c.visible = false));
  const white = M("#dfe4ea", 0.38, 0.12), navy = M("#1c3f86", 0.42, 0.1), dark = M("#15191f", 0.75), glass = new THREE.MeshStandardMaterial({ color: "#0a0f15", roughness: 0.08, metalness: 0.7, side: THREE.DoubleSide }), roof = M("#7d858f", 0.7), g = new THREE.Group(); car.add(g);
  const st = (z: number, k: number, f = 0) => { const s = sect(k); return { z, hw: s.hw - f, top: s.top - f, bot: BOT + 0.12 * k + f, n: s.n }; };
  const S = [st(-CAR / 2, 0), st(CAR / 2, 0)]; if (cab) for (let i = 1; i <= 24; i++) S.push(st(CAR / 2 + NL * (i / 24), i / 24)); if (cab) for (let i = 1; i <= 5; i++) { const a = (i / 5) * Math.PI / 2; S.push(st(CAR / 2 + NL + 0.25 * Math.sin(a), 1, 0.25 * (1 - Math.cos(a)))); }
  g.add(loft(S, white, cab));
  const tex = windows();
  for (const sx of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 1.02), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.15, 1.12, 1.08) })); strip.rotation.y = sx * Math.PI / 2; strip.position.set(sx * (HW + 0.012), 2.42, cab ? -0.45 : 0); g.add(strip);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(CAR, 0.42), navy); line.rotation.y = sx * Math.PI / 2; line.position.set(sx * (HW + 0.006), 1.2, 0); g.add(line);
    for (const z of [-5.4, 4.6]) { // doors
      const d = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 2.32), M("#aab4bf", 0.45, 0.1)); d.rotation.y = sx * Math.PI / 2; d.position.set(sx * (HW + 0.02), 1.86, z); g.add(d);
      for (const o of [-0.36, 0.36]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.05), B("#ffd9a0", 1.05)); w.rotation.y = sx * Math.PI / 2; w.position.set(sx * (HW + 0.028), 2.32, z + o); g.add(w); }
      for (const o of [-0.73, 0, 0.73]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 2.32), dark); w.rotation.y = sx * Math.PI / 2; w.position.set(sx * (HW + 0.03), 1.86, z + o); g.add(w); }
    }
    for (const bz of [-CAR / 2 + 2.7, CAR / 2 - 2.7]) for (const wz of [-0.95, 0.95]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 28).rotateZ(Math.PI / 2), M("#8a9097", 0.35, 0.8)); w.position.set(sx * 0.76, 0.44, bz + wz); g.add(w); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.2, 16).rotateZ(Math.PI / 2), dark); h.position.copy(w.position).setX(sx * 0.86); g.add(h); }
  }
  for (const bz of [-CAR / 2 + 2.7, CAR / 2 - 2.7]) { box(g, 2.1, 0.28, 2.9, 0, 0.52, bz, dark); }
  box(g, 2.5, 0.42, CAR - 7.6, 0, 0.42, 0, dark); box(g, 2.0, 2.7, 1.0, 0, 2.0, -CAR / 2 - 0.4, dark);
  box(g, 1.7, 0.34, 4.6, 0, TOP + 0.08, 4.2, roof); box(g, 1.7, 0.28, 3.2, 0, TOP + 0.06, -5.4, roof);
  if (panto) { const a = M("#3b4149", 0.5, 0.4), bar = (p: THREE.Vector3, q: THREE.Vector3) => { const d = q.clone().sub(p), m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, d.length(), 8), a); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(m); };
    for (const sx of [-0.45, 0.45]) { bar(V3(sx, TOP + 0.1, 0.9), V3(sx * 0.7, TOP + 0.75, -0.5)); bar(V3(sx * 0.7, TOP + 0.75, -0.5), V3(sx * 0.5, TOP + 1.28, 0.7)); } bar(V3(-0.8, TOP + 1.29, 0.7), V3(0.8, TOP + 1.29, 0.7)); }
  if (cab) {
    const surf = (k: number, a: number) => { const s = sect(k), b = BOT + 0.12 * k, mid = (s.top + b) / 2, hh = (s.top - b) / 2; return V3(a * s.hw, mid + hh * Math.pow(1 - Math.pow(Math.abs(a), s.n), 1 / s.n), CAR / 2 + NL * k); };
    const patch = (k0: number, k1: number, w0: number, w1: number, lift: number, m: THREE.Material) => { const nu = 24, nv = 18, pos: number[] = [], idx: number[] = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = j / nv, k = lerp(k0, k1, u), a = ((i / nu) * 2 - 1) * lerp(w0, w1, u), e = 0.004, p = surf(k, a), n = surf(k + e, a).sub(p).cross(surf(k, a + e).sub(p)).normalize(); if (n.y < 0) n.negate(); p.addScaledVector(n, lift); pos.push(p.x, p.y, p.z); if (i < nu && j < nv) { const q = j * (nu + 1) + i; idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2); } }
      const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals(); const me = new THREE.Mesh(gg, m); g.add(me); };
    patch(0.24, 0.8, 0.84, 0.9, 0.014, glass); patch(0.86, 0.99, 0.94, 0.94, 0.01, navy);
    for (const a of [-0.32, 0.32]) { const p = surf(0.78, a), q = surf(0.5, a + 0.3), d = q.clone().sub(p), w = new THREE.Mesh(new THREE.BoxGeometry(0.03, d.length(), 0.03), dark); w.position.copy(p).addScaledVector(d, 0.5).add(V3(0, 0.05, 0.04)); w.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); g.add(w); }
    const zf = CAR / 2 + NL + 0.25; box(g, 1.7, 0.4, 0.05, 0, 1.3, zf, M("#0b0f14", 0.25, 0.4)); box(g, 0.5, 0.42, 0.3, 0, 0.84, zf, dark); box(g, 2.0, 0.42, 0.5, 0, 0.42, zf - 0.4, dark);
    for (const sx of [-1, 1]) { for (const [o, r] of [[0.62, 0.115], [0.36, 0.085]] as const) { const l = new THREE.Mesh(new THREE.CircleGeometry(r, 24), B("#fff6e4", 1.6)); l.position.set(sx * o, 1.3, zf + 0.03); g.add(l); }
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), glass); w.rotation.y = sx * Math.PI / 2; w.position.set(sx * (HW + 0.016), 2.45, CAR / 2 + 0.0); g.add(w); }
    const tl = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), B("#fff6e4", 1.5)); tl.position.copy(surf(0.12, 0)).add(V3(0, -0.02, 0.1)); g.add(tl);
  }
  g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = !(o.material instanceof THREE.MeshBasicMaterial); } });
};
const dress = (t: Train) => t.cars.forEach((c, i) => dressCar(c, i !== 1, i === 1));
const LAMPS = [V3(-0.55, 1.3, CAR / 2 + NL + 0.45), V3(0.55, 1.3, CAR / 2 + NL + 0.45), V3(0, 3.78, CAR / 2 + 0.55)];
const lampsOn = (t: Train, s: number) => t.headGlow.forEach((g, i) => { t.cars[0].updateMatrixWorld(true); g.position.copy(LAMPS[i]).applyMatrix4(t.cars[0].matrixWorld); const k = s * (i === 2 ? 0.7 : 1); g.scale.set(k, k, 1); });

// ---------------------------------------------------------------- signal extras
const dressSignal = (g: THREE.Group) => {
  g.children.forEach((c) => { if (c instanceof THREE.Mesh && c.geometry instanceof THREE.CylinderGeometry && c.geometry.parameters.openEnded) c.visible = false; });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.62), new THREE.MeshStandardMaterial({ roughness: 0.6, color: "#8a8c8a", map: canvasTex(100, 310, (x, W, H) => { x.fillStyle = "#f4f4f0"; x.fillRect(0, 0, W, H); x.fillStyle = "#d3202a"; x.fillRect(0, H * 0.36, W, H * 0.28); }) })); plate.position.set(0, 2.55, 0.13); g.add(plate);
  const no = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshStandardMaterial({ roughness: 0.6, color: "#8a8c8a", map: canvasTex(210, 130, (x, W, H) => { x.fillStyle = "#f4f4f0"; x.fillRect(0, 0, W, H); x.fillStyle = "#111"; x.font = `800 ${H * 0.72}px "Inter Display", Inter, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("N 1", W / 2, H * 0.54); }) })); no.position.set(0, 3.4, 0.13); g.add(no);
  const black = M("#0c0f13", 0.55), ring = M("#2c323a", 0.4, 0.4);
  for (const [x, y, r] of [[0, 5.3, 0.17], [0, 4.85, 0.17], [0, 4.35, 0.078], [-0.22, 4.0, 0.078], [0.22, 4.0, 0.078]] as const) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 10, 32), ring); t.position.set(x, y, 0.175); g.add(t);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.12, r * 1.7, 24, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#0c0f13", roughness: 0.55, side: THREE.DoubleSide })); h.position.set(x, y, 0.17 + r * 0.85); g.add(h); }
  box(g, 0.98, 0.05, 0.14, 0, 5.87, 0.1, black); box(g, 0.5, 0.7, 0.35, 0.0, 0.5, -0.25, M("#6a727b", 0.7)); for (let i = 0; i < 8; i++) box(g, 0.34, 0.03, 0.03, 0, 0.6 + i * 0.42, -0.14, ring);
};

// ---------------------------------------------------------------- signal box: relay control desk, dispatcher, phone
const DESK = { o: V3(0, 0.8, 0.52), up: V3(0, 0.46, 0.888).normalize() };
const deskBasis = () => { const n = V3(0, DESK.up.z, -DESK.up.y), r = V3(-1, 0, 0); return new THREE.Matrix4().makeBasis(r, DESK.up, n).setPosition(DESK.o); };
const BTN = V3(-0.13, 0.2, 0.012), LAMPX = Array.from({ length: 14 }, (_, i) => -0.02 + i * 0.062);
const dawnWin = () => canvasTex(1400, 700, (x, W, H) => {
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#15264c"); g.addColorStop(0.55, "#45608f"); g.addColorStop(0.8, "#b98f86"); g.addColorStop(1, "#3b3a48"); x.fillStyle = g; x.fillRect(0, 0, W, H);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (const [c, y, h] of [["#24344f", 0.74, 90], ["#121c2a", 0.86, 190]] as const) { x.fillStyle = c; x.fillRect(0, H * y, W, H); for (let i = 0; i < 60; i++) { const px = r() * W, ph = h * (0.5 + r() * 0.7); x.beginPath(); x.moveTo(px - ph * 0.2, H * y + 4); x.lineTo(px, H * y - ph); x.lineTo(px + ph * 0.2, H * y + 4); x.fill(); } }
  x.fillStyle = "#ffcf8a"; for (let i = 0; i < 9; i++) x.fillRect(r() * W, H * (0.8 + r() * 0.08), 6, 6);
});
const makeOffice = () => {
  const g = new THREE.Group(), wall = M("#58655f", 0.95), wood = M("#6b4f37", 0.6), steel = M("#8b949c", 0.45, 0.4);
  box(g, 6, 0.05, 5, 0, 0, 0.4, M("#3a342e", 0.9)); box(g, 6, 0.05, 5, 0, 2.7, 0.4, M("#6d746f", 0.95));
  // back wall (behind him): cabinet, clock, map
  box(g, 6, 2.7, 0.1, 0, 1.35, -1.75, wall); box(g, 6, 0.9, 0.04, 0, 0.45, -1.68, M("#3f4a45", 0.9)); box(g, 0.1, 2.7, 5, -2.9, 1.35, 0.4, wall); box(g, 0.1, 2.7, 5, 2.9, 1.35, 0.4, wall);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.2, 48), new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: "#ffffff", emissiveIntensity: 0.12, map: canvasTex(512, 512, (x, W) => { x.translate(W / 2, W / 2); x.fillStyle = "#f5f4ee"; x.beginPath(); x.arc(0, 0, 256, 0, 7); x.fill(); x.lineCap = "round"; for (let i = 0; i < 60; i++) { x.save(); x.rotate((i * Math.PI) / 30); x.fillStyle = "#14181d"; x.fillRect(-(i % 5 ? 4 : 9), -236, i % 5 ? 8 : 18, i % 5 ? 22 : 54); x.restore(); }
    const h = (a: number, l: number, w: number, c: string) => { x.save(); x.rotate(a); x.fillStyle = c; x.fillRect(-w / 2, -l, w, l + 40); x.restore(); }; h(((6 + 44 / 60) / 12) * Math.PI * 2, 130, 22, "#14181d"); h((44 / 60) * Math.PI * 2, 200, 15, "#14181d"); x.fillStyle = "#c8102e"; x.beginPath(); x.arc(0, 0, 14, 0, 7); x.fill(); }) })); clock.position.set(0.62, 2.02, -1.68); g.add(clock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 12, 48), M("#20252b", 0.4)); rim.position.copy(clock.position); g.add(rim);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.72), new THREE.MeshStandardMaterial({ roughness: 0.85, map: canvasTex(900, 590, (x, W, H) => { x.fillStyle = "#e6e0cf"; x.fillRect(0, 0, W, H); x.strokeStyle = "#b9c3a4"; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(250 + i * 8, 260, 40 + i * 36, 24 + i * 26, 0.3, 0, 7); x.stroke(); } x.strokeStyle = "#7fa9cf"; x.lineWidth = 12; x.beginPath(); x.moveTo(0, 420); x.bezierCurveTo(300, 330, 560, 520, W, 380); x.stroke(); x.strokeStyle = "#b02a25"; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 340); x.bezierCurveTo(260, 250, 600, 440, W, 300); x.stroke(); }) })); map.position.set(-0.75, 1.75, -1.69); g.add(map);
  box(g, 1.9, 0.95, 0.4, -1.0, 0.5, -1.45, M("#4d5a63", 0.6, 0.2)); for (let i = 0; i < 9; i++) box(g, 0.07, 0.32, 0.26, -1.7 + i * 0.085, 1.14, -1.45, M(["#2c5a8c", "#a33a2c", "#3f6b4a", "#c9a23a"][i % 4], 0.8));
  // window wall in front of him
  box(g, 6, 1.0, 0.1, 0, 0.5, 2.6, wall); box(g, 6, 0.5, 0.1, 0, 2.5, 2.6, wall); const win = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.3), new THREE.MeshBasicMaterial({ map: dawnWin(), color: new THREE.Color(0.75, 0.78, 0.85) })); win.rotation.y = Math.PI; win.position.set(0, 1.62, 2.62); g.add(win); for (let i = -2; i <= 2; i++) box(g, 0.07, 1.3, 0.08, i * 1.2, 1.62, 2.56, M("#d9dcd8", 0.6)); box(g, 6, 0.05, 0.25, 0, 0.99, 2.48, M("#d9dcd8", 0.6));
  // control desk
  box(g, 3.3, 0.78, 0.95, 0, 0.39, 1.02, M("#4a5651", 0.7)); const side = new THREE.Shape(); side.moveTo(0.5, 0.7); side.lineTo(0.5, 0.78); side.lineTo(1.42, 1.262); side.lineTo(1.5, 1.262); side.lineTo(1.5, 0.7); side.closePath();
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(side, { depth: 3.3, bevelEnabled: false }), M("#5c6a64", 0.6)); body.rotation.y = -Math.PI / 2; body.position.set(1.65, -0.012, 0); g.add(body);
  const top = new THREE.Group(); top.applyMatrix4(deskBasis()); g.add(top); const PW = 3.1, PH = 0.98, px = 1240, tx = (u: number) => (u + PW / 2) * px, ty = (v: number) => (PH - v) * px;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshStandardMaterial({ roughness: 0.55, map: canvasTex(PW * px, PH * px, (x, W, H) => {
    x.fillStyle = "#aebcae"; x.fillRect(0, 0, W, H); x.strokeStyle = "rgba(40,55,48,0.35)"; x.lineWidth = 3; for (let i = 0; i * 0.0422 < PW; i++) { x.beginPath(); x.moveTo(i * 0.0422 * px, 0); x.lineTo(i * 0.0422 * px, H); x.stroke(); } for (let i = 0; i * 0.0422 < PH; i++) { x.beginPath(); x.moveTo(0, i * 0.0422 * px); x.lineTo(W, i * 0.0422 * px); x.stroke(); }
    x.strokeStyle = "#1b211e"; x.lineWidth = 34; x.lineJoin = "round"; const L = (p: number[][]) => { x.beginPath(); p.forEach(([u, v], i) => (i ? x.lineTo(tx(u), ty(v)) : x.moveTo(tx(u), ty(v)))); x.stroke(); };
    L([[-1.5, 0.42], [1.5, 0.42]]); L([[-1.25, 0.42], [-1.13, 0.54], [-0.45, 0.54], [-0.33, 0.42]]); L([[0.92, 0.42], [1.02, 0.54], [1.5, 0.54]]);
    x.fillStyle = "#15201b"; x.textAlign = "center"; x.font = `800 ${0.062 * px}px "Inter Display", Inter, sans-serif`; x.fillText("BAD AIBLING", tx(-0.79), ty(0.63)); x.fillText("KOLBERMOOR", tx(1.24), ty(0.63)); x.font = `700 ${0.034 * px}px "Inter Display", Inter, sans-serif`; x.fillText("STRECKE", tx(0.4), ty(0.49));
    x.fillStyle = "#e9ede6"; x.beginPath(); x.roundRect(tx(-0.13 - 0.1), ty(0.335), 0.2 * px, 0.235 * px, 16); x.fill(); x.strokeStyle = "#b3202a"; x.lineWidth = 8; x.stroke(); x.fillStyle = "#15201b"; x.font = `850 ${0.024 * px}px "Inter Display", Inter, sans-serif`; x.fillText("ERSATZSIGNAL", tx(-0.13), ty(0.292)); x.font = `700 ${0.022 * px}px "Inter Display", Inter, sans-serif`; x.fillText("Zs 1", tx(-0.13), ty(0.118));
  }) })); face.position.set(0, PH / 2, 0); top.add(face);
  const btn = (u: number, v: number, c: string, r = 0.011) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, 0.016, 20).rotateX(Math.PI / 2), M(c, 0.35)); b.position.set(u, v, 0.008); top.add(b); return b; };
  for (let i = 0; i < 30; i++) { if (i > 10 && i < 16) continue; btn(-1.4 + i * 0.0965, 0.13, i % 6 === 0 ? "#b3202a" : "#d9dfe2"); btn(-1.4 + i * 0.0965, 0.8, i % 4 === 0 ? "#2f6cb5" : "#e2e4df", 0.009); }
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.03, 32).rotateX(Math.PI / 2), M("#f3f4f1", 0.3)); main.position.copy(BTN); top.add(main); const mr = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 12, 40), M("#20252b", 0.4, 0.5)); mr.position.set(BTN.x, BTN.y, 0.004); top.add(mr);
  const halo = glow("#eaf2ff", 0.2, 0.8); halo.position.set(BTN.x, BTN.y, 0.03); top.add(halo);
  const lamps = LAMPX.map((u) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.019), B("#ff0d06", 1.5)); l.position.set(u, 0.42, 0.003); top.add(l); return l; }); // occupied section: red
  const yel = Array.from({ length: 6 }, (_, i) => { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.014), B("#ffd257", 1.3)); l.position.set(-1.02 + i * 0.09, 0.54, 0.003); top.add(l); return l; });
  const sl = new THREE.Mesh(new THREE.CircleGeometry(0.014, 20), B("#ff2a18", 1.8)); sl.position.set(-0.2, 0.37, 0.004); top.add(sl); const sg = glow("#ff2a18", 0.16, 0.8); sg.position.set(-0.2, 0.37, 0.02); top.add(sg); const zl = [[-0.262, 0.378], [-0.274, 0.358], [-0.25, 0.358]].map(([a, b]) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.006, 14), B("#30363c")); l.position.set(a, b, 0.004); top.add(l); return l; });
  // things on the desk edge
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 24), M("#a83a2c", 0.4)); mug.position.set(0.75, 1.32, 1.46); g.add(mug); box(g, 0.3, 0.12, 0.22, -0.85, 1.33, 1.45, M("#22272d", 0.5)); const hs = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.2, 8, 16).rotateZ(Math.PI / 2), M("#15181c", 0.35)); hs.position.set(-0.85, 1.41, 1.42); g.add(hs);
  // desk lamp
  const lp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.13, 32, 1, true), new THREE.MeshStandardMaterial({ color: "#2f6b56", roughness: 0.4, side: THREE.DoubleSide })); lp.position.set(1.05, 1.78, 1.2); g.add(lp); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.55, 10), steel); rod.position.set(1.05, 1.52, 1.45); rod.rotation.x = -0.5; g.add(rod); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), B("#ffe2b0", 1.6)); bulb.position.set(1.05, 1.74, 1.2); g.add(bulb);
  // chair + man
  const chair = box(g, 0.5, 0.6, 0.08, 0, 0.86, -0.27, M("#39424c", 0.8)); box(g, 0.52, 0.08, 0.5, 0, 0.5, -0.02, M("#23282e", 0.8));
  const man = figure({ coat: "#5f7f9e", legs: "#22262c", hair: "#3b2a1e" }); man.g.position.set(0, -0.36, 0); g.add(man.g); man.legL.rotation.x = man.legR.rotation.x = -1.5;
  const tie = box(man.g, 0.05, 0.22, 0.012, 0, 1.3, 0.136, M("#8c1f2b", 0.6)); tie.rotation.x = -0.1;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.16, 20), M("#d9a98a", 0.75)); neck.position.y = 1.5; man.g.add(neck);
  const eyes = man.head.children.filter((c) => c instanceof THREE.Mesh && Math.abs(c.position.y - 0.012) < 1e-6), brows = man.head.children.filter((c) => Math.abs(c.position.y - 0.056) < 1e-6), mouth = man.head.children.find((c) => Math.abs(c.position.y + 0.072) < 1e-6)!;
  // phone with a generic puzzle game
  const phone = new THREE.Group(), cv = document.createElement("canvas"); cv.width = 540; cv.height = 1080; const pt = new THREE.CanvasTexture(cv); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
  phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.19, 0.01), M("#101317", 0.3, 0.5))); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.18), new THREE.MeshBasicMaterial({ map: pt })); scr.position.z = 0.0056; phone.add(scr); g.add(phone);
  const drawGame = (t: number) => { const x = cv.getContext("2d")!, gr = x.createLinearGradient(0, 0, 0, 1080); gr.addColorStop(0, "#5a2bd0"); gr.addColorStop(1, "#1b1f7a"); x.fillStyle = gr; x.fillRect(0, 0, 540, 1080);
    x.fillStyle = "#fff"; x.textAlign = "center"; x.font = '900 64px "Inter Display", Inter, sans-serif'; x.fillText(`${(12400 + Math.floor(t * 6) * 150).toLocaleString("de-DE")}`, 270, 116); x.fillStyle = "rgba(255,255,255,0.25)"; x.beginPath(); x.roundRect(60, 150, 420, 26, 13); x.fill(); x.fillStyle = "#ffd23f"; x.beginPath(); x.roundRect(60, 150, 420 * (0.35 + 0.5 * ((t * 0.21) % 1)), 26, 13); x.fill();
    const C = ["#ff4d6d", "#ffd23f", "#3fe0a0", "#45b6ff", "#ff8c42", "#d36bff"], step = Math.floor(t * 2.4), fr = t * 2.4 - step; for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { const n = (r * 7 + c * 13 + ((r + c * 3 + step) % 5 === 0 ? step * 3 : 0)) % 6, drop = (c + step) % 6 === 2 ? (1 - Math.min(1, fr * 2)) * -100 : 0, X = 65 + c * 82, Y = 280 + r * 92 + drop; x.fillStyle = "rgba(0,0,0,0.25)"; x.beginPath(); x.roundRect(X - 37, 280 + r * 92 - 41, 74, 82, 14); x.fill();
      x.fillStyle = C[n]; x.beginPath(); if (n % 3 === 0) x.arc(X, Y, 28, 0, 7); else if (n % 3 === 1) { x.moveTo(X, Y - 33); x.lineTo(X + 30, Y); x.lineTo(X, Y + 33); x.lineTo(X - 30, Y); } else x.roundRect(X - 26, Y - 26, 52, 52, 12); x.fill(); x.fillStyle = "rgba(255,255,255,0.55)"; x.beginPath(); x.arc(X - 9, Y - 11, 7, 0, 7); x.fill(); } pt.needsUpdate = true; };
  // free hand for the button close-up
  const hand = new THREE.Group(), sk = M("#d9a98a", 0.7), cap = (r: number, l: number, p: THREE.Vector3, d: THREE.Vector3) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 16), sk); m.position.copy(p).addScaledVector(d, l / 2); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); hand.add(m); };
  { const d = V3(0, 0.55, -0.83).normalize(); cap(0.0105, 0.055, V3(0, -0.052, 0.078), d); cap(0.0115, 0.045, V3(0, -0.095, 0.1), V3(0, 0.86, -0.5).normalize()); for (const [i, o] of [[1, 0.024], [2, 0.047], [3, 0.068]] as const) { cap(0.0115, 0.032, V3(o, -0.098 - i * 0.004, 0.1), V3(0, 0.9, -0.42).normalize()); cap(0.011, 0.028, V3(o, -0.066 - i * 0.004, 0.084), V3(0, -0.55, -0.83).normalize()); } cap(0.012, 0.045, V3(-0.018, -0.13, 0.09), V3(0.35, 0.8, -0.35).normalize());
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 18).scale(1.0, 1.15, 0.5), sk); palm.position.set(0.032, -0.142, 0.108); palm.rotation.x = -0.45; hand.add(palm); const sl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.06, 0.4, 24), M("#5f7f9e", 0.85)); sl2.position.set(0.036, -0.37, 0.215); sl2.rotation.x = -0.46; hand.add(sl2); const cu = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.035, 24), M("#eef0ec", 0.8)); cu.position.set(0.035, -0.195, 0.132); cu.rotation.x = -0.46; hand.add(cu); }
  top.add(hand);
  g.traverse((o) => { if (o instanceof THREE.Mesh && !(o.material instanceof THREE.MeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; } });
  const key = new THREE.SpotLight("#ffd9a6", 7, 6, 1.1, 0.9, 1.3); key.position.set(1.05, 1.72, 1.15); key.target.position.set(-0.05, 0.95, 0.35); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; g.add(key, key.target);
  const cold = new THREE.PointLight("#8fb0f2", 4.2, 7, 1.3); cold.position.set(-1.0, 1.9, 2.1); const amb = new THREE.HemisphereLight("#a9bbdc", "#4a443e", 1.5), ph = new THREE.PointLight("#a77bff", 0.55, 1.4, 1.6), red = new THREE.PointLight("#ff2a18", 0, 2.2, 1.5); red.position.set(-0.4, 1.35, 0.85); const rim2 = new THREE.PointLight("#ffb877", 2.2, 4, 1.4); rim2.position.set(-1.1, 2.1, -1.0); g.add(cold, amb, ph, red, rim2);
  return { g, chair, man, eyes, brows, mouth, phone, drawGame, hand, main, halo, lamps, yel, sl, sg, zl, top, ph, red, amb, key };
};
const aim = (arm: THREE.Group, target: THREE.Vector3, stretch = true) => { const d = target.clone().sub(arm.position), l = d.length(); arm.quaternion.setFromUnitVectors(V3(0, -1, 0), d.normalize()); arm.scale.set(1, stretch ? l / 0.58 : 1, 1); };

// ---------------------------------------------------------------- driver's cab (seen from behind the driver)
const makeCab = () => {
  const g = new THREE.Group(), d = M("#4a5560", 0.8), dd = M("#2b333c", 0.7); // +z forward
  box(g, 2.7, 0.75, 0.7, 0, 0.55, 1.35, d); box(g, 2.8, 0.08, 3.6, 0, -0.1, -0.2, dd); box(g, 2.7, 0.9, 0.08, 0, 0.2, 1.05, dd); box(g, 2.7, 0.06, 0.5, 0, 0.95, 1.15, dd); for (const sx of [-1, 1]) { const p = box(g, 0.13, 1.6, 0.13, sx * 1.12, 1.75, 1.55, dd); p.rotation.x = -0.22; box(g, 0.16, 2.6, 1.6, sx * 1.36, 1.2, 0.6, d); } box(g, 2.8, 0.4, 0.5, 0, 2.62, 1.3, dd); box(g, 2.8, 0.1, 2.4, 0, 2.7, 0.2, d);
  const scr = (x: number, w: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => { const q = new THREE.Group(); q.position.set(x, 1.12, 1.02); q.rotation.x = 0.42; g.add(q); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.62), new THREE.MeshBasicMaterial({ map: canvasTex(640, 397, draw) })); m.rotation.y = Math.PI; m.position.z = -0.002; q.add(m); box(q, w + 0.05, w * 0.62 + 0.05, 0.03, 0, 0, 0.016, dd); };
  scr(0.36, 0.46, (x, W, H) => { x.fillStyle = "#06110c"; x.fillRect(0, 0, W, H); x.strokeStyle = "#dfe7ef"; x.lineWidth = 9; x.beginPath(); x.arc(W / 2, H * 0.58, 140, Math.PI * 0.8, Math.PI * 2.2); x.stroke(); x.strokeStyle = "#ffb547"; x.lineWidth = 14; x.beginPath(); x.moveTo(W / 2, H * 0.58); x.lineTo(W / 2 + 60, H * 0.28); x.stroke(); x.fillStyle = "#fff"; x.font = '800 70px "Inter Display", Inter, sans-serif'; x.textAlign = "center"; x.fillText("98", W / 2, H * 0.82); });
  scr(-0.36, 0.5, (x, W, H) => { x.fillStyle = "#07121b"; x.fillRect(0, 0, W, H); x.fillStyle = "#7f93a8"; x.font = '700 50px "Inter Display", Inter, sans-serif'; x.textAlign = "center"; x.fillText("ZUGFUNK", W / 2, 80); x.fillStyle = "#e9eef4"; x.font = '850 74px "Inter Display", Inter, sans-serif'; x.fillText("kein Ruf", W / 2, 220); x.fillStyle = "#35506a"; x.fillRect(60, 300, W - 120, 10); });
  const man = figure({ coat: "#33495f", legs: "#22262c", hair: "#5a5148" }); man.g.position.set(0.2, -0.36 + 0.24, 0.3); g.add(man.g); aim(man.armR, V3(0.3, 1.05, 0.55)); aim(man.armL, V3(-0.3, 1.05, 0.55)); man.legL.rotation.x = man.legR.rotation.x = -1.5; box(g, 0.6, 0.95, 0.1, 0.2, 0.86, 0.0, dd);
  const l = new THREE.PointLight("#cfe0ff", 1.6, 4, 1.2); l.position.set(0, 1.6, 1.0); const l2 = new THREE.PointLight("#a9c2ff", 2.6, 5, 1.2); l2.position.set(-0.6, 2.2, -0.9); g.add(l, l2); return { g, man };
};
const blueHour = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: `varying vec3 vP; float n(vec2 p){ return sin(p.x*3.1+sin(p.y*2.3))*sin(p.y*4.7+sin(p.x*1.7)); }
    void main(){ float y = max(vP.y, 0.0); vec3 top = vec3(0.035,0.075,0.2), mid = vec3(0.13,0.22,0.42), hor = vec3(0.42,0.42,0.52); vec3 c = mix(hor, mid, smoothstep(0.0, 0.2, y)); c = mix(c, top, smoothstep(0.15, 0.75, y));
      float e = max(dot(normalize(vec3(vP.x,0.0,vP.z)), normalize(vec3(1.0,0.0,-0.35))), 0.0); c += vec3(0.85,0.36,0.14) * (0.25 + 0.75 * pow(e, 2.0)) * exp(-y*11.0) * 0.75;
      float cl = smoothstep(0.1, 0.9, n(vec2(atan(vP.z, vP.x) * 2.6, y * 16.0)) * 0.5 + 0.5) * smoothstep(0.03, 0.12, y) * (1.0 - smoothstep(0.25, 0.5, y)); c = mix(c, vec3(0.34,0.3,0.4), cl * 0.32); gl_FragColor = vec4(c, 1.0); }` });

const pine = () => { const L = [[0, 1.0, 0.42], [0.2, 0.8, 0.4], [0.42, 0.58, 0.36], [0.66, 0.36, 0.34]].map(([y, w, h], i) => { const g = new THREE.ConeGeometry(w, h, 11, 1, true); g.translate(0, y + h / 2, 0); g.rotateY(i * 0.7); const p = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) if (p.getY(k) < y + 0.01) { const f = k % 2 ? 0.8 : 1.12; p.setXYZ(k, p.getX(k) * f, p.getY(k) - (k % 2 ? 0 : 0.03), p.getZ(k) * f); } g.computeVertexNormals(); return g; }); return mergeGeometries(L); };
const dressLand = (g: THREE.Group) => {
  let terr: THREE.Mesh | null = null;
  g.children.forEach((c) => { if (c instanceof THREE.InstancedMesh && (c.geometry as THREE.BufferGeometry).type === "ConeGeometry") { c.geometry = pine(); (c.material as THREE.MeshStandardMaterial).color.setRGB(1.5, 2.1, 1.65); } else if (c instanceof THREE.Mesh && c.geometry instanceof THREE.PlaneGeometry) { terr = c; (c.material as THREE.MeshStandardMaterial).color.set("#e2e3b8"); } else if (c instanceof THREE.Mesh && (c.material as THREE.MeshStandardMaterial).metalness === 0.6) c.visible = false; });
  const P = terr!.geometry.attributes.position as THREE.BufferAttribute, NX = 221, NZ = 151, x0 = -2600, z0 = -1450, dx = 5200 / 220, dz = 3400 / 150, H = (x: number, z: number) => { const a = THREE.MathUtils.clamp((x - x0) / dx, 0, NX - 1.01), b = THREE.MathUtils.clamp((z - z0) / dz, 0, NZ - 1.01), i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, y = (p: number, q: number) => P.getY(q * NX + p); return u + w < 1 ? y(i, j) + u * (y(i + 1, j) - y(i, j)) + w * (y(i, j + 1) - y(i, j)) : y(i + 1, j + 1) + (1 - u) * (y(i, j + 1) - y(i + 1, j + 1)) + (1 - w) * (y(i + 1, j) - y(i + 1, j + 1)); };
  { const S = Array.from({ length: 500 }, (_, i) => trackAt(i / 499)); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i); let m = 1e9; for (const p of S) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); if (m < 40 * 40) P.setY(i, Math.min(P.getY(i), -0.7)); } P.needsUpdate = true; terr!.geometry.computeVertexNormals(); } // the coarse ground must not cover the rails
  let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const blade = mergeGeometries(Array.from({ length: 9 }, (_, i) => { const c = new THREE.ConeGeometry(0.035, 0.55 + (i % 3) * 0.2, 3, 1, true); c.translate(0, 0.3, 0); c.rotateX(((i * 37) % 11) / 11 - 0.5); c.rotateZ(((i * 53) % 13) / 13 - 0.5); c.translate(((i % 3) - 1) * 0.16, 0, (Math.floor(i / 3) - 1) * 0.16); return c; }));
  g.children.forEach((c) => { if (!(c instanceof THREE.InstancedMesh) || c.count !== 5200) return; const cone = (c.material as THREE.MeshStandardMaterial).color.r > 1, mm = new THREE.Matrix4(); // put the old trees on the adjusted ground
    for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, mm); mm.elements[13] = H(mm.elements[12], mm.elements[14]) + (cone ? 1.5 : -0.4); c.setMatrixAt(i, mm); } c.instanceMatrix.needsUpdate = true; });
  const F = 2600, pg = pine(), forest = new THREE.InstancedMesh(pg, M("#ffffff", 0.95), F), fm = new THREE.Matrix4(), fc = new THREE.Color(); // the wood inside the curve that hides the other train
  for (let i = 0; i < F; i++) { const p = trackAt(0.37 + r() * 0.26, -(12 + 105 * Math.pow(r(), 0.8))), h = 11 + r() * 11, w = 2.3 + r() * 1.7; fm.compose(V3(p.x, H(p.x, p.z) - 0.3, p.z), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), r() * 6.3), V3(w, h, w)); forest.setMatrixAt(i, fm); fc.setHSL(0.36 + r() * 0.07, 0.24, 0.12 + r() * 0.1); forest.setColorAt(i, fc); }
  g.add(forest);
  const N = 11000, grass = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, side: THREE.DoubleSide }), N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), Y = V3(0, 1, 0);
  for (let i = 0; i < N; i++) { const u = i % 4 === 0 ? 0.118 + r() * 0.022 : 0.34 + r() * 0.38, sd = (r() < 0.5 ? -1 : 1) * (4.0 + 26 * r() * r()), p = trackAt(u, sd), k = 0.7 + r() * 0.9; q.setFromAxisAngle(Y, r() * 6.3); m.compose(V3(p.x, H(p.x, p.z) - 0.05, p.z), q, V3(k, k * (0.6 + r() * 0.7), k)); grass.setMatrixAt(i, m); col.setHSL(0.1 + r() * 0.08, 0.28 + r() * 0.15, 0.16 + r() * 0.14); grass.setColorAt(i, col); }
  g.add(grass);
  for (const sx of [-1, 1]) { const pos: number[] = [], idx: number[] = [], n = 700; for (let i = 0; i <= n; i++) { const a = trackAt(i / n, sx * 2.55, 0.125), b = trackAt(i / n, sx * 4.1, -0.72); pos.push(a.x, a.y, a.z, b.x, b.y, b.z); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); g.add(new THREE.Mesh(bg, new THREE.MeshStandardMaterial({ color: "#5a5651", roughness: 0.95, side: THREE.DoubleSide }))); }
};

const Inner: React.FC<{ shot: BShot; t: number; d: number; cue?: number }> = ({ shot, t, d, cue = 0 }) => {
  const { scene, camera, gl } = useThree(); const advance = useThree((s) => s.advance); const f = useCurrentFrame(), { fps } = useVideoConfig(), gt = f / fps;
  const W = useMemo(() => {
    const out = makeOutdoor(), a = makeTrain(), b = makeTrain(), sig = makeSignal(), off = makeOffice(), cab = makeCab(); dress(a); dress(b); dressSignal(sig.group); (out.sky as THREE.Mesh).material = blueHour();
    out.group.traverse((o) => { if (o instanceof THREE.Mesh && o !== out.sky) { o.receiveShadow = true; o.castShadow = o instanceof THREE.InstancedMesh || o.geometry instanceof THREE.BoxGeometry; } });
    dressLand(out.group); a.head.intensity = b.head.intensity = 330;
    const sp = trackAt(SIG, 2.75, 0); sig.group.position.copy(sp); sig.group.lookAt(sp.clone().addScaledVector(tangentAt(SIG), -10).setY(sp.y));
    const hemi = new THREE.HemisphereLight("#8fabde", "#2b2f33", 1.55), key = new THREE.DirectionalLight("#ffc9a2", 2.3); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.06; const sc = key.shadow.camera; sc.left = sc.bottom = -60; sc.right = sc.top = 60; sc.near = 1; sc.far = 400;
    const rl = new THREE.PointLight("#ff2a18", 0, 14, 1.4), wl = new THREE.PointLight("#eaf2ff", 0, 14, 1.4); out.group.add(a.group, b.group, a.target, b.target, sig.group, hemi, key, key.target, cab.g, rl, wl); off.g.position.set(0, -2000, 0); const root = new THREE.Group(); root.add(out.group, off.g); const mid = trackAt(0.5), masts = out.group.children.filter((c) => c instanceof THREE.Mesh && c.geometry instanceof THREE.BoxGeometry && (c.geometry.parameters.height === 7.2 || c.geometry.parameters.depth === 3.4) && Math.hypot(c.position.x - mid.x, c.position.z - mid.z) < 60);
    return { root, out, a, b, sig, off, cab, key, rl, wl, hemi, masts };
  }, []);
  const fx = useMemo(() => ({ bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.95, luminanceThreshold: 0.85, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7, levels: 7 }), tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }) }), []);
  useEffect(() => { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W, gl]);
  const cam = camera as THREE.PerspectiveCamera, k = Math.min(1, t / Math.max(0.01, d)), O = W.off, room = ["hook", "tech", "man", "press", "err"].includes(shot);
  W.out.group.visible = !room; O.g.visible = room; W.cab.g.visible = shot === "deaf"; W.a.cars[0].visible = shot !== "deaf"; scene.background = new THREE.Color("#0a0f18");
  scene.fog = room ? null : new THREE.FogExp2("#3d4a66", shot === "rush" || shot === "hit" ? 0.0042 : shot === "deaf" ? 0.0034 : shot === "curve" ? 0.0011 : 0.0024);
  const look = (p: THREE.Vector3, q: THREE.Vector3, fov: number, sway = 0) => { cam.up.set(0, 1, 0); cam.position.copy(p).add(V3(Math.sin(gt * 2.1) * sway, Math.sin(gt * 2.9 + 1) * sway, 0)); cam.fov = fov; cam.lookAt(q); };
  const keyAt = (p: THREE.Vector3, dir: THREE.Vector3) => { W.key.target.position.copy(p); W.key.position.copy(p).addScaledVector(dir.normalize(), 150); };
  const zs = (on: boolean) => { W.sig.zs.forEach((s) => { s.visible = on; s.scale.set(0.62, 0.62, 1); }); W.sig.zsLamps.forEach((l) => (l.material as THREE.MeshBasicMaterial).color.set(on ? "#ffffff" : "#3a4047")); W.wl.intensity = on ? 1.1 : 0; };
  zs(false); W.rl.intensity = 1.1; (W.sig.redLamp.material as THREE.MeshBasicMaterial).color.setRGB(0.72, 0.0, 0.0); W.sig.red.material.color.set("#ff0603"); W.sig.red.scale.set(1.25, 1.25, 1); { const q = V3(0, 5.3, 0.6).applyMatrix4(W.sig.group.matrixWorld); W.sig.group.updateMatrixWorld(true); W.rl.position.copy(q); W.wl.position.copy(V3(0, 4.1, 0.6).applyMatrix4(W.sig.group.matrixWorld)); }
  const sgn = (y: number, x = 0, z = 0) => V3(x, y, z).applyMatrix4(W.sig.group.matrixWorld);
  W.masts.forEach((m) => (m.visible = shot !== "hit")); // no mast may cross the picture in the decisive second
  W.hemi.intensity = 2.3; W.a.head.intensity = W.b.head.intensity = shot === "rush" ? 130 : 330; W.a.place(0.02, 1); W.b.place(0.98, -1); let ga = 1.7, gb = 1.7; const trainKey = (u: number) => keyAt(trackAt(u, 0, 2), V3(0.35, 0.75, 0.75));
  if (room) {
    const { man } = O, P = V3(0.0, 1.3, 0.36), hold = shot !== "press" && shot !== "err"; O.drawGame(gt); O.hand.visible = shot === "press"; man.g.visible = shot !== "press" && shot !== "tech"; O.phone.visible = shot !== "press" && shot !== "tech";
    O.lamps.forEach((l, i) => (l.material as THREE.MeshBasicMaterial).color.set("#ff0d06").multiplyScalar(shot === "tech" ? (Math.sin(gt * 9) > -0.2 ? 1.9 : 0.5) : 1.6 * (i % 7 === 3 ? 0.9 : 1))); O.halo.visible = false; O.main.position.z = BTN.z; O.red.intensity = 0; O.zl.forEach((l) => (l.material as THREE.MeshBasicMaterial).color.set("#4a5258")); O.ph.intensity = shot === "hook" || shot === "man" ? 0.32 + 0.05 * Math.sin(gt * 11) : 0.08; O.amb.intensity = 1.5; O.chair.visible = shot !== "hook";
    const F = (v: THREE.Vector3) => v.clone().add(V3(0, 0.36, 0)); // office -> figure space
    const setPhone = (p: THREE.Vector3, to: THREE.Vector3) => { const n = to.clone().sub(p).normalize(), r = V3(-1, 0, 0), u = n.clone().cross(r).normalize(); O.phone.matrixAutoUpdate = true; O.phone.position.copy(p); O.phone.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, u, n)); O.ph.position.copy(p).addScaledVector(n, 0.12); };
    const hp = V3(0, 1.27, 0.1), pp = shot === "err" ? V3(0.16, 0.86, 0.42) : V3(0.0, 0.985 + Math.sin(gt * 3) * 0.002, 0.36); void P; setPhone(pp, hp);
    man.head.rotation.set(0.42, 0, 0); man.head.position.y = 1.62; O.eyes.forEach((e) => e.scale.set(1, 1, 1)); O.mouth.scale.set(1, 1, 1); O.brows.forEach((b) => (b.position.y = 0.056));
    if (hold) { const tap = Math.max(0, Math.sin(gt * 8)) * 0.012; aim(man.armL, F(pp.clone().add(V3(-0.06, -0.05, 0.0)))); aim(man.armR, F(pp.clone().add(V3(0.055, -0.03 + tap, -0.012)))); }
    const bw = V3(BTN.x, BTN.y, BTN.z).applyMatrix4(O.top.matrixWorld).add(V3(0, 0, 0)); O.g.updateMatrixWorld(true); const wp = (v: THREE.Vector3) => v.clone().add(O.g.position), T = (u: number, v: number, z = 0) => V3(u, v, z).applyMatrix4(O.top.matrixWorld);
    if (shot === "hook") look(wp(V3(lerp(-0.3, -0.24, ease(k)), lerp(1.46, 1.37, ease(k)), lerp(-0.3, -0.12, ease(k)))), wp(V3(lerp(0.0, -0.005, k), lerp(1.02, 0.99, k), 0.37)), lerp(50, 42, k), 0.003);
    else if (shot === "tech") look(T(lerp(-0.42, 0.18, ease(k)), lerp(-0.22, -0.12, k), lerp(0.98, 0.8, k)), T(lerp(-0.3, 0.3, ease(k)), 0.42, 0), 54, 0.003);
    else if (shot === "man") { const up = ease((t - 0.9) / 0.45); man.head.rotation.set(lerp(0.36, 0.05, up), lerp(0, -0.28, up), 0); O.mouth.scale.set(1.25, 0.4, 1); look(wp(V3(lerp(-0.2, -0.13, k), lerp(1.44, 1.38, k), lerp(1.3, 1.02, ease(k)))), wp(V3(0, 1.17, 0.05)), 40, 0.003); }
    else if (shot === "press") { const a = ease((t - 0.15) / 0.75), dn = ease((t - cue + 0.12) / 0.12), on = t > cue; O.hand.position.set(BTN.x + lerp(0.12, 0, a), BTN.y + lerp(-0.24, 0, a), lerp(0.16, 0.052, a) - 0.012 * dn); O.main.position.z = BTN.z - 0.012 * dn; O.halo.visible = on; O.zl.forEach((l) => (l.material as THREE.MeshBasicMaterial).color.set(on ? "#ffffff" : "#4a5258").multiplyScalar(on ? 1.6 : 1));
      look(T(lerp(-0.34, -0.29, k), lerp(-0.06, 0.0, k), lerp(0.7, 0.58, ease(k))), T(BTN.x + 0.015, BTN.y - 0.03, 0), lerp(40, 36, ease(k)), 0.002); void bw; }
    else { const w = ease((t - 0.18) / 0.22); man.head.rotation.set(lerp(0.4, -0.04, w), Math.sin(gt * 13) * 0.03 * w, 0); man.head.position.y = 1.62 + 0.03 * w; O.eyes.forEach((e) => e.scale.set(1 + 0.5 * w, 1 + 0.65 * w, 1.1)); O.mouth.scale.set(1 + 0.35 * w, 1 + 1.1 * w, 1.1); O.brows.forEach((b) => (b.position.y = 0.056 + 0.022 * w)); O.red.intensity = 1.6 * w * (0.6 + 0.4 * Math.sin(gt * 12)); O.amb.intensity = 1.15;
      const hd = V3(0, 1.62 + 0.02, 0.02); aim(man.armR, hd.clone().add(V3(0.17, lerp(-0.45, 0.02, w), lerp(0.3, 0.05, w)))); aim(man.armL, hd.clone().add(V3(-0.17, lerp(-0.45, 0.02, w), lerp(0.3, 0.05, w)))); look(wp(V3(lerp(0.1, 0.04, k), lerp(1.4, 1.33, k), lerp(1.12, 0.72, ease(k * 1.5)))), wp(V3(0, 1.25, 0.03)), 40, 0.004); }
  } else switch (shot) {
    case "rush": { const dist = lerp(120, 5, Math.pow(k, 0.92)), u0 = 0.45; W.a.place(u0 - m2u(dist), 1); trainKey(u0 - m2u(dist)); ga = lerp(4.6, 2.2, k); const p = trackAt(u0, 0.55, 1.05), q = trackAt(u0 - m2u(30), 0, 2.3); look(p, q, 46, 0.03 + 0.05 * k * k); break; }
    case "date": { const u = 0.36 + SPEED * t * 0.8; W.a.place(u, 1); trainKey(u - m2u(12)); ga = 2.0; const p = trackAt(u + m2u(lerp(30, 24, k)), lerp(17, 14, k), lerp(8.5, 6.5, k)), q = trackAt(u - m2u(9), 0, 2.4); look(p, q, 42, 0.05); break; }
    case "red": case "why": case "lamps": {
      const why = shot === "why", lm = shot === "lamps"; W.a.place(SIG - m2u(16), 1); ga = 1.4; keyAt(sgn(4), V3(-0.8, 0.5, 0.5)); zs(why || (lm && t > cue)); const h = lm ? 4.62 : why ? 4.4 : 4.55;
      const fz = why ? lerp(9.5, 5.6, ease(k)) : lm ? lerp(5.7, 4.9, ease(k)) : lerp(6.6, 4.7, ease(k)); look(sgn(lerp(2.6, 3.4, k) + (lm ? 0.6 : 0), lm ? lerp(-0.7, -0.35, k) : lerp(-1.3, -0.8, k), fz), sgn(h), lm ? 46 : 46, 0.012); break; }
    case "darf": { zs(true); W.a.place(SIG - m2u(9), 1); trainKey(SIG - m2u(16)); ga = 1.5; look(trackAt(SIG - m2u(lerp(20, 17, k)), lerp(7.0, 6.3, k), lerp(1.5, 1.8, k)), trackAt(SIG - m2u(3.5), 1.5, 3.6), lerp(50, 44, ease(k)), 0.02); break; }
    case "go": { zs(true); const s = 1.2 * t + 4.4 * t * t; W.a.place(SIG - m2u(7) + m2u(s), 1); trainKey(SIG); ga = 1.7; look(trackAt(SIG + m2u(17), 5.4, lerp(1.5, 1.9, k)), trackAt(SIG - m2u(2), 0.9, 3.3), 50, 0.025); break; }
    case "other": { const u = 0.7 - SPEED * t; W.b.place(u, -1); trainKey(u + m2u(14)); gb = 2.2; look(trackAt(0.7 - SPEED * 1.75, 5.2, lerp(1.2, 1.7, k)), trackAt(u + m2u(4), 0, lerp(2.3, 2.6, k)), lerp(38, 56, ease(k)), 0.03); break; }
    case "curve": { const g = lerp(215, 130, k); W.a.place(0.5 - m2u(g), 1); W.b.place(0.5 + m2u(g), -1); ga = 11; gb = 17; W.hemi.intensity = 3.1; keyAt(trackAt(0.5), V3(0.35, 0.75, 0.75)); look(trackAt(0.5 - m2u(lerp(330, 300, k)), 118, lerp(132, 118, k)), trackAt(0.5 - m2u(62), -14, 0), 50); break; }
    case "deaf": { const u = 0.4 + SPEED * t; W.a.place(u, 1); keyAt(trackAt(u + m2u(30)), V3(0.35, 0.75, 0.75)); ga = 0.001; const fw = tangentAt(u), c = W.cab.g, base = trackAt(u, 0, 1.55); c.position.copy(base); c.lookAt(base.clone().add(fw)); c.updateMatrixWorld(true); W.a.head.position.copy(base).addScaledVector(fw, 3).setY(2); const L = (v: THREE.Vector3) => v.applyMatrix4(c.matrixWorld), j = Math.sin(gt * 23) * 0.004; W.cab.man.head.rotation.y = Math.sin(gt * 0.9) * 0.08; look(L(V3(lerp(-0.3, -0.24, k), 1.9 + j, lerp(-1.6, -1.35, k))), L(V3(-0.02, 1.36, 2)), 60); break; }
    case "hit": case "cover": { const cv = shot === "cover", gap = cv ? 62 : Math.max(2.2, 54 * Math.max(0, cue - t)), ua = 0.5 - m2u(gap / 2), ub = 0.5 + m2u(gap / 2); W.a.place(ua, 1); W.b.place(ub, -1); trainKey(0.5); ga = 1.8; gb = cv ? 5 : lerp(6.5, 2.4, Math.min(1, t / cue)); look(trackAt(ua - m2u(lerp(9, 6.5, k)), lerp(4.6, 4.1, k), lerp(4.6, 4.2, k)), trackAt(ub + m2u(3), 0, 2.2), lerp(46, 52, k), 0.03 + 0.05 * k); break; }
  }
  lampsOn(W.a, ga); lampsOn(W.b, gb); cam.near = room || shot === "deaf" ? 0.03 : 0.3; cam.far = 30000; cam.updateProjectionMatrix();
  useEffect(() => { const h = delayRender(`ba short ${f}`); const raf = requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); }); return () => { cancelAnimationFrame(raf); continueRender(h); }; }, [f, advance]);
  return (<EffectComposer multisampling={4}><primitive object={fx.bloom} dispose={null} /><primitive object={fx.tone} dispose={null} /></EffectComposer>);
};
export const ShortRail3D: React.FC<{ shot: BShot; t: number; d: number; cue?: number }> = (p) => { const { width, height } = useVideoConfig();
  return (<ThreeCanvas width={width} height={height} camera={{ fov: 46, near: 0.3, far: 30000, position: [0, 50, 100] }} gl={{ antialias: false, logarithmicDepthBuffer: true, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}><Inner {...p} /></ThreeCanvas>); };
export const BA_SHOTS: [BShot, number, number][] = [["hook", 1.9, 0], ["rush", 2.8, 0], ["date", 3.1, 0], ["red", 1.6, 0], ["tech", 1.9, 0], ["man", 2.7, 0], ["press", 2, 1.2], ["lamps", 1.3, 0.1], ["darf", 2.2, 0], ["go", 1.5, 0], ["other", 2.2, 0], ["curve", 1.7, 0], ["err", 1.7, 0], ["deaf", 1.7, 0], ["hit", 2.4, 2.35], ["why", 3.6, 0]];
/** contact sheet composition: two moments of every shot */
export const BaShotTest: React.FC = () => { const f = useCurrentFrame(), [s, d, c] = BA_SHOTS[Math.floor(f / 2) % BA_SHOTS.length]; return <ShortRail3D shot={s} t={d * [0.3, 0.9][f % 2]} d={d} cue={c} />; };
