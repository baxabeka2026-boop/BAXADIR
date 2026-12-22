// 2D scenes of the Eschede Short, authored at 1080x1920. Everything important stays above y 1330 and left of x 940
// (the Shorts UI covers the bottom and the right edge).
import React from "react";
import { Img, interpolate, staticFile, Easing } from "remotion";
import { C, FONT, MONO, T, ramp } from "./Diagrams";
import { BRAND, LogoMark } from "../lathen/Brand";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const pop = (t: number, a: number, d = 0.28) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: Easing.out(Easing.back(1.7)) });
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, background: C.bg }}>
    <defs>
      <radialGradient id="svg0" cx="50%" cy="42%" r="70%"><stop offset="0%" stopColor="#0f2a42" /><stop offset="100%" stopColor="#040b13" /></radialGradient>
      <pattern id="sg" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0 L0 0 0 60" fill="none" stroke="#16344f" strokeWidth="1.5" /></pattern>
      <pattern id="sh" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="16" stroke={C.ink} strokeWidth="2.5" opacity="0.3" /></pattern>
      <linearGradient id="stl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cfd8e0" /><stop offset="0.5" stopColor="#8d9aa6" /><stop offset="1" stopColor="#5d6a76" /></linearGradient>
      <filter id="sgl" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    <rect width="1080" height="1920" fill="url(#svg0)" /><rect width="1080" height="1920" fill="url(#sg)" />
    {children}
  </svg>
);

/** the tyre in cut-away: the crack grows from the inner face; a fingernail next to it for scale */
const CRACK = "M0 0 L16 -34 L-6 -62 L18 -98 L2 -128 L16 -152";
export const CrackScene: React.FC<{ t: number; nail: number; ask?: boolean }> = ({ t, nail, ask }) => {
  const g = ask ? 1 : ramp(t, 0.1, 1.0), z = ask ? 1.02 + t * 0.03 : interpolate(t, [0, 0.45, 3], [1.28, 1, 1.06], { ...cl, easing: Easing.out(Easing.cubic) });
  const cx = 540, cy = 2050, R = 1420, th = 300; // big circle: we look at the crown of the wheel
  const ring = (r0: number, r1: number) => `M${cx - r1} ${cy} A${r1} ${r1} 0 0 1 ${cx + r1} ${cy} L${cx + r0} ${cy} A${r0} ${r0} 0 0 0 ${cx - r0} ${cy} Z`;
  const k = ask ? 0 : pop(t, nail, 0.35), ox = cx - 150, oy = cy - (R - th) - 4;
  const lens = ask ? interpolate(t, [0, 1.5], [0, 1], { ...cl, easing: Easing.inOut(Easing.cubic) }) : 0;
  return (
    <Svg>
      <g transform={`translate(540 760) scale(${z}) translate(-540 -760)`}>
        <path d={ring(0, R - th - 62)} fill="#0c1f31" /><path d={ring(0, R - th - 62)} fill="url(#sh)" />
        <path d={ring(R - th - 62, R - th)} fill="#17191c" stroke={C.amber} strokeWidth={4} />
        <path d={ring(R - th, R)} fill="url(#stl)" stroke="#e9f2fa" strokeWidth={5} />
        <g transform={`translate(${ox} ${oy}) scale(${ask ? 1.05 : 0.62})`}>
          <path d={CRACK} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} stroke="#1a0503" strokeWidth={20} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={CRACK} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - g} stroke={C.red} strokeWidth={9} fill="none" strokeLinejoin="round" strokeLinecap="round" filter="url(#sgl)" />
        </g>
        {k > 0 && <g transform={`translate(${cx + 175} ${oy - 78}) scale(${k * 1.25})`}>
          {/* fingertip */}
          <path d="M-100 330 L-100 -20 C-100 -150 100 -150 100 -20 L100 330 Z" fill="#dba888" stroke="#8d5b40" strokeWidth={5} />
          <path d="M-70 60 L-70 -28 C-70 -118 70 -118 70 -28 L70 60 C40 82 -40 82 -70 60 Z" fill="#f6d5c6" stroke="#b67d64" strokeWidth={4} />
          <path d="M-66 -38 C-60 -112 60 -112 66 -38 C40 -62 -40 -62 -66 -38 Z" fill="#fffaf5" />
          <path d="M-60 190 C-20 206 20 206 60 190 M-54 220 C-18 234 18 234 54 220" stroke="#b67d64" strokeWidth={4} fill="none" />
        </g>}
      </g>
      {!ask && <g opacity={ramp(t, 0.15, 0.5)}>
        <T x={80} y={290} s="RADREIFEN · INNENSEITE" z={32} c={C.amber} mono ls={0.12} />
        <rect x={80} y={312} width={110} height={5} fill={C.amber} />
        <T x={80} y={392} s="Der Riss" z={76} c={C.white} w={850} ls={-0.01} />
      </g>}
      {ask && <g>
        <g transform={`translate(${880 - lens * 480} ${420 + lens * 370})`}>
          <circle r={190} fill="rgba(160,215,255,0.13)" stroke="#e9eef4" strokeWidth={20} /><circle r={190} fill="none" stroke="#5c6875" strokeWidth={5} />
          <path d="M-120 -90 A150 150 0 0 1 -10 -148" stroke="#fff" strokeWidth={12} strokeLinecap="round" fill="none" opacity={0.7} />
          <line x1={142} y1={142} x2={300} y2={300} stroke="#2c343d" strokeWidth={52} strokeLinecap="round" /><line x1={150} y1={150} x2={292} y2={292} stroke="#66727f" strokeWidth={14} strokeLinecap="round" />
        </g>
        <T x={80} y={290} s="DIE PRÜFUNG" z={32} c={C.amber} mono ls={0.12} o={ramp(t, 0.1, 0.4)} />
        <T x={80} y={392} s="Wer hätte es" z={76} c={C.white} w={850} ls={-0.01} o={ramp(t, 0.15, 0.45)} />
        <T x={80} y={474} s="sehen müssen?" z={76} c={C.white} w={850} ls={-0.01} o={ramp(t, 0.25, 0.55)} />
      </g>}
    </Svg>
  );
};

/** 101 lights */
export const TollScene: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", inset: 0, background: "#000", fontFamily: FONT, color: "#fff" }}>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 560, textAlign: "center", fontSize: 380, fontWeight: 900, lineHeight: 1, letterSpacing: "-0.02em", opacity: ramp(t, 0, 0.25), transform: `scale(${1.06 - 0.03 * t})` }}>101</div>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 950, textAlign: "center", fontFamily: MONO, fontSize: 44, letterSpacing: "0.34em", textIndent: "0.34em", color: "#c9d0d8", opacity: ramp(t, 0.9, 1.25) }}>MENSCHEN</div>
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 101 }, (_, i) => { const row = Math.floor(i / 21), n = row === 4 ? 17 : 21, x = 540 + ((i % 21) - (n - 1) / 2) * 40, y = 1090 + row * 40;
        return <circle key={i} cx={x} cy={y} r={7} fill="#ffd9a0" opacity={ramp(t, 0.1 + i * 0.012, 0.35 + i * 0.012) * (0.78 + 0.22 * Math.sin(t * 5 + i))} />; })}
    </svg>
  </div>
);

/** the long video as a player card, arrow down to where Shorts shows the linked video */
export const LongScene: React.FC<{ t: number; out: number }> = ({ t, out }) => {
  const k = pop(t, 0.05, 0.4), a = Math.sin(t * 7) * 14;
  return (
    <div style={{ position: "absolute", inset: 0, width: 1080, height: 1920, background: "radial-gradient(circle at 50% 36%, #14283c 0%, #04080d 72%)", fontFamily: FONT, color: "#fff", opacity: 1 - out }}>
      <div style={{ position: "absolute", left: 80, top: 236, fontFamily: MONO, fontSize: 32, letterSpacing: "0.14em", color: BRAND.amber, fontWeight: 700, opacity: ramp(t, 0.1, 0.4) }}>DAS LANGE VIDEO</div>
      <div style={{ position: "absolute", left: 80, top: 286, fontSize: 84, fontWeight: 850, lineHeight: 1.02, letterSpacing: "-0.015em", opacity: ramp(t, 0.15, 0.45) }}>Die ganze<br />Geschichte</div>
      <div style={{ position: "absolute", left: 80, top: 540, width: 920, borderRadius: 30, overflow: "hidden", background: "#0d141c", boxShadow: "0 40px 90px rgba(0,0,0,0.6)", transform: `translateY(${(1 - k) * 160}px) scale(${0.86 + 0.14 * k})`, opacity: Math.min(1, k * 1.4) }}>
        <Img src={staticFile("eschede/thumb.jpg")} style={{ width: 920, height: 517, display: "block", transform: `scale(${1 + t * 0.012})` }} />
        <div style={{ position: "absolute", right: 20, top: 452, background: "rgba(0,0,0,0.85)", borderRadius: 8, padding: "4px 12px", fontSize: 30, fontWeight: 700 }}>5:36</div>
        <div style={{ height: 8, background: "#39434e", position: "relative" }}><div style={{ position: "absolute", inset: 0, width: `${Math.min(100, 6 + t * 16)}%`, background: BRAND.red }} /></div>
        <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "22px 24px 26px" }}>
          <svg viewBox="-50 -50 100 100" width={78} height={78} style={{ flex: "none" }}><LogoMark size={48} /></svg>
          <div><div style={{ fontSize: 36, fontWeight: 750, lineHeight: 1.12 }}>Das ICE-Unglück von Eschede</div><div style={{ fontSize: 28, color: "#9aa6b5", marginTop: 4 }}>Die Sekunde Davor · 3D-Rekonstruktion</div></div>
        </div>
      </div>
      <svg viewBox="0 0 120 150" width={110} height={138} style={{ position: "absolute", left: 485, top: 1450 + a, opacity: ramp(t, 0.9, 1.2) }}><path d="M60 8 L60 128 M14 84 L60 132 L106 84" stroke={BRAND.red} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
};

/** subscribe + the open question that stays on screen */
export const SubScene: React.FC<{ t: number; click: number }> = ({ t, click }) => {
  const k = pop(t, 0, 0.35), b = pop(t, 0.25, 0.35), on = t > click, pr = Math.max(0, 1 - Math.abs(t - click) / 0.12);
  const cur = interpolate(t, [click - 0.75, click - 0.08], [1, 0], { ...cl, easing: Easing.inOut(Easing.cubic) }), q = ramp(t, click + 0.45, click + 0.9);
  return (
    <div style={{ position: "absolute", inset: 0, width: 1080, height: 1920, background: "radial-gradient(circle at 50% 36%, #14283c 0%, #04080d 72%)", fontFamily: FONT, color: "#fff", textAlign: "center" }}>
      <svg viewBox="-170 -170 340 340" width={330} height={330} style={{ position: "absolute", left: 375, top: 300, transform: `scale(${k})` }}><LogoMark size={160} /></svg>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 672, fontSize: 82, fontWeight: 900, letterSpacing: "-0.01em", opacity: ramp(t, 0.15, 0.4) }}>Die Sekunde Davor</div>
      <div style={{ position: "absolute", left: 270, top: 812, width: 540, height: 132, borderRadius: 66, background: on ? "#2a333d" : BRAND.red, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontSize: 56, fontWeight: 800, transform: `scale(${b * (1 - 0.07 * pr)})`, boxShadow: on ? "none" : "0 14px 50px rgba(255,59,47,0.45)" }}>
        {on && <svg viewBox="0 0 40 40" width={50} height={50}><path d="M6 21 L16 31 L35 9" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}{on ? "Abonniert" : "Abonnieren"}
      </div>
      <svg viewBox="0 0 60 80" width={96} height={128} style={{ position: "absolute", left: 640 + cur * 230, top: 896 + cur * 330, opacity: t > click - 0.75 && t < click + 0.5 ? 1 : 0, transform: `scale(${1 - 0.14 * pr})`, transformOrigin: "10% 10%" }}><path d="M6 4 L6 60 L20 47 L30 72 L41 67 L31 43 L50 42 Z" fill="#fff" stroke="#10161d" strokeWidth={4} strokeLinejoin="round" /></svg>
      <div style={{ position: "absolute", left: 70, width: 940, top: 1060, fontSize: 70, fontWeight: 850, lineHeight: 1.1, letterSpacing: "-0.01em", opacity: q, transform: `translateY(${(1 - q) * 20}px)` }}>Warum hielt der Zug<br /><span style={{ color: BRAND.amber }}>nicht</span> an?</div>
    </div>
  );
};
