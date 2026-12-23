// Portrait 3D set for the Überlingen Short: night sky with two detailed jets, the radar room, the cockpit.
// World outside: metres, crossing point at the origin; the Tu flies west (-X), the freighter north (-Z).
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { makeBoeing, makeTu, mat } from "./jets";
import { figure } from "../eschede/Short3D";

export type UShot = "open" | "two" | "path" | "lotse" | "sink" | "tcas" | "climb" | "pilots" | "crew" | "obey" | "other" | "meet" | "why" | "cover";
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const RED = "#ff3b2f", GRN = "#2ff08a", F = '"Inter Display", Inter, sans-serif', FM = '"JetBrains Mono", monospace';
const basic = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });

const sky = () => new THREE.Mesh(new THREE.SphereGeometry(200000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 v; float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  void main(){ float y=v.y; vec3 c = y>0. ? mix(vec3(.085,.135,.25), vec3(.008,.018,.055), pow(min(y,1.),.5)) : mix(vec3(.085,.135,.25), vec3(.05,.08,.15), pow(min(-y*4.,1.),.6));
    c += vec3(.5,.28,.12)*exp(-abs(y)*22.)*.35;
    vec3 g = v*230., q = floor(g); float s = h(q); float d = length(fract(g)-.5); c += vec3(.85,.92,1.)*step(.988,s)*smoothstep(.34,.0,d)*smoothstep(.0,.2,y)*(.4+1.5*h(q+3.));
    vec3 m = normalize(vec3(-.55,.42,-.72)); float a = max(dot(v,m),0.); c += vec3(.9,.95,1.)*(smoothstep(.99955,.99968,a)*2.2 + pow(a,500.)*.35 + pow(a,24.)*.12);
    gl_FragColor = vec4(c,1.); }` }));
const ground = () => { // 90 x 90 km canvas map: long lake, shore towns, roads
  const S = 4096, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!; let sd = 5; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  x.fillStyle = "#0c1626"; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.5 ? "rgba(26,42,54,0.35)" : "rgba(6,12,22,0.4)"; x.beginPath(); x.ellipse(r() * S, r() * S, 20 + r() * 130, 14 + r() * 70, r() * 3, 0, 7); x.fill(); }
  const shore: [number, number][] = [[620, 1700], [900, 1640], [1300, 1790], [1700, 1880], [2150, 2010], [2600, 2200], [3050, 2390], [3420, 2600], [3560, 2800], [3380, 2920], [3000, 2840], [2560, 2700], [2180, 2520], [1880, 2330], [1500, 2230], [1330, 2090], [980, 1880], [700, 1800]];
  const path = () => { x.beginPath(); shore.forEach(([a, b], i) => { const n = shore[(i + 1) % shore.length], mx = (a + n[0]) / 2, my = (b + n[1]) / 2; i ? x.quadraticCurveTo(a, b, mx, my) : x.moveTo(mx, my); }); const [a, b] = shore[0], n = shore[1]; x.quadraticCurveTo(a, b, (a + n[0]) / 2, (b + n[1]) / 2); x.closePath(); };
  const g = x.createLinearGradient(600, 1600, 3500, 2900); g.addColorStop(0, "#1d3a5e"); g.addColorStop(0.5, "#2f5a86"); g.addColorStop(1, "#1a3557"); path(); x.fillStyle = g; x.fill(); x.lineWidth = 5; x.strokeStyle = "#7fa9cf66"; x.stroke();
  const dot = (a: number, b: number, s: number) => { x.fillStyle = ["#ffc873", "#ffdca6", "#ff9f45", "#e6edff"][Math.floor(r() * 4)]; x.globalAlpha = 0.45 + r() * 0.55; x.fillRect(a, b, s, s); x.globalAlpha = 1; };
  const town = (a: number, b: number, n: number, sp: number) => { const q = x.createRadialGradient(a, b, 0, a, b, sp * 1.7); q.addColorStop(0, "rgba(255,170,80,0.30)"); q.addColorStop(1, "rgba(255,170,80,0)"); x.fillStyle = q; x.fillRect(a - sp * 2, b - sp * 2, sp * 4, sp * 4); for (let i = 0; i < n; i++) { const an = r() * 6.28, d = r() * r() * sp * 1.6; dot(a + Math.cos(an) * d, b + Math.sin(an) * d * 0.8, 2 + r() * 3); } };
  shore.forEach(([a, b], i) => town(a + (i < 9 ? 30 : -30), b + (i < 9 ? -50 : 50), 110, 60)); for (let i = 0; i < 90; i++) { const a = r() * S, b = r() * S; path(); if (!x.isPointInPath(a, b)) town(a, b, 40 + r() * 150, 25 + r() * 75); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(5, 5);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(450000, 450000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, fog: true })); m.position.y = -10700; return m;
};
const clouds = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { o: { value: new THREE.Vector2() }, k: { value: 1 } },
  vertexShader: `varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec2 p; uniform vec2 o; uniform float k; float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5); }
  float n(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float b(vec2 q){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(q); q=q*2.03+7.; a*=.5; } return s; }
  void main(){ vec2 q=(p+o)/900.; float d=smoothstep(.5,.8,b(q)); float l=.6+.6*(b(q+.12)-.4); float e=1.-smoothstep(9000.,26000.,length(p)); gl_FragColor=vec4(vec3(.34,.45,.66)*l, d*.55*e*k); }` })); m.position.y = -2600; return m; };
const tube = (pts: THREE.Vector3[], r: number, m: THREE.Material) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 10), m);

// ---------------------------------------------------------------- animated screens
type Scr = { m: THREE.Mesh; draw: (f: (x: CanvasRenderingContext2D, W: number, H: number) => void) => void };
const screen = (w: number, h: number, px: number): Scr => { const c = document.createElement("canvas"); c.width = Math.round(w * px); c.height = Math.round(h * px); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); return { m, draw: (f) => { f(c.getContext("2d")!, c.width, c.height); t.needsUpdate = true; } }; };
const drawRadar = (t: number, sep: number, busy: boolean) => (x: CanvasRenderingContext2D, W: number, H: number) => {
  x.fillStyle = "#04130f"; x.fillRect(0, 0, W, H); const cx = W / 2, cy = H / 2, R = W * 0.47;
  x.strokeStyle = "#1d5a48"; x.lineWidth = W * 0.003; for (const k of [0.25, 0.5, 0.75, 1]) { x.beginPath(); x.arc(cx, cy, R * k, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
  x.fillStyle = "#0d3a35"; x.beginPath(); x.ellipse(cx + R * 0.1, cy + R * 0.1, R * 0.55, R * 0.13, 0.35, 0, 7); x.fill();
  const a = t * 1.5; for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(70,255,170,${0.22 * (1 - i / 40)})`; x.lineWidth = W * 0.012; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a - i * 0.02) * R, cy + Math.sin(a - i * 0.02) * R); x.stroke(); }
  const blip = (px: number, py: number, dx: number, dy: number, l1: string, l2: string, col: string) => { x.fillStyle = col; const s = W * 0.018; x.fillRect(px - s / 2, py - s / 2, s, s); x.strokeStyle = col; x.lineWidth = W * 0.004; x.beginPath(); x.moveTo(px, py); x.lineTo(px + dx, py + dy); x.stroke(); for (let i = 1; i < 6; i++) { x.globalAlpha = 0.6 - i * 0.1; x.fillRect(px - dx * 0.22 * i - s / 4, py - dy * 0.22 * i - s / 4, s / 2, s / 2); } x.globalAlpha = 1; x.font = `700 ${W * 0.036}px ${FM}`; x.fillText(l1, px + W * 0.03, py - W * 0.045); x.fillText(l2, px + W * 0.03, py - W * 0.005); };
  if (!busy) { const col = Math.sin(t * 14) > -0.4 ? "#ffdf5e" : "#ff6a4a"; blip(cx + sep * R, cy, -R * 0.2, 0, "TU154", "360", col); blip(cx, cy + sep * R, 0, -R * 0.2, "B757", "360", col); }
  else { blip(cx - R * 0.4 + t * 6, cy - R * 0.45, R * 0.13, R * 0.08, "A320", "080", "#7dffc4"); blip(cx + R * 0.35, cy + R * 0.5, -R * 0.1, -R * 0.1, "CRJ", "240", "#4fc99a"); }
};
const drawTcas = (t: number, state: number) => (x: CanvasRenderingContext2D, W: number, H: number) => { // 0 traffic, 1 climb
  x.fillStyle = "#070b10"; x.fillRect(0, 0, W, H); const cx = W / 2, cy = H * 0.47, R = W * 0.4; x.lineCap = "round";
  x.strokeStyle = "#8d9aa8"; x.lineWidth = W * 0.008; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  if (state) { x.lineWidth = W * 0.06; x.strokeStyle = "#e02418"; x.lineCap = "butt"; x.beginPath(); x.arc(cx, cy, R * 0.92, Math.PI * 0.25, Math.PI * 1.08); x.stroke(); x.strokeStyle = GRN; x.beginPath(); x.arc(cx, cy, R * 0.92, Math.PI * 1.12, Math.PI * 1.42); x.stroke(); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; x.strokeStyle = "#dfe7ef"; x.lineWidth = W * (i % 4 ? 0.004 : 0.009); x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 0.86, cy + Math.sin(a) * R * 0.86); x.lineTo(cx + Math.cos(a) * R * 0.76, cy + Math.sin(a) * R * 0.76); x.stroke(); }
  x.strokeStyle = "#fff"; x.lineWidth = W * 0.016; x.lineCap = "round"; const n = Math.PI * (1 - 0.02 * Math.sin(t * 5)); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(n) * R * 0.7, cy + Math.sin(n) * R * 0.7); x.stroke();
  const k = Math.max(0.12, 0.5 - t * 0.1), bx = cx - R * k * 1.2, by = cy - R * k; x.fillStyle = state ? RED : "#ffb400"; const s = W * 0.055; x.fillRect(bx - s / 2, by - s / 2, s, s); x.font = `800 ${W * 0.05}px ${FM}`; x.textAlign = "center"; x.fillText("00", bx, by - s);
  const on = Math.sin(t * 16) > -0.35; x.fillStyle = state ? (on ? GRN : "#0f5a37") : on ? "#ffb400" : "#6a4a00"; x.beginPath(); x.roundRect(W * 0.08, H * 0.845, W * 0.84, H * 0.12, 12); x.fill(); x.fillStyle = "#03110a"; x.font = `900 ${H * 0.085}px ${F}`; x.textBaseline = "middle"; x.fillText(state ? "▲ CLIMB" : "TRAFFIC", cx, H * 0.909); x.textBaseline = "alphabetic"; x.textAlign = "left";
};
const drawAtt = (roll: number, seed: number) => (x: CanvasRenderingContext2D, W: number, H: number) => { x.save(); x.fillStyle = "#070a0e"; x.fillRect(0, 0, W, H); x.beginPath(); x.arc(W / 2, H / 2, W * 0.45, 0, 7); x.clip(); x.translate(W / 2, H / 2); x.rotate(roll); x.fillStyle = "#2a7fd0"; x.fillRect(-W, -H, 2 * W, H); x.fillStyle = "#7a4a22"; x.fillRect(-W, 0, 2 * W, H); x.strokeStyle = "#fff"; x.lineWidth = W * 0.015; for (let i = -3; i < 4; i++) { const w = W * (i ? 0.1 : 1); x.beginPath(); x.moveTo(-w, i * H * 0.1); x.lineTo(w, i * H * 0.1); x.stroke(); } x.restore(); x.strokeStyle = "#ffd23a"; x.lineWidth = W * 0.03; x.beginPath(); x.moveTo(W * 0.22, H / 2); x.lineTo(W * 0.42, H / 2); x.moveTo(W * 0.58, H / 2); x.lineTo(W * 0.78, H / 2); x.stroke(); void seed; };
const gaugeTex = (() => { const cache: THREE.CanvasTexture[] = []; return (i: number) => { if (cache[i]) return cache[i]; const c = document.createElement("canvas"); c.width = c.height = 192; const x = c.getContext("2d")!; x.fillStyle = "#0a0e12"; x.fillRect(0, 0, 192, 192); x.strokeStyle = "#9fb0bf"; x.lineWidth = 5; x.beginPath(); x.arc(96, 96, 84, 0, 7); x.stroke(); for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.283; x.lineWidth = k % 5 ? 3 : 7; x.strokeStyle = "#e8eef4"; x.beginPath(); x.moveTo(96 + Math.cos(a) * 76, 96 + Math.sin(a) * 76); x.lineTo(96 + Math.cos(a) * 62, 96 + Math.sin(a) * 62); x.stroke(); } const a = i * 1.7 + 0.6; x.strokeStyle = "#ffcf7a"; x.lineWidth = 8; x.lineCap = "round"; x.beginPath(); x.moveTo(96, 96); x.lineTo(96 + Math.cos(a) * 60, 96 + Math.sin(a) * 60); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (cache[i] = t); }; })();

const box = (g: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, rx = 0, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.set(rx, ry, 0); g.add(b); return b; };
type Fig = ReturnType<typeof figure>;
const seat = (p: Fig, x: number, z: number, y = -0.3) => { p.legL.rotation.x = p.legR.rotation.x = -1.45; p.g.position.set(x, y, z); p.g.rotation.y = Math.PI; };
const headset = (p: Fig) => { const d = mat("#15181c", 0.5), a = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.012, 10, 30, Math.PI), d); a.position.y = 0.01; p.head.add(a); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.035, 20).rotateZ(Math.PI / 2), d); e.position.set(s * 0.133, 0, 0); p.head.add(e); } const mic = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-0.14, -0.02, 0.02), V3(-0.12, -0.08, 0.1), V3(-0.045, -0.085, 0.145)]), 14, 0.005, 6), d); p.head.add(mic); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), d); tip.position.set(-0.042, -0.085, 0.147); p.head.add(tip); };
const chair = (g: THREE.Object3D, x: number, z: number, ry: number) => { const c = new THREE.Group(), m = mat("#28323f", 0.8), k = mat("#0f1216", 0.5); box(c, 0.5, 0.09, 0.48, 0, 0.46, 0, m); box(c, 0.48, 0.62, 0.08, 0, 0.86, 0.25, m, -0.08); box(c, 0.05, 0.42, 0.05, 0, 0.22, 0, k); box(c, 0.56, 0.05, 0.07, 0, 0.04, 0, k); box(c, 0.07, 0.05, 0.56, 0, 0.04, 0, k); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); return c; };

const makeRoom = () => {
  const g = new THREE.Group(), wall = mat("#26313f", 0.95), desk = mat("#39434f", 0.6), dark = mat("#12171d", 0.5, 0.2);
  box(g, 9, 0.1, 8, 0, -0.05, 0, mat("#1a212b", 0.9)); box(g, 9, 3.4, 0.1, 0, 1.7, 2.9, wall); box(g, 0.1, 3.4, 8, -2.7, 1.7, 0, wall); box(g, 0.1, 3.4, 8, 3.9, 1.7, 0, wall); box(g, 9, 0.1, 8, 0, 3.0, 0, mat("#1c242e", 0.95));
  box(g, 9, 3.4, 0.1, 0, 1.7, -3.2, wall); box(g, 2.5, 0.8, 0.06, 0.5, 2.15, -3.12, dark); const clk = screen(1.5, 0.42, 500); clk.m.position.set(0.5, 2.2, -3.08); g.add(clk.m);
  clk.draw((x, W, H) => { x.fillStyle = "#0a0405"; x.fillRect(0, 0, W, H); x.fillStyle = "#ff4a38"; x.font = `800 ${H * 0.8}px ${FM}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("23:34", W / 2, H * 0.54); });
  for (let i = 0; i < 4; i++) { box(g, 0.75, 2.1, 0.5, -2.1 + i * 0.95 + (i > 1 ? 1.5 : 0), 1.05, 2.6, dark); for (let k = 0; k < 9; k++) box(g, 0.05, 0.022, 0.01, -2.35 + i * 0.95 + (i > 1 ? 1.5 : 0) + (k % 3) * 0.09, 1.95 - Math.floor(k / 3) * 0.2, 2.345, basic(["#39ff9a", "#ffb03a", "#3aa0ff"][(k + i) % 3], 1.4)); }
  const scr: Scr[] = [];
  [0, 1.75].forEach((x0) => { box(g, 1.62, 0.06, 0.8, x0, 0.72, -0.72, desk); box(g, 1.55, 0.66, 0.06, x0, 0.36, -1.02, dark); [-0.36, 0.36].forEach((dx) => { const s = screen(0.62, 0.52, 1400); s.m.position.set(x0 + dx, 1.05, -0.925); s.m.rotation.set(-0.1, -dx * 0.55, 0, "YXZ"); g.add(s.m); scr.push(s); const b = box(g, 0.68, 0.58, 0.09, x0 + dx, 1.05, -0.975, dark); b.rotation.copy(s.m.rotation); }); box(g, 0.46, 0.02, 0.16, x0, 0.765, -0.5, dark);
    const ph = box(g, 0.17, 0.05, 0.2, x0 + 0.62, 0.775, -0.52, mat("#c9ced4", 0.5), 0.15); ph.rotation.y = -0.3; box(g, 0.05, 0.035, 0.21, x0 + 0.58, 0.82, -0.52, mat("#dfe3e8", 0.45), 0.15, -0.3); });
  const man = figure({ coat: "#5d7fa8", legs: "#2a2f38", hair: "#4a3626" }); headset(man); seat(man, 0, 0); g.add(man.g); chair(g, 0, 0.06, 0); const free = chair(g, 1.75, 0.35, 0.7);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.09, 18), mat("#e9e4d8", 0.5)); cup.position.set(-0.6, 0.795, -0.5); g.add(cup);
  g.add(new THREE.HemisphereLight("#8fb0e0", "#2a3444", 1.9)); const pt = (c: string, i: number, x: number, y: number, z: number, d = 4) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); g.add(l); return l; };
  pt("#57ffc0", 1.5, 0, 1.15, -0.62); pt("#57ffc0", 0.6, 1.75, 1.15, -0.62); const sp = new THREE.SpotLight("#ffd7a0", 16, 7, 0.55, 0.8, 1.5); sp.position.set(-1.1, 2.8, 0.6); sp.target.position.set(0, 1, -0.2); g.add(sp, sp.target); pt("#5a8cff", 9, 2.6, 2.4, 1.8, 7); pt("#9fc0ff", 5, -1.6, 2.5, -1.8, 6);
  return { g, scr, man, free };
};
const makeCockpit = () => {
  const g = new THREE.Group(), pan = mat("#4d6f72", 0.7), dk = mat("#161b20", 0.6), fr = mat("#39454c", 0.7);
  box(g, 2.3, 0.62, 0.06, 0, 0.78, -0.86, pan, -0.12); box(g, 2.4, 0.05, 0.36, 0, 1.11, -0.98, dk); const ped = box(g, 0.42, 0.5, 0.75, 0, 0.34, -0.42, dk); void ped;
  const scr: Scr[] = []; const at = (s: Scr, x: number, y: number) => { s.m.position.set(x, y, -0.822 - (y - 0.78) * 0.12); s.m.rotation.x = -0.12; g.add(s.m); scr.push(s); box(g, (s.m.geometry as THREE.PlaneGeometry).parameters.width + 0.03, (s.m.geometry as THREE.PlaneGeometry).parameters.height + 0.03, 0.02, x, y, -0.838 - (y - 0.78) * 0.12, dk, -0.12); };
  at(screen(0.25, 0.29, 2600), 0, 0.88); at(screen(0.18, 0.18, 1400), -0.5, 0.92); at(screen(0.18, 0.18, 1400), 0.5, 0.92);
  let i = 0; for (const [x, y] of [[-0.75, 0.94], [-0.27, 0.94], [-0.75, 0.74], [-0.5, 0.71], [-0.27, 0.72], [0.27, 0.94], [0.75, 0.94], [0.27, 0.72], [0.5, 0.71], [0.75, 0.74], [-0.95, 0.85], [0.95, 0.85], [-0.09, 0.63], [0.09, 0.63]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.075, 28), new THREE.MeshBasicMaterial({ map: gaugeTex(i++ % 7) })); m.position.set(x, y, -0.824 - (y - 0.78) * 0.12); m.rotation.x = -0.12; g.add(m); const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.008, 8, 28), dk); r.position.copy(m.position); r.rotation.x = -0.12; g.add(r); }
  for (let k = 0; k < 3; k++) { box(g, 0.02, 0.17, 0.02, -0.08 + k * 0.08, 0.66, -0.35, mat("#b8bec4", 0.3, 0.7), -0.4); box(g, 0.055, 0.045, 0.05, -0.08 + k * 0.08, 0.74, -0.385, dk); }
  for (let k = 0; k < 18; k++) box(g, 0.02, 0.012, 0.02, -0.15 + (k % 6) * 0.06, 0.6, -0.6 + Math.floor(k / 6) * 0.07, basic(["#ffb03a", "#3aff9a", "#ffffff"][k % 3], 0.9));
  // window frames, overhead panel
  for (const x of [-1.02, -0.36, 0.36, 1.02]) { const b = box(g, 0.055, 0.72, 0.06, x, 1.46, -1.16 + Math.abs(x) * 0.16, fr, 0.3); b.name = "post"; } box(g, 2.4, 0.12, 0.12, 0, 1.83, -1.0, fr); box(g, 0.9, 0.05, 1.1, 0, 1.92, -0.3, dk); for (let k = 0; k < 40; k++) box(g, 0.03, 0.02, 0.03, -0.36 + (k % 8) * 0.1, 1.885, -0.72 + Math.floor(k / 8) * 0.16, basic(["#ffc46a", "#e8eef4", "#59ffa8"][(k * 5) % 3], 0.8));
  for (const s of [-1, 1]) { box(g, 0.08, 2, 2.6, s * 1.28, 1.0, 0.2, fr); } box(g, 2.6, 2.2, 0.08, 0, 1.0, 1.75, mat("#4a5862", 0.9));
  const pil = [-0.5, 0.5].map((x, k) => { const p = figure({ coat: "#e6eaee", legs: "#1b2333", hair: k ? "#6a5644" : "#2d241d" }); headset(p); seat(p, x, 0); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.02, 0.11), mat("#16203a", 0.7)); e.position.set(s * 0.15, 1.43, 0); e.rotation.z = -s * 0.45; p.g.add(e); for (let q = 0; q < 3; q++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.087, 0.004, 0.014), mat("#e8c04a", 0.4, 0.5)); b.position.set(s * 0.15 + 0.006 * s, 1.441, -0.03 + q * 0.03); b.rotation.z = -s * 0.45; p.g.add(b); } } const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.27, 0.012), mat("#141d33", 0.7)); tie.position.set(0, 1.3, 0.138); p.g.add(tie); g.add(p.g);
    box(g, 0.5, 0.75, 0.1, x, 0.82, 0.24, mat("#4a3b30", 0.9)); box(g, 0.28, 0.2, 0.09, x, 1.3, 0.25, mat("#54443a", 0.9)); box(g, 0.5, 0.1, 0.5, x, 0.42, 0, mat("#4a3b30", 0.9));
    const y = new THREE.Group(); y.position.set(x, 0.72, -0.5); box(y, 0.05, 0.5, 0.05, 0, -0.27, 0, dk); box(y, 0.3, 0.045, 0.045, 0, 0, 0, dk); for (const s of [-1, 1]) box(y, 0.045, 0.16, 0.045, s * 0.15, 0.05, 0, dk); g.add(y);
    for (const a of [p.armL, p.armR]) a.rotation.x = -1.0; return { p, y }; });
  const skin = box(g, 2.7, 1.5, 0.12, 0, 0.36, -1.22, mat("#dfe4e9", 0.35, 0.2)); skin.name = "skin"; const sb = box(g, 2.7, 0.16, 0.125, 0, 0.72, -1.222, mat("#1f57b0", 0.4)); sb.name = "skin";
  g.add(new THREE.HemisphereLight("#8fb0e0", "#2c3440", 1.0)); const pt = (c: string, i: number, x: number, y: number, z: number, d = 4) => { const l = new THREE.PointLight(c, i, d, 1.5); l.position.set(x, y, z); g.add(l); return l; };
  pt("#ffcf90", 1.1, 0, 1.75, 0.35, 3); const key = pt("#cfe0ff", 1.4, 0.2, 1.5, -1.5, 5); const amb = pt("#ffb400", 0.6, 0, 1.0, -0.6, 2.5); const lr = pt(RED, 0, -1.0, 1.25, -0.9, 4), lg = pt(GRN, 0, 1.0, 1.25, -0.9, 4);
  return { g, scr, pil, key, amb, lr, lg };
};

const Inner: React.FC<{ shot: UShot; t: number; d: number; cue?: number }> = ({ shot, t, d, cue = 0 }) => {
  const { scene, camera, gl } = useThree(); const advance = useThree((s) => s.advance); const f = useCurrentFrame(); const { fps } = useVideoConfig(); const gt = f / fps;
  const W = useMemo(() => {
    const root = new THREE.Group(), out = new THREE.Group(), tu = makeTu(), b = makeBoeing(), cl = clouds(), gr = ground(), room = makeRoom(), cock = makeCockpit(); root.add(out, room.g, cock.g);
    out.add(gr, cl, tu.group, b.group); const sk = sky(); root.add(sk);
    const moon = new THREE.DirectionalLight("#cddcff", 3.4), rim = new THREE.DirectionalLight("#ffb27a", 1.1), fill = new THREE.DirectionalLight("#7fa6ff", 0.9), hemi = new THREE.HemisphereLight("#7f9fdc", "#3a3a4a", 1.0); out.add(moon, moon.target, rim, rim.target, fill, fill.target, hemi);
    const paths = new THREE.Group(); out.add(paths);
    const envS = new THREE.Scene(); envS.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: `varying vec3 v; void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 v; void main(){ vec3 c=mix(vec3(.1,.12,.2),vec3(.16,.24,.45),smoothstep(-.3,.9,v.y)); c+=vec3(.6,.75,1.)*pow(max(dot(v,normalize(vec3(-.4,.75,.3))),0.),12.)*2.; gl_FragColor=vec4(c,1.);}` })));
    const env = new THREE.PMREMGenerator(gl).fromScene(envS).texture; return { root, out, tu, b, cl, gr, room, cock, sk, moon, rim, fill, hemi, paths, env };
  }, [gl]);
  const fx = useMemo(() => ({ bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.8, luminanceThreshold: 0.85, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.68, levels: 6 }), tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }) }), []);
  useEffect(() => { scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W]);

  const cam = camera as THREE.PerspectiveCamera, k = t / Math.max(0.01, d), sh = Math.sin(gt * 9.1) * 0.6 + Math.sin(gt * 15.7) * 0.4, sv = Math.cos(gt * 10.3) * 0.6 + Math.sin(gt * 17.1) * 0.4;
  const look = (p: THREE.Vector3, q: THREE.Vector3, fov: number, j = 0, roll = 0) => { cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(q.x + sh * j, q.y + sv * j, q.z); if (roll) cam.rotateZ(roll); cam.fov = fov; };
  const inRoom = shot === "lotse" || shot === "why", inCock = ["tcas", "climb", "pilots", "crew"].includes(shot);
  W.room.g.visible = inRoom; W.cock.g.visible = inCock; W.out.visible = !inRoom && !inCock; W.sk.visible = !inRoom; W.sk.rotation.y = 0;
  scene.environment = W.env; scene.environmentIntensity = inRoom || inCock ? 0.25 : 0.95; scene.fog = W.out.visible ? new THREE.FogExp2(new THREE.Color().setRGB(0.085, 0.125, 0.22, THREE.LinearSRGBColorSpace).getHex(), 0.000026) : null;
  W.tu.lights(gt, 1); W.b.lights(gt + 0.43, 1);
  const drift = (vx: number, vz: number) => { W.gr.position.x = 1500 + vx * gt * 240; W.gr.position.z = -1500 + vz * gt * 240; (W.cl.material as THREE.ShaderMaterial).uniforms.o.value.set(-vx * gt * 240, -vz * gt * 240); };
  const setP = (g: THREE.Group, x: number, y: number, z: number, yaw: number, pitch = 0, bank = 0) => { g.visible = true; g.rotation.order = "YZX"; g.position.set(x, y, z); g.rotation.set(bank, yaw, pitch); };
  const lights = (m: THREE.Vector3, r: THREE.Vector3, fl: THREE.Vector3) => { W.moon.position.copy(m); W.rim.position.copy(r); W.fill.position.copy(fl); };
  W.paths.children.slice().forEach((c) => { W.paths.remove(c); (c as THREE.Mesh).geometry?.dispose(); }); (W.cl.material as THREE.ShaderMaterial).uniforms.k.value = 1;
  W.tu.group.visible = W.b.group.visible = false; W.tu.group.scale.setScalar(1); W.b.group.scale.setScalar(1);
  const bis = (e: number, l: number, y = 0) => V3((e + l) * 0.7071, y, (e - l) * 0.7071); // e = away along the bisector, l = sideways
  const TUY = Math.PI, BY = Math.PI / 2;
  switch (shot) {
    case "open": { drift(1, 0); setP(W.tu.group, 0, 0, 0, TUY, 0, 0.02 * Math.sin(gt)); lights(V3(-40, 70, 60), V3(80, 10, -50), V3(-60, -30, 40)); look(V3(lerp(-66, -54, ease(k)), lerp(-8, 5, k), lerp(27, 40, k)), V3(lerp(-7, -4, k), 1.5, 0), 57, 0.25, -0.05); break; }
    case "two": { drift(0.7, 0.7); const q = lerp(1.12, 0.9, ease(k)), P = bis(52 * q, 17 * q), Q = bis(26 * q, -15 * q); setP(W.tu.group, P.x, 15, P.z, TUY - 0.12, 0, 0.05); setP(W.b.group, Q.x, -10, Q.z, BY + 0.12, 0, -0.05); lights(V3(-60, 80, 10), V3(70, 20, -40), V3(-40, -10, 80)); look(bis(-88, lerp(6, -4, k), lerp(34, 27, k)), bis(30, 0, -1), 54, 0.3); break; }
    case "path": { // from straight above: two lines, one point
      drift(0.7, 0.7); const D = lerp(235, 165, k); setP(W.tu.group, D, 0, 0, TUY); setP(W.b.group, 0, 0, D, BY); W.tu.group.scale.setScalar(1.35); W.b.group.scale.setScalar(1.35); lights(V3(-60, 200, 40), V3(100, 60, -60), V3(0, 100, 100));
      const g = ease((t - 0.1) / 0.8), m = basic("#ffd04a", 1.6); const len = Math.max(0.02, g) * (D - 34); W.paths.add(tube([V3(D - 30, 0, 0), V3(D - 30 - len / 2, 0, 0), V3(D - 30 - len, 0, 0)], 1.5, m), tube([V3(0, 0, D - 30), V3(0, 0, D - 30 - len / 2), V3(0, 0, D - 30 - len)], 1.5, m));
      if (t > cue) { const p = ((t - cue) * 1.6) % 1; const r1 = new THREE.Mesh(new THREE.TorusGeometry(21, 2, 12, 60).rotateX(Math.PI / 2), basic(RED, 1.5)); r1.scale.setScalar(0.7 + 0.3 * ease((t - cue) / 0.2)); const rm = basic(RED, 1.3); rm.transparent = true; rm.opacity = 1 - p; const r2 = new THREE.Mesh(new THREE.TorusGeometry(21, 1.1, 10, 60).rotateX(Math.PI / 2), rm); r2.scale.setScalar(1 + p * 0.9); W.paths.add(r1, r2); }
      look(V3(100, 560, 226), V3(100, 0, 94), lerp(53, 47, ease(k))); break; }
    case "sink": case "obey": { drift(1, 0); const s = shot === "sink" ? ease((t - 0.05) / 0.5) * 0.1 : 0.1 + 0.03 * k; setP(W.tu.group, 0, shot === "sink" ? 0 : lerp(3, -5, k), 0, TUY, -s * 1.3, 0.04); lights(V3(-50, 80, 60), V3(80, 10, -50), V3(-60, -20, 60));
      const lines = shot === "obey"; if (lines) { const a = ease(t / 0.5), n = (e: number, m: THREE.Material, r: number) => { const pts = [0, 0.33, 0.66, 1].map((u) => V3(-27 - u * 27 * a, W.tu.group.position.y - 1 + e * u * u * 12 * a, 0)); W.paths.add(tube(pts, r, m)); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 3, r * 7, 20), m); c.position.copy(pts[3]); c.quaternion.setFromUnitVectors(V3(0, 1, 0), pts[3].clone().sub(pts[2]).normalize()); W.paths.add(c); }; n(-1, basic(RED, 1.6), 0.8); const gm = basic(GRN, 1.1); gm.transparent = true; gm.opacity = 0.28 + 0.2 * Math.sin(gt * 9); n(1, gm, 0.55); }
      if (lines) look(V3(lerp(-104, -110, k), 14, 62), V3(-26, -1, 0), 50, 0.3); else look(V3(-60, 5, 36), V3(-5, -1, 0), 52, 0.5, 0.05); break; }
    case "other": { drift(0, 1); setP(W.b.group, 0, lerp(3, -4, k), 0, BY, -0.12, -0.04); lights(V3(60, 80, -40), V3(-60, 10, 60), V3(50, -20, -70)); const a = ease((t - 0.1) / 0.5), pts = [0, 0.33, 0.66, 1].map((u) => V3(0, W.b.group.position.y - 1 - u * u * 11 * a, -27 - u * 24 * a)), m = basic(RED, 1.6); W.paths.add(tube(pts, 0.7, m)); const c = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5, 20), m); c.position.copy(pts[3]); c.quaternion.setFromUnitVectors(V3(0, 1, 0), pts[3].clone().sub(pts[2]).normalize()); W.paths.add(c); look(V3(lerp(62, 54, k), 12, lerp(-96, -102, k)), V3(0, -4, -22), 50, 0.35); break; }
    case "meet": case "cover": { drift(0.7, 0.7); const cv = shot === "cover", wide = cam.aspect > 1, A = cv ? 40 : lerp(170, 34, Math.pow(k, 0.85)), l = cv ? (wide ? 21 : 17) : lerp(46, 15, k), P = bis(A + 8, l), Q = bis(A - 6, -l); setP(W.tu.group, P.x, cv ? 9 : lerp(16, 7, k), P.z, TUY - 0.1, -0.1, 0.06); setP(W.b.group, Q.x, cv ? -8 : lerp(-2, -7, k), Q.z, BY + 0.1, -0.1, -0.06); lights(V3(-80, 70, -20), V3(60, 30, -60), V3(-60, -20, 80));
      if (cv) { if (wide) look(bis(-60, 12, 4), bis(30, 27, 7), 43); else look(bis(-78, 0, 2), bis(30, 0, 8), 53); } else look(bis(lerp(-84, -70, k), 0, 5), bis(30, 0, 1), 54, 0.3 + k); break; }
    case "lotse": case "why": {
      const why = shot === "why", R = W.room; R.scr[1].draw(drawRadar(gt, lerp(0.62, 0.42, k), false)); R.scr[0].draw(drawRadar(gt * 0.9 + 2, 0, true)); R.scr[2].draw(drawRadar(gt * 0.8 + 1, 0, true)); R.scr[3].draw(drawRadar(gt + 3, 0, true));
      R.man.head.rotation.set(0.12, why ? lerp(-0.1, -0.5, ease((t - 0.35) / 0.6)) : -0.35, 0); R.man.armR.rotation.x = -0.95; R.man.armL.rotation.x = why ? -0.95 : lerp(-0.95, -1.35, ease(t / 0.5)); // reaches for the screen
      if (why) look(V3(lerp(-1.9, -1.7, k), 2.05, lerp(-1.6, -1.45, k)), V3(0.4, 0.98, 0.0), 52, 0.004); else look(V3(lerp(1.0, 0.86, ease(k)), lerp(1.68, 1.58, k), lerp(1.2, 0.85, ease(k))), V3(lerp(0.1, 0.2, k), 1.02, -0.9), 52, 0.005); break; }
    case "tcas": case "climb": case "pilots": case "crew": {
      const face = shot === "pilots" || shot === "crew"; const C = W.cock, on = shot === "tcas" ? 0 : 1; C.scr[0].draw(drawTcas(gt - 9.4, on)); C.scr[1].draw(drawAtt(0.02 * Math.sin(gt * 2), 0)); C.scr[2].draw(drawAtt(0.02 * Math.sin(gt * 2 + 0.2), 1)); W.sk.rotation.y = 0.4;
      const bl = Math.sin(gt * 16) > -0.35 ? 1 : 0.25; C.amb.color.set(on ? GRN : "#ffb400"); C.amb.intensity = (shot === "climb" ? 0.35 : face ? 0.15 : 1.1) * bl; C.lr.intensity = face ? 1.9 + Math.sin(gt * 7) * 0.5 : 0; C.lg.intensity = face ? 1.5 - Math.sin(gt * 7) * 0.5 : 0; C.key.intensity = face ? 1.3 : 1.4;
      C.g.traverse((o) => { if (o.name === "post") o.visible = !face; if (o.name === "skin") o.visible = shot === "pilots"; }); const [a, b] = C.pil; [a, b].forEach(({ p }, i) => { p.head.rotation.set(face ? 0.05 : 0.28, i ? 0 : 0, 0); });
      if (shot === "pilots") { a.p.head.rotation.y = lerp(0, 0.7, ease((t - 0.3) / 0.4)); b.p.head.rotation.y = lerp(0, -0.7, ease((t - 0.45) / 0.4)); C.lr.position.set(-1.0, 1.3, -0.7); C.lg.position.set(1.0, 1.3, -0.7); look(V3(0, 1.5, lerp(-3.9, -3.5, k)), V3(0, 1.2, 0), 43, 0.006); }
      else if (shot === "crew") { b.p.head.rotation.y = Math.sin(t * 3.4) * 0.45; C.lr.position.set(0.02, 1.32, -0.45); C.lg.position.set(0.98, 1.32, -0.45); look(V3(0.5 + 0.05 * k, 1.36, lerp(-1.3, -0.98, ease(k))), V3(0.5, 1.29, 0), 42, 0.004); }
      else if (shot === "climb") look(V3(0.02, 0.98, lerp(0.05, -0.16, ease(t / 0.4))), V3(0, 0.825, -0.83), 53, 0.004);
      else look(V3(lerp(0.12, 0, k), lerp(1.62, 1.5, k), lerp(1.35, 0.75, ease(k))), V3(0, lerp(1.12, 1.0, k), -0.9), lerp(62, 54, k), 0.006); break; }
  }
  cam.near = inRoom || inCock ? 0.03 : 1; cam.far = 400000; cam.updateProjectionMatrix();
  useEffect(() => { const h = delayRender(`ue short ${f}`); const raf = requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); }); return () => { cancelAnimationFrame(raf); continueRender(h); }; }, [f, advance]);
  return (<EffectComposer multisampling={4}><primitive object={fx.bloom} dispose={null} /><primitive object={fx.tone} dispose={null} /></EffectComposer>);
};
export const ShortSky3D: React.FC<{ shot: UShot; t: number; d: number; cue?: number }> = (p) => { const { width, height } = useVideoConfig();
  return (<ThreeCanvas width={width} height={height} camera={{ fov: 46, near: 1, far: 400000, position: [0, 0, 100] }} gl={{ antialias: false, logarithmicDepthBuffer: true, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}><Inner {...p} /></ThreeCanvas>); };
export const U_SHOTS: UShot[] = ["open", "two", "path", "lotse", "sink", "tcas", "climb", "pilots", "crew", "obey", "other", "meet", "why", "cover"];
export const UShotTest: React.FC = () => { const f = useCurrentFrame(), D = [2.3, 2.1, 2.5, 1.9, 0.9, 2.4, 1, 1.5, 1.5, 1.4, 1.2, 1.1, 2.3, 1], i = Math.floor(f / 2), d = D[i]; return <ShortSky3D shot={U_SHOTS[i]} t={d * [0.35, 0.92][f % 2]} d={d} cue={1.1} />; };
