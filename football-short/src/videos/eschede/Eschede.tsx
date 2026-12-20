// ESCHEDE 1998 - cinematic long-form German rail-accident investigation for "Die Sekunde davor".
// 16:9 frame (authored 1920x1080, rendered up to 3840x2160) with a 2.39:1 picture band; captions in the lower black bar.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { PLACED, WORDS, segIndexAt, Placed } from "./timeline";
import { ICE3D } from "./ICE3D";
import { CaseBoard, ChainScene, Clue1, Clue2, Clue3, Clue4, Clue5, EndScene, FatigueScene, FONT, MapScene, MONO, RescueOverlay, SwitchScene, VerdictScene, WheelScene } from "./Diagrams";
import { toCards } from "../../shared/WordCaptions";

export { TOTAL_FRAMES as ESCHEDE_FRAMES } from "./timeline";

const BAR = 138;
const XF = 0.7;
const cards = toCards(WORDS, 9, 58, 0.45);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const wordAt = (s: Placed, word: string, nth = 0) => {
  const ws = WORDS.filter((x) => x.start >= s.start - 0.01 && x.start < s.end && x.text.replace(/[^\p{L}\d]/gu, "").startsWith(word));
  const w = ws[nth] ?? ws[0];
  return w ? w.start - s.start : (s.speechEnd - s.start) * 0.6;
};

const Label: React.FC<{ x: number; y: number; o: number; title: string; sub?: string; color?: string; align?: "left" | "right" }> = ({ x, y, o, title, sub, color = "#ffffff", align = "left" }) => (
  <div style={{ position: "absolute", left: align === "left" ? x : undefined, right: align === "right" ? 1920 - x : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 10}px)`, textAlign: align, fontFamily: FONT, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.85)" }}>
    <div style={{ fontFamily: MONO, fontSize: 18, letterSpacing: "0.22em", color, fontWeight: 700 }}>{title}</div>
    {sub && <div style={{ fontSize: 30, fontWeight: 600, marginTop: 6 }}>{sub}</div>}
  </div>
);
const Clock: React.FC<{ s: string; o: number; c?: string }> = ({ s, o, c = "#ff6a5a" }) => (
  <div style={{ position: "absolute", right: 150, top: BAR + 56, opacity: o, textAlign: "right", fontFamily: MONO, color: "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>
    <div style={{ fontSize: 18, letterSpacing: "0.3em", color: c }}>MITTWOCH · 3. JUNI 1998</div>
    <div style={{ fontSize: 66, fontWeight: 700 }}>{s}</div>
  </div>
);

const Scene: React.FC<{ s: Placed; t: number }> = ({ s, t }) => {
  const lt = t - s.start, d = s.end - s.start, sp = s.speechEnd - s.start;
  const fo = (a: number, b: number, c2: number, e: number) => interpolate(lt, [a, b, c2, e], [0, 1, 1, 0], cl);
  switch (s.scene) {
    case "hook": {
      const cue = wordAt(s, "Bis"), hit = sp + 0.15;
      if (lt < cue) return <ICE3D shot="hookRush" t={lt} d={cue} />;
      if (lt < hit) return <ICE3D shot="hookBridge" t={lt - cue} d={hit - cue} />;
      return <AbsoluteFill style={{ background: lt < hit + 0.12 ? "#fff" : "#000" }} />;
    }
    case "title": return (<>
      <ICE3D shot="title" t={lt} d={d} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: fo(0.4, 1.4, d - 0.6, d) }}>
        <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: "0.5em", color: "#ffd9a3", marginBottom: 18 }}>DIE SEKUNDE DAVOR</div>
        <div style={{ fontSize: 140, fontWeight: 900, letterSpacing: "0.1em", textShadow: "0 6px 34px rgba(0,0,0,0.55)" }}>ESCHEDE</div>
        <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: "0.5em", color: "#f1f3f6", marginTop: 14, textShadow: "0 2px 12px rgba(0,0,0,0.6)" }}>3 · JUNI · 1998</div>
      </div>
    </>);
    case "ice": return (<>
      {lt < d * 0.55 ? <ICE3D shot="iceChase" t={lt} d={d * 0.55} /> : <ICE3D shot="iceFront" t={lt - d * 0.55} d={d * 0.45} />}
      <Label x={180} y={250} o={fo(d * 0.12, d * 0.2, d * 0.5, d * 0.55)} title="INTERCITYEXPRESS" sub="bis 280 km/h · seit 1991" color="#ff8a7a" />
      <Label x={1780} y={700} align="right" o={fo(d * 0.58, d * 0.66, d - 0.6, d)} title="ICE 884 · „WILHELM CONRAD RÖNTGEN“" sub="München → Hamburg · fast 300 Reisende" color="#ff8a7a" />
    </>);
    case "map": return <MapScene t={lt} d={d} />;
    case "wheel": return <WheelScene t={lt} d={d} />;
    case "fatigue": return <FatigueScene t={lt} d={d} />;
    case "morning": return (<>
      <ICE3D shot="morning" t={lt} d={d} />
      <Clock s="≈ 10:55" o={fo(0.6, 1.4, d - 0.8, d)} />
      <Label x={180} y={250} o={fo(d * 0.15, d * 0.25, d - 0.8, d)} title="KURZ VOR ELF UHR" sub="≈ 200 km/h Richtung Norden" color="#ffb547" />
    </>);
    case "break": {
      const cue = wordAt(s, "bricht") + 0.25, cut = wordAt(s, "Ein", 1);
      return (<>
        {lt < cut ? <ICE3D shot="wheelCam" t={lt} d={cut} cue={cue} /> : <ICE3D shot="cabin" t={lt - cut} d={d - cut + 4} />}
        <Label x={180} y={250} o={fo(0.4, 1.0, cut - 0.4, cut)} title="ETWA 6 KM VOR ESCHEDE" sub="Wagen 1 · dritter Radsatz" color="#ff6a5a" />
        <Label x={1780} y={700} align="right" o={fo(cut + d * 0.12, cut + d * 0.2, d - 0.4, d)} title="WAGEN 1" sub="Metall durch Boden und Armlehne" color="#ff6a5a" />
      </>);
    }
    case "cabin": {
      const cut = wordAt(s, "Der", 1);
      const left = Math.max(0, Math.round(interpolate(lt, [0, d], [128, 128 - d * 0.9], cl)));
      return (<>
        {lt < cut ? <ICE3D shot="cabin" t={lt + 4} d={cut + 4} /> : <ICE3D shot="iceFront" t={lt - cut + 3} d={d - cut + 3} />}
        <Label x={1780} y={700} align="right" o={fo(d * 0.6, d * 0.7, d - 0.3, d)} title="BIS ZUR BRÜCKE" sub={`noch ≈ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} min`} color="#ff6a5a" />
      </>);
    }
    case "switches": return <SwitchScene t={lt} d={d} />;
    case "bridge": {
      const cue = wordAt(s, "Pfeiler") + 0.2;
      return (<>
        <ICE3D shot="approachBridge" t={lt} d={d} cue={cue} />
        <Clock s="10:59" o={fo(wordAt(s, "Zehn") - 0.2, wordAt(s, "Zehn") + 0.4, d, d + 1)} />
      </>);
    }
    case "impact": {
      const hit = sp + 0.15;
      if (lt >= hit) return <AbsoluteFill style={{ background: "#000" }} />;
      return <ICE3D shot="impact" t={lt} d={hit} />;
    }
    case "powercar": return (<>
      <ICE3D shot="powercar" t={lt} d={d} />
      <Label x={180} y={250} o={fo(d * 0.1, d * 0.2, d * 0.75, d * 0.85)} title="VORDERER TRIEBKOPF" sub="rollt rund 3 km weiter" color="#ffb547" />
    </>);
    case "rescue": return (<>
      <ICE3D shot="aftermath" t={lt} d={d} />
      <RescueOverlay t={lt} d={d} />
    </>);
    case "cause": return <CaseBoard t={lt} d={d} />;
    case "clue1": return <Clue1 t={lt} d={d} />;
    case "clue2": return <Clue2 t={lt} d={d} />;
    case "clue3": return <Clue3 t={lt} d={d} />;
    case "clue4": return <Clue4 t={lt} d={d} />;
    case "clue5": return <Clue5 t={lt} d={d} />;
    case "chain": return <ChainScene t={lt} d={d} />;
    case "verdict": return <VerdictScene t={lt} d={d} />;
    case "legacy": return (<>
      <ICE3D shot="legacy" t={lt} d={d} />
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.15) 40%, rgba(0,0,0,0) 60%)" }} />
      <Label x={180} y={250} o={fo(d * 0.08, d * 0.16, d * 0.45, d * 0.5)} title="WENIGE WOCHEN SPÄTER" sub="alle gummigefederten Räder ersetzt" color="#ffb547" />
      <Label x={180} y={250} o={fo(d * 0.55, d * 0.63, d, d + 1)} title="GEDENKSTÄTTE ESCHEDE" sub="101 Kirschbäume" color="#f2c6d2" />
    </>);
    case "end": return <EndScene t={lt} d={d} />;
  }
  return null;
};

const noXfade = (a: Placed, b: Placed) => a.scene === "hook" || a.scene === "impact" || b.scene === "impact";

const Grain: React.FC<{ f: number }> = ({ f }) => (
  <svg width="1920" height="1080" style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.14 }}>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 23} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="1920" height="1080" filter="url(#grain)" />
  </svg>
);

export const Eschede: React.FC = () => {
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
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(30,70,95,0.16), rgba(255,150,70,0.08))", mixBlendMode: "soft-light" }} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)" }} />
        <Grain f={f} />
        {chap > 0 && <div style={{ position: "absolute", left: 110, top: 1080 - BAR - 190, opacity: chap, transform: `translateX(${(1 - chap) * -16}px)`, fontFamily: FONT, color: "#fff" }}>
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
