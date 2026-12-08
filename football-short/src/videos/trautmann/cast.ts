// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, fxBurst, fxStars, fxShadow, fxContact, fxBall, fxSpeed, Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import { FPS, SHOTS, W, KEEP, REF, MATES, BED, DOC, strikerRunAt, ballRunAt, diveAt, smooth, clamp01, V3 } from "./story";
import { STRIKER, KEEPER, REF as REFO, DOCTOR, SLEEPER, mate } from "./people";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "camel" | "snake"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "night" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], night: [0.12, 0.13, 0.25] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

// ---------------- TRAUTMANN staging ----------------
export type Stage = { places: Place[]; fx: FxPlace[] };

const KEE: Who = { i: 2, o: KEEPER, okey: "kee" };
const STR: Who = { i: 1, o: STRIKER, okey: "str" };
const RFW: Who = { i: 4, o: REFO, okey: "ref" };
const DOCW: Who = { i: 5, o: DOCTOR, okey: "doc" };
const SLP: Who = { i: 6, o: SLEEPER, okey: "slp" };
const MATEW: Who[] = [0, 1, 2, 3].map((k) => ({ i: 10 + k, o: mate(k), okey: `mate${k}` }));
const FRONT = { side: false, mirror: false };
const lidK = (t: number, i: number, swaps: number[] = []) => lidAt(t, i, swaps);

const ball = (out: Stage, p: V3, spin = 0) => {
  const sp = q(((spin % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), 6);
  out.fx.push({ key: `ball|${sp}`, cw: 256, ch: 256, draw: (pp) => fxBall(pp, sp), x: p[0], y: p[1], z: p[2], w: 0.23, h: 0.23 });
  if (p[1] < 0.6) blob(out, p[0], 0, p[2], 0.42, 0.8);
};
const stars = (out: Stage, t: number, at: V3, h = 1.98) => {
  const v = q((t * 0.9) % 1, 20);
  out.fx.push({ key: `stars${v}`, cw: 420, ch: 210, draw: (p) => fxStars(p, v), x: at[0], y: at[1] + h, z: at[2], w: 0.7, h: 0.35 });
};
const burst = (out: Stage, t: number, t0: number, at: V3, size = 1.0, col = "#fff3b0", dur = 0.4) => {
  if (t < t0 || t >= t0 + dur) return;
  const k = q((t - t0) / dur, 16);
  out.fx.push({ key: `burst${col}${k}`, cw: 500, ch: 500, draw: (pp) => fxBurst(pp, k, col), x: at[0], y: at[1], z: at[2], w: size, h: size });
};
/** gold medal on a ribbon (cup winner's medal), hung in front of the chest */
const fxMedal = (p: Pen) => {
  p.stroke([[70, 0], [128, 150]], 26, INKC); p.stroke([[186, 0], [128, 150]], 26, INKC);
  p.stroke([[70, 0], [128, 150]], 16, "#c0353a"); p.stroke([[186, 0], [128, 150]], 16, "#86bde8");
  p.ell(128, 190, 62, 62, "#f2c230", 9); p.ell(128, 190, 40, 40, "#ffd95a", 5);
  p.ell(116, 176, 12, 12, "#fff6c8", 0);
};
const INKC = "#241726";
const medal = (out: Stage, cam: CamInfo, at: V3, tilt: number) => {
  // a little toward the camera so it reads on top of the card
  const dx = cam.pos.x - at[0], dz = cam.pos.z - at[2], L = Math.hypot(dx, dz) || 1;
  out.fx.push({ key: "medal", cw: 256, ch: 260, draw: fxMedal, x: at[0] + (dx / L) * 0.08 + 0.02 * tilt, y: at[1] + 1.18, z: at[2] + (dz / L) * 0.08, w: 0.24, h: 0.245 });
};
/** "Footballer of the Year" rosette: gold star badge with 1956 */
const fxBadge = (p: Pen, k: number) => {
  const g = p.g; g.globalAlpha = k;
  const pts: [number, number][] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 150 : 200; pts.push([256 + r * Math.cos(a), 236 + r * Math.sin(a)]); }
  p.poly(pts, "#f2c230", 12);
  p.ell(256, 236, 120, 120, "#ffd95a", 8);
  const star: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 34 : 78; star.push([256 + r * Math.cos(a), 220 + r * Math.sin(a)]); }
  p.poly(star, "#ffffff", 7);
  g.font = '900 64px "Inter Display", Inter, Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 10; g.strokeStyle = INKC; g.strokeText("1956", 256, 318); g.fillStyle = "#241726"; g.fillText("1956", 256, 318);
  p.poly([[180, 400], [150, 500], [200, 470], [230, 510], [250, 410]], "#c0353a", 8);
  p.poly([[332, 400], [362, 500], [312, 470], [282, 510], [262, 410]], "#c0353a", 8);
  g.globalAlpha = 1;
};
/** stadium scoreboard: dark panel, white letters */
const fxBoard = (p: Pen) => {
  const g = p.g;
  g.fillStyle = "#1d2230"; g.fillRect(10, 10, 1004, 492); g.lineWidth = 16; g.strokeStyle = "#c9c3d0"; g.strokeRect(10, 10, 1004, 492);
  g.font = '900 92px "Inter Display", Inter, Arial, sans-serif'; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = '900 74px "Inter Display", Inter, Arial, sans-serif';
  g.fillStyle = "#f4f2ec"; g.fillText("CITY 3 – 1 BIRMINGHAM", 512, 150);
  g.fillStyle = "#ffd95a"; g.font = '900 120px "Inter Display", Inter, Arial, sans-serif'; g.fillText("75'", 512, 330);
  g.fillStyle = "#86bde8"; g.font = '700 54px "Inter Display", Inter, Arial, sans-serif'; g.fillText("F.A. CUP FINAL · 1956", 512, 450);
};

const keeperStand = (out: Stage, cam: CamInfo, t: number, expr: Expr, extra: Partial<FrontOpts> = {}, at: V3 = KEEP) => {
  out.places.push(person(cam, KEE, at[0], at[1], at[2], FRONT, { mode: "stand", expr, blink: lidK(t, 2), ...extra }, {}));
  blob(out, at[0], 0, at[2], 1.1);
};
const keeperDive = (out: Stage, cam: CamInfo, t: number, t0: number, to: V3, dir = 1) => {
  const d = diveAt(t, t0, to), side = (cam.pos.z > d.p[2] ? 1 : -1) * dir;
  const y = d.p[1] + 0.3 * smooth(d.air * 1.6);
  const pl = person(cam, KEE, d.p[0], y, d.p[2], FRONT, { mode: "fall", expr: d.air < 1 ? "stern" : "pained", blink: 0 }, {});
  out.places.push({ ...pl, roll: side * d.roll });
  blob(out, d.p[0], 0, d.p[2], 1.2, 0.5 + 0.5 * d.air);
};
const keeperLying = (out: Stage, cam: CamInfo, t: number, at: V3, expr: Expr = "dazed") => {
  const side = cam.pos.z > at[2] ? 1 : -1;
  const pl = person(cam, KEE, at[0], 0.32, at[2], FRONT, { mode: "fall", expr, blink: lidK(t, 2) }, {});
  out.places.push({ ...pl, roll: side * 1.4 });
  blob(out, at[0], 0, at[2], 1.3);
};
const runner = (out: Stage, cam: CamInfo, who: Who, t: number, p: V3, p2: V3, expr: Expr, speed = 2.6) => {
  const dx = p2[0] - p[0], dz = p2[2] - p[2], moving = Math.hypot(dx, dz) > 0.005;
  const v = viewOf(cam, p[0], p[2], dx || 0.4, dz || 0.8), ph = q((t * speed) % 1, 16);
  out.places.push(person(cam, who, p[0], 0, p[2], v,
    { mode: moving ? "march" : "stand", phase: ph, expr, blink: 0 },
    { mode: moving ? "march" : "stand", phase: ph, stride: 1.3 * v.fs, stomp: 1.6, expr, blink: 0 }));
  blob(out, p[0], 0, p[2], 1);
};
const someone = (out: Stage, cam: CamInfo, who: Who, t: number, at: V3, fo: FrontOpts) => {
  out.places.push(person(cam, who, at[0], at[1], at[2], FRONT, { mode: "stand", blink: lidK(t, who.i), ...fo }, {}));
  blob(out, at[0], 0, at[2], 1);
};
/** team-mates celebrating: hops + arms up */
const party = (out: Stage, cam: CamInfo, t: number, k = 1) => {
  MATEW.forEach((m, i) => {
    const hop = k * 0.16 * Math.abs(Math.sin(t * 6 + i * 1.3));
    someone(out, cam, m, t, [MATES[i][0], hop, MATES[i][2]], { expr: i % 2 ? "laugh" : "grin", spread: k * (0.85 + 0.15 * Math.sin(t * 6 + i)) });
  });
};
const tiltAt = (t: number) => 11 + 4 * Math.sin(t * 2.1);
const DOWN: V3 = [0.55, 0, -2.0];

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  switch (s.scene) {
    case "hook": {
      keeperStand(out, cam, t, "pained", { headTilt: tiltAt(t), spread: 0.15 });
      medal(out, cam, KEEP, tiltAt(t));
      party(out, cam, t);
      break;
    }
    case "party":
    case "whistle": {
      party(out, cam, t);
      keeperStand(out, cam, t, s.scene === "party" ? "smile" : "pained", { headTilt: tiltAt(t) + 2, spread: 0.3 });
      if (s.scene === "whistle") {
        medal(out, cam, KEEP, tiltAt(t));
        someone(out, cam, RFW, t, REF, { expr: t < 51.6 ? "whistle" : "stern", wave: t < 51.6 ? q(clamp01((t - 50.4) / 0.3), 6) : undefined });
      }
      break;
    }
    case "board": {
      out.fx.push({ key: "board", cw: 1024, ch: 512, draw: fxBoard, x: 0, y: 9.5, z: 8, w: 14, h: 7 });
      keeperStand(out, cam, t, "neutral");
      party(out, cam, t, 0);
      break;
    }
    case "play": {
      const x = -6 + 0.035 * (t * FPS - s.a), p: V3 = [x, 0, -15], p2: V3 = [x + 0.04, 0, -15];
      runner(out, cam, STR, t, p, p2, "stern");
      ball(out, [x + 0.6, 0.11, -15.1], t * 12);
      runner(out, cam, MATEW[0], t + 0.3, [x - 1.6, 0, -13.2], [x - 1.56, 0, -13.2], "stern");
      runner(out, cam, MATEW[2], t + 0.6, [x + 2.6, 0, -17.5], [x + 2.64, 0, -17.5], "stern");
      break;
    }
    case "hero": keeperStand(out, cam, t, "stern", { spread: 0.35 }); break;
    case "award": {
      keeperStand(out, cam, t, t < 16.6 ? "neutral" : "smile", { spread: 0.3 });
      const k = clamp01((t - 16.3) / 0.3);
      if (k > 0) out.fx.push({ key: `badge${q(k, 6)}`, cw: 512, ch: 520, draw: (p) => fxBadge(p, q(k, 6)), x: KEEP[0] + 0.34, y: 1.12, z: KEEP[2] - 0.3, w: 0.42, h: 0.43 });
      break;
    }
    case "run":
    case "dive":
    case "crack": {
      const p = strikerRunAt(t), p2 = strikerRunAt(t + 0.05), b = ballRunAt(t);
      runner(out, cam, STR, t, p, p2, t >= W.crack ? "shock" : "stern", 2.8);
      ball(out, b.p, b.spin);
      if (t >= W.dive) keeperDive(out, cam, t, W.dive, DOWN); else keeperStand(out, cam, t, "stern", { spread: 0.45 });
      if (s.scene !== "run" && t < W.dive) out.fx.push({ key: `speedK`, cw: 600, ch: 300, draw: (pp) => fxSpeed(pp, 0.3), x: KEEP[0], y: 1.0, z: KEEP[2], w: 1.2, h: 0.6, soft: true });
      burst(out, t, W.crack, [0.7, 0.7, -2.1], 1.4, "#ffffff", 0.45);
      break;
    }
    case "down": {
      keeperLying(out, cam, t, DOWN);
      stars(out, t, DOWN, 0.9);
      const p = strikerRunAt(t);
      someone(out, cam, STR, t, p, { expr: "nervous" });
      ball(out, ballRunAt(t).p);
      break;
    }
    case "nosubs": {
      keeperLying(out, cam, t, DOWN);
      stars(out, t, DOWN, 0.9);
      someone(out, cam, RFW, t, [2.4, 0, -4.2], { expr: "stern" });
      someone(out, cam, MATEW[1], t, [-1.2, 0, -3.6], { expr: "nervous" });
      someone(out, cam, MATEW[0], t, [1.9, 0, -2.6], { expr: "shock" });
      break;
    }
    case "getsup": {
      const u = clamp01((t - W.up) / 0.6);
      if (u < 0.5) out.places.push(person(cam, KEE, DOWN[0] - 0.1, 0, DOWN[2], FRONT, { mode: "sit", expr: "dazed", blink: 0, headTilt: 14 }, {}));
      else out.places.push(person(cam, KEE, DOWN[0] - 0.1, 0, DOWN[2], FRONT, { mode: "stand", expr: "pained", blink: lidK(t, 2), headTilt: tiltAt(t), spread: 0.2 }, {}));
      blob(out, DOWN[0] - 0.1, 0, DOWN[2], 1.1);
      if (u < 0.5) stars(out, t, DOWN, 1.4);
      break;
    }
    case "xray":
    case "film": keeperStand(out, cam, t, "pained", { headTilt: tiltAt(t) }); break;
    case "save": {
      keeperDive(out, cam, t, W.save1, [-1.6, 0, -0.9], -1);
      const u = clamp01((t - (W.save1 - 0.3)) / 0.9);
      ball(out, [2.0 - 3.8 * u, 1.4 + 0.1 * Math.sin(u * 3), -9 + 8.2 * u], t * 10);
      burst(out, t, W.save1 + 0.5, [-1.7, 1.0, -0.9], 1.0);
      break;
    }
    case "vase": {
      keeperStand(out, cam, t, "nervous", { headTilt: 9 + 9 * Math.sin(t * 3.4), spread: 0.0 });
      ball(out, [KEEP[0] + 0.05, 1.05, KEEP[2] - 0.25], 0.4);
      break;
    }
    case "bed": {
      out.places.push(person(cam, SLP, BED[0] - 0.2, 0.05, BED[2] + 0.1, FRONT, { mode: "sit", expr: "pained", blink: lidK(t, 6), headTilt: 16 }, {}));
      blob(out, BED[0] - 0.2, 0, BED[2] + 0.1, 1.1, 0.6);
      break;
    }
    case "doctor": {
      keeperStand(out, cam, t, "pained", { headTilt: tiltAt(t) });
      medal(out, cam, KEEP, tiltAt(t));
      someone(out, cam, DOCW, t, DOC, { expr: t < 55.8 ? "smile" : "grin", wave: t >= 55.8 ? q(clamp01((t - 55.8) / 0.3), 6) : undefined });
      break;
    }
    case "again": {
      const t0 = 63.0, t1 = W.again + 0.6;
      const p = strikerRunAt(t, t0, t1), p2 = strikerRunAt(t + 0.05, t0, t1), b = ballRunAt(t, t0, t1);
      runner(out, cam, STR, t, p, p2, t >= t1 ? "shock" : "stern", 2.8);
      ball(out, b.p, b.spin);
      if (t >= W.again) keeperDive(out, cam, t, W.again, DOWN); else keeperStand(out, cam, t, "stern", { spread: 0.45, headTilt: 6 });
      burst(out, t, t1, [0.7, 0.7, -2.1], 1.2);
      break;
    }
    case "end": {
      keeperStand(out, cam, t, "smile", { headTilt: 10, spread: 0.6 });
      party(out, cam, t, 0.6);
      break;
    }
  }
  return out;
};
export { FPS };
