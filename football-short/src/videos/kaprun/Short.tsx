// KAPRUN 2000 - 57 s vertical Short that hands over to the long film. Voice: sentences of the long narration re-cut by scripts/ka_short_voice.py (short_words.json). Real photos with free licences only.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import raw from "./short_words.json";
import { WordCaptions } from "../../shared/WordCaptions";
import { Scene3D, Shot } from "./Scene3D";
import { KaprunLong, ShortChimney, ShortChoice, ShortPhoto } from "./ShortScenes";
import { ShortSub } from "../wuppertal/ShortScenes";
import { BRAND } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace', RED = "#ff6a5a", BLU = "#8fd0ff";
export const LEAD = 0.1, TAIL = 0.9;
export const SHORT_WORDS = (raw as { seg: string; text: string; start: number; end: number }[]).map((w) => ({ ...w, start: w.start + LEAD, end: w.end + LEAD }));
/** start of piece n (first word), or of the word x inside it */
const p = (n: number, x?: string) => SHORT_WORDS.find((w) => +w.seg.slice(0, 2) === n && (!x || w.text.startsWith(x)))!.start - 0.07;
export const KA_SHORT_FRAMES = Math.round((SHORT_WORDS[SHORT_WORDS.length - 1].end + TAIL) * 30);
type K = { id: string; from: number; shot?: Shot; cue?: number; tag?: [string, string, string?] };
export const CUTS: K[] = [
  { id: "home", from: 0, shot: "hookHome", tag: ["FÜR DIE WOHNUNG", "Ein Heizlüfter"] },
  { id: "cab", from: p(2), shot: "hookCab", tag: ["IN FAHRZEUGEN", "Nicht zugelassen", RED] },
  { id: "bahn", from: p(3), tag: ["GLETSCHERBAHN KAPRUN 2", "So sah die Bahn aus"] },
  { id: "hole", from: p(4), shot: "hookHole", tag: ["155 TOTE", "Im Tunnel", RED] },
  { id: "tafel", from: p(4, "Menschen") },
  { id: "twelve", from: p(5), shot: "twelve", cue: 9, tag: ["VON 162 IM ZUG", "Nur zwölf"] },
  { id: "walk", from: p(6), shot: "hookTwelve" },
  { id: "horn", from: p(7), tag: ["KAPRUN, ÖSTERREICH", "11. November 2000"] },
  { id: "fire", from: p(8), shot: "fireStart", tag: ["LEERER FÜHRERSTAND", "Am Heizlüfter"] },
  { id: "grow", from: p(8, "bricht"), shot: "fireGrow", tag: ["AM ZUGENDE", "Feuer", RED] },
  { id: "brake", from: p(9), shot: "brake", cue: 0.1, tag: ["IM TUNNEL", "Der Zug steht"] },
  { id: "deep", from: p(9, "Rund"), shot: "deep", tag: ["IM BERG", "600 Meter tief", RED] },
  { id: "window", from: p(10), shot: "window", tag: ["GANZ HINTEN", "Durch ein Fenster"] },
  { id: "flee", from: p(11), shot: "flee", tag: ["DER INSTINKT", "Weg vom Feuer"] },
  { id: "top", from: p(11, "Also"), tag: ["DER WEG NACH OBEN", "Zur Bergstation"] },
  { id: "man", from: p(12), shot: "adviceB", cue: 9, tag: ["EINER DER ZWÖLF", "Ein Feuerwehrmann"] },
  { id: "advice", from: p(13), shot: "advice", cue: p(14) - p(13) },
  { id: "pass", from: p(15), shot: "pass" },
  { id: "chimney", from: p(16) },
  { id: "sub", from: p(19) },
  { id: "long", from: p(19, "was") },
  { id: "dark", from: p(20), shot: "ask", cue: 99 },
  { id: "above", from: p(22) - 0.38, shot: "ask", cue: 0.05 },
];
export const CUE = { down: p(14), above: p(16), below: p(17), air: p(18), quest: p(23), click: p(19) + 0.95, total: KA_SHORT_FRAMES / 30 };
const Tag: React.FC<{ k: string; s: string; o: number; c?: string }> = ({ k, s, o, c = BRAND.amber }) => (<div style={{ position: "absolute", left: 80, top: 236, opacity: o, transform: `translateX(${(1 - o) * -24}px)`, color: "#fff", textShadow: "0 3px 18px rgba(0,0,0,0.85)" }}><div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: "0.12em", fontWeight: 700, color: c }}>{k}</div><div style={{ width: 110 * o, height: 5, background: c, margin: "14px 0 12px" }} /><div style={{ fontFamily: FONT, fontSize: 84, fontWeight: 850, letterSpacing: "-0.015em", lineHeight: 1.04, whiteSpace: "pre-line" }}>{s}</div></div>);
export const KaprunShort: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps; let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1].from) i++;
  const C = CUTS[i], d = (CUTS[i + 1]?.from ?? CUE.total) - C.from, lt = t - C.from, id = C.id, o = id === "home" ? 1 : Math.min(1, lt / 0.2);
  let tag = C.tag; if (id === "advice" && t >= CUE.down) tag = ["SEIN RAT", "Nach unten", BLU]; else if (id === "advice") tag = ["SEIN RAT", "Das Gegenteil"]; if (id === "pass") tag = ["RICHTUNG TAL", "Am Feuer vorbei", BLU]; if (id === "walk") tag = ["RICHTUNG FEUER", "Warum?", RED]; if (id === "above" && t < CUE.quest) tag = ["ÜBER DIR", "Der Tunnel", BLU]; if (id === "dark") tag = t < p(21) ? undefined : ["UNTER DIR", "Das Feuer", RED]; if (id === "above" && t >= CUE.quest) tag = ["DEINE ENTSCHEIDUNG", ""];
  const to = tag === C.tag ? o : 1, veil = id === "dark" ? 0.86 * (1 - Math.min(1, Math.max(0, (t - p(21) + 0.1) / 0.45))) : 0, flash = C.shot && lt < 0.1 && ["fire", "window", "pass"].includes(id) ? 0.35 * (1 - lt / 0.1) : 0;
  return (<AbsoluteFill style={{ background: "#000" }}>
    {C.shot && <Scene3D shot={C.shot} t={id === "above" ? lt + 1.2 : id === "home" ? lt + 0.7 : lt} d={id === "above" ? d + 1.2 : id === "home" ? d + 0.7 : d} cue={id === "above" ? 1.25 : C.cue ?? 1.2} portrait />}
    <AbsoluteFill style={{ width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0" }}>
      {C.shot && <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.4) 17%, rgba(0,0,0,0) 32%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.42) 100%)" }} />}
      {veil > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: veil }} />}
      {id === "bahn" && <ShortPhoto id="bahn" t={lt} d={d} ox={0.2} oy={0.72} card={{ w: 960, h: 830, y: 430 }} z0={1.32} z1={1.55} plate="ECHTES FOTO · 2000" mark={{ x: 0.145, y: 0.79, rx: 190, ry: 150, at: p(3, "diesem") - p(3) - 0.1 }} />}
      {id === "tafel" && <ShortPhoto id="tafel" t={lt} d={d} card={{ w: 930, h: 1000, y: 250 }} z0={1.0} z1={1.06} />}
      {id === "horn" && <ShortPhoto id="horn" t={lt} d={d} card={{ w: 960, h: 810, y: 440 }} ox={0.3} z0={1.0} z1={1.1} plate="ECHTES FOTO · 2015" />}
      {id === "top" && <ShortPhoto id="bergstation" t={lt} d={d} ox={0.5} oy={0.45} card={{ w: 960, h: 830, y: 430 }} z0={1.02} z1={1.12} />}
      {id === "chimney" && <ShortChimney t={lt} up={0.05} dn={CUE.below - C.from} air={CUE.air - C.from} />}
      {id === "sub" && <ShortSub t={lt} click={CUE.click - C.from} />}
      {id === "long" && <KaprunLong t={lt} />}
      {tag && <Tag k={tag[0]} s={tag[1]} c={tag[2]} o={to} />}
      {id === "above" && t >= CUE.quest && <ShortChoice t={t - CUE.quest} />}
      {flash > 0 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: flash }} />}
    </AbsoluteFill>
    <WordCaptions words={SHORT_WORDS} size={82} font={FONT} />
  </AbsoluteFill>);
};
