// WUPPERTAL 1999 - 50 s vertical Short that hands over to the long video. Voice: out/wuppertal_short/audio/voice.wav (short_words.json), 1 s of silence after the fall.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import raw from "./short_words.json";
import { WordCaptions } from "../../shared/WordCaptions";
import { Rail3D, Shot } from "./Rail3D";
import { ShortAsk, ShortChain, ShortLong, ShortSub, ShortToll } from "./ShortScenes";
import { BRAND } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace', RED = "#ff6a5a", GREEN = "#4be39a";
export const LEAD = 0.1, GAP = { after: 29.95, add: 1.0 };
const v = (t: number) => t + LEAD + (t > GAP.after ? GAP.add : 0);
const WORDS = (raw as { seg: string; text: string; start: number; end: number }[]).map((w) => ({ ...w, start: v(w.start), end: v(w.end) }));
const at = (seg: string, word: string) => WORDS.find((w) => w.seg === seg && w.text.startsWith(word))!.start;
export const WU_SHORT_FRAMES = Math.round((v(48.2) + 0.8) * 30);
/** cut list in seconds, on the pauses of the voice */
export const CUT = { hookClaw: 0, oneLeft: v(1.6), hookRush: v(3.42), title: v(5.75), station: v(9.42), hookNight: v(10.92), removing: v(13.28), hookHang: v(16.42), release: v(17.82), dark: v(20.12), inside: v(21.45), clawNear: v(23.52), impact: v(24.05), tilt: v(26.95), fall: v(28.15), black: v(29.92), ripples: v(29.92) + 0.28, toll: v(30.06), clue2: v(33.72), chain: v(35.0), long: v(38.92), sub: v(42.4), end1: v(44.3), end: WU_SHORT_FRAMES / 30 };
export const CUE = { lampOff: at("left", "hängen."), free: at("free", "freigegeben."), hit: CUT.impact + 0.42, two: at("toll", "47"), no: at("chain", "nicht"), chain: at("chain", "sondern") - 0.05, click: at("sub", "Die") + 0.35, quest: CUT.clue2 + 0.15 };
export const SHORT_WORDS = WORDS;
const ORDER = Object.keys(CUT) as (keyof typeof CUT)[], FLAT = ["toll", "chain", "long", "sub", "black"];
const TAGS: Partial<Record<keyof typeof CUT, [string, string, string?]>> = { hookClaw: ["KRALLE AUS STAHL", "100 Kilo"], oneLeft: ["AN DER SCHIENE", "Vergessen", RED], hookRush: ["DER ERSTE ZUG", "Unterwegs"], title: ["12. APRIL 1999", "Wuppertal"], station: ["GEGEN", "5:45 Uhr"], hookNight: ["SCHWEBEBAHN", "Neues Gerüst"], removing: ["BIS ZUM MORGEN", "Alle Krallen weg"], hookHang: ["NUR EINE", "Bleibt hängen", RED], release: ["STRECKE", "Gesperrt", RED], dark: ["FRÜH AM MORGEN", "Noch dunkel"], inside: ["AN BORD", "Dutzende Menschen"], clawNear: ["VOR DEM ZUG", "Die Kralle", RED], impact: ["VORDERES FAHRGESTELL", "Abgerissen", RED], tilt: ["AUS DER SCHIENE", "Fast 10 Meter", RED], fall: ["AUS DER SCHIENE", "Fast 10 Meter", RED], clue2: ["VOR GERICHT", "Wer war schuld?"], end1: ["DEINE MEINUNG", "Wer hätte sie\nsehen müssen?"] };
const Tag: React.FC<{ k: string; s: string; o: number; c?: string }> = ({ k, s, o, c = BRAND.amber }) => (<div style={{ position: "absolute", left: 80, top: 236, opacity: o, transform: `translateX(${(1 - o) * -24}px)`, color: "#fff", textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}><div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: "0.12em", fontWeight: 700, color: c }}>{k}</div><div style={{ width: 110 * o, height: 5, background: c, margin: "14px 0 12px" }} /><div style={{ fontFamily: FONT, fontSize: 84, fontWeight: 850, letterSpacing: "-0.015em", lineHeight: 1.04, whiteSpace: "pre-line" }}>{s}</div></div>);
export const WuppertalShort: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps; let i = 0; while (i < ORDER.length - 2 && t >= CUT[ORDER[i + 1]]) i++;
  const id = ORDER[i], a = CUT[id], d = CUT[ORDER[i + 1]] - a, lt = t - a, is3d = !FLAT.includes(id), o = id === "hookClaw" || id === "fall" ? 1 : Math.min(1, lt / 0.22);
  let tag = TAGS[id]; if (id === "release" && t >= CUE.free) tag = ["STRECKE", "Freigegeben", GREEN];
  const cue = id === "hookHang" ? CUE.lampOff - a : id === "release" ? CUE.free - a : id === "clue2" ? CUE.quest - a : 1;
  const flash = (t < CUT.title && t > CUT.title - 0.07 ? 1 : 0) + Math.max(0, 1 - Math.abs(t - CUE.hit) / 0.07) * 0.35, fadeIn = id === "ripples" ? Math.min(1, lt / 0.3) * Math.min(1, (d - lt) / 0.25) : 1;
  return (<AbsoluteFill style={{ background: "#000" }}>
    {is3d && <AbsoluteFill style={{ opacity: fadeIn }}><Rail3D shot={id as Shot} t={lt} d={d} cue={cue} portrait /></AbsoluteFill>}
    <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
      {is3d && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.4) 17%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%), radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.32) 100%)" }} />}
      {id === "toll" && <ShortToll t={lt} b={CUE.two - a} />}
      {id === "chain" && <ShortChain t={lt} no={CUE.no - a} chain={CUE.chain - a} />}
      {id === "long" && <ShortLong t={lt} />}
      {id === "sub" && <ShortSub t={lt} click={CUE.click - a} />}
      {id === "end1" && <ShortAsk t={lt} />}
      {tag && <Tag k={tag[0]} s={tag[1]} c={tag[2]} o={o} />}
      {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: Math.min(1, flash) }} />}
    </AbsoluteFill>
    {id !== "toll" && <WordCaptions words={WORDS} size={82} font={FONT} />}
  </AbsoluteFill>);
};
