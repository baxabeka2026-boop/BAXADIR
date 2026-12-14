// Night sky over Lake Constance with the two aircraft. One component, several camera/flight setups ("shot").
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { makeB757, makeTu154, animateLights } from "./planes";

export type Shot = "open" | "tu154" | "b757" | "impact" | "thumb";

const skyMaterial = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {},
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
      void main(){
        float y = vP.y;
        vec3 top = vec3(0.012,0.02,0.05), hor = vec3(0.10,0.12,0.21), low = vec3(0.07,0.085,0.14);
        vec3 c = y > 0.0 ? mix(hor, top, pow(clamp(y,0.0,1.0), 0.45)) : mix(hor, low, pow(clamp(-y*3.0,0.0,1.0),0.6));
        // stars
        vec3 q = floor(vP * 420.0);
        float s = step(0.9975, h(q)) * smoothstep(0.02, 0.25, y);
        c += vec3(s) * (0.6 + 0.4*h(q+1.0));
        // moon glow
        vec3 md = normalize(vec3(-0.6, 0.35, -0.7));
        float m = max(dot(vP, md), 0.0);
        c += vec3(0.75,0.8,0.95) * (pow(m, 1800.0)*3.0 + pow(m, 40.0)*0.08);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

/** lake + town lights far below (world units = metres, cruise at y = 0, ground at -10600) */
const makeGround = () => {
  const g = new THREE.Group();
  const land = new THREE.Mesh(new THREE.PlaneGeometry(400000, 400000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#0b111c" }));
  land.position.y = -10600; g.add(land);
  const lakeShape = new THREE.Shape();
  const pts = [[-30, 8], [-10, 12], [8, 6], [22, 0], [38, -8], [46, -16], [40, -22], [22, -18], [8, -12], [-4, -6], [-18, -2], [-32, 2]];
  pts.forEach(([x, z], i) => (i ? lakeShape.lineTo(x * 1000, z * 1000) : lakeShape.moveTo(x * 1000, z * 1000)));
  const lake = new THREE.Mesh(new THREE.ShapeGeometry(lakeShape).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#13233a" }));
  lake.position.y = -10590; g.add(lake);
  // town lights as points
  const n = 4000, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const towns = [[-12, 14], [2, 10], [24, 4], [44, -12], [40, -26], [10, -16], [-8, -10], [-40, 20], [60, 30], [-50, -30], [70, -40], [-70, 5]];
  for (let i = 0; i < n; i++) {
    const t = towns[i % towns.length];
    const r = rnd() * rnd() * 6000;
    const a = rnd() * Math.PI * 2;
    pos[i * 3] = t[0] * 1000 + Math.cos(a) * r; pos[i * 3 + 1] = -10580; pos[i * 3 + 2] = t[1] * 1000 + Math.sin(a) * r;
    const w = 0.55 + rnd() * 0.45; col[i * 3] = 1.0 * w; col[i * 3 + 1] = 0.72 * w; col[i * 3 + 2] = 0.38 * w;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.85 })));
  return g;
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const Inner: React.FC<{ shot: Shot; t: number; d: number }> = ({ shot, t, d }) => {
  const { scene, camera } = useThree();
  const advance = useThree((s) => s.advance);
  const f = useCurrentFrame();
  const world = useMemo(() => {
    const tu = makeTu154(), b = makeB757();
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.SphereGeometry(300000, 32, 16), skyMaterial()));
    root.add(makeGround());
    root.add(new THREE.HemisphereLight("#8fa6d8", "#0a0c12", 0.9));
    const moon = new THREE.DirectionalLight("#b9c8ff", 2.2); moon.position.set(-0.6, 0.35, -0.7).multiplyScalar(1000); root.add(moon);
    const fill = new THREE.DirectionalLight("#ffb070", 0.45); fill.position.set(0.5, -1, 0.6); root.add(fill);
    root.add(tu.group, b.group);
    return { root, tu, b };
  }, []);
  useEffect(() => { scene.add(world.root); scene.fog = new THREE.FogExp2("#141b2c", 1 / 70000); return () => { scene.remove(world.root); }; }, [scene, world]);

  // flight geometry: collision point at origin (cruise altitude y=0). Tu-154 flies toward -X+, DHL crosses at ~110 deg.
  const cam = camera as THREE.PerspectiveCamera;
  const tuDir = v(-1, 0, 0), bDir = v(Math.cos(Math.PI * 0.61), 0, -Math.sin(Math.PI * 0.61)).normalize().multiplyScalar(-1);
  const place = (p: THREE.Object3D, dir: THREE.Vector3, dist: number, alt: number, pitch = 0) => {
    p.position.copy(dir.clone().multiplyScalar(-dist)).setY(alt);
    p.rotation.set(0, Math.atan2(-dir.z, dir.x), pitch, "YXZ");
    p.rotation.order = "YZX";
  };
  const k = t / Math.max(d, 0.01);
  if (shot === "open") {
    // wide, slow: both far apart, closing; camera high and behind, slowly drifting
    const dist = 2600 - t * 70;
    place(world.tu.group, tuDir, dist, 0);
    place(world.b.group, bDir, dist * 0.97, 0);
    // camera rides behind/beside the Tu-154; the DHL's lights approach from the far left
    const tp = world.tu.group.position;
    cam.fov = 40;
    cam.position.set(tp.x + 110 - t * 1.2, tp.y + 20, tp.z + 70 + t * 1.0);
    cam.lookAt(tp.x - 420, tp.y - 25, tp.z - 160);
  } else if (shot === "tu154") {
    place(world.tu.group, tuDir, 30000, 0);
    world.b.group.position.set(0, -99999, 0);
    const p = world.tu.group.position;
    const a = 0.9 + k * 1.1;
    cam.fov = 32;
    cam.position.set(p.x + Math.cos(a) * 95, p.y + 14 + k * 8, p.z + Math.sin(a) * 95);
    cam.lookAt(p.x - 4, p.y, p.z);
  } else if (shot === "thumb") {
    // nose to nose, both banking slightly, close to camera
    const tu = world.tu.group, b = world.b.group;
    tu.position.set(34, 4, 0); tu.rotation.order = "YXZ"; tu.rotation.set(0.0, Math.PI + 0.38, -0.06);
    b.position.set(-34, -5, 6); b.rotation.order = "YXZ"; b.rotation.set(0.0, -0.38, -0.08);
    cam.fov = 40;
    cam.position.set(0, 12, 96);
    cam.lookAt(0, 3, 0);
  } else if (shot === "b757") {
    place(world.b.group, bDir, 30000, 0);
    world.tu.group.position.set(0, -99999, 0);
    const p = world.b.group.position;
    const yaw = Math.atan2(-bDir.z, bDir.x);
    const a = yaw + Math.PI * 0.75 - k * 0.9;
    cam.fov = 32;
    cam.position.set(p.x + Math.cos(a) * 90, p.y - 10 + k * 18, p.z - Math.sin(a) * 90);
    cam.lookAt(p.x, p.y, p.z);
  } else {
    // impact: both descending (~2500 ft/min ~ 13 m/s) toward the crossing point; slowed real time
    const slow = 0.45; // slow motion
    const rem = Math.max(0, (d - 3.5) - t) * slow; // real seconds to contact (contact at d-3.5)
    const dist = 15 + rem * 240;
    const pitch = -0.05;
    place(world.tu.group, tuDir, dist, rem * 13, pitch);
    place(world.b.group, bDir, dist, rem * 13, pitch);
    // camera behind the crossing point, opposite the bisector of both approach directions: they converge in frame
    const bis = new THREE.Vector3(1, 0, 0).add(bDir.clone().multiplyScalar(-1)).normalize();
    const D = 430 - t * 14;
    cam.fov = 30;
    cam.position.set(-bis.x * D, -20, -bis.z * D);
    cam.lookAt(0, -48, 0); // crossing point sits in the upper third, above the caption
  }
  cam.updateProjectionMatrix();
  const ls = shot === "thumb" ? 0.32 : shot === "open" ? 0.6 : shot === "impact" ? 0.9 : 0.35;
  animateLights(world.tu, t, 0.0, ls);
  animateLights(world.b, t, 0.43, ls);

  useEffect(() => {
    const h = delayRender(`sky ${f}`);
    const raf = requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); });
    return () => { cancelAnimationFrame(raf); continueRender(h); };
  }, [f, advance]);
  return null;
};

export const Sky3D: React.FC<{ shot: Shot; t: number; d: number }> = ({ shot, t, d }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} camera={{ fov: 35, near: 1, far: 600000, position: [0, 0, 100] }}
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}>
      <Inner shot={shot} t={t} d={d} />
    </ThreeCanvas>
  );
};
