// One 3D canvas, many shots (Eschede). World built once per canvas; each shot poses train, bridge, dust and camera.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { crashPose, glow, lineAt, makeDust, makeOutdoor, makeSaloon, makeTrain, runPose, SB, STATION, SW1, SW2, T_HIT, TS, V } from "./world";

export type Shot = "hookRush" | "hookBridge" | "title" | "iceChase" | "iceFront" | "morning" | "wheelCam" | "cabin" | "switchAir"
  | "approachBridge" | "impact" | "powercar" | "aftermath" | "legacy" | "thumb";

const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const Inner: React.FC<{ shot: Shot; t: number; d: number; cue?: number }> = ({ shot, t, d, cue = 0 }) => {
  const { scene, camera } = useThree();
  const advance = useThree((s) => s.advance);
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const W = useMemo(() => {
    const out = makeOutdoor();
    const tr = makeTrain();
    const dust = makeDust();
    const sal = makeSaloon(); sal.group.position.set(0, -3000, 0);
    const sparks = [glow("#ffb36b", 1.4), glow("#ffd9a8", 0.9), glow("#ff9a40", 1.1)];
    out.group.add(tr.group, dust.group, ...sparks);
    const root = new THREE.Group(); root.add(out.group, sal.group);
    return { root, out, tr, dust, sal, sparks };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.75, luminanceThreshold: 0.88, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.7, levels: 7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
  }), []);
  useEffect(() => { scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W]);

  const cam = camera as THREE.PerspectiveCamera;
  const gt = f / fps;
  const k = t / Math.max(0.01, d);
  const indoor = shot === "cabin";
  W.out.group.visible = !indoor; W.sal.group.visible = indoor;
  const evening = shot === "legacy" ? 1 : 0;
  (W.out.sky.material as THREE.ShaderMaterial).uniforms.evening.value = evening;
  W.out.sun.color.set(evening ? "#ff9a5a" : "#fff1dc"); W.out.sun.intensity = evening ? 2.0 : 2.6; W.out.hemi.intensity = evening ? 0.8 : 1.0;
  scene.fog = indoor ? null : new THREE.FogExp2(evening ? "#d9a888" : "#c9d3da", evening ? 0.0006 : shot === "aftermath" ? 0.0011 : 0.00045);
  scene.background = new THREE.Color("#c9d3da");
  // defaults
  W.out.bridge.collapse(0); W.dust.set(0, 0); W.out.memorial.visible = evening === 1; W.out.blue.forEach((b) => (b.visible = false));
  W.sparks.forEach((s) => (s.visible = false));
  W.tr.glowScale(1);
  const look = (p: THREE.Vector3, target: THREE.Vector3, fov: number) => { cam.position.copy(p); cam.fov = fov; cam.lookAt(target); };
  const crash = (tn: number) => {
    crashPose(W.tr, tn);
    const kb = (tn - T_HIT - 0.15) / 1.3; W.out.bridge.collapse(Math.max(0, Math.min(1, kb)));
    W.dust.set(Math.max(0, (tn - T_HIT) / 1.2), Math.max(0, tn - T_HIT));
    if (tn > T_HIT - 0.05 && tn < T_HIT + 1.2) {
      W.sparks.forEach((s, i) => { s.visible = true; s.position.copy(lineAt(SB - 8 + i * 3, -0.5 + i, 1.5 + i * 0.6)); const a = 1 - (tn - T_HIT) / 1.2; s.material.opacity = a; });
    }
  };
  const wheelSpin = (s: number) => W.tr.cars.forEach((c) => c.wheels.forEach((w) => (w.rotation.x = -s / 0.46)));

  switch (shot) {
    case "hookRush": {
      // low beside the track: the white train comes out of the haze and tears past the camera
      const sc = SB - 2600, sNose = sc + 60 + V * (t - d * 0.8);
      runPose(W.tr, sNose); W.tr.glowScale(2.2); wheelSpin(sNose);
      const p = lineAt(sc, TS + 6.2, 1.3);
      look(p, lineAt(sc - lerp(260, 120, ease(k)), TS, 2.2), 36);
      break;
    }
    case "hookBridge": {
      // from the road bridge: the train racing at the camera, the line diving under the deck
      const sNose = SB - 90 - V * Math.max(0, d - t);
      runPose(W.tr, sNose); W.tr.glowScale(2.6);
      look(lineAt(SB + 2.5, 3.5, 10.8), lineAt(SB - 260, TS, 1.6), 40);
      break;
    }
    case "title": {
      runPose(W.tr, SB - 2200 + V * 0.6 * t); W.tr.glowScale(3);
      look(lineAt(SB - 900 + k * 260, -480 + k * 60, 240 - k * 40), lineAt(SB - 100, 0, 0), 42);
      break;
    }
    case "iceChase": {
      const sNose = SB - 3900 + V * t; runPose(W.tr, sNose); wheelSpin(sNose);
      const p = lineAt(sNose - lerp(55, 20, ease(k)), TS + lerp(15, 9, k), lerp(5.5, 3.2, k));
      look(p, lineAt(sNose - lerp(30, 8, ease(k)), TS, 2.2), 38);
      break;
    }
    case "iceFront": {
      const sNose = SB - 3300 + V * t; runPose(W.tr, sNose); W.tr.glowScale(1.6); wheelSpin(sNose);
      const p = lineAt(sNose + lerp(34, 24, k), 0.6, lerp(1.6, 2.6, k));
      look(p, lineAt(sNose - 6, TS, 2.4), 34);
      break;
    }
    case "morning": {
      const sNose = SB - 3600 + V * t; runPose(W.tr, sNose);
      look(lineAt(sNose + 120 - k * 60, -110 + k * 20, 95 - k * 15), lineAt(sNose - 90, 0, 0), 40);
      break;
    }
    case "wheelCam": {
      // beside car 1's rear bogie, moving with the train; after the cue the tyre of the inner wheel bursts off
      const sNose = SB - 3500 + V * t; runPose(W.tr, sNose); wheelSpin(sNose);
      const car = W.tr.cars[1], wheel = car.wheels[5], tyre = wheel.children[1] as THREE.Mesh;
      const after = Math.max(0, t - cue);
      tyre.position.set(0.04 + after * 0.25, -after * 0.18, Math.sin(after * 30) * 0.03 * Math.min(1, after));
      tyre.rotation.set(after * 0.9, 0, after * 0.5); tyre.scale.set(1, 1 + after * 0.25, 1 - Math.min(0.4, after * 0.3));
      car.group.updateMatrixWorld(true);
      const wp = wheel.getWorldPosition(new THREE.Vector3());
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(car.group.quaternion), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(car.group.quaternion);
      if (after > 0 && after < 3) W.sparks.forEach((s, i) => { s.visible = true; s.position.copy(wp).addScaledVector(fwd, -0.4 - i * 0.5).add(new THREE.Vector3(0, -0.35 + i * 0.05, 0)); s.material.opacity = 0.9 * (0.5 + 0.5 * Math.sin(gt * 40 + i * 2)); });
      const p = wp.clone().addScaledVector(right, 2.6).addScaledVector(fwd, lerp(3.2, 2.2, k)).add(new THREE.Vector3(0, 0.15, 0));
      look(p, wp.clone().addScaledVector(fwd, -0.4), 40);
      break;
    }
    case "cabin": {
      const R = W.sal.group.position; W.sal.scroll(gt);
      const sp = W.sal.spike.getWorldPosition(new THREE.Vector3());
      const p = new THREE.Vector3(R.x + lerp(0.05, 0.1, k), R.y + lerp(1.55, 1.3, ease(k)), R.z + lerp(10.5, sp.z - R.z + 2.6, ease(k)));
      look(p, new THREE.Vector3(sp.x + lerp(-0.6, 0, ease(k)), R.y + lerp(1.2, 0.6, ease(k)), sp.z), lerp(55, 40, ease(k)));
      break;
    }
    case "switchAir": {
      // high above the two switches; the train approaches (slow), switch area highlighted by the camera framing
      const tn = lerp(-0.5, 4.5, k); crash(tn);
      look(lineAt(SW1 + 40, -70, 85), lineAt((SW1 + SW2) / 2 + 40, 0, 0), 38);
      break;
    }
    case "approachBridge": {
      // slow motion: from 2.6 s before car 3 strikes the pier until the strike (cue = word "Pfeiler")
      const tn = T_HIT - 2.6 + 2.6 * Math.min(1, t / Math.max(0.1, cue)) + Math.max(0, t - cue) * 0.06;
      crash(tn);
      look(lineAt(SB - lerp(190, 160, k), 48, 20), lineAt(SB - 55, 0, 2), 40);
      break;
    }
    case "impact": {
      // collapse and the concertina, slowed down, seen from across the field
      const tn = T_HIT + 0.1 + t * 0.55;
      crash(tn);
      look(lineAt(SB - 50 + k * 6, -88, 13 - k * 2), lineAt(SB - 45, 0, 2.5), 46);
      break;
    }
    case "powercar": {
      const tn = T_HIT + 40 + t * 2.2; crash(tn); W.tr.glowScale(1.4);
      const pc = W.tr.cars[0].group.position;
      look(lineAt(SB + 2080, -16, 3.4), pc.clone().setY(2.4), 15);
      break;
    }
    case "aftermath": {
      crash(T_HIT + 20); W.dust.set(2.6, 30);
      W.out.blue.forEach((b, i) => { b.visible = true; b.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(gt * 9 + i * 1.3)); });
      look(lineAt(SB - 260 + k * 60, 120 - k * 30, 90 - k * 20), lineAt(SB - 50, 0, 0), 40);
      break;
    }
    case "legacy": {
      runPose(W.tr, SB - 1400 + V * 0.3 * t); W.tr.glowScale(2);
      look(lineAt(SB - 170 + k * 25, -60, 7 + k * 6), lineAt(SB - 40, -10, 3), 42);
      break;
    }
    case "thumb": {
      crash(T_HIT - 0.15);
      look(lineAt(SB - 120, 38, 9), lineAt(SB - 25, 0, 3), 40);
      break;
    }
  }
  cam.near = indoor ? 0.02 : 0.3; cam.far = 30000;
  cam.updateProjectionMatrix();

  useEffect(() => {
    const h = delayRender(`ice ${f}`);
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

export const ICE3D: React.FC<{ shot: Shot; t: number; d: number; cue?: number }> = (p) => {
  const { width, height } = useVideoConfig();
  const rs = width > 2600 ? 2 / 3 : 1;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: width * rs, height: height * rs, transform: `scale(${1 / rs})`, transformOrigin: "0 0" }}>
      <ThreeCanvas width={Math.round(width * rs)} height={Math.round(height * rs)} camera={{ fov: 40, near: 0.3, far: 30000, position: [0, 50, 100] }}
        gl={{ antialias: false, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}>
        <Inner {...p} />
      </ThreeCanvas>
    </div>
  );
};
