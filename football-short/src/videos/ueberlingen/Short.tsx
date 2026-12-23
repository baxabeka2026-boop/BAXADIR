// ÜBERLINGEN - 34.5 s vertical Short that hands over to the long video. Voice: out/ueberlingen/short/voice.wav (short_words.json).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import raw from "./short_words.json";
import { WordCaptions } from "../../shared/WordCaptions";
import { ShortSky3D, UShot } from "./ShortSky3D";
import { Command, LongScene, SubScene, TollScene, WhoScene } from "./ShortScenes";
import { BRAND } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace';
export const LEAD = 0.12;
const WORDS = (raw as { seg: string; text: string; start: number; end: number }[]).map((w) => ({ ...w, text: w.text.replace(/[„“]/g, ""), start: w.start + LEAD, end: w.end + LEAD }));
export const UE_SHORT_FRAMES = 1035; // 34.5 s
// cut list in seconds; segment starts are the measured ends of the pauses in the voice file
const v = (t: number) => t + LEAD;
export const CUT = { open: 0, two: v(2.2), path: v(4.36), lotse: v(6.8), sink: v(8.55), tcas: v(9.32), climb: v(11.78), pilots: v(12.68), crew: v(14.27), obey: v(15.82), other: v(17.2), meet: v(18.35), toll: v(19.5), why: v(21.44), who: v(23.85), long: v(25.8), sub: v(28.89), end: UE_SHORT_FRAMES / 30 };
export const CUE = { ring: v(5.45), sink: v(8.6), climb: v(11.85), click: v(28.89) + 1.15 };
const ORDER = Object.keys(CUT) as (keyof typeof CUT)[], FLAT = ["toll", "who", "long", "sub"];
const Tag: React.FC<{ k: string; s: string; o: number; c?: string }> = ({ k, s, o, c = BRAND.amber }) => (
  <div style={{ position: "absolute", left: 80, top: 236, opacity: o, transform: `translateX(${(1 - o) * -24}px)`, color: "#fff", textShadow: "0 3px 18px rgba(0,0,0,0.75)" }}>
    <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: "0.12em", fontWeight: 700, color: c }}>{k}</div>
    <div style={{ width: 110 * o, height: 5, background: c, margin: "14px 0 12px" }} />
    <div style={{ fontFamily: FONT, fontSize: 80, fontWeight: 850, letterSpacing: "-0.015em", lineHeight: 1 }}>{s}</div>
  </div>
);
const TAGS: Partial<Record<keyof typeof CUT, [string, string, string?]>> = {
  open: ["ÜBERLINGEN · 1. JULI 2002", "23:34 Uhr"], two: ["ÜBER DEM BODENSEE", "71 Menschen"], path: ["GLEICHE HÖHE", "10.900 Meter"], lotse: ["FLUGSICHERUNG ZÜRICH", "Der Lotse"],
  tcas: ["COCKPIT DER TUPOLEW", "Kollisionswarnung", "#ffb400"], crew: ["2 BEFEHLE", "Wem folgen?"], obey: ["DIE TUPOLEW", "Sinkt.", "#ff6a5a"], other: ["DIE BOEING", "Sinkt auch.", "#ff6a5a"], why: ["EIN LOTSE ALLEIN", "2 Arbeitsplätze", "#ff6a5a"],
};
export const UeberlingenShort: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps;
  let i = 0; while (i < ORDER.length - 2 && t >= CUT[ORDER[i + 1]]) i++;
  const id = ORDER[i], a = CUT[id], d = CUT[ORDER[i + 1]] - a, lt = t - a, is3d = !FLAT.includes(id), tag = TAGS[id], o = id === "open" ? 1 : Math.min(1, lt / 0.22);
  const flash = (t < CUT.toll && t > CUT.toll - 0.07 ? 1 : 0) + Math.max(0, 1 - Math.abs(t - CUE.sink) / 0.07) * 0.22 + Math.max(0, 1 - Math.abs(t - CUE.climb) / 0.07) * 0.22;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {is3d && <ShortSky3D shot={id as UShot} t={lt} d={d} cue={CUE.ring - a} />}
      <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
        {is3d && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.36) 16%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%), radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.32) 100%)" }} />}
        {tag && <Tag k={tag[0]} s={tag[1]} c={tag[2]} o={o} />}
        {id === "sink" && <Command up={false} t={t - CUE.sink} />}
        {id === "climb" && <Command up t={t - CUE.climb} y={236} />}
        {id === "pilots" && <><Command up={false} t={lt - 0.02} y={236} /><Command up t={lt - 0.62} y={484} /></>}
        {id === "toll" && <TollScene t={lt} />}
        {id === "who" && <WhoScene t={lt} />}
        {id === "long" && <LongScene t={lt} />}
        {id === "sub" && <SubScene t={lt} click={CUE.click - a} />}
        {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: Math.min(1, flash) }} />}
      </AbsoluteFill>
      {id !== "toll" && <WordCaptions words={WORDS} size={80} font={FONT} />}
    </AbsoluteFill>
  );
};
