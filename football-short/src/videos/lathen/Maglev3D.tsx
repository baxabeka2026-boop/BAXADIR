// One 3D canvas, many shots (Lathen). World built once per canvas; each shot poses the vehicles and camera for local time t.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { GH, M, makeControl, makeOutdoor, makeVehicle, makeWorkCar, trackAt, tangentAt } from "./world";

export type Shot = "hookGlide" | "hookObstacle" | "title" | "trackChase" | "trackWide" | "morning" | "morningHigh" | "control" | "approachAir" | "approachCab" | "impact" | "legacy" | "thumb";

const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const VMAX = 47; // ~170 km/h in m/s
const UC = 0.5; // collision site (work car centre)

const Inner: React.FC<{ shot: Shot; t: number; d: number; cue?: number }> = ({ shot, t, d, cue = 0 }) => {
  const { scene, camera } = useThree();
  const advance = useThree((s) => s.advance);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const W = useMemo(() => {
    const out = makeOutdoor();
    const room = makeControl();
    room.group.position.set(0, -3000, 0);
    const tr = makeVehicle(), wc = makeWorkCar();
    out.group.add(tr.group, wc.group);
    const root = new THREE.Group(); root.add(out.group, room.group);
    return { root, out, room, tr, wc };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.9, luminanceThreshold: 0.86, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.7, levels: 7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
  }), []);
  useEffect(() => { scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W]);

  const cam = camera as THREE.PerspectiveCamera;
  const gt = f / fps;
  const indoor = shot === "control";
  W.out.group.visible = !indoor;
  W.room.group.visible = indoor;
  const evening = shot === "legacy" ? 1 : 0;
  (W.out.sky.material as THREE.ShaderMaterial).uniforms.evening.value = evening;
  W.out.sun.color.set(evening ? "#ff9a5a" : "#ffe6c2"); W.out.sun.intensity = evening ? 2.2 : 2.3;
  W.out.hemi.intensity = evening ? 0.85 : 1.05;
  const mist = shot === "hookGlide" ? 0.0021 : shot === "hookObstacle" ? 0.0013 : shot === "approachCab" || shot === "impact" ? 0.0009 : 0.00042;
  scene.fog = indoor ? null : new THREE.FogExp2(evening ? "#d7a684" : "#d6d3c8", evening ? 0.00028 : mist);
  scene.background = new THREE.Color("#cfd3cd");
  W.out.rotors.forEach((r, i) => (r.rotation.z = i * 1.3 + gt * 1.25));
  // defaults: vehicles parked far away, beacons on
  W.tr.place(0.08, 1); W.tr.glowScale(1);
  W.wc.place(0.97, -1); W.wc.beacons(gt);
  const k = t / Math.max(0.01, d);
  const look = (p: THREE.Vector3, target: THREE.Vector3, fov: number) => { cam.position.copy(p); cam.fov = fov; cam.lookAt(target); };

  switch (shot) {
    case "hookGlide": {
      // low beside the beam in the mist; the vehicle glides past, close enough to see it wrap the guideway
      const uc = 0.3, uh = uc + M(-30 + 14 * t);
      W.tr.place(uh, 1); W.tr.glowScale(1.6);
      const p = trackAt(uc + M(lerp(-6, 6, k)), -42, GH + 3.0);
      look(p, trackAt(uc + M(lerp(-8, 10, ease(k))), 0, GH + 0.8), 34);
      break;
    }
    case "hookObstacle": {
      // camera above the work car, looking back down the guideway: the maglev comes out of the mist
      W.wc.place(UC, -1); W.wc.beacons(gt, 1.2);
      const tc = Math.max(0.35, d - t);
      W.tr.place(UC - M(8.5 + VMAX * 0.9 * tc), 1); W.tr.glowScale(3.2);
      const p = trackAt(UC + M(30), -4, GH + 7.5);
      look(p, trackAt(UC - M(110), 0, GH + 1.5), 32);
      break;
    }
    case "title": {
      W.tr.place(0.36 + M(30 * t), 1); W.tr.glowScale(3);
      look(V(-1300 + k * 420, 210 - k * 30, -420 + k * 60), V(-300 + k * 200, 0, 140), 42);
      break;
    }
    case "trackChase": {
      const uh = 0.16 + M(VMAX * 0.85 * t);
      W.tr.place(uh, 1);
      const p = trackAt(uh - M(lerp(40, 10, ease(k))), lerp(-34, -26, k), GH + lerp(16, 9, k));
      look(p, trackAt(uh - M(18), 0, GH + 1.5), 38);
      break;
    }
    case "trackWide": {
      W.tr.place(0.62 + M(VMAX * 0.85 * t), 1); W.tr.glowScale(3);
      look(V(1150 - k * 160, 70 - k * 12, -260), V(1450, 0, 190), 40);
      break;
    }
    case "morning": {
      // the work car rolls along the beam, beacons turning
      const u = 0.33 + M(8 * t);
      W.wc.place(u, 1); W.wc.beacons(gt, 1.1);
      const p = trackAt(u + M(lerp(26, 18, k)), -11, GH + 0.6 + k * 1.5);
      look(p, trackAt(u, 0, GH + 1.8), 34);
      break;
    }
    case "morningHigh": {
      const u = 0.33 + M(8 * (t + 9));
      W.wc.place(u, 1); W.wc.beacons(gt, 1.4);
      const p = trackAt(u - M(60 - k * 20), 22, GH + 38 - k * 8);
      look(p, trackAt(u + M(30), 0, GH), 40);
      break;
    }
    case "control": {
      const R = W.room.group.position;
      W.room.draw(gt, k > 0.82);
      if (k < 0.5) { const kk = ease(k * 2); look(V(R.x + lerp(3.4, 1.2, kk), R.y + 1.55, R.z + lerp(3.6, 3.0, kk)), V(R.x - 1 + kk * -2, R.y + 1.2, R.z - 2.2), 46); }
      else { const kk = ease((k - 0.5) * 2); look(V(R.x + lerp(-1.6, -4.2, kk), R.y + lerp(1.6, 1.9, kk), R.z + lerp(1.8, 0.4, kk)), V(R.x - 6, R.y + 1.9, R.z), lerp(50, 38, kk)); }
      break;
    }
    case "approachAir": {
      W.wc.place(UC, -1); W.wc.beacons(gt, 4);
      const uh = UC - M(1250) + M(VMAX * t);
      W.tr.place(uh, 1); W.tr.glowScale(2);
      const p = trackAt(uh - M(85), -14, GH + 26);
      look(p, trackAt(uh + M(220), 0, GH), 50);
      break;
    }
    case "approachCab": {
      W.wc.place(UC, -1); W.wc.beacons(gt, 3);
      const uh = UC - M(560) + M(VMAX * t);
      W.tr.place(uh, 1);
      const p = trackAt(uh + M(4.5), 0, GH + 4.1);
      look(p, trackAt(uh + M(140), 0, GH + 2.4), 46);
      break;
    }
    case "impact": {
      W.wc.place(UC, -1); W.wc.beacons(gt, 1.3);
      const tc = Math.max(0, cue - t);
      W.tr.place(UC - M(8.0 + VMAX * tc), 1); W.tr.glowScale(1.5);
      const p = trackAt(UC - M(30 - k * 6), 62, GH + 7);
      look(p, trackAt(UC - M(18), 0, GH + 2), 42);
      break;
    }
    case "legacy": {
      // empty guideway at dusk, the camera rises slowly
      W.tr.place(0.02, 1);
      const p = trackAt(0.47 + M(k * 30), -60 + k * 10, 28 + k * 34);
      look(p, trackAt(0.56, 0, GH), 44);
      break;
    }
    case "thumb": {
      W.wc.place(UC, -1); W.wc.beacons(0.05, 1.6);
      W.tr.place(UC - M(70), 1); W.tr.glowScale(2.2);
      look(trackAt(UC + M(20), 12, GH + 5.5), trackAt(UC - M(40), -3, GH + 1.2), 40);
      break;
    }
  }
  cam.near = indoor ? 0.02 : 0.4; cam.far = 30000;
  cam.updateProjectionMatrix();

  useEffect(() => {
    const h = delayRender(`maglev ${f}`);
    const raf = requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); });
    return () => { cancelAnimationFrame(raf); continueRender(h); };
  }, [f, advance]);
  return (
    <EffectComposer multisampling={4}>
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
    </EffectComposer>
  );
};

export const Maglev3D: React.FC<{ shot: Shot; t: number; d: number; cue?: number }> = (p) => {
  const { width, height } = useVideoConfig();
  // 4K: the 3D layer renders at 2560x1440 and is scaled up (software GL); 2D graphics and text stay native 4K.
  const rs = width > 2600 ? 2 / 3 : 1;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: width * rs, height: height * rs, transform: `scale(${1 / rs})`, transformOrigin: "0 0" }}>
      <ThreeCanvas width={Math.round(width * rs)} height={Math.round(height * rs)} camera={{ fov: 40, near: 0.4, far: 30000, position: [0, 50, 100] }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}>
        <Inner {...p} />
      </ThreeCanvas>
    </div>
  );
};
