// One 3D canvas, many shots. World built once per canvas; each shot poses trains, signal, camera for local time t.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { makeOutdoor, makeRoom, makeSignal, makeTrain, trackAt, tangentAt, TRACK_LEN } from "./world";

export type Shot = "hookRoom" | "hookTrack" | "title" | "morning" | "desk" | "signal" | "approachAir" | "approachCab" | "impact" | "thumb";

const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SPEED = 27 / TRACK_LEN; // ~100 km/h in track fraction per second
const SIGNAL_U = 0.13;

const Inner: React.FC<{ shot: Shot; t: number; d: number; cue?: number }> = ({ shot, t, d, cue = 0 }) => {
  const { scene, camera } = useThree();
  const advance = useThree((s) => s.advance);
  const f = useCurrentFrame();
  const W = useMemo(() => {
    const out = makeOutdoor();
    const room = makeRoom();
    room.group.position.set(0, -2000, 0);
    const a = makeTrain(), b = makeTrain(), sig = makeSignal();
    const sp = trackAt(SIGNAL_U, 2.4, 0); sig.group.position.copy(sp);
    const tg = tangentAt(SIGNAL_U); sig.group.lookAt(sp.clone().addScaledVector(tg, -10).setY(sp.y)); // faces trains coming from Bad Aibling
    out.group.add(a.group, b.group, a.target, b.target, sig.group);
    const root = new THREE.Group(); root.add(out.group, room.group);
    return { root, out, room, a, b, sig };
  }, []);
  const fx = useMemo(() => ({
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 1.15, luminanceThreshold: 0.82, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.72, levels: 7 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
  }), []);
  useEffect(() => { scene.add(W.root); return () => { scene.remove(W.root); }; }, [scene, W]);

  const cam = camera as THREE.PerspectiveCamera;
  const indoor = shot === "hookRoom" || shot === "desk";
  W.out.group.visible = !indoor;
  W.room.group.visible = indoor;
  scene.fog = indoor ? null : new THREE.FogExp2("#182035", shot === "approachAir" || shot === "title" ? 0.00085 : 0.0019);
  scene.background = new THREE.Color("#05070c");
  // defaults: trains parked out of the way, signal red, no Zs1
  W.a.place(0.1, 1); W.b.place(0.97, -1); W.a.glowScale(1); W.b.glowScale(1);
  const zsOn = (on: boolean) => { W.sig.zs.forEach((s) => (s.visible = on)); W.sig.zsLamps.forEach((l) => (l.material as THREE.MeshBasicMaterial).color.set(on ? "#ffffff" : "#333")); };
  zsOn(false);
  const k = t / Math.max(0.01, d);
  const R = W.room.group.position;
  const look = (p: THREE.Vector3, target: THREE.Vector3, fov: number) => { cam.position.copy(p); cam.fov = fov; cam.lookAt(target); };

  switch (shot) {
    case "hookRoom": case "desk": {
      W.room.drawScreen(t + (shot === "desk" ? 7 : 0));
      const ph = W.room.phone.getWorldPosition(new THREE.Vector3());
      if (shot === "hookRoom") {
        const kk = ease(t / Math.max(1, cue));
        look(V(R.x + lerp(1.6, 0.85, kk), R.y + lerp(1.75, 1.2, kk), R.z + lerp(0.9, -0.55, kk)), ph.clone().add(V(0, 0.02, 0)), lerp(48, 30, kk));
      } else {
        // slow orbit: panel, then phone
        if (k < 0.5) look(V(R.x - 1.4 + k * 0.6, R.y + 1.55, R.z + 1.6), V(R.x + 3.4, R.y + 1.8, R.z - 0.6), 46);
        else { const kk = ease((k - 0.5) * 2); look(V(R.x + lerp(1.3, 0.95, kk), R.y + lerp(1.3, 1.15, kk), R.z + lerp(-0.2, -0.65, kk)), ph, 34); }
      }
      break;
    }
    case "hookTrack": {
      // camera low between the rails in the curve, train A rushing at it out of the fog
      const tc = Math.max(0.5, d - t);
      W.a.place(0.5 - SPEED * 1.15 * tc, 1);
      W.b.place(0.97, -1);
      const cp = trackAt(0.5, 0.0, 1.2), tg = tangentAt(0.5);
      look(cp, cp.clone().addScaledVector(tg, -40).setY(2.2), 42);
      break;
    }
    case "title": {
      W.a.place(0.36 + SPEED * t * 0.5, 1); W.b.place(0.82 - SPEED * t * 0.6, -1); W.a.glowScale(3); W.b.glowScale(3);
      look(V(-120 + k * 160, 95 - k * 15, 720 - k * 40), V(0, 10, 300), 40);
      break;
    }
    case "morning": {
      const uh = 0.86 - SPEED * t; // train B on its way from Kolbermoor
      W.b.place(uh, -1); W.a.place(0.115, 1);
      const p = trackAt(uh + 0.004, 16 + k * 4, 5 + k * 2), tgt = trackAt(uh - 0.004, 0, 2.2);
      look(p, tgt, 34);
      break;
    }
    case "signal": {
      W.a.place(SIGNAL_U - 0.0035 + (k > 0.9 ? SPEED * 0.15 * (t - 0.9 * d) ** 2 : 0), 1);
      W.b.place(0.75 - SPEED * t, -1);
      zsOn(k > 0.5); // Zs 1 is a steady light; a blinking one would be Zs 8 (wrong-line running)
      const sp = W.sig.group.position;
      const tg = tangentAt(SIGNAL_U), out = V(-tg.z, 0, tg.x);
      const p = trackAt(SIGNAL_U - 0.0058, 0, 0).addScaledVector(out, lerp(4.2, 3.6, k)).add(V(0, lerp(3.4, 3.8, k), 0));
      look(p, sp.clone().add(V(0, lerp(4.2, 4.8, k), 0)), lerp(40, 22, ease(k * 1.4)));
      break;
    }
    case "approachAir": {
      W.a.place(0.33 + SPEED * t, 1); W.b.place(0.67 - SPEED * t, -1); W.a.glowScale(6); W.b.glowScale(6);
      look(V(40 - k * 60, 170 - k * 20, 760), V(0, -10, 260), 58);
      break;
    }
    case "approachCab": {
      const uh = 0.33 + SPEED * (t + 10);
      W.a.place(uh, 1); W.b.place(0.67 - SPEED * (t + 10), -1);
      const tg = tangentAt(uh);
      const p = trackAt(uh, 0, 3.3).addScaledVector(tg, 9.2);
      look(p, p.clone().addScaledVector(tangentAt(uh + 0.01), 30).setY(2.6), 58);
      break;
    }
    case "thumb": {
      // thumbnail only: beside train B's cab, train A's headlights coming at it on the same track
      const gap = 120 / TRACK_LEN;
      const ua = 0.5 - gap / 2, ub = 0.5 + gap / 2;
      W.a.place(ua, 1); W.b.place(ub, -1); W.a.glowScale(5); W.b.glowScale(3);
      const p = trackAt(ub + 14 / TRACK_LEN, d, 3.0), tgt = trackAt(ua + 10 / TRACK_LEN, 0, 2.6);
      look(p, tgt, 38);
      break;
    }
    case "impact": {
      const tc = Math.max(0, cue - t);
      const gap = 21 / TRACK_LEN;
      W.a.place(0.5 - gap / 2 - SPEED * tc + 0.0035, 1); W.b.place(0.5 + gap / 2 + SPEED * tc - 0.0035, -1);
      const p = trackAt(0.5, 140 - k * 10, 9), tgt = trackAt(0.5, 0, 3);
      look(p, tgt, 44);
      break;
    }
  }
  cam.near = indoor ? 0.02 : 0.5; cam.far = 30000;
  cam.updateProjectionMatrix();

  useEffect(() => {
    const h = delayRender(`rail ${f}`);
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

export const Rail3D: React.FC<{ shot: Shot; t: number; d: number; cue?: number }> = (p) => {
  const { width, height } = useVideoConfig();
  // 4K: the 3D layer renders at 2560x1440 and is scaled up (software GL); 2D graphics and text stay native 4K.
  const rs = width > 2600 ? 2 / 3 : 1;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: width * rs, height: height * rs, transform: `scale(${1 / rs})`, transformOrigin: "0 0" }}>
    <ThreeCanvas width={Math.round(width * rs)} height={Math.round(height * rs)} camera={{ fov: 40, near: 0.5, far: 30000, position: [0, 50, 100] }}
      gl={{ antialias: false, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace }}>
      <Inner {...p} />
    </ThreeCanvas>
    </div>
  );
};
