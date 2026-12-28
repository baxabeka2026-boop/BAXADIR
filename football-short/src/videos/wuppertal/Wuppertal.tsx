// WUPPERTAL 1999 - long 16:9 film for "Die Sekunde davor": 2.39:1 picture band, captions in the lower bar, one cut list driven by the voice.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { at, segEnd, segStart, SegId, TOTAL_SEC, WORDS } from "./timeline";
import { Rail3D, Shot } from "./Rail3D";
import { Clue1, Clue3, CourtScene, EndCard, FONT, HowScene, MONO, TollScene } from "./Diagrams";
export { TOTAL_FRAMES as WUPPERTAL_FRAMES } from "./timeline";

const BAR = 138, cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, P = 0.08; // P = cut slightly before the word
type Cut = { id: string; from: number; xf?: number; el: (t: number, d: number) => React.ReactNode };
const Tag: React.FC<{ o: number; title: string; sub?: string; color?: string; right?: boolean; y?: number }> = ({ o, title, sub, color = "#ffb547", right, y = 210 }) => (
  <div style={{ position: "absolute", left: right ? undefined : 130, right: right ? 130 : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 12}px)`, textAlign: right ? "right" : "left", fontFamily: FONT, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,0.9)", background: "rgba(8,12,18,0.5)", padding: "12px 24px 14px", borderRadius: 8, [right ? "borderRight" : "borderLeft"]: `5px solid ${color}` }}>
    <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: "0.16em", color, fontWeight: 800 }}>{title}</div>{sub && <div style={{ fontSize: 46, fontWeight: 750, marginTop: 4 }}>{sub}</div>}
  </div>
);
const Hud: React.FC<{ children: React.ReactNode }> = ({ children }) => { const { width } = useVideoConfig(); return <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>{children}</div>; };
const fo = (t: number, a: number, b: number, i = 0.4) => interpolate(t, [a, a + i, b - i, b], [0, 1, 1, 0], cl);
const s3 = (shot: Shot, t: number, d: number, cue?: number) => <Rail3D shot={shot} t={t} d={d} cue={cue} />;
const Stamp: React.FC<{ t: number; s: string; y?: number; c?: string }> = ({ t, s, y = 700, c = "#ff4a3d" }) => { const k = interpolate(t, [0, 0.16], [0, 1], cl); return k <= 0 ? null : <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center" }}><div style={{ transform: `rotate(-3deg) scale(${1.5 - 0.5 * k})`, opacity: k, border: `6px solid ${c}`, borderRadius: 10, padding: "8px 34px", fontFamily: FONT, fontWeight: 900, fontSize: 62, letterSpacing: "0.06em", color: c, background: "rgba(8,6,8,0.62)" }}>{s}</div></div>; };
const w = (s: SegId, x: string, n = 0) => at(s, x, n) - P;

const Clue: React.FC<{ n: string; s: string; o: number }> = ({ n, s, o }) => <div style={{ position: "absolute", left: 130, top: 182, fontFamily: FONT, color: "#fff", opacity: o, textShadow: "0 2px 16px rgba(0,0,0,0.95)" }}><div style={{ position: "absolute", left: -130, top: -44, width: 900, height: 330, background: "radial-gradient(ellipse 100% 100% at 0% 0%, rgba(4,8,16,0.88), rgba(4,8,16,0.62) 45%, rgba(4,8,16,0) 100%)" }} /><div style={{ position: "relative", fontFamily: MONO, fontSize: 22, letterSpacing: "0.3em", color: "#ffb547", fontWeight: 700 }}>{n}</div><div style={{ position: "relative", width: 90, height: 3, background: "#ffb547", margin: "10px 0 6px" }} /><div style={{ position: "relative", fontSize: 56, fontWeight: 400 }}>{s}</div></div>;
const HIT = segEnd("hook") + 0.12, WATER = at("crash", "In") - 0.35, TIEFE = WORDS.filter((x) => x.seg === "crash" && x.text.startsWith("Tiefe"))[0].end + 0.12, BLACK = segEnd("crash") + 0.75;
const CUTS: Cut[] = [
  { id: "hookClaw", from: 0, el: (t, d) => <>{s3("hookClaw", t, d)}<Hud><Tag o={fo(t, at("hook", "Rund") - 0.05, d, 0.25)} title="KRALLE AUS STAHL" sub="rund 100 kg" right /></Hud></> },
  { id: "hookNight", from: w("hook", "In"), el: (t, d) => s3("hookNight", t, d) },
  { id: "hookHang", from: w("hook", "Doch"), el: (t, d) => s3("hookHang", t, d, at("hook", "bleibt") - w("hook", "Doch")) },
  { id: "hookRush", from: w("hook", "Und"), el: (t, d) => { const n = Math.max(0, Math.ceil(3 * (1 - t / d))); return <>{s3("hookRush", t, d)}<Hud><div style={{ position: "absolute", left: 130, top: 190, fontFamily: MONO, color: "#fff", opacity: interpolate(t, [0.05, 0.3], [0, 1], cl), textShadow: "0 2px 18px rgba(0,0,0,0.9)" }}><div style={{ display: "inline-block", fontSize: 28, letterSpacing: "0.26em", color: "#fff", background: "#d5281e", padding: "4px 8px 4px 18px", borderRadius: 6, fontWeight: 800, textShadow: "none" }}>NOCH</div><div style={{ fontSize: 118, fontWeight: 800, lineHeight: 1 }}>00:{String(n).padStart(2, "0")}</div></div></Hud></>; } },
  { id: "flash", from: HIT, el: (t) => <AbsoluteFill style={{ background: "#fff", opacity: interpolate(t, [0, 0.45], [1, 0], cl) }} /> },
  { id: "title", from: segStart("title") - 0.45, xf: 0.7, el: (t, d) => <>{s3("title", t, d)}<Hud><div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: fo(t, 0.4, d + 0.2, 0.7) }}><div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: "0.5em", color: "#ffe2b5", marginBottom: 16, textShadow: "0 2px 12px rgba(0,0,0,0.9)" }}>DIE SEKUNDE DAVOR</div><div style={{ fontSize: 156, fontWeight: 900, letterSpacing: "0.08em", textShadow: "0 6px 40px rgba(0,0,0,0.75)" }}>WUPPERTAL</div><div style={{ fontFamily: MONO, fontSize: 34, fontWeight: 700, letterSpacing: "0.5em", marginTop: 12, textShadow: "0 2px 10px rgba(0,0,0,1), 0 0 34px rgba(0,0,0,0.9)" }}>12 · APRIL · 1999</div></div></Hud></> },
  { id: "titleB", from: w("title", "Das"), el: (t, d) => s3("titleB", t, d) },
  { id: "old1901", from: segStart("history") - 0.25, xf: 0.4, el: (t, d) => <>{s3("old1901", t, d)}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="SEIT" sub="1901" /></Hud></> },
  { id: "hangs", from: w("history", "Die"), el: (t, d) => <>{s3("hangs", t, d)}<Hud><Tag o={fo(t, at("history", "einer") - w("history", "Die"), d + 0.3, 0.25)} title="SCHWEBEBAHN" sub="Räder oben, eine Schiene" right /></Hud></> },
  { id: "riverUp", from: w("history", "über"), el: (t, d) => s3("riverUp", t, d) },
  { id: "elephant", from: w("history", "1950"), xf: 0.25, el: (t, d) => <>{s3("elephant", t, d, at("history", "springt") - w("history", "1950") + 0.45)}<Hud><Tag o={fo(t, 0.15, d, 0.25)} title="JULI" sub="1950" /></Hud></> },
  { id: "eleStand", from: w("history", "Er"), el: (t, d) => s3("eleStand", t, d) },
  { id: "glide", from: w("history", "In"), xf: 0.35, el: (t, d) => <>{s3("glide", t, d)}<Hud><Tag o={fo(t, at("history", "stirbt") - w("history", "In") - 0.1, d, 0.3)} title="FAST 100 JAHRE" sub="0 getötete Fahrgäste" color="#3ee08a" /></Hud></> },
  { id: "rust", from: w("work", "Doch"), el: (t, d) => s3("rust", t, d) },
  { id: "renew", from: w("work", "Stück"), el: (t, d) => <>{s3("renew", t, d)}<Hud><Tag o={fo(t, 0.5, d, 0.3)} title="ERNEUERUNG DES GERÜSTS" sub="Wochenende, 10./11. April" /></Hud></> },
  { id: "aux", from: w("work", "Während"), el: (t, d) => <>{s3("aux", t, d)}<Hud><Tag o={fo(t, at("work", "Hilfskonstruktionen") - w("work", "Während") - 0.1, d, 0.3)} title="HILFSKONSTRUKTION" sub="hält das Gerüst" /></Hud></> },
  { id: "clawInfo", from: w("work", "Dafür"), el: (t, d) => <>{s3("clawInfo", t, d)}<Hud><Tag o={fo(t, at("work", "Krallen") - w("work", "Dafür") - 0.05, d, 0.3)} title="KRALLE" sub="sitzt direkt an der Schiene" right /></Hud></> },
  { id: "nightWide", from: segStart("night") - 0.3, xf: 0.5, el: (t, d) => <>{s3("nightWide", t, d)}<Hud><Tag o={fo(t, 0.4, d, 0.3)} title="MONTAG" sub="12. April 1999" /></Hud></> },
  { id: "crew", from: w("night", "Die"), el: (t, d) => <>{s3("crew", t, d)}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="ENDE DER NACHTSCHICHT" color="#ff8a5a" right /></Hud></> },
  { id: "removing", from: w("night", "Bevor"), el: (t, d) => s3("removing", t, d) },
  { id: "oneLeft", from: w("night", "Eine"), el: (t, d) => s3("oneLeft", t, d) },
  { id: "gap26", from: w("night", "Sie"), el: (t, d) => <>{s3("gap26", t, d, at("night", "26") - w("night", "Sie"))}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="IM WEG DER RÄDER" color="#ff6a5a" right y={190} /></Hud></> },
  { id: "release", from: w("night", "Trotzdem"), el: (t, d) => { const c = at("night", "freigegeben") - w("night", "Trotzdem"); return <>{s3("release", t, d, c)}<Hud><Stamp t={t - c} s="STRECKE FREI" c="#3ee08a" /></Hud></>; } },
  { id: "station", from: segStart("ride") - 0.3, xf: 0.5, el: (t, d) => <>{s3("station", t, d)}<Hud><Tag o={fo(t, 0.35, d, 0.3)} title="GEGEN" sub="5:45 Uhr" /></Hud></> },
  { id: "dark", from: w("ride", "Es"), el: (t, d) => s3("dark", t, d) },
  { id: "approach", from: w("ride", "Nahe"), el: (t, d) => <>{s3("approach", t, d)}<Hud><Tag o={fo(t, 0.5, d, 0.3)} title="NAHE ROBERT-DAUM-PLATZ" sub="Der erste Zug des Tages" /></Hud></> },
  { id: "inside", from: w("ride", "An"), el: (t, d) => s3("inside", t, d) },
  { id: "cab", from: w("ride", "Vor"), el: (t, d) => s3("cab", t, d) },
  { id: "clawNear", from: w("ride", "hängt"), el: (t, d) => s3("clawNear", t, d) },
  { id: "impact", from: w("crash", "Der") + 0.02, el: (t, d) => s3("impact", t, d) },
  { id: "tilt", from: w("crash", "Der", 1), el: (t, d) => s3("tilt", t, d) },
  { id: "fall", from: at("crash", "und") - 0.05, el: (t, d) => s3("fall", t, d) },
  { id: "black1", from: TIEFE, el: () => <AbsoluteFill style={{ background: "#000" }} /> },
  { id: "ripples", from: WATER, el: (t, d) => <>{s3("ripples", t, d)}<AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [0, 0.45, d - 0.6, d], [1, 0, 0, 1], cl) }} /></> },
  { id: "black", from: BLACK, el: () => <AbsoluteFill style={{ background: "#000" }} /> },
  { id: "toll", from: segStart("toll") - 0.9, el: (t, d) => { const b = segStart("toll") - 0.9; return <><TollScene t={t} d={d} c={[at("toll", "sterben") - b, at("toll", "47") - b]} /><AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [0, 0.8], [1, 0], cl) }} /></>; } },
  { id: "rescue", from: w("toll", "Der"), xf: 0.4, el: (t, d) => <>{s3("rescue", t, d)}<Hud><Tag o={fo(t, 0.5, d, 0.3)} title="DER FAHRER" sub="selbst verletzt, hilft sofort" color="#8fb8ff" right /></Hud></> },
  { id: "how", from: segStart("how") - 0.2, xf: 0.5, el: (t, d) => { const b = segStart("how") - 0.2; return <HowScene t={t} d={d} c={[at("how", "nicht") - b, at("how", "Sie") - b]} />; } },
  { id: "s1", from: w("s1", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s1", "Spur"); return <Clue1 t={t} d={d} c={[at("s1", "Die") - b, at("s1", "großem") - b]} />; } },
  { id: "clue2", from: w("s2", "Spur"), xf: 0.35, el: (t, d) => <>{s3("clue2", t, d, at("s2", "Wer") - w("s2", "Spur"))}<Hud><Clue n="SPUR 2" s="Die Aufgabe" o={fo(t, 0.2, at("s2", "Wer") - w("s2", "Spur") + 0.1, 0.4)} /></Hud></> },
  { id: "s3", from: w("s3", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s3", "Spur"); return <Clue3 t={t} d={d} c={[at("s3", "Aufsicht") - b, at("s3", "Strecke") - 0.1 - b]} />; } },
  { id: "clue3b", from: w("s3", "Die", 1), el: (t, d) => s3("clue3b", t, d) },
  { id: "xray", from: w("s4", "Spur"), xf: 0.35, el: (t, d) => { const c = at("s4", "Er") - w("s4", "Spur"), q = at("s4", "Er", 1) - w("s4", "Spur"); return <>{s3("xray", t, d, q)}<Hud><Clue n="SPUR 4" s="Der erste Zug" o={fo(t, 0.2, d, 0.4)} /><Stamp t={t - c - 0.5} s="KEIN TESTZUG" y={770} /></Hud></>; } },
  { id: "court1", from: segStart("court") - 0.2, xf: 0.4, el: (t, d) => { const b = segStart("court") - 0.2; return <CourtScene part={1} t={t} d={d} c={[at("court", "verurteilt") - b, at("court", "Vier") - b, at("court", "freigesprochen") - b]} />; } },
  { id: "court2", from: w("court", "Doch"), xf: 0.3, el: (t, d) => <CourtScene part={2} t={t} d={d} c={[at("court", "hebt") - w("court", "Doch") + 0.1]} /> },
  { id: "duty", from: w("court", "Wer"), xf: 0.3, el: (t, d) => <>{s3("duty", t, d)}<Hud><Tag o={fo(t, 0.4, d, 0.35)} y={800} title="BGH · 4 StR 289/01" sub="Gemeinsame Gefahr, gemeinsame Pflicht" /></Hud></> },
  { id: "court3", from: w("court", "Am"), xf: 0.3, el: (t, d) => { const b = w("court", "Am"); return <CourtScene part={3} t={t} d={d} c={[at("court", "einer") - b, at("court", "vier", 1) - b]} />; } },
  { id: "back", from: segStart("since") - 0.35, xf: 0.6, el: (t, d) => <>{s3("back", t, d)}<Hud><Tag o={fo(t, 0.6, d, 0.3)} title="AB 8. JUNI 1999" sub="wieder in Betrieb" color="#3ee08a" /></Hud></> },
  { id: "today", from: w("since", "Und"), xf: 0.3, el: (t, d) => <>{s3("today", t, d)}<Hud><Tag o={fo(t, 0.35, d, 0.3)} title="HEUTE" color="#8ccbf0" /></Hud></> },
  { id: "end1", from: segStart("end") - 0.35, xf: 0.5, el: (t, d) => s3("end1", t, d) },
  { id: "end2", from: w("end", "Und"), xf: 0.4, el: (t, d) => s3("end2", t, d) },
  { id: "memorial", from: segEnd("end") + 0.35, xf: 0.7, el: (t, d) => <>{s3("memorial", t, d)}{t > 0.7 && <Hud><EndCard t={t - 0.7} /></Hud>}</> },
];
export const CUT_LIST = CUTS.map(({ id, from }) => ({ id, from }));
CUTS.forEach((c, i) => { if (i && c.from <= CUTS[i - 1].from + 0.05) throw new Error(`cut order ${c.id}`); });
/** caption cards: one phrase each (closing quotes count as punctuation), long phrases split near the middle before a small word */
const cards = (() => { const out: { text: string; start: number; end: number }[] = []; let cur: typeof WORDS = []; const add = (l: typeof WORDS) => { const len = l.map((x) => x.text).join(" ").length; if (len > 70 && l.length > 5) { let best = 0, bs = 1e9; for (let i = 3; i < l.length - 2; i++) { const left = l.slice(0, i).map((x) => x.text).join(" ").length, s = Math.abs(left - len / 2) - (/^(und|oder|wenn|in|im|auf|der|die|unter|von|ihrem)$/.test(l[i].text) ? 9 : 0); if (s < bs) { bs = s; best = i; } } add(l.slice(0, best)); add(l.slice(best)); } else out.push({ text: l.map((x) => x.text).join(" "), start: l[0].start, end: l[l.length - 1].end }); };
  WORDS.forEach((x, i) => { cur.push(x); const n = WORDS[i + 1]; if (!n || n.seg !== x.seg || (/[.!?:;][“"]?$/.test(x.text) && !/^\d{1,2}\.$/.test(x.text)) || (/,[“"]?$/.test(x.text) && cur.map((q) => q.text).join(" ").length > 26) || n.start - x.end > 0.7) { add(cur); cur = []; } }); return out; })();
export const CARDS = cards;
/** film grain: one noise tile, moved every frame (an SVG turbulence filter costs far more per frame) */
let GN = ""; const grainUrl = () => { if (GN || typeof document === "undefined") return GN; const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!, im = x.createImageData(512, 512); let q = 1999; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 512 * 512; i++) { const v = 128 + (r() + r() + r() - 1.5) * 118; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return (GN = c.toDataURL("image/png")); };
const Grain: React.FC<{ f: number; k: number }> = ({ f, k }) => <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: "0 0", backgroundImage: `url(${grainUrl()})`, backgroundPosition: `${(f * 197) % 512}px ${(f * 331) % 512}px`, mixBlendMode: "overlay", opacity: 0.12 }} />;
export const Wuppertal: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps; let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1].from) i++;
  const c = CUTS[i], p = CUTS[i - 1], end = (j: number) => (j < CUTS.length - 1 ? CUTS[j + 1].from : TOTAL_SEC), lt = t - c.from, k = c.xf && p && lt < c.xf ? lt / c.xf : 1, card = cards.find((q) => t >= q.start - 0.03 && t < q.end + 0.06), out = interpolate(t, [TOTAL_SEC - 0.7, TOTAL_SEC - 0.05], [0, 1], cl);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {k < 1 && p && !p.id.startsWith("black") && p.id !== "flash" && <AbsoluteFill>{p.el(t - p.from, end(i - 1) - p.from)}</AbsoluteFill>}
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
