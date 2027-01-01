// "Dein Auto bleibt auf dem Bahnuebergang stehen" - long 16:9 film for "Die Sekunde davor": 2.39:1 picture band, captions in the lower bar, the 26 second clock in the upper bar, one cut list driven by the voice.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { LogoMark } from "../lathen/Brand";
import { at, segEnd, segStart, SegId, TOTAL_SEC, WORDS } from "./timeline";
import { Scene3D, Shot } from "./Scene3D";
import { CrashTest, Footage, PhotoCard, PhotoFull, PhotoId, PHOTOS, Plate } from "./Photo";
import { BarsScene, BrakeScene, EndCard, FONT, MapScene, MassScene, MONO, MotoScene, SpeedScene, YearScene } from "./Diagrams";
export { TOTAL_FRAMES as BAHN_FRAMES } from "./timeline";

const BAR = 138, cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, P = 0.08, AMB = "#ffb547", RED = "#ff5a4a", BLU = "#8ccbf0", GRN = "#3ee08a";
type Cut = { id: string; from: number; xf?: number; el: (t: number, d: number) => React.ReactNode };
const Tag: React.FC<{ o: number; title: string; sub?: string; color?: string; right?: boolean; y?: number }> = ({ o, title, sub, color = AMB, right, y = 190 }) => (
  <div style={{ position: "absolute", left: right ? undefined : 130, right: right ? 130 : undefined, top: y, opacity: o, transform: `translateY(${(1 - o) * 12}px)`, textAlign: right ? "right" : "left", fontFamily: FONT, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,0.9)", background: "rgba(6,10,16,0.78)", padding: "12px 24px 14px", borderRadius: 8, [right ? "borderRight" : "borderLeft"]: `5px solid ${color}` }}>
    <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: "0.16em", color, fontWeight: 800 }}>{title}</div>{sub && <div style={{ fontSize: 46, fontWeight: 750, marginTop: 4 }}>{sub}</div>}
  </div>
);
const Hud: React.FC<{ children: React.ReactNode }> = ({ children }) => { const { width } = useVideoConfig(); return <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${width / 1920})`, transformOrigin: "0 0" }}>{children}</div>; };
const fo = (t: number, a: number, b: number, i = 0.35) => interpolate(t, [a, a + i, Math.max(b - i, a + i + 0.01), Math.max(b, a + i + 0.02)], [0, 1, 1, 0], cl);
const s3 = (shot: Shot, t: number, d: number, ...c: number[]) => <Scene3D shot={shot} t={t} d={d} c={c} />;
const Stamp: React.FC<{ t: number; s: string; y?: number; x?: number; c?: string; z?: number }> = ({ t, s, y = 720, x = 0, c = "#ff4a3d", z = 62 }) => { const k = interpolate(t, [0, 0.16], [0, 1], cl); return k <= 0 ? null : <div style={{ position: "absolute", left: 2 * Math.max(0, x), right: 2 * Math.max(0, -x), top: y, display: "flex", justifyContent: "center" }}><div style={{ transform: `rotate(-3deg) scale(${1.5 - 0.5 * k})`, opacity: k, border: `6px solid ${c}`, borderRadius: 10, padding: "8px 34px", fontFamily: FONT, fontWeight: 900, fontSize: z, letterSpacing: "0.06em", color: c, background: "rgba(8,6,8,0.7)" }}>{s}</div></div>; };
const Clue: React.FC<{ n: string; s: string; o: number }> = ({ n, s, o }) => <div style={{ position: "absolute", left: 130, top: 182, fontFamily: FONT, color: "#fff", opacity: o, textShadow: "0 2px 16px rgba(0,0,0,0.95)" }}><div style={{ position: "absolute", left: -130, top: -44, width: 900, height: 330, background: "radial-gradient(ellipse 100% 100% at 0% 0%, rgba(4,8,16,0.88), rgba(4,8,16,0.62) 45%, rgba(4,8,16,0) 100%)" }} /><div style={{ position: "relative", fontFamily: MONO, fontSize: 22, letterSpacing: "0.3em", color: AMB, fontWeight: 700 }}>{n}</div><div style={{ position: "relative", width: 90, height: 3, background: AMB, margin: "10px 0 6px" }} /><div style={{ position: "relative", fontSize: 58, fontWeight: 780 }}>{s}</div></div>;
const Clock: React.FC<{ o: number; s: string; label?: string }> = ({ o, s, label = "25. DEZEMBER 2026" }) => <div style={{ position: "absolute", left: 130, top: 176, opacity: o, fontFamily: MONO, color: "#fff", textShadow: "0 2px 14px rgba(0,0,0,0.9)", background: "rgba(8,12,18,0.55)", borderLeft: `5px solid ${AMB}`, borderRadius: 8, padding: "12px 26px 6px" }}><div style={{ fontSize: 24, letterSpacing: "0.22em", color: AMB, fontWeight: 700 }}>{label}</div><div style={{ fontSize: 104, fontWeight: 800, lineHeight: 1.05 }}>{s}{s.includes(":") && <span style={{ fontSize: 40, marginLeft: 16 }}>Uhr</span>}</div></div>;
const w = (s: SegId, x: string, n = 0) => at(s, x, n) - P;
const Black = () => <AbsoluteFill style={{ background: "#000" }} />;
/** big centred line near the lower edge of the picture band */
const Big: React.FC<{ o: number; s: React.ReactNode; y?: number; z?: number; c?: string }> = ({ o, s, y = 760, z = 92, c = "#fff" }) => <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: z, color: c, opacity: o, letterSpacing: "0.01em", textShadow: "0 4px 30px rgba(0,0,0,0.95), 0 0 6px rgba(0,0,0,0.8)" }}>{s}</div>;
const Ask: React.FC<{ a: number; b: number; y?: number; z?: number }> = ({ a, b, y, z }) => <Big o={1} y={y} z={z} s={<><span style={{ color: GRN, opacity: a }}>RAUS</span><span style={{ margin: "0 44px", opacity: 0.6 * Math.min(a, b), fontSize: "0.6em" }}>ODER</span><span style={{ color: "#ff9a3c", opacity: b }}>GAS?</span></>} />;
/** who says so: name, what they advise (our words), where it is published; a real photo as a print on the right */
const Source: React.FC<{ id: PhotoId; t: number; d: number; who: string; what: string; where: string; oy?: number }> = ({ id, t, d, who, what, where, oy = 0.5 }) => { const a = interpolate(t, [0.05, 0.4], [0, 1], cl), b = interpolate(t, [0.25, 0.65], [0, 1], cl), k = t / Math.max(d, 0.1); return (
  <AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: BAR, width: 1920, height: 804, overflow: "hidden" }}><Img src={staticFile(`bahn/${id}_bg.jpg`)} style={{ position: "absolute", left: -120, top: -400, width: 2160, height: 1600, objectFit: "cover", transform: `scale(${1 + 0.05 * k})`, filter: "brightness(0.5)" }} />
    <div style={{ position: "absolute", left: 1136, top: 92, width: 660, height: 600, background: "#f3efe6", transform: `rotate(${1.6 - 0.6 * k}deg)`, boxShadow: "0 26px 70px rgba(0,0,0,0.75)" }}><div style={{ position: "absolute", inset: 14, overflow: "hidden" }}><Img src={staticFile(`bahn/${id}.jpg`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `50% ${oy * 100}%`, transform: `scale(${1.03 + 0.06 * k})` }} /></div><div style={{ position: "absolute", left: 26, top: 26 }}><Plate /></div><div style={{ position: "absolute", left: 26, bottom: 24, fontFamily: MONO, fontSize: 18, color: "#e8edf2", background: "rgba(5,8,12,0.7)", padding: "4px 10px" }}>Foto: {PHOTOS[id].credit}</div></div>
    <div style={{ position: "absolute", left: 130, top: 120, width: 930, opacity: a, transform: `translateX(${(1 - a) * -24}px)`, borderLeft: `9px solid ${AMB}`, paddingLeft: 42, fontFamily: FONT, color: "#fff", textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}><Plate s="QUELLE" c="#b8791b" /><div style={{ fontSize: 80, fontWeight: 880, lineHeight: 1.05, marginTop: 26 }}>{who}</div><div style={{ fontSize: 54, fontWeight: 650, lineHeight: 1.2, marginTop: 26, color: "#ffe2b0", opacity: b }}>{what}</div><div style={{ fontFamily: MONO, fontSize: 25, lineHeight: 1.4, marginTop: 32, color: "#c3ced9", opacity: b }}>{where}</div></div></div></AbsoluteFill>); };

// ---------------------------------------------------------------- the 26 second clock (upper bar)
type K = [number, number]; // film time, clock second
const pl = (l: K[], T: number) => interpolate(T, l.map((x) => x[0]), l.map((x) => x[1]), cl);
const H0 = at("hook", "Ab"), HE = segEnd("hook") + 0.1, CL = "clock" as const, RP = "replay" as const;
const RUNS: { a: number; b: number; l: K[]; rest?: boolean }[] = [
  { a: H0 - 0.1, b: HE, l: [[H0 + 0.1, 0], [H0 + 26.1, 26]], rest: true },
  { a: segStart(CL) - 0.2, b: segEnd(CL) + 0.15, l: [[at(CL, "Gelb"), 0], [at(CL, "Gelb") + 0.5, 0.5], [at(CL, "Rot") - 0.1, 3], [at(CL, "Rot") + 0.6, 3.5], [at(CL, "12") + 0.1, 12], [at(CL, "senken"), 12.8], [at(CL, "18") + 0.1, 18], [at(CL, "unten"), 18.4], [segEnd(CL) + 0.2, 26]] },
  { a: at("errs", "Man") - 0.1, b: at("errs", "Fehler", 2) - 0.15, l: [[at("errs", "Man"), 0], [at("errs", "Hälfte") + 0.3, 13], [at("errs", "weg") + 1, 14]], rest: true },
  { a: segStart(RP) - 0.2, b: at(RP, "26") + 2.2, l: [[at(RP, "Gelb"), 0], [at(RP, "Raus"), 5], [at(RP, "8") + 0.1, 8], [at(RP, "Straße"), 9.2], [at(RP, "12") + 0.1, 12], [at(RP, "entgegen"), 16.6], [at(RP, "18") + 0.1, 18], [at(RP, "26") + 0.35, 26]] },
];
const PH: [number, string, string][] = [[0, "GELB", "#ffc23a"], [3, "ROT", "#ff4a3d"], [12, "SCHRANKEN", "#ff4a3d"], [18, "UNTEN", "#ff4a3d"], [26, "ZUG", "#ffffff"]];
export const clockAt = (T: number) => { const r = RUNS.find((x) => T >= x.a && T < x.b); return r ? { s: pl(r.l, T), o: Math.min(interpolate(T, [r.a, r.a + 0.3], [0, 1], cl), interpolate(T, [r.b - 0.12, r.b], [1, 0], cl)), rest: !!r.rest } : null; };
const ClockBar: React.FC<{ T: number }> = ({ T }) => { const q = clockAt(T); if (!q || q.o <= 0) return null; const X = (s: number) => 420 + (s / 26) * 1080, s = Math.max(0, Math.min(26, q.s)), col = s < 3 ? "#ffc23a" : "#ff4a3d", left = Math.ceil(26 - s - 0.001), hot = left <= 8 && left > 0 ? 0.75 + 0.25 * Math.cos(T * 12) : 1;
  return (<svg viewBox="0 0 1920 138" width={1920} height={138} style={{ position: "absolute", left: 0, top: 0, opacity: q.o }}>
    <text x={130} y={50} fontFamily={MONO} fontSize={26} fontWeight={700} letterSpacing="0.12em" fill="#9fb0c0">SEKUNDE</text><text x={128} y={116} fontFamily={MONO} fontSize={66} fontWeight={800} fill="#fff">{String(Math.floor(s + 0.001)).padStart(2, "0")}</text>
    <line x1={X(0)} y1={88} x2={X(26)} y2={88} stroke="#2b3946" strokeWidth={10} strokeLinecap="round" /><line x1={X(0)} y1={88} x2={X(Math.max(0.01, Math.min(s, 3)))} y2={88} stroke="#ffc23a" strokeWidth={10} strokeLinecap="round" />{s > 3 && <line x1={X(3)} y1={88} x2={X(s)} y2={88} stroke="#ff4a3d" strokeWidth={10} strokeLinecap="round" />}
    {PH.map(([p, n, c]) => <g key={n} opacity={s >= p - 0.05 ? 1 : 0.5}><circle cx={X(p)} cy={88} r={9} fill={s >= p - 0.05 ? c : "#5b6b7a"} stroke="#000" strokeWidth={3} /><text x={X(p)} y={54} fontFamily={MONO} fontSize={26} fontWeight={800} letterSpacing="0.08em" fill={s >= p - 0.05 ? c : "#9fb0c0"} textAnchor={p === 0 ? "middle" : "middle"}>{n}</text></g>)}<circle cx={X(s)} cy={88} r={14} fill="#fff" stroke={col} strokeWidth={6} />
    <text x={1620} y={50} fontFamily={MONO} fontSize={26} fontWeight={700} letterSpacing="0.12em" fill="#9fb0c0">NOCH</text><text x={1616} y={116} fontFamily={MONO} fontSize={66} fontWeight={800} fill={left <= 8 ? "#ff5a4a" : "#fff"} opacity={hot}>{left}<tspan fontSize={30} dx={10} fill="#9fb0c0">s</tspan></text>
  </svg>); };

const hk = (T: number) => pl(RUNS[0].l, T), ck = (T: number) => pl(RUNS[1].l, T), rk = (T: number) => pl(RUNS[3].l, T);
const CUTS: Cut[] = [
  // ---------------------------------------------------------------- hook
  { id: "dash", from: 0, el: (t, d) => s3("dash", t, d, at("hook", "Motor") - 0.15) },
  { id: "stuckTop", from: w("hook", "Du"), el: (t, d) => s3("stuckTop", t, d) },
  { id: "yellowBehind", from: w("hook", "Und"), el: (t, d) => s3("yellowBehind", t, d, at("hook", "Ampel") - w("hook", "Und") + 0.05) },
  { id: "face", from: w("hook", "Du", 1), el: (t, d) => s3("face", t, d) },
  { id: "farLight", from: w("hook", "Ab"), el: (t, d) => s3("farLight", t, d) },
  { id: "handle", from: w("hook", "Raus"), el: (t, d) => <>{s3("handle", t, d)}<Hud><Ask a={1} b={0} /></Hud></> },
  { id: "pedal", from: w("hook", "Oder"), el: (t, d) => <>{s3("pedal", t, d)}<Hud><Ask a={0.35} b={interpolate(t, [at("hook", "Gas") - w("hook", "Oder") - 0.05, at("hook", "Gas") - w("hook", "Oder") + 0.08], [0, 1], cl)} /></Hud></> },
  { id: "orbit", from: w("hook", "Die"), el: (t, d) => s3("orbit", t, d, hk(w("hook", "Die"))) },
  { id: "insideH", from: w("hook", "Die", 1), el: (t, d) => s3("inside", t, d, hk(w("hook", "Die", 1))) },
  { id: "pov", from: w("hook", "Und", 1), el: (t, d) => s3("pov", t, d, hk(w("hook", "Und", 1)), 16.5) },
  { id: "blackT", from: HE, el: (t, d) => <AbsoluteFill style={{ background: "#000" }}><Hud><div style={{ position: "absolute", left: 0, right: 0, top: 392, textAlign: "center", fontFamily: FONT, color: "#fff", opacity: fo(t, 0.25, d - 0.05, 0.25), transform: `scale(${1 + 0.03 * (t / d)})` }}><div style={{ fontWeight: 900, fontSize: 168, lineHeight: 1, letterSpacing: "-0.01em" }}>26 SEKUNDEN</div><div style={{ display: "inline-flex", alignItems: "center", gap: 20, marginTop: 40, fontFamily: MONO, fontSize: 27, fontWeight: 800, letterSpacing: "0.34em" }}><svg viewBox="-46 -46 92 92" width={64} height={64}><LogoMark size={46} /></svg>DIE SEKUNDE DAVOR</div></div></Hud></AbsoluteFill> },
  // ---------------------------------------------------------------- Potsdam-Golm
  { id: "golm", from: segStart("golm") - 0.35, xf: 0.5, el: (t, d) => <>{s3("golm", t, d)}<Hud><Clock o={fo(t, 0.5, d, 0.3)} s="19.12." label="DEZEMBER 2026 · KURZ NACH MITTERNACHT" /></Hud></> },
  { id: "mapP", from: w("golm", "trifft"), xf: 0.3, el: (t, d) => <MapScene t={t} d={d} c={[at("golm", "Potsdam") - w("golm", "trifft") - 0.1]} lon={12.97} lat={52.41} place="Potsdam-Golm" l1="19. DEZEMBER 2026" l2="ICE trifft Auto" zoom={2.1} /> },
  { id: "golmPhoto", from: w("golm", "auf"), el: (t, d) => <Hud><PhotoCard id="golm" t={t} d={d} title="Bahnhof Potsdam-Golm" sub="Aufnahme von 2012" ox={0.5} oy={0.55} /></Hud> },
  { id: "golm2", from: w("golm", "Zwei"), xf: 0.4, el: (t, d) => s3("golm", t + 3, d + 5) },
  { id: "golmHaus", from: w("golm", "Warum"), xf: 0.3, el: (t, d) => <Hud><PhotoFull id="golmhaus" t={t} d={d} z0={1.03} z1={1.15} ox={0.5} oy={0.5} flash={false} /><Tag o={fo(t, 0.3, d, 0.3)} title="POTSDAM-GOLM" sub="Ursache noch offen" color={BLU} right /></Hud> },
  { id: "driveDay", from: w("golm", "Deshalb"), xf: 0.4, el: (t, d) => s3("driveDay", t, d) },
  { id: "schildG", from: w("golm", "Es"), el: (t, d) => <Hud><PhotoFull id="schild" t={t} d={d} z0={1.03} z1={1.16} ox={0.5} oy={0.45} /></Hud> },
  { id: "leerG", from: w("golm", "bevor"), el: (t, d) => <Hud><PhotoFull id="leer2" t={t} d={d} z0={1.03} z1={1.2} ox={0.5} oy={0.55} /></Hud> },
  // ---------------------------------------------------------------- Moenchengladbach
  { id: "mgWide", from: segStart("mg") - 0.25, xf: 0.35, el: (t, d) => <>{s3("mgWide", t, d)}<Hud><Clock o={fo(t, 0.4, d, 0.3)} s="25.12." label="ERSTER WEIHNACHTSTAG 2026" /></Hud></> },
  { id: "mgPhoto", from: w("mg", "Mönchengladbach"), el: (t, d) => <Hud><PhotoCard id="mgbf" t={t} d={d} title="Mönchengladbach" sub="gegen 20:15 Uhr · Foto: Hauptbahnhof, 2014" ox={0.5} oy={0.5} /></Hud> },
  { id: "mgWheel", from: w("mg", "Ein"), el: (t, d) => s3("mgWheel", t, d) },
  { id: "mgWide2", from: w("mg", "Er"), el: (t, d) => s3("mgWide", t + 5.6, d + 5.6) },
  { id: "mgTrain", from: w("mg", "Dann"), el: (t, d) => s3("mgTrain", t, d) },
  { id: "mgHit", from: w("mg", "Das"), el: (t, d) => s3("mgHit", t, d, at("mg", "zerstört") - w("mg", "Das")) },
  { id: "mgSafe", from: w("mg", "Der"), el: (t, d) => <>{s3("mgSafe", t, d)}<Hud><Tag o={fo(t, at("mg", "unverletzt") - w("mg", "Der") - 0.05, at("mg", "Was") - w("mg", "Der") + 0.4, 0.25)} title="DER FAHRER" sub="unverletzt" color={GRN} /></Hud></> },
  // ---------------------------------------------------------------- statistics
  { id: "erndte1", from: segStart("stats") - 0.3, el: (t, d) => <Hud><PhotoFull id="erndte1" t={t} d={d} z0={1.04} z1={1.16} ox={0.5} oy={0.55} /><Tag o={fo(t, 0.35, d, 0.25)} title="ERNDTEBRÜCK · JANUAR 2017" sub="Fahrer schwer verletzt" color={RED} right /></Hud> },
  { id: "year", from: w("stats", "zählten"), xf: 0.25, el: (t, d) => <YearScene t={t} d={d} c={[at("stats", "Im") - w("stats", "zählten") - 0.2, at("stats", "zwei") - w("stats", "zählten") - 0.15]} /> },
  { id: "bars", from: w("stats", "Früher"), xf: 0.3, el: (t, d) => <BarsScene t={t} d={d} c={[at("stats", "1993") - w("stats", "Früher"), 0.2]} /> },
  { id: "rewind", from: w("stats", "Also"), xf: 0.35, el: (t, d) => s3("rewind", t, d) },
  // ---------------------------------------------------------------- the contact
  { id: "bue", from: segStart("contact") - 0.25, xf: 0.3, el: (t, d) => s3("bue", t, d) },
  { id: "icPhoto", from: w("contact", "bis"), el: (t, d) => <Hud><PhotoFull id="ic" t={t} d={d} z0={1.03} z1={1.15} ox={0.5} oy={0.5} /></Hud> },
  { id: "waldPhoto", from: w("contact", "Weit"), el: (t, d) => <Hud><PhotoFull id="wald" t={t} d={d} z0={1.03} z1={1.2} ox={0.5} oy={0.5} /></Hud> },
  { id: "air", from: w("contact", "bei"), xf: 0.25, el: (t, d) => { const b = w("contact", "bei"), D = segStart("clock") - 0.1 - b; void d; return s3("air", t, D, at("contact", "Kontakt") - b, at("contact", "darüber") - b, at("contact", "Uhr") - b); } },
  { id: "contact", from: w("contact", "Der"), el: (t, d) => s3("contact", t, d, at("contact", "darüber") - w("contact", "Der") + 0.1) },
  { id: "air2", from: w("contact", "Und"), el: (t) => { const b = w("contact", "bei"), D = segStart("clock") - 0.1 - b; return s3("air", t + w("contact", "Und") - b, D, at("contact", "Kontakt") - b, at("contact", "darüber") - b, at("contact", "Uhr") - b); } },
  // ---------------------------------------------------------------- the clock
  { id: "gelb", from: segStart("clock") - 0.15, el: (t, d) => s3("sigClose", t, d, at("clock", "Gelb") - segStart("clock") + 0.15) },
  { id: "rot", from: w("clock", "Sekunde", 1), el: (t, d) => s3("sigClose", t, d, at("clock", "Rot") - w("clock", "Sekunde", 1), 2) },
  { id: "stop", from: w("clock", "Ab"), el: (t, d) => s3("stop", t, d) },
  { id: "boomUp", from: w("clock", "Aber"), el: (t, d) => s3("boomUp", t, d) },
  { id: "realCar", from: w("clock", "Diese"), el: (t, d) => <Hud><Footage t={t} d={d} from={3.5} title="Noch auf dem Übergang" sub="Bahnübergang bei Bad Hersfeld, 2006" /></Hud> },
  { id: "insideC", from: w("clock", "Übergang"), el: (t, d) => s3("inside", t, d, ck(w("clock", "Übergang"))) },
  { id: "boomDown", from: w("clock", "Sekunde", 2), el: (t, d) => s3("boomDown", t, d) },
  { id: "realBoom", from: w("clock", "senken"), el: (t, d) => <Hud><Footage t={t} d={d} from={11.5} rate={1.5} title="Die Schranken senken sich" sub="Bahnübergang bei Bad Hersfeld, 2006" flash={false} /></Hud> },
  { id: "closed", from: w("clock", "Sekunde", 3), el: (t, d) => s3("closed", t, d) },
  { id: "eight", from: w("clock", "Und"), el: (t, d) => <>{s3("eight", t, d, 18.6)}<Hud><Big o={fo(t, at("clock", "Acht") - w("clock", "Und"), d + 1, 0.08)} s="ACHT" z={150} y={700} /></Hud></> },
  { id: "hitCut", from: w("clock", "Dann"), el: (t, d) => s3("hitCut", t, d) },
  { id: "blackC", from: segEnd("clock") + 0.18, el: Black },
  { id: "zuPhoto", from: segStart("min") - 0.2, xf: 0.35, el: (t, d) => <Hud><PhotoFull id="zu" t={t} d={d} z0={1.03} z1={1.14} ox={0.5} oy={0.5} flash={false} /><Tag o={fo(t, 0.3, d, 0.3)} title="PLANUNGS-MINIMUM" sub="26 Sekunden bei Halbschranken" right /></Hud> },
  { id: "rettung", from: w("min", "Oft"), el: (t, d) => <Hud><PhotoFull id="rettung" t={t} d={d} z0={1.03} z1={1.16} ox={0.5} oy={0.55} /><Tag o={fo(t, at("min", "manchmal") - w("min", "Oft"), d, 0.25)} title="WARTEN VOR DER SCHRANKE" sub="manchmal Minuten" color={BLU} right /></Hud> },
  { id: "insideM", from: w("min", "Aber"), el: (t, d) => s3("inside", t, d, 12.5) },
  // ---------------------------------------------------------------- the driver
  { id: "cabPov", from: segStart("see") - 0.3, xf: 0.45, el: (t, d) => s3("cabPov", t, d) },
  { id: "cockpit", from: w("see", "Vielleicht"), el: (t, d) => <Hud><PhotoCard id="cockpit" t={t} d={d} title="Der Platz des Lokführers" sub="Führerstand eines ICE 3" ox={0.5} oy={0.5} /></Hud> },
  { id: "icePhoto", from: segStart("speed") - 0.2, el: (t, d) => <Hud><PhotoFull id="ice" t={t} d={d} z0={1.03} z1={1.16} ox={0.5} oy={0.5} /><Tag o={fo(t, 0.3, d, 0.25)} title="ICE AM BAHNÜBERGANG" sub="Oberau, 2009" color={BLU} right /></Hud> },
  { id: "speed", from: w("speed", "bis"), el: (t, d) => { const b = w("speed", "bis"); return <>{s3("speed", t, d, at("speed", "44") - b)}<Hud><Tag o={fo(t, at("speed", "160") - b - 0.1, d, 0.25)} title="ERLAUBT SIND BIS ZU" sub="160 km/h" /><Tag o={fo(t, at("speed", "44") - b, d, 0.25)} title="JEDE SEKUNDE" sub="44 Meter" color={BLU} right /></Hud></>; } },
  { id: "dist", from: w("speed", "Als"), xf: 0.25, el: (t, d) => { const b = w("speed", "Als"); return s3("dist", t, d, at("speed", "1100") - b - 0.1, at("speed", "Wenn") - b, at("speed", "350") - b); } },
  { id: "brake", from: segStart("brake") - 0.3, xf: 0.3, el: (t, d) => { const b = segStart("brake") - 0.3; return <BrakeScene t={t} d={d} c={[at("brake", "Vollbremsung") - b, at("brake", "schwerer") - b, at("brake", "40") - b]} />; } },
  { id: "steel", from: w("brake", "Stahl"), xf: 0.2, el: (t, d) => s3("steel", t, d, at("brake", "bremst") - w("brake", "Stahl") - 0.1) },
  { id: "topTrack", from: w("brake", "Und"), el: (t, d) => s3("topTrack", t, d) },
  { id: "fahrer", from: segStart("calc") - 0.15, el: (t, d) => <Hud><PhotoFull id="fahrer" t={t} d={d} z0={1.25} z1={1.34} ox={0.5} oy={0.5} /></Hud> },
  { id: "cab300", from: w("calc", "Der"), el: (t, d) => { const b = w("calc", "Der"); return <>{s3("cab300", t, d, at("calc", "sieht") - b, at("calc", "sofort") - b)}<Hud><Tag o={fo(t, at("calc", "300") - b - 0.1, d, 0.2)} title="ENTFERNUNG" sub="300 Meter" color={RED} right /></Hud></>; } },
  { id: "spark", from: w("calc", "Schnellbremsung"), el: (t, d) => s3("spark", t, d) },
  { id: "curve", from: w("calc", "Wie"), xf: 0.2, el: (t, d) => { const b = w("calc", "Wie"); return <SpeedScene t={t} d={d} c={[0.35, at("calc", "rund") - b]} />; } },
  // ---------------------------------------------------------------- the crash
  { id: "freeze", from: segStart("crash") - 0.15, el: (t, d) => s3("freeze", t, d) },
  { id: "mass", from: w("crash", "Ein"), xf: 0.2, el: (t, d) => { const b = w("crash", "Ein"); return <MassScene t={t} d={d} c={[at("crash", "eineinhalb") - b - 0.1, at("crash", "Ein", 1) - b - 0.05]} />; } },
  { id: "test", from: w("crash", "Für"), el: (t, d) => <Hud><CrashTest t={t} d={d}><Tag o={fo(t, 0.2, d + 1, 0.2)} title="USA, 2018 · PUPPEN IM AUTO" sub="Zug nur 40 km/h" color={RED} right /></CrashTest></Hud> },
  { id: "xray", from: w("crash", "Knautschzone"), xf: 0.2, el: (t, d) => { const b = w("crash", "Knautschzone"); return <>{s3("xray", t, d, 0.15, at("crash", "Airbag") - b, at("crash", "Gurt") - b)}<Hud><Tag o={fo(t, 0.15, d, 0.2)} title="1" sub="Knautschzone" /><Tag o={fo(t, at("crash", "Airbag") - b, d, 0.2)} title="2" sub="Airbag" y={330} /><Tag o={fo(t, at("crash", "Gurt") - b, d, 0.2)} title="3" sub="Gurt" y={470} /></Hud></>; } },
  { id: "testEnd", from: w("crash", "für"), el: (t, d) => <Hud><PhotoFull id="ctend" t={t} d={d} z0={1.05} z1={1.2} ox={0.5} oy={0.5} plate="ECHTER CRASHTEST" /><Tag o={fo(t, 0.25, d, 0.2)} title="DANACH" sub="Zug nur 40 km/h" color={RED} right /></Hud> },
  { id: "hit", from: w("crash", "Nicht"), el: (t, d) => s3("hit", t, d, at("crash", "hier") - w("crash", "Nicht") + 0.3, 0.4) },
  // ---------------------------------------------------------------- technology
  { id: "schranke", from: segStart("tech") - 0.25, xf: 0.3, el: (t, d) => <Hud><PhotoFull id="schranke" t={t} d={d} z0={1.03} z1={1.14} ox={0.5} oy={0.5} flash={false} /></Hud> },
  { id: "radar", from: w("tech", "Doch"), el: (t, d) => <>{s3("radar", t, d)}<Hud><Tag o={fo(t, at("tech", "vorher") - w("tech", "Doch"), d, 0.3)} title="VOLLSCHRANKE" sub="Ist der Übergang leer?" color={BLU} right /></Hud></> },
  { id: "realMan", from: w("tech", "Von"), el: (t, d) => <Hud><Footage t={t} d={d} from={9.97} rate={0.54} title="Ein Mensch prüft" sub="Schrankenwärterhaus bei Bad Hersfeld, 2006" /></Hud> },
  { id: "radarStop", from: w("tech", "Steht"), el: (t, d) => <>{s3("radarStop", t, d)}<Hud><Tag o={fo(t, at("tech", "keine") - w("tech", "Steht"), d, 0.25)} title="ZUG" sub="Halt" color={RED} /></Hud></> },
  { id: "halb", from: segStart("half") - 0.3, xf: 0.25, el: (t, d) => <Hud><PhotoFull id="halb" t={t} d={d} z0={1.06} z1={1.2} ox={0.5} oy={0.5} /><Tag o={fo(t, 0.3, d, 0.25)} title="HALBSCHRANKE" sub="sperrt nur die Einfahrt" right /></Hud> },
  { id: "halfTop", from: w("half", "Die"), el: (t, d) => <>{s3("halfTop", t, d, 0.1, at("half", "Ausfahrt") - w("half", "Die"))}<Hud><Tag o={fo(t, at("half", "Ausfahrt") - w("half", "Die"), d, 0.3)} title="AUSFAHRT" sub="offen" color={GRN} right /></Hud></> },
  { id: "halfNight", from: w("half", "wird", 1), el: (t, d) => <>{s3("halfNight", t, d)}<Hud><Tag o={fo(t, at("half", "nicht") - w("half", "wird", 1), d, 0.3)} title="IN DER REGEL" sub="keine Prüfung" color={RED} right /></Hud></> },
  { id: "kommt", from: w("half", "Der"), el: (t, d) => <Hud><PhotoFull id="kommt" t={t} d={d} z0={1.05} z1={1.2} ox={0.5} oy={0.5} /></Hud> },
  { id: "trainPov", from: w("half", "Ob"), el: (t, d) => s3("trainPov", t, d) },
  // ---------------------------------------------------------------- mistakes
  { id: "lichtspur", from: segStart("errs") - 0.2, el: (t, d) => <Hud><PhotoFull id="lichtspur" t={t} d={d} z0={1.03} z1={1.16} ox={0.5} oy={0.5} dim={0.15} /><div style={{ position: "absolute", left: 130, right: 130, top: 640, fontFamily: FONT, fontWeight: 900, fontSize: 130, color: "#fff", textAlign: "center", opacity: fo(t, at("errs", "Fehlern") - segStart("errs") + 0.15, d, 0.2), textShadow: "0 4px 34px rgba(0,0,0,0.95)" }}>4 FEHLER</div></Hud> },
  { id: "err1", from: w("errs", "Fehler", 1), el: (t, d) => { const b = w("errs", "Fehler", 1); return <>{s3("start", t, d, ...[0, 1, 2].map((i) => at("errs", "startet", i) - b + 0.1), at("errs", "Drei") - b + 0.3, at("errs", "vier") - b + 0.5, at("errs", "die", 2) - b + 0.35)}<Hud><Clue n="FEHLER 1" s="Immer wieder starten" o={fo(t, 0.1, d + 1, 0.2)} /></Hud></>; } },
  { id: "err2", from: w("errs", "Fehler", 2), el: (t, d) => <>{s3("bag", t, d)}<Hud><Clue n="FEHLER 2" s="Sachen retten" o={fo(t, 0.1, d + 1, 0.2)} /></Hud></> },
  { id: "err3", from: w("errs", "Fehler", 3), el: (t, d) => <>{s3("push", t, d)}<Hud><Clue n="FEHLER 3" s="Das Auto schieben" o={fo(t, 0.1, d + 1, 0.2)} /></Hud></> },
  { id: "err4", from: w("errs", "Fehler", 4), el: (t, d) => <>{s3("beside", t, d, 0.5, at("errs", "bleibt") - w("errs", "Fehler", 4))}<Hud><Clue n="FEHLER 4" s="Daneben stehen bleiben" o={fo(t, 0.1, d + 1, 0.2)} /></Hud></> },
  { id: "mine", from: segStart("mine") - 0.25, xf: 0.3, el: (t, d) => s3("mine", t, d) },
  { id: "leave", from: w("mine", "Ein"), el: (t, d) => s3("leave", t, d) },
  // ---------------------------------------------------------------- the question
  { id: "ask", from: segStart("ask") - 0.3, xf: 0.5, el: (t, d) => { const b = segStart("ask") - 0.3, f2 = at("ask", "Fährt") - b; return <>{s3("askCar", t, d, f2 + 0.5)}<Hud>{t < f2 && <div style={{ opacity: interpolate(t, [f2 - 0.3, f2 - 0.05], [1, 0], cl) }}><Ask a={interpolate(t, [0.25, 0.35], [0, 1], cl)} b={interpolate(t, [at("ask", "Gas") - b - 0.08, at("ask", "Gas") - b + 0.05], [0, 1], cl)} y={196} z={124} /></div>}<Big o={fo(t, f2 - 0.02, d + 1, 0.15)} s="FÄHRT DAS AUTO NOCH?" y={206} z={108} /></Hud></>; } },
  { id: "gas", from: segStart("drive") - 0.15, el: (t, d) => <>{s3("pedal", t, d)}<Hud><Clue n="JA, ES FÄHRT" s="Gas" o={fo(t, 0.15, d, 0.2)} /></Hud></> },
  { id: "vorn", from: w("drive", "Nach"), el: (t, d) => <>{s3("halfTop", t, d, 0.05, 0.2)}<Hud><Tag o={fo(t, 0.15, d, 0.2)} title="RICHTUNG" sub="Nach vorn, nicht zurück" color={GRN} right /></Hud></> },
  { id: "go", from: w("drive", "Bei"), el: (t, d) => s3("go", t, d, 0.45) },
  { id: "gate", from: w("drive", "Und"), el: (t, d) => s3("gate", t, d, 12) },
  { id: "brk", from: w("drive", "Fahr"), el: (t, d) => s3("brk", t, d, 0.55, 0.42) },
  { id: "brkTop", from: segStart("really") - 0.1, el: (t, d) => s3("brkTop", t, d, 0.25, 0.5) },
  { id: "oebb", from: w("really", "Genau"), el: (t, d) => <Hud><Source id="schranke2" t={t} d={d} who="Österreichische Bundesbahnen" what="Eingeschlossen? Mit dem Auto durch die Schranke fahren." where="ÖBB Infrastruktur · Folder „Eisenbahnkreuzungen“, 2023 (sinngemäß)" /></Hud> },
  { id: "kapo", from: w("really", "Und"), el: (t, d) => <Hud><Source id="schranke" t={t} d={d} who="Kantonspolizei Zürich" what="Derselbe Rat: die geschlossene Schranke durchbrechen." where="Blick · Bericht nach dem Zugunfall in Uster (sinngemäß)" /></Hud> },
  { id: "schr2", from: w("really", "Schranken"), el: (t, d) => <Hud><PhotoFull id="schranke2" t={t} d={d} z0={1.04} z1={1.2} ox={0.5} oy={0.45} /></Hud> },
  { id: "solve", from: w("really", "Sie"), el: (t, d) => <>{s3("solve", t, d, at("really", "Sollbruchstelle") - w("really", "Sie") - 0.1)}<Hud><Tag o={fo(t, at("really", "Sollbruchstelle") - w("really", "Sie") - 0.1, d, 0.25)} title="HIER BRICHT SIE" sub="Sollbruchstelle" right /></Hud></> },
  { id: "after", from: w("really", "Der"), el: (t, d) => <>{s3("after", t, d)}<Hud><Tag o={fo(t, at("really", "Blech") - w("really", "Der"), d, 0.25)} title="DER SCHADEN" sub="Blech, Lack, zwei Anrufe" color={GRN} /></Hud></> },
  { id: "head", from: w("really", "Das"), el: (t, d) => s3("head", t, d) },
  { id: "zu2", from: w("really", "Eine"), el: (t, d) => <Hud><PhotoFull id="halb" t={t} d={d} z0={1.35} z1={1.62} ox={0.3} oy={0.72} /></Hud> },
  { id: "brk2", from: w("really", "In"), el: (t, d) => s3("brkTop", t, d, at("really", "darf") - w("really", "In"), 0.3) },
  { id: "moto", from: w("really", "Nur"), xf: 0.25, el: (t, d) => <MotoScene t={t} d={d} c={[at("really", "nicht", 2) - w("really", "Nur") - 0.1]} /> },
  // ---------------------------------------------------------------- out
  { id: "dead", from: segStart("out") - 0.35, xf: 0.25, el: (t, d) => <>{s3("r0", t, d, 0, at("out", "nicht") - segStart("out") + 0.3)}<Hud><Clue n="NEIN, ES FÄHRT NICHT" s="Raus" o={fo(t, at("out", "nicht") - segStart("out") + 0.4, d, 0.2)} /></Hud></> },
  { id: "out4", from: w("out", "Dann"), el: (t, d) => { const q = at("out", "Raus") - w("out", "Dann") - 0.1; return <>{s3("out4", t, d, q)}<Hud><Big o={fo(t, q, q + 0.72, 0.06)} s="RAUS." z={150} y={196} c={GRN} /><Big o={fo(t, at("out", "Sofort") - w("out", "Dann"), at("out", "Alle") - w("out", "Dann"), 0.06)} s="SOFORT." z={150} y={196} c={GRN} /><Big o={fo(t, at("out", "Alle") - w("out", "Dann"), d, 0.06)} s="ALLE." z={150} y={196} c={GRN} /></Hud></>; } },
  { id: "db", from: w("out", "Das"), el: (t, d) => <Hud><Source id="leer2" t={t} d={d} who="Deutsche Bahn und ADAC" what="Auto springt nicht an? Sofort aussteigen, weg vom Gleis, Notruf." where="DB: „sicher drüber“ · ADAC: Verhalten am Bahnübergang (sinngemäß)" /></Hud> },
  { id: "no2", from: w("out", "Kein"), el: (t, d) => <>{s3("start", t, d, 99)}<Hud><Stamp t={t - 0.35} s="KEIN ZWEITER VERSUCH" y={204} /></Hud></> },
  { id: "noBag", from: w("out", "Kein", 1), el: (t, d) => s3("bag", t, d) },
  { id: "kid", from: w("out", "außer"), el: (t, d) => <>{s3("kid", t, d)}<Hud><Tag o={fo(t, at("out", "Kind") - w("out", "außer") - 0.2, d, 0.25)} title="EINZIGE AUSNAHME" sub="ein Kind" color={GRN} right /></Hud></> },
  { id: "where", from: segStart("where") - 0.25, xf: 0.25, el: (t, d) => <Hud><PhotoFull id="leer" t={t} d={d} z0={1.03} z1={1.18} ox={0.5} oy={0.55} /><Big o={fo(t, 0.25, d, 0.2)} s="WOHIN?" z={150} y={196} /></Hud> },
  { id: "way", from: w("where", "Und", 1), el: (t, d) => <>{s3("way", t, d + 3, at("where", "schräg") - w("where", "Und", 1) - 0.1, 90)}<Hud><Tag o={fo(t, at("where", "schräg") - w("where", "Und", 1), d, 0.3)} title="FLUCHTWEG" sub="schräg dem Zug entgegen" color={GRN} right /></Hud></> },
  { id: "runCam", from: w("where", "Nicht"), el: (t, d) => s3("runCam", t, d, 0) },
  { id: "oli", from: w("where", "So"), el: (t, d) => <Hud><Source id="kommt" t={t} d={d} who="Operation Lifesaver, USA" what="Schräg vom Gleis weglaufen, in die Richtung, aus der der Zug kommt." where="oli.org · Verhalten bei einem Auto auf dem Gleis (sinngemäß)" /></Hud> },
  { id: "hit2", from: w("where", "und"), el: (t, d) => s3("hit2", t, d, at("where", "schleudert") - w("where", "und"), 0.55) },
  { id: "way2", from: w("where", "Wer"), xf: 0.2, el: (t, d) => <>{s3("way", t + 3, d + 4, -5, 3.3)}<Hud><Tag o={fo(t, 0.4, d, 0.3)} title="GEFAHRENZONE" sub="hierhin fliegt das Auto" color={RED} /></Hud></> },
  // ---------------------------------------------------------------- the call
  { id: "phone", from: segStart("phone") - 0.3, xf: 0.25, el: (t, d) => { const b = segStart("phone") - 0.3, q = at("phone", "Auto") - b, r = at("phone", "Dann") - b; return <>{s3("phone", t, d, at("phone", "Telefon") - b - 0.3, at("phone", "Sag") - b)}<Hud><div style={{ position: "absolute", right: 150, top: 206, textAlign: "right", fontFamily: FONT, color: "#fff", textShadow: "0 4px 24px rgba(0,0,0,0.9)", background: `rgba(6,10,16,${0.78 * fo(t, at("phone", "Eins") - b - 0.05, d + 1, 0.12)})`, borderRight: `6px solid rgba(255,90,74,${fo(t, at("phone", "Eins") - b - 0.05, d + 1, 0.12)})`, borderRadius: 10, padding: "20px 34px 26px" }}><div style={{ fontSize: 210, fontWeight: 900, lineHeight: 0.95, opacity: fo(t, at("phone", "Eins") - b - 0.05, d + 1, 0.12) }}>112</div><div style={{ marginTop: 30, fontSize: 50, fontWeight: 850, color: AMB, opacity: fo(t, q - 0.05, d + 1, 0.2) }}>1 · „Auto auf dem Gleis!“</div><div style={{ marginTop: 14, fontSize: 50, fontWeight: 850, color: "#dfe8f0", opacity: fo(t, r - 0.05, d + 1, 0.2) }}>2 · Wo?</div></div></Hud></>; } },
  { id: "kreuz", from: w("phone", "Ort"), el: (t, d) => <Hud><PhotoCard id="kreuz" t={t} d={d} title="Ort, Straße, Bahnübergang" sub="So finden dich die Retter und die Bahn kann Züge stoppen." ox={0.5} oy={0.3} /></Hud> },
  { id: "winter", from: w("phone", "Und"), xf: 0.2, el: (t, d) => <Hud><PhotoFull id="winter" t={t} d={d} z0={1.03} z1={1.16} ox={0.5} oy={0.5} flash={false} /></Hud> },
  { id: "noLight", from: w("phone", "noch"), xf: 0.2, el: (t, d) => { const b = w("phone", "noch"); return <>{s3("noLight", t, d, at("phone", "Erst", 2) - b)}<Hud><Tag o={fo(t, at("phone", "Erst", 2) - b, d, 0.25)} title="ERST" sub="raus" color={GRN} /><Tag o={fo(t, at("phone", "Dann", 1) - b, d, 0.25)} title="DANN" sub="anrufen" color={AMB} y={330} /></Hud></>; } },
  // ---------------------------------------------------------------- the same 26 seconds
  { id: "again", from: segStart("again") - 0.3, xf: 0.5, el: (t, d) => <>{s3("again", t, d)}<Hud><Big o={fo(t, at("again", "26") - segStart("again") + 0.2, d, 0.25)} s="26 SEKUNDEN" z={130} y={196} /></Hud></> },
  { id: "r0", from: segStart("replay") - 0.15, el: (t, d) => { const b = segStart("replay") - 0.15; return s3("r0", t, d, at("replay", "Gelb") - b, at("replay", "Startversuch") - b + 0.1); } },
  { id: "r1", from: w("replay", "Nichts"), el: (t, d) => <>{s3("r1", t, d, at("replay", "Raus") - w("replay", "Nichts") - 0.15)}<Hud><Big o={fo(t, at("replay", "Raus") - w("replay", "Nichts"), d, 0.08)} s="RAUS." z={150} y={752} c={GRN} /></Hud></> },
  { id: "r8", from: w("replay", "Sekunde", 1), el: (t, d) => s3("r8", t, d) },
  { id: "r12", from: w("replay", "Sekunde", 2), el: (t, d) => s3("r12", t, d) },
  { id: "rRun", from: w("replay", "Weg"), el: (t, d) => s3("runCam", t, d, -1) },
  { id: "r18", from: w("replay", "Sekunde", 3), el: (t, d) => s3("r18", t, d) },
  { id: "r26", from: w("replay", "Sekunde", 4), el: (t, d) => s3("r26", t, d, at("replay", "26") - w("replay", "Sekunde", 4) + 0.35) },
  { id: "r27", from: w("replay", "Es"), xf: 0.3, el: (t, d) => s3("r27", t, d) },
  // ---------------------------------------------------------------- back to Moenchengladbach
  { id: "mapMG", from: segStart("back") - 0.35, xf: 0.4, el: (t, d) => <MapScene t={t} d={d} c={[at("back", "Mönchengladbach") - segStart("back") + 0.2]} lon={6.44} lat={51.2} place="Mönchengladbach" l1="25. DEZEMBER 2026" l2="gegen 20:15 Uhr" zoom={1.9} /> },
  { id: "back1", from: w("back", "Der"), xf: 0.25, el: (t, d) => s3("back1", t, d) },
  { id: "back2", from: w("back", "Er"), el: (t, d) => <>{s3("back2", t, d)}<Hud><Tag o={fo(t, at("back", "stehen") - w("back", "Er"), d, 0.25)} title="1" sub="Auto stehen lassen" color={GRN} right /><Tag o={fo(t, at("back", "zu", 2) - w("back", "Er"), d, 0.25)} title="2" sub="Zu Fuß in Sicherheit" color={GRN} right y={330} /><Tag o={fo(t, at("back", "Notruf") - w("back", "Er"), d, 0.25)} title="3" sub="Notruf" color={GRN} right y={470} /></Hud></> },
  { id: "rb", from: w("back", "Die"), el: (t, d) => <Hud><PhotoFull id="rb" t={t} d={d} z0={1.03} z1={1.16} ox={0.5} oy={0.5} /><Tag o={fo(t, 0.25, d, 0.2)} title="SYMBOLFOTO" sub="Regionalbahn bei Nacht" color={BLU} right /></Hud> },
  { id: "back3", from: w("back", "einige"), xf: 0.2, el: (t, d) => s3("back3", t, d) },
  { id: "nacht", from: w("back", "Verletzt"), el: (t, d) => <Hud><PhotoFull id="nacht" t={t} d={d} z0={1.03} z1={1.14} ox={0.5} oy={0.5} flash={false} /><Tag o={fo(t, 0.15, d, 0.25)} title="VERLETZTE" sub="keine" color={GRN} right /></Hud> },
  // ---------------------------------------------------------------- rules
  { id: "regen", from: segStart("rules") - 0.3, xf: 0.35, el: (t, d) => <Hud><PhotoFull id="regen" t={t} d={d} z0={1.03} z1={1.14} ox={0.5} oy={0.5} flash={false} /><Big o={fo(t, at("rules", "Drei") - segStart("rules") + 0.25, d, 0.2)} s="3 REGELN" z={150} y={640} /></Hud> },
  { id: "ruleA", from: w("rules", "Erstens"), el: (t, d) => <>{s3("ruleA", t, d)}<Hud><Clue n="REGEL 1" s="Erst fahren, wenn dahinter Platz ist" o={fo(t, 0.1, d, 0.25)} /></Hud></> },
  { id: "kreuz2", from: w("rules", "Sonst"), el: (t, d) => <Hud><PhotoFull id="kreuz2" t={t} d={d} z0={1.03} z1={1.18} ox={0.5} oy={0.45} /></Hud> },
  { id: "ruleB", from: w("rules", "Zweitens"), el: (t, d) => <>{s3("ruleB", t, d, at("rules", "Gelb") - w("rules", "Zweitens"))}<Hud><Clue n="REGEL 2" s="Gelb oder Rot: stehen bleiben" o={fo(t, 0.1, d, 0.25)} /></Hud></> },
  { id: "realUp", from: w("rules", "Auch"), el: (t, d) => <Hud><Footage t={t} d={d} from={0.2} title="Auch wenn die Schranke noch oben ist" sub="Bahnübergang bei Bad Hersfeld, 2006" /></Hud> },
  { id: "eight2", from: w("rules", "Du"), el: (t, d) => s3("eight", t, d, 19.5) },
  { id: "realTrain", from: w("rules", "Drittens"), el: (t, d) => <Hud><Footage t={t} d={d} from={18.1} title="Regel 3: Nach dem Zug ist vor dem Zug" sub="Bahnübergang bei Bad Hersfeld, 2006" /></Hud> },
  { id: "ruleC", from: w("rules", "Dann"), el: (t, d) => <>{s3("ruleC", t, d, 0.7)}<Hud><Clue n="REGEL 3" s="Schranken unten? Es kommt noch einer" o={fo(t, 0.1, d, 0.25)} /></Hud></> },
  // ---------------------------------------------------------------- harmless
  { id: "gold", from: segStart("harm") - 0.3, xf: 0.45, el: (t, d) => s3("gold", t, d) },
  { id: "goldRail", from: w("harm", "Zwei"), el: (t, d) => s3("goldRail", t, d) },
  { id: "goldDrive", from: w("harm", "ein", 1), el: (t, d) => s3("goldDrive", t, d) },
  { id: "erndte2", from: w("harm", "Und"), xf: 0.25, el: (t, d) => <Hud><PhotoFull id="erndte2" t={t} d={d} z0={1.03} z1={1.17} ox={0.5} oy={0.5} flash={false} /><Tag o={fo(t, 0.35, d, 0.3)} title="ERNDTEBRÜCK · JANUAR 2017" sub="Fahrer schwer verletzt" color={RED} right /></Hud> },
  // ---------------------------------------------------------------- your answer
  { id: "final", from: segStart("final") - 0.35, xf: 0.5, el: (t, d) => { const q = at("final", "Gas") - segStart("final") + 0.35; return <>{s3("finalPov", t, d, 14)}<Hud><Big o={fo(t, q - 0.1, d + 1, 0.2)} s="HÄTTEST DU GAS GEGEBEN?" z={104} y={196} /></Hud></>; } },
  { id: "end", from: w("final", "Schreib"), xf: 0.5, el: (t, d) => <>{s3("mini", t, d)}<Hud><EndCard t={t - 0.3} /></Hud></> },
];
/** every cut builds (throws when a cue word is missing) */
export const checkCuts = () => CUTS.forEach((c) => [0.1, 1, 3].forEach((t) => c.el(t, 2.5)));
export const CUT_LIST = CUTS.map(({ id, from }) => ({ id, from }));
CUTS.forEach((c, i) => { if (i && c.from <= CUTS[i - 1].from + 0.05) throw new Error(`cut order ${c.id}`); });
/** caption cards: one phrase each, long phrases split near the middle before a small word */
const cards = (() => { const out: { text: string; start: number; end: number }[] = []; let cur: typeof WORDS = []; const add = (l: typeof WORDS) => { const len = l.map((x) => x.text).join(" ").length; if (len > 70 && l.length > 5) { let best = 0, bs = 1e9; for (let i = 3; i < l.length - 2; i++) { const left = l.slice(0, i).map((x) => x.text).join(" ").length, s = Math.abs(left - len / 2) - (/^(und|oder|wenn|in|im|auf|der|die|unter|von|ihrem|aus|mit)$/.test(l[i].text) ? 9 : 0); if (s < bs) { bs = s; best = i; } } add(l.slice(0, best)); add(l.slice(best)); } else out.push({ text: l.map((x) => x.text).join(" "), start: l[0].start, end: l[l.length - 1].end }); };
  WORDS.forEach((x, i) => { cur.push(x); const n = WORDS[i + 1]; if (!n || n.seg !== x.seg || (/[.!?:;][“"]?$/.test(x.text) && !/^(19\.|0\.|3\.|12\.|18\.|8\.|26\.)$/.test(x.text)) || (/,[“"]?$/.test(x.text) && cur.map((q) => q.text).join(" ").length > 26) || n.start - x.end > 0.7) { add(cur); cur = []; } }); return out; })();
export const CARDS = cards;
/** film grain: one noise tile, moved every frame */
let GN = ""; const grainUrl = () => { if (GN || typeof document === "undefined") return GN; const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!, im = x.createImageData(512, 512); let q = 2000; const r = () => ((q = (q * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 512 * 512; i++) { const v = 128 + (r() + r() + r() - 1.5) * 118; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return (GN = c.toDataURL("image/png")); };
const Grain: React.FC<{ f: number; k: number }> = ({ f, k }) => <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${k})`, transformOrigin: "0 0", backgroundImage: `url(${grainUrl()})`, backgroundPosition: `${(f * 197) % 512}px ${(f * 331) % 512}px`, mixBlendMode: "overlay", opacity: 0.12 }} />;
const flat = (id: string) => id.startsWith("black") && id !== "black";
export const Bahn: React.FC = () => {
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
        <ClockBar T={t} />
        {card && <div style={{ position: "absolute", left: 80, right: 80, top: 1080 - BAR, height: BAR, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", fontFamily: FONT, fontWeight: 650, fontSize: 42, lineHeight: 1.15, color: "#f2f4f7", opacity: Math.min(1, (t - card.start + 0.03) / 0.12) }}>{card.text}</div>}
        {out > 0 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: out }} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
