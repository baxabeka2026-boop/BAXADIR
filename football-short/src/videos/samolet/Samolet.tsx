// SAMOLET: Russian quiz short in the history-reels-3d style (engine: denmark92). Adds the countdown, answer options and stamps.
// One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain (look-match pass):
//   InkPass (world ink lines, own pass) -> lens blur pre + main (thin-lens DOF per shot from dofAt) ->
//   [bloom (emissive only) + NEUTRAL tone mapping + colour grade] (one merged EffectPass), MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Every pixel-sized parameter is specified at
// 1080x1920 and scaled with the output size, so stills at --scale 0.5 and the 1440x2560 final match.
// Place changes crossfade by stacking a second canvas for the fade frames; the hook ends on a 4-frame white flash.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame, useVideoConfig, spring } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, loadKit } from "./world";
import { InkPass, noInkFallback } from "../penalty/ink";
import { LensBlur, GrainEffect } from "../penalty/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../penalty/grade";
import { Kit } from "../penalty/build";
import { TOTAL, FLASHES, SHOTS, layersAt, dofAt, whipAt, WORDS, CARD_AT, COUNT_AT, FPS, LIKE_T, STAMP_T, SUB_T, sceneAt, word, clamp01 } from "./story";
import { WordCaptions } from "../../shared/WordCaptions";

export const SAMOLET_FRAMES = TOTAL;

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
  const [handle] = useState(() => delayRender("sm kit"));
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
    const h = delayRender(`sm advance ${f}`);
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
  if (d.focus) fpt.set(...d.focus()); else fpt.copy(target);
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


/** end card: one line + one call to action over the last shot */
const EndCard: React.FC = () => {
  const f = useCurrentFrame(), { width } = useVideoConfig(), k = spring({ frame: f - CARD_AT * FPS, fps: FPS, config: { damping: 13, stiffness: 150 } });
  if (f < CARD_AT * FPS) return null;
  const st: React.CSSProperties = { fontFamily: '"Montserrat", "Inter Display", Inter, sans-serif', fontWeight: 900, color: "#fff", textAlign: "center", letterSpacing: "-0.02em", lineHeight: 1.04 };
  return (
    <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,14,30,0.78) 0%, rgba(20,14,30,0.35) 38%, rgba(20,14,30,0) 60%)", opacity: k }} />
      <div style={{ position: "absolute", top: 300, left: 70, right: 70, transform: `translateY(${(1 - k) * -60}px)`, opacity: k }}>
        <div style={{ ...st, fontSize: 124 }}>Вопрос на 5&nbsp;секунд</div>
        <div style={{ ...st, fontSize: 50, marginTop: 26, color: "#ffd84a" }}>Ответ и 10 имён в следующем видео</div>
      </div>
    </AbsoluteFill>
  );
};

/** captions: a one- or two-letter word stays with the word after it */
const CAPS = WORDS.reduce<typeof WORDS>((o, w) => { const p = o[o.length - 1]; if (p && /^[А-Яа-яё]{1,2}$/.test(p.text.split(" ").pop()!)) { p.text += " " + w.text; p.end = w.end; } else o.push({ ...w }); return o; }, []);
const FF = '"Montserrat", "Inter Display", Inter, sans-serif';
const pop = (f: number, at: number) => spring({ frame: f - Math.round(at * FPS), fps: FPS, config: { damping: 12, stiffness: 190 } });
const OPC = ["#ff5a5f", "#3f8fd2", "#f0a52e", "#2fa66a"];
const OPTS = [["А", "Крылья"], ["Б", "Хвост"], ["В", "Фюзеляж"], ["Г", "Двигатели"]];
/** big title, question + options + 5-second ring, comment box, winner counter, subscribe / like buttons */
const Quiz: React.FC = () => {
  const f = useCurrentFrame(), { width } = useVideoConfig(), t = f / FPS, a = sceneAt("holo"), b = sceneAt("ans"), S = (n: string) => sceneAt(n);
  const st: React.CSSProperties = { fontFamily: FF, fontWeight: 900, color: "#fff", textAlign: "center" }, sh = "0 4px 10px rgba(0,0,0,0.5)", box = "0 14px 34px rgba(0,0,0,0.35)";
  const el: React.ReactNode[] = [];
  if (t >= S("attn") + STAMP_T && t < S("fly")) { const k = pop(f, S("attn") + STAMP_T), k2 = pop(f, word("l2", 1));
    el.push(<div key="at" style={{ position: "absolute", top: 1180, left: 40, right: 40, transform: `rotate(-4deg) scale(${2 - k})`, opacity: Math.min(1, 2 * k) }}>
      <div style={{ ...st, background: "#f0303a", border: "10px solid #fff", borderRadius: 34, fontSize: 122, lineHeight: "176px", boxShadow: box }}>ВНИМАНИЕ,</div>
      <div style={{ ...st, background: "#ffd84a", color: "#1b1730", border: "10px solid #fff", borderRadius: 34, fontSize: 132, lineHeight: "176px", margin: "-8px 110px 0", boxShadow: box, transform: `scale(${k2})` }}>ВОПРОС!</div></div>); }
  if (t >= a && t < b) {
    const k = pop(f, a + 0.1), left = 5 - (t - COUNT_AT), n = Math.min(5, Math.max(1, Math.ceil(left))), fr = left - Math.floor(left), on = t >= COUNT_AT && left > 0, R = 118, C = 2 * Math.PI * R;
    el.push(<div key="q" style={{ ...st, position: "absolute", top: 150, left: 50, right: 50, fontSize: 84, lineHeight: 1.05, textShadow: sh, transform: `scale(${k})` }}>Куда ставить броню?</div>);
    if (on) el.push(<div key="c" style={{ position: "absolute", top: 275, left: 400, width: 280, height: 280, transform: `scale(${1 + 0.16 * Math.max(0, fr - 0.8) / 0.2})` }}>
      <svg width="280" height="280"><circle cx="140" cy="140" r={R} fill="rgba(8,16,36,0.72)" stroke="rgba(255,255,255,0.25)" strokeWidth="20" /><circle cx="140" cy="140" r={R} fill="none" stroke={n <= 2 ? "#ff4a4a" : "#ffd84a"} strokeWidth="20" strokeLinecap="round" strokeDasharray={`${C * clamp01(left / 5)} ${C}`} transform="rotate(-90 140 140)" /></svg>
      <div style={{ ...st, position: "absolute", inset: 0, lineHeight: "280px", fontSize: 170 }}>{n}</div></div>);
    OPTS.forEach(([l, x], i) => { if (t < COUNT_AT - 0.25) return; const p = pop(f, COUNT_AT - 0.25 + i * 0.09);
      el.push(<div key={l} style={{ ...st, position: "absolute", top: 1310 + Math.floor(i / 2) * 142, left: i % 2 ? 552 : 60, width: 468, height: 122, borderRadius: 30, background: "#fffaf0", color: "#1b1730", display: "flex", alignItems: "center", gap: 20, paddingLeft: 18, boxSizing: "border-box", fontSize: 54, transform: `scale(${p})`, boxShadow: "0 10px 24px rgba(0,0,0,0.35)" }}>
        <span style={{ width: 86, height: 86, borderRadius: 22, background: OPC[i], color: "#fff", lineHeight: "86px", fontSize: 58 }}>{l}</span>{x}</div>); });
  }
  const comment = (at: number) => { const full = "Мой ответ: ", n = Math.floor(clamp01((t - at - 0.3) / 0.7) * full.length), let4 = Math.floor(t * 5) % 4;
    return <div key="cm" style={{ position: "absolute", top: 300, left: 70, right: 70, height: 190, borderRadius: 95, background: "#fff", boxShadow: box, display: "flex", alignItems: "center", gap: 30, paddingLeft: 36, transform: `scale(${pop(f, at)})` }}>
      <div style={{ width: 118, height: 118, borderRadius: 60, background: "#3f8fd2", ...st, lineHeight: "118px", fontSize: 66 }}>Я</div>
      <div style={{ ...st, color: "#1b1730", fontSize: 66, textAlign: "left", whiteSpace: "pre" }}>{full.slice(0, n)}{n >= full.length ? <span style={{ color: OPC[let4] }}>{OPTS[let4][0]}</span> : null}{Math.floor(t * 3) % 2 ? "|" : ""}</div></div>; };
  if (t >= S("ans2") && t < S("ten")) el.push(comment(S("ans2") + 0.05));
  if (t >= S("ten") && t < S("list")) { const n = Math.min(10, Math.max(1, Math.floor((t - S("ten") - 0.12) / 0.12) + 1)), up = t >= S("ten2"), k = pop(f, up ? S("ten2") : S("ten"));
    el.push(<div key="tn" style={{ ...st, position: "absolute", top: 210, left: 0, right: 0, transform: `scale(${up ? 0.7 + 0.3 * k : k})` }}><div style={{ fontSize: 270, lineHeight: 0.95, color: "#ffd84a", WebkitTextStroke: "14px #241726", paintOrder: "stroke fill" }}>{n}</div>
      {up ? <div style={{ fontSize: 96, lineHeight: 1.1, WebkitTextStroke: "14px #241726", paintOrder: "stroke fill" }}>ПОБЕДИТЕЛЕЙ</div> : null}</div>); }
  if (t >= S("sub") && t < S("like")) { const k = pop(f, S("sub") + 0.05), done = t > S("sub") + SUB_T, pr = 1 - 0.1 * Math.max(0, 1 - Math.abs(t - S("sub") - SUB_T) / 0.12);
    el.push(<div key="sb" style={{ ...st, position: "absolute", top: 310, left: 130, right: 130, height: 170, lineHeight: "170px", borderRadius: 85, background: done ? "#5b5f6e" : "#f0303a", fontSize: 76, boxShadow: box, transform: `scale(${k * pr})` }}>{done ? "Ты с нами ✓" : "Подписаться"}</div>); }
  if (t >= S("like") && t < S("end")) { const k = pop(f, S("like") + 0.02), hit = pop(f, S("like") + LIKE_T), on = t >= S("like") + LIKE_T;
    el.push(<div key="lk" style={{ position: "absolute", top: 220, left: 390, width: 300, height: 300, borderRadius: 150, background: on ? "#3f8fff" : "#ffffff", boxShadow: box, transform: `scale(${k * (on ? 0.8 + 0.25 * hit : 1)}) rotate(${on ? -10 * hit : 0}deg)` }}>
      <svg width="300" height="300" viewBox="0 0 24 24"><path d="M5.2 10.6h2.6v7.6H5.2zM8.8 17.4v-6.6l3.2-5.4c1.4 0 2.1 1 1.8 2.3l-.6 2.5h4.4c1 0 1.6.9 1.4 1.8l-1.2 4.8c-.2.8-.8 1.4-1.7 1.4h-5.2c-.8 0-1.5-.3-2.1-.8z" fill={on ? "#fff" : "#1b1730"} /></svg></div>); }
  if (t >= word("l12", 2) - 0.05 && t < CARD_AT) el.push(comment(word("l12", 2) - 0.05));
  return <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>{el}</AbsoluteFill>;
};

export const Samolet: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const fa = FLASHES.find((x) => f >= x && f < x + 4), flash = fa !== undefined ? [0.85, 0.6, 0.35, 0.15][f - fa] : 0, wh = whipAt(f);
  return (
    <AbsoluteFill style={{ background: "#15131d" }}>
      <svg width="0" height="0" style={{ position: "absolute" }}><filter id="whip" x="-10%" width="120%"><feGaussianBlur stdDeviation={`${wh * 34} 0`} edgeMode="duplicate" /></filter></svg>
      <AbsoluteFill style={wh > 0.05 ? { filter: "url(#whip)" } : undefined}>
        {layersAt(f).map((l) => <ShotView key="base" id={l.id} kit={kit} alpha={l.alpha} />)}
      </AbsoluteFill>
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
      <WordCaptions stroke={12} size={80} words={CAPS} hide={[[CARD_AT, 1e9], [sceneAt("attn"), sceneAt("fly")], [COUNT_AT - 0.27, COUNT_AT + 1]]} />
      <Quiz />
      <EndCard />
    </AbsoluteFill>
  );
};
