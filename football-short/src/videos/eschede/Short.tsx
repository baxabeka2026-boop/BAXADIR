// ESCHEDE - 36 s vertical Short that hands over to the long video. Voice: out/eschede/short/voice.wav (short_words.json).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import raw from "./short_words.json";
import { WordCaptions } from "../../shared/WordCaptions";
import { Short3D, VShot } from "./Short3D";
import { CrackScene, LongScene, SubScene, TollScene } from "./ShortScenes";
import { FONT, MONO } from "./Diagrams";
import { BRAND } from "../lathen/Brand";

export const LEAD = 0.12;
const WORDS = (raw as { seg: string; text: string; start: number; end: number }[]).map((w) => ({ ...w, text: w.text.replace(/[„“]/g, ""), start: w.start + LEAD, end: w.end + LEAD }));
const at = (seg: string, word = "") => { const w = WORDS.find((x) => x.seg === seg && x.text.startsWith(word))!; return w.start; };
export const SHORT_FRAMES = 1095; // 36.5 s

// cut list (start times in seconds; cues are absolute)
export const CUT = {
  pass: 0, chase: at("ice") - 0.05, wheel: at("wheel") - 0.05, crack: at("wheel", "ein") + 1.35, burst: at("break") - 0.05, floor: at("break", "Metall") - 0.32,
  witness: at("pass", "Fahrgast") - 0.1, report: at("pass", "meldet") - 0.12, handle: at("brake") - 0.05, switch: at("switch") - 0.05, bridge: at("bridge") - 0.05, toll: at("toll") - 0.12,
  after: at("why") - 0.08, who: at("who") - 0.06, long: at("long") - 0.06, sub: at("sub") - 0.06, end: SHORT_FRAMES / 30,
};
export const CUE = { crackStart: 0, burst: CUT.burst + 0.42, spike: CUT.floor + 0.5, nail: at("wheel", "Kleiner") + 0.1, hit: CUT.toll, click: at("sub") + 1.15 };
CUT.crack = at("wheel", "Riss") - 0.28;
const ORDER = Object.keys(CUT) as (keyof typeof CUT)[];

const Tag: React.FC<{ k: string; s: string; o: number; c?: string }> = ({ k, s, o, c = BRAND.amber }) => (
  <div style={{ position: "absolute", left: 80, top: 236, opacity: o, transform: `translateX(${(1 - o) * -24}px)`, color: "#fff", textShadow: "0 3px 18px rgba(0,0,0,0.75)" }}>
    <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: "0.12em", fontWeight: 700, color: c }}>{k}</div>
    <div style={{ width: 110 * o, height: 5, background: c, margin: "14px 0 12px" }} />
    <div style={{ fontFamily: FONT, fontSize: 80, fontWeight: 850, letterSpacing: "-0.015em", lineHeight: 1 }}>{s}</div>
  </div>
);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const EschedeShort: React.FC = () => {
  const f = useCurrentFrame(); const { fps, width } = useVideoConfig(); const t = f / fps;
  let i = 0; while (i < ORDER.length - 2 && t >= CUT[ORDER[i + 1]]) i++;
  const id = ORDER[i], a = CUT[id], d = CUT[ORDER[i + 1]] - a, lt = t - a, o = Math.min(1, lt / 0.25);
  const is3d = !["crack", "toll", "who", "long", "sub"].includes(id);
  const cue = id === "burst" ? CUE.burst - a : id === "floor" ? CUE.spike - a : 0;
  const kmh = Math.round(interpolate(t, [CUT.chase + 0.1, at("ice", "200") + 0.3], [0, 200], cl));
  const left = Math.max(0, 118 - Math.floor(lt * 2.2));
  const flash = Math.max(0, 1 - Math.abs(t - CUE.burst) / 0.09) * 0.5 + (t < CUT.toll && t > CUT.toll - 0.07 ? 1 : 0) + Math.max(0, 1 - Math.abs(t - CUE.spike) / 0.07) * 0.35;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {is3d && <Short3D shot={id as VShot} t={lt} d={d} cue={cue} />}
      <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
        {is3d && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.66) 0%, rgba(0,0,0,0.4) 16%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%), radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.35) 100%)" }} />}
        {id === "crack" && <CrackScene t={lt} nail={CUE.nail - a} />}
        {id === "who" && <CrackScene t={lt} nail={99} ask />}
        {id === "toll" && <TollScene t={lt} />}
        {id === "long" && <LongScene t={lt} out={0} />}
        {id === "sub" && <SubScene t={lt} click={CUE.click - a} />}
        {id === "pass" && <Tag k="ESCHEDE · 3. JUNI 1998" s="Noch 2 Minuten" o={1} />}
        {id === "chase" && <Tag k="ICE 884 · MÜNCHEN → HAMBURG" s={`${kmh} km/h`} o={o} />}
        {id === "wheel" && <Tag k="WAGEN 1" s="Ein Rad" o={o} />}
        {id === "handle" && <Tag k="BIS ZUR BRÜCKE" s={`noch ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`} o={o} c="#ff6a5a" />}
        {id === "after" && <Tag k="2 MINUTEN ZEIT" s="Warum?" o={o} c="#ff6a5a" />}
        {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: Math.min(1, flash) }} />}
      </AbsoluteFill>
      <WordCaptions words={WORDS} size={80} font={FONT} hide={[[CUT.toll, CUT.after]]} />
    </AbsoluteFill>
  );
};
