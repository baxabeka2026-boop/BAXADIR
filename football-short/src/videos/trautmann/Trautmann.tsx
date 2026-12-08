// PENALTY (DENI 2D-3D): meme short. Base: "Қорқыт ата" starter: flat characters in a 3D toon world, built on the bridge-short engine (MIT).
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Img, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { WordCaptions } from "../../shared/WordCaptions";
import { WORDS } from "./words";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { Kit } from "./build";
import { TOTAL, FLASHES, SHOTS, layersAt, dofAt, FPS, XRAY, FILM, ENDCARD } from "./story";

export const TRAUTMANN_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Kit | null>(null);
  const [handle] = useState(() => delayRender("trautmann kit"));
  useEffect(() => { loadKit().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

const Inner: React.FC<{ id: number; kit: Kit }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const advance = useThree((s) => s.advance);
  // [mac fix] R3F 9 + postprocessing 3: with frameloop "never" the first advance can draw before the world is posed,
  // so headless stills came out empty. Hold the frame and advance once more after the commit.
  useEffect(() => {
    const h = delayRender(`trautmann advance ${f}`);
    const raf = requestAnimationFrame(() => { advance(performance.now()); requestAnimationFrame(() => continueRender(h)); });
    return () => { cancelAnimationFrame(raf); continueRender(h); };
  }, [f, advance]);
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default (inputProps post.grain): the reference measures no grain and it quadruples the file size
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      {on.ink ? <primitive object={fx.ink} dispose={null} /> : null}
      {on.lens && on.pre ? <primitive object={fx.lens.pre} dispose={null} /> : null}
      {on.lens ? <primitive object={fx.lens.main} dispose={null} /> : null}
      {on.bloom ? <primitive object={fx.bloom} dispose={null} /> : null}
      <primitive object={fx.tone} dispose={null} />
      {on.grade ? <primitive object={fx.grade} dispose={null} /> : null}
      {on.grain ? <primitive object={fx.grain} dispose={null} /> : null}
    </EffectComposer>
  ), [fx, on]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, SHOTS[id - 1].light);
  fx.grain.seed = f; // deterministic per frame
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Kit; alpha: number }> = ({ id, kit, alpha }) => { const vc = useVideoConfig(); return (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={vc.width} height={vc.height} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.2, far: 1500 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
); };


/** Manim insert: transparent PNG sequence from trautmann/manim (public/trautmann/<dir>/f_NNNN.png), over a tinted plate */
const Insert: React.FC<{ f: number; win: { a: number; b: number }; dir: string; n: number; tint: string; tintMax: number }> = ({ f, win, dir, n, tint, tintMax }) => {
  const t = f / FPS;
  if (t < win.a || t >= win.b) return null;
  const i = Math.min(n - 1, Math.max(0, Math.round((t - win.a) * FPS)));
  const k = Math.min(1, (t - win.a) / 0.25, (win.b - t) / 0.25);
  return (
    <>
      <AbsoluteFill style={{ background: tint, opacity: tintMax * k }} />
      <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(95,242,255,0.05) 0 2px, transparent 2px 7px)", opacity: k }} />
      <Img src={staticFile(`trautmann/${dir}/f_${String(i).padStart(4, "0")}.png`)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </>
  );
};
/** end card: own call to action, no other channel's branding */
const EndCard: React.FC<{ f: number }> = ({ f }) => {
  const { width } = useVideoConfig();
  const t = f / FPS;
  if (t < ENDCARD.a) return null;
  const k = Math.min(1, (t - ENDCARD.a) / 0.35);
  const line = (size: number, col: string): React.CSSProperties => ({ fontFamily: '"Montserrat", "Inter Display", Inter, sans-serif', fontWeight: 900, fontSize: size,
    color: col, textAlign: "center", lineHeight: 1.05, textShadow: "0 4px 10px rgba(0,0,0,0.55)" });
  return (
    <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(10,14,30,0.0) 30%, rgba(10,14,30,0.65) 100%)", opacity: k }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 1180, opacity: k, transform: `translateY(${(1 - k) * 40}px)` }}>
        <div style={line(88, "#ffffff")}>TRUE STORY.</div>
        <div style={{ ...line(54, "#ffd95a"), marginTop: 24 }}>Follow for more ⚽</div>
      </div>
    </AbsoluteFill>
  );
};

export const TrautmannShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const fa = FLASHES.find((x) => f >= x && f < x + 4), flash = fa !== undefined ? [1, 0.75, 0.45, 0.2][f - fa] : 0;
  return (
    <AbsoluteFill style={{ background: "#d9cfb4" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <Insert f={f} win={XRAY} dir="xray" n={296} tint="#0a2a4a" tintMax={0.55} />
      <Insert f={f} win={FILM} dir="film" n={112} tint="#0b0f1c" tintMax={0.6} />
      <WordCaptions words={WORDS} hide={[[ENDCARD.a, ENDCARD.b + 1]]} />
      <EndCard f={f} />
    </AbsoluteFill>
  );
};
