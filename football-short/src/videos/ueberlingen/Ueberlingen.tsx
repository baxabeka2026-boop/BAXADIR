// ÜBERLINGEN 2002 - long-form German crash reconstruction (pilot). 16:9, authored at 1920x1080.
// Scenes come from script.ts; timing from timeline.ts (estimated until the real voiceover is supplied).
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PLACED, WORDS, clockAt, fmtClock, segAt, Placed } from "./timeline";
import { Sky3D } from "./Sky3D";
import { ChainScene, EndScene, ExplainScene, MapScene, MemorialScene, ProfileScene, RadarScene, TcasScene } from "./Diagrams";
import { toCards } from "../../shared/WordCaptions";

export { TOTAL_FRAMES as UEBERLINGEN_FRAMES } from "./timeline";

const FONT = '"Inter Display", Inter, sans-serif';
/** caption position (0.5 = middle). Bottom band so the aircraft and diagrams stay clear. */
export const CAPTION_Y = 0.885;

const cards = toCards(WORDS, 8, 46, 0.5);

const Captions: React.FC<{ t: number; hidden: boolean }> = ({ t, hidden }) => {
  if (hidden) return null;
  const c = cards.find((x) => t >= x.start - 0.03 && t < x.end);
  if (!c) return null;
  const k = Math.min(1, (t - c.start + 0.03) / 0.15);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1080 * CAPTION_Y, transform: "translateY(-50%)", display: "flex", justifyContent: "center" }}>
      <div style={{ maxWidth: 1300, padding: "14px 34px", borderRadius: 14, background: "rgba(0,0,0,0.5)", color: "#fff", fontFamily: FONT, fontWeight: 750,
        fontSize: 50, lineHeight: 1.18, textAlign: "center", textShadow: "0 2px 6px rgba(0,0,0,0.7)", opacity: k, transform: `scale(${0.97 + 0.03 * k})` }}>
        {c.text}
      </div>
    </div>
  );
};

const InfoCard: React.FC<{ t: number; lines: [string, string][]; color: string; title: string }> = ({ t, lines, color, title }) => {
  const o = interpolate(t, [0.6, 1.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 90, top: 90, width: 560, opacity: o, transform: `translateX(${(1 - o) * -20}px)`, fontFamily: FONT, color: "#e8eef6",
      background: "rgba(6,10,16,0.72)", borderLeft: `8px solid ${color}`, borderRadius: 12, padding: "24px 30px" }}>
      <div style={{ fontSize: 22, letterSpacing: "0.18em", color, fontWeight: 700 }}>{title}</div>
      {lines.map(([a, b]) => (
        <div key={a} style={{ display: "flex", justifyContent: "space-between", fontSize: 28, marginTop: 12 }}>
          <span style={{ color: "#8a9bb0" }}>{a}</span><span style={{ fontWeight: 700 }}>{b}</span>
        </div>
      ))}
    </div>
  );
};

const Clock: React.FC<{ t: number }> = ({ t }) => {
  const c = clockAt(t);
  if (c === null) return null;
  return (
    <div style={{ position: "absolute", top: 40, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 46, fontWeight: 800, color: "#ff5b4e", background: "rgba(0,0,0,0.6)", padding: "8px 26px", borderRadius: 10, border: "2px solid rgba(255,91,78,0.5)" }}>
        {fmtClock(c)}
      </div>
    </div>
  );
};

const Scene: React.FC<{ s: Placed; t: number }> = ({ s, t }) => {
  const lt = t - s.start, d = s.end - s.start;
  switch (s.scene) {
    case "open": return <Sky3D shot="open" t={lt} d={d} />;
    case "title": {
      const prev = PLACED.find((p) => p.scene === "open")!;
      const o = interpolate(lt, [0.3, 1.2, d - 0.8, d - 0.1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      return (<>
        <Sky3D shot="open" t={lt + (prev.end - prev.start)} d={d} />
        <AbsoluteFill style={{ background: `rgba(0,0,0,${0.35 * o})` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: o, fontFamily: FONT, color: "#fff" }}>
          <div style={{ fontSize: 120, fontWeight: 900, letterSpacing: "0.06em" }}>ÜBERLINGEN</div>
          <div style={{ fontSize: 40, fontWeight: 500, letterSpacing: "0.3em", color: "#b9c6d8", marginTop: 6 }}>1. JULI 2002</div>
        </div>
      </>);
    }
    case "tu154": return (<>
      <Sky3D shot="tu154" t={lt} d={d} />
      <InfoCard t={lt} color="#5aa2ff" title="FLUG BTC 2937" lines={[["Typ", "Tupolew Tu-154M"], ["Airline", "Bashkirian Airlines"], ["Route", "Moskau → Barcelona"], ["An Bord", "69 · davon 45 Kinder"]]} />
    </>);
    case "b757": return (<>
      <Sky3D shot="b757" t={lt} d={d} />
      <InfoCard t={lt} color="#ffc61a" title="FLUG DHX 611" lines={[["Typ", "Boeing 757-200 Fracht"], ["Betreiber", "DHL"], ["Route", "Bergamo → Brüssel"], ["An Bord", "2 Piloten"]]} />
    </>);
    case "map": return <MapScene t={lt} d={d} />;
    case "radar": return <RadarScene t={lt} d={d} variant={s.id === "06" ? "setup" : "wrong"} />;
    case "tcas": return <TcasScene t={lt} d={d} part={s.id === "07" ? 1 : 2} />;
    case "profile": return <ProfileScene t={lt} d={d} />;
    case "impact": {
      const contact = s.speechEnd - s.start + 0.15;
      if (lt >= contact) return (
        <AbsoluteFill style={{ background: "#000", alignItems: "center", justifyContent: "center" }}>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 40, color: "#6b7787", opacity: interpolate(lt - contact, [0.8, 1.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>23:35:32</div>
        </AbsoluteFill>
      );
      return <Sky3D shot="impact" t={lt} d={contact + 0.2 + 3.5} />;
    }
    case "memorial": return <MemorialScene t={lt} d={d} />;
    case "explain": return <ExplainScene t={lt} d={d} />;
    case "chain": return <ChainScene t={lt} d={d} />;
    case "end": return <EndScene t={lt} d={d} />;
  }
};

/** short dip to black between different scenes (not between two halves of the same scene) */
const dip = (t: number) => {
  const i = PLACED.findIndex((p) => t >= p.start && t < p.end);
  if (i < 0) return 1;
  const s = PLACED[i];
  let o = 0;
  const prev = PLACED[i - 1], next = PLACED[i + 1];
  if (i === 0) o = Math.max(o, 1 - (t - s.start) / 0.6);
  else if (prev.scene !== s.scene && !(s.scene === "title" && prev.scene === "open")) o = Math.max(o, 1 - (t - s.start) / 0.3);
  if (next && next.scene !== s.scene && !(next.scene === "title" && s.scene === "open")) o = Math.max(o, 1 - (s.end - t) / 0.3);
  return Math.min(1, Math.max(0, o));
};

export const Ueberlingen: React.FC<{ withVoice?: boolean }> = ({ withVoice = false }) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = f / fps;
  const s = segAt(t);
  const black = s.scene === "impact" && t >= s.speechEnd + 0.15;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill>
        <Scene s={s} t={t} />
      </AbsoluteFill>
      <AbsoluteFill style={{ width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>
        {!black && <Clock t={t} />}
        <Captions t={t} hidden={black} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "#000", opacity: dip(t) }} />
      {withVoice && <Audio src={staticFile("ueberlingen/voice.mp3")} />}
    </AbsoluteFill>
  );
};
