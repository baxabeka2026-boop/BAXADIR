// The PENALTY world as one three.js scene: sky + clouds, a stadium end: striped pitch with painted lines, the goal
// (posts, bar, net), ad boards, four stands full of a painted crowd, roofs and floodlight towers. update(id, f, camera)
// poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex, cloudHD, rng } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, SHOTS, camAt, ShotDef, GOAL_W, GOAL_H, GOAL_D, BED } from "./story";

export const loadKit = () => Promise.resolve({} as Kit);
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

/** mowed pitch: two greens in 5.5 m bands (texture spans one 11 m period along v), fine blade speckle */
const pitchTex = () => ctex("pitchHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#4f9a3e"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "#5eac48"; g.fillRect(0, 512, 1024, 512);
  for (let i = 0; i < 9000; i++) {
    const x = r() * 1024, y = r() * 1024, top = y < 512;
    g.fillStyle = top ? (r() < 0.5 ? "rgba(40,110,40,0.35)" : "rgba(120,190,90,0.25)") : (r() < 0.5 ? "rgba(60,130,50,0.3)" : "rgba(140,205,100,0.25)");
    g.fillRect(x, y, 2 + r() * 3, 6 + r() * 8);
  }
});
/** crowd on the terraces: rows of seated fans (head + shoulders) in team colours on dark seats; one row = 64 px */
const crowdTex = () => ctex("crowdHD", 1024, 1024, (g, r) => {
  g.fillStyle = "#3a3448"; g.fillRect(0, 0, 1024, 1024);
  const shirts = ["#2f62d6", "#2f62d6", "#9ccf2f", "#f2f0ea", "#e0453c", "#f2c230", "#2f62d6", "#ffffff", "#7a5cff", "#ff8a3a"];
  const skins = ["#f5c9a0", "#ecd0b6", "#c99067", "#8a5a3c", "#ffe2c2"];
  for (let row = 0; row < 16; row++) {
    const y = row * 64;
    g.fillStyle = "#2a2536"; g.fillRect(0, y + 50, 1024, 14);
    for (let x = 6 + (row % 2) * 16; x < 1024; x += 30 + r() * 6) {
      if (r() < 0.06) continue;
      const sh = shirts[Math.floor(r() * shirts.length)], up = r() < 0.18 ? 10 : 0;
      g.fillStyle = sh; g.beginPath(); g.ellipse(x, y + 46 - up, 13, 16, 0, Math.PI, 0); g.fill();
      if (up) { g.strokeStyle = sh; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 10, y + 36 - up); g.lineTo(x - 16, y + 14 - up); g.moveTo(x + 10, y + 36 - up); g.lineTo(x + 16, y + 14 - up); g.stroke(); }
      g.fillStyle = skins[Math.floor(r() * skins.length)]; g.beginPath(); g.arc(x, y + 24 - up, 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(20,15,30,0.55)"; g.lineWidth = 2; g.stroke();
    }
  }
});
/** advertising boards: bright panels with simple shapes, no words or logos */
const boardTex = () => ctex("boardsHD", 2048, 128, (g, r) => {
  const cols = ["#2f62d6", "#f2c230", "#e0453c", "#ffffff", "#27a36a", "#ff8a3a", "#7a5cff"];
  for (let i = 0; i < 16; i++) {
    const c = cols[i % cols.length], x = i * 128;
    g.fillStyle = c; g.fillRect(x, 0, 128, 128);
    g.fillStyle = c === "#ffffff" || c === "#f2c230" ? "#25242c" : "#ffffff";
    const k = Math.floor(r() * 3);
    if (k === 0) { g.beginPath(); g.arc(x + 64, 64, 30, 0, Math.PI * 2); g.fill(); }
    else if (k === 1) { g.beginPath(); g.moveTo(x + 30, 94); g.lineTo(x + 64, 30); g.lineTo(x + 98, 94); g.closePath(); g.fill(); }
    else { g.fillRect(x + 20, 50, 88, 28); }
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x + 126, 0, 2, 128);
  }
});
/** goal net: white cord grid on transparent, 12 cm mesh (texture = 8 x 8 cells) */
const netTex = () => {
  const t = ctex("netHD", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256); g.strokeStyle = "rgba(255,255,255,0.95)"; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(256, i * 32); g.stroke(); }
  });
  return t;
};
/** pitch markings: white lines on transparent, drawn top-down over the penalty area (x -22..22, z -20..1 -> 2048 x 1024) */
const linesTex = () => ctex("linesHD", 2048, 1024, (g) => {
  g.clearRect(0, 0, 2048, 1024);
  const X = (x: number) => ((x + 22) / 44) * 2048, Z = (z: number) => ((1 - z) / 21) * 1024, px = 2048 / 44;
  g.strokeStyle = "#f4f6f0"; g.lineWidth = 0.12 * px; g.lineCap = "butt";
  const L = (x0: number, z0: number, x1: number, z1: number) => { g.beginPath(); g.moveTo(X(x0), Z(z0)); g.lineTo(X(x1), Z(z1)); g.stroke(); };
  L(-22, 0, 22, 0);                                              // goal line
  L(-20.16, 0, -20.16, -16.5); L(20.16, 0, 20.16, -16.5); L(-20.16, -16.5, 20.16, -16.5); // penalty box
  L(-9.16, 0, -9.16, -5.5); L(9.16, 0, 9.16, -5.5); L(-9.16, -5.5, 9.16, -5.5);         // six-yard box
  g.beginPath(); g.arc(X(0), Z(-11), 9.15 * px, Math.asin(5.5 / 9.15) + 0.0, Math.PI - Math.asin(5.5 / 9.15)); g.stroke(); // the D
  g.fillStyle = "#f4f6f0"; g.beginPath(); g.arc(X(0), Z(-11), 0.16 * px, 0, Math.PI * 2); g.fill(); // penalty spot
});
type Mats = Record<string, THREE.Material>;
const mtx = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, ry = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(sx, sy, sz));
/** horizontal quad facing up at height y covering x0..x1, z0..z1 */
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, y = 0) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
/** a terrace: sloped crowd surface rising away from the pitch, local frame: x along the stand (-len/2..len/2),
 *  front edge at z = 0, rising toward +z; placed with yaw so +z points away from the pitch */
const stand = (b: Batch, M: Record<string, THREE.Material>, x: number, z: number, yaw: number, len: number, depth = 26, rise = 15) => {
  const m = mtx(x, 0, z, 1, 1, 1, yaw);
  // front wall
  b.add(boxGeo(V(-len / 2, 0, -0.4), V(len / 2, 2.2, 0)), M.concrete, m);
  // crowd slope (quad from (front, 2.2) to (back, rise))
  const g = new THREE.BufferGeometry(), x0 = -len / 2, x1 = len / 2, y0 = 2.2, y1 = rise, z1 = depth;
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y0, 0, x1, y0, 0, x1, y1, z1, x0, y0, 0, x1, y1, z1, x0, y1, z1], 3));
  const rows = Math.hypot(depth, rise - 2.2) / 0.85 / 16; // one painted row ~0.85 m along the slope
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, len / 14, 0, len / 14, rows, 0, 0, len / 14, rows, 0, rows], 2));
  g.computeVertexNormals();
  b.add(g, M.crowd, m);
  // back wall + roof (cantilever with a thin edge)
  b.add(boxGeo(V(-len / 2, 0, depth), V(len / 2, rise + 5, depth + 1)), M.concrete, m);
  b.add(boxGeo(V(-len / 2 - 0.5, rise + 5, -2), V(len / 2 + 0.5, rise + 5.8, depth + 1)), M.roof, m);
  // side walls
  for (const sx of [-1, 1]) b.add(boxGeo(V(sx * len / 2 - 0.5, 0, 0), V(sx * len / 2 + 0.5, rise + 5, depth + 1)), M.concrete, m);
};
const flood = (b: Batch, M: Record<string, THREE.Material>, x: number, z: number, yaw: number) => {
  b.add(new THREE.CylinderGeometry(0.45, 0.8, 42, 10).translate(0, 21, 0), M.steel, mtx(x, 0, z));
  b.add(boxGeo(V(-4.5, 41, -0.6), V(4.5, 47, 0.6)), M.steel, mtx(x, 0, z, 1, 1, 1, yaw));
};
export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; private stars: THREE.Points;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden" | "night", THREE.Texture[]>;
  private clouds: THREE.Mesh[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(_kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    // stars (night): points on the sky dome above 8 deg
    const sr = rng(77), sp: number[] = [];
    for (let i = 0; i < 1400; i++) {
      const az = sr() * Math.PI * 2, el = Math.asin(0.14 + 0.86 * sr());
      sp.push(Math.cos(el) * Math.cos(az) * 1000, Math.sin(el) * 1000, Math.cos(el) * Math.sin(az) * 1000);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 2.2, sizeAttenuation: false, fog: false, depthWrite: false }));
    this.stars.frustumCulled = false; this.stars.layers.set(NOINK); this.stars.renderOrder = -0.8; R.add(this.stars);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)),
      night: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.night.cloud)) };
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.scale.set(w, w / 2, 1); m.userData.k = i;
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- materials ----
    M.pitch = lam("pitchHD", () => ({ map: pitchTex() }));
    M.apron = lam("apron", () => ({ color: "#4a8a3a" }));
    M.track = lam("track", () => ({ color: "#2e5a8a" }));
    M.concrete = lam("standConcrete", () => ({ color: "#c9c3d0" }));
    M.roof = lam("standRoof", () => ({ color: "#e8e6ee" }));
    M.crowd = lam("crowdHD", () => ({ map: crowdTex(), side: THREE.DoubleSide }));
    M.steel = lam("steel", () => ({ color: "#8e95a3" }));
    M.post = lam("goalPost", () => ({ color: "#ffffff" }));
    const boardM = lam("boardsHD", () => ({ map: boardTex() }));

    // ---- ground ----
    const b = new Batch();
    const pt = pitchTex(); pt.wrapS = pt.wrapT = THREE.RepeatWrapping;
    b.add(quadUp(-36, 36, -112, 6, 1, 118 / 11), M.pitch);
    b.add(quadUp(-60, 60, -140, 40, 12, 18), M.apron, mtx(0, -0.02, 0));
    // ---- goal frame: posts + bar (12 cm), back stanchions ----
    const hw = GOAL_W / 2, pr = 0.06;
    for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(pr, pr, GOAL_H, 14).translate(0, GOAL_H / 2, 0), M.post, mtx(sx * (hw + pr), 0, 0));
    b.add(new THREE.CylinderGeometry(pr, pr, GOAL_W + 4 * pr, 14).rotateZ(Math.PI / 2), M.post, mtx(0, GOAL_H + pr, 0));
    for (const sx of [-1, 1]) {
      b.add(new THREE.CylinderGeometry(0.025, 0.025, Math.hypot(GOAL_D, GOAL_H), 8).rotateX(-Math.atan2(GOAL_D, GOAL_H)).translate(0, GOAL_H / 2, GOAL_D / 2), M.steel, mtx(sx * hw, 0, 0));
    }
    // ---- ad boards behind the goal line and along the sides ----
    b.add(boxGeo(V(-34, 0, 5.2), V(34, 0.95, 5.45), 0), boardM);
    for (const sx of [-1, 1]) b.add(boxGeo(V(sx * 38.2, 0, -100), V(sx * 38.45, 0.95, 4)), boardM);
    b.build(R);
    // ---- stands: behind the goal, both sides, far end (no cast shadows: at a low sun they would darken the whole pitch) ----
    stand(b, M, 0, 9, 0, 90);
    stand(b, M, -42, -48, -Math.PI / 2, 120, 24, 13);
    stand(b, M, 42, -48, Math.PI / 2, 120, 24, 13);
    stand(b, M, 0, -118, Math.PI, 90, 24, 13);
    for (const [x, z] of [[-48, 14], [48, 14], [-48, -114], [48, -114]] as const) flood(b, M, x, z, Math.atan2(-x, -z - 48));
    b.build(R, false);
    // ---- markings (NOINK: flat decals) ----
    const lm = new THREE.MeshLambertMaterial({ map: linesTex(), transparent: true, depthWrite: false });
    const lines = new THREE.Mesh(quadUp(-22, 22, -20, 1, 1, 1, 0.012), lm);
    lines.receiveShadow = true; lines.layers.set(NOINK); lines.renderOrder = 0.2; R.add(lines);
    // ---- the net: back, roof and sides, see-through cord grid (NOINK so the ink pass does not outline the panels) ----
    const nt = netTex(); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.anisotropy = 16;
    const nm = new THREE.MeshBasicMaterial({ map: nt, alphaTest: 0.35, side: THREE.DoubleSide, color: new THREE.Color(0.95, 0.95, 0.97) });
    const panel = (w: number, h: number, m: THREE.Matrix4, rx: number, ry: number) => {
      const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.96 * 8 / 8, uv.getY(i) * h / 0.96);
      const mesh = new THREE.Mesh(g, nm); mesh.applyMatrix4(m); mesh.rotation.set(rx, ry, 0, "YXZ"); mesh.layers.set(NOINK); R.add(mesh); return mesh;
    };
    const back = panel(GOAL_W, GOAL_H * 0.75, new THREE.Matrix4(), 0, 0); back.position.set(0, GOAL_H * 0.375, GOAL_D);
    const roofN = panel(GOAL_W, Math.hypot(GOAL_D, GOAL_H * 0.25), new THREE.Matrix4(), 0, 0);
    roofN.rotation.set(-Math.PI / 2 + Math.atan2(GOAL_H * 0.25, GOAL_D), 0, 0); roofN.position.set(0, GOAL_H * 0.875, GOAL_D / 2);
    for (const sx of [-1, 1]) {
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(GOAL_D, 0), new THREE.Vector2(GOAL_D, GOAL_H * 0.75), new THREE.Vector2(0, GOAL_H)]);
      const sg = new THREE.ShapeGeometry(sh); const uv = sg.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.12 / 8, uv.getY(i) / 0.12 / 8);
      const sm = new THREE.Mesh(sg, nm); sm.rotation.y = -Math.PI / 2; sm.position.set(sx * hw, 0, 0); sm.layers.set(NOINK); R.add(sm);
    }
    // ---- night cutaway set: a small bedroom far off-pitch (x = 300): floor, two walls, bed, bedside lamp, window ----
    const br = new Batch(), bx = BED[0], bz = BED[2];
    const wall = lam("bedWall", () => ({ color: "#6f7fb3" })), floor = lam("bedFloor", () => ({ color: "#8a6a52" }));
    const sheet = lam("bedSheet", () => ({ color: "#e9e4f2" })), frame = lam("bedFrame", () => ({ color: "#5a3b2a" }));
    const quilt = lam("bedQuilt", () => ({ color: "#d9a441" })), table = lam("bedTable", () => ({ color: "#7a5a40" }));
    br.add(boxGeo(V(bx - 4, -0.05, bz - 6), V(bx + 4, 0.0, bz + 3)), floor);
    br.add(boxGeo(V(bx - 4, 0, bz + 2.4), V(bx + 4, 3.2, bz + 2.6)), wall);
    br.add(boxGeo(V(bx + 2.3, 0, bz - 6), V(bx + 2.5, 3.2, bz + 2.6)), wall);
    br.add(boxGeo(V(bx - 1.3, 0, bz + 0.15), V(bx + 1.0, 0.32, bz + 2.35)), frame);
    br.add(boxGeo(V(bx - 1.25, 0.32, bz + 0.2), V(bx + 0.95, 0.46, bz + 2.3)), sheet);
    br.add(boxGeo(V(bx - 1.27, 0.46, bz + 0.6), V(bx + 0.97, 0.52, bz + 2.0)), quilt);
    br.add(boxGeo(V(bx + 1.2, 0, bz + 1.6), V(bx + 1.8, 0.6, bz + 2.2)), table);
    br.add(new THREE.CylinderGeometry(0.06, 0.1, 0.35, 12).translate(0, 0.78, 0), frame, mtx(bx + 1.5, 0, bz + 1.9));
    br.build(R);
    const shade = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(3.0, 2.2, 1.2), fog: false, depthWrite: false }));
    shade.scale.set(0.5, 0.5, 1); shade.position.set(bx + 1.5, 1.05, bz + 1.9); shade.layers.set(NOINK); R.add(shade);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.16, 0.38), fog: false }));
    win.position.set(bx - 1.9, 1.9, bz + 2.38); win.rotation.y = Math.PI; win.layers.set(NOINK); R.add(win);
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(2.2, 2.2, 2.4), fog: false, depthWrite: false }));
    moon.scale.set(0.22, 0.22, 1); moon.position.set(bx - 1.6, 2.1, bz + 2.36); moon.layers.set(NOINK); R.add(moon);
    // floodlight lamps (glow sprites, bloom only when bright)
    for (const [x, z] of [[-48, 14], [48, 14], [-48, -114], [48, -114]] as const) {
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(3.2, 3.1, 2.8), fog: false, depthWrite: false }));
      gl.scale.set(8, 5, 1); gl.position.set(x, 44, z); gl.layers.set(NOINK); R.add(gl);
    }
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private pick(list: Actor[], i: number, geo?: THREE.BufferGeometry) { while (list.length <= i) list.push(new Actor(this.root, geo)); return list[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light];
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    // ---- light rig ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun / moon, stars, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light !== "day";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      const night = s.light === "night";
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(night ? 1.1 : 1.7)));
      (this.sunDisc.material as THREE.SpriteMaterial).color.copy(night ? new THREE.Color(2.2, 2.3, 2.6) : new THREE.Color(6.0, 4.4, 2.4));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(night ? 9 : 24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(night ? 0.35 : 1.3);
    }
    this.stars.visible = s.light === "night"; this.stars.position.copy(cam.position);
    for (const m of this.clouds) {
      const k = m.userData.k as number, a = (k / 9) * Math.PI * 2 + 0.3, d = 620 + (k % 3) * 60;
      m.position.set(cam.position.x + Math.cos(a) * d, 120 + (k % 4) * 38, cam.position.z + Math.sin(a) * d);
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][k % 4];
      (m.material as THREE.MeshBasicMaterial).opacity = s.light === "night" ? 0.55 : 1;
      (m.material as THREE.MeshBasicMaterial).transparent = true;
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const used: Actor[] = [];
    const n = { body: 0 };
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 4 * sc2))) continue;
      const a = this.pick(this.actors, n.body++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = n.body; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const ef = this.fx(fi++);
      ef.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      ef.use(!!p.soft);
      ef.mesh.visible = true;
      ef.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) ef.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { ef.mesh.quaternion.copy(cam.quaternion); ef.mesh.rotateZ(p.rot ?? 0); }
      ef.mesh.scale.set(p.w, p.h, 1);
      fused.push(ef);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const ef of fused) ef.bind();
    return focus;
  }
}


