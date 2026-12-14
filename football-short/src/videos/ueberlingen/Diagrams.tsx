// 2D reconstruction scenes (SVG, 1920x1080 authored, scaled to the composition).
import React from "react";
import { interpolate, Easing } from "remotion";

const W = 1920, H = 1080;
const FONT = '"Inter Display", Inter, sans-serif';
const MONO = '"JetBrains Mono", monospace';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);
const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });

const C = { bg: "#070b12", grid: "#13202f", line: "#2a3d55", text: "#e8eef6", dim: "#7f93ab", tu: "#5aa2ff", dhl: "#ffc61a", red: "#ff4b3e", green: "#38e07b", amber: "#ffb020", atc: "#8fd1ff" };

export const Stage: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = C.bg }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, background: bg }}>
    <defs>
      <radialGradient id="vig" cx="50%" cy="50%" r="75%"><stop offset="60%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.65" /></radialGradient>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
    </defs>
    {children}
    <rect width={W} height={H} fill="url(#vig)" />
  </svg>
);

const Label: React.FC<{ x: number; y: number; text: string; color?: string; size?: number; anchor?: "start" | "middle" | "end"; o?: number; weight?: number; mono?: boolean; ls?: number }> = ({ x, y, text, color = C.text, size = 30, anchor = "start", o = 1, weight = 700, mono = false, ls = 0.02 }) => (
  <text x={x} y={y} fill={color} fontSize={size} fontFamily={mono ? MONO : FONT} fontWeight={weight} textAnchor={anchor} opacity={o} letterSpacing={`${ls}em`}>{text}</text>
);

const PlaneIcon: React.FC<{ x: number; y: number; rot: number; color: string; s?: number }> = ({ x, y, rot, color, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} filter="url(#glow)">
    {/* nose to +x */}
    <path d="M26 0 L14 -4 L2 -24 L-4 -24 L2 -4 L-14 -4 L-20 -12 L-24 -12 L-20 0 L-24 12 L-20 12 L-14 4 L2 4 L-4 24 L2 24 L14 4 Z" fill={color} />
  </g>
);

// ---------------------------------------------------------------- MAP
// equirectangular, lon 8.45..10.05, lat 47.30..48.00 (cos-corrected)
const LON0 = 8.45, LON1 = 10.05, LAT0 = 47.3, LAT1 = 48.0, CL = Math.cos((47.65 * Math.PI) / 180);
const MS = H / (LAT1 - LAT0) * 0.92;
const MX0 = (W - (LON1 - LON0) * CL * MS) / 2;
const P = (lon: number, lat: number): [number, number] => [MX0 + (lon - LON0) * CL * MS, H * 0.04 + (LAT1 - lat) * MS];
const LAKE: [number, number][] = [[8.99, 47.805], [9.1, 47.79], [9.16, 47.765], [9.23, 47.72], [9.27, 47.69], [9.37, 47.665], [9.48, 47.65], [9.54, 47.6], [9.63, 47.57], [9.68, 47.545], [9.74, 47.505], [9.66, 47.48], [9.49, 47.48], [9.43, 47.52], [9.38, 47.565], [9.29, 47.6], [9.18, 47.645], [9.12, 47.66], [9.0, 47.685], [8.88, 47.7], [8.86, 47.69], [8.98, 47.665], [9.1, 47.66], [9.18, 47.68], [9.19, 47.70], [9.1, 47.73], [9.04, 47.765]];
const lakePath = "M" + LAKE.map(([a, b]) => P(a, b).map((n) => n.toFixed(1)).join(" ")).join(" L") + " Z";
const COLL: [number, number] = [9.2, 47.78];

export const MapScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const k = ramp(t, 0.5, d - 0.5);
  const [cx, cy] = P(...COLL);
  // Tu-154 from ENE (heading ~254 deg), DHL from S (heading ~004 deg); both stop short of the crossing
  const tuA = P(10.2, 47.86), bA = P(9.17, 47.2);
  const lerp = (a: [number, number], u: number): [number, number] => [a[0] + (cx - a[0]) * u, a[1] + (cy - a[1]) * u];
  const tuP = lerp(tuA, 0.15 + 0.7 * k), bP = lerp(bA, 0.15 + 0.7 * k);
  const ang = (a: [number, number]) => (Math.atan2(cy - a[1], cx - a[0]) * 180) / Math.PI;
  const zh = P(8.56, 47.45);
  const showZh = ramp(t, d * 0.55, d * 0.7);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  const towns: [string, number, number, "start" | "end"][] = [["Überlingen", 9.16, 47.765, "end"], ["Konstanz", 9.175, 47.66, "end"], ["Friedrichshafen", 9.48, 47.65, "start"], ["Bregenz", 9.74, 47.505, "start"]];
  return (
    <Stage>
      {Array.from({ length: 25 }).map((_, i) => <line key={"v" + i} x1={i * 80} y1={0} x2={i * 80} y2={H} stroke={C.grid} strokeWidth={1} />)}
      {Array.from({ length: 14 }).map((_, i) => <line key={"h" + i} x1={0} y1={i * 80} x2={W} y2={i * 80} stroke={C.grid} strokeWidth={1} />)}
      <path d={lakePath} fill="#10253d" stroke="#3a6d9c" strokeWidth={3} />
      {towns.map(([n, lo, la, an]) => { const [x, y] = P(lo, la); return <g key={n}><circle cx={x} cy={y} r={6} fill={C.dim} /><Label x={x + (an === "end" ? -14 : 14)} y={y + 8} text={n} size={26} color={C.dim} anchor={an} weight={600} /></g>; })}
      <Label x={P(9.0, 47.93)[0]} y={P(9.0, 47.93)[1]} text="DEUTSCHLAND" size={30} color="#4b5f78" ls={0.3} />
      <Label x={P(8.75, 47.38)[0]} y={P(8.75, 47.38)[1]} text="SCHWEIZ" size={30} color="#4b5f78" ls={0.3} />
      <Label x={P(9.85, 47.36)[0]} y={P(9.85, 47.36)[1]} text="ÖSTERREICH" size={30} color="#4b5f78" ls={0.3} anchor="middle" />
      {/* tracks */}
      <line x1={tuA[0]} y1={tuA[1]} x2={cx} y2={cy} stroke={C.tu} strokeWidth={3} strokeDasharray="14 10" opacity={0.7} />
      <line x1={bA[0]} y1={bA[1]} x2={cx} y2={cy} stroke={C.dhl} strokeWidth={3} strokeDasharray="14 10" opacity={0.7} />
      <circle cx={cx} cy={cy} r={18 + pulse * 22} fill="none" stroke={C.red} strokeWidth={3} opacity={0.3 + 0.5 * k} />
      <PlaneIcon x={tuP[0]} y={tuP[1]} rot={ang(tuA)} color={C.tu} s={1.3} />
      <PlaneIcon x={bP[0]} y={bP[1]} rot={ang(bA)} color={C.dhl} s={1.3} />
      <Label x={tuP[0] + 30} y={tuP[1] - 36} text="BTC 2937 · FL360" size={28} color={C.tu} mono />
      <Label x={bP[0] + 34} y={bP[1] + 10} text="DHX 611 · FL360" size={28} color={C.dhl} mono />
      {/* Zurich control centre */}
      <g opacity={showZh}>
        <circle cx={zh[0]} cy={zh[1]} r={12} fill={C.atc} />
        <Label x={zh[0] + 22} y={zh[1] + 10} text="Skyguide · Zürich" size={28} color={C.atc} />
        <line x1={zh[0]} y1={zh[1]} x2={cx} y2={cy} stroke={C.atc} strokeWidth={2} strokeDasharray="4 10" opacity={0.8} />
        {[0, 1, 2].map((i) => { const r = ((t * 120 + i * 140) % 420); return <circle key={i} cx={zh[0]} cy={zh[1]} r={r} fill="none" stroke={C.atc} strokeWidth={2} opacity={0.35 * (1 - r / 420)} />; })}
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- RADAR
const Chip: React.FC<{ x: number; y: number; text: string; color: string; o: number; w?: number }> = ({ x, y, text, color, o, w = 560 }) => (
  <g opacity={o} transform={`translate(${x + (1 - o) * -30} ${y})`}>
    <rect x={0} y={-44} width={w} height={64} rx={10} fill="#0d1520" stroke={color} strokeWidth={2.5} />
    <rect x={0} y={-44} width={10} height={64} rx={4} fill={color} />
    <Label x={30} y={0} text={text} size={30} color={C.text} weight={650} />
  </g>
);

export const RadarScene: React.FC<{ t: number; d: number; variant: "setup" | "wrong" }> = ({ t, d, variant }) => {
  const cx = 1240, cy = 540, R = 430;
  const sweep = (t * 70) % 360;
  const sx = cx + R * Math.cos((sweep * Math.PI) / 180), sy = cy + R * Math.sin((sweep * Math.PI) / 180);
  const k = variant === "setup" ? 0.3 + 0.2 * (t / d) : 0.78 + 0.15 * (t / d);
  const tu = [cx + 380 - 380 * k, cy - 60 + 60 * k], b = [cx - 20 + 20 * k * 0, cy + 380 - 380 * k];
  const blips = (
    <g>
      <circle cx={cx} cy={cy} r={R} fill="#03140b" stroke="#1e6b3e" strokeWidth={3} />
      {[0.25, 0.5, 0.75].map((r) => <circle key={r} cx={cx} cy={cy} r={R * r} fill="none" stroke="#123f26" strokeWidth={2} />)}
      <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="#123f26" strokeWidth={2} />
      <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="#123f26" strokeWidth={2} />
      <line x1={cx} y1={cy} x2={sx} y2={sy} stroke="#3dff8f" strokeWidth={3} opacity={0.8} />
      <rect x={tu[0] - 9} y={tu[1] - 9} width={18} height={18} fill={C.tu} filter="url(#glow)" />
      <Label x={tu[0] + 20} y={tu[1] - 14} text="BTC2937 360" size={24} color={C.tu} mono />
      <rect x={b[0] - 9} y={b[1] - 9} width={18} height={18} fill={C.dhl} filter="url(#glow)" />
      <Label x={b[0] + 20} y={b[1] + 30} text="DHX611 360" size={24} color={C.dhl} mono />
    </g>
  );
  if (variant === "setup") {
    const items: [string, string][] = [["Nur 1 Lotse am Radar", C.atc], ["Kollege in der Pause", C.dim], ["2 Arbeitsplätze gleichzeitig", C.amber], ["Verspäteter Airbus → Friedrichshafen", C.amber], ["Haupttelefon: AUS", C.red], ["Optische Konfliktwarnung: AUS", C.red]];
    const at = [0.06, 0.2, 0.42, 0.52, 0.78, 0.86];
    return (
      <Stage>
        {blips}
        <Label x={120} y={130} text="SKYGUIDE ZÜRICH · NACHTSCHICHT" size={32} color={C.atc} ls={0.12} />
        {items.map(([s, c], i) => <Chip key={s} x={120} y={230 + i * 92} text={s} color={c} o={ramp(t, at[i] * d, at[i] * d + 0.5)} w={640} />)}
      </Stage>
    );
  }
  // wrong traffic information: clock face around the Tu-154 (nose up). DHL really at 10 o'clock.
  const ox = 560, oy = 560, r = 250;
  const clockPos = (h: number): [number, number] => [ox + r * Math.sin((h / 12) * 2 * Math.PI), oy - r * Math.cos((h / 12) * 2 * Math.PI)];
  const w2 = clockPos(2), w10 = clockPos(10);
  const sWrong = ramp(t, d * 0.12, d * 0.25), sTrue = ramp(t, d * 0.3, d * 0.42), sRadio = ramp(t, d * 0.58, d * 0.68), lost = ramp(t, d * 0.8, d * 0.95);
  return (
    <Stage>
      <g opacity={0.55}>{blips}</g>
      <circle cx={ox} cy={oy} r={r} fill="none" stroke={C.line} strokeWidth={3} strokeDasharray="6 12" />
      {Array.from({ length: 12 }).map((_, i) => { const [x, y] = clockPos(i === 0 ? 12 : i); return <Label key={i} x={x} y={y + 10} text={String(i === 0 ? 12 : i)} size={26} color={C.dim} anchor="middle" mono />; })}
      <PlaneIcon x={ox} y={oy} rot={-90} color={C.tu} s={2.4} />
      <g opacity={sWrong}>
        <circle cx={w2[0]} cy={w2[1]} r={40} fill="none" stroke={C.red} strokeWidth={4} strokeDasharray="8 8" />
        <Label x={w2[0] + 56} y={w2[1] - 10} text="Lotse: „2 Uhr, rechts“" size={30} color={C.red} />
        <line x1={w2[0] - 30} y1={w2[1] - 30} x2={w2[0] + 30} y2={w2[1] + 30} stroke={C.red} strokeWidth={5} opacity={sTrue} />
        <line x1={w2[0] + 30} y1={w2[1] - 30} x2={w2[0] - 30} y2={w2[1] + 30} stroke={C.red} strokeWidth={5} opacity={sTrue} />
      </g>
      <g opacity={sTrue}>
        <PlaneIcon x={w10[0]} y={w10[1]} rot={-90} color={C.dhl} s={1.6} />
        <Label x={w10[0] - 50} y={w10[1] - 54} text="Tatsächlich: 10 Uhr, links" size={30} color={C.dhl} anchor="middle" />
      </g>
      <g opacity={sRadio * (1 - 0.65 * lost)} transform={`translate(1180 ${800 + lost * 20})`}>
        <rect x={-20} y={-56} width={640} height={80} rx={40} fill="#1b1608" stroke={C.dhl} strokeWidth={3} />
        <Label x={20} y={-4} text="DHX611: „TCAS descent“" size={32} color={C.dhl} mono />
      </g>
      <Label x={1500} y={880} text="… keine Reaktion" size={28} color={C.dim} anchor="middle" o={lost} />
    </Stage>
  );
};

// ---------------------------------------------------------------- TCAS (two cockpits)
const TcasDisplay: React.FC<{ x: number; y: number; ra: "none" | "climb" | "descend"; ta: number; trafficAng: number; dist: number }> = ({ x, y, ra, ta, trafficAng, dist }) => {
  const R = 190;
  const arcColor = ra === "climb" ? C.green : ra === "descend" ? C.green : "none";
  const tx = x + Math.cos(trafficAng) * dist * R, ty = y + Math.sin(trafficAng) * dist * R;
  const col = ra !== "none" ? C.red : ta > 0 ? C.amber : "#9fd8ff";
  return (
    <g>
      <circle cx={x} cy={y} r={R + 18} fill="#05080c" stroke="#26313f" strokeWidth={4} />
      {Array.from({ length: 12 }).map((_, i) => { const a = (i / 12) * Math.PI * 2; return <circle key={i} cx={x + Math.cos(a) * R * 0.55} cy={y + Math.sin(a) * R * 0.55} r={3} fill="#c8d4e2" />; })}
      <path d={`M${x} ${y - 16} L${x + 12} ${y + 14} L${x} ${y + 6} L${x - 12} ${y + 14} Z`} fill="#fff" />
      {ra !== "none" && <path d={ra === "climb" ? `M${x - R * 0.8} ${y - R * 0.4} A ${R} ${R} 0 0 1 ${x + R * 0.8} ${y - R * 0.4}` : `M${x - R * 0.8} ${y + R * 0.4} A ${R} ${R} 0 0 0 ${x + R * 0.8} ${y + R * 0.4}`} fill="none" stroke={arcColor} strokeWidth={14} opacity={0.9} />}
      {ra !== "none" ? <rect x={tx - 12} y={ty - 12} width={24} height={24} fill={col} /> : ta > 0 ? <circle cx={tx} cy={ty} r={13} fill={col} /> : <path d={`M${tx} ${ty - 13} L${tx + 13} ${ty} L${tx} ${ty + 13} L${tx - 13} ${ty} Z`} fill="none" stroke={col} strokeWidth={3} />}
      <Label x={tx + 20} y={ty - 16} text="00" size={22} color={col} mono />
    </g>
  );
};

const Callout: React.FC<{ x: number; y: number; who: string; text: string; color: string; o: number; arrow?: "up" | "down" }> = ({ x, y, who, text, color, o, arrow }) => (
  <g opacity={o} transform={`translate(${x} ${y + (1 - o) * 14})`}>
    <rect x={-300} y={-50} width={600} height={92} rx={14} fill="#0b111a" stroke={color} strokeWidth={3} />
    <Label x={-276} y={-14} text={who} size={22} color={color} weight={700} ls={0.15} />
    <Label x={-276} y={26} text={text} size={34} color={C.text} weight={800} />
    {arrow && <path d={arrow === "up" ? "M240 18 L262 -22 L284 18 Z" : "M240 -22 L262 18 L284 -22 Z"} fill={color} />}
  </g>
);

export const TcasScene: React.FC<{ t: number; d: number; part: 1 | 2 }> = ({ t, d, part }) => {
  const Lx = 480, Rx = 1440, y = 420;
  const ta = part === 1 ? ramp(t, 0.3, 0.8) : 1;
  const ra = part === 2 ? t > d * 0.1 : false;
  const dist = part === 1 ? 0.85 - 0.15 * (t / d) : 0.68 - 0.18 * (t / d);
  const atc1 = part === 1 ? ramp(t, d * 0.45, d * 0.55) : 0;
  const ra1 = part === 2 ? ramp(t, d * 0.1, d * 0.2) : 0;
  const ra2 = part === 2 ? ramp(t, d * 0.25, d * 0.35) : 0;
  const conflict = part === 2 ? ramp(t, d * 0.55, d * 0.65) : 0;
  return (
    <Stage>
      <rect x={W / 2 - 2} y={80} width={4} height={H - 160} fill="#1c2735" />
      <Label x={Lx} y={110} text="TUPOLEW TU-154 · BTC 2937" size={30} color={C.tu} anchor="middle" ls={0.08} />
      <Label x={Rx} y={110} text="BOEING 757 · DHX 611" size={30} color={C.dhl} anchor="middle" ls={0.08} />
      <TcasDisplay x={Lx} y={y} ra={ra ? "climb" : "none"} ta={ta} trafficAng={Math.PI * 1.3} dist={dist} />
      <TcasDisplay x={Rx} y={y} ra={ra ? "descend" : "none"} ta={ta} trafficAng={-Math.PI * 0.2} dist={dist} />
      {part === 1 && <>
        <Callout x={Lx} y={760} who="TCAS" text="„TRAFFIC, TRAFFIC“" color={C.amber} o={ta * (1 - atc1)} />
        <Callout x={Rx} y={760} who="TCAS" text="„TRAFFIC, TRAFFIC“" color={C.amber} o={ta} />
        <Callout x={Lx} y={760} who="LOTSE · ZÜRICH" text="Sinken auf FL350 – schnell!" color={C.atc} o={atc1} arrow="down" />
      </>}
      {part === 2 && <>
        <Callout x={Lx} y={760} who="TCAS" text="„CLIMB, CLIMB“" color={C.green} o={ra1 * (1 - conflict)} arrow="up" />
        <Callout x={Rx} y={760} who="TCAS" text="„DESCEND, DESCEND“" color={C.green} o={ra2} arrow="down" />
        <g opacity={conflict}>
          <Callout x={Lx} y={700} who="TCAS (MASCHINE)" text="Steigen" color={C.green} o={1} arrow="up" />
          <Callout x={Lx} y={830} who="LOTSE (MENSCH)" text="Sinken" color={C.atc} o={1} arrow="down" />
        </g>
      </>}
    </Stage>
  );
};

// ---------------------------------------------------------------- PROFILE (side view)
export const ProfileScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const y360 = 360, y350 = 640, xL = 160, xR = 1760, xc = 960;
  const k = ramp(t, 0.3, d - 0.3);
  // Tu-154 from left, DHL from right; both start level at FL360, then descend
  const path = (from: number, u: number) => { const x = from + (xc - from) * u; const dy = u < 0.3 ? 0 : ((u - 0.3) / 0.7) ** 1.3 * (y350 - y360 - 40); return [x, y360 + dy]; };
  const pts = (from: number) => Array.from({ length: 41 }).map((_, i) => path(from, (i / 40) * k)).map(([x, y]) => `${x},${y}`).join(" ");
  const ghost = Array.from({ length: 41 }).map((_, i) => { const u = (i / 40); const x = xL + (xc - xL) * u; const dy = u < 0.3 ? 0 : -(((u - 0.3) / 0.7) ** 1.3) * 200; return `${x},${y360 + dy}`; }).join(" ");
  const [tx, ty] = path(xL, k), [bx, by] = path(xR, k);
  const showGhost = ramp(t, d * 0.15, d * 0.3), tuDown = ramp(t, d * 0.2, d * 0.35), bDown = ramp(t, d * 0.6, d * 0.75);
  return (
    <Stage>
      {[[y360, "FL360 · 36.000 ft"], [y350, "FL350 · 35.000 ft"]].map(([yy, s]) => <g key={s as string}><line x1={100} y1={yy as number} x2={W - 100} y2={yy as number} stroke={C.line} strokeWidth={2} strokeDasharray="10 10" /><Label x={110} y={(yy as number) - 14} text={s as string} size={24} color={C.dim} mono /></g>)}
      <polyline points={ghost} fill="none" stroke={C.green} strokeWidth={4} strokeDasharray="12 10" opacity={showGhost * 0.8} />
      <Label x={640} y={180} text="TCAS wollte: steigen" size={30} color={C.green} o={showGhost} />
      <polyline points={pts(xL)} fill="none" stroke={C.tu} strokeWidth={6} />
      <polyline points={pts(xR)} fill="none" stroke={C.dhl} strokeWidth={6} />
      <PlaneIcon x={tx} y={ty} rot={k > 0.3 ? 12 : 0} color={C.tu} s={1.6} />
      <PlaneIcon x={bx} y={by} rot={180 - (k > 0.3 ? 12 : 0)} color={C.dhl} s={1.6} />
      <g opacity={tuDown}><Label x={300} y={820} text="Tupolew: folgt dem Lotsen ↓" size={34} color={C.tu} /></g>
      <g opacity={bDown}><Label x={W - 300} y={860} text="↓ DHL: folgt TCAS" size={34} color={C.dhl} anchor="end" /></g>
      <circle cx={xc} cy={y350 - 40} r={30 + 10 * Math.sin(t * 6)} fill="none" stroke={C.red} strokeWidth={3} opacity={bDown} />
    </Stage>
  );
};

// ---------------------------------------------------------------- MEMORIAL (71 lights)
export const MemorialScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const start = d * 0.45;
  const lights = Array.from({ length: 71 }).map((_, i) => {
    const row = Math.floor(i / 12), col = i % 12;
    const x = 960 + (col - 5.5) * 92 + (row % 2) * 20, y = 330 + row * 78;
    const o = ramp(t, start + i * 0.03, start + i * 0.03 + 0.6);
    const fl = 0.85 + 0.15 * Math.sin(t * 7 + i * 1.7) * Math.sin(t * 3.1 + i);
    const child = i < 45;
    return <g key={i} opacity={o}><circle cx={x} cy={y} r={22} fill={child ? "#ffcf7a" : "#ffad5a"} opacity={0.14 * fl} /><circle cx={x} cy={y} r={7 * fl} fill={child ? "#ffe6b0" : "#ffc98a"} /></g>;
  });
  return (
    <Stage bg="#030406">
      {lights}
      <Label x={960} y={190} text="71 Todesopfer · darunter 45 Kinder" size={44} color={C.text} anchor="middle" o={ramp(t, d * 0.8, d * 0.9)} weight={600} />
    </Stage>
  );
};

// ---------------------------------------------------------------- EXPLAIN (TCAS coordination)
export const ExplainScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const p1 = ramp(t, d * 0.35, d * 0.6), p2 = ramp(t, d * 0.72, d * 0.95);
  const panel = (ox: number, title: string, color: string, topDir: number, k: number, ok: boolean) => {
    const yA = 520, xa = ox - 330, xb = ox + 330, xm = ox;
    const xt = xa + (xm - xa) * k, xb2 = xb - (xb - xm) * k;
    const yTop = yA + topDir * 170 * k, yBot = yA + 170 * k;
    return (
      <g>
        <rect x={ox - 420} y={210} width={840} height={640} rx={20} fill="#0a1019" stroke="#1d2a3a" strokeWidth={3} />
        <Label x={ox} y={270} text={title} size={30} color={color} anchor="middle" ls={0.1} />
        <line x1={ox - 380} y1={yA} x2={ox + 380} y2={yA} stroke={C.line} strokeWidth={2} strokeDasharray="8 10" />
        <path d={`M${xa} ${yA} Q ${(xa + xm) / 2} ${yA} ${xt} ${yTop}`} fill="none" stroke={C.tu} strokeWidth={5} />
        <path d={`M${xb} ${yA} Q ${(xb + xm) / 2} ${yA} ${xb2} ${yBot}`} fill="none" stroke={C.dhl} strokeWidth={5} />
        <PlaneIcon x={xt} y={yTop} rot={topDir * 20} color={C.tu} s={1.3} />
        <PlaneIcon x={xb2} y={yBot} rot={180 - 20} color={C.dhl} s={1.3} />
        <Label x={ox} y={800} text={ok ? "✓ Abstand wächst" : "✗ Beide sinken – Kollisionskurs"} size={34} color={ok ? C.green : C.red} anchor="middle" o={k > 0.85 ? 1 : 0} />
      </g>
    );
  };
  return (
    <Stage>
      <Label x={960} y={130} text="So koordiniert TCAS" size={40} color={C.text} anchor="middle" o={ramp(t, 0, 0.6)} />
      <g opacity={ramp(t, d * 0.3, d * 0.36)}>{panel(510, "BEIDE FOLGEN TCAS", C.green, -1, p1, true)}</g>
      <g opacity={ramp(t, d * 0.68, d * 0.74)}>{panel(1410, "EINER FOLGT DEM LOTSEN", C.red, 1, p2, false)}</g>
    </Stage>
  );
};

// ---------------------------------------------------------------- CHAIN of causes + rule
export const ChainScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const items = ["Ein Lotse allein", "Systeme abgeschaltet", "Unklare Regeln", "Kollision"];
  const at = [0.28, 0.36, 0.44, 0.52];
  const rule = ramp(t, d * 0.66, d * 0.74);
  return (
    <Stage>
      <Label x={960} y={160} text="Untersuchungsbericht der BFU" size={34} color={C.dim} anchor="middle" ls={0.08} o={ramp(t, 0, 0.6) * (1 - rule)} />
      <g opacity={1 - rule * 0.8}>
        {items.map((s, i) => {
          const x = 960 + (i - 1.5) * 460, o = ramp(t, at[i] * d, at[i] * d + 0.5), last = i === 3;
          return <g key={s} opacity={o}>
            {i > 0 && <line x1={x - 260} y1={330} x2={x - 200} y2={330} stroke={C.dim} strokeWidth={6} strokeDasharray="4 8" />}
            <rect x={x - 190} y={270} width={380} height={120} rx={60} fill="none" stroke={last ? C.red : C.amber} strokeWidth={6} />
            <Label x={x} y={341} text={s} size={30} color={last ? C.red : C.text} anchor="middle" />
          </g>;
        })}
      </g>
      <g opacity={rule} transform={`translate(0 ${(1 - rule) * 30})`}>
        <rect x={460} y={680} width={1000} height={200} rx={24} fill="#0a1a10" stroke={C.green} strokeWidth={4} />
        <Label x={960} y={760} text="NEUE REGEL – WELTWEIT" size={30} color={C.green} anchor="middle" ls={0.2} />
        <Label x={960} y={830} text="TCAS-Anweisung hat Vorrang vor dem Lotsen" size={42} color={C.text} anchor="middle" />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- END card
export const EndScene: React.FC<{ t: number; d: number }> = ({ t, d }) => (
  <Stage bg="#000">
    <g opacity={ramp(t, d * 0.45, d * 0.65)}>
      <Label x={960} y={500} text="In Erinnerung an die 71 Opfer von Überlingen" size={46} color={C.text} anchor="middle" weight={500} />
      <Label x={960} y={570} text="1. Juli 2002" size={34} color={C.dim} anchor="middle" weight={500} />
      <Label x={960} y={980} text="Quelle: BFU-Untersuchungsbericht AX001-1-2/02 · Rekonstruktion vereinfacht, nicht maßstabsgetreu" size={22} color="#5b6b7e" anchor="middle" weight={500} />
    </g>
  </Stage>
);
