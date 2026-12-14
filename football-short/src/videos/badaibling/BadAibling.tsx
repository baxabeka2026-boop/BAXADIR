// BAD AIBLING 2016 - cinematic long-form German rail-accident reconstruction. 16:9 frame (authored 1920x1080, rendered
// up to 3840x2160) with a 2.39:1 picture band; captions live in the lower black bar so they never cover the picture.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { PLACED, WORDS, segIndexAt, Placed } from "./timeline";
import { Rail3D } from "./Rail3D";
import { BlockScene, CallScene, EndScene, LayersScene, MapScene, RescueScene, VerdictScene, FONT, MONO } from "./Diagrams";
import { toCards } from "../../shared/WordCaptions";

export { TOTAL_FRAMES as BADAIBLING_FRAMES } from "./timeline";

const BAR = 138; // 1080 - 1920/2.39 = 277 -> two bars
const XF = 0.7; // cross-fade seconds
const cards = toCards(WORDS, 9, 58, 0.45);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const firstWordStart = (s: Placed, word: string) => { const w = WORDS.find((x) => x.start >= s.start - 0.01 && x.start < s.end && x.text.startsWith(word)); return w ? w.start - s.start : (s.speechEnd - s.start) * 0.6; };

const Label: React.FC<{ x: number; y: number; o: number; title: string; sub?: string; color?: string }> = ({ x, y, o, title, sub, color = "#ffffff" }) => (
  <div style={{ position: "absolute", left: x, top: y, opacity: o, transform: `translateY(${(1 - o) * 10}px)`, fontFamily: FONT, color: "#fff", textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
    <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: "0.22em", color, fontWeight: 700 }}>{title}</div>
    {sub && <div style={{ fontSize: 30, fontWeight: 600, marginTop: 6 }}>{sub}</div>}
  </div>
);

const Scene: React.FC<{ s: Placed; t: number }> = ({ s, t }) => {
  const lt = t - s.start, d = s.end - s.start, sp = s.speechEnd - s.start;
  switch (s.scene) {
    case "hook": {
      const cue = firstWordStart(s, "Wenige");
      const hit = sp + 0.15;
      if (lt < cue) return <Rail3D shot="hookRoom" t={lt} d={cue} cue={cue} />;
      if (lt < hit) return <Rail3D shot="hookTrack" t={lt - cue} d={hit - cue} />;
      return <AbsoluteFill style={{ background: lt < hit + 0.12 ? "#fff" : "#000" }} />;
    }
    case "title": return (<>
      <Rail3D shot="title" t={lt} d={d} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: interpolate(lt, [0.4, 1.4, d - 0.6, d], [0, 1, 1, 0], cl), letterSpacing: "0.02em" }}>
        <div style={{ fontSize: 132, fontWeight: 900, letterSpacing: "0.08em", textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>BAD AIBLING</div>
        <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: "0.5em", color: "#c9d3e2", marginTop: 14 }}>9 · FEBRUAR · 2016</div>
      </div>
    </>);
    case "morning": return <Rail3D shot="morning" t={lt} d={d} />;
    case "map": return <MapScene t={lt} d={d} />;
    case "block": return <BlockScene t={lt} d={d} />;
    case "desk": return (<>
      <Rail3D shot="desk" t={lt} d={d} />
      <Label x={1360} y={700} o={interpolate(lt, [d * 0.15, d * 0.22], [0, 1], cl)} title="HANDY · ONLINE-SPIEL AKTIV" color="#c39bff" />
    </>);
    case "signal": return (<>
      <Rail3D shot="signal" t={lt} d={d} />
      <Label x={180} y={260} o={interpolate(lt, [d * 0.12, d * 0.2], [0, 1], cl) * interpolate(lt, [d * 0.48, d * 0.52], [1, 0], cl)} title="HAUPTSIGNAL" sub="Halt – Abschnitt nicht frei" color="#ff6a5a" />
      <Label x={180} y={260} o={interpolate(lt, [d * 0.52, d * 0.58], [0, 1], cl)} title="ERSATZSIGNAL ZS 1" sub="Vorbeifahrt am roten Signal erlaubt" color="#ffffff" />
    </>);
    case "approach": return lt < d * 0.55 ? <Rail3D shot="approachAir" t={lt} d={d * 0.55} /> : <Rail3D shot="approachCab" t={lt - d * 0.55} d={d * 0.45} />;
    case "call": return <CallScene t={lt} d={d} />;
    case "impact": {
      const hit = sp + 0.1;
      if (lt >= hit) return <AbsoluteFill style={{ background: "#000" }} />;
      return <Rail3D shot="impact" t={lt} d={d} cue={hit} />;
    }
    case "rescue": return <RescueScene t={lt} d={d} />;
    case "layers": return <LayersScene t={lt} d={d} />;
    case "verdict": return <VerdictScene t={lt} d={d} />;
    case "end": return <EndScene t={lt} d={d} />;
  }
};

const noXfade = (a: Placed, b: Placed) => a.scene === "hook" || a.scene === "impact" || b.scene === "impact";

const Grain: React.FC<{ f: number }> = ({ f }) => (
  <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.16 }}>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 23} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="1920" height="1080" filter="url(#grain)" />
  </svg>
);

export const BadAibling: React.FC = () => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = f / fps;
  const i = segIndexAt(t);
  const s = PLACED[i], prev = PLACED[i - 1];
  const lt = t - s.start;
  const xf = prev && lt < XF && !noXfade(prev, s) ? lt / XF : 1;
  const fadeIn = s.scene === "title" ? interpolate(lt, [0, 0.8], [0, 1], cl) : 1;
  const card = cards.find((c) => t >= c.start - 0.03 && t < c.end);
  const chap = s.chapter ? interpolate(lt, [0.6, 1.3, 4.2, 5.0], [0, 1, 1, 0], cl) : 0;
  const [chapNo, chapTitle] = (s.chapter ?? " · ").split(" · ");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {xf < 1 && prev && <AbsoluteFill><Scene s={prev} t={t} /></AbsoluteFill>}
      <AbsoluteFill style={{ opacity: xf * fadeIn }}><Scene s={s} t={t} /></AbsoluteFill>
      <AbsoluteFill style={{ width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>
        {/* grade: cool shadows, warm highlights, vignette, grain */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(20,60,90,0.18), rgba(255,140,60,0.06))", mixBlendMode: "soft-light" }} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
        <Grain f={f} />
        {/* chapter card */}
        {chap > 0 && <div style={{ position: "absolute", left: 110, top: BAR + 70, opacity: chap, transform: `translateX(${(1 - chap) * -16}px)`, fontFamily: FONT, color: "#fff" }}>
          <div style={{ fontFamily: MONO, fontSize: 20, letterSpacing: "0.35em", color: "#ffb547", fontWeight: 700 }}>{chapNo.toUpperCase()}</div>
          <div style={{ width: 70 * chap, height: 3, background: "#ffb547", margin: "12px 0" }} />
          <div style={{ fontSize: 58, fontWeight: 300, letterSpacing: "0.02em", textShadow: "0 3px 16px rgba(0,0,0,0.7)" }}>{chapTitle}</div>
        </div>}
        {/* letterbox */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BAR, background: "#000" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: BAR, background: "#000" }} />
        {/* captions in the lower bar */}
        {card && <div style={{ position: "absolute", left: 80, right: 80, top: 1080 - BAR, height: BAR, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
          fontFamily: FONT, fontWeight: 650, fontSize: 40, lineHeight: 1.15, color: "#f2f4f7", opacity: Math.min(1, (t - card.start + 0.03) / 0.12) }}>{card.text}</div>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
