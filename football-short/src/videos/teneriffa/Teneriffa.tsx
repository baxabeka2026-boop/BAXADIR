// TENERIFFA 1977 - long 16:9 film for "Die Sekunde davor": 2.39:1 picture band, captions in the lower bar, one cut list driven by the voice.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { at, segEnd, segStart, SegId, TOTAL_SEC, WORDS } from "./timeline";
import { Field3D, Shot } from "./Field3D";
import { Clue1, Clue2, Clue3, EndCard, FONT, HowScene, MapScene, MONO, PhraseCard, SquealScene, TollScene } from "./Diagrams";
export { TOTAL_FRAMES as TENERIFFA_FRAMES } from "./timeline";

const BAR = 138, cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, P = 0.08; // P = cut slightly before the word
type Cut = { id: string; from: number; xf?: number; el: (t: number, d: number) => React.ReactNode };
const Tag: React.FC<{ o: number; title: string; sub?: string; color?: string; right?: boolean; y?: number }> = ({ o, title, sub, color = "#ffb547", right, y = 210 }) => (
  <div style={{ position: "absolute", left: right ? undefined : 130, right: right ? 130 : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 12}px)`, textAlign: right ? "right" : "left", fontFamily: FONT, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,0.9)", background: "rgba(8,12,18,0.5)", padding: "12px 24px 14px", borderRadius: 8, [right ? "borderRight" : "borderLeft"]: `5px solid ${color}` }}>
    <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: "0.16em", color, fontWeight: 800 }}>{title}</div>{sub && <div style={{ fontSize: 46, fontWeight: 750, marginTop: 4 }}>{sub}</div>}
  </div>
);
const Hud: React.FC<{ children: React.ReactNode }> = ({ children }) => { const { width } = useVideoConfig(); return <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>{children}</div>; };
const fo = (t: number, a: number, b: number, i = 0.4) => interpolate(t, [a, a + i, b - i, b], [0, 1, 1, 0], cl);
const s3 = (shot: Shot, t: number, d: number, cue?: number) => <Field3D shot={shot} t={t} d={d} cue={cue} />;
const Stamp: React.FC<{ t: number; s: string; y?: number }> = ({ t, s, y = 700 }) => { const k = interpolate(t, [0, 0.16], [0, 1], cl); return k <= 0 ? null : <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center" }}><div style={{ transform: `rotate(-3deg) scale(${1.5 - 0.5 * k})`, opacity: k, border: "6px solid #ff4a3d", borderRadius: 10, padding: "8px 34px", fontFamily: FONT, fontWeight: 900, fontSize: 62, letterSpacing: "0.06em", color: "#ff4a3d", background: "rgba(8,6,8,0.62)", textShadow: "0 0 22px rgba(255,60,40,0.4)" }}>{s}</div></div>; };
const w = (s: SegId, x: string, n = 0) => at(s, x, n) - P;

const HIT = segEnd("hook") + 0.18, BLACK = segEnd("lift") + 0.1;
const CUTS: Cut[] = [
  { id: "hookTwo", from: 0, el: (t, d) => s3("hookTwo", t, d) },
  { id: "hookRunway", from: w("hook", "Eine"), el: (t, d) => s3("hookRunway", t, d) },
  { id: "hookFog", from: w("hook", "Dichter"), el: (t, d) => s3("hookFog", t, d) },
  { id: "hookDeck", from: w("hook", "In"), el: (t, d) => s3("hookDeck", t, d) },
  { id: "hookRush", from: w("hook", "Rund"), el: (t, d) => { const n = Math.max(0, Math.round(15 * (1 - t / d))); return <>{s3("hookRush", t, d)}<Hud><div style={{ position: "absolute", right: 130, top: 190, textAlign: "right", fontFamily: MONO, color: "#fff", opacity: interpolate(t, [0.1, 0.5], [0, 1], cl), textShadow: "0 2px 18px rgba(0,0,0,0.9)" }}><div style={{ display: "inline-block", fontSize: 28, letterSpacing: "0.26em", color: "#fff", background: "#d5281e", padding: "4px 8px 4px 18px", borderRadius: 6, fontWeight: 800, textShadow: "none" }}>NOCH</div><div style={{ fontSize: 118, fontWeight: 800, lineHeight: 1 }}>00:{String(n).padStart(2, "0")}</div></div></Hud></>; } },
  { id: "flash", from: HIT, el: (t) => <AbsoluteFill style={{ background: "#fff", opacity: interpolate(t, [0, 0.45], [1, 0], cl) }} /> },
  { id: "title", from: segStart("title") - 0.45, xf: 0.7, el: (t, d) => <>{s3("title", t, d)}<Hud><div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: fo(t, 0.5, d - 0.1, 0.8) }}><div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: "0.5em", color: "#ffe2b5", marginBottom: 16, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>DIE SEKUNDE DAVOR</div><div style={{ fontSize: 156, fontWeight: 900, letterSpacing: "0.08em", textShadow: "0 6px 40px rgba(0,0,0,0.65)" }}>TENERIFFA</div><div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: "0.5em", marginTop: 12, textShadow: "0 2px 14px rgba(0,0,0,0.85)" }}>27 · MÄRZ · 1977</div></div></Hud></> },
  { id: "map", from: segStart("bomb") - 0.25, xf: 0.6, el: (t, d) => { const b = segStart("bomb") - 0.25; return <MapScene t={t} d={d} c={[at("bomb", "explodiert") - b + 0.15, at("bomb", "ausweichen") - b, at("bomb", "Los") - b]} />; } },
  { id: "klm", from: w("jumbos", "Darunter"), xf: 0.4, el: (t, d) => <>{s3("klm", t, d)}<Hud><Tag o={fo(t, at("jumbos", "eine") - w("jumbos", "Darunter") - 0.2, d, 0.3)} title="KLM 4805 · AUS AMSTERDAM" sub="Boeing 747" color="#8ccbf0" /></Hud></> },
  { id: "pan", from: w("jumbos", "eine", 1), el: (t, d) => <>{s3("pan", t, d)}<Hud><Tag o={fo(t, 0.05, d, 0.2)} title="PAN AM 1736 · AUS LOS ANGELES" sub="Boeing 747" color="#8fb8ff" /></Hud></> },
  { id: "both", from: w("jumbos", "An"), el: (t, d) => <>{s3("both", t, d)}<Hud><Tag o={fo(t, 0.3, d + 0.3, 0.3)} title="AN BORD BEIDER JUMBOS" sub="644 Menschen" right /></Hud></> },
  { id: "airport", from: w("airport", "Los"), xf: 0.35, el: (t, d) => <>{s3("airport", t, d)}<Hud><Tag o={fo(t, 0.5, d, 0.3)} title="FLUGHAFEN LOS RODEOS" sub="eine einzige Startbahn" /></Hud></> },
  { id: "towerExt", from: w("airport", "Und"), el: (t, d) => <>{s3("towerExt", t, d)}<Hud><Stamp t={t - 0.45} s="KEIN BODENRADAR" /></Hud></> },
  { id: "apron", from: w("full", "Bald"), el: (t, d) => { const c = at("full", "muss") - w("full", "Bald"); return <>{s3("apron", t, d, c)}<Hud><Tag o={fo(t, 0.9, c, 0.25)} title="ROLLWEG" sub="blockiert" color="#ff6a5a" /><Tag o={fo(t, c + 0.1, d + 0.3, 0.3)} title="EINZIGER AUSWEG" sub="über die Startbahn" /></Hud></>; } },
  { id: "fogRoll", from: w("fog", "Und"), el: (t, d) => s3("fogRoll", t, d) },
  { id: "taxiK", from: w("taxi", "Die"), el: (t, d) => <>{s3("taxiK", t, d)}<Hud><Tag o={fo(t, 0.2, d, 0.25)} title="KLM 4805" sub="rollt bis ans Ende" color="#8ccbf0" /></Hud></> },
  { id: "turnK", from: at("taxi", "und") - 0.05, el: (t, d) => s3("turnK", t, d) },
  { id: "taxiP", from: w("taxi", "Die", 1), xf: 0.3, el: (t, d) => { const c = at("taxi", "Doch") - w("taxi", "Die", 1); return <>{s3("taxiP", t, d)}<Hud><Tag o={fo(t, 0.3, c, 0.3)} title="PAN AM 1736" sub="soll Ausfahrt 3 nehmen" color="#3ee08a" /><Tag o={fo(t, c + 0.1, d + 0.3, 0.25)} title="PAN AM 1736" sub="Ausfahrt 3 verpasst" color="#ff6a5a" /></Hud></>; } },
  { id: "blindTower", from: w("blind", "Der"), el: (t, d) => s3("blindTower", t, d) },
  { id: "blindPlanes", from: w("blind", "Die"), el: (t, d) => s3("blindPlanes", t, d) },
  { id: "ctlRoute", from: w("route", "Der"), el: (t, d) => { const c = at("route", "Eine") - w("route", "Der"); return <>{s3("ctlRoute", t, d)}<Hud><Tag o={fo(t, 0.3, c, 0.3)} title="LOTSE → KLM" sub="Flugroute nach dem Start" color="#6fd3ff" right /><Stamp t={t - c - 0.35} s="KEINE STARTFREIGABE" /></Hud></>; } },
  { id: "levers", from: w("route", "Trotzdem"), el: (t, d) => <>{s3("levers", t, d)}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="COCKPIT DER KLM" sub="Schub, Bremsen los" color="#8ccbf0" /></Hud></> },
  { id: "fo", from: w("route", "Der", 1), el: (t, d) => { const c = at("route", "Wir") - w("route", "Der", 1); return <>{s3("fo", t, d, c)}<Hud><Tag o={fo(t, 0.2, d, 0.3)} title="COPILOT · KLM" color="#8ccbf0" /></Hud></>; } },
  { id: "ctlOkay", from: w("okay", "Der"), el: (t, d) => { const c = at("okay", "Okay") - w("okay", "Der"); return <>{s3("ctlOkay", t, d, c)}<Hud><Tag o={fo(t, 0.2, d, 0.3)} title="LOTSE" color="#6fd3ff" right /></Hud></>; } },
  { id: "panRolls", from: w("okay", "Im"), el: (t, d) => { const c = at("okay", "Wir") - w("okay", "Im"); return <>{s3("panRolls", t, d, c)}<Hud><Tag o={fo(t, 0.2, d, 0.3)} title="PAN AM · NOCH AUF DER BAHN" color="#ffb547" /></Hud></>; } },
  { id: "squeal", from: w("squeal", "Zwei"), el: (t, d) => { const b = w("squeal", "Zwei"); return <SquealScene t={t} d={d} c={[at("squeal", "gleichzeitig") - b, at("squeal", "Pfeifen") - b, at("squeal", "einziges") - b, at("squeal", "Okay") - b]} />; } },
  { id: "speed", from: w("question", "Die"), el: (t, d) => s3("speed", t, d) },
  { id: "engineer", from: w("question", "Der"), el: (t, d) => { const c = at("question", "Ist") - w("question", "Der"); return <>{s3("engineer", t, d, c)}<Hud><Tag o={fo(t, 0.15, d, 0.3)} title="FLUGINGENIEUR · KLM" color="#8ccbf0" /></Hud></>; } },
  { id: "captain", from: w("question", "Der", 1), el: (t, d) => { const c = at("question", "Doch") - w("question", "Der", 1); return <>{s3("captain", t, d, c)}<Hud><Tag o={fo(t, 0.15, d, 0.3)} title="KAPITÄN · KLM" color="#8ccbf0" /></Hud></>; } },
  { id: "lights", from: w("lights", "In"), el: (t, d) => <>{s3("lights", t, d)}<Hud><Tag o={fo(t, 0.2, d, 0.3)} title="COCKPIT DER PAN AM" color="#8fb8ff" /></Hud></> },
  { id: "panTurn", from: w("lights", "Vollgas"), el: (t, d) => s3("panTurn", t, d) },
  { id: "rotate", from: w("lift", "Der"), el: (t, d) => s3("rotate", t, d) },
  { id: "liftoff", from: w("lift", "Die"), el: (t, d) => s3("liftoff", t, d) },
  { id: "black", from: BLACK, el: () => <AbsoluteFill style={{ background: "#000" }} /> },
  { id: "toll", from: segStart("toll") - 0.9, xf: 0.8, el: (t, d) => { const b = segStart("toll") - 0.9; return <TollScene t={t} d={d} c={[at("toll", "sterben") - b, at("toll", "61") - b, at("toll", "Pan") - b]} />; } },
  { id: "how", from: segStart("how") - 0.2, xf: 0.5, el: (t, d) => { const b = segStart("how") - 0.2; return <HowScene t={t} d={d} c={[at("how", "nicht") - b, at("how", "Sie") - b]} />; } },
  { id: "s1", from: w("s1", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s1", "Spur"); return <Clue1 t={t} d={d} c={[at("s1", "Strenge") - b, at("s1", "Druck") - b, at("s1", "Nebel") - b]} />; } },
  { id: "s2", from: w("s2", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s2", "Spur"); return <Clue2 t={t} d={d} c={[at("s2", "Worte") - b, at("s2", "Für") - b, at("s2", "Wir") - b, at("s2", "Für", 1) - b, at("s2", "Wir", 1) - b]} />; } },
  { id: "s3", from: w("s3", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s3", "Spur"); return <Clue3 t={t} d={d} c={[at("s3", "Zwei") - b, at("s3", "zur") - b, at("s3", "löschten") - b]} />; } },
  { id: "clue4a", from: w("s4", "Spur"), xf: 0.5, el: (t, d) => <>{s3("clue4a", t, d, 99)}<Hud><div style={{ position: "absolute", left: 130, top: 190, fontFamily: FONT, color: "#fff", opacity: fo(t, 0.2, d - 0.6, 0.5), textShadow: "0 2px 16px rgba(0,0,0,0.9)" }}><div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: "0.3em", color: "#ffb547", fontWeight: 700 }}>SPUR 4</div><div style={{ width: 90, height: 3, background: "#ffb547", margin: "10px 0 6px" }} /><div style={{ fontSize: 56, fontWeight: 300 }}>Die Frage</div></div></Hud></> },
  { id: "clue4b", from: w("s4", "Der", 1), el: (t, d) => s3("clue4b", t, d, at("s4", "Doch") - w("s4", "Der", 1)) },
  { id: "clue4c", from: at("s4", "Und") - 0.12, el: (t, d) => s3("clue4c", t, d) },
  { id: "modern", from: w("since", "Seitdem"), xf: 0.7, el: (t, d) => { const b = w("since", "Seitdem"); return <>{s3("modern", t, d)}<Hud><PhraseCard t={t} c={[at("since", "Take-off") - b, at("since", "nur") - b]} /></Hud></>; } },
  { id: "crewNow", from: w("since", "Und"), xf: 0.3, el: (t, d) => { const c = at("since", "Laut") - w("since", "Und"); return <>{s3("crewNow", t, d, c)}<Hud><Tag o={fo(t, 0.4, d, 0.4)} title="CREW RESOURCE MANAGEMENT" sub="Widerspruch gehört zum Training" color="#3ee08a" y={188} /></Hud></>; } },
  { id: "memorial", from: segStart("end") - 0.7, xf: 0.8, el: (t, d) => { const e = segEnd("end") - (segStart("end") - 0.7) + 0.5; return <>{s3("memorial", t, d)}<Hud><Tag o={fo(t, 1.0, e, 0.5)} title="GEDENKSTÄTTE · LA LAGUNA" sub="Die Treppe, die abbricht" color="#ffd0a0" /></Hud>{t > e && <Hud><EndCard t={t - e} /></Hud>}</>; } },
];
export const CUT_LIST = CUTS.map(({ id, from }) => ({ id, from }));
CUTS.forEach((c, i) => { if (i && c.from <= CUTS[i - 1].from + 0.05) throw new Error(`cut order ${c.id}`); });
/** caption cards: one phrase each (closing quotes count as punctuation), long phrases split near the middle before a small word */
const cards = (() => { const out: { text: string; start: number; end: number }[] = []; let cur: typeof WORDS = []; const add = (l: typeof WORDS) => { const len = l.map((x) => x.text).join(" ").length; if (len > 62 && l.length > 5) { let best = 0, bs = 1e9; for (let i = 3; i < l.length - 2; i++) { const left = l.slice(0, i).map((x) => x.text).join(" ").length, s = Math.abs(left - len / 2) - (/^(und|oder|wenn|in|im|auf|der|die|unter|von|ihrem)$/.test(l[i].text) ? 9 : 0); if (s < bs) { bs = s; best = i; } } add(l.slice(0, best)); add(l.slice(best)); } else out.push({ text: l.map((x) => x.text).join(" "), start: l[0].start, end: l[l.length - 1].end }); };
  WORDS.forEach((x, i) => { cur.push(x); const n = WORDS[i + 1]; if (!n || n.seg !== x.seg || (/[.!?:;][“"]?$/.test(x.text) && !/^\d+\.$/.test(x.text)) || (/,[“"]?$/.test(x.text) && cur.map((q) => q.text).join(" ").length > 26) || n.start - x.end > 0.7) { add(cur); cur = []; } }); return out; })();
export const CARDS = cards;
const Grain: React.FC<{ f: number; k: number }> = ({ f, k }) => (<svg width="1920" height="1080" style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "overlay", opacity: 0.13, transform: `scale(${k})`, transformOrigin: "0 0" }}><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 23} /><feColorMatrix type="saturate" values="0" /></filter><rect width="1920" height="1080" filter="url(#grain)" /></svg>);
export const Teneriffa: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps; let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1].from) i++;
  const c = CUTS[i], p = CUTS[i - 1], end = (j: number) => (j < CUTS.length - 1 ? CUTS[j + 1].from : TOTAL_SEC), lt = t - c.from, k = c.xf && p && lt < c.xf ? lt / c.xf : 1, card = cards.find((q) => t >= q.start - 0.03 && t < q.end + 0.06), out = interpolate(t, [TOTAL_SEC - 0.7, TOTAL_SEC - 0.05], [0, 1], cl);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {k < 1 && p && p.id !== "black" && p.id !== "flash" && <AbsoluteFill>{p.el(t - p.from, end(i - 1) - p.from)}</AbsoluteFill>}
      <AbsoluteFill style={{ opacity: k }}>{c.el(lt, end(i) - c.from)}</AbsoluteFill>
      <Grain f={f} k={width / 1920} />
      <AbsoluteFill style={{ width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 78% 72% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: BAR, background: "#000" }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: BAR, background: "#000" }} />
        {card && <div style={{ position: "absolute", left: 80, right: 80, top: 1080 - BAR, height: BAR, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: FONT, fontWeight: 650, fontSize: 42, lineHeight: 1.15, color: "#f2f4f7", opacity: Math.min(1, (t - card.start + 0.03) / 0.12) }}>{card.text}</div>}
        {out > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: out }} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
