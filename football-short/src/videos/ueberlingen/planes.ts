// Low-poly aircraft built from primitives (forward = +X, up = +Y, left wing = +Z). No logos or lettering.
import * as THREE from "three";

const mat = (color: string, rough = 0.55, metal = 0.25) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

const tube = (r: number, len: number, m: THREE.Material, x = 0, y = 0, z = 0, r2 = r) => {
  const g = new THREE.CylinderGeometry(r2, r, len, 20, 1, false);
  g.rotateZ(-Math.PI / 2); // axis along +X, r at -X end... (top radius r2 goes to +X)
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(x, y, z);
  return mesh;
};

/** a flat swept surface in the XZ plane (span along +Z), mirrored if `both` */
const surface = (span: number, root: number, tip: number, sweep: number, thick: number, m: THREE.Material, both = true, dihedral = 0.06) => {
  const grp = new THREE.Group();
  const make = (sign: number) => {
    const s = new THREE.Shape();
    // shape in (x, z): leading edge root at (0,0)
    s.moveTo(0, 0);
    s.lineTo(-sweep, span);
    s.lineTo(-sweep - tip, span);
    s.lineTo(-root, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
    g.rotateX(Math.PI / 2); // shape y -> -z ... fix below
    const mesh = new THREE.Mesh(g, m);
    mesh.scale.z = -sign; // span to +Z (left) or -Z (right)
    mesh.rotation.x = sign * dihedral;
    grp.add(mesh);
  };
  make(1);
  if (both) make(-1);
  return grp;
};

/** vertical fin: shape in the XY plane */
const fin = (height: number, root: number, tip: number, sweep: number, thick: number, m: THREE.Material) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(-sweep, height);
  s.lineTo(-sweep - tip, height);
  s.lineTo(-root, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  return new THREE.Mesh(g, m);
};

const glow = (color: string, size: number) => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.18, color);
  gr.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  sp.scale.set(size, size, 1);
  return sp;
};

export type Plane = { group: THREE.Group; beacon: THREE.Sprite[]; strobe: THREE.Sprite[] };

const navLights = (grp: THREE.Group, halfSpan: number, wingX: number, tailX: number, tailY: number, beaconY: number): Pick<Plane, "beacon" | "strobe"> => {
  const red = glow("rgba(255,40,30,0.9)", 9); red.position.set(wingX, 0.2, halfSpan); // left wingtip red
  const green = glow("rgba(40,255,90,0.9)", 9); green.position.set(wingX, 0.2, -halfSpan);
  const white = glow("rgba(255,255,255,0.8)", 7); white.position.set(tailX, tailY, 0);
  const b1 = glow("rgba(255,30,20,0.95)", 12); b1.position.set(wingX + 4, beaconY, 0);
  const b2 = glow("rgba(255,30,20,0.95)", 12); b2.position.set(wingX + 4, -2.3, 0);
  const s1 = glow("rgba(255,255,255,1)", 16); s1.position.set(wingX - 0.5, 0.2, halfSpan + 0.3);
  const s2 = glow("rgba(255,255,255,1)", 16); s2.position.set(wingX - 0.5, 0.2, -halfSpan - 0.3);
  [red, green, white, b1, b2, s1, s2].forEach((s) => grp.add(s));
  return { beacon: [b1, b2], strobe: [s1, s2] };
};

export const makeTu154 = (): Plane => {
  const g = new THREE.Group();
  const white = mat("#e9edf2"), blue = mat("#2d5fb4"), grey = mat("#9aa3ad", 0.4, 0.6), dark = mat("#22303e");
  g.add(tube(1.9, 36, white, 0, 0, 0));
  g.add(tube(1.93, 36, blue, 0, -0.55, 0, 1.93).translateY(0)); // belly band (slightly larger, shifted down)
  g.children[1].scale.set(1, 0.35, 1.0);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.9, 6, 20).rotateZ(-Math.PI / 2), white); nose.position.x = 21; g.add(nose);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.9, 7, 20).rotateZ(Math.PI / 2), white); tail.position.x = -21.5; tail.scale.set(1, 0.75, 0.75); tail.position.y = 0.4; g.add(tail);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.4), dark); cockpit.position.set(19.5, 0.95, 0); g.add(cockpit);
  const wing = surface(18.5, 9, 2.6, 11, 0.45, grey); wing.position.set(-1, -0.9, 0); g.add(wing);
  // three rear engines: two side pods + centre intake
  for (const z of [2.6, -2.6]) { const e = tube(1.05, 6.5, grey, -15, 0.8, z, 1.15); g.add(e); const p = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 1.2), grey); p.position.set(-15, 0.8, z * 0.75); g.add(p); }
  const ce = tube(0.9, 4, grey, -17, 2.5, 0, 1.05); g.add(ce);
  const vf = fin(7.5, 9, 4.5, 6.5, 0.45, white); vf.position.set(-14, 1.6, 0); g.add(vf);
  const ht = surface(6.6, 4.6, 1.8, 3.6, 0.35, white, true, 0); ht.position.set(-20.8, 9.1, 0); g.add(ht); // T-tail
  const stripe = fin(7.3, 3, 1.6, 6.4, 0.5, blue); stripe.position.set(-14.6, 1.7, 0); stripe.scale.set(1, 0.55, 1); g.add(stripe);
  return { group: g, ...navLights(g, 18.9, -12, -25, 0.4, 2.3) };
};

export const makeB757 = (): Plane => {
  const g = new THREE.Group();
  const yellow = mat("#f2c21b", 0.5, 0.15), red = mat("#c8171e", 0.5, 0.15), grey = mat("#a7afb7", 0.4, 0.6), dark = mat("#1d2733");
  g.add(tube(1.9, 36, yellow, 0, 0, 0));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.5, 20).rotateZ(-Math.PI / 2), yellow); nose.position.x = 20.7; g.add(nose);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(1.9, 7, 20).rotateZ(Math.PI / 2), yellow); tail.position.set(-21.5, 0.4, 0); tail.scale.set(1, 0.7, 0.7); g.add(tail);
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.4), dark); cockpit.position.set(19.2, 0.95, 0); g.add(cockpit);
  const band = tube(1.95, 3.5, red, -10, 0, 0, 1.95); g.add(band);
  const wing = surface(17.5, 8.5, 2.2, 8.5, 0.45, grey); wing.position.set(4, -1.2, 0); g.add(wing);
  for (const z of [6.5, -6.5]) { const e = tube(1.25, 5.5, grey, 3.5, -2.6, z, 1.35); g.add(e); }
  const vf = fin(8.6, 7.5, 3, 7, 0.45, yellow); vf.position.set(-14, 1.4, 0); g.add(vf);
  const fr = fin(8.4, 2.4, 1.4, 6.9, 0.5, red); fr.position.set(-16.5, 1.5, 0); g.add(fr);
  const ht = surface(7.5, 5, 1.8, 4.2, 0.35, yellow, true, 0.08); ht.position.set(-16, 0.6, 0); g.add(ht);
  return { group: g, ...navLights(g, 18, -2, -25, 0.4, 2.3) };
};

/** blink pattern: beacons ~1 Hz, strobes double-flash every 1.2 s */
export const animateLights = (p: Plane, t: number, phase = 0, scale = 1) => {
  p.group.children.forEach((c) => { if (c instanceof THREE.Sprite) { const b = (c.userData.base ??= c.scale.x); c.scale.set(b * scale, b * scale, 1); } });
  const b = ((t + phase) % 1.0) < 0.12 ? 1 : 0.05;
  p.beacon.forEach((s) => (s.material.opacity = b));
  const u = (t + phase * 0.7) % 1.2;
  const st = u < 0.05 || (u > 0.14 && u < 0.19) ? 1 : 0;
  p.strobe.forEach((s) => (s.material.opacity = st));
};
