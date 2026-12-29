// KAPRUN 2000 - long 16:9 film for "Die Sekunde davor": 2.39:1 picture band, captions in the lower bar, one cut list driven by the voice. Real photos follow the matching 3D shots.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { at, segEnd, segStart, SegId, TOTAL_SEC, WORDS } from "./timeline";
import { Scene3D, Shot } from "./Scene3D";
import { Compare, PhotoCard, PhotoFull } from "./Photo";
import { ChimneyScene, CourtScene, EndCard, FONT, LineScene, Missing, MONO, RopeScene, SinceScene, TollScene, TwoScene, WordScene } from "./Diagrams";
export { TOTAL_FRAMES as KAPRUN_FRAMES } from "./timeline";

const BAR = 138, cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, P = 0.08, AMB = "#ffb547", RED = "#ff5a4a", BLU = "#8ccbf0", GRN = "#3ee08a";
type Cut = { id: string; from: number; xf?: number; el: (t: number, d: number) => React.ReactNode };
const Tag: React.FC<{ o: number; title: string; sub?: string; color?: string; right?: boolean; y?: number }> = ({ o, title, sub, color = AMB, right, y = 190 }) => (
  <div style={{ position: "absolute", left: right ? undefined : 130, right: right ? 130 : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 12}px)`, textAlign: right ? "right" : "left", fontFamily: FONT, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,0.9)", background: "rgba(8,12,18,0.55)", padding: "12px 24px 14px", borderRadius: 8, [right ? "borderRight" : "borderLeft"]: `5px solid ${color}` }}>
    <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: "0.16em", color, fontWeight: 800 }}>{title}</div>{sub && <div style={{ fontSize: 46, fontWeight: 750, marginTop: 4 }}>{sub}</div>}
  </div>
);
const Hud: React.FC<{ children: React.ReactNode }> = ({ children }) => { const { width } = useVideoConfig(); return <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>{children}</div>; };
const fo = (t: number, a: number, b: number, i = 0.35) => interpolate(t, [a, a + i, Math.max(b - i, a + i + 0.01), Math.max(b, a + i + 0.02)], [0, 1, 1, 0], cl);
const s3 = (shot: Shot, t: number, d: number, cue?: number) => <Scene3D shot={shot} t={t} d={d} cue={cue} />;
const Stamp: React.FC<{ t: number; s: string; y?: number; x?: number; c?: string; z?: number }> = ({ t, s, y = 720, x = 0, c = "#ff4a3d", z = 62 }) => { const k = interpolate(t, [0, 0.16], [0, 1], cl); return k <= 0 ? null : <div style={{ position: "absolute", left: 2 * Math.max(0, x), right: 2 * Math.max(0, -x), top: y, display: "flex", justifyContent: "center" }}><div style={{ transform: `rotate(-3deg) scale(${1.5 - 0.5 * k})`, opacity: k, border: `6px solid ${c}`, borderRadius: 10, padding: "8px 34px", fontFamily: FONT, fontWeight: 900, fontSize: z, letterSpacing: "0.06em", color: c, background: "rgba(8,6,8,0.7)" }}>{s}</div></div>; };
const Clue: React.FC<{ n: string; s: string; o: number }> = ({ n, s, o }) => <div style={{ position: "absolute", left: 130, top: 182, fontFamily: FONT, color: "#fff", opacity: o, textShadow: "0 2px 16px rgba(0,0,0,0.95)" }}><div style={{ position: "absolute", left: -130, top: -44, width: 900, height: 330, background: "radial-gradient(ellipse 100% 100% at 0% 0%, rgba(4,8,16,0.88), rgba(4,8,16,0.62) 45%, rgba(4,8,16,0) 100%)" }} /><div style={{ position: "relative", fontFamily: MONO, fontSize: 22, letterSpacing: "0.3em", color: AMB, fontWeight: 700 }}>{n}</div><div style={{ position: "relative", width: 90, height: 3, background: AMB, margin: "10px 0 6px" }} /><div style={{ position: "relative", fontSize: 56, fontWeight: 400 }}>{s}</div></div>;
const Clock: React.FC<{ o: number; s: string; label?: string }> = ({ o, s, label = "11. NOVEMBER 2000" }) => <div style={{ position: "absolute", left: 130, top: 176, opacity: o, fontFamily: MONO, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,0.9)", background: "rgba(8,12,18,0.55)", borderLeft: `5px solid ${AMB}`, borderRadius: 8, padding: "12px 26px 6px" }}><div style={{ fontSize: 24, letterSpacing: "0.22em", color: AMB, fontWeight: 700 }}>{label}</div><div style={{ fontSize: 104, fontWeight: 800, lineHeight: 1.05 }}>{s}<span style={{ fontSize: 40, marginLeft: 16 }}>Uhr</span></div></div>;
const w = (s: SegId, x: string, n = 0) => at(s, x, n) - P, black = (t: number, d: number, a: number, b: number) => <AbsoluteFill style={{ background: "#000", opacity: interpolate(t, [0, Math.max(a, 0.001), d - Math.max(b, 0.001), d], [a ? 1 : 0, 0, 0, b ? 1 : 0], cl) }} />;
const Black = () => <AbsoluteFill style={{ background: "#000" }} />;

const CUTS: Cut[] = [
  // ---------------------------------------------------------------- hook
  { id: "hookHome", from: 0, el: (t, d) => <>{s3("hookHome", t, d)}<Hud><Tag o={fo(t, at("hook", "Gerät") - 0.1, d, 0.25)} title="HEIZLÜFTER" sub="für die Wohnung" right /></Hud></> },
  { id: "hookCab", from: w("hook", "Für"), el: (t, d) => <>{s3("hookCab", t, d)}<Hud><Stamp t={t - (at("hook", "nicht") - w("hook", "Für"))} s="NICHT FÜR FAHRZEUGE" y={200} /></Hud></> },
  { id: "hookPhoto", from: w("hook", "in"), el: (t, d) => <Hud><PhotoFull id="bahn" t={t} d={d} z0={1.06} z1={1.22} ox={0.32} oy={0.62} /></Hud> },
  { id: "hookHole", from: w("hook", "155"), el: (t, d) => <>{s3("hookHole", t, d)}<Hud><div style={{ position: "absolute", left: 130, top: 176, opacity: fo(t, 0.05, d, 0.15), fontFamily: FONT, color: "#fff", textShadow: "0 4px 30px rgba(0,0,0,0.95)" }}><span style={{ fontSize: 170, fontWeight: 900 }}>155</span><span style={{ fontSize: 44, fontWeight: 800, letterSpacing: "0.2em", color: "#ff8a80", marginLeft: 24 }}>TOTE</span></div></Hud></> },
  { id: "hookTwelve", from: w("hook", "Nur"), el: (t, d) => <>{s3("hookTwelve", t, d)}<Hud><Tag o={fo(t, 0.1, at("hook", "Weil") - w("hook", "Nur") + 0.5, 0.25)} title="ZWÖLF" sub="entkommen" /></Hud></> },
  { id: "black0", from: segEnd("hook") + 0.12, el: Black },
  { id: "title", from: segStart("title") - 0.35, xf: 0.5, el: (t, d) => <>{s3("title", t, d)}<Hud><div style={{ position: "absolute", left: 0, right: 0, top: 326, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: fo(t, 0.3, d, 0.6) }}><div style={{ fontFamily: MONO, fontSize: 27, fontWeight: 800, letterSpacing: "0.5em", marginRight: "-0.5em", color: "#fff", marginBottom: 12, textShadow: "0 0 6px rgba(0,0,0,1), 0 0 22px rgba(0,0,0,1), 0 0 40px rgba(0,0,0,0.9)" }}>DIE SEKUNDE DAVOR</div><div style={{ fontSize: 178, fontWeight: 900, letterSpacing: "0.1em", marginRight: "-0.1em", lineHeight: 1.1, textShadow: "0 6px 40px rgba(0,0,0,0.75)" }}>KAPRUN</div><div style={{ fontFamily: MONO, fontSize: 34, fontWeight: 700, letterSpacing: "0.4em", marginTop: 8, textShadow: "0 2px 10px rgba(0,0,0,1), 0 0 34px rgba(0,0,0,0.9)" }}>11 · NOVEMBER · 2000</div></div></Hud></> },
  { id: "blumenPhoto", from: w("title", "Die"), xf: 0.35, el: (t, d) => <Hud><PhotoFull id="blumen" t={t} d={d} z0={1.02} z1={1.24} ox={0.55} oy={0.8} flash={false} /><Tag o={fo(t, 0.25, d, 0.2)} title="KAPRUN" sub="nach dem Unglück" right /></Hud> },
  // ---------------------------------------------------------------- the mountain and the line
  { id: "glacier", from: segStart("glacier") - 0.3, xf: 0.5, el: (t, d) => s3("glacier", t, d) },
  { id: "hornPhoto", from: w("glacier", "liegt"), el: (t, d) => <Hud><PhotoFull id="horn" t={t} d={d} z0={1.03} z1={1.2} ox={0.36} oy={0.55} /><Tag o={fo(t, at("glacier", "Kitzsteinhorn") - w("glacier", "liegt") - 0.05, d, 0.25)} title="3.203 METER" sub="Kitzsteinhorn" color={BLU} right /></Hud> },
  { id: "herbstPhoto", from: w("glacier", "Hier"), xf: 0.25, el: (t, d) => <Hud><PhotoFull id="herbst" t={t} d={d} z0={1.05} z1={1.24} ox={0.55} oy={0.62} flash={false} /><Tag o={fo(t, at("glacier", "wenn") - w("glacier", "Hier"), d, 0.25)} title="SEPTEMBER 2014" sub="oben Schnee, unten Herbst" color={BLU} right /></Hud> },
  { id: "through", from: w("glacier", "Und"), xf: 0.4, el: (t, d) => s3("through", t, d, at("glacier", "Er") - w("glacier", "Und")) },
  { id: "bahn", from: w("bahn", "Seit"), xf: 0.4, el: (t, d) => <>{s3("bahn", t, d)}<Hud><Tag o={fo(t, 0.25, d, 0.25)} title="SEIT" sub="1974" /></Hud></> },
  { id: "compare", from: w("bahn", "eine"), el: (t, d) => <Hud><Compare t={t} d={d} c={at("bahn", "die") - w("bahn", "eine") - 0.05} /></Hud> },
  { id: "cable", from: w("bahn", "Zwei"), xf: 0.3, el: (t, d) => <>{s3("cable", t, d)}<Hud><Tag o={fo(t, at("bahn", "Stahlseil") - w("bahn", "Zwei") - 0.1, d, 0.3)} title="STAHLSEIL" sub="5 cm dick" right /></Hud></> },
  { id: "winch", from: w("bahn", "Einen"), el: (t, d) => <>{s3("winch", t, d)}<Hud><Tag o={fo(t, at("bahn", "Winde") - w("bahn", "Einen") - 0.1, d, 0.3)} title="WINDE" sub="in der Bergstation" /></Hud></> },
  { id: "bridge", from: w("line", "Fast"), xf: 0.35, el: (t, d) => <>{s3("bridge", t, d)}<Hud><Tag o={fo(t, 0.3, d, 0.25)} title="STRECKE" sub="3,9 km" /></Hud></> },
  { id: "lineMap", from: w("line", "Mehr"), xf: 0.3, el: (t, d) => { const b = w("line", "Mehr"); return <LineScene t={t} d={d} c={[at("line", "drei") - b, at("line", "steil") - b]} />; } },
  { id: "tube", from: w("line", "Ohne"), xf: 0.3, el: (t, d) => <>{s3("tube", t, d)}<Hud><Tag o={fo(t, 0.15, d, 0.25)} title="OHNE" sub="Notbeleuchtung" color={RED} /><Tag o={fo(t, at("line", "Ohne", 1) - w("line", "Ohne"), d, 0.25)} title="OHNE" sub="Entlüftung" color={RED} right /></Hud></> },
  { id: "oldCar", from: w("cars", "In"), xf: 0.3, el: (t, d) => <Hud><PhotoFull id="altwagen" t={t} d={d} z0={1.03} z1={1.16} ox={0.42} oy={0.52} /><Tag o={fo(t, 0.25, d, 0.2)} title="DER ALTE ZUG" sub="vor dem Umbau" right /></Hud> },
  { id: "newCars", from: w("cars", "neue"), el: (t, d) => <Hud><PhotoCard id="bergstation" t={t} d={d} title="Der Zug in der Bergstation" sub="aufgenommen vor dem Unglück" ox={0.45} oy={0.45} /></Hud> },
  { id: "cabNew", from: w("cars", "Führerstände"), xf: 0.3, el: (t, d) => { const q = at("cars", "kleine") - w("cars", "Führerstände"); return <>{s3("cabNew", t, d, q)}<Hud><Tag o={fo(t, q + 0.1, d, 0.3)} title="IM FÜHRERSTAND" sub="Heizlüfter" right /></Hud></>; } },
  // ---------------------------------------------------------------- the morning
  { id: "platform", from: segStart("board") - 0.3, xf: 0.5, el: (t, d) => <>{s3("platform", t, d)}<Hud><Clock o={fo(t, 0.35, d, 0.3)} s="8:57" label="SAMSTAG · 11. NOVEMBER 2000" /></Hud></> },
  { id: "talPhoto", from: w("board", "In"), el: (t, d) => <Hud><PhotoCard id="talstation" t={t} d={d} title="Die Talstation" sub="aufgenommen vor dem Unglück" ox={0.3} oy={0.4} /></Hud> },
  { id: "platform2", from: w("board", "und"), el: (t, d) => s3("platform", t + 3.2, d + 3.2) },
  { id: "boarding", from: w("board", "Väter"), el: (t, d) => <>{s3("boarding", t, d)}<Hud><Tag o={fo(t, at("board", "161") - w("board", "Väter"), d, 0.3)} title="AN BORD" sub="161 Fahrgäste + 1" right /></Hud></> },
  { id: "depart", from: w("board", "9"), xf: 0.25, el: (t, d) => <>{s3("depart", t, d)}<Hud><Clock o={fo(t, 0.1, d, 0.25)} s="9:02" /></Hud></> },
  { id: "ends", from: w("ends", "Der"), xf: 0.3, el: (t, d) => { const q = at("ends", "Am") - w("ends", "Der"); return <>{s3("ends", t, d, q)}<Hud><Tag o={fo(t, 0.5, q, 0.25)} title="OBEN" sub="Wagenbegleiter" color={BLU} right /><Tag o={fo(t, q + 0.5, d, 0.25)} title="UNTEN" sub="leer" color={RED} /></Hud></>; } },
  { id: "cabEmpty", from: w("ends", "Er"), el: (t, d) => s3("cabEmpty", t, d) },
  { id: "smoke20", from: w("smoke", "Schon"), xf: 0.25, el: (t, d) => <>{s3("smoke20", t, d)}<Hud><Tag o={fo(t, at("smoke", "20") - w("smoke", "Schon") - 0.1, d, 0.3)} title="NACH ETWA" sub="20 Metern: Rauch" color={RED} /></Hud></> },
  { id: "inSmoke", from: w("smoke", "Eine"), el: (t, d) => { const b = w("smoke", "Eine"); return <>{s3("inSmoke", t, d)}<Hud><Tag o={fo(t, 0.2, d, 0.3)} title="NOTBREMSE" sub="keine" color={RED} /><Tag o={fo(t, at("smoke", "Eine", 1) - b, d, 0.3)} title="SPRECHANLAGE" sub="keine" color={RED} right /></Hud></>; } },
  { id: "ahead", from: w("ahead", "Noch"), xf: 0.35, el: (t, d) => s3("ahead", t, d) },
  { id: "holePhoto", from: w("ahead", "Vor"), el: (t, d) => <Hud><PhotoFull id="bahn" t={t} d={d} z0={1.1} z1={1.75} ox={0.87} oy={0.14} mark={{ x: 0.871, y: 0.127, rx: 42, ry: 38, at: at("ahead", "schwarzes") - w("ahead", "Vor") }} /></Hud> },
  { id: "ahead2", from: w("ahead", "Hier"), xf: 0.3, el: (t, d) => s3("ahead", t + 3, d + 3) },
  { id: "swallow", from: w("ahead", "Das"), el: (t, d) => { const c = at("ahead", "Die") - w("ahead", "Das"); return <>{s3("swallow", t, d)}<Hud><div style={{ position: "absolute", left: 0, right: 0, top: 830, textAlign: "center", fontFamily: MONO, fontSize: 34, fontWeight: 800, letterSpacing: "0.5em", color: "#ffe2b5", textShadow: "0 2px 16px rgba(0,0,0,1)", opacity: fo(t, c, c + 2.4, 0.4) }}>DIE SEKUNDE DAVOR</div></Hud></>; } },
  { id: "black1", from: segEnd("ahead") + 0.25, el: Black },
  // ---------------------------------------------------------------- the fire
  { id: "fireStart", from: segStart("fire") - 0.25, xf: 0.4, el: (t, d) => s3("fireStart", t, d) },
  { id: "hose", from: w("fire", "Leitungen"), el: (t, d) => <>{s3("hose", t, d, at("fire", "Hydrauliköl") - w("fire", "Leitungen"))}<Hud><Tag o={fo(t, at("fire", "180") - w("fire", "Leitungen") - 0.1, d, 0.3)} title="HYDRAULIKÖL" sub="180 Liter" color={RED} right /></Hud></> },
  { id: "fireGrow", from: w("fire", "Das"), el: (t, d) => s3("fireGrow", t, d) },
  { id: "brake", from: w("fire", "Durch"), el: (t, d) => { const q = at("fire", "Sie") - w("fire", "Durch"); return <>{s3("brake", t, d, q)}<Hud><Tag o={fo(t, 0.3, q, 0.3)} title="ÖLDRUCK" sub="fällt" color={RED} /><Stamp t={t - q - 0.15} s="AUTOMATISCHE BREMSUNG" y={770} /></Hud></>; } },
  { id: "deep", from: w("fire", "Der"), xf: 0.3, el: (t, d) => <>{s3("deep", t, d)}<Hud><Tag o={fo(t, at("fire", "Rund") - w("fire", "Der") - 0.1, d, 0.3)} title="IM TUNNEL" sub="rund 600 m tief" color={RED} /></Hud></> },
  { id: "cabTop", from: segStart("call") - 0.2, xf: 0.35, el: (t, d) => <>{s3("cabTop", t, d)}<Hud><Clock o={fo(t, 0.3, d, 0.3)} s="9:10" label="ETWA" /></Hud></> },
  { id: "callFire", from: w("call", "Erst"), xf: 0.2, el: (t, d) => s3("fireGrow", t + 1.4, d + 2.4) },
  { id: "doors", from: w("call", "Die", 1), el: (t, d) => s3("doors", t, d) },
  { id: "black", from: w("dark", "Die"), xf: 0.2, el: (t, d) => <>{s3("black", t, d, at("dark", "fällt") - w("dark", "Die"))}<Hud><Tag o={fo(t, at("dark", "Starkstromkabel") - w("dark", "Die"), at("dark", "Im", 1) - w("dark", "Die"), 0.3)} title="16.000 VOLT" sub="Kabel zerstört" color={RED} right /></Hud></> },
  { id: "fists", from: w("fists", "Die"), xf: 0.25, el: (t, d) => s3("fists", t, d) },
  { id: "fistsB", from: w("fists", "Mit"), el: (t, d) => s3("fistsB", t, d) },
  { id: "fists2", from: w("fists", "Doch"), el: (t, d) => <>{s3("fists", t + 3, d + 3)}<Hud><Stamp t={t - (at("fists", "Nothämmer") - w("fists", "Doch"))} s="KEINE NOTHÄMMER" y={760} /></Hud></> },
  { id: "window", from: w("window", "Ganz"), xf: 0.25, el: (t, d) => s3("window", t, d) },
  { id: "twelve", from: w("window", "Unter"), el: (t, d) => { const b = w("window", "Unter"), q = at("window", "Über") - b; return <>{s3("twelve", t, d, q)}<Hud><Tag o={fo(t, 0.15, q, 0.25)} title="UNTEN" sub="Feuer" color={RED} /><Tag o={fo(t, q + 0.2, at("window", "Nach") - b, 0.25)} title="OBEN" sub="2,5 km Tunnel" color={BLU} right /></Hud></>; } },
  { id: "advice", from: w("choice", "Jeder"), xf: 0.25, el: (t, d) => s3("advice", t, d, 99) },
  { id: "adviceB", from: w("choice", "Doch"), el: (t, d) => <>{s3("adviceB", t, d, 99)}<Hud><Tag o={fo(t, at("choice", "freiwilliger") - w("choice", "Doch") - 0.1, d, 0.3)} title="UNTER DEN ZWÖLF" sub="ein Feuerwehrmann" /></Hud></> },
  { id: "advice2", from: w("choice", "Nach"), el: (t, d) => <>{s3("advice", t + 3, d + 3, 3.1)}<Hud><Stamp t={t - 0.06} s="NACH UNTEN" y={760} c={AMB} z={76} /></Hud></> },
  { id: "mountIn", from: w("chimney", "Um"), xf: 0.4, el: (t, d) => s3("deep", t, d) },
  { id: "chimney", from: w("chimney", "Der"), xf: 0.4, el: (t, d) => { const b = w("chimney", "Der"), q = (x: string, n = 0) => at("chimney", x, n) - b; return <ChimneyScene t={t + 0.2} d={d} c={[q("Der"), q("unten"), q("oben"), q("Heiße"), q("zieht"), q("Kamin"), q("Oberhalb"), q("Unterhalb")].map((x) => x + 0.2)} />; } },
  { id: "pass", from: w("pass", "Die"), xf: 0.35, el: (t, d) => s3("pass", t, d) },
  { id: "daylight", from: w("pass", "Dann"), xf: 0.35, el: (t, d) => s3("daylight", t, d) },
  { id: "free", from: w("pass", "Zwölf"), xf: 0.35, el: (t, d) => <>{s3("free", t, d)}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="GERETTET" sub="zwölf Menschen" color={GRN} /></Hud></> },
  { id: "engine", from: segStart("rescue") - 0.25, xf: 0.35, el: (t, d) => <>{s3("engine", t, d)}<Hud><Clock o={fo(t, 0.3, d, 0.3)} s="9:15" /></Hud></> },
  { id: "helis", from: w("rescue", "Später"), el: (t, d) => s3("helis", t, d) },
  { id: "flee", from: segStart("flee") - 0.3, xf: 0.5, el: (t, d) => s3("flee", t, d) },
  { id: "fleeB", from: w("flee", "Es"), xf: 0.3, el: (t, d) => <>{s3("fleeB", t, d)}{black(t, d, 0, 0.7)}</> },
  { id: "rope", from: segStart("counter") - 0.2, xf: 0.4, el: (t, d) => { const b = segStart("counter") - 0.2; return <RopeScene t={t} d={d} c={[at("counter", "Beide") - b, at("counter", "steht") - b, at("counter", "Weiter") - 0.4 - b]} />; } },
  { id: "counter", from: w("counter", "An"), xf: 0.35, el: (t, d) => <>{s3("counter", t, d)}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="GEGENZUG" sub="zwei Menschen" right /></Hud></> },
  { id: "bergungPhoto", from: w("counter", "und"), el: (t, d) => <Hud><PhotoCard id="bergung" t={t} d={d} title="Der Gegenzug" sub="bei der Bergung, geschwärzt vom Rauch" ox={0.55} oy={0.66} /></Hud> },
  { id: "topDoor", from: segStart("top") - 0.25, xf: 0.35, el: (t, d) => { const b = segStart("top") - 0.25, q = at("top", "Die") - b; return <>{s3("topDoor", t, d, q)}<Hud><Tag o={fo(t, 0.4, q, 0.3)} title="BERGSTATION" sub="Brandschutztür" /></Hud></>; } },
  { id: "topSmoke", from: w("top", "Der"), xf: 0.3, el: (t, d) => <>{s3("topSmoke", t, d)}<Hud><Tag o={fo(t, at("top", "mehr") - w("top", "Der") - 0.1, d, 0.3)} title="ENTFERNUNG ZUM FEUER" sub="über 2 km" color={RED} right /></Hud></> },
  { id: "toll", from: segStart("toll") - 0.35, xf: 0.5, el: (t, d) => { const b = segStart("toll") - 0.35, q = (x: string) => at("toll", x) - b; return <TollScene t={t} d={d} c={[q("155"), q("92"), q("37"), q("die"), q("Zwölf")]} />; } },
  // ---------------------------------------------------------------- the investigation
  { id: "tafelPhoto", from: segEnd("toll") + 0.5, xf: 0.4, el: (t, d) => <Hud><PhotoCard id="tafel" t={t} d={d} title="Zum Gedenken" sub="Tafel für die Opfer des 11. November 2000" zoom={0.06} flash={false} /></Hud> },
  { id: "how", from: segStart("how") - 0.3, xf: 0.6, el: (t, d) => { const c = at("how", "keinen", 1) - segStart("how") + 0.3; return <>{s3("bridge", t, d)}<Hud><Clue n="DIE ERMITTLUNG" s="Wie kann dieser Zug brennen?" o={fo(t, 0.3, d, 0.4)} /><Tag o={fo(t, at("how", "keinen") - segStart("how") + 0.3, d, 0.3)} title="MOTOR" sub="keiner" y={640} /><Tag o={fo(t, c, d, 0.3)} title="BENZIN" sub="keines" y={640} right /></Hud></>; } },
  { id: "wrackPhoto", from: w("how", "Der"), xf: 0.2, el: (t, d) => <Hud><PhotoFull id="wrack" t={t} d={d} z0={1} z1={1.12} ox={0.45} oy={0.4} /><Tag o={fo(t, 0.25, d, 0.2)} title="IM TUNNEL" sub="der ausgebrannte Zug" color={RED} right /></Hud> },
  { id: "twin", from: w("how", "Aber"), xf: 0.3, el: (t, d) => { const c = at("how", "Aber") - w("how", "Der"); return <>{s3("twin", t + c, d + c, c)}<Hud><Tag o={fo(t, at("how", "Baugleich") - w("how", "Aber"), d, 0.3)} title="DER GEGENZUG" sub="baugleich, unbeschädigt" color={GRN} right /></Hud></>; } },
  { id: "drachenPhoto", from: w("how", "An"), el: (t, d) => <Hud><PhotoFull id="drachen" t={t} d={d} z0={1.03} z1={1.17} ox={0.66} oy={0.55} /><Tag o={fo(t, 0.25, d, 0.2)} title="DER GEGENZUG" y={760} sub="außen voller Ruß, nicht ausgebrannt" /></Hud> },
  { id: "order", from: w("s1", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s1", "Spur"); return <>{s3("order", t, d)}<Hud><Clue n="SPUR 1" s="Die Bestellung" o={fo(t, 0.15, d, 0.35)} /><Tag o={fo(t, at("s1", "Industrie") - b - 0.1, at("s1", "Also") - b, 0.25)} title="BESTELLT" sub="Industriegerät" color={GRN} right /><Stamp t={t - (at("s1", "nicht") - b)} s="NICHT LIEFERBAR" y={500} x={560} /></Hud></>; } },
  { id: "strip", from: w("s1", "Er"), xf: 0.25, el: (t, d) => { const b = w("s1", "Er"); return <>{s3("strip", t, d)}<Hud><Tag o={fo(t, 0.2, at("s1", "Damit") - b, 0.25)} title="ZERLEGT" sub="und umgebaut" /><Stamp t={t - (at("s1", "erloschen") - b)} s="PRÜFZEICHEN ERLOSCHEN" y={760} /></Hud></>; } },
  { id: "manual", from: w("s1", "Und"), el: (t, d) => <>{s3("order", t + 4, d + 4)}<Hud><Tag o={fo(t, 0.15, d, 0.3)} title="ANLEITUNG" sub="für ein anderes Gerät" color={RED} right /></Hud></> },
  { id: "oilLines", from: w("s2", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s2", "Spur"); return <>{s3("oilLines", t, d)}<Hud><Clue n="SPUR 2" s="Das Öl" o={fo(t, 0.15, at("s2", "Eine") - b, 0.35)} /><Tag o={fo(t, at("s2", "brennbares") - b, d, 0.3)} title="HYDRAULIKÖL" sub="rund 190 bar" color={RED} right /></Hud></>; } },
  { id: "cabAgain", from: w("s2", "In"), el: (t, d) => s3("cabEmpty", t, d) },
  { id: "lab", from: w("s2", "Noch"), xf: 0.3, el: (t, d) => <>{s3("lab", t, d, at("s2", "Reste") - w("s2", "Noch"))}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="SECHS JAHRE SPÄTER" sub="Reste von Hydrauliköl" /></Hud></> },
  { id: "silence", from: w("s3", "Spur"), xf: 0.35, el: (t, d) => { const b = w("s3", "Spur"); return <>{s3("silence", t, d)}<Hud><Clue n="SPUR 3" s="Die Stille" o={fo(t, 0.15, d, 0.35)} /><Missing t={t} o={1} c={[at("s3", "Kein") - b, at("s3", "Kein", 1) - b, at("s3", "Keine") - b, at("s3", "Keine", 1) - b]} /></Hud></>; } },
  { id: "ruled", from: w("s3", "Warum"), xf: 0.3, el: (t, d) => <>{s3("tube", t, d)}<Hud><Stamp t={t - (at("s3", "ausgeschlossen") - w("s3", "Warum"))} s="„AUSGESCHLOSSEN“" y={480} z={84} /></Hud></> },
  { id: "nothing", from: w("s4", "Und"), xf: 0.35, el: (t, d) => <>{s3("nothing", t, d)}<Hud><Clue n="SPUR 4" s="Kein Gegenstand" o={fo(t, 0.15, d, 0.35)} /></Hud></> },
  { id: "word", from: w("s4", "Sie"), xf: 0.3, el: (t, d) => { const b = w("s4", "Sie"), q = (x: string, n = 0) => at("s4", x, n) - b; return <WordScene t={t} d={d} c={[q("Fahrzeug"), q("gewarnt"), q("kein", 1), q("sondern"), q("Ein"), q("er")]} />; } },
  { id: "wordRide", from: w("s4", "Ein"), xf: 0.25, el: (t, d) => <>{s3("depart", t + 0.6, d + 0.6)}<Hud><Tag o={fo(t, 0.15, d, 0.25)} title="AN BORD" sub="162 Menschen" /></Hud></> },
  { id: "word2", from: w("s4", "Und", 1), xf: 0.25, el: (t, d) => { const b = w("s4", "Sie"), q = (x: string, n = 0) => at("s4", x, n) - b; return <WordScene t={t + w("s4", "Und", 1) - b} d={d} c={[q("Fahrzeug"), q("gewarnt"), q("kein", 1), q("sondern"), q("Ein"), q("er")]} />; } },
  { id: "court", from: segStart("court") - 0.25, xf: 0.4, el: (t, d) => { const b = segStart("court") - 0.25, q = (x: string, n = 0) => at("court", x, n) - b; return <CourtScene t={t} d={d} c={[q("16"), q("16", 1), q("Das"), q("feine"), q("Ausgetretenes")]} />; } },
  { id: "crack", from: w("court", "feine"), xf: 0.25, el: (t, d) => <>{s3("crack", t, d, 0.2)}<Hud><Tag o={fo(t, 0.3, d, 0.3)} title="SICHT DES GERICHTS" sub="feine Risse aus der Herstellung" /></Hud></> },
  { id: "court2", from: w("court", "Ausgetretenes"), xf: 0.25, el: (t, d) => { const b = segStart("court") - 0.25, q = (x: string, n = 0) => at("court", x, n) - b; return <CourtScene t={t + w("court", "Ausgetretenes") - b} d={d} c={[q("16"), q("16", 1), q("Das"), q("feine"), q("Ausgetretenes")]} />; } },
  { id: "two", from: segStart("heil") - 0.25, xf: 0.4, el: (t, d) => { const b = segStart("heil") - 0.25, q = (x: string, n = 0) => at("heil", x, n) - b; return <TwoScene t={t} d={d} c={[q("Heilbronn"), q("keinen"), q("Falsch"), q("vermeiden"), q("Zwei"), q("niemand")]} />; } },
  { id: "twoCab", from: w("heil", "Falsch"), xf: 0.2, el: (t, d) => <>{s3("hookCab", t + 0.8, d + 1.6)}<Hud><Tag o={fo(t, 0.1, d, 0.2)} title="SICHT DER DEUTSCHEN ERMITTLER" sub="falsch eingebaut" /></Hud></> },
  { id: "two2", from: w("heil", "Mit"), xf: 0.2, el: (t, d) => { const b = segStart("heil") - 0.25, q = (x: string, n = 0) => at("heil", x, n) - b; return <TwoScene t={t + w("heil", "Mit") - b} d={d} c={[q("Heilbronn"), q("keinen"), q("Falsch"), q("vermeiden"), q("Zwei"), q("niemand")]} />; } },
  { id: "sinceIn", from: segStart("since") - 0.25, xf: 0.4, el: (t, d) => <>{s3("silence", t, d + 2)}<AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,.82) 10%, rgba(0,0,0,.55) 32%, transparent 52%)" }} /><Hud><Clue n="NACH KAPRUN" s="Was sich geändert hat" o={fo(t, 0.3, d, 0.35)} /></Hud></> },
  { id: "since", from: at("since", "Brandmelder") - 0.4, xf: 0.3, el: (t, d) => { const b = at("since", "Brandmelder") - 0.4, q = (x: string) => at("since", x) - b; return <SinceScene t={t} d={d} c={[q("Brandmelder"), q("automatische"), q("Verbindung"), q("Gesetz")]} />; } },
  // ---------------------------------------------------------------- today
  { id: "closed", from: segStart("memorial") - 0.3, xf: 0.5, el: (t, d) => s3("closed", t, d) },
  { id: "torPhoto", from: w("memorial", "Der"), el: (t, d) => <Hud><PhotoCard id="tor" t={t} d={d} title="Das Tunnelportal" sub="das Tor ist geschlossen" ox={0.48} oy={0.2} /></Hud> },
  { id: "memorial", from: w("memorial", "Gegenüber"), xf: 0.4, el: (t, d) => <>{s3("memorial", t, d)}<Hud><Tag o={fo(t, 0.4, d, 0.3)} title="SEIT 2004" sub="Gedenkstätte Kaprun" color={BLU} right /></Hud></> },
  { id: "mauerPhoto", from: w("memorial", "ein"), el: (t, d) => <Hud><PhotoFull id="mauer" t={t} d={d} z0={1.03} z1={1.14} ox={0.4} oy={0.55} /></Hud> },
  { id: "memOut", from: w("memorial", "Seine"), el: (t, d) => <Hud><PhotoFull id="aussen" t={t} d={d} z0={1.02} z1={1.2} ox={0.58} oy={0.22} mark={{ x: 0.643, y: 0.084, rx: 58, ry: 40, at: 0.8 }} /></Hud> },
  { id: "memIn", from: w("memorial", "In"), xf: 0.35, el: (t, d) => <>{s3("memIn", t, d)}<Hud><Tag o={fo(t, at("memorial", "155") - w("memorial", "In") - 0.1, d, 0.3)} title="FENSTER" sub="155" /></Hud></> },
  { id: "memPhoto", from: w("memorial", "schmale"), el: (t, d) => <Hud><PhotoFull id="innen" t={t} d={d} z0={1.02} z1={1.2} ox={0.5} oy={0.45} /><Tag o={fo(t, 0.25, d, 0.2)} title="155 FENSTER" sub="eines für jeden Menschen" color={BLU} right /></Hud> },
  { id: "bandPhoto", from: w("memorial", "Jedes"), xf: 0.3, el: (t, d) => <Hud><PhotoFull id="band" t={t} d={d} z0={1.02} z1={1.14} ox={0.55} oy={0.55} flash={false} /></Hud> },
  { id: "items", from: segStart("sum") - 0.3, xf: 0.5, el: (t, d) => { const b = segStart("sum") - 0.3, q = (x: string, n = 0) => at("sum", x, n) - b, e = at("sum", "Jedes") - b; return <>{s3("items", t, d)}<Hud><Tag o={fo(t, q("Ein"), e, 0.25)} title="1" sub="ein Gerät" /><Tag o={fo(t, q("Ein", 1), e, 0.25)} title="2" sub="ein wenig Öl" y={330} /><Tag o={fo(t, q("Ein", 2), e, 0.25)} title="3" sub="ein Wort" y={470} /></Hud></>; } },
  { id: "sumPhoto", from: w("sum", "Zusammen"), xf: 0.4, el: (t, d) => <Hud><PhotoCard id="gedenk" t={t} d={d} title="155 Menschen" sub="Gedenkstätte Kaprun, 2007" ox={0.5} oy={0.6} flash={false} /></Hud> },
  { id: "ask", from: segStart("ask") - 0.3, xf: 0.5, el: (t, d) => { const b = segStart("ask") - 0.3, q = at("ask", "In") - b; return <>{s3("ask", t, d, at("ask", "Über") - b)}<Hud><div style={{ position: "absolute", left: 0, right: 0, top: 742, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 88, color: "#fff", opacity: fo(t, q + 0.2, d + 0.3, 0.3), textShadow: "0 4px 30px rgba(0,0,0,0.95)" }}><span style={{ color: BLU }}>Nach oben?</span><span style={{ margin: "0 60px", opacity: 0.5 }}>|</span><span style={{ color: "#ff9a5a" }}>Nach unten?</span></div></Hud></>; } },
  { id: "end", from: segStart("sub") - 0.15, xf: 0.6, el: (t, d) => { const c = segEnd("sub") - segStart("sub") + 0.4; return <>{s3("end", t, d)}{t > c && <Hud><EndCard t={t - c} /></Hud>}</>; } },
];
export const CUT_LIST = CUTS.map(({ id, from }) => ({ id, from }));
CUTS.forEach((c, i) => { if (i && c.from <= CUTS[i - 1].from + 0.05) throw new Error(`cut order ${c.id}`); });
/** caption cards: one phrase each, long phrases split near the middle before a small word */
const cards = (() => { const out: { text: string; start: number; end: number }[] = []; let cur: typeof WORDS = []; const add = (l: typeof WORDS) => { const len = l.map((x) => x.text).join(" ").length; if (len > 70 && l.length > 5) { let best = 0, bs = 1e9; for (let i = 3; i < l.length - 2; i++) { const left = l.slice(0, i).map((x) => x.text).join(" ").length, s = Math.abs(left - len / 2) - (/^(und|oder|wenn|in|im|auf|der|die|unter|von|ihrem|aus|mit)$/.test(l[i].text) ? 9 : 0); if (s < bs) { bs = s; best = i; } } add(l.slice(0, best)); add(l.slice(best)); } else out.push({ text: l.map((x) => x.text).join(" "), start: l[0].start, end: l[l.length - 1].end }); };
  WORDS.forEach((x, i) => { cur.push(x); const n = WORDS[i + 1]; if (!n || n.seg !== x.seg || (/[.!?:;][“"]?$/.test(x.text) && !/^11\.$/.test(x.text)) || (/,[“"]?$/.test(x.text) && cur.map((q) => q.text).join(" ").length > 26) || n.start - x.end > 0.7) { add(cur); cur = []; } }); return out; })();
export const CARDS = cards;
/** film grain: one noise tile, moved every frame */
let GN = ""; const grainUrl = () => { if (GN || typeof document === "undefined") return GN; const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!, im = x.createImageData(512, 512); let q = 2000; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 512 * 512; i++) { const v = 128 + (r() + r() + r() - 1.5) * 118; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return (GN = c.toDataURL("image/png")); };
const Grain: React.FC<{ f: number; k: number }> = ({ f, k }) => <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: "0 0", backgroundImage: `url(${grainUrl()})`, backgroundPosition: `${(f * 197) % 512}px ${(f * 331) % 512}px`, mixBlendMode: "overlay", opacity: 0.12 }} />;
const flat = (id: string) => id.startsWith("black") && id !== "black";
export const Kaprun: React.FC = () => {
  const f = useCurrentFrame(), { fps, width } = useVideoConfig(), t = f / fps; let i = 0; while (i < CUTS.length - 1 && t >= CUTS[i + 1].from) i++;
  const c = CUTS[i], p = CUTS[i - 1], end = (j: number) => (j < CUTS.length - 1 ? CUTS[j + 1].from : TOTAL_SEC), lt = t - c.from, k = c.xf && p && lt < c.xf ? lt / c.xf : 1, card = cards.find((q) => t >= q.start - 0.03 && t < q.end + 0.06), out = interpolate(t, [TOTAL_SEC - 0.7, TOTAL_SEC - 0.05], [0, 1], cl);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {k < 1 && p && !flat(p.id) && <AbsoluteFill>{p.el(t - p.from, end(i - 1) - p.from)}</AbsoluteFill>}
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
