// Los Rodeos 1977, simplified, in metres. Runway along X (centre z = 0), KLM starts at -X and rolls towards +X; apron, tower and taxiway on +Z.
import * as THREE from "three";
import { glow } from "../eschede/world";
import { mat } from "./jumbo";

export const RW = 1700, TWZ = 172, RWW = 45;
export const EXITS = [{ n: "1", x: 900, dx: 0 }, { n: "2", x: 520, dx: 0 }, { n: "3", x: 90, dx: 272 }, { n: "4", x: -330, dx: -150 }]; // dx: offset where the exit meets the taxiway
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const fbm = (x: number, y: number, o = 5) => { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= 0.5; } return s; };
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type Ctx = CanvasRenderingContext2D;
const tex = (w: number, h: number, draw: (x: Ctx) => void, srgb = true) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** island height: flat plateau for the airport, hills around, falling to the sea 620 m below */
export const height = (x: number, z: number) => {
  const flat = Math.max(sm(1900, 3400, Math.abs(x)), sm(620, 1700, z), sm(330, 1500, -z)); // 0 on the plateau
  const R = Math.hypot(x * 0.62, z), hills = (fbm(x / 1500 + 5, z / 1500 + 9) - 0.36) * 900 * (z > 0 ? 1.0 : 0.8), ridge = Math.exp(-(((z - 3600) / 1300) ** 2)) * 520 * (0.6 + 0.7 * fbm(x / 1200, 3));
  return flat * (hills + ridge) - sm(5200, 9200, R) * 1250 - 0.35;
};
export const makeSky = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(90000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { zen: { value: new THREE.Color("#4b77ad") }, hor: { value: new THREE.Color("#e7c9a4") }, fogC: { value: new THREE.Color("#7f8c99") }, k: { value: 0 }, sun: { value: new THREE.Vector3(-0.75, 0.2, -0.6).normalize() }, sunC: { value: new THREE.Color("#ffd9a0") }, cl: { value: 1 }, tt: { value: 0 } },
  vertexShader: `varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 v; uniform vec3 zen,hor,fogC,sun,sunC; uniform float k,cl,tt; float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5); }
  float n(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float b(vec2 q){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*n(q); q=q*2.03+7.; a*=.5; } return s; }
  void main(){ vec3 d=normalize(v); float y=max(d.y,0.); vec3 c=mix(hor,zen,pow(y,.48)); float s=max(dot(d,sun),0.); c+=sunC*(pow(s,8.)*.3+pow(s,220.)*1.1);
    if(cl>0. && d.y>0.01){ vec2 q=d.xz/(d.y+.09)*1.5+tt*.01; float m=smoothstep(.48,.78,b(q)); vec3 cc=mix(vec3(.62,.66,.74),vec3(1.,.95,.88),b(q+.35)*1.25)+sunC*pow(s,4.)*.25; c=mix(c,cc,m*.75*cl*smoothstep(.0,.12,d.y)); }
    vec3 F=fogC*(1.+.18*smoothstep(-.1,.9,d.y)); gl_FragColor=vec4(mix(c,F,k),1.); }` })); m.renderOrder = -10; return m; };

const asphalt = (base: number, streak: boolean) => { const S = 1024; return tex(S, S, (x) => { const im = x.createImageData(S, S); for (let i = 0; i < S * S; i++) { const px = i % S, py = (i / S) | 0, p = fbm(px / 64, py / 64, 3) * 26 - 13 + (hash(px, py) - 0.5) * 26, v = base + p; im.data[i * 4] = v; im.data[i * 4 + 1] = v + 2; im.data[i * 4 + 2] = v + 6; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  if (streak) for (let i = 0; i < 90; i++) { const y = S * (0.5 + (hash(i, 1) - 0.5) * 0.5 * hash(i, 5)); x.fillStyle = `rgba(8,9,11,${0.05 + hash(i, 2) * 0.12})`; x.fillRect(hash(i, 3) * S, y, 200 + hash(i, 4) * 800, 3 + hash(i, 6) * 7); }
  x.strokeStyle = "rgba(10,12,14,0.5)"; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); let y = (i + 0.5) * S / 4; x.moveTo(0, y); for (let q = 0; q <= S; q += 32) x.lineTo(q, y + (hash(q, i) - 0.5) * 6); x.stroke(); } }); };
const puddles = () => tex(512, 512, (x) => { const im = x.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = 255 * (0.42 + 0.5 * sm(0.36, 0.6, fbm((i % 512) / 60, ((i / 512) | 0) / 60, 4))); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); }, false);
const strip = (pts: [number, number][], y: number, m: THREE.Material, uvs = 60) => { const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / uvs; u[i * 2 + 1] = p.getZ(i) / uvs; } g.setAttribute("uv", new THREE.BufferAttribute(u, 2)); const me = new THREE.Mesh(g, m); me.position.y = y; return me; };
/** soft fog puff texture */
const puff = (() => { let t: THREE.CanvasTexture | null = null; return () => t ?? (t = tex(256, 256, (x) => { const im = x.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const px = (i % 256) / 128 - 1, py = ((i / 256) | 0) / 128 - 1, r = Math.hypot(px, py), n = fbm(px * 2.6 + 9, py * 2.6 + 4, 5); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 1.1 * sm(0.22, 0.75, n + 0.25 * (1 - r)); } x.putImageData(im, 0, 0); })); })();

/** sprites fade out where they would cut into the ground plane */
export const soften = (m: THREE.SpriteMaterial, h: number) => { const u = { value: 0 }, w = { value: h }; m.userData.g = u; m.onBeforeCompile = (s) => { s.uniforms.uG = u; s.uniforms.uH = w; s.vertexShader = s.vertexShader.replace("void main() {", "varying float vWY;\nvoid main() {").replace("#include <fog_vertex>", "#include <fog_vertex>\nvWY = (inverse(viewMatrix) * mvPosition).y;"); s.fragmentShader = s.fragmentShader.replace("void main() {", "varying float vWY; uniform float uG; uniform float uH;\nvoid main() {").replace("#include <opaque_fragment>", "diffuseColor.a *= smoothstep(uG, uG + uH, vWY);\n#include <opaque_fragment>"); }; return m; };
/** denser fog on the ground than in the air, so the far runway melts into the haze */
export const groundFog = { value: 2.3 };
const lowFog = <T extends THREE.Material>(m: T): T => { m.onBeforeCompile = (s) => { s.uniforms.uM = groundFog; s.fragmentShader = s.fragmentShader.replace("void main() {", "uniform float uM;\nvoid main() {").replace("#include <fog_fragment>", "#ifdef USE_FOG\n float fd = fogDensity * uM * vFogDepth; gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 1.0 - exp(-fd * fd));\n#endif"); }; return m; };
export type Field = ReturnType<typeof makeField>;
export const makeField = () => {
  const g = new THREE.Group();
  // terrain
  const N = 230, S = 22000, tg = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = tg.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const k = 0.25 + 0.75 * Math.min(1, Math.hypot(x, z) / (S / 2)); x *= k; z *= k; const h = height(x, z); p.setXYZ(i, x, h, z); const q = fbm(x / 420, z / 420, 4); c.set("#59683a").lerp(new THREE.Color(q > 0.5 ? "#7c7a4a" : "#3c5230"), Math.min(1, Math.abs(q - 0.5) * 3.2)); if (h > 220) c.lerp(new THREE.Color("#2f4229"), sm(220, 420, h) * 0.8); if (h < -300) c.lerp(new THREE.Color("#6d5c48"), sm(-300, -560, h)); col.set([c.r, c.g, c.b], i * 3); }
  tg.setAttribute("color", new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  const gt = asphalt(205, false); const terr = new THREE.Mesh(tg, lowFog(new THREE.MeshStandardMaterial({ vertexColors: true, map: gt, roughness: 1 }))); gt.repeat.set(140, 140); g.add(terr);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(170000, 170000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#2b5b80", roughness: 0.3, metalness: 0.25 })); sea.position.y = -620; g.add(sea);
  const teide = new THREE.Mesh(new THREE.ConeGeometry(15000, 3900, 48, 12), new THREE.MeshStandardMaterial({ color: "#6d7384", roughness: 1 })); { const q = teide.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const a = fbm(q.getX(i) / 2600 + 3, q.getZ(i) / 2600 + 8, 4) - 0.5, y = q.getY(i); if (y < 1900) q.setXYZ(i, q.getX(i) * (1 + a * 0.45), y + a * 420, q.getZ(i) * (1 + a * 0.45)); } teide.geometry.computeVertexNormals(); } teide.position.set(-36000, 700, 9000); g.add(teide);
  // paved surfaces
  const wet = puddles(); wet.repeat.set(1, 1); const rwT = asphalt(62, true), twT = asphalt(88, false);
  const rwM = lowFog(new THREE.MeshStandardMaterial({ map: rwT, roughnessMap: wet, roughness: 0.85, metalness: 0.05 })), twM = lowFog(new THREE.MeshStandardMaterial({ map: twT, roughnessMap: wet, roughness: 0.95, metalness: 0.03 }));
  g.add(strip([[-RW - 60, -RWW / 2 - 5], [RW + 60, -RWW / 2 - 5], [RW + 60, RWW / 2 + 5], [-RW - 60, RWW / 2 + 5]], 0.02, rwM, 56));
  g.add(strip([[-RW + 90, TWZ - 12], [RW, TWZ - 12], [RW, TWZ + 12], [-RW + 90, TWZ + 12]], 0.03, twM)); // parallel taxiway
  g.add(strip([[620, TWZ + 8], [RW + 40, TWZ + 8], [RW + 40, 392], [620, 392]], 0.035, twM)); // apron
  for (const x of [-RW + 102, RW - 12]) g.add(strip([[x - 12, 20], [x + 12, 20], [x + 12, TWZ], [x - 12, TWZ]], 0.032, twM));
  for (const e of EXITS) g.add(strip([[e.x - 17, 20], [e.x + 17, 20], [e.x + e.dx + 15, TWZ], [e.x + e.dx - 15, TWZ]], 0.034, twM));
  g.add(strip([[-RW - 40, -58], [-RW + 100, -58], [-RW + 100, 0], [-RW - 40, 0]], 0.018, rwM, 56)); // turning pad
  // paint
  const white = lowFog(new THREE.MeshStandardMaterial({ color: "#c9ccca", roughness: 0.8 })), yel = lowFog(new THREE.MeshStandardMaterial({ color: "#c79a2a", roughness: 0.8 }));
  const quad = (w: number, d: number, x: number, z: number, m: THREE.Material, ry = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); q.position.set(x, 0.055, z); q.rotation.y = ry; g.add(q); return q; };
  for (let x = -RW + 190; x < RW - 180; x += 60) quad(32, 0.9, x, 0, white);
  for (const s of [-1, 1]) { quad(2 * RW, 0.9, 0, s * (RWW / 2 - 0.8), white); for (let i = 0; i < 6; i++) for (const k of [-1, 1]) quad(30, 1.8, s * (RW - 26), k * (3.4 + i * 3), white); for (const k of [-1, 1]) for (const [dx, n] of [[300, 3], [450, 2], [600, 1]]) for (let i = 0; i < n; i++) quad(24, 2.4, s * (RW - dx), k * (8 + i * 4), white); }
  const num = (t: string, x: number, ry: number) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(14, 20).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, map: tex(256, 364, (c2) => { c2.fillStyle = "#cfd2d0"; c2.font = '700 270px "Inter Display", Inter, sans-serif'; c2.textAlign = "center"; c2.textBaseline = "middle"; c2.fillText(t, 128, 190, 240); }), roughness: 0.8 })); q.position.set(x, 0.06, 0); q.rotation.y = ry; g.add(q); };
  num("30", -RW + 78, -Math.PI / 2); num("12", RW - 78, Math.PI / 2);
  quad(2 * RW - 90, 0.35, 45, TWZ, yel); for (const e of EXITS) { const L2 = Math.hypot(e.dx, TWZ), q = quad(L2, 0.35, e.x + e.dx / 2, TWZ / 2, yel, Math.atan2(-TWZ, e.dx)); q.position.y = 0.058; }
  // lights
  const lights = new THREE.Group(); g.add(lights); const edge: THREE.Sprite[] = [];
  const lamp = (x: number, z: number, c2: string, s: number) => { const q = glow(c2, s); q.position.set(x, 0.9, z); q.userData.s = s; soften(q.material as THREE.SpriteMaterial, 0.9); (q.material as THREE.SpriteMaterial).color.multiplyScalar(1.7); lights.add(q); edge.push(q); };
  for (let x = -RW; x <= RW; x += 50) for (const s of [-1, 1]) lamp(x, s * (RWW / 2 + 2), Math.abs(x) > RW - 1 ? "#ff5a3a" : "#ffe6b8", 3.4);
  for (let i = -5; i <= 5; i++) { lamp(-RW - 14, i * 4, "#ff4030", 3); lamp(RW + 14, i * 4, "#ff4030", 3); }
  for (let x = -RW + 120; x < RW; x += 60) { lamp(x, TWZ - 14, "#4f8cff", 2.2); }
  for (const e of EXITS) for (const k of [0.25, 0.5, 0.75]) for (const s of [-19, 19]) lamp(e.x + e.dx * k + s, TWZ * k + 8, "#4f8cff", 2);
  // buildings: terminal, hangars, tower
  const wall = mat("#d9d3c6", 0.85), glass = new THREE.MeshStandardMaterial({ color: "#1d2a36", roughness: 0.15, metalness: 0.4, emissive: "#ffcf8a", emissiveIntensity: 0.16 }), roof = mat("#7a736a", 0.9), con = mat("#bdb8ac", 0.9);
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  box(240, 9, 34, 1130, 4.5, 432, wall); box(242, 1, 37, 1130, 9.4, 432, roof); box(232, 3.4, 0.6, 1130, 5.2, 414.8, glass); box(150, 5, 22, 1130, 12, 438, wall); box(146, 2.4, 0.6, 1130, 12.4, 426.8, glass); for (let i = 0; i < 25; i++) box(0.7, 6, 1, 1016 + i * 9.5, 3, 413.6, con);
  for (let i = 0; i < 3; i++) { box(60, 15, 46, 1420 + i * 74, 7.5, 450, mat(["#a8aeb2", "#b4aea0", "#9fa8ad"][i], 0.8)); box(48, 11, 0.6, 1420 + i * 74, 5.6, 426.6, mat("#5b646c", 0.7)); }
  const tw = new THREE.Group(); tw.position.set(930, 0, 405); g.add(tw); const tb = (w: number, h: number, d: number, y: number, m: THREE.Material) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(w, d, h, 8), m); b.position.y = y; tw.add(b); return b; };
  tb(3.6, 17, 4.2, 8.5, con); tb(6.4, 1.2, 4.2, 17.4, roof); tb(6.8, 3.4, 5.9, 19.7, glass); tb(7.4, 0.7, 7.4, 21.8, roof); tb(0.09, 7, 0.12, 25.5, roof); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8, q = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.6, 0.22), con); q.position.set(Math.cos(a) * 6.35, 19.7, Math.sin(a) * 6.35); tw.add(q); } const tb2 = glow("#ff2a18", 6); tb2.position.set(0, 29, 0); tw.add(tb2);
  // town and trees
  const dm = new THREE.Object3D(), houses = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.9 }), 1500), hc = ["#efe6d5", "#e8d5bb", "#f4f1ea", "#d9b590", "#cfd3cf", "#c98f6a"]; let n = 0;
  for (let i = 0; n < 1500 && i < 9000; i++) { const a = hash(i, 1) * Math.PI * 2, R = 900 + Math.pow(hash(i, 2), 1.4) * 3600, x = 1500 + Math.cos(a) * R * 1.4, z = 900 + Math.sin(a) * R; if ((Math.abs(x) < 2150 && z > -420 && z < 560) || fbm(x / 500, z / 500, 3) < 0.45) continue; const h = height(x, z); if (h < -250 || h > 330) continue; const s = 9 + hash(i, 3) * 11; dm.position.set(x, h + s * 0.25, z); dm.scale.set(s, s * (0.6 + hash(i, 4) * 0.8), s * (0.8 + hash(i, 5))); dm.rotation.y = hash(i, 6) * 3; dm.updateMatrix(); houses.setMatrixAt(n, dm.matrix); houses.setColorAt(n, new THREE.Color(hc[i % 6])); n++; } houses.count = n; g.add(houses);
  const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: "#2e4327", roughness: 1 }), 2200); n = 0;
  for (let i = 0; n < 2200 && i < 9000; i++) { const x = (hash(i, 11) - 0.5) * 7400, z = (hash(i, 12) - 0.5) * 6000; if ((Math.abs(x) < 1950 && z > -170 && z < 560) || fbm(x / 340 + 40, z / 340, 3) < 0.5) continue; const s = 3 + hash(i, 13) * 6; dm.position.set(x, height(x, z) + s * 0.6, z); dm.scale.set(s, s * 1.2, s); dm.rotation.y = i; dm.updateMatrix(); trees.setMatrixAt(n++, dm.matrix); } trees.count = n; g.add(trees);
  // fog puffs (positions set per shot)
  const wisps = new THREE.Group(); g.add(wisps); for (let i = 0; i < 26; i++) { const q = new THREE.Sprite(soften(new THREE.SpriteMaterial({ map: puff(), color: "#aab4bf", transparent: true, depthWrite: false, opacity: 0.3, fog: false, rotation: i * 1.7 }), 26)); wisps.add(q); }
  return { g, sea, terr, lights, edge, wisps, teide, tower: tw, glass,
    /** fog puffs drifting inside a box around c */
    setWisps: (o: number, t: number, cx: number, cy: number, cz: number, w: number, h: number, d: number, size: number, color: THREE.ColorRepresentation) => { wisps.visible = o > 0; wisps.children.forEach((q, i) => { const s = q as THREE.Sprite, u = (hash(i, 21) + t * (0.006 + 0.01 * hash(i, 22))) % 1; s.position.set(cx + (u - 0.5) * w, cy + (hash(i, 23) - 0.3) * h, cz + (hash(i, 24) - 0.5) * d); const z = size * (0.6 + hash(i, 25) * 0.9); s.scale.set(z * 1.7, z, 1); s.material.opacity = o * Math.sin(Math.PI * u) * (0.5 + 0.5 * hash(i, 26)); s.material.color.set(color); }); },
    /** lamps glow bigger in fog, fade with distance (a stand-in for in-scattering) */
    setLamps: (cam: THREE.Vector3, on: number, range: number, k = 1) => { lights.visible = on > 0; edge.forEach((q) => { const D = q.position.distanceTo(cam); (q.material as THREE.SpriteMaterial).opacity = on * Math.exp(-D / range); q.scale.setScalar(q.userData.s * k * (1 + Math.min(2.2, D / 260)) * Math.min(1, 0.25 + D / 70)); }); } };
};
