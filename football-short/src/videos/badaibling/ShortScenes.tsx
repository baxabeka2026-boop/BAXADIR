// 2D scenes of the Bad Aibling Short, authored at 1080x1920.
import React from "react";
import { Easing, Img, interpolate, staticFile } from "remotion";
import { BRAND, LogoMark } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace', RED = "#ff3b2f", BLUE = "#58a6ff", AMB = "#ffb547";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], cl);
const pop = (t: number, a: number, d = 0.28) => interpolate(t, [a, a + d], [0, 1], { ...cl, easing: Easing.out(Easing.back(1.7)) });
const BG = "radial-gradient(circle at 50% 42%, #17304a 0%, #04080d 74%)";
const Grid: React.FC = () => <g stroke="#2a4a68" strokeWidth={2} opacity={0.28}>{Array.from({ length: 13 }, (_, i) => <line key={i} x1={i * 90} y1={0} x2={i * 90} y2={1920} />)}{Array.from({ length: 22 }, (_, i) => <line key={`h${i}`} x1={0} y1={i * 90} x2={1080} y2={i * 90} />)}</g>;

/** top view of a train car row, pointing up */
const TrainTop: React.FC<{ c: string }> = ({ c }) => (
  <g>
    <path d="M-150 -190 L-40 0 L40 0 L150 -190 Z" transform="translate(0 -92)" fill="#fff6dc" opacity={0.22} />
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(0 ${i * 128})`}><rect x={-34} y={i ? -58 : -40} width={68} height={i ? 118 : 100} rx={12} fill="#eef2f6" stroke={c} strokeWidth={9} /><rect x={-18} y={-20} width={36} height={56} rx={6} fill="#aab6c3" /></g>)}
    <path d="M-34 -38 C-34 -80 -18 -94 0 -94 C18 -94 34 -80 34 -38 Z" fill="#eef2f6" stroke={c} strokeWidth={9} /><path d="M-20 -46 C-18 -70 -10 -76 0 -76 C10 -76 18 -70 20 -46 Z" fill="#10161d" />
  </g>
);
const PX = (y: number) => 650 + 215 * Math.cos((y - 330) / 330), DX = (y: number) => (-215 / 330) * Math.sin((y - 330) / 330);
/** one track, two trains (schematic top view) */
export const TrackScene: React.FC<{ t: number; two: number }> = ({ t, two }) => {
  const draw = ramp(t, 0, 0.5), y0 = 1960, line = Array.from({ length: 111 }, (_, i) => y0 - i * 20).filter((y) => y > y0 - draw * 2220), rail = (o: number) => line.map((y, i) => { const a = Math.atan(DX(y)); return `${i ? "L" : "M"}${PX(y) + o * Math.cos(a)} ${y - o * Math.sin(a)}`; }).join(" ");
  const k = pop(t, two, 0.3), ya = 1500 - (t - two) * 92, yb = 640 + (t - two) * 92, mid = (ya - 94 + yb + 94) / 2, ring = pop(t, two + 0.3, 0.3);
  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT }}>
      <Grid />
      {line.filter((_, i) => i % 2 === 0).map((y) => <g key={y} transform={`translate(${PX(y)} ${y}) rotate(${(-Math.atan(DX(y)) * 180) / Math.PI})`}><rect x={-62} y={-7} width={124} height={14} rx={3} fill="#4b5a6a" /></g>)}
      <path d={rail(-38)} stroke="#dfe7ef" strokeWidth={9} fill="none" /><path d={rail(38)} stroke="#dfe7ef" strokeWidth={9} fill="none" />
      <g opacity={Math.min(1, k * 1.5)} transform={`translate(${PX(ya)} ${ya}) rotate(${(-Math.atan(DX(ya)) * 180) / Math.PI}) scale(${0.8 + 0.2 * k})`}><TrainTop c={BLUE} /></g>
      <g opacity={Math.min(1, k * 1.5)} transform={`translate(${PX(yb)} ${yb}) rotate(${180 - (Math.atan(DX(yb)) * 180) / Math.PI}) scale(${0.8 + 0.2 * k})`}><TrainTop c={AMB} /></g>
      <ellipse cx={PX(mid)} cy={mid} rx={190 * ring} ry={215 * ring} fill="none" stroke={RED} strokeWidth={14} opacity={Math.min(1, ring)} strokeDasharray="1300" strokeDashoffset={1300 * (1 - ramp(t, two + 0.3, two + 0.7))} />
    </svg>
  );
};

/** emergency call to the wrong receiver */
export const CallScene: React.FC<{ t: number; wrong: number }> = ({ t, wrong }) => {
  const w = pop(t, wrong, 0.2), keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"], sh = t > wrong ? Math.sin((t - wrong) * 70) * 14 * Math.max(0, 1 - (t - wrong) / 0.35) : 0, fx = interpolate(t, [0.05, wrong - 0.05], [260, 0], { ...cl, easing: Easing.inOut(Easing.cubic) });
  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT }}>
      <Grid />
      <g transform={`translate(${sh} 0)`}>
        <rect x={250} y={450} width={580} height={790} rx={44} fill="#0b1118" stroke="#3b5168" strokeWidth={5} /><rect x={296} y={492} width={488} height={128} rx={18} fill={t > wrong ? "#3a0d0d" : "#0f2a1f"} />
        <text x={540} y={578} textAnchor="middle" fill={t > wrong ? "#ff8a80" : "#8dffc4"} fontSize={58} fontWeight={850} letterSpacing={2}>{t > wrong ? "FALSCHER RUF" : "NOTRUF …"}</text>
        {keys.map((s, i) => { const x = 370 + (i % 3) * 170, y = 712 + Math.floor(i / 3) * 142, hit = i === 7, on = hit && t > wrong; return <g key={s} transform={`translate(${x} ${y + (on ? 6 : 0)})`}><rect x={-68} y={-56} width={136} height={112} rx={22} fill={on ? RED : "#1c2937"} stroke={on ? "#ffb3ad" : "#3b5168"} strokeWidth={4} /><text y={21} textAnchor="middle" fill="#fff" fontSize={60} fontWeight={800}>{s}</text></g>; })}
        <g transform={`translate(${540 + fx} ${1060 + fx * 1.4})`}><path d="M-6 10 C-30 -6 -34 -46 -4 -50 C22 -50 30 -28 34 0 L48 70 C100 74 176 92 184 128 L176 300 L-8 300 C-40 230 -92 178 -100 136 C-98 112 -62 108 -34 146 Z" fill="#e3b596" stroke="#8d6048" strokeWidth={5} strokeLinejoin="round" /></g>
      </g>
      {[-1, 1].map((sx) => <g key={sx} transform={`translate(${540 + sx * 290} 1590)`} opacity={0.35 + 0.65 * w}>
        <path d="M-120 70 L-120 -40 C-120 -62 -108 -72 -88 -72 L40 -72 C88 -72 118 -20 126 30 L126 70 Z" transform={`scale(${-sx} 1)`} fill="#e6ebf0" stroke={sx < 0 ? BLUE : AMB} strokeWidth={8} /><path d="M44 -52 C74 -46 92 -18 98 6 L30 6 L30 -52 Z" transform={`scale(${-sx} 1)`} fill="#111922" /><rect x={sx < 0 ? -104 : 4} y={-46} width={100} height={46} rx={8} fill="#ffd9a0" />
        <g transform={`scale(${w})`}><circle cy={0} r={74} fill="none" stroke={RED} strokeWidth={15} /><path d="M-52 -52 L52 52" stroke={RED} strokeWidth={15} /></g></g>)}
    </svg>
  );
};

export const TollScene: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", inset: 0, background: "#000", fontFamily: FONT, color: "#fff" }}>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 560, textAlign: "center", fontSize: 420, fontWeight: 900, lineHeight: 1, letterSpacing: "-0.02em", opacity: ramp(t, 0.12, 0.4), transform: `scale(${1.05 - 0.02 * t})` }}>12</div>
    <div style={{ position: "absolute", left: 0, width: 1080, top: 985, textAlign: "center", fontFamily: MONO, fontSize: 44, letterSpacing: "0.34em", textIndent: "0.34em", color: "#c9d0d8", opacity: ramp(t, 0.4, 0.75) }}>MENSCHEN</div>
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 12 }, (_, i) => { const x = 540 + (i - 5.5) * 66, f = 0.82 + 0.18 * Math.sin(t * 9 + i * 1.7); return <g key={i} transform={`translate(${x} 1170)`} opacity={ramp(t, 0.2 + i * 0.03, 0.5 + i * 0.03)}><circle r={34} fill="#ffb14a" opacity={0.16 * f} /><path d={`M0 ${-26 * f} C10 -8 11 4 0 10 C-11 4 -10 -8 0 ${-26 * f} Z`} fill="#ffdf9e" /><rect x={-8} y={14} width={16} height={40} rx={3} fill="#e8e2d6" /></g>; })}
    </svg>
  </div>
);

/** human or system: the question as a split screen */
export const WhoScene: React.FC<{ t: number; man: number; sys: number }> = ({ t, man, sys }) => {
  const a = pop(t, 0.12, 0.4), b = pop(t, 0.3, 0.4), q = pop(t, 0.45, 0.35), dA = 0.72 * (1 - ramp(t, man, man + 0.22)), dB = 0.72 * (1 - ramp(t, sys, sys + 0.22)), za = 1 + 0.08 * pop(t, man, 0.3), zb = 1 + 0.08 * pop(t, sys, 0.3);
  return (
    <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT }}>
      <defs><linearGradient id="bm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5a3a12" /><stop offset="1" stopColor="#140c04" /></linearGradient><linearGradient id="bs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#050c16" /><stop offset="1" stopColor="#143a66" /></linearGradient></defs>
      <g transform={`translate(${-600 * (1 - a)} 0)`}>
        <path d="M0 0 L620 0 L460 1920 L0 1920 Z" fill="url(#bm)" />
        <g transform={`translate(262 760) scale(${1.12 * za})`}>
          <path d="M-170 250 C-170 110 -90 78 0 78 C90 78 170 110 170 250 Z" fill="#5f7f9e" /><path d="M-60 84 L0 170 L60 84 L36 250 L-36 250 Z" fill="#2b3947" /><path d="M-14 104 L14 104 L20 200 L0 222 L-20 200 Z" fill="#8c1f2b" /><rect x={-36} y={40} width={72} height={60} rx={24} fill="#d9a98a" />
          <ellipse cx={0} cy={-34} rx={88} ry={104} fill="#e3b596" /><path d="M-92 -40 C-98 -172 98 -172 92 -40 C70 -94 -40 -100 -92 -40 Z" fill="#3b2a1e" /><circle cx={-32} cy={-28} r={10} fill="#1a1a1a" /><circle cx={32} cy={-28} r={10} fill="#1a1a1a" /><path d="M-20 34 C-8 26 8 26 20 34" stroke="#5a2520" strokeWidth={8} fill="none" strokeLinecap="round" />
          <g transform="translate(96 168) rotate(14)"><rect x={-34} y={-62} width={68} height={124} rx={12} fill="#10141a" /><rect x={-27} y={-52} width={54} height={104} rx={5} fill="#6a35e0" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={-14 + (i % 2) * 28} cy={-32 + Math.floor(i / 2) * 30} r={9} fill={["#ffd23f", "#ff4d6d", "#45b6ff", "#3fe0a0", "#ff8c42", "#ffd23f"][i]} />)}</g>
        </g>
        <text x={262} y={470} textAnchor="middle" fill="#fff" fontSize={82} fontWeight={900}>MENSCH</text>
        <path d="M0 0 L640 0 L480 1920 L0 1920 Z" fill="#04080d" opacity={dA} />
      </g>
      <g transform={`translate(${600 * (1 - b)} 0)`}>
        <path d="M640 0 L1080 0 L1080 1920 L480 1920 Z" fill="url(#bs)" />
        <g transform={`translate(822 790) scale(${zb})`}><rect x={-13} y={150} width={26} height={190} fill="#6a727b" /><rect x={-104} y={-220} width={208} height={380} rx={26} fill="#0a0d11" stroke="#8d9aa8" strokeWidth={6} /><circle cy={-130} r={78} fill={RED} opacity={0.22} /><circle cy={-130} r={46} fill="#ff4a3a" /><circle cy={-22} r={38} fill="#16241b" />{[[0, 58], [-44, 116], [44, 116]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r={32} fill="#fff" opacity={0.2} /><circle cx={x} cy={y} r={18} fill="#fff" /></g>)}</g>
        <text x={838} y={470} textAnchor="middle" fill="#fff" fontSize={82} fontWeight={900}>SYSTEM</text>
        <path d="M640 0 L1080 0 L1080 1920 L480 1920 Z" fill="#04080d" opacity={dB} />
      </g>
      <path d="M630 0 L470 1920" stroke="#fff" strokeWidth={10} opacity={Math.min(1, a)} />
      <g transform={`translate(545 ${lerpY(a)}) scale(${q * (1.35 - 0.35 * Math.min(1, a))}) rotate(${Math.sin(t * 5) * 4})`}><circle r={104} fill="#fff" /><text y={56} textAnchor="middle" fill="#0a0f14" fontSize={168} fontWeight={900}>?</text></g>
    </svg>
  );
};
const lerpY = (a: number) => 760 + 400 * Math.min(1, a);

export const LongScene: React.FC<{ t: number }> = ({ t }) => {
  const k = pop(t, 0.05, 0.4), a = Math.sin(t * 7) * 14;
  return (
    <div style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT, color: "#fff" }}>
      <div style={{ position: "absolute", left: 80, top: 236, fontFamily: MONO, fontSize: 32, letterSpacing: "0.14em", color: BRAND.amber, fontWeight: 700, opacity: ramp(t, 0.1, 0.4) }}>DAS LANGE VIDEO</div>
      <div style={{ position: "absolute", left: 80, top: 286, fontSize: 84, fontWeight: 850, lineHeight: 1.02, letterSpacing: "-0.015em", opacity: ramp(t, 0.15, 0.45) }}>Die ganze<br />Geschichte</div>
      <div style={{ position: "absolute", left: 80, top: 540, width: 920, borderRadius: 30, overflow: "hidden", background: "#0d141c", boxShadow: "0 40px 90px rgba(0,0,0,0.6)", transform: `translateY(${(1 - k) * 160}px) scale(${0.86 + 0.14 * k})`, opacity: Math.min(1, k * 1.4) }}>
        <Img src={staticFile("badaibling/thumb.jpg")} style={{ width: 920, height: 517, display: "block", transform: `scale(${1 + t * 0.012})` }} />
        <div style={{ position: "absolute", right: 20, top: 452, background: "rgba(0,0,0,0.85)", borderRadius: 8, padding: "4px 12px", fontSize: 30, fontWeight: 700 }}>3:10</div>
        <div style={{ height: 8, background: "#39434e", position: "relative" }}><div style={{ position: "absolute", inset: 0, width: `${Math.min(100, 6 + t * 16)}%`, background: BRAND.red }} /></div>
        <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "22px 24px 26px" }}>
          <svg viewBox="-50 -50 100 100" width={78} height={78} style={{ flex: "none" }}><LogoMark size={48} /></svg>
          <div><div style={{ fontSize: 38, fontWeight: 750, lineHeight: 1.12 }}>Das Zugunglück von Bad Aibling</div><div style={{ fontSize: 28, color: "#9aa6b5", marginTop: 4 }}>Die Sekunde Davor · 3D-Rekonstruktion</div></div>
        </div>
      </div>
      <svg viewBox="0 0 120 150" width={110} height={138} style={{ position: "absolute", left: 485, top: 1450 + a, opacity: ramp(t, 0.9, 1.2) }}><path d="M60 8 L60 128 M14 84 L60 132 L106 84" stroke={BRAND.red} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
  );
};

export const SubScene: React.FC<{ t: number; click: number }> = ({ t, click }) => {
  const k = pop(t, 0, 0.35), b = pop(t, 0.25, 0.35), on = t > click, pr = Math.max(0, 1 - Math.abs(t - click) / 0.12);
  const cur = interpolate(t, [click - 0.75, click - 0.08], [1, 0], { ...cl, easing: Easing.inOut(Easing.cubic) }), q = ramp(t, click + 0.75, click + 1.1);
  return (
    <div style={{ position: "absolute", inset: 0, background: BG, fontFamily: FONT, color: "#fff", textAlign: "center" }}>
      <svg viewBox="-170 -170 340 340" width={330} height={330} style={{ position: "absolute", left: 375, top: 300, transform: `scale(${k})` }}><LogoMark size={160} /></svg>
      <div style={{ position: "absolute", left: 0, width: 1080, top: 672, fontSize: 82, fontWeight: 900, letterSpacing: "-0.01em", opacity: ramp(t, 0.15, 0.4) }}>Die Sekunde Davor</div>
      <div style={{ position: "absolute", left: 270, top: 812, width: 540, height: 132, borderRadius: 66, background: on ? "#2a333d" : BRAND.red, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, fontSize: 56, fontWeight: 800, transform: `scale(${b * (1 - 0.07 * pr)})`, boxShadow: on ? "none" : "0 14px 50px rgba(255,59,47,0.45)" }}>
        {on && <svg viewBox="0 0 40 40" width={50} height={50}><path d="M6 21 L16 31 L35 9" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>}{on ? "Abonniert" : "Abonnieren"}
      </div>
      <svg viewBox="0 0 60 80" width={96} height={128} style={{ position: "absolute", left: 640 + cur * 230, top: 896 + cur * 330, opacity: t > click - 0.75 && t < click + 0.5 ? 1 : 0, transform: `scale(${1 - 0.14 * pr})`, transformOrigin: "10% 10%" }}><path d="M6 4 L6 60 L20 47 L30 72 L41 67 L31 43 L50 42 Z" fill="#fff" stroke="#10161d" strokeWidth={4} strokeLinejoin="round" /></svg>
      <div style={{ position: "absolute", left: 70, width: 940, top: 1050, fontSize: 74, fontWeight: 850, lineHeight: 1.1, letterSpacing: "-0.01em", opacity: q, transform: `translateY(${(1 - q) * 20}px)` }}>Wer trägt<br />die Schuld?<div style={{ marginTop: 26, fontSize: 54, fontWeight: 900 }}><span style={{ color: AMB }}>Mensch</span><span style={{ color: "#8b98a6" }}> oder </span><span style={{ color: BLUE }}>System</span></div></div>
    </div>
  );
};
