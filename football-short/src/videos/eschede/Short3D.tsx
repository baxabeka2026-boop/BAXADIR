// Portrait (9:16) camera set for the Eschede Short. Re-uses the long video's world.ts untouched and adds what a
// phone-sized close-up needs: sun shadows, a finished cab front, a detailed wheel, people in car 1, the brake handle.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { crashPose, glow, lineAt, makeDust, makeOutdoor, makeSaloon, makeTrain, runPose, SB, SW1, T_HIT, TS, V, PCL } from "./world";

export type VShot = "pass" | "chase" | "wheel" | "burst" | "floor" | "witness" | "cover" | "report" | "handle" | "switch" | "bridge" | "after";
const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const M = (color: string, roughness = 0.7, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

// ---------------------------------------------------------------- cab front: dark wrap-around windscreen, lamps, red line
const NH = 2.84; // nose body height (world.ts: H - 1.0)
const noseTop = (k: number) => 1 + NH * (1 - 0.6 * Math.pow(Math.max(0, k), 1.7));
const noseHalf = (k: number, y: number) => 1.53 * (1 - 0.22 * k * k) * (1 - 0.18 * k * Math.max(0, (y - 1.5) / 1.4));
const dressNose = (body: THREE.Group) => {
  const zb = PCL / 2 - 6.4; // where the nose starts
  // drop the old flat plane / slab parts of the nose, keep shell + nose
  body.children.filter((c) => c instanceof THREE.Mesh && ((c.geometry as THREE.BufferGeometry).type === "PlaneGeometry")).forEach((c) => (c.visible = false));
  // round the boxy nose: square section -> squircle, pushed back towards the edges of the tip
  const round = (k: number) => 0.25 + 0.6 * ease(k * 1.2);
  body.children.forEach((c) => {
    if (!(c instanceof THREE.Mesh) || !(c.geometry instanceof THREE.BoxGeometry) || c.geometry.parameters.depthSegments !== 12) return;
    const pa = c.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) {
      const z = pa.getZ(i), kk = Math.min(1, Math.max(0, z / 6.4)), y = pa.getY(i), x = pa.getX(i), h = noseTop(kk) - 1, hx = noseHalf(kk, Math.min(NH, (y - 1) / Math.max(0.01, h) * NH));
      const a = x / hx, b = ((y - 1) / h) * 2 - 1, q = round(kk) * ease(kk * 4), aa = a * Math.sqrt(1 - q * b * b * 0.5), bb = b > 0 ? b * Math.sqrt(1 - q * a * a * 0.5) : b;
      pa.setXYZ(i, aa * hx, 1 + ((bb + 1) / 2) * h, z - (a * a * 0.55 + Math.max(0, b) ** 2 * 0.35) * Math.pow(kk, 5));
    }
    c.geometry.computeVertexNormals();
  });
  const surf = (k0: number, k1: number, w: number, lift: number, mat: THREE.Material, wrap = 0) => {
    const nu = 14, nv = 14, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = k0 + (k1 - k0) * (j / nv), a = (i / nu) * 2 - 1;
      const half = noseHalf(k, NH) * w, q = round(k) * ease(k * 4), aw = a * w;
      const x = aw * Math.sqrt(1 - q * 0.5) * (noseHalf(k, NH) + lift), y = 1 + ((Math.sqrt(1 - q * aw * aw * 0.5) + 1) / 2) * (noseTop(k) - 1) + lift + 0 * (half + wrap);
      pos.push(x, y, zb + k * 6.4);
      if (i < nu && j < nv) { const n = j * (nu + 1) + i; idx.push(n, n + nu + 1, n + 1, n + 1, n + nu + 1, n + nu + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); body.add(m); return m;
  };
  const glass = new THREE.MeshStandardMaterial({ color: "#0d1216", roughness: 0.08, metalness: 0.6, side: THREE.DoubleSide });
  surf(0.4, 0.8, 0.9, 0.025, glass);
  // side cab windows following the glass
  for (const sx of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.15, 0); sh.lineTo(1.0, 0.62); sh.lineTo(0.08, 0.72); sh.closePath();
    const w = new THREE.Mesh(new THREE.ShapeGeometry(sh), glass); w.rotation.y = -Math.PI / 2; w.position.set(sx * 1.545, 2.35, zb - 0.9); body.add(w);
  }
  // front plate: coupling flap, lamp clusters
  const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 28).rotateX(Math.PI / 2), M("#d5d8d9", 0.45)); flap.position.set(0, 1.52, PCL / 2 + 0.005); body.add(flap);
  for (const sx of [-1, 1]) {
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.07), M("#15181b", 0.25, 0.4)); cl.position.set(sx * 0.78, 1.36, PCL / 2); body.add(cl);
    for (const o of [-0.11, 0.11]) { const l = new THREE.Mesh(new THREE.CircleGeometry(0.075, 18), new THREE.MeshBasicMaterial({ color: "#fff4dc" })); l.position.set(sx * 0.78 + o, 1.36, PCL / 2 + 0.04); body.add(l); }
  }
  const spoil = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.7), M("#3a3e43", 0.6)); spoil.position.set(0, 0.78, PCL / 2 - 0.5); body.add(spoil);
};

// ---------------------------------------------------------------- close-up wheel: hub, dished web, rubber ring, separate tyre
type HeroWheel = { g: THREE.Group; tyre: THREE.Group; crack: THREE.Mesh };
const heroWheel = (sx: number): HeroWheel => {
  const g = new THREE.Group(), steel = M("#7d8388", 0.42, 0.75), bright = M("#c5cacf", 0.22, 0.9), rub = M("#17191b", 0.95);
  const lathe = (pts: [number, number][], m: THREE.Material) => { const me = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 72), m); me.rotation.z = -Math.PI / 2 * sx; return me; };
  g.add(lathe([[0.001, 0.13], [0.1, 0.13], [0.115, 0.1], [0.13, 0.05], [0.24, 0.02], [0.345, 0.045], [0.355, 0.07], [0.375, 0.07], [0.375, -0.07], [0.001, -0.07]], steel));
  g.add(lathe([[0.375, 0.062], [0.393, 0.062], [0.393, -0.062], [0.375, -0.062]], rub));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6).rotateZ(Math.PI / 2), bright); b.position.set(sx * 0.1, Math.cos(a) * 0.085, Math.sin(a) * 0.085); g.add(b); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2, h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16).rotateZ(Math.PI / 2), M("#0b0c0d", 1)); h.position.set(sx * 0.032, Math.cos(a) * 0.235, Math.sin(a) * 0.235); g.add(h); }
  const tyre = new THREE.Group();
  tyre.add(lathe([[0.393, 0.066], [0.44, 0.066], [0.458, 0.05], [0.462, -0.045], [0.487, -0.052], [0.487, -0.072], [0.393, -0.072], [0.393, 0.066]], bright));
  const cg = new THREE.Shape(); cg.moveTo(0, -0.004); [[0.012, 0.006], [0.02, -0.005], [0.032, 0.007], [0.045, 0]].forEach(([x, y]) => cg.lineTo(x, y + 0.002)); [[0.032, 0.002], [0.02, -0.01], [0.012, 0.001], [0, -0.008]].forEach(([x, y]) => cg.lineTo(x, y));
  const crack = new THREE.Mesh(new THREE.ShapeGeometry(cg), new THREE.MeshBasicMaterial({ color: "#ff2a1c", side: THREE.DoubleSide })); crack.rotation.y = -Math.PI / 2; crack.position.set(sx * 0.0675, 0.395, 0); crack.rotation.x = 0; crack.visible = false;
  tyre.add(crack); g.add(tyre);
  return { g, tyre, crack };
};

// ---------------------------------------------------------------- people (stylised, no gore, no real person)
type Fig = { g: THREE.Group; armR: THREE.Group; armL: THREE.Group; head: THREE.Group; legL: THREE.Mesh; legR: THREE.Mesh };
export const figure = (o: { coat: string; legs: string; hair: string; cap?: boolean }): Fig => {
  const g = new THREE.Group(), skin = M("#d9a98a", 0.75), coat = M(o.coat, 0.85), legs = M(o.legs, 0.9), hair = M(o.hair, 0.95);
  const leg = (x: number) => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.62, 6, 14).translate(0, -0.36, 0), legs); l.position.set(x, 0.86, 0); g.add(l);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10).scale(0.85, 0.6, 1.5), M("#1b1b1d", 0.6)); s.position.set(0, -0.79, 0.04); l.add(s); return l; };
  const legL = leg(-0.095), legR = leg(0.095);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.36, 8, 20).scale(1.12, 1, 0.78), coat); torso.position.y = 1.16; g.add(torso);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.07, 16), M("#f3f1ea", 0.8)); col.position.y = 1.47; g.add(col);
  const arm = (sx: number) => { const a = new THREE.Group(); a.position.set(sx * 0.215, 1.4, 0);
    const u = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.46, 6, 12).translate(0, -0.27, 0), coat); a.add(u);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 10), skin); h.position.y = -0.58; a.add(h); a.rotation.z = sx * 0.12; g.add(a); return a; };
  const armL = arm(-1), armR = arm(1);
  const head = new THREE.Group(); head.position.y = 1.62; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.125, 26, 20).scale(0.9, 1.12, 1), skin));
  const hr = new THREE.Mesh(new THREE.SphereGeometry(0.135, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.92, 1.1, 1.02), hair); hr.rotation.x = -0.35; hr.position.y = 0.015; head.add(hr);
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 12, 10).scale(1, 1.15, 0.45), M("#1a1a1a", 0.3)); e.position.set(sx * 0.042, 0.012, 0.113); head.add(e);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.009, 0.012), hair); b.position.set(sx * 0.044, 0.056, 0.115); b.rotation.z = sx * -0.22; head.add(b);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8).scale(0.5, 1, 0.8), skin); ear.position.set(sx * 0.113, 0, 0); head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8).scale(0.8, 1.2, 1), skin); nose.position.set(0, -0.022, 0.13); head.add(nose);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8).scale(0.9, 0.75, 0.3), M("#5a2520", 0.8)); mouth.position.set(0, -0.072, 0.112); head.add(mouth);
  if (o.cap) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.13, 0.08, 24), M("#1d2b46", 0.8)); c.position.y = 0.115; head.add(c);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.133, 0.133, 0.035, 24), M("#b5122a", 0.6)); band.position.y = 0.075; head.add(band);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 20, 1, false, -Math.PI / 2, Math.PI), M("#101216", 0.3)); v.position.set(0, 0.066, 0.075); v.scale.z = 1.1; head.add(v);
  }
  return { g, armL, armR, head, legL, legR };
};

const textPlane = (w: number, h: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) => {
  const c = document.createElement("canvas"); c.width = Math.round(w * 2400); c.height = Math.round(h * 2400); draw(c.getContext("2d")!, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }));
};
const brakeHandle = () => {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.025), M("#f0efea", 0.5)); g.add(plate);
  const label = textPlane(0.32, 0.1, (x, W, H) => { x.fillStyle = "#c8102e"; x.fillRect(0, 0, W, H); x.fillStyle = "#fff"; x.font = `800 ${H * 0.4}px "Inter Display", Inter, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("NOTBREMSE", W / 2, H * 0.54); });
  label.position.set(0, 0.175, 0.014); g.add(label);
  const rec = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.02), M("#2a2d31", 0.8)); rec.position.set(0, -0.05, 0.008); g.add(rec);
  const red = M("#e01020", 0.32, 0.05);
  const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.15, 8, 18).rotateZ(Math.PI / 2), red); bar.position.set(0, -0.09, 0.075); g.add(bar);
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.1, 6, 12), red); s.position.set(sx * 0.065, -0.035, 0.05); s.rotation.x = -0.42; g.add(s); }
  return g;
};

// ---------------------------------------------------------------- scene
const Inner: React.FC<{ shot: VShot; t: number; d: number; cue?: number }> = ({ shot, t, d, cue = 0 }) => {
  const { scene, camera, gl } = useThree();
  const advance = useThree((s) => s.advance);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const W = useMemo(() => {
    const out = makeOutdoor(), tr = makeTrain(), dust = makeDust(), sal = makeSaloon();
    sal.group.position.set(0, -3000, 0);
    dressNose(tr.cars[0].body as THREE.Group);
    // hero wheels on car 1's rear bogie, side facing the camera (left of travel = -x... wheel index picks sx = -1)
    const heroes: HeroWheel[] = [];
    [4, 6].forEach((i) => { const w = tr.cars[1].wheels[i]; w.children.forEach((c) => (c.visible = false)); const h = heroWheel(-1); w.add(h.g); heroes.push(h); });
    tr.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = true; o.receiveShadow = true; } });
    out.group.traverse((o) => { if (o instanceof THREE.Mesh && o !== out.sky) { o.receiveShadow = true; o.castShadow = !(o.geometry instanceof THREE.PlaneGeometry); } });
    const sun = out.sun; sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05;
    const sc = sun.shadow.camera; sc.near = 1; sc.far = 500; out.group.add(sun.target);
    const sparks = Array.from({ length: 26 }, (_, i) => glow(i % 3 ? "#ffb05a" : "#fff0c8", 0.12 + (i % 5) * 0.06));
    out.group.add(tr.group, dust.group, ...sparks);
    // saloon additions
    const zs = sal.spike.position.z;
    const pas = figure({ coat: "#a8672f", legs: "#3a4048", hair: "#3b2a20" }), con = figure({ coat: "#1d2b46", legs: "#1a2236", hair: "#6e5a48", cap: true });
    const sit = [[-1.07, 0, "#6a7f5c", "#8a6a45"], [1.07, 1.75, "#8a4b52", "#2c2320"], [-0.51, 3.5, "#55708f", "#c9b27c"], [-1.07, 5.25, "#70557d", "#5a3a26"]].map(([x, dz, c, h]) => {
      const p = figure({ coat: c as string, legs: "#30343b", hair: h as string }); p.legL.rotation.x = p.legR.rotation.x = -1.45; p.g.position.set(x as number, -0.3, zs + (dz as number)); p.g.rotation.y = Math.PI; sal.group.add(p.g); return p; });
    const handle = brakeHandle(); handle.position.set(1.375, 1.5, zs - 3.6); handle.rotation.y = -Math.PI / 2; sal.group.add(handle);
    const chips = Array.from({ length: 22 }, (_, i) => { const c = new THREE.Mesh(new THREE.TetrahedronGeometry(0.018 + (i % 4) * 0.008), M(i % 3 ? "#4d5a6a" : "#8d9298", 0.9)); sal.group.add(c); return c; });
    sal.group.add(pas.g, con.g);
    const lamp = new THREE.SpotLight("#fff3dd", 14, 9, 0.75, 0.6, 1.4); lamp.position.set(0.1, 2.25, zs + 1.2); lamp.target.position.set(0.6, 0.3, zs); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; sal.group.add(lamp, lamp.target);
    sal.group.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = !(o.material instanceof THREE.MeshBasicMaterial) && o.geometry.type !== "BoxGeometry" || o === sal.spike; o.receiveShadow = true; } });
    out.group.traverse((o) => { if (o instanceof THREE.Mesh && o !== out.sky && o.geometry.type === "BufferGeometry") { const m = o.material as THREE.Material; m.side = THREE.DoubleSide; const b = o.geometry.boundingBox ?? (o.geometry.computeBoundingBox(), o.geometry.boundingBox!); if (b.max.y < 0.6) o.castShadow = false; } });
    // seats: wider aisle, a free bay where the cameras stand
    sal.group.children.forEach((c) => {
      if (!(c instanceof THREE.Group) || c.children.length !== 4 || c.position.y !== 0) return;
      const sx = Math.sign(c.position.x), inner = Math.abs(c.position.x) < 0.6, row = Math.round((c.position.z - zs) / 1.75);
      if (sx < 0 && inner && row === 2) c.visible = false;
      c.position.x = sx * (inner ? 0.51 : 1.07);
      if (sx > 0 && [-2, -1, 2].includes(row)) c.visible = false;
    });
    sal.group.children.forEach((c) => { if (c instanceof THREE.HemisphereLight) c.intensity = 1.05; if (c instanceof THREE.PointLight) c.intensity = 3; });
    const frame = tr.cars[1].wheels[4].parent!.children[0]; frame.scale.x = 0.45;
    const fill = new THREE.PointLight("#ffe9cc", 0, 9, 1.6); out.group.add(fill);
    const envS = new THREE.Scene(); const eg = new THREE.SphereGeometry(10, 32, 16), ec: number[] = [];
    for (let i = 0; i < eg.attributes.position.count; i++) { const y = eg.attributes.position.getY(i) / 10, c = new THREE.Color(y > 0 ? "#dfe9f2" : "#6d6a55").lerp(new THREE.Color(y > 0 ? "#5d8cc4" : "#3b3d2c"), Math.abs(y)); ec.push(c.r, c.g, c.b); }
    eg.setAttribute("color", new THREE.Float32BufferAttribute(ec, 3)); envS.add(new THREE.Mesh(eg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const env = new THREE.PMREMGenerator(gl).fromScene(envS).texture;
    const root = new THREE.Group(); root.add(out.group, sal.group);
    return { root, out, tr, dust, sal, sparks, heroes, pas, con, sit, handle, chips, zs, fill, env };
  }, [gl]);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 0.9, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.7, levels: 7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
  }), []);
  useEffect(() => { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W, gl]);

  const cam = camera as THREE.PerspectiveCamera, k = t / Math.max(0.01, d), gt = f / fps;
  const indoor = shot === "floor" || shot === "witness" || shot === "cover" || shot === "report" || shot === "handle";
  W.out.group.visible = !indoor; W.sal.group.visible = indoor;
  scene.fog = indoor ? null : new THREE.FogExp2("#c9d3da", shot === "after" ? 0.0012 : 0.0006);
  scene.background = new THREE.Color("#c9d3da");
  W.out.sun.intensity = 3.0; W.out.hemi.intensity = 0.55; scene.environment = W.env; scene.environmentIntensity = indoor ? 0.45 : 0.55; W.fill.intensity = 0;
  W.out.bridge.collapse(0); W.dust.set(0, 0); W.out.memorial.visible = false; W.out.blue.forEach((b) => (b.visible = false));
  W.sparks.forEach((s) => (s.visible = false)); W.tr.glowScale(1); W.tr.headGlow.forEach((h) => (h.material.opacity = 0.35));
  W.heroes.forEach((h) => { h.tyre.position.set(0, 0, 0); h.tyre.rotation.set(0, 0, 0); h.tyre.scale.set(1, 1, 1); h.crack.visible = false; });

  const sh = (a: number) => new THREE.Vector3(Math.sin(gt * 47) + Math.sin(gt * 31.3), Math.sin(gt * 53 + 1) + Math.sin(gt * 37.7), Math.sin(gt * 43 + 2)).multiplyScalar(a * 0.5);
  const look = (p: THREE.Vector3, tg: THREE.Vector3, fov: number, shake = 0) => { cam.position.copy(p).add(sh(shake)); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(tg.clone().add(sh(shake * 0.6))); };
  const sunAt = (p: THREE.Vector3, r: number) => {
    const s = W.out.sun; s.target.position.copy(p); s.position.copy(p).add(new THREE.Vector3(0.35, 0.55, -0.75).normalize().multiplyScalar(200)); s.target.updateMatrixWorld();
    const c = s.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }
  };
  const spin = (s: number) => W.tr.cars.forEach((c) => c.wheels.forEach((w) => (w.rotation.x = s / 0.46)));
  const crash = (tn: number) => {
    crashPose(W.tr, tn); spin(V * Math.min(tn, T_HIT));
    W.out.bridge.collapse(Math.max(0, Math.min(1, (tn - T_HIT - 0.15) / 1.3)));
    W.dust.set(Math.max(0, (tn - T_HIT) / 1.2), Math.max(0, tn - T_HIT));
  };
  const sparkFan = (o: THREE.Vector3, back: THREE.Vector3, side: THREE.Vector3, len: number, a: number, size = 1) => W.sparks.forEach((s, i) => {
    const ph = (gt * (3.2 + (i % 7) * 0.5) + i * 0.377) % 1; s.visible = a > 0.01;
    s.position.copy(o).addScaledVector(back, ph * len * (0.5 + (i % 5) * 0.14)).addScaledVector(side, ph * ((i % 9) / 9 - 0.25) * len * 0.4).add(new THREE.Vector3(0, Math.sin(ph * 2.6) * len * 0.1 * ((i % 4) + 0.4) , 0));
    s.material.opacity = a * (1 - ph); const z = size * (0.1 + (i % 5) * 0.05); s.scale.set(z, z, 1);
  });

  switch (shot) {
    case "pass": { // low beside the track: the train fills the frame within two seconds
      const sc = SB - 2600, sN = sc - 5 + 21 * (t - d * 0.72) ; runPose(W.tr, sN); spin(sN); W.tr.glowScale(1.5);
      sunAt(lineAt(sc - 30, 0), 70);
      look(lineAt(sc, -1.1 + k * -0.6, 1.25), lineAt(sc - lerp(60, 26, ease(k)), TS - 0.2, lerp(3.4, 2.7, k)), lerp(44, 54, ease(k)), 0.03 + 0.07 * ease(k * 1.2));
      break;
    }
    case "chase": { // flying ahead of the nose, then rising along the train
      const sN = SB - 3500 + V * t; runPose(W.tr, sN); spin(sN); W.tr.glowScale(1.1);
      const e = ease(k); sunAt(lineAt(sN - 25, 0), 75);
      look(lineAt(sN + lerp(13, 24, e), lerp(-4.6, -13, e), lerp(1.7, 12, e)), lineAt(sN - lerp(5, 26, e), lerp(1.6, 1.2, e), lerp(2.7, 1.2, e)), lerp(50, 46, e), 0.03);
      break;
    }
    case "wheel": case "burst": {
      const sN = SB - 3300 + V * t; runPose(W.tr, sN); spin(sN);
      if (shot === "wheel") { const rot = lerp(-1.0, 0.62, k); runPose(W.tr, SB - 3300 + rot * 0.46); spin(rot * 0.46); }
      const car = W.tr.cars[1], w = car.wheels[4], h = W.heroes[0]; car.group.updateMatrixWorld(true);
      const wp = w.getWorldPosition(new THREE.Vector3()), left = new THREE.Vector3(-1, 0, 0).applyQuaternion(car.group.quaternion), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(car.group.quaternion);
      // world.ts builds car-local +x to the left of travel for some headings: pick the outward side by construction
      const out = wp.clone().sub(car.group.getWorldPosition(new THREE.Vector3())); const lft = left.dot(out) > 0 ? left : left.clone().negate();
      sunAt(wp, 14); W.fill.position.copy(wp).addScaledVector(lft, 2.2).add(new THREE.Vector3(0, 0.5, 0)).addScaledVector(fwd, 0.8); W.fill.intensity = 9;
      if (shot === "wheel") { h.crack.visible = k > 0.25;
        look(wp.clone().addScaledVector(lft, lerp(2.5, 1.15, ease(k))).addScaledVector(fwd, lerp(1.3, 0.35, ease(k))).add(new THREE.Vector3(0, lerp(0.35, 0.12, k), 0)), wp.clone().addScaledVector(fwd, lerp(0, 0.12, ease(k))).add(new THREE.Vector3(0, lerp(0, 0.14, ease(k)), 0)), 42, 0.008);
      } else { const a = Math.max(0, t - cue);
        h.tyre.position.set(-0.05 - a * 0.5, -a * 0.12, 0); h.tyre.rotation.set(0, a * 0.7, a * 0.9); h.tyre.scale.set(1, 1 + a * 0.3, 1 - Math.min(0.35, a * 0.35));
        if (a > 0) sparkFan(wp.clone().add(new THREE.Vector3(0, -0.4, 0)).addScaledVector(lft, 0.15), fwd.clone().negate(), lft, 4.2, 1, 1.5);
        look(wp.clone().addScaledVector(lft, lerp(1.7, 2.5, ease(k))).addScaledVector(fwd, 0.9).add(new THREE.Vector3(0, 0.22, 0)), wp.clone().addScaledVector(fwd, -0.35).add(new THREE.Vector3(0, 0.02, 0)), 52, a > 0 ? 0.07 * Math.max(0.35, 1 - a * 0.8) : 0.015); }
      break;
    }
    case "floor": case "witness": case "cover": case "report": case "handle": {
      const R = W.sal.group.position, z = R.z + W.zs, P = (x: number, y: number, dz: number) => new THREE.Vector3(R.x + x, R.y + y, z + dz);
      W.sal.scroll(gt);
      const up = shot === "floor" ? ease((t - cue) / 0.09) : 1, a = shot === "floor" ? Math.max(0, t - cue) : 9;
      W.sal.spike.position.y = lerp(-0.62, 0.42, up); W.sal.spike.scale.set(1.35, 1.25, 1.35);
      W.sal.group.children.filter((c) => c instanceof THREE.Mesh && c.geometry.type === "CircleGeometry").forEach((c) => { c.visible = up > 0.05; c.scale.setScalar(1.25); });
      W.chips.forEach((c, i) => { c.visible = a > 0 && shot === "floor"; const an = i * 2.4, v = 0.5 + (i % 5) * 0.22, vy = 2.0 + (i % 6) * 0.45;
        c.position.set(0.64 + Math.cos(an) * v * a, Math.max(0.02, 0.05 + vy * a - 4.9 * a * a), W.zs + Math.sin(an) * v * a); c.rotation.set(a * 9 + i, a * 7, i); });
      (W.sal.spike.material as THREE.MeshStandardMaterial).color.set("#8d9298"); (W.sal.spike.material as THREE.MeshStandardMaterial).metalness = 0.55; W.sal.spike.position.x = 0.25; W.sal.spike.position.z = W.zs - 0.02;
      W.sal.group.children.filter((c) => c instanceof THREE.Mesh && c.geometry.type === "CircleGeometry").forEach((c) => c.position.set(0.27, 0.012, W.zs));
      W.chips.forEach((c) => (c.position.x -= 0.38));
      const rep = shot === "report"; W.pas.g.visible = shot === "witness" || shot === "cover" || rep; W.con.g.visible = rep;
      W.sit[2].g.visible = !rep; W.sit.forEach((p, i) => { p.head.rotation.y = i % 2 ? -0.35 : 0.35; p.head.rotation.x = 0.1; });
      if (shot === "floor") look(P(lerp(-0.02, -0.06, k), lerp(1.3, 0.92, ease(k)), lerp(-2.1, -1.55, ease(k))), P(lerp(0.2, 0.2, ease(k)), lerp(0.85, 0.5, ease(k)), 0), 56, a > 0 ? 0.1 * Math.exp(-a * 3) + 0.006 : 0.006);
      else if (shot === "witness" || shot === "cover") { // he looks at the metal, recoils
        const re = ease(t / 0.25); W.pas.g.position.set(-0.02, Math.sin(Math.min(1, t / 0.3) * Math.PI) * 0.04, W.zs + 0.72 + re * 0.12); W.pas.g.rotation.set(-0.06 * re, Math.PI - 0.15, 0);
        W.pas.armL.rotation.set(-1.1 * re, 0, -0.35); W.pas.armR.rotation.set(-0.95 * re, 0, 0.35); W.pas.head.rotation.set(0.38 - 0.1 * k, 0.0, 0.05);
        look(P(lerp(-0.1, -0.04, k), lerp(0.95, 1.05, k), lerp(-1.35, -1.1, k)), P(0.1, lerp(1.0, 1.12, k), 0.6), 58, 0.006);
        if (shot === "cover") { // still for the thumbnails: room for the title above (9:16) or on the left (16:9)
          const st = W.sal.spike.material as THREE.MeshStandardMaterial; st.color.set("#a9b1b9"); st.emissive.set("#22262b"); W.pas.armL.rotation.set(0.12, 0, -0.16); W.pas.armR.rotation.set(0.12, 0, 0.16); W.sal.spike.scale.set(1.7, 1.45, 1.6); W.sal.spike.position.y = 0.5; W.sal.spike.updateMatrixWorld();
          W.pas.head.rotation.set(0.3, 0.12, 0.06); W.pas.g.position.z = W.zs + 0.62; W.con.g.visible = false; W.sit.forEach((p) => (p.g.visible = false));
          if (cam.aspect < 1) look(P(-0.1, 1.28, -1.95), P(0.03, 1.24, 0.3), 70); else look(P(-0.08, 1.2, -1.6), P(1.0, 0.95, 0.6), 58);
        }
      } else if (rep) { // passenger and train attendant, seen from the side bay
        W.pas.g.position.set(-0.05, 0, W.zs + 3.1); W.pas.g.rotation.set(0.05, 0.18, 0); W.pas.armR.rotation.set(-0.7 + Math.sin(gt * 9) * 0.08, 0, 0.3); W.pas.armL.rotation.set(0.95, 0, -0.35); W.pas.head.rotation.set(-0.02 + Math.sin(gt * 11) * 0.03, 0.12, 0);
        W.con.g.position.set(-0.05, 0, W.zs + 3.84); W.con.g.rotation.set(0, Math.PI - 0.18, 0); W.con.armR.rotation.set(-0.3, 0, 0.12); W.con.armL.rotation.set(-0.5, 0, -0.1); W.con.head.rotation.set(0.05, -0.1, 0.06);
        look(P(lerp(1.36, 1.3, k), 1.5, 3.47), P(-0.1, 1.3, 3.47), 72, 0.006);
      } else look(P(lerp(0.15, 0.72, ease(k)), 1.52, lerp(-3.05, -3.4, ease(k))), P(1.37, 1.55, -3.6), 48, 0.008);
      break;
    }
    case "switch": { // over the first switch: the train comes at us, the loose tyre throwing sparks
      const tn = lerp(-1.15, 0.75, k); crash(tn); W.tr.glowScale(1.5); sunAt(lineAt(SW1, 0), 70);
      const c = W.tr.cars[1].wheels[4].getWorldPosition(new THREE.Vector3()); sparkFan(c.setY(0.9), new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), 14, 1, 7);
      look(lineAt(SW1 + lerp(64, 74, k), -8, lerp(8.5, 11, k)), lineAt(SW1 + lerp(4, 22, k), 0.2, 0.8), 46, 0.04 + 0.12 * Math.max(0, k - 0.6));
      break;
    }
    case "bridge": { // the last second before the pier
      const tn = T_HIT - 0.75 + 0.75 * k; crash(tn); sunAt(lineAt(SB - 25, 0), 75);
      const c = W.tr.cars[3].group.position.clone().setY(0.9); sparkFan(c, new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), 16, 1, 8);
      look(lineAt(SB - lerp(66, 52, k), lerp(-17, -13, k), lerp(5.5, 4.4, k)), lineAt(SB - 5, 0.6, 3.7), 43, 0.05 + 0.2 * k);
      break;
    }
    case "after": {
      crash(T_HIT + 20); W.dust.set(2.4, 30); sunAt(lineAt(SB - 40, 0), 110); W.out.sun.intensity = 2.5;
      W.out.blue.forEach((b, i) => { b.visible = true; b.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(gt * 9 + i * 1.3)); });
      look(lineAt(SB - 175 + k * 12, -46, 54 - k * 4), lineAt(SB - 42, 0, 0), 46);
      break;
    }
  }
  cam.near = indoor ? 0.02 : 0.1; cam.far = 30000; cam.updateProjectionMatrix();

  useEffect(() => {
    const h = delayRender(`short ${f}`);
    const raf = requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); });
    return () => { cancelAnimationFrame(raf); continueRender(h); };
  }, [f, advance]);
  return (<EffectComposer multisampling={4}><primitive object={fx.bloom} dispose={null} /><primitive object={fx.tone} dispose={null} /></EffectComposer>);
};

export const Short3D: React.FC<{ shot: VShot; t: number; d: number; cue?: number }> = (p) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} shadows camera={{ fov: 46, near: 0.1, far: 30000, position: [0, 50, 100] }}
      gl={{ antialias: false, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}>
      <Inner {...p} />
    </ThreeCanvas>
  );
};
export const V_SHOTS: VShot[] = ["pass", "chase", "wheel", "burst", "floor", "witness", "report", "handle", "switch", "bridge", "after"];
export const VShotTest: React.FC = () => { // frame = shot * 3 + phase (0.15 / 0.55 / 0.95)
  const f = useCurrentFrame(); const D = [2.8, 4.4, 2.1, 1, 2.4, 1.2, 1, 2, 2.2, 0.9, 2], i = Math.floor(f / 3), d = D[i];
  return <Short3D shot={V_SHOTS[i]} t={d * [0.15, 0.55, 0.95][f % 3]} d={d} cue={[0, 0, 0, 0.2, 0.7, 0, 0, 0, 0, 0, 0][i]} />;
};
