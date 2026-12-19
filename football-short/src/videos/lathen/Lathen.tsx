// LATHEN 2006 - cinematic long-form German maglev-accident reconstruction for "Die Sekunde davor".
// 16:9 frame (authored 1920x1080, rendered up to 3840x2160) with a 2.39:1 picture band; captions in the lower black bar.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { PLACED, WORDS, segIndexAt, Placed } from "./timeline";
import { Maglev3D } from "./Maglev3D";
import { EndScene, ExplainScene, FONT, LayersScene, LockScene, MapScene, MONO, RescueScene, VerdictScene } from "./Diagrams";
import { toCards } from "../../shared/WordCaptions";

export { TOTAL_FRAMES as LATHEN_FRAMES } from "./timeline";

const BAR = 138; // 1080 - 1920/2.39 = 277 -> two bars
const XF = 0.7; // cross-fade seconds
const cards = toCards(WORDS, 9, 58, 0.45);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const firstWordStart = (s: Placed, word: string) => { const w = WORDS.find((x) => x.start >= s.start - 0.01 && x.start < s.end && x.text.startsWith(word)); return w ? w.start - s.start : (s.speechEnd - s.start) * 0.6; };

const Label: React.FC<{ x: number; y: number; o: number; title: string; sub?: string; color?: string; align?: "left" | "right" }> = ({ x, y, o, title, sub, color = "#ffffff", align = "left" }) => (
  <div style={{ position: "absolute", left: align === "left" ? x : undefined, right: align === "right" ? 1920 - x : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 10}px)`, textAlign: align, fontFamily: FONT, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.85)" }}>
    <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: "0.22em", color, fontWeight: 700 }}>{title}</div>
    {sub && <div style={{ fontSize: 30, fontWeight: 600, marginTop: 6 }}>{sub}</div>}
  </div>
);

const Scene: React.FC<{ s: Placed; t: number }> = ({ s, t }) => {
  const lt = t - s.start, d = s.end - s.start, sp = s.speechEnd - s.start;
  switch (s.scene) {
    case "hook": {
      const cue = firstWordStart(s, "Und");
      const hit = sp + 0.15;
      if (lt < cue) return <Maglev3D shot="hookGlide" t={lt} d={cue} />;
      if (lt < hit) return <Maglev3D shot="hookObstacle" t={lt - cue} d={hit - cue} />;
      return <AbsoluteFill style={{ background: lt < hit + 0.12 ? "#fff" : "#000" }} />;
    }
    case "title": return (<>
      <Maglev3D shot="title" t={lt} d={d} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: interpolate(lt, [0.4, 1.4, d - 0.6, d], [0, 1, 1, 0], cl) }}>
        <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: "0.5em", color: "#ffd9a3", marginBottom: 18 }}>DIE SEKUNDE DAVOR</div>
        <div style={{ fontSize: 140, fontWeight: 900, letterSpacing: "0.1em", textShadow: "0 6px 34px rgba(0,0,0,0.55)" }}>LATHEN</div>
        <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: "0.5em", color: "#f1f3f6", marginTop: 14, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>22 · SEPTEMBER · 2006</div>
      </div>
    </>);
    case "track": return (<>
      {lt < d * 0.55 ? <Maglev3D shot="trackChase" t={lt} d={d * 0.55} /> : <Maglev3D shot="trackWide" t={lt - d * 0.55} d={d * 0.45} />}
      <Label x={1780} y={700} align="right" o={interpolate(lt, [d * 0.2, d * 0.28, d * 0.5, d * 0.55], [0, 1, 1, 0], cl)} title="TRANSRAPID 08" sub="Magnetschwebebahn · Testbetrieb" color="#9fd2ff" />
    </>);
    case "map": return <MapScene t={lt} d={d} />;
    case "explain": return <ExplainScene t={lt} d={d} />;
    case "morning": return (<>
      {lt < d * 0.55 ? <Maglev3D shot="morning" t={lt} d={d * 0.55} /> : <Maglev3D shot="morningHigh" t={lt - d * 0.55} d={d * 0.45} />}
      <Label x={180} y={250} o={interpolate(lt, [d * 0.12, d * 0.2, d * 0.5, d * 0.55], [0, 1, 1, 0], cl)} title="WERKSTATTWAGEN" sub="Diesel · rund 50 Tonnen" color="#ffc23a" />
      <Label x={180} y={250} o={interpolate(lt, [d * 0.75, d * 0.82], [0, 1], cl)} title="FREITAG · GEGEN 8:00 UHR" sub="Kontrollfahrt auf dem Fahrweg" color="#ffc23a" />
    </>);
    case "control": return (<>
      <Maglev3D shot="control" t={lt} d={d} />
      <Label x={180} y={250} o={interpolate(lt, [d * 0.1, d * 0.18, d * 0.42, d * 0.48], [0, 1, 1, 0], cl)} title="LEITSTAND" sub="Hier wird die Fahrt freigegeben" color="#9fd2ff" />
      <Label x={1780} y={700} align="right" o={interpolate(lt, [d * 0.6, d * 0.68], [0, 1], cl)} title="SICHERUNGSSYSTEM" sub="Werkstattwagen: nicht erfasst" color="#ff6a5a" />
    </>);
    case "lock": return <LockScene t={lt} d={d} />;
    case "approach": {
      const air = lt < d * 0.55;
      const kmh = Math.round(interpolate(lt, [0, d * 0.5], [60, 170], cl));
      return (<>
        {air ? <Maglev3D shot="approachAir" t={lt} d={d * 0.55} /> : <Maglev3D shot="approachCab" t={lt - d * 0.55} d={d * 0.45} />}
        <div style={{ position: "absolute", right: 150, top: BAR + 60, textAlign: "right", fontFamily: MONO, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.8)", opacity: interpolate(lt, [0.4, 1.0], [0, 1], cl) }}>
          <div style={{ fontSize: 18, letterSpacing: "0.3em", color: "#9fd2ff" }}>GESCHWINDIGKEIT</div>
          <div style={{ fontSize: 64, fontWeight: 700 }}>{kmh}<span style={{ fontSize: 26, marginLeft: 10 }}>km/h</span></div>
        </div>
        {!air && <Label x={960 - 160} y={330} o={interpolate(lt, [d * 0.8, d * 0.88], [0, 1], cl)} title="WERKSTATTWAGEN" sub="noch auf dem Fahrweg" color="#ffc23a" />}
      </>);
    }
    case "impact": {
      const hit = sp + 0.1;
      if (lt >= hit) return <AbsoluteFill style={{ background: "#000" }} />;
      return <Maglev3D shot="impact" t={lt} d={d} cue={hit} />;
    }
    case "rescue": return <RescueScene t={lt} d={d} />;
    case "layers": return <LayersScene t={lt} d={d} />;
    case "verdict": return <VerdictScene t={lt} d={d} />;
    case "legacy": return (<>
      <Maglev3D shot="legacy" t={lt} d={d} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 40%, rgba(0,0,0,0) 60%)" }} />
      <Label x={180} y={250} o={interpolate(lt, [d * 0.12, d * 0.2], [0, 1], cl)} title="2008" sub="Transrapid München: gestoppt" color="#ffc23a" />
      <Label x={180} y={360} o={interpolate(lt, [d * 0.32, d * 0.4], [0, 1], cl)} title="ENDE 2011" sub="Teststrecke stillgelegt" color="#ffc23a" />
      <Label x={180} y={470} o={interpolate(lt, [d * 0.62, d * 0.7], [0, 1], cl)} title="SHANGHAI" sub="einzige Linie mit Transrapid-Technik" color="#9fd2ff" />
    </>);
    case "end": return <EndScene t={lt} d={d} />;
  }
};

const noXfade = (a: Placed, b: Placed) => a.scene === "hook" || a.scene === "impact" || b.scene === "impact";

const Grain: React.FC<{ f: number }> = ({ f }) => (
  <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.14 }}>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 23} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="1920" height="1080" filter="url(#grain)" />
  </svg>
);

export const Lathen: React.FC = () => {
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
        {/* grade: teal shadows, warm highlights, vignette, grain */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(30,70,95,0.16), rgba(255,150,70,0.08))", mixBlendMode: "soft-light" }} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
        <Grain f={f} />
        {chap > 0 && <div style={{ position: "absolute", left: 110, top: BAR + 70, opacity: chap, transform: `translateX(${(1 - chap) * -16}px)`, fontFamily: FONT, color: "#fff" }}>
          <div style={{ fontFamily: MONO, fontSize: 20, letterSpacing: "0.35em", color: "#ffb547", fontWeight: 700, textShadow: "0 2px 10px rgba(0,0,0,0.7)" }}>{chapNo.toUpperCase()}</div>
          <div style={{ width: 70 * chap, height: 3, background: "#ffb547", margin: "12px 0" }} />
          <div style={{ fontSize: 58, fontWeight: 300, letterSpacing: "0.02em", textShadow: "0 3px 16px rgba(0,0,0,0.8)" }}>{chapTitle}</div>
        </div>}
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BAR, background: "#000" }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: BAR, background: "#000" }} />
        {card && <div style={{ position: "absolute", left: 80, right: 80, top: 1080 - BAR, height: BAR, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center",
          fontFamily: FONT, fontWeight: 650, fontSize: 40, lineHeight: 1.15, color: "#f2f4f7", opacity: Math.min(1, (t - card.start + 0.03) / 0.12) }}>{card.text}</div>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
