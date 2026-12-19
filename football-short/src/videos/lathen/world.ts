// Lathen 3D world: an elevated concrete maglev guideway across flat Emsland fields on a hazy September morning,
// a three-section maglev vehicle (generic, no livery/logos), a yellow diesel maintenance vehicle with amber beacons,
// hedgerows, farms, wind turbines, and a control-centre interior. Units: metres. Guideway in the XZ plane.
import * as THREE from "three";

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

export const GH = 6.2; // guideway top above ground
export const TRACK = new THREE.CatmullRomCurve3(
  [[-3200, 0, 420], [-2200, 0, 260], [-1200, 0, 60], [-500, 0, -20], [0, 0, 0], [500, 0, 60], [1200, 0, 200], [2200, 0, 180], [3200, 0, 0]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  false, "centripetal",
);
export const TRACK_LEN = TRACK.getLength();
const up = new THREE.Vector3(0, 1, 0);
const cl = (u: number) => THREE.MathUtils.clamp(u, 0, 1);
export const tangentAt = (u: number) => TRACK.getTangentAt(cl(u));
/** point at arc fraction u, `side` metres to the right of travel (+u direction), `y` above ground */
export const trackAt = (u: number, side = 0, y = 0) => {
  const p = TRACK.getPointAt(cl(u)), t = TRACK.getTangentAt(cl(u));
  const right = new THREE.Vector3(-t.z, 0, t.x).normalize();
  return p.addScaledVector(right, side).setY(y);
};
export const rightAt = (u: number) => { const t = tangentAt(u); return new THREE.Vector3(-t.z, 0, t.x).normalize(); };
export const M = (m: number) => m / TRACK_LEN; // metres -> track fraction

const mat = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...o });

/** sweep a closed 2D profile (x = right, y = up) along the guideway between u0..u1; flat-shaded */
const sweep = (profile: [number, number][], n: number, u0 = 0, u1 = 1, yBase = 0) => {
  const pos: number[] = [];
  const ring = (u: number) => { const p = trackAt(u, 0, 0), r = rightAt(u); return profile.map(([x, y]) => p.clone().addScaledVector(r, x).setY(yBase + y)); };
  let prev = ring(u0);
  for (let i = 1; i <= n; i++) {
    const cur = ring(u0 + (u1 - u0) * (i / n));
    for (let j = 0; j < profile.length; j++) {
      const a = prev[j], b = prev[(j + 1) % profile.length], c = cur[j], d = cur[(j + 1) % profile.length];
      pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
    }
    prev = cur;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};
const ribbon = (side0: number, side1: number, y: number, n: number) => {
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = trackAt(u, side0, y), b = trackAt(u, side1, y);
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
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
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};

// ------------------------------------------------------------------ sky (morning haze, or late-evening for the epilogue)
export const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { evening: { value: 0 }, sunDir: { value: new THREE.Vector3(0.55, 0.16, -0.82).normalize() } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `uniform float evening; uniform vec3 sunDir; varying vec3 vP;
    void main(){
      float y = max(vP.y, 0.0);
      vec3 top = mix(vec3(0.33,0.47,0.66), vec3(0.16,0.17,0.30), evening);
      vec3 hor = mix(vec3(0.80,0.80,0.76), vec3(0.95,0.55,0.32), evening);
      vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.55, y), 0.7));
      float s = max(dot(vP, normalize(sunDir)), 0.0);
      c += mix(vec3(1.0,0.86,0.62), vec3(1.0,0.5,0.22), evening) * (pow(s, 6.0) * 0.35 + pow(s, 900.0) * 3.0);
      c = mix(c, hor, exp(-y * 22.0) * 0.6);
      gl_FragColor = vec4(c, 1.0);
    }`,
});

// ------------------------------------------------------------------ guideway
const BEAM: [number, number][] = [[-1.45, 0], [1.45, 0], [1.45, -0.42], [0.95, -0.55], [0.7, -2.2], [-0.7, -2.2], [-0.95, -0.55], [-1.45, -0.42]];

const makeGuideway = () => {
  const g = new THREE.Group();
  const concrete = mat("#b8b6ae", { roughness: 0.85 }), dark = mat("#5d6066", { roughness: 0.6, metalness: 0.4 });
  g.add(new THREE.Mesh(sweep(BEAM, 1400, 0, 1, GH), concrete));
  // stator packs / side rails under the top slab edges (dark steel strip)
  for (const s of [-1, 1]) g.add(new THREE.Mesh(sweep([[s * 1.46, -0.05], [s * 1.52, -0.05], [s * 1.52, -0.4], [s * 1.46, -0.4]], 1400, 0, 1, GH), dark));
  // joints every 31 m + pillars
  const SP = 31, n = Math.floor(TRACK_LEN / SP);
  const pillarG = new THREE.BoxGeometry(1.1, 1, 1.5); pillarG.translate(0, 0.5, 0);
  const capG = new THREE.BoxGeometry(2.1, 0.5, 1.9);
  const footG = new THREE.BoxGeometry(2.6, 0.3, 2.6);
  const pil = new THREE.InstancedMesh(pillarG, mat("#a9a79f", { roughness: 0.9 }), n);
  const cap = new THREE.InstancedMesh(capG, concrete, n);
  const foot = new THREE.InstancedMesh(footG, mat("#8d8b84"), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const u = (i * SP + 6) / TRACK_LEN, p = trackAt(u), t = tangentAt(u);
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(t.x, 0, t.z).normalize());
    m4.compose(p.clone().setY(0), q, new THREE.Vector3(1, GH - 2.45, 1)); pil.setMatrixAt(i, m4);
    m4.compose(p.clone().setY(GH - 2.45), q, new THREE.Vector3(1, 1, 1)); cap.setMatrixAt(i, m4);
    m4.compose(p.clone().setY(0.1), q, new THREE.Vector3(1, 1, 1)); foot.setMatrixAt(i, m4);
  }
  g.add(pil, cap, foot);
  // soft shadow strip on the ground under the beam (cheap contact shadow)
  const sh = new THREE.Mesh(ribbon(-4.5, 4.5, 0.06, 900), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.22, depthWrite: false }));
  g.add(sh);
  // service road beside the guideway
  g.add(new THREE.Mesh(ribbon(7, 10.5, 0.05, 900), mat("#8e8a80", { roughness: 1 })));
  return g;
};

// ------------------------------------------------------------------ ground: patchwork fields
const fieldTex = () => canvasTex(2048, 2048, (x) => {
  seed = 41;
  x.fillStyle = "#6f7d45"; x.fillRect(0, 0, 2048, 2048);
  const cols = ["#7d8a48", "#6a7a3d", "#8f8a52", "#a99a5c", "#6b5a3e", "#5f6f3a", "#86914f", "#9b8c55", "#56663a", "#776b49"];
  for (let i = 0; i < 520; i++) {
    const cx = rnd() * 2048, cy = rnd() * 2048, w = 40 + rnd() * 130, h = 25 + rnd() * 90, a = (rnd() - 0.5) * 0.25 + (i % 2 ? 0 : Math.PI / 2);
    x.save(); x.translate(cx, cy); x.rotate(a);
    x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(-w / 2, -h / 2, w, h);
    x.globalAlpha = 0.18; x.strokeStyle = "#2f3a22"; x.lineWidth = 1;
    for (let k = -w / 2; k < w / 2; k += 3) { x.beginPath(); x.moveTo(k, -h / 2); x.lineTo(k, h / 2); x.stroke(); } // furrows
    x.globalAlpha = 1; x.restore();
  }
  // farm tracks
  x.strokeStyle = "#8f8a74"; x.lineWidth = 1.2;
  for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(rnd() * 2048, 0); x.lineTo(rnd() * 2048, 2048); x.stroke(); }
});

// ------------------------------------------------------------------ maglev vehicle (three sections, wraps the beam)
export type Vehicle = { group: THREE.Group; place: (uHead: number, dir: 1 | -1, lift?: number) => void; glowScale: (k: number) => void; headGlow: THREE.Sprite[] };
const SEC = 25.5, VG = 0.6;

const bodyShape = () => {
  const w = 1.85, h = 3.2, r = 1.05, b = 0.0;
  const s = new THREE.Shape();
  s.moveTo(-w, b); s.lineTo(w, b); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h + 0.12); s.lineTo(-w + r, h + 0.12); s.quadraticCurveTo(-w, h, -w, h - r); s.closePath();
  return s;
};
const makeSection = (nose: boolean, tail: boolean) => {
  const g = new THREE.Group();
  const white = mat("#eceef0", { roughness: 0.35, metalness: 0.1 }), glass = mat("#26323d", { roughness: 0.08, metalness: 0.85 }),
    grey = mat("#8b949e", { roughness: 0.5, metalness: 0.3 }), under = mat("#3a3f46", { roughness: 0.7 });
  const L = SEC;
  const geo = new THREE.ExtrudeGeometry(bodyShape(), { depth: L, bevelEnabled: false }); geo.translate(0, 0, -L / 2);
  g.add(new THREE.Mesh(geo, white));
  const band = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.85, L - 2.2), glass); band.position.set(0, 2.15, 0); g.add(band);
  for (let i = -5; i <= 5; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.9, 0.22), white); m.position.set(0, 2.15, i * 2.1); g.add(m); }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.73, 0.16, L), grey); stripe.position.set(0, 1.05, 0); g.add(stripe);
  // levitation skirts wrapping the beam: outer walls + inward hooks below the top slab
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.25, L - 0.8), under); wall.position.set(s * 1.72, -0.55, 0); g.add(wall);
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, L - 0.8), under); hook.position.set(s * 1.45, -1.08, 0); g.add(hook);
  }
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, L - 0.6), under); floor.position.set(0, 0.0, 0); g.add(floor);
  const capEnd = (front: boolean) => {
    // aerodynamic nose: tapered box deformed into a long rounded wedge
    const ng = new THREE.BoxGeometry(3.7, 3.3, 6.5, 6, 6, 8);
    const pa = ng.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), y = pa.getY(i) + 1.65, z = pa.getZ(i) + 3.25; // z 0..6.5 (tip = 6.5)
      const k = z / 6.5;
      const yy = y * (1 - 0.72 * k ** 1.6 * Math.min(1, y / 3.3)) + 0.15 * k;
      const xx = x * (1 - 0.38 * k ** 2) * (1 - 0.25 * k * Math.max(0, (y - 1.6) / 1.7));
      pa.setXYZ(i, xx, yy, L / 2 + z);
    }
    ng.computeVertexNormals();
    const m = new THREE.Mesh(ng, white);
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), glass);
    wind.position.set(0, 2.25, L / 2 + 2.35); wind.rotation.x = -0.95; g.add(wind);
    const lights = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.1), new THREE.MeshBasicMaterial({ color: front ? "#fff6e6" : "#ff3322" }));
    lights.position.set(0, 0.85, L / 2 + 5.5); g.add(lights);
    g.add(m);
    if (!front) g.children.slice(-3).forEach((c) => { c.position.z = -c.position.z; c.rotation.y = Math.PI; });
  };
  if (nose) capEnd(true);
  if (tail) capEnd(false);
  return g;
};

export const makeVehicle = (): Vehicle => {
  const group = new THREE.Group();
  const secs = [makeSection(true, false), makeSection(false, false), makeSection(false, true)];
  secs.forEach((s) => group.add(s));
  const headGlow = [glow("#fff6e6", 2.4), glow("#fff6e6", 2.4)];
  headGlow.forEach((h) => group.add(h));
  const place = (uHead: number, dir: 1 | -1, lift = 1) => {
    secs.forEach((s, i) => {
      const uc = uHead - dir * M(SEC + VG) * (i + 0.5);
      const p = trackAt(uc, 0, GH + 0.012 * lift); // ~1 cm hover gap
      const t = tangentAt(uc).multiplyScalar(dir);
      s.position.copy(p); s.lookAt(p.clone().add(t));
    });
    const fwd = tangentAt(uHead).multiplyScalar(dir), right = new THREE.Vector3().crossVectors(fwd, up).normalize();
    const nose = secs[0].position.clone().addScaledVector(fwd, SEC / 2 + 5.6);
    headGlow[0].position.copy(nose).addScaledVector(right, -0.9).setY(nose.y + 0.85);
    headGlow[1].position.copy(nose).addScaledVector(right, 0.9).setY(nose.y + 0.85);
  };
  const base = headGlow.map((s) => s.scale.x);
  const glowScale = (k: number) => headGlow.forEach((s, i) => s.scale.set(base[i] * k, base[i] * k, 1));
  return { group, place, glowScale, headGlow };
};

// ------------------------------------------------------------------ maintenance vehicle (yellow, amber beacons)
export type Work = { group: THREE.Group; place: (u: number, dir: 1 | -1) => void; beacons: (t: number, k?: number) => void };
export const makeWorkCar = (): Work => {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const yellow = mat("#f0b311", { roughness: 0.55 }), dark = mat("#22262b", { roughness: 0.6 }), glass = mat("#2b3a46", { roughness: 0.1, metalness: 0.8 });
  const L = 15;
  const box = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.7, L), yellow); box.position.y = 1.0; body.add(box);
  for (const z of [-1, 1]) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 3.2), yellow); cab.position.set(0, 2.6, z * (L / 2 - 1.7)); body.add(cab);
    const w = new THREE.Mesh(new THREE.BoxGeometry(3.22, 0.75, 3.0), glass); w.position.set(0, 2.75, z * (L / 2 - 1.7)); body.add(w);
    const fw = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), glass); fw.position.set(0, 2.75, z * (L / 2 - 0.09)); if (z < 0) fw.rotation.y = Math.PI; body.add(fw);
    const stripes = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.9), new THREE.MeshStandardMaterial({ map: canvasTex(256, 64, (x) => {
      x.fillStyle = "#f0b311"; x.fillRect(0, 0, 256, 64); x.fillStyle = "#16181b";
      for (let i = -2; i < 12; i++) { x.beginPath(); x.moveTo(i * 28, 64); x.lineTo(i * 28 + 14, 64); x.lineTo(i * 28 + 46, 0); x.lineTo(i * 28 + 32, 0); x.fill(); }
    }), roughness: 0.6 }));
    stripes.position.set(0, 0.95, z * (L / 2 + 0.01)); if (z < 0) stripes.rotation.y = Math.PI; body.add(stripes);
  }
  // roof equipment, rails, crane arm
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 5, 14), mat("#c9ccd0", { roughness: 0.4, metalness: 0.5 })); tank.rotation.x = Math.PI / 2; tank.position.set(0.6, 2.3, 0); body.add(tank);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 2.2), dark); crate.position.set(-0.9, 2.25, 0.6); body.add(crate);
  for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, L - 7.5), dark); r.position.set(s * 1.62, 2.6, 0); body.add(r); }
  // skirts wrapping the beam like the maglev
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.3, L - 1), dark); wall.position.set(s * 1.72, -0.5, 0); body.add(wall);
  }
  const lamps: THREE.Mesh[] = [], glows: THREE.Sprite[] = [];
  for (const z of [-1, 1]) for (const x of [-1.1, 1.1]) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.3, 12), new THREE.MeshBasicMaterial({ color: "#ff9a1a" }));
    lamp.position.set(x, 3.5, z * (L / 2 - 1.7)); body.add(lamp); lamps.push(lamp);
    const s = glow("#ffa21f", 2.2); s.position.copy(lamp.position).setY(3.55); body.add(s); glows.push(s);
  }
  const place = (u: number, dir: 1 | -1) => {
    const p = trackAt(u, 0, GH + 0.02), t = tangentAt(u).multiplyScalar(dir);
    g.position.copy(p); g.lookAt(p.clone().add(t));
  };
  const beacons = (t: number, k = 1) => glows.forEach((s, i) => {
    const ph = (t * 1.7 + i * 0.25) % 1; const on = Math.max(0, Math.cos(ph * Math.PI * 2)) ** 3;
    s.material.opacity = 0.15 + 0.85 * on; s.scale.set(2.2 * k * (0.7 + 0.6 * on), 2.2 * k * (0.7 + 0.6 * on), 1);
    (lamps[i].material as THREE.MeshBasicMaterial).color.setRGB(1, 0.45 + 0.35 * on, 0.08 + 0.1 * on);
  });
  return { group: g, place, beacons };
};

// ------------------------------------------------------------------ control centre interior
export type Room = { group: THREE.Group; draw: (t: number, released: boolean) => void; mainScreen: THREE.Mesh };
export const makeControl = (): Room => {
  const g = new THREE.Group();
  const wallM = mat("#c9cbc6", { roughness: 0.95 }), floorM = mat("#55595c"), deskM = mat("#d8d4cb", { roughness: 0.6 }), black = mat("#16181b", { roughness: 0.4 });
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 3.4, 8), [wallM, wallM, mat("#e6e6e2"), floorM, wallM, wallM].map((m) => { const c = m.clone(); c.side = THREE.BackSide; return c; }));
  room.position.y = 1.7; g.add(room);
  // panoramic window: fields + guideway on stilts in the haze
  const win = new THREE.Mesh(new THREE.PlaneGeometry(9.5, 1.7), new THREE.MeshBasicMaterial({ toneMapped: true, map: canvasTex(1024, 200, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, "#9fb4c8"); gr.addColorStop(0.62, "#e2e0d6"); gr.addColorStop(0.66, "#8c9658"); gr.addColorStop(1, "#6f7c45"); x.fillStyle = gr; x.fillRect(0, 0, 1024, 200);
    x.fillStyle = "#a8a8a2"; x.fillRect(0, 112, 1024, 7); for (let i = 0; i < 1024; i += 46) x.fillRect(i, 119, 5, 16);
    x.fillStyle = "#56603a"; for (let i = 0; i < 60; i++) { const px = i * 18 + (i % 4) * 5; x.beginPath(); x.arc(px, 132, 8 + (i % 3) * 3, Math.PI, 0); x.fill(); }
    x.strokeStyle = "#e8eaec"; x.lineWidth = 2; for (const wx of [180, 640, 880]) { x.beginPath(); x.moveTo(wx, 128); x.lineTo(wx, 70); x.stroke(); x.beginPath(); x.moveTo(wx, 70); x.lineTo(wx + 16, 60); x.moveTo(wx, 70); x.lineTo(wx - 14, 58); x.moveTo(wx, 70); x.lineTo(wx, 88); x.stroke(); }
  }) }));
  win.position.set(0, 2.05, -3.99); g.add(win);
  for (let i = -4; i <= 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.7, 0.06), black); m.position.set(i * 1.18, 2.05, -3.96); g.add(m); }
  // desks in an arc, each with two monitors
  const screens: { mesh: THREE.Mesh; tex: THREE.CanvasTexture; c: HTMLCanvasElement; kind: number }[] = [];
  const mkScreen = (kind: number) => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 300;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screens.push({ mesh, tex, c, kind }); return mesh;
  };
  for (let d = 0; d < 3; d++) {
    const a = (d - 1) * 0.42, R = 3.2, cx = Math.sin(a) * R, cz = -Math.cos(a) * R + 1.2;
    const desk = new THREE.Group(); desk.position.set(cx, 0, cz); desk.rotation.y = -a; g.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.06, 0.9), deskM); top.position.y = 0.76; desk.add(top);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.7), mat("#9a978f")); leg.position.y = 0.37; desk.add(leg);
    for (let s = 0; s < 2; s++) {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.4, 0.04), black); fr.position.set(-0.36 + s * 0.72, 1.12, -0.3); desk.add(fr);
      const sc = mkScreen(d * 2 + s); sc.position.set(-0.36 + s * 0.72, 1.12, -0.277); desk.add(sc);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), black); st.position.set(-0.36 + s * 0.72, 0.9, -0.32); desk.add(st);
    }
    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.16), black); kb.position.set(0, 0.8, 0.05); desk.add(kb);
    if (d === 1) { const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6), black); mic.position.set(0.7, 0.92, -0.1); mic.rotation.z = 0.4; desk.add(mic); const radio = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.22), mat("#2c3136")); radio.position.set(0.72, 0.85, 0.15); desk.add(radio); }
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.5), mat("#2a2d31")); chair.position.set(0, 0.48, 0.75); desk.add(chair);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.06), mat("#2a2d31")); back.position.set(0, 0.85, 1.0); desk.add(back);
  }
  // wall display: the whole test track
  const big = mkScreen(9); big.scale.set(5.2, 3.0, 1); big.position.set(0, 2.25, -3.9 + 0.02);
  big.position.set(-5.95, 1.95, 0); big.rotation.y = Math.PI / 2; big.scale.set(5.0, 3.2, 1); g.add(big);
  const bigFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.25, 3.2), black); bigFrame.position.set(-5.98, 1.95, 0); g.add(bigFrame);
  g.add(new THREE.HemisphereLight("#f2f4f6", "#6b6e70", 1.15));
  const sun = new THREE.DirectionalLight("#fff1dc", 1.2); sun.position.set(2, 4, -6); g.add(sun);
  const draw = (t: number, released: boolean) => {
    screens.forEach(({ c, tex, kind }) => {
      const x = c.getContext("2d")!;
      x.fillStyle = "#0b1622"; x.fillRect(0, 0, 512, 300);
      if (kind === 9 || kind === 2) {
        // track overview: long line with a loop at each end, maglev marker moving; NO marker for the work car
        x.strokeStyle = "#8fa6bd"; x.lineWidth = 7;
        x.beginPath(); x.moveTo(90, 150); x.lineTo(422, 150); x.stroke();
        x.beginPath(); x.arc(70, 150, 42, -Math.PI / 2, Math.PI / 2, true); x.stroke();
        x.beginPath(); x.arc(442, 150, 42, -Math.PI / 2, Math.PI / 2); x.stroke();
        x.fillStyle = released ? "#3ee08a" : "#d7dde3"; x.font = "bold 22px sans-serif";
        const px = 100 + ((t * 6) % 300);
        x.beginPath(); x.arc(px, 150, 10, 0, Math.PI * 2); x.fill(); x.fillText("TR 08", px - 28, 128);
        x.fillStyle = released ? "#3ee08a" : "#ffc23a"; x.font = "bold 20px monospace";
        x.fillText(released ? "FAHRT FREIGEGEBEN" : "STRECKE: KEINE SPERRE", 24, 270);
        x.fillStyle = "#56708a"; x.font = "16px monospace"; x.fillText("VERSUCHSANLAGE · LEITSTAND", 24, 32);
      } else {
        x.fillStyle = "#56708a"; x.font = "15px monospace";
        for (let i = 0; i < 12; i++) { const v = Math.sin(t * 0.8 + i * 1.7 + kind) * 0.5 + 0.5; x.fillText(`K${kind}${i.toString().padStart(2, "0")}  ${(v * 100).toFixed(1).padStart(5, " ")}  OK`, 24, 36 + i * 21); x.fillStyle = i % 4 === 0 ? "#3ee08a" : "#56708a"; }
        x.strokeStyle = "#2f8fd8"; x.lineWidth = 2; x.beginPath();
        for (let i = 0; i < 200; i++) { const yy = 230 + Math.sin(i * 0.12 + t * 2 + kind) * 22; i ? x.lineTo(300 + i, yy) : x.moveTo(300, yy); }
        x.stroke();
      }
      tex.needsUpdate = true;
    });
  };
  draw(0, false);
  return { group: g, draw, mainScreen: big };
};

// ------------------------------------------------------------------ outdoor world
export type Outdoor = { group: THREE.Group; sky: THREE.Mesh; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; rotors: THREE.Object3D[] };
export const makeOutdoor = (): Outdoor => {
  seed = 7;
  const g = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(20000, 32, 16), skyMat()); g.add(sky);
  const tex = fieldTex(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
  const gmat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 });
  gmat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vW;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
float n = vn(vW.xz * 0.9) * 0.5 + vn(vW.xz * 3.7) * 0.3 + vn(vW.xz * 0.08) * 0.6;
diffuseColor.rgb *= 0.72 + 0.42 * n;`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000, 1, 1).rotateX(-Math.PI / 2), gmat);
  g.add(ground);
  g.add(makeGuideway());
  // hedgerows and copses (deciduous blobs), kept clear of the guideway corridor
  const blobG = new THREE.IcosahedronGeometry(1, 1); blobG.translate(0, 0.7, 0);
  const trunkG = new THREE.CylinderGeometry(0.1, 0.14, 1, 5); trunkG.translate(0, 0.5, 0);
  const N = 4200;
  const trees = new THREE.InstancedMesh(blobG, mat("#3f5a2a", { roughness: 1 }), N), trunks = new THREE.InstancedMesh(trunkG, mat("#3a2d22"), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const near = (x: number, z: number) => { let best = 1e9; for (let i = 0; i <= 500; i++) { const p = trackAt(i / 500); best = Math.min(best, Math.hypot(p.x - x, p.z - z)); } return best; };
  let k = 0;
  const putTree = (x: number, z: number, s: number) => {
    if (k >= N) return;
    q.setFromAxisAngle(up, rnd() * 6.28);
    m4.compose(new THREE.Vector3(x, 1.6 * s, z), q, new THREE.Vector3(3.2 * s, 3.6 * s, 3.2 * s)); trees.setMatrixAt(k, m4);
    col.setHSL(0.2 + rnd() * 0.08, 0.35, 0.17 + rnd() * 0.08); trees.setColorAt(k, col);
    m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(1, 2.2 * s, 1)); trunks.setMatrixAt(k, m4);
    k++;
  };
  // hedgerow lines
  for (let h = 0; h < 90 && k < N; h++) {
    const x0 = (rnd() - 0.5) * 9000, z0 = (rnd() - 0.5) * 7000, a = rnd() < 0.5 ? 0.12 : Math.PI / 2 + 0.1, len = 200 + rnd() * 600;
    for (let d = 0; d < len && k < N; d += 6 + rnd() * 6) {
      const x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d;
      if (Math.abs(x) < 3600 && near(x, z) < 45) continue;
      putTree(x + (rnd() - 0.5) * 2, z + (rnd() - 0.5) * 2, 0.8 + rnd() * 0.9);
    }
  }
  // copses
  for (let c = 0; c < 26 && k < N; c++) {
    const cx = (rnd() - 0.5) * 9000, cz = (rnd() - 0.5) * 7000;
    if (Math.abs(cx) < 3400 && near(cx, cz) < 120) continue;
    for (let i = 0; i < 40 && k < N; i++) putTree(cx + (rnd() - 0.5) * 110, cz + (rnd() - 0.5) * 80, 0.9 + rnd());
  }
  trees.count = k; trunks.count = k;
  g.add(trees, trunks);
  // farms: house + barn with dark red roofs
  const wallM = mat("#b9a48a"), roofM = mat("#6e2d24", { roughness: 0.8 });
  for (let i = 0; i < 22; i++) {
    const x = (rnd() - 0.5) * 8000, z = (rnd() - 0.5) * 6000;
    if (Math.abs(x) < 3400 && near(x, z) < 90) continue;
    const farm = new THREE.Group(); farm.position.set(x, 0, z); farm.rotation.y = rnd() * 3;
    const w = 10 + rnd() * 8, l = 16 + rnd() * 14;
    const house = new THREE.Mesh(new THREE.BoxGeometry(w, 4, l), wallM); house.position.y = 2; farm.add(house);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.62, 4, 4, 1).rotateY(Math.PI / 4).scale(1, 1, l / w), roofM); roof.position.y = 6; farm.add(roof);
    g.add(farm);
  }
  // wind turbines with rotors
  const rotors: THREE.Object3D[] = [];
  const towerM = mat("#eef0f2", { roughness: 0.5 });
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1, x = -3800 + i * 560 + rnd() * 200, z = side * (700 + rnd() * 1300) + 100;
    const tw = new THREE.Group(); tw.position.set(x, 0, z); g.add(tw);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 100, 12), towerM); tower.position.y = 50; tw.add(tower);
    const nac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 9), towerM); nac.position.set(0, 101, 0); tw.add(nac);
    const hub = new THREE.Group(); hub.position.set(0, 101, 5); tw.add(hub); rotors.push(hub);
    for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 52, 0.4), towerM); bl.geometry.translate(0, 27, 0); bl.rotation.z = (b * Math.PI * 2) / 3; hub.add(bl); }
    tw.rotation.y = 0.9 + (rnd() - 0.5) * 0.2;
    hub.rotation.z = rnd() * 6;
  }
  const hemi = new THREE.HemisphereLight("#c6d6ea", "#59633a", 1.05); g.add(hemi);
  const sun = new THREE.DirectionalLight("#ffdcae", 2.6); sun.position.set(0.55, 0.26, -0.82).multiplyScalar(200); g.add(sun);
  return { group: g, sky, sun, hemi, rotors };
};
