// 2D scenes of the Überlingen Short, authored at 1080x1920.
import React from "react";
import { Easing, Img, interpolate, staticFile } from "remotion";
import { BRAND, LogoMark } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace', RED = "#ff3b2f", GRN = "#2ff08a";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], cl);
const pop = (t: number, a: number, d = 0.28) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: Easing.out(Easing.back(1.7)) });
const BG = "radial-gradient(circle at 50% 36%, #14283c 0%, #04080d 72%)";

/** huge command chip: SINKEN / STEIGEN */
export const Command: React.FC<{ up: boolean; t: number; y?: number }> = ({ up, t, y = 300 }) => {
  const k = pop(t, 0, 0.22), c = up ? GRN : RED, a = ((t * 2.2) % 1) * 26 * (up ? -1 : 1);
  return (
    <div style={{ position: "absolute", left: 0, width: 1080, top: y, display: "flex", justifyContent: "center", opacity: Math.min(1, k * 2), transform: `scale(${1.35 - 0.35 * k})` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 34, background: "rgba(4,8,13,0.82)", border: `7px solid ${c}`, borderRadius: 34, padding: "22px 46px 24px 38px", boxShadow: `0 0 70px ${c}66` }}>
        <svg viewBox="0 0 100 130" width={96} height={125} style={{ overflow: "visible", transform: up ? "" : "scaleY(-1)" }}><path d={`M50 ${10 + (up ? a : -a) * 0.4} l0 100 M10 ${52 + (up ? a : -a) * 0.4} l40 -44 40 44`} stroke={c} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div><div style={{ fontFamily: MONO, fontSize: 32, fontWeight: 700, letterSpacing: "0.12em", color: c }}>{up ? "COMPUTER (TCAS)" : "LOTSE"}</div><div style={{ fontFamily: FONT, fontSize: 122, fontWeight: 900, lineHeight: 1, color: "#fff", letterSpacing: "-0.01em" }}>{up ? "STEIGEN!" : "SINKEN!"}</div></div>
      </div>
    </div>
  );
};

export const TollScene: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", inset: 0, background: "#000", fontFamily: FONT, color: "#fff" }}>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 540, textAlign: "center", fontSize: 420, fontWeight: 900, lineHeight: 1, letterSpacing: "-0.02em", opacity: ramp(t, 0, 0.25), transform: `scale(${1.06 - 0.03 * t})` }}>71</div>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 965, textAlign: "center", fontFamily: MONO, fontSize: 44, letterSpacing: "0.34em", textIndent: "0.34em", color: "#c9d0d8", opacity: ramp(t, 0.5, 0.85) }}>MENSCHEN</div>
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 71 }, (_, i) => { const row = Math.floor(i / 18), n = row === 3 ? 17 : 18, x = 540 + ((i % 18) - (n - 1) / 2) * 44, y = 1100 + row * 44;
        return <circle key={i} cx={x} cy={y} r={7.5} fill="#ffd9a0" opacity={ramp(t, 0.1 + i * 0.012, 0.35 + i * 0.012) * (0.78 + 0.22 * Math.sin(t * 5 + i))} />; })}
    </svg>
  </div>
);

/** human or machine: the question as a split screen */
export const WhoScene: React.FC<{ t: number }> = ({ t }) => {
  const a = pop(t, 0.02, 0.35), b = pop(t, 0.16, 0.35), q = pop(t, 0.5, 0.35), bob = Math.sin(t * 6) * 12;
  const Arrow: React.FC<{ c: string; down?: boolean; y: number }> = ({ c, down, y }) => <path d={`M0 ${y + (down ? bob : -bob)} m0 ${down ? -90 : 90} l0 ${down ? 180 : -180} m-62 ${down ? -66 : 66} l62 ${down ? 66 : -66} 62 ${down ? -66 : 66}`} stroke={c} strokeWidth={34} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, background: "#04080d", fontFamily: FONT }}>
      <defs>
        <linearGradient id="wr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a1210" /><stop offset="1" stopColor="#120507" /></linearGradient>
        <linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#04130f" /><stop offset="1" stopColor="#0b4a30" /></linearGradient>
      </defs>
      <g transform={`translate(${-560 * (1 - a)} 0)`}>
        <path d="M0 0 L620 0 L460 1920 L0 1920 Z" fill="url(#wr)" />
        <g transform="translate(262 640)"> {/* controller with headset */}
          <path d="M-170 250 C-170 110 -90 78 0 78 C90 78 170 110 170 250 Z" fill="#7d9cc4" /><rect x={-36} y={40} width={72} height={60} rx={24} fill="#d9a98a" />
          <ellipse cx={0} cy={-34} rx={88} ry={104} fill="#e3b596" /><path d="M-92 -44 C-96 -168 96 -168 92 -44 C60 -92 -60 -92 -92 -44 Z" fill="#4a3626" />
          <path d="M-100 -30 C-104 -190 104 -190 100 -30" stroke="#14181d" strokeWidth={16} fill="none" /><rect x={-118} y={-62} width={38} height={72} rx={17} fill="#14181d" /><rect x={80} y={-62} width={38} height={72} rx={17} fill="#14181d" /><path d="M-100 6 C-96 56 -60 62 -28 56" stroke="#14181d" strokeWidth={9} fill="none" /><circle cx={-24} cy={55} r={11} fill="#14181d" />
          <circle cx={-32} cy={-28} r={10} fill="#1a1a1a" /><circle cx={32} cy={-28} r={10} fill="#1a1a1a" /><ellipse cx={0} cy={36} rx={15} ry={11} fill="#5a2520" />
        </g>
        <text x={262} y={420} textAnchor="middle" fill="#fff" fontSize={76} fontWeight={900}>MENSCH</text>
        <g transform="translate(262 1060)"><Arrow c={RED} down y={0} /></g>
        <text x={250} y={1238} textAnchor="middle" fill={RED} fontSize={64} fontWeight={900}>SINKEN</text>
      </g>
      <g transform={`translate(${560 * (1 - b)} 0)`}>
        <path d="M640 0 L1080 0 L1080 1920 L480 1920 Z" fill="url(#wg)" />
        <g transform="translate(822 660)"> {/* TCAS display */}
          <rect x={-172} y={-172} width={344} height={344} rx={30} fill="#0a0f14" stroke="#5d6b78" strokeWidth={8} /><circle r={130} fill="none" stroke="#8d9aa8" strokeWidth={4} />
          <path d="M-86 86 A122 122 0 0 1 -119 -30" transform="rotate(-20)" stroke="#e02418" strokeWidth={24} fill="none" /><path d="M-110 -52 A122 122 0 0 1 -30 -118" stroke={GRN} strokeWidth={26} fill="none" />
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-104} x2={0} y2={-88} stroke="#dfe7ef" strokeWidth={5} transform={`rotate(${i * 30})`} />)}
          <line x1={0} y1={0} x2={-78} y2={-54} stroke="#fff" strokeWidth={10} strokeLinecap="round" /><circle r={12} fill="#fff" />
        </g>
        <text x={838} y={420} textAnchor="middle" fill="#fff" fontSize={76} fontWeight={900}>MASCHINE</text>
        <g transform="translate(812 1060)"><Arrow c={GRN} y={0} /></g>
        <text x={800} y={1238} textAnchor="middle" fill={GRN} fontSize={64} fontWeight={900}>STEIGEN</text>
      </g>
      <path d="M630 0 L470 1920" stroke="#fff" strokeWidth={10} opacity={a} />
      <g transform={`translate(545 1010) scale(${q}) rotate(${Math.sin(t * 5) * 4})`}><circle r={104} fill="#fff" /><text y={56} textAnchor="middle" fill="#0a0f14" fontSize={168} fontWeight={900}>?</text></g>
    </svg>
  );
};

export const LongScene: React.FC<{ t: number }> = ({ t }) => {
  const k = pop(t, 0.05, 0.4), a = Math.sin(t * 7) * 14;
  return (
    <div style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT, color: "#fff" }}>
      <div style={{ position: "absolute", left: 80, top: 236, fontFamily: MONO, fontSize: 32, letterSpacing: "0.14em", color: BRAND.amber, fontWeight: 700, opacity: ramp(t, 0.1, 0.4) }}>DAS LANGE VIDEO</div>
      <div style={{ position: "absolute", left: 80, top: 286, fontSize: 84, fontWeight: 850, lineHeight: 1.02, letterSpacing: "-0.015em", opacity: ramp(t, 0.15, 0.45) }}>Die ganze<br />Geschichte</div>
      <div style={{ position: "absolute", left: 80, top: 540, width: 920, borderRadius: 30, overflow: "hidden", background: "#0d141c", boxShadow: "0 40px 90px rgba(0,0,0,0.6)", transform: `translateY(${(1 - k) * 160}px) scale(${0.86 + 0.14 * k})`, opacity: Math.min(1, k * 1.4) }}>
        <Img src={staticFile("ueberlingen/thumb.jpg")} style={{ width: 920, height: 517, display: "block", transform: `scale(${1 + t * 0.012})` }} />
        <div style={{ position: "absolute", right: 20, top: 452, background: "rgba(0,0,0,0.85)", borderRadius: 8, padding: "4px 12px", fontSize: 30, fontWeight: 700 }}>3:27</div>
        <div style={{ height: 8, background: "#39434e", position: "relative" }}><div style={{ position: "absolute", inset: 0, width: `${Math.min(100, 6 + t * 16)}%`, background: BRAND.red }} /></div>
        <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "22px 24px 26px" }}>
          <svg viewBox="-50 -50 100 100" width={78} height={78} style={{ flex: "none" }}><LogoMark size={48} /></svg>
          <div><div style={{ fontSize: 36, fontWeight: 750, lineHeight: 1.12 }}>Der Flugzeugabsturz von Überlingen</div><div style={{ fontSize: 28, color: "#9aa6b5", marginTop: 4 }}>Die Sekunde Davor · 3D-Rekonstruktion</div></div>
        </div>
      </div>
      <svg viewBox="0 0 120 150" width={110} height={138} style={{ position: "absolute", left: 485, top: 1450 + a, opacity: ramp(t, 0.9, 1.2) }}><path d="M60 8 L60 128 M14 84 L60 132 L106 84" stroke={BRAND.red} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
};

export const SubScene: React.FC<{ t: number; click: number }> = ({ t, click }) => {
  const k = pop(t, 0, 0.35), b = pop(t, 0.25, 0.35), on = t > click, pr = Math.max(0, 1 - Math.abs(t - click) / 0.12);
  const cur = interpolate(t, [click - 0.75, click - 0.08], [1, 0], { ...cl, easing: Easing.inOut(Easing.cubic) }), q = ramp(t, click + 0.45, click + 0.9);
  return (
    <div style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT, color: "#fff", textAlign: "center" }}>
      <svg viewBox="-170 -170 340 340" width={330} height={330} style={{ position: "absolute", left: 375, top: 300, transform: `scale(${k})` }}><LogoMark size={160} /></svg>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 672, fontSize: 82, fontWeight: 900, letterSpacing: "-0.01em", opacity: ramp(t, 0.15, 0.4) }}>Die Sekunde Davor</div>
      <div style={{ position: "absolute", left: 270, top: 812, width: 540, height: 132, borderRadius: 66, background: on ? "#2a333d" : BRAND.red, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontSize: 56, fontWeight: 800, transform: `scale(${b * (1 - 0.07 * pr)})`, boxShadow: on ? "none" : "0 14px 50px rgba(255,59,47,0.45)" }}>
        {on && <svg viewBox="0 0 40 40" width={50} height={50}><path d="M6 21 L16 31 L35 9" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}{on ? "Abonniert" : "Abonnieren"}
      </div>
      <svg viewBox="0 0 60 80" width={96} height={128} style={{ position: "absolute", left: 640 + cur * 230, top: 896 + cur * 330, opacity: t > click - 0.75 && t < click + 0.5 ? 1 : 0, transform: `scale(${1 - 0.14 * pr})`, transformOrigin: "10% 10%" }}><path d="M6 4 L6 60 L20 47 L30 72 L41 67 L31 43 L50 42 Z" fill="#fff" stroke="#10161d" strokeWidth={4} strokeLinejoin="round" /></svg>
      <div style={{ position: "absolute", left: 70, width: 940, top: 1050, fontSize: 74, fontWeight: 850, lineHeight: 1.1, letterSpacing: "-0.01em", opacity: q, transform: `translateY(${(1 - q) * 20}px)` }}>Wem hättest du<br />geglaubt?<div style={{ marginTop: 26, fontSize: 54, fontWeight: 900 }}><span style={{ color: RED }}>▼ Mensch</span><span style={{ color: "#6d7a88" }}>  oder  </span><span style={{ color: GRN }}>▲ Maschine</span></div></div>
    </div>
  );
};
