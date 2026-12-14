// Bad Aibling 3D world: single-track curve through a wooded valley before dawn, canal on the outside of the curve,
// two EMUs with headlights, a signal with a substitute-signal (three white lights), and a dark signal-box interior.
// Units: metres. Track curve in the XZ plane, bulging toward +Z. No logos or real liveries.
import * as THREE from "three";

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const TRACK = new THREE.CatmullRomCurve3(
  [[-1800, 0, -60], [-1100, 0, 0], [-600, 0, 120], [-250, 0, 300], [0, 0, 360], [250, 0, 300], [600, 0, 120], [1100, 0, 0], [1800, 0, -60]].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false, "centripetal",
);
export const TRACK_LEN = TRACK.getLength();
const SAMPLES = TRACK.getSpacedPoints(400);
const up = new THREE.Vector3(0, 1, 0);
/** point on the track at arc-length fraction u, offset `side` metres outward (outward = away from the curve centre) */
export const trackAt = (u: number, side = 0, y = 0) => {
  const p = TRACK.getPointAt(THREE.MathUtils.clamp(u, 0, 1));
  const t = TRACK.getTangentAt(THREE.MathUtils.clamp(u, 0, 1));
  const out = new THREE.Vector3(-t.z, 0, t.x).normalize(); // +Z at the apex
  return p.addScaledVector(out, side).setY(p.y + y);
};
export const tangentAt = (u: number) => TRACK.getTangentAt(THREE.MathUtils.clamp(u, 0, 1));

/** signed distance to track (positive = outside of the curve) */
const signedDist = (x: number, z: number) => {
  let best = 1e9, bi = 0;
  for (let i = 0; i < SAMPLES.length; i++) { const dx = SAMPLES[i].x - x, dz = SAMPLES[i].z - z; const d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
  const a = SAMPLES[Math.max(0, bi - 1)], b = SAMPLES[Math.min(SAMPLES.length - 1, bi + 1)];
  const tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
  const ox = -tz / l, oz = tx / l;
  const s = (x - SAMPLES[bi].x) * ox + (z - SAMPLES[bi].z) * oz;
  return { d: Math.sqrt(best), s };
};

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const CANAL_OFF = 46, CANAL_W = 16;
export const heightAt = (x: number, z: number) => {
  const { d, s } = signedDist(x, z);
  // wooded hill inside the curve, rolling land elsewhere
  let h = 38 * Math.exp(-((x / 420) ** 2 + ((z - 120) / 150) ** 2)) + 6 * Math.sin(x * 0.004 + 1.3) * Math.cos(z * 0.005) + 4 * Math.sin(x * 0.011 + z * 0.007);
  if (s > 0) h = h * 0.25 + (s > 140 ? 10 * smooth(140, 700, s) : 0); // flat valley floor outside (canal side)
  h *= smooth(7, 40, d);
  h -= 0.6 * (1 - smooth(4, 9, d));
  // canal bed on the outside, middle section only
  const inCanal = Math.abs(s - CANAL_OFF) < CANAL_W / 2 + 4 && Math.abs(x) < 1100;
  if (inCanal) h = Math.min(h, -2.5);
  return h;
};

const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });

const ribbon = (side0: number, side1: number, y: number, n: number, u0 = 0, u1 = 1) => {
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = u0 + (u1 - u0) * (i / n);
    const a = trackAt(u, side0, y), b = trackAt(u, side1, y);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z); uv.push(0, i, 1, i);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};

export const glowTex = (() => {
  let tex: THREE.CanvasTexture | null = null;
  return () => {
    if (tex) return tex;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.12, "rgba(255,255,255,0.75)"); gr.addColorStop(0.35, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    tex = new THREE.CanvasTexture(c);
    return tex;
  };
})();
export const glow = (color: string, size: number, opacity = 1) => {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity, fog: false }));
  sp.scale.set(size, size, 1);
  return sp;
};

const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { dawn: { value: 0.35 } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float dawn; varying vec3 vP;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
    void main(){
      float y = max(vP.y, 0.0);
      vec3 top = vec3(0.015,0.025,0.06), mid = vec3(0.07,0.10,0.19), hor = vec3(0.16,0.17,0.26);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, y)); c = mix(c, top, smoothstep(0.18, 0.7, y));
      float east = max(dot(normalize(vec3(vP.x,0.0,vP.z)), vec3(1.0,0.0,-0.25)), 0.0);
      c += vec3(0.55,0.25,0.12) * dawn * pow(east, 3.0) * exp(-y*14.0);
      vec3 q = floor(vP*380.0); c += vec3(step(0.998, h(q))) * smoothstep(0.15,0.5,y) * 0.6;
      gl_FragColor = vec4(c, 1.0);
    }`,
});

// ------------------------------------------------------------------ train (EMU, three articulated cars)
export type Train = { group: THREE.Group; cars: THREE.Group[]; head: THREE.SpotLight; target: THREE.Object3D; headGlow: THREE.Sprite[]; place: (uHead: number, dir: 1 | -1) => void; glowScale: (k: number) => void };
const CAR = 19.5, GAP = 0.9;

const bodyGeo = (len: number) => {
  const w = 1.45, h = 3.7, r = 0.7;
  const s = new THREE.Shape();
  s.moveTo(-w, 0.5); s.lineTo(w, 0.5); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  return g;
};

const makeCar = (cab: boolean) => {
  const g = new THREE.Group();
  const white = mat("#dfe3e8", { roughness: 0.45, metalness: 0.15 }), dark = mat("#0d1217", { roughness: 0.25, metalness: 0.3 }), skirt = mat("#2a3038"), blue = mat("#1d3f8c", { roughness: 0.5 });
  const body = new THREE.Mesh(bodyGeo(CAR), white); g.add(body);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.96, 1.05, CAR - 1.2), dark); band.position.set(0, 2.35, 0); g.add(band);
  // lit interior strip behind the windows
  const lit = new THREE.Mesh(new THREE.BoxGeometry(2.98, 0.7, CAR - 2.4), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd08a").multiplyScalar(1.6), fog: true }));
  lit.position.set(0, 2.38, 0); g.add(lit);
  // window mullions
  for (let i = -4; i <= 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.9, 0.18), dark); m.position.set(0, 2.38, i * 2.0); g.add(m); }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.97, 0.35, CAR), blue); stripe.position.set(0, 1.05, 0); g.add(stripe);
  const sk = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.7, CAR - 1), skirt); sk.position.set(0, 0.35, 0); g.add(sk);
  const roofBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 5), skirt); roofBox.position.set(0, 3.9, 3); g.add(roofBox);
  if (cab) {
    // slanted, tapered nose (FLIRT-like): a box whose front face is narrowed and pulled down
    const ng = new THREE.BoxGeometry(2.9, 3.2, 3.0, 4, 4, 2);
    const pa = ng.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const z = pa.getZ(i) + 1.5, y = pa.getY(i) + 1.6, x = pa.getX(i); // z 0..3 (front = 3), y 0..3.2
      const k = z / 3;
      pa.setX(i, x * (1 - 0.18 * k * k));
      pa.setY(i, 0.5 + y * (1 - 0.32 * k * Math.max(0, (y - 1.2) / 2)));
      pa.setZ(i, CAR / 2 + z - (y > 1.6 ? (y - 1.6) * 0.75 * k : 0));
    }
    ng.computeVertexNormals();
    const nose = new THREE.Mesh(ng, white); g.add(nose);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.15), new THREE.MeshStandardMaterial({ color: "#05080b", roughness: 0.15, metalness: 0.8 }));
    wind.position.set(0, 2.85, CAR / 2 + 2.35); wind.rotation.x = -0.62; g.add(wind);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.5, 0.6), skirt); bumper.position.set(0, 0.6, CAR / 2 + 2.8); g.add(bumper);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.3, 0.2), blue); accent.position.set(0, 1.25, CAR / 2 + 2.95); g.add(accent);
  }
  return g;
};

export const makeTrain = (): Train => {
  const group = new THREE.Group();
  const cars = [makeCar(true), makeCar(false), makeCar(true)];
  cars[2].rotation.y = Math.PI; // rear cab faces backwards (handled in place())
  cars.forEach((c) => group.add(c));
  const target = new THREE.Object3D(); group.add(target);
  const head = new THREE.SpotLight("#fff2dc", 900, 260, 0.32, 0.55, 1.6);
  group.add(head);
  head.target = target;
  const headGlow = [glow("#fff4e0", 3.2), glow("#fff4e0", 3.2), glow("#fff4e0", 2.2)];
  const tail = [glow("#ff2a1a", 1.3), glow("#ff2a1a", 1.3)];
  [...headGlow, ...tail].forEach((s) => group.add(s));
  const place = (uHead: number, dir: 1 | -1) => {
    const du = (CAR + GAP) / TRACK_LEN;
    cars.forEach((c, i) => {
      const uc = uHead - dir * du * (i + 0.5);
      const p = trackAt(uc, 0, 0.45);
      const t = tangentAt(uc).multiplyScalar(dir);
      c.position.copy(p);
      c.lookAt(p.clone().add(t));
      if (i === 2) c.rotateY(Math.PI);
    });
    const front = cars[0];
    const fwd = tangentAt(uHead).multiplyScalar(dir);
    const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
    const nose = front.position.clone().addScaledVector(fwd, CAR / 2 + 3.0);
    headGlow[0].position.copy(nose).addScaledVector(right, -0.85).setY(nose.y + 0.75);
    headGlow[1].position.copy(nose).addScaledVector(right, 0.85).setY(nose.y + 0.75);
    headGlow[2].position.copy(nose).addScaledVector(fwd, -1.6).setY(nose.y + 3.3);
    head.position.copy(nose).setY(nose.y + 1.4);
    target.position.copy(nose).addScaledVector(fwd, 60).setY(0);
    const back = cars[2];
    const bwd = fwd.clone().negate();
    const tailP = back.position.clone().addScaledVector(bwd, CAR / 2 + 2.9);
    tail[0].position.copy(tailP).addScaledVector(right, -0.9).setY(tailP.y + 0.9);
    tail[1].position.copy(tailP).addScaledVector(right, 0.9).setY(tailP.y + 0.9);
  };
  const base = [...headGlow, ...tail].map((s) => s.scale.x);
  const glowScale = (k: number) => [...headGlow, ...tail].forEach((s, i) => s.scale.set(base[i] * k, base[i] * k, 1));
  return { group, cars, head, target, headGlow, place, glowScale };
};

// ------------------------------------------------------------------ signal with substitute signal (Zs 1)
export type Signal = { group: THREE.Group; red: THREE.Sprite; redLamp: THREE.Mesh; zs: THREE.Sprite[]; zsLamps: THREE.Mesh[] };
export const makeSignal = (): Signal => {
  const g = new THREE.Group();
  const black = mat("#111418", { roughness: 0.6 }), grey = mat("#5b6470", { roughness: 0.7 });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 10), grey); mast.position.y = 2.6; g.add(mast);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.9, 0.12), black); screen.position.set(0, 4.9, 0.1); g.add(screen);
  const hood = (y: number) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 16, 1, true, Math.PI, Math.PI), black); h.rotation.x = Math.PI / 2; h.position.set(0, y + 0.18, 0.3); g.add(h); };
  const lamp = (x: number, y: number, r: number, color: string) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, 0.17); g.add(m); return m; };
  const redLamp = lamp(0, 5.3, 0.16, "#ff2a18"); hood(5.3);
  lamp(0, 4.85, 0.16, "#1b2a1e"); hood(4.85);
  // Zs 1: three white lamps in a triangle below
  const zsLamps = [lamp(0, 4.35, 0.07, "#333"), lamp(-0.22, 4.0, 0.07, "#333"), lamp(0.22, 4.0, 0.07, "#333")];
  const red = glow("#ff2a18", 1.1); red.position.set(0, 5.3, 0.3); g.add(red);
  const zs = zsLamps.map((l) => { const s = glow("#f4f6ff", 0.7); s.position.copy(l.position).setZ(0.3); g.add(s); return s; });
  return { group: g, red, redLamp, zs, zsLamps };
};

// ------------------------------------------------------------------ signal box interior
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export type Room = { group: THREE.Group; phone: THREE.Group; screen: THREE.Mesh; panel: THREE.Mesh; screenTex: THREE.CanvasTexture; drawScreen: (t: number) => void };
export const makeRoom = (): Room => {
  const g = new THREE.Group();
  const wallM = mat("#3c4440", { roughness: 0.95 }), floorM = mat("#2a2622"), deskM = mat("#4a3f34", { roughness: 0.7 }), metal = mat("#6d747c", { roughness: 0.5, metalness: 0.4 });
  const room = new THREE.Mesh(new THREE.BoxGeometry(7, 3.2, 6), [wallM, wallM, wallM, floorM, wallM, wallM].map((m) => { const c = m.clone(); c.side = THREE.BackSide; return c; }));
  room.position.y = 1.6; g.add(room);
  // window to the dawn on the back wall (-z)
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, "#0b1430"); gr.addColorStop(0.7, "#27324f"); gr.addColorStop(1, "#4a3a44"); x.fillStyle = gr; x.fillRect(0, 0, 256, 128);
    x.fillStyle = "#05070a"; for (let i = 0; i < 40; i++) { const px = i * 7 + (i % 3) * 3; const ph = 30 + (i * 37) % 40; x.beginPath(); x.moveTo(px - 8, 128); x.lineTo(px, 128 - ph); x.lineTo(px + 8, 128); x.fill(); }
    x.fillStyle = "#ffcc88"; x.fillRect(60, 110, 2, 2); x.fillRect(190, 112, 2, 2);
  }) }));
  win.position.set(-1.2, 1.9, -2.99); g.add(win);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.3, 0.05), metal); frame.position.set(-1.2, 1.9, -2.97); g.add(frame);
  // track diagram panel on the right wall
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.1), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 330, (x) => {
    x.fillStyle = "#1c2520"; x.fillRect(0, 0, 1024, 330);
    x.strokeStyle = "#cfd8d2"; x.lineWidth = 6;
    x.beginPath(); x.moveTo(20, 170); x.lineTo(1004, 170); x.stroke();
    x.beginPath(); x.moveTo(120, 170); x.lineTo(170, 110); x.lineTo(330, 110); x.lineTo(380, 170); x.stroke();
    x.beginPath(); x.moveTo(650, 170); x.lineTo(700, 230); x.lineTo(860, 230); x.lineTo(910, 170); x.stroke();
    x.font = "bold 26px sans-serif"; x.fillStyle = "#cfd8d2"; x.fillText("Bad Aibling", 160, 80); x.fillText("→ Kolbermoor", 820, 80);
    const lampC = (cx: number, cy: number, c: string) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, 9, 0, Math.PI * 2); x.fill(); };
    lampC(400, 140, "#ff3b2a"); lampC(630, 200, "#ff3b2a"); lampC(100, 200, "#38e07b"); lampC(940, 140, "#38e07b");
    x.fillStyle = "#ffcf5a"; x.fillRect(430, 164, 190, 12); // occupied section
    for (let i = 0; i < 26; i++) { lampC(40 + i * 37, 300, i % 5 === 0 ? "#ffcf5a" : "#3c4a42"); }
  }) }));
  panel.rotation.y = -Math.PI / 2; panel.position.set(3.49, 1.9, -0.6); g.add(panel);
  // desk with console
  const desk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1.1), deskM); desk.position.set(0.6, 0.78, -1.3); g.add(desk);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.75, 0.9), mat("#25221f")); legs.position.set(0.6, 0.38, -1.35); g.add(legs);
  const console1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 0.5), mat("#2f3a35")); console1.position.set(0.2, 0.9, -1.6); console1.rotation.x = 0.35; g.add(console1);
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.02, 0.07), new THREE.MeshBasicMaterial({ color: i === 4 ? "#ff4b3e" : i % 3 === 0 ? "#ffcf5a" : "#9fb3a8" })); b.position.set(-0.4 + i * 0.1, 0.99, -1.55); b.rotation.x = 0.35; g.add(b); }
  const handset = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.07), mat("#111")); handset.position.set(1.2, 0.86, -1.6); g.add(handset);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), mat("#8a2c22", { roughness: 0.5 })); mug.position.set(1.55, 0.87, -1.15); g.add(mug);
  // phone lying slightly raised on the desk edge
  const phone = new THREE.Group();
  const bodyP = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.009, 0.16), mat("#0b0c0e", { roughness: 0.3, metalness: 0.6 })); phone.add(bodyP);
  const screenCanvas = document.createElement("canvas"); screenCanvas.width = 240; screenCanvas.height = 480;
  const screenTex = new THREE.CanvasTexture(screenCanvas); screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.15), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.rotation.x = -Math.PI / 2; screen.position.y = 0.0051; phone.add(screen);
  phone.position.set(0.55, 0.835, -1.05); phone.rotation.set(0.18, 0.35, 0); g.add(phone);
  const drawScreen = (t: number) => {
    const x = screenCanvas.getContext("2d")!;
    const gr = x.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, "#2a0f5c"); gr.addColorStop(1, "#0d3a6e"); x.fillStyle = gr; x.fillRect(0, 0, 240, 480);
    for (let i = 0; i < 14; i++) { const px = (i * 53 + t * 40 * (1 + (i % 3))) % 260 - 10, py = (i * 97 + t * 25 * (i % 2 ? 1 : -1) + 480) % 480; x.fillStyle = ["#ff5cf0", "#5cf3ff", "#ffd35c", "#7dff8a"][i % 4]; x.globalAlpha = 0.85; x.beginPath(); x.arc(px, py, 6 + (i % 4) * 3, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1; x.fillStyle = "rgba(255,255,255,0.85)"; x.fillRect(20, 24, 200 * (0.35 + 0.3 * Math.abs(Math.sin(t * 0.7))), 12);
    x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = 2; x.strokeRect(20, 24, 200, 12);
    x.fillStyle = "rgba(255,255,255,0.9)"; x.beginPath(); x.arc(120, 400, 34, 0, Math.PI * 2); x.fill();
    screenTex.needsUpdate = true;
  };
  drawScreen(0);
  const phoneLight = new THREE.PointLight("#8f6bff", 2.2, 1.6, 1.5); phoneLight.position.set(0.55, 0.95, -1.05); g.add(phoneLight);
  const panelLight = new THREE.PointLight("#bfe0c8", 1.2, 4, 1.5); panelLight.position.set(2.8, 1.9, -0.6); g.add(panelLight);
  const winLight = new THREE.PointLight("#5f78b8", 1.4, 6, 1.4); winLight.position.set(-1.2, 1.9, -2.2); g.add(winLight);
  g.add(new THREE.AmbientLight("#1a2030", 0.35));
  // chair silhouette
  const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), mat("#1a1c20")); chair.position.set(0.6, 0.5, -0.4); g.add(chair);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.06), mat("#1a1c20")); back.position.set(0.6, 0.85, -0.15); g.add(back);
  return { group: g, phone, screen, panel, screenTex, drawScreen };
};

// ------------------------------------------------------------------ the outdoor world
export type Outdoor = { group: THREE.Group; sky: THREE.Mesh };
export const makeOutdoor = (): Outdoor => {
  seed = 11;
  const g = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat()); g.add(sky);
  // terrain
  const terr = new THREE.PlaneGeometry(5200, 3400, 220, 150); terr.rotateX(-Math.PI / 2); terr.translate(0, 0, 250);
  const p = terr.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h);
    const k = 0.55 + 0.45 * rnd(); const c = h < -1.5 ? [0.08, 0.09, 0.08] : [0.17 * k, 0.2 * k, 0.15 * k];
    col.set(c, i * 3);
  }
  terr.setAttribute("color", new THREE.BufferAttribute(col, 3)); terr.computeVertexNormals();
  g.add(new THREE.Mesh(terr, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })));
  // canal water
  const water = new THREE.Mesh(ribbon(CANAL_OFF - CANAL_W / 2, CANAL_OFF + CANAL_W / 2, -1.4, 300, 0.22, 0.78), new THREE.MeshStandardMaterial({ color: "#0f1a26", roughness: 0.12, metalness: 0.6 }));
  g.add(water);
  // ballast, sleepers, rails
  g.add(new THREE.Mesh(ribbon(-2.6, 2.6, 0.12, 600), mat("#5a5651")));
  const sleeperG = new THREE.BoxGeometry(2.6, 0.16, 0.26);
  const n = Math.floor(TRACK_LEN / 0.65);
  const sleepers = new THREE.InstancedMesh(sleeperG, mat("#6f6a63"), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const u = i / n; const pnt = trackAt(u, 0, 0.25); const t = tangentAt(u);
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(t.x, 0, t.z).normalize());
    m4.compose(pnt, q, new THREE.Vector3(1, 1, 1)); sleepers.setMatrixAt(i, m4);
  }
  g.add(sleepers);
  const railM = mat("#9aa3ab", { roughness: 0.3, metalness: 0.9 });
  for (const s of [-0.72, 0.72]) {
    const pts = Array.from({ length: 700 }, (_, i) => trackAt(i / 699, s, 0.42));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 1400, 0.05, 5, false), railM));
  }
  // catenary masts + wire
  const mastM = mat("#4a5058", { roughness: 0.7, metalness: 0.3 });
  for (let d = 0; d < TRACK_LEN; d += 58) {
    const u = d / TRACK_LEN; const base = trackAt(u, 3.6, 0);
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.22, 7.2, 0.22), mastM); mast.position.copy(base).setY(3.6); g.add(mast);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.4), mastM);
    const tip = trackAt(u, 1.9, 6.4); arm.position.copy(tip); arm.lookAt(base.clone().setY(6.4)); g.add(arm);
  }
  const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 900 }, (_, i) => trackAt(i / 899, 0, 5.6))), new THREE.LineBasicMaterial({ color: "#2b2f35" }));
  g.add(wire);
  // trees: dense conifers on the hill inside the curve, scattered elsewhere
  const treeG = new THREE.ConeGeometry(1, 1, 7); treeG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.12, 0.16, 1, 5); trunkG.translate(0, 0.5, 0);
  const N = 5200;
  const trees = new THREE.InstancedMesh(treeG, mat("#16241b"), N);
  const trunks = new THREE.InstancedMesh(trunkG, mat("#2a2018"), N);
  let k = 0;
  const tc = new THREE.Color();
  while (k < N) {
    const x = (rnd() - 0.5) * 4200, z = -900 + rnd() * 2000;
    const { d, s } = signedDist(x, z);
    if (d < 11) continue;
    const onHill = s < 0;
    if (!onHill && rnd() > 0.25) continue;
    if (!onHill && Math.abs(s - CANAL_OFF) < CANAL_W) continue;
    const h = heightAt(x, z);
    const tall = 14 + rnd() * 14, wid = 2.6 + rnd() * 2.2;
    m4.compose(new THREE.Vector3(x, h + 2.5, z), new THREE.Quaternion(), new THREE.Vector3(wid, tall, wid)); trees.setMatrixAt(k, m4);
    tc.setHSL(0.36 + rnd() * 0.06, 0.25, 0.07 + rnd() * 0.06); trees.setColorAt(k, tc);
    m4.compose(new THREE.Vector3(x, h, z), new THREE.Quaternion(), new THREE.Vector3(1, 3, 1)); trunks.setMatrixAt(k, m4);
    k++;
  }
  g.add(trees, trunks);
  // a few distant farm lights
  for (let i = 0; i < 30; i++) { const x = (rnd() - 0.5) * 4000, z = 500 + rnd() * 1200; const s = glow("#ffbf73", 4 + rnd() * 4, 0.8); s.position.set(x, heightAt(x, z) + 3, z); g.add(s); }
  // lights: pre-dawn
  g.add(new THREE.HemisphereLight("#4a62a0", "#101418", 0.95));
  const dawn = new THREE.DirectionalLight("#ffa070", 0.35); dawn.position.set(1, 0.15, -0.3).multiplyScalar(100); g.add(dawn);
  const moon = new THREE.DirectionalLight("#8aa4e0", 0.35); moon.position.set(-0.4, 1, 0.3).multiplyScalar(100); g.add(moon);
  return { group: g, sky };
};
