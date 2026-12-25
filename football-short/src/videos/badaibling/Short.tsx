// BAD AIBLING - 50 s vertical Short that hands over to the long video. Voice: out/badaibling/short/voice_gap.wav (short_words.json,
// 0.9 s of silence inserted after the impact). The substitute signal Zs 1 is shown as three steady white lights (viewer correction).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import raw from "./short_words.json";
import { WordCaptions } from "../../shared/WordCaptions";
import { BShot, ShortRail3D } from "./ShortRail3D";
import { CallScene, LongScene, SubScene, TollScene, TrackScene, WhoScene } from "./ShortScenes";
import { BRAND } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace', RED = "#ff6a5a";
export const LEAD = 0.12;
const WORDS = (raw as { seg: string; text: string; start: number; end: number }[]).map((w) => ({ ...w, start: w.start + LEAD, end: w.end + LEAD }));
export const BA_SHORT_FRAMES = 1512; // 50.4 s
// cut list in seconds; segment starts are the measured ends of the pauses in the voice file
const v = (t: number) => t + LEAD;
export const CUT = { hook: 0, rush: v(1.88), date: v(4.88), track: v(8.1), red: v(9.98), tech: v(11.58), man: v(13.5), press: v(16.2), lamps: v(18.12), darf: v(19.51), go: v(21.76), other: v(23.28), curve: v(25.53), err: v(27.22), call: v(28.98), deaf: v(30.64), hit: v(32.34), toll: v(34.52), why: v(36.13), who: v(39.85), long: v(43.31), sub: v(46.15), end: BA_SHORT_FRAMES / 30 };
export const CUE = { two: v(9.04), look: CUT.man + 0.9, press: v(17.42), refuse: v(12.25), lamps: v(18.27), wrong: v(29.72), hit: CUT.toll, man: v(41.3), sys: v(42.1), click: v(46.22) + 1.2 };
const ORDER = Object.keys(CUT) as (keyof typeof CUT)[], FLAT = ["track", "call", "toll", "who", "long", "sub"];
const Tag: React.FC<{ k: string; s: string; o: number; c?: string }> = ({ k, s, o, c = BRAND.amber }) => (
  <div style={{ position: "absolute", left: 80, top: 236, opacity: o, transform: `translateX(${(1 - o) * -24}px)`, color: "#fff", textShadow: "0 3px 18px rgba(0,0,0,0.75)" }}>
    <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: "0.12em", fontWeight: 700, color: c }}>{k}</div>
    <div style={{ width: 110 * o, height: 5, background: c, margin: "14px 0 12px" }} />
    <div style={{ fontFamily: FONT, fontSize: 80, fontWeight: 850, letterSpacing: "-0.015em", lineHeight: 1 }}>{s}</div>
  </div>
);
/** the interlocking refuses the route */
const Refused: React.FC<{ t: number }> = ({ t }) => { const k = Math.min(1, Math.max(0, t / 0.16)); return t < 0 ? null : (
  <div style={{ position: "absolute", left: 0, width: 1080, top: 1010, display: "flex", justifyContent: "center", opacity: k, transform: `scale(${1.3 - 0.3 * k})` }}><div style={{ display: "flex", alignItems: "center", gap: 30, background: "rgba(6,8,12,0.86)", border: "7px solid #ff3b2f", borderRadius: 30, padding: "22px 44px 24px 36px", boxShadow: "0 0 70px rgba(255,59,47,0.4)" }}>
    <svg viewBox="0 0 80 80" width={82} height={82}><path d="M12 12 L68 68 M68 12 L12 68" stroke="#ff3b2f" strokeWidth={16} strokeLinecap="round" /></svg><div style={{ fontFamily: FONT, fontSize: 78, fontWeight: 900, color: "#fff", lineHeight: 1 }}>VERWEIGERT</div></div></div>); };
const TAGS: Partial<Record<keyof typeof CUT, [string, string, string?]>> = {
  hook: ["IM STELLWERK", "Ein Handyspiel"], rush: ["MINUTEN SPÄTER", "12 Menschen", RED], date: ["9. FEBRUAR 2016", "Bad Aibling"], track: ["EINGLEISIGE STRECKE", "1 Gleis · 2 Züge"], red: ["HAUPTSIGNAL", "Rot heißt: Halt", RED],
  tech: ["STELLPULT", "Gleis besetzt", RED], man: ["FAHRDIENSTLEITER", "„Strecke frei“"], press: ["ERSATZSIGNAL", "Ein Handgriff"], lamps: ["ERSATZSIGNAL ZS 1", "3 weiße Lichter", "#dfeaff"], darf: ["TROTZ ROT", "Fahrt erlaubt", "#dfeaff"], go: ["ZUG 1", "Abfahrt"],
  other: ["ZUG 2", "Gegenrichtung"], curve: ["1 KURVE · WALD", "Keine Sicht", RED], err: ["DER FEHLER", "Zu spät?", RED], call: ["ZUGFUNK", "Notruf!", RED], deaf: ["IM FÜHRERSTAND", "Kein Notruf", RED], hit: ["AUF EINEM GLEIS", "Frontal", RED], why: ["ZWEI SIGNALE", "Wer entscheidet?"],
};
export const BadAiblingShort: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps;
  let i = 0; while (i < ORDER.length - 2 && t >= CUT[ORDER[i + 1]]) i++;
  const id = ORDER[i], a = CUT[id], d = CUT[ORDER[i + 1]] - a, lt = t - a, is3d = !FLAT.includes(id), tag = TAGS[id], o = id === "hook" ? 1 : Math.min(1, lt / 0.22);
  const cue = id === "press" ? CUE.press - a : id === "lamps" ? CUE.lamps - a : id === "hit" ? CUE.hit - a - 0.03 : 0;
  const flash = (t < CUT.toll && t > CUT.toll - 0.07 ? 1 : 0) + Math.max(0, 1 - Math.abs(t - CUE.lamps) / 0.08) * 0.18 + (t < CUT.date && t > CUT.date - 0.07 ? 1 : 0);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {is3d && <ShortRail3D shot={id as BShot} t={lt} d={d} cue={cue} />}
      <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
        {is3d && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.36) 16%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%), radial-gradient(ellipse 85% 75% at 50% 48%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.32) 100%)" }} />}
        {id === "track" && <TrackScene t={lt} two={CUE.two - a} />}
        {id === "call" && <CallScene t={lt} wrong={CUE.wrong - a} />}
        {id === "toll" && <TollScene t={lt} />}
        {id === "who" && <WhoScene t={lt} man={CUE.man - a} sys={CUE.sys - a} />}
        {id === "long" && <LongScene t={lt} />}
        {id === "sub" && <SubScene t={lt} click={CUE.click - a} />}
        {id === "tech" && <Refused t={t - CUE.refuse} />}
        {tag && <Tag k={tag[0]} s={id === "call" && t > CUE.wrong ? "Falsche Taste!" : tag[1]} c={tag[2]} o={o} />}
        {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: Math.min(1, flash) }} />}
      </AbsoluteFill>
      {id !== "toll" && <WordCaptions words={WORDS} size={80} font={FONT} />}
    </AbsoluteFill>
  );
};
