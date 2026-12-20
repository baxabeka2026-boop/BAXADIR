// Eschede 3D world: a double-track high-speed line through Lüneburg Heath pine forest on a bright June morning,
// two switches (crossover) before a concrete road overbridge with a pier beside the track, a generic white
// high-speed train (two power cars + 12 cars, no logos), village + station, and the crash choreography.
// Units: metres. Centre line in the XZ plane, the train runs toward +u (north). Bridge centre at u = UB.
import * as THREE from "three";

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const up = new THREE.Vector3(0, 1, 0);

export const TRACK = new THREE.CatmullRomCurve3(
  [[-7000, 0, -380], [-5000, 0, -250], [-3000, 0, -90], [-1500, 0, -20], [0, 0, 0], [1500, 0, 30], [3000, 0, 140], [4500, 0, 330]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, "centripetal");
export const TRACK_LEN = TRACK.getLength();
export const M = (m: number) => m / TRACK_LEN;
const cl = (u: number) => THREE.MathUtils.clamp(u, 0, 1);
export const tangentAt = (u: number) => TRACK.getTangentAt(cl(u));
export const rightAt = (u: number) => { const t = tangentAt(u); return new THREE.Vector3(-t.z, 0, t.x).normalize(); };
export const trackAt = (u: number, side = 0, y = 0) => TRACK.getPointAt(cl(u)).addScaledVector(rightAt(u), side).setY(y);
/** bridge position (u nearest the origin) */
export const UB = (() => { let best = 0, bd = 1e9; for (let i = 0; i <= 4000; i++) { const p = TRACK.getPointAt(i / 4000); const d = p.length(); if (d < bd) { bd = d; best = i / 4000; } } return best; })();
export const SB = UB * TRACK_LEN; // bridge in metres along the line
export const TS = 2.25; // track centre offset: ICE track at +TS (right of travel), other track at -TS
export const SW1 = SB - 300, SW2 = SB - 150, XL = 70; // switch positions (m) and crossover length
export const STATION = SB + 2100;

const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
export const glowTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!; const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(255,255,255,0.75)"); gr.addColorStop(0.35, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128); tex = new THREE.CanvasTexture(c); return tex;
  };
})();
export const glow = (color: string, size: number, opacity = 1) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
  sp.scale.set(size, size, 1); return sp;
};
const smokeTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!;
    for (let i = 0; i < 26; i++) {
      const px = 64 + (Math.sin(i * 2.3) * 30), py = 64 + Math.cos(i * 1.7) * 26, r = 18 + (i % 5) * 6;
      const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(255,255,255,0.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    tex = new THREE.CanvasTexture(c); return tex;
  };
})();

// ------------------------------------------------------------------ line geometry helpers (s = metres along line)
/** side offset of a route at s: route 0 = ICE track (+TS), 1 = crossover to the other track at SW2, 2 = other track */
export const sideOf = (s: number, route: 0 | 1 | 2) => {
  if (route === 0) return TS;
  if (route === 2) return -TS;
  const k = THREE.MathUtils.clamp((s - SW2) / XL, 0, 1);
  return TS - 2 * TS * (k * k * (3 - 2 * k));
};
export const lineAt = (s: number, side: number, y = 0) => trackAt(s / TRACK_LEN, side, y);

const ribbonS = (s0: number, s1: number, a: number, b: number, y: number, step = 6) => {
  const pos: number[] = [], idx: number[] = []; const n = Math.max(1, Math.ceil((s1 - s0) / step));
  for (let i = 0; i <= n; i++) {
    const s = s0 + (s1 - s0) * (i / n), p = lineAt(s, a, y), q = lineAt(s, b, y);
    pos.push(p.x, p.y, p.z, q.x, q.y, q.z);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
/** sweep a closed profile (x right, y up) along a side function */
const sweepS = (profile: [number, number][], s0: number, s1: number, sideF: (s: number) => number, step = 4, yBase = 0) => {
  const pos: number[] = []; const n = Math.max(1, Math.ceil((s1 - s0) / step));
  const ring = (s: number) => { const u = s / TRACK_LEN, r = rightAt(u), c = lineAt(s, sideF(s), 0); return profile.map(([x, y]) => c.clone().addScaledVector(r, x).setY(yBase + y)); };
  let prev = ring(s0);
  for (let i = 1; i <= n; i++) {
    const cur = ring(s0 + (s1 - s0) * (i / n));
    for (let j = 0; j < profile.length; j++) {
      const a = prev[j], b = prev[(j + 1) % profile.length], c = cur[j], d = cur[(j + 1) % profile.length];
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    }
    prev = cur;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
};

// ------------------------------------------------------------------ sky
export const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { evening: { value: 0 }, sunDir: { value: new THREE.Vector3(0.35, 0.55, -0.75).normalize() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float evening; uniform vec3 sunDir; varying vec3 vP;
    float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
    void main(){
      float y = max(vP.y, 0.0);
      vec3 top = mix(vec3(0.24,0.46,0.78), vec3(0.20,0.20,0.36), evening);
      vec3 hor = mix(vec3(0.78,0.84,0.88), vec3(0.98,0.62,0.40), evening);
      vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.6, y), 0.75));
      vec2 q = vP.xz / max(0.12, vP.y) * 1.6;
      float cl = smoothstep(0.55, 0.85, vn(q) * 0.65 + vn(q * 2.7) * 0.35) * smoothstep(0.03, 0.25, y);
      c = mix(c, mix(vec3(1.0), vec3(1.0, 0.75, 0.6), evening), cl * 0.75);
      float s = max(dot(vP, normalize(sunDir)), 0.0);
      c += mix(vec3(1.0,0.92,0.75), vec3(1.0,0.55,0.25), evening) * (pow(s, 8.0) * 0.3 + pow(s, 1200.0) * 3.0);
      gl_FragColor = vec4(c, 1.0);
    }`,
});

// ------------------------------------------------------------------ rail line: ballast, sleepers, rails, catenary, switches
const S0 = SB - 4200, S1 = SB + 3400; // detailed range
const makeLine = () => {
  const g = new THREE.Group();
  const ballast = mat("#6f6a62", { roughness: 1 }), rail = mat("#9aa0a6", { roughness: 0.35, metalness: 0.8 }), sleeperM = mat("#7c776f", { roughness: 0.95 });
  const formation: [number, number][] = [[-7.2, 0], [7.2, 0], [5.6, 0.55], [-5.6, 0.55]];
  g.add(new THREE.Mesh(sweepS(formation.map(([x, y]) => [x, y] as [number, number]).reverse(), 0, TRACK_LEN, () => 0, 25), ballast));
  // gravel texture strip on top of the formation
  const gravel = canvasTex(512, 512, (x) => { seed = 5; x.fillStyle = "#8b867d"; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { const v = 90 + rnd() * 90; x.fillStyle = `rgb(${v},${v - 4},${v - 10})`; x.fillRect(rnd() * 512, rnd() * 512, 2 + rnd() * 3, 2 + rnd() * 3); } });
  gravel.wrapS = gravel.wrapT = THREE.RepeatWrapping; gravel.repeat.set(2, 400);
  const topG = ribbonS(0, TRACK_LEN, -5.6, 5.6, 0.56, 20);
  // uv along the line
  const pa = topG.attributes.position; const uv: number[] = []; for (let i = 0; i < pa.count; i++) uv.push(i % 2, Math.floor(i / 2) / 60); topG.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.add(new THREE.Mesh(topG, new THREE.MeshStandardMaterial({ map: gravel, roughness: 1 })));
  // sleepers (instanced) on both tracks within the detailed range
  const SP = 0.65, n = Math.floor((S1 - S0) / SP);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.18, 0.28), sleeperM, n * 2);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  let k = 0;
  for (const side of [TS, -TS]) for (let i = 0; i < n; i++) {
    const s = S0 + i * SP, u = s / TRACK_LEN, t = tangentAt(u);
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(t.x, 0, t.z).normalize());
    m4.compose(lineAt(s, side, 0.62), q, new THREE.Vector3(1, 1, 1)); sl.setMatrixAt(k++, m4);
  }
  g.add(sl);
  // rails: both tracks + crossover rails at SW2 and a short diverging pair at SW1
  const railP: [number, number][] = [[-0.04, 0], [0.04, 0], [0.04, 0.17], [-0.04, 0.17]];
  for (const side of [TS, -TS]) for (const r of [-0.7175, 0.7175]) g.add(new THREE.Mesh(sweepS(railP, 0, TRACK_LEN, () => side + r, 6, 0.7), rail));
  for (const r of [-0.7175, 0.7175]) {
    g.add(new THREE.Mesh(sweepS(railP, SW2, SW2 + XL, (s) => sideOf(s, 1) + r, 1.5, 0.7), rail));
    // first switch: a crossover the other way (from the other track to the ICE track), as on the real site
    g.add(new THREE.Mesh(sweepS(railP, SW1, SW1 + XL, (s) => -sideOf(s - SW1 + SW2, 1) + r, 1.5, 0.7), rail));
  }
  // guard rails (Radlenker) at both switches, and point machines
  const guard = mat("#5e6268", { roughness: 0.5, metalness: 0.6 });
  for (const sw of [SW1, SW2]) for (const side of [TS, -TS]) {
    g.add(new THREE.Mesh(sweepS([[-0.03, 0], [0.03, 0], [0.03, 0.15], [-0.03, 0.15]], sw + 24, sw + 36, () => side - Math.sign(side) * 0.55, 1, 0.7), guard));
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 1.2), mat("#4a4f56")); box.position.copy(lineAt(sw + 2, side + Math.sign(side) * 2.1, 0.8)); g.add(box);
  }
  // catenary: masts on both outer sides every 63 m, cantilevers, contact + messenger wires
  const mastG = new THREE.BoxGeometry(0.35, 8.2, 0.35); mastG.translate(0, 4.1, 0);
  const armG = new THREE.BoxGeometry(3.6, 0.09, 0.09);
  const nm = Math.floor((S1 - S0) / 63);
  const masts = new THREE.InstancedMesh(mastG, mat("#6f757b", { roughness: 0.6, metalness: 0.5 }), nm * 2);
  const arms = new THREE.InstancedMesh(armG, mat("#5d6369", { metalness: 0.5, roughness: 0.6 }), nm * 4);
  let km = 0, ka = 0;
  for (let i = 0; i < nm; i++) {
    const s = S0 + i * 63 + 20; if (Math.abs(s - SB) < 26) continue;
    const u = s / TRACK_LEN, t = tangentAt(u);
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(t.x, 0, t.z).normalize());
    for (const side of [1, -1]) {
      m4.compose(lineAt(s, side * 6.4, 0.5), q, new THREE.Vector3(1, 1, 1)); masts.setMatrixAt(km++, m4);
      for (const y of [6.3, 7.5]) { m4.compose(lineAt(s, side * 4.6, y), q, new THREE.Vector3(1, 1, 1)); arms.setMatrixAt(ka++, m4); }
    }
  }
  masts.count = km; arms.count = ka; g.add(masts, arms);
  const wireM = mat("#3b3f44", { roughness: 0.6, metalness: 0.4 });
  for (const side of [TS, -TS]) for (const [y, w] of [[6.05, 0.028], [7.25, 0.024]] as [number, number][]) g.add(new THREE.Mesh(sweepS([[-w, 0], [w, 0], [w, w * 2], [-w, w * 2]], S0, S1, () => side, 8, y), wireM));
  // soft shadow beside the formation
  g.add(new THREE.Mesh(ribbonS(0, TRACK_LEN, -9, 9, 0.03, 30), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.12, depthWrite: false })));
  return g;
};

// ------------------------------------------------------------------ road overbridge (collapsible)
export type Bridge = { group: THREE.Group; collapse: (k: number) => void; pier: THREE.Group; spans: THREE.Group[] };
const makeBridge = (): Bridge => {
  const g = new THREE.Group();
  const conc = mat("#b7b4ab", { roughness: 0.85 }), concD = mat("#9c998f", { roughness: 0.9 }), asph = mat("#3d3f42", { roughness: 0.95 });
  const p = lineAt(SB, 0, 0), t = tangentAt(UB), r = rightAt(UB);
  g.position.copy(p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(t.x, 0, t.z).normalize());
  // local frame: z = along track, x = across (right of travel). Road runs along x.
  const H = 6.9, DECK = 1.25, W = 10.5;
  // abutments + embankments either side
  for (const sx of [-1, 1]) {
    const ab = new THREE.Mesh(new THREE.BoxGeometry(3, H, W + 2), concD); ab.position.set(sx * 13.5, H / 2, 0); g.add(ab);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(70, H + DECK, W + 6), mat("#5f6d3c", { roughness: 1 })); ramp.position.set(sx * (15 + 35), (H + DECK) / 2 - 0.05, 0);
    const pr = ramp.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pr.count; i++) { const lx = pr.getX(i) * sx; if (lx > 0 && pr.getY(i) > 0) pr.setY(i, -(H + DECK) / 2 + 0.1); }
    ramp.geometry.computeVertexNormals(); g.add(ramp);
    const road = new THREE.Mesh(new THREE.BoxGeometry(70, 0.1, W - 1), asph); road.position.set(sx * (15 + 35), 0, 0);
    road.geometry.translate(0, 0, 0); road.rotation.z = sx * -Math.atan((H + DECK) / 70); road.position.y = (H + DECK) / 2 + 0.05; g.add(road);
  }
  // pier: two columns + head beam, standing between the tracks (beside the ICE track)
  const pier = new THREE.Group(); pier.position.set(0, 0, 0); g.add(pier);
  for (const z of [-3.2, 3.2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.9, H - 0.6, 1.1), conc); c.position.set(0, (H - 0.6) / 2, z); pier.add(c); }
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, W), conc); head.position.set(0, H - 0.3, 0); pier.add(head);
  // two spans (deck halves), each hinged at its abutment end so it can drop at the pier end
  const spans: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(sx * 12, H, 0); g.add(hinge);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12.2, DECK, W), conc); deck.position.set(-sx * 6.1, DECK / 2, 0); hinge.add(deck);
    const top = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.08, W - 1.2), asph); top.position.set(-sx * 6.1, DECK + 0.04, 0); hinge.add(top);
    for (const z of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.9, 0.12), mat("#c9cdd1", { metalness: 0.6, roughness: 0.4 })); rail.position.set(-sx * 6.1, DECK + 0.5, z * (W / 2 - 0.2)); hinge.add(rail);
    }
    spans.push(hinge);
  }
  const collapse = (k: number) => {
    const a = Math.min(1, k * 1.25), b = Math.max(0, Math.min(1, (k - 0.15) / 0.85));
    pier.rotation.z = -0.5 * a * a; pier.position.y = -1.2 * a; pier.position.x = -0.8 * a;
    spans.forEach((h, i) => { const sx = i ? 1 : -1; h.rotation.z = sx * 0.3 * b * b; h.position.y = H - 0.6 * b; });
  };
  collapse(0);
  void r;
  return { group: g, collapse, pier, spans };
};

// ------------------------------------------------------------------ train
export const PCL = 20.9, MCL = 26.4, GAP = 0.9, HW = 1.53;
const carShape = (h: number) => {
  const w = HW, r = 0.55, s = new THREE.Shape();
  s.moveTo(-w + 0.15, 0.0); s.lineTo(w - 0.15, 0.0); s.quadraticCurveTo(w, 0.05, w, 0.4); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, 0.4); s.quadraticCurveTo(-w, 0.05, -w + 0.15, 0.0);
  return s;
};
const white = () => mat("#f2f3f1", { roughness: 0.32, metalness: 0.08 });
const bogie = (z: number, wheelsOut: THREE.Object3D[]) => {
  const b = new THREE.Group(); b.position.set(0, 0.0, z);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 3.4), mat("#2a2d31", { roughness: 0.7 })); fr.position.y = 0.55; b.add(fr);
  for (const az of [-1.25, 1.25]) for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * 0.75, 0.46, az);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 20).rotateZ(Math.PI / 2), mat("#3b3e42", { metalness: 0.7, roughness: 0.4 })); w.add(disc);
    const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.045, 6, 28).rotateY(Math.PI / 2), mat("#a8adb2", { metalness: 0.85, roughness: 0.3 })); tyre.position.x = sx * 0.04; w.add(tyre);
    b.add(w); wheelsOut.push(w);
  }
  return b;
};
const makeCar = (kind: "pc" | "mc", front: boolean, idx: number) => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const L = kind === "pc" ? PCL : MCL, H = kind === "pc" ? 3.84 : 3.86;
  const wM = white(), glass = mat("#1f272e", { roughness: 0.08, metalness: 0.85 }), red = mat("#c8102e", { roughness: 0.45 }), roof = mat("#cfd2d4", { roughness: 0.5 }), dark = mat("#26292d", { roughness: 0.7 });
  const bodyL = kind === "pc" ? L - 6.4 : L - 0.6;
  const geo = new THREE.ExtrudeGeometry(carShape(H - 1.0), { depth: bodyL, bevelEnabled: false }); geo.translate(0, 1.0, -bodyL / 2);
  const shell = new THREE.Mesh(geo, wM);
  if (kind === "pc") shell.position.z = -3.2 * (front ? 1 : -1);
  body.add(shell);
  const z0 = shell.position.z;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.02, 0.22, bodyL - 0.2), red); stripe.position.set(0, 1.62, z0); body.add(stripe);
  if (kind === "mc") {
    const band = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.02, 0.92, L - 3.2), glass); band.position.set(0, 2.42, 0); body.add(band);
    for (let i = -6; i <= 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.03, 0.96, 0.26), wM); m.position.set(0, 2.42, i * 1.95); body.add(m); }
    for (const z of [-1, 1]) { const d = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.03, 2.1, 0.95), mat("#e5e6e4", { roughness: 0.4 })); d.position.set(0, 1.95, z * (L / 2 - 1.5)); body.add(d); }
    const rf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, L - 4), roof); rf.position.set(0, H + 0.08, 0); body.add(rf);
  } else {
    // power car: louvres, roof equipment, pantograph, cab nose
    for (let i = 0; i < 5; i++) { const lv = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 0.03, 0.9, 1.1), mat("#d9dbdc", { roughness: 0.5 })); lv.position.set(0, 2.6, z0 - bodyL / 2 + 2.2 + i * 2.4); body.add(lv); }
    const rf = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, bodyL - 2), roof); rf.position.set(0, H + 0.12, z0); body.add(rf);
    const panto = new THREE.Group(); panto.position.set(0, H + 0.3, z0 + (front ? -4 : 4));
    const a1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.9), dark); a1.position.set(0, 0.7, 0.4); a1.rotation.x = 0.75; panto.add(a1);
    const a2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.7), dark); a2.position.set(0, 1.0, -0.35); a2.rotation.x = -0.6; panto.add(a2);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.12), dark); bar.position.set(0, 1.62, 0); panto.add(bar);
    body.add(panto);
    // nose: deformed box tapering forward and down
    const ng = new THREE.BoxGeometry(HW * 2, H - 1.0, 6.4, 8, 8, 12); const pa = ng.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i) + (H - 1.0) / 2, z = pa.getZ(i) + 3.2; // z: 0 (body side) .. 6.4 (tip)
      const k = Math.min(1, Math.max(0, z / 6.4));
      const yy = y * (1 - 0.6 * Math.pow(k, 1.7) * Math.min(1, y / (H - 1.0))) ;
      const xx = x * (1 - 0.22 * k * k) * (1 - 0.18 * k * Math.max(0, (y - 1.5) / 1.4));
      pa.setXYZ(i, xx, yy + 1.0, z);
    }
    ng.computeVertexNormals();
    const nose = new THREE.Mesh(ng, wM); nose.position.z = (L / 2 - 6.4) * (front ? 1 : -1); if (!front) nose.rotation.y = Math.PI; body.add(nose);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.95), glass); wind.position.set(0, 2.95, (L / 2 - 4.3) * (front ? 1 : -1)); wind.rotation.x = front ? -1.05 : 1.05; if (!front) wind.rotation.y = Math.PI; body.add(wind);
    const ns = new THREE.Mesh(new THREE.BoxGeometry(HW * 1.6, 0.18, 4.6), red); ns.position.set(0, 1.62, (L / 2 - 3.6) * (front ? 1 : -1)); body.add(ns);
    const lights = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: front ? "#fff6e6" : "#ff2a1a" })); lights.position.set(0, 1.35, (L / 2 - 0.1) * (front ? 1 : -1)); body.add(lights);
    if (!front) [ns].forEach(() => 0);
  }
  // skirt + bogies
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(HW * 2 - 0.1, 0.35, L - 7.6), dark); skirt.position.set(0, 0.82, 0); body.add(skirt);
  const wheels: THREE.Object3D[] = [];
  const bz = kind === "pc" ? 5.6 : 9.5;
  body.add(bogie(bz, wheels), bogie(-bz, wheels));
  // gangway bellows to the next car
  const bel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 1.0), dark); bel.position.set(0, 2.2, -(L / 2) - 0.2); if (!(kind === "pc" && !front)) body.add(bel);
  void idx;
  return { group: g, body, L, wheels };
};

export type Car = ReturnType<typeof makeCar> & { offset: number; route: 0 | 1 | 2 };
export type Train = { group: THREE.Group; cars: Car[]; headGlow: THREE.Sprite[]; glowScale: (k: number) => void };
export const makeTrain = (): Train => {
  const group = new THREE.Group(); const cars: Car[] = [];
  let off = 0;
  const kinds: ["pc" | "mc", boolean][] = [["pc", true], ...Array.from({ length: 12 }, () => ["mc", false] as ["mc", boolean]), ["pc", false]];
  kinds.forEach(([k, fr], i) => {
    const c = makeCar(k, fr, i);
    const L = c.L; const centre = off + L / 2; off += L + GAP;
    group.add(c.group); cars.push({ ...c, offset: centre, route: i >= 3 ? 1 : 0 });
  });
  const headGlow = [glow("#fff3df", 1.8), glow("#fff3df", 1.8)]; headGlow.forEach((h) => group.add(h));
  const base = headGlow.map((s) => s.scale.x);
  const glowScale = (k: number) => headGlow.forEach((s, i) => s.scale.set(base[i] * k, base[i] * k, 1));
  return { group, cars, headGlow, glowScale };
};
export const TRAIN_LEN = 2 * PCL + 12 * MCL + 13 * GAP;

/** place a car by its two bogie points on its route; extra yaw/side/roll/drop for the crash */
export const placeCar = (c: Car, sCentre: number, route: 0 | 1 | 2, ex?: { yaw?: number; side?: number; roll?: number; drop?: number; squash?: number }) => {
  const bz = c.L / 2 - 3;
  const pf = lineAt(sCentre + bz, sideOf(sCentre + bz, route), 0.87), pr = lineAt(sCentre - bz, sideOf(sCentre - bz, route), 0.87);
  const mid = pf.clone().add(pr).multiplyScalar(0.5);
  const dir = pf.clone().sub(pr).normalize();
  const right = new THREE.Vector3().crossVectors(dir, up).normalize();
  if (ex?.side) mid.addScaledVector(right, ex.side);
  mid.y -= ex?.drop ?? 0;
  c.group.position.copy(mid);
  c.group.lookAt(mid.clone().add(dir));
  if (ex?.yaw) c.group.rotateY(ex.yaw);
  c.body.rotation.z = ex?.roll ?? 0;
  c.body.scale.y = ex?.squash ?? 1;
};

// ------------------------------------------------------------------ crash choreography
// tNose = seconds since the nose passed SW1 at V. Before the impact every car rides its route; afterwards the
// cars brake / swing toward their final rest pose (yaw, side offset, roll), the bridge drops, dust rises.
export const V = 55.5; // 200 km/h
const RAD = Math.PI / 180;
type Rest = { s: number; yaw: number; side: number; roll: number; tau: number; squash?: number; drop?: number };
const REST: Rest[] = [
  { s: SB + 3000, yaw: 0, side: 0, roll: 0, tau: 30 }, // front power car rolls on (handled separately)
  { s: SB + 150, yaw: 6 * RAD, side: 1.6, roll: 0.06, tau: 3.0 },
  { s: SB + 120, yaw: -9 * RAD, side: 2.4, roll: -0.12, tau: 2.6 },
  { s: SB - 15, yaw: 32 * RAD, side: -1.2, roll: 0.1, tau: 0.25 }, // car 3: against the pier
  { s: SB + 40, yaw: -14 * RAD, side: -4.5, roll: -0.35, tau: 1.0 },
  { s: SB + 1, yaw: 4 * RAD, side: -1.0, roll: 0.0, tau: 0.5, squash: 0.62, drop: 0.3 }, // under the bridge
  { s: SB - 21, yaw: 52 * RAD, side: -2.5, roll: 0.15, tau: 0.5 },
  { s: SB - 34, yaw: -64 * RAD, side: 1.0, roll: -0.2, tau: 0.5 },
  { s: SB - 47, yaw: 70 * RAD, side: -2.0, roll: 0.25, tau: 0.5 },
  { s: SB - 60, yaw: -58 * RAD, side: 0.6, roll: -0.18, tau: 0.5 },
  { s: SB - 76, yaw: 42 * RAD, side: -1.8, roll: 0.12, tau: 0.5 },
  { s: SB - 93, yaw: -27 * RAD, side: -0.4, roll: -0.06, tau: 0.6 },
  { s: SB - 112, yaw: 13 * RAD, side: -1.0, roll: 0.03, tau: 0.7 },
  { s: SB - 131, yaw: 4 * RAD, side: -0.4, roll: 0, tau: 0.8 },
];
/** nose time when car 3 strikes the pier */
export const OFF3 = PCL + 2.5 * MCL + 3 * GAP;
export const T_HIT = (SB - 15 + OFF3 - SW1) / V;
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
export const crashPose = (tr: Train, tNose: number) => {
  const sNose = SW1 + V * tNose;
  tr.cars.forEach((c, i) => {
    const sFree = sNose - c.offset;
    const r = REST[i];
    if (i === 0) { // front power car: detached, coasts and slows
      const dt = Math.max(0, tNose - T_HIT);
      const s = tNose < T_HIT ? sFree : SW1 + V * T_HIT - c.offset + 3000 * (1 - Math.exp(-dt / 54));
      placeCar(c, s, 0); return;
    }
    const route: 0 | 1 | 2 = i >= 3 ? 1 : 0;
    // blend window: from 18 m before reaching rest-distance to the rest pose
    const lead = 18;
    const k = ease((sFree - (r.s - lead)) / (lead + V * r.tau));
    if (k <= 0) { placeCar(c, sFree, route, i === 1 && sFree > SW1 + 30 ? { yaw: Math.sin(tNose * 23) * 0.5 * RAD } : undefined); return; }
    const s = Math.min(sFree, r.s - lead) + (r.s - Math.min(sFree, r.s - lead)) * k;
    placeCar(c, s, route, { yaw: r.yaw * k, side: r.side * k, roll: r.roll * k, squash: 1 - (1 - (r.squash ?? 1)) * k, drop: (r.drop ?? 0) * k });
  });
  // head lights follow the front power car
  const pc = tr.cars[0].group; const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(pc.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(pc.quaternion);
  const nose = pc.position.clone().addScaledVector(fwd, PCL / 2);
  tr.headGlow[0].position.copy(nose).addScaledVector(right, -0.75).setY(nose.y + 1.35);
  tr.headGlow[1].position.copy(nose).addScaledVector(right, 0.75).setY(nose.y + 1.35);
};
/** whole train running intact on its track, nose at s (m) */
export const runPose = (tr: Train, sNose: number, route: 0 | 1 | 2 = 0) => {
  tr.cars.forEach((c) => placeCar(c, sNose - c.offset, route));
  const pc = tr.cars[0].group; const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(pc.quaternion), right = new THREE.Vector3(1, 0, 0).applyQuaternion(pc.quaternion);
  const nose = pc.position.clone().addScaledVector(fwd, PCL / 2);
  tr.headGlow[0].position.copy(nose).addScaledVector(right, -0.75).setY(nose.y + 1.35);
  tr.headGlow[1].position.copy(nose).addScaledVector(right, 0.75).setY(nose.y + 1.35);
};

// ------------------------------------------------------------------ dust & debris
export type Dust = { group: THREE.Group; set: (k: number, t: number) => void };
export const makeDust = (): Dust => {
  const g = new THREE.Group(); const puffs: { sp: THREE.Sprite; p: THREE.Vector3; r: number; d: number }[] = [];
  seed = 77;
  for (let i = 0; i < 70; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex(), color: i % 3 ? "#cfc6b6" : "#a99f8f", transparent: true, depthWrite: false, opacity: 0 }));
    const s = SB - 120 * rnd() + 25, side = (rnd() - 0.5) * 22;
    puffs.push({ sp, p: lineAt(s, side, 1 + rnd() * 3), r: 8 + rnd() * 16, d: rnd() * 0.6 }); g.add(sp);
  }
  const set = (k: number, t: number) => puffs.forEach(({ sp, p, r, d }) => {
    const kk = Math.max(0, Math.min(1, (k - d * 0.5) / 0.5));
    sp.position.copy(p).add(new THREE.Vector3(0, kk * r * 0.45 + t * 0.4, 0));
    const s = r * (0.3 + kk * 1.1); sp.scale.set(s, s, 1);
    sp.material.opacity = kk * 0.55 * (k > 1.5 ? Math.max(0.35, 1 - (k - 1.5) * 0.2) : 1);
  });
  set(0, 0);
  return { group: g, set };
};

// ------------------------------------------------------------------ village, station, memorial, forest
export type Outdoor = { group: THREE.Group; sky: THREE.Mesh; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; bridge: Bridge; memorial: THREE.Group; blue: THREE.Sprite[] };
export const makeOutdoor = (): Outdoor => {
  seed = 11;
  const g = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat()); g.add(sky);
  // ground: heath meadow / sandy patches, procedural tint
  const gtex = canvasTex(1024, 1024, (x) => {
    seed = 3; x.fillStyle = "#6c7a3e"; x.fillRect(0, 0, 1024, 1024);
    const cols = ["#71813f", "#5f6e36", "#7d8649", "#8a8a55", "#a39a6a", "#58693a", "#6e6a42"];
    for (let i = 0; i < 380; i++) { x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(rnd() * 1024, rnd() * 1024, 20 + rnd() * 90, 14 + rnd() * 60, rnd() * 3, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  });
  gtex.wrapS = gtex.wrapT = THREE.RepeatWrapping; gtex.repeat.set(8, 8);
  const gmat = new THREE.MeshStandardMaterial({ map: gtex, roughness: 1 });
  gmat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vW;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
float n = vn(vW.xz * 1.3) * 0.45 + vn(vW.xz * 5.1) * 0.25 + vn(vW.xz * 0.05) * 0.6;
diffuseColor.rgb *= 0.70 + 0.45 * n;`);
  };
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000).rotateX(-Math.PI / 2), gmat));
  g.add(makeLine());
  const bridge = makeBridge(); g.add(bridge.group);
  // distance from the line (approx) for placement
  const lineDist = (x: number, z: number) => { let best = 1e9; for (let i = 0; i <= 300; i++) { const p = TRACK.getPointAt(i / 300); best = Math.min(best, Math.hypot(p.x - x, p.z - z)); } return best; };
  // forest: pines (cones on trunks) + birches (blobs)
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const blobG = new THREE.IcosahedronGeometry(1, 1);
  const trunkG = new THREE.CylinderGeometry(0.12, 0.18, 1, 5); trunkG.translate(0, 0.5, 0);
  const N = 22000;
  const crowns = new THREE.InstancedMesh(coneG, mat("#2f4a2a", { roughness: 1 }), N), trunks = new THREE.InstancedMesh(trunkG, mat("#6b4a33"), N);
  const birch = new THREE.InstancedMesh(blobG, mat("#5d7d33", { roughness: 1 }), 2500), btr = new THREE.InstancedMesh(trunkG, mat("#e8e4da"), 2500);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  let k = 0, kb = 0;
  const putPine = (x: number, z: number, s: number) => {
    if (k >= N) return; q.setFromAxisAngle(up, rnd() * 6.28);
    const h = 14 * s;
    m4.compose(new THREE.Vector3(x, h * 0.42, z), q, new THREE.Vector3(2.6 * s, h * 0.62, 2.6 * s)); crowns.setMatrixAt(k, m4);
    col.setHSL(0.28 + rnd() * 0.05, 0.32, 0.15 + rnd() * 0.07); crowns.setColorAt(k, col);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, h * 0.55, 1)); trunks.setMatrixAt(k, m4); k++;
  };
  const putBirch = (x: number, z: number, s: number) => {
    if (kb >= 2500) return; q.setFromAxisAngle(up, rnd() * 6.28);
    m4.compose(new THREE.Vector3(x, 7 * s, z), q, new THREE.Vector3(2.6 * s, 3.6 * s, 2.6 * s)); birch.setMatrixAt(kb, m4);
    col.setHSL(0.21 + rnd() * 0.05, 0.45, 0.28 + rnd() * 0.08); birch.setColorAt(kb, col);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(0.7, 7 * s, 0.7)); btr.setMatrixAt(kb, m4); kb++;
  };
  // forest blocks (value-noise mask) along the visible stretch, fields around the bridge and the village
  const hsh = (x: number, z: number) => { const v = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vnz = (x: number, z: number) => { const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    return (hsh(ix, iz) * (1 - sx) + hsh(ix + 1, iz) * sx) * (1 - sz) + (hsh(ix, iz + 1) * (1 - sx) + hsh(ix + 1, iz + 1) * sx) * sz; };
  const forest = (x: number, z: number) => vnz(x / 420, z / 420) * 0.7 + vnz(x / 130, z / 130) * 0.3;
  for (let i = 0; i < 90000 && k < N; i++) {
    const s = S0 - 1500 + rnd() * (S1 - S0 + 3000), side = (rnd() < 0.5 ? -1 : 1) * (22 + Math.pow(rnd(), 0.8) * 1300);
    const p = lineAt(s, side, 0);
    const dB = Math.hypot(p.x, p.z), dS = lineAt(STATION, 0).distanceTo(p);
    if (dB < 300 && Math.abs(side) < 260) continue;
    if (dS < 650) continue;
    const fm = forest(p.x, p.z) + (Math.abs(side) < 60 ? 0.12 : 0);
    if (fm < 0.5) { if (rnd() < 0.985) continue; }
    if (rnd() < 0.86) putPine(p.x, p.z, 0.75 + rnd() * 0.6); else putBirch(p.x, p.z, 0.8 + rnd() * 0.5);
  }
  // a few birches near the bridge, keeping the field views (south-west side) open
  for (let i = 0; i < 160; i++) { const s = SB + (rnd() - 0.5) * 600, side = (rnd() < 0.5 ? -1 : 1) * (30 + rnd() * 200); const p = lineAt(s, side, 0); if (Math.abs(side) < 30) continue; if (side < 0 && s < SB + 40 && s > SB - 200) continue; if (side > 20 && side < 80 && s < SB - 100 && s > SB - 260) continue; putBirch(p.x, p.z, 0.8 + rnd() * 0.5); }
  crowns.count = k; trunks.count = k; birch.count = kb; btr.count = kb;
  g.add(crowns, trunks, birch, btr);
  // village houses around the station + a church
  const wallMs = [mat("#d9cfbf"), mat("#b8806a"), mat("#e6e0d2"), mat("#a46a54")], roofM = mat("#7b2f25", { roughness: 0.8 }), roofD = mat("#4b4f55", { roughness: 0.8 });
  for (let i = 0; i < 170; i++) {
    const s = STATION + (rnd() - 0.5) * 1300, side = (rnd() < 0.5 ? -1 : 1) * (40 + rnd() * 600); const p = lineAt(s, side, 0);
    if (lineDist(p.x, p.z) < 35) continue;
    const h = new THREE.Group(); h.position.copy(p); h.rotation.y = rnd() * 3.2;
    const w = 8 + rnd() * 5, l = 10 + rnd() * 7;
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, 5.5, l), wallMs[i % 4]); box.position.y = 2.75; h.add(box);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.66, 4.2, 4, 1).rotateY(Math.PI / 4).scale(1, 1, l / w), i % 5 ? roofM : roofD); roof.position.y = 7.6; h.add(roof);
    g.add(h);
  }
  const church = new THREE.Group(); church.position.copy(lineAt(STATION + 250, -260, 0));
  const nave = new THREE.Mesh(new THREE.BoxGeometry(12, 9, 26), mat("#c9b8a2")); nave.position.y = 4.5; church.add(nave);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(6, 20, 6), mat("#c9b8a2")); tower.position.set(0, 10, -15); church.add(tower);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 14, 4), roofD); spire.position.set(0, 27, -15); spire.rotation.y = Math.PI / 4; church.add(spire);
  g.add(church);
  // station: platforms + building
  for (const side of [-6.8, 6.8]) {
    const pl = new THREE.Mesh(sweepS([[-1.6, 0], [1.6, 0], [1.6, 0.76], [-1.6, 0.76]], STATION - 160, STATION + 160, () => side, 10, 0.5), mat("#9e9a92")); g.add(pl);
  }
  const sb = new THREE.Mesh(new THREE.BoxGeometry(14, 7, 24), mat("#a4523e")); sb.position.copy(lineAt(STATION, 16, 3.5)); sb.lookAt(lineAt(STATION + 10, 16, 3.5)); g.add(sb);
  // memorial: 101 cherry trees in rows beside the line near the bridge (evening epilogue)
  const memorial = new THREE.Group();
  const cherry = new THREE.InstancedMesh(blobG, mat("#f2c6d2", { roughness: 1 }), 101), ctr = new THREE.InstancedMesh(trunkG, mat("#5a4033"), 101);
  for (let i = 0; i < 101; i++) {
    const row = Math.floor(i / 17), colI = i % 17; const p = lineAt(SB - 40 - colI * 7, -28 - row * 7, 0);
    q.setFromAxisAngle(up, i); m4.compose(p.clone().setY(3.1), q, new THREE.Vector3(1.5, 1.25, 1.5)); cherry.setMatrixAt(i, m4);
    col.setHSL(0.95, 0.35 + (i % 3) * 0.06, 0.8 + (i % 4) * 0.025); cherry.setColorAt(i, col);
    m4.compose(p, q, new THREE.Vector3(0.45, 2.4, 0.45)); ctr.setMatrixAt(i, m4);
  }
  memorial.add(cherry, ctr);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.6, 30), mat("#8d8a84")); wall.position.copy(lineAt(SB - 90, -20, 0.8)); wall.lookAt(lineAt(SB - 80, -20, 0.8)); memorial.add(wall);
  memorial.visible = false; g.add(memorial);
  // blue emergency lights (aftermath)
  const blue: THREE.Sprite[] = [];
  for (let i = 0; i < 18; i++) { const sp = glow("#3a6bff", 3.2); sp.position.copy(lineAt(SB - 140 + i * 14, (i % 2 ? 1 : -1) * (14 + (i % 3) * 5), 2.2)); sp.visible = false; g.add(sp); blue.push(sp); }
  const hemi = new THREE.HemisphereLight("#cfe0f2", "#5d6a3a", 1.0); g.add(hemi);
  const sun = new THREE.DirectionalLight("#fff1dc", 2.6); sun.position.set(0.35, 0.55, -0.75).multiplyScalar(200); g.add(sun);
  return { group: g, sky, sun, hemi, bridge, memorial, blue };
};

// ------------------------------------------------------------------ passenger saloon interior (car 1)
export type Saloon = { group: THREE.Group; scroll: (t: number) => void; spike: THREE.Mesh };
export const makeSaloon = (): Saloon => {
  const g = new THREE.Group();
  const L = 24, W = 2.8, H = 2.35;
  const wallM = mat("#e9e6df", { roughness: 0.8 }), floorM = mat("#4d5a6a", { roughness: 0.95 }), ceil = mat("#f4f3ef", { roughness: 0.7 });
  const room = new THREE.Mesh(new THREE.BoxGeometry(W, H, L), [wallM, wallM, ceil, floorM, wallM, wallM].map((m) => { const c = m.clone(); c.side = THREE.BackSide; return c; }));
  room.position.y = H / 2; g.add(room);
  // windows: scrolling landscape texture (pines rushing past)
  const c = document.createElement("canvas"); c.width = 2048; c.height = 256; const x = c.getContext("2d")!;
  const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#8fb4dc"); gr.addColorStop(0.5, "#cfdde6"); gr.addColorStop(0.52, "#56663a"); gr.addColorStop(1, "#3f4c2b"); x.fillStyle = gr; x.fillRect(0, 0, 2048, 256);
  seed = 9; for (let i = 0; i < 420; i++) { const px = rnd() * 2048, h = 60 + rnd() * 90; x.fillStyle = `hsl(${95 + rnd() * 20},30%,${14 + rnd() * 10}%)`; x.beginPath(); x.moveTo(px, 135 - h); x.lineTo(px + 14, 140); x.lineTo(px - 14, 140); x.fill(); }
  const wt = new THREE.CanvasTexture(c); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = THREE.RepeatWrapping;
  const winM = new THREE.MeshBasicMaterial({ map: wt });
  for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.82), winM); w.position.set(sx * (W / 2 - 0.01), 1.45, -L / 2 + 2 + i * 2.85); w.rotation.y = -sx * Math.PI / 2; g.add(w);
  }
  // seats 2+2 with headrest covers, armrests
  const seatM = mat("#3b5b8c", { roughness: 0.9 }), cover = mat("#f0efe8"), arm = mat("#4a4f57", { roughness: 0.6 });
  for (let r = 0; r < 12; r++) for (const sx of [-1, 1]) for (const o of [0.34, 0.92]) {
    const z = -L / 2 + 2.2 + r * 1.75, xx = sx * o;
    const s = new THREE.Group(); s.position.set(xx, 0, z);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.5), seatM); base.position.y = 0.47; s.add(base);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.78, 0.12), seatM); back.position.set(0, 0.92, 0.24); back.rotation.x = -0.1; s.add(back);
    const hc = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.13), cover); hc.position.set(0, 1.22, 0.21); s.add(hc);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.42), arm); a.position.set(0.29 * (o < 0.5 ? -sx : sx), 0.66, 0.02); s.add(a);
    g.add(s);
  }
  // luggage racks + ceiling lights
  for (const sx of [-1, 1]) { const rk = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, L - 1), mat("#b9bcc0", { metalness: 0.6, roughness: 0.35 })); rk.position.set(sx * (W / 2 - 0.25), 1.98, 0); g.add(rk); }
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 1.6), new THREE.MeshBasicMaterial({ color: "#fffaf0" })); l.position.set(0, H - 0.02, -L / 2 + 1.5 + i * 2.6); g.add(l); }
  // the steel piece through the floor and the armrest (row 6, right side, aisle seat)
  const sg = new THREE.BoxGeometry(0.11, 1.0, 0.07, 1, 6, 1); const pa = sg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pa.count; i++) { const y = pa.getY(i); pa.setX(i, pa.getX(i) * (1 - (y + 0.5) * 0.55) + Math.sin(y * 7) * 0.02); }
  sg.computeVertexNormals();
  const spike = new THREE.Mesh(sg, mat("#5b5f64", { metalness: 0.8, roughness: 0.45 }));
  spike.position.set(0.63, 0.42, -L / 2 + 2.2 + 6 * 1.75 + 0.02); spike.rotation.z = -0.18; spike.rotation.x = 0.1; g.add(spike);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#121416" })); hole.position.set(0.66, 0.012, spike.position.z); g.add(hole);
  g.add(new THREE.HemisphereLight("#ffffff", "#8a8f96", 1.3));
  const pl = new THREE.PointLight("#fff4e0", 6, 14); pl.position.set(0, 2.1, 0); g.add(pl);
  const scroll = (t: number) => { wt.offset.x = (t * 1.9) % 1; };
  return { group: g, scroll, spike };
};
