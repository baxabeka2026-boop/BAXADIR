// Flat 9:16 scenes of the Wuppertal Short: toll, chain of errors, hand-over to the long video, subscribe, question card. Authored at 1080 x 1920.
import React from "react";
import { Easing, Img, interpolate, staticFile } from "remotion";
import { BRAND, LogoMark } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace', BG = "radial-gradient(ellipse 90% 70% at 50% 42%, #10202f 0%, #070d15 62%, #04070c 100%)", RED = "#ff5a4a";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...cl, easing: Easing.inOut(Easing.cubic) });
const pop = (t: number, a: number, d: number) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: Easing.out(Easing.back(1.5)) });
const Full: React.FC<{ children: React.ReactNode }> = ({ children }) => <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT }}>{children}</svg>;

/** five candles, 47 lights: calm, no victims */
export const ShortToll: React.FC<{ t: number; b: number }> = ({ t, b }) => { const q = ramp(t, b - 0.05, b + 0.35); return (<Full>
  <g opacity={ramp(t, 0.02, 0.35)}><text x={540} y={620} textAnchor="middle" fill="#fff" fontSize={360} fontWeight={900}>5</text><text x={540} y={730} textAnchor="middle" fill={RED} fontSize={84} fontWeight={900} letterSpacing="0.08em">TOTE</text></g>
  {Array.from({ length: 5 }, (_, i) => { const x = 540 + (i - 2) * 118, f = 0.84 + 0.16 * Math.sin(t * 9 + i * 1.9); return <g key={i} transform={`translate(${x} 880)`} opacity={ramp(t, 0.15 + i * 0.07, 0.5 + i * 0.07)}><circle r={62} fill="#ff9a3a" opacity={0.14 * f} /><path d={`M0 ${-38 * f} C15 -12 16 6 0 15 C-16 6 -15 -12 0 ${-38 * f} Z`} fill="#ffdf9e" /><rect x={-22} y={20} width={44} height={62} rx={7} fill="#b5382c" /></g>; })}
  <g opacity={q} transform={`translate(0 ${(1 - q) * 26})`}><text x={540} y={1190} textAnchor="middle" fill={BRAND.amber} fontSize={190} fontWeight={900}>47</text><text x={540} y={1270} textAnchor="middle" fill={BRAND.amber} fontSize={62} fontWeight={850} letterSpacing="0.08em">VERLETZTE</text>
    {Array.from({ length: 47 }, (_, i) => { const r = Math.floor(i / 16), n = r === 2 ? 15 : 16, x = 540 + ((i % 16) - (n - 1) / 2) * 50; return <circle key={i} cx={x} cy={1350 + r * 46} r={12} fill={BRAND.amber} opacity={ramp(t, b + 0.1 + i * 0.012, b + 0.3 + i * 0.012) * 0.9} />; })}</g></Full>); };

/** not one mistake: a chain of four links */
export const ShortChain: React.FC<{ t: number; no: number; chain: number }> = ({ t, no, chain }) => { const x = ramp(t, no, no + 0.28), out = ramp(t, chain - 0.35, chain - 0.05), L = ["Die Zeit", "Die Aufgabe", "Die Kontrolle", "Der erste Zug"], on = L.map((_, i) => pop(t, chain + i * 0.24, 0.3));
  return (<Full><text x={80} y={262} fill={BRAND.amber} fontFamily={MONO} fontSize={32} fontWeight={700} letterSpacing="0.12em">DIE ERMITTLER</text><rect x={80} y={282} width={110} height={5} fill={BRAND.amber} />
    <text x={80} y={372} fill="#fff" fontSize={80} fontWeight={850} letterSpacing="-0.015em">{t < chain - 0.05 ? "Nur ein Fehler?" : "4 Fehler. 1 Kette."}</text>
    <g opacity={ramp(t, 0.05, 0.3) * (1 - out)} transform={`translate(540 850) scale(${1 - 0.15 * out})`}><circle r={250} fill="none" stroke={x > 0 ? RED : "#fff"} strokeWidth={18} /><text y={-6} textAnchor="middle" fill="#fff" fontSize={150} fontWeight={900}>EIN</text><text y={104} textAnchor="middle" fill="#fff" fontSize={96} fontWeight={900}>FEHLER</text><path d="M-177 177 L177 -177" stroke={RED} strokeWidth={26} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - x} opacity={x > 0 ? 1 : 0} /></g>
    {L.map((s, i) => { const y = 560 + i * 200, k = on[i]; return (<g key={s} opacity={Math.min(1, k)} transform={`translate(${(1 - k) * -60} 0)`}>{i < 3 && <ellipse cx={250} cy={y + 100} rx={27} ry={62} fill="none" stroke="#5d748c" strokeWidth={20} opacity={Math.min(1, on[i + 1])} />}<ellipse cx={250} cy={y} rx={104} ry={72} fill="#0a1420" stroke="#060a10" strokeWidth={36} /><ellipse cx={250} cy={y} rx={104} ry={72} fill="none" stroke={BRAND.amber} strokeWidth={21} /><text x={250} y={y + 25} textAnchor="middle" fill="#fff" fontSize={70} fontWeight={900}>{i + 1}</text><text x={418} y={y + 26} fill="#fff" fontSize={76} fontWeight={850} letterSpacing="-0.01em">{s}</text></g>); })}</Full>); };

export const ShortLong: React.FC<{ t: number }> = ({ t }) => { const k = pop(t, 0.05, 0.4), a = Math.sin(t * 7) * 14; return (
  <div style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT, color: "#fff" }}>
    <div style={{ position: "absolute", left: 80, top: 236, fontFamily: MONO, fontSize: 32, letterSpacing: "0.14em", color: BRAND.amber, fontWeight: 700, opacity: ramp(t, 0.1, 0.4) }}>DAS LANGE VIDEO</div>
    <div style={{ position: "absolute", left: 80, top: 286, fontSize: 84, fontWeight: 850, lineHeight: 1.02, letterSpacing: "-0.015em", opacity: ramp(t, 0.15, 0.45) }}>Alle vier Spuren</div>
    <div style={{ position: "absolute", left: 80, top: 460, width: 920, borderRadius: 30, overflow: "hidden", background: "#0d141c", boxShadow: "0 40px 90px rgba(0,0,0,0.6)", transform: `translateY(${(1 - k) * 160}px) scale(${0.86 + 0.14 * k})`, opacity: Math.min(1, k * 1.4) }}>
      <div style={{ width: 920, height: 517, overflow: "hidden" }}><Img src={staticFile("wuppertal/thumb.jpg")} style={{ width: 920, height: 517, display: "block", transform: `scale(${1 + t * 0.012})` }} /></div>
      <div style={{ position: "absolute", right: 20, top: 452, background: "rgba(0,0,0,0.85)", borderRadius: 8, padding: "4px 12px", fontSize: 30, fontWeight: 700 }}>2:52</div>
      <div style={{ height: 8, background: "#39434e", position: "relative" }}><div style={{ position: "absolute", inset: 0, width: `${Math.min(100, 6 + t * 14)}%`, background: BRAND.red }} /></div>
      <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "22px 24px 26px" }}><svg viewBox="-50 -50 100 100" width={78} height={78} style={{ flex: "none" }}><LogoMark size={48} /></svg><div><div style={{ fontSize: 38, fontWeight: 750, lineHeight: 1.12 }}>Das Schwebebahn-Unglück 1999</div><div style={{ fontSize: 28, color: "#9aa6b5", marginTop: 4 }}>Die Sekunde Davor · 3D-Rekonstruktion</div></div></div>
    </div>
    <svg viewBox="0 0 120 150" width={110} height={138} style={{ position: "absolute", left: 485, top: 1450 + a, opacity: ramp(t, 0.9, 1.2) }}><path d="M60 8 L60 128 M14 84 L60 132 L106 84" stroke={BRAND.red} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>); };

export const ShortSub: React.FC<{ t: number; click: number }> = ({ t, click }) => { const k = pop(t, 0, 0.32), b = pop(t, 0.18, 0.32), on = t > click, pr = Math.max(0, 1 - Math.abs(t - click) / 0.12), cur = interpolate(t, [click - 0.65, click - 0.08], [1, 0], { ...cl, easing: Easing.inOut(Easing.cubic) }); return (
  <div style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT, color: "#fff", textAlign: "center" }}>
    <svg viewBox="-170 -170 340 340" width={330} height={330} style={{ position: "absolute", left: 375, top: 380, transform: `scale(${k})` }}><LogoMark size={160} /></svg>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 752, fontSize: 88, fontWeight: 900, letterSpacing: "-0.01em", opacity: ramp(t, 0.1, 0.32) }}>Die Sekunde Davor</div>
    <div style={{ position: "absolute", left: 240, top: 906, width: 600, height: 146, borderRadius: 73, background: on ? "#2a333d" : BRAND.red, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontSize: 62, fontWeight: 800, transform: `scale(${b * (1 - 0.07 * pr)})`, boxShadow: on ? "none" : "0 14px 50px rgba(255,59,47,0.45)" }}>{on && <svg viewBox="0 0 40 40" width={54} height={54}><path d="M6 21 L16 31 L35 9" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}{on ? "Abonniert" : "Abonnieren"}</div>
    <svg viewBox="0 0 60 80" width={96} height={128} style={{ position: "absolute", left: 660 + cur * 230, top: 1000 + cur * 300, opacity: t > click - 0.65 ? 1 : 0, transform: `scale(${1 - 0.14 * pr})`, transformOrigin: "10% 10%" }}><path d="M6 4 L6 60 L20 47 L30 72 L41 67 L31 43 L50 42 Z" fill="#fff" stroke="#10161d" strokeWidth={4} strokeLinejoin="round" /></svg>
  </div>); };

/** a comment box that types the viewer's answer */
export const ShortAsk: React.FC<{ t: number }> = ({ t }) => { const k = pop(t, 0.1, 0.35), s = "Ich glaube, …".slice(0, Math.max(0, Math.floor((t - 0.7) * 11))); return (
  <div style={{ position: "absolute", left: 80, width: 920, top: 1500, height: 128, borderRadius: 64, background: "rgba(10,14,20,0.82)", border: "3px solid rgba(255,255,255,0.35)", display: "flex", alignItems: "center", gap: 24, padding: "0 34px", boxSizing: "border-box", fontFamily: FONT, color: "#fff", fontSize: 44, fontWeight: 600, transform: `translateY(${(1 - k) * 60}px)`, opacity: Math.min(1, k) }}><div style={{ width: 72, height: 72, borderRadius: 36, background: BRAND.amber, flex: "none" }} /><span style={{ color: s ? "#fff" : "#a9b4c0" }}>{s || "Kommentieren …"}</span>{s && <span style={{ width: 4, height: 50, background: "#fff", opacity: Math.sin(t * 9) > 0 ? 1 : 0, marginLeft: -16 }} />}</div>); };
