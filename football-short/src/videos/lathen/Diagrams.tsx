// 2D reconstruction graphics for Lathen (SVG, authored 1920x1080; picture band is y 138..942 in the 2.39:1 frame).
import React from "react";
import { interpolate, Easing } from "remotion";
import { LogoMark } from "./Brand";

const W = 1920, H = 1080;
export const FONT = '"Inter Display", Inter, sans-serif';
export const MONO = '"JetBrains Mono", monospace';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);
export const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });
export const C = { bg: "#060a10", grid: "#101b28", line: "#2a3d55", text: "#e9eef5", dim: "#7d8fa6", a: "#ffb547", b: "#57a8ff", red: "#ff4636", green: "#3ee08a", amber: "#ffc23a", yellow: "#f0b311", white: "#f4f6ff", water: "#173a5c", concrete: "#9a9890", xray: "#7fd4ff" };

export const Stage: React.FC<{ children: React.ReactNode; bg?: string; grid?: boolean }> = ({ children, bg = C.bg, grid = true }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, background: bg }}>
    <defs>
      <radialGradient id="vg" cx="50%" cy="50%" r="72%"><stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.7" /></radialGradient>
      <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id="gl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <pattern id="gridp" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0 L0 0 0 60" fill="none" stroke={C.grid} strokeWidth="1.2" /></pattern>
      <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="14" stroke={C.xray} strokeWidth="2" opacity="0.35" /></pattern>
    </defs>
    {grid && <rect width={W} height={H} fill="url(#gridp)" opacity={0.7} />}
    {children}
    <rect width={W} height={H} fill="url(#vg)" />
  </svg>
);

export const T: React.FC<{ x: number; y: number; s: string; c?: string; z?: number; a?: "start" | "middle" | "end"; o?: number; w?: number; mono?: boolean; ls?: number }> = ({ x, y, s, c = C.text, z = 30, a = "start", o = 1, w = 700, mono = false, ls = 0.02 }) => (
  <text x={x} y={y} fill={c} fontSize={z} fontFamily={mono ? MONO : FONT} fontWeight={w} textAnchor={a} opacity={o} letterSpacing={`${ls}em`}>{s}</text>
);

const MaglevIcon: React.FC<{ x: number; y: number; flip?: boolean; c?: string; label?: string; o?: number }> = ({ x, y, flip, c = C.white, label, o = 1 }) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <g transform={`scale(${flip ? -1 : 1} 1)`} filter="url(#gl2)">
      <path d="M-70 -12 L40 -12 Q66 -12 74 0 Q66 12 40 12 L-70 12 Z" fill={c} />
      <rect x={-62} y={-6} width={92} height={5} fill="#1a2430" />
    </g>
    {label && <T x={0} y={-26} s={label} c={c} z={22} a="middle" mono />}
  </g>
);
const WorkIcon: React.FC<{ x: number; y: number; o?: number; dashed?: boolean; label?: string; lc?: string }> = ({ x, y, o = 1, dashed, label, lc = C.yellow }) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <rect x={-34} y={-14} width={68} height={28} rx={4} fill={dashed ? "none" : C.yellow} stroke={C.yellow} strokeWidth={3} strokeDasharray={dashed ? "7 6" : undefined} />
    {!dashed && <><circle cx={-20} cy={-20} r={5} fill="#ff9a1a" filter="url(#gl2)" /><circle cx={20} cy={-20} r={5} fill="#ff9a1a" filter="url(#gl2)" /></>}
    {label && <T x={0} y={50} s={label} c={lc} z={22} a="middle" mono />}
  </g>
);

// ---------------------------------------------------------------- MAP: Emsland, Lathen – Dörpen, Dutch border
const LON0 = 6.85, LAT0 = 52.89, SC = 1900;
const CL = Math.cos((52.88 * Math.PI) / 180);
const P = (lon: number, lat: number): [number, number] => [300 + (lon - LON0) * CL * SC, 540 - (lat - LAT0) * SC];
const path = (pts: [number, number][]) => "M" + pts.map(([a, b]) => P(a, b).map((n) => n.toFixed(1)).join(" ")).join(" L");
const EMS: [number, number][] = [[7.30, 52.62], [7.29, 52.69], [7.31, 52.75], [7.28, 52.81], [7.30, 52.86], [7.29, 52.91], [7.31, 52.96], [7.35, 53.02], [7.37, 53.07], [7.40, 53.12]];
const BORDER: [number, number][] = [[7.07, 52.62], [7.05, 52.70], [7.07, 52.78], [7.06, 52.86], [7.09, 52.94], [7.10, 53.02], [7.17, 53.10]];
const TOWNS: [string, number, number, number][] = [["Meppen", 7.29, 52.69, 1], ["Lathen", 7.32, 52.868, 1], ["Dörpen", 7.335, 52.958, 1], ["Papenburg", 7.39, 53.08, 1]];

export const MapScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const draw = ramp(t, 0.2, d * 0.3), track = ramp(t, d * 0.35, d * 0.6), lbl = ramp(t, d * 0.6, d * 0.72);
  const [ax, ay] = P(7.345, 52.875), [bx, by] = P(7.36, 52.95);
  const trackD = `M${ax} ${ay} L${bx} ${by}`;
  return (
    <Stage>
      <path d={path(BORDER)} fill="none" stroke={C.dim} strokeWidth={3} strokeDasharray="14 10" opacity={draw} />
      <T x={P(6.92, 52.8)[0]} y={P(6.92, 52.8)[1]} s="NIEDERLANDE" c={C.dim} z={26} ls={0.3} o={draw} />
      <T x={P(7.52, 52.72)[0]} y={P(7.52, 52.72)[1]} s="NIEDERSACHSEN" c={C.dim} z={26} ls={0.3} o={draw} />
      <path d={path(EMS)} fill="none" stroke="#2f6fa8" strokeWidth={8} strokeDasharray="3000" strokeDashoffset={3000 * (1 - draw)} />
      <T x={P(7.235, 52.74)[0]} y={P(7.235, 52.74)[1]} s="Ems" c="#4f8fc4" z={26} w={600} o={draw} />
      {TOWNS.map(([n, lo, la], i) => { const [x, y] = P(lo, la); const o = ramp(t, 0.5 + i * 0.35, 1.0 + i * 0.35); return <g key={n} opacity={o}><circle cx={x} cy={y} r={8} fill={C.bg} stroke={C.text} strokeWidth={3} /><T x={x - 18} y={y + 9} s={n} z={26} a="end" c={C.text} w={600} /></g>; })}
      {/* test track: straight with a turning loop at each end */}
      <g opacity={track}>
        <path d={trackD} stroke={C.amber} strokeWidth={9} filter="url(#gl)" strokeDasharray="600" strokeDashoffset={600 * (1 - track)} />
        <circle cx={ax + 10} cy={ay + 14} r={22} fill="none" stroke={C.amber} strokeWidth={7} />
        <circle cx={bx + 4} cy={by - 20} r={22} fill="none" stroke={C.amber} strokeWidth={7} />
      </g>
      <g opacity={lbl}>
        <line x1={bx + 40} y1={(ay + by) / 2} x2={bx + 150} y2={(ay + by) / 2} stroke={C.amber} strokeWidth={2} />
        <T x={bx + 165} y={(ay + by) / 2 - 8} s="TRANSRAPID-VERSUCHSANLAGE" c={C.amber} z={24} ls={0.15} />
        <T x={bx + 165} y={(ay + by) / 2 + 30} s="≈ 31,5 km · zwei Wendeschleifen" c={C.text} z={26} w={600} />
      </g>
      <T x={140} y={230} s="EMSLAND" c={C.dim} z={26} ls={0.3} />
      <T x={140} y={272} s="Lathen – Dörpen" c={C.text} z={36} />
      <g transform="translate(140 860)" opacity={draw}><line x1={0} y1={0} x2={(10 / 111.32) * SC} y2={0} stroke={C.dim} strokeWidth={3} /><T x={0} y={-12} s="10 km" c={C.dim} z={20} mono /></g>
    </Stage>
  );
};

// ---------------------------------------------------------------- EXPLAIN: X-ray cross-section of the wrap-around principle
export const ExplainScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const beam = ramp(t, 0.2, d * 0.15), veh = ramp(t, d * 0.15, d * 0.32), mag = ramp(t, d * 0.35, d * 0.45), lift = ramp(t, d * 0.45, d * 0.55);
  const motor = ramp(t, d * 0.58, d * 0.68), stamp = ramp(t, d * 0.8, d * 0.88);
  const cx = 960, top = 640; // guideway top surface
  const dy = -14 * lift; // the vehicle rises ~1 cm (exaggerated)
  const S = 95; // px per metre
  const beamPath = `M${cx - 1.45 * S} ${top} L${cx + 1.45 * S} ${top} L${cx + 1.45 * S} ${top + 0.42 * S} L${cx + 0.95 * S} ${top + 0.55 * S} L${cx + 0.7 * S} ${top + 2.2 * S} L${cx - 0.7 * S} ${top + 2.2 * S} L${cx - 0.95 * S} ${top + 0.55 * S} L${cx - 1.45 * S} ${top + 0.42 * S} Z`;
  const body = `M${cx - 1.85 * S} ${top - 0.3 * S} L${cx - 1.85 * S} ${top - 2.4 * S} Q${cx - 1.85 * S} ${top - 3.4 * S} ${cx - 0.8 * S} ${top - 3.45 * S} L${cx + 0.8 * S} ${top - 3.45 * S} Q${cx + 1.85 * S} ${top - 3.4 * S} ${cx + 1.85 * S} ${top - 2.4 * S} L${cx + 1.85 * S} ${top - 0.3 * S}`;
  const clampP = (s: number) => `M${cx + s * 1.85 * S} ${top - 0.3 * S} L${cx + s * 1.85 * S} ${top + 0.75 * S} L${cx + s * 1.2 * S} ${top + 0.75 * S} L${cx + s * 1.2 * S} ${top + 0.5 * S}`;
  return (
    <Stage>
      <T x={140} y={230} s="SO FUNKTIONIERT DER TRANSRAPID" c={C.xray} z={24} ls={0.3} />
      <T x={140} y={272} s="Querschnitt" c={C.text} z={36} />
      {/* guideway */}
      <g opacity={beam}>
        <path d={beamPath} fill="url(#hatch)" stroke={C.xray} strokeWidth={4} />
        <T x={cx} y={top + 1.6 * S} s="FAHRWEG" a="middle" c={C.xray} z={22} ls={0.25} />
        {/* long stator under the top slab edges */}
        {[-1, 1].map((s) => <rect key={s} x={cx + s * 1.47 * S - (s > 0 ? 0 : 0.12 * S)} y={top + 0.05 * S} width={0.12 * S} height={0.3 * S} fill={C.b} opacity={0.4 + 0.6 * motor * (0.5 + 0.5 * Math.sin(t * 9))} filter={motor > 0 ? "url(#gl2)" : undefined} />)}
      </g>
      {/* vehicle wrapping the beam */}
      <g opacity={veh} transform={`translate(0 ${dy + (1 - veh) * -60})`}>
        <path d={body} fill="none" stroke={C.white} strokeWidth={5} />
        <line x1={cx - 1.85 * S} y1={top - 0.3 * S} x2={cx + 1.85 * S} y2={top - 0.3 * S} stroke={C.white} strokeWidth={5} />
        {[-1, 1].map((s) => <path key={s} d={clampP(s)} fill="none" stroke={C.white} strokeWidth={8} strokeLinejoin="round" />)}
        {/* support magnets under the slab, pulling up */}
        {[-1, 1].map((s) => <g key={s} opacity={mag}><rect x={cx + s * 1.52 * S - (s > 0 ? 0 : 0.0) - 0.16 * S} y={top + 0.48 * S} width={0.32 * S} height={0.2 * S} fill={C.red} filter="url(#gl2)" />
          {[0, 1].map((i) => <path key={i} d={`M${cx + s * 1.52 * S} ${top + 0.46 * S - i * 14} l-10 12 h20 z`} fill={C.red} opacity={0.5 + 0.5 * Math.sin(t * 6 + i)} />)}</g>)}
        <T x={cx} y={top - 1.6 * S} s="FAHRZEUG" a="middle" c={C.white} z={22} ls={0.25} />
      </g>
      {/* callouts */}
      <g opacity={mag}>
        <line x1={cx + 1.7 * S} y1={top + 0.58 * S} x2={1480} y2={top + 0.58 * S} stroke={C.red} strokeWidth={2} />
        <T x={1495} y={top + 0.58 * S + 9} s="Tragmagnete ziehen nach oben" c={C.red} z={26} w={600} />
      </g>
      <g opacity={lift}>
        <line x1={cx - 1.6 * S} y1={top + 0.47 * S + dy} x2={430} y2={top + 0.3 * S} stroke={C.amber} strokeWidth={2} />
        <T x={415} y={top + 0.3 * S + 9} s="Schwebespalt ≈ 1 cm" c={C.amber} z={28} a="end" />
      </g>
      <g opacity={motor}>
        <line x1={cx + 1.55 * S} y1={top + 0.2 * S} x2={1480} y2={top - 0.4 * S} stroke={C.b} strokeWidth={2} />
        <T x={1495} y={top - 0.4 * S + 9} s="Motor im Fahrweg (Langstator)" c={C.b} z={26} w={600} />
      </g>
      <g opacity={stamp} transform={`translate(${cx} 885) rotate(-3) scale(${1.15 - 0.15 * stamp})`}>
        <rect x={-330} y={-50} width={660} height={84} rx={8} fill="none" stroke={C.green} strokeWidth={6} />
        <T x={0} y={8} s="KANN NICHT ENTGLEISEN" a="middle" z={44} c={C.green} w={900} ls={0.08} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- LOCK: control centre, missing lock, two radio systems, release
export const LockScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const y = 640, x0 = 260, x1 = 1660;
  const lockIn = ramp(t, d * 0.05, d * 0.18), noLock = ramp(t, d * 0.3, d * 0.4), radio = ramp(t, d * 0.45, d * 0.55), release = ramp(t, d * 0.66, d * 0.74), go = ramp(t, d * 0.74, d);
  const wcX = 1240;
  const wave = (xa: number, ya: number, xb: number, yb: number, c: string, ph: number, o: number) => <g opacity={o}>{[0, 1, 2].map((i) => { const u = (t * 0.9 + i / 3 + ph) % 1; return <circle key={i} cx={xa + (xb - xa) * u} cy={ya + (yb - ya) * u} r={8 + 10 * u} fill="none" stroke={c} strokeWidth={3} opacity={1 - u} />; })}</g>;
  return (
    <Stage>
      {/* track with loops */}
      <line x1={x0} y1={y} x2={x1} y2={y} stroke={C.text} strokeWidth={6} />
      <path d={`M${x0} ${y} A 60 60 0 1 1 ${x0} ${y - 1}`} fill="none" stroke={C.text} strokeWidth={6} transform={`translate(-60 0)`} />
      <path d={`M${x1} ${y} A 60 60 0 1 0 ${x1} ${y - 1}`} fill="none" stroke={C.text} strokeWidth={6} transform={`translate(60 0)`} />
      <WorkIcon x={wcX} y={y} label="WERKSTATTWAGEN" />
      <MaglevIcon x={x0 + 120 + go * 520} y={y} label="TR 08" c={release > 0.5 ? C.green : C.white} />
      {/* the guidance system's view: no marker for the work car */}
      <g transform="translate(960 300)">
        <rect x={-300} y={-70} width={600} height={140} rx={12} fill="#0c1219" stroke={C.line} strokeWidth={3} />
        <T x={0} y={-25} s="LEITSTAND" a="middle" z={22} c={C.dim} ls={0.25} />
        <T x={0} y={20} s={release > 0.5 ? "FAHRT FREIGEGEBEN" : "Fahrdienstleiter"} a="middle" z={34} c={release > 0.5 ? C.green : C.text} />
      </g>
      <WorkIcon x={wcX} y={y + 120} dashed o={noLock} label="im Sicherungssystem: unsichtbar" lc={C.dim} />
      {/* the lock that never came */}
      <g transform={`translate(${wcX - 230} ${y - 110})`} opacity={lockIn}>
        <rect x={-26} y={-6} width={52} height={42} rx={7} fill={noLock > 0.5 ? "none" : C.red} stroke={noLock > 0.5 ? C.dim : C.red} strokeWidth={4} strokeDasharray={noLock > 0.5 ? "7 6" : undefined} />
        <path d="M-15 -6 V-22 A15 15 0 0 1 15 -22 V-6" fill="none" stroke={noLock > 0.5 ? C.dim : C.red} strokeWidth={6} />
        <T x={46} y={24} s={noLock > 0.5 ? "Sperre: nicht gesetzt" : "Sperre"} c={noLock > 0.5 ? C.dim : C.red} z={28} />
      </g>
      {/* radio: two different systems */}
      {wave(960, 370, wcX, y - 40, C.amber, 0, radio * (1 - release * 0.6))}
      {wave(960, 370, x0 + 120, y - 40, C.b, 0.4, radio * (1 - release * 0.6))}
      <T x={960} y={470} s="Funk über verschiedene Systeme" a="middle" z={26} c={C.amber} o={radio * (1 - release)} />
      <g opacity={ramp(t, d * 0.9, d)} transform={`translate(${wcX} ${y - 80})`}><path d="M0 -34 L30 18 L-30 18 Z" fill="none" stroke={C.red} strokeWidth={5} /><T x={0} y={10} s="!" a="middle" z={34} c={C.red} w={900} /></g>
    </Stage>
  );
};

// ---------------------------------------------------------------- RESCUE: numbers, then the elevated wreck site
export const RescueScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const c1 = ramp(t, 0.3, 1.2), c2 = ramp(t, 1.6, 2.4), first = ramp(t, d * 0.3, d * 0.4), site = ramp(t, d * 0.55, d * 0.65);
  const gy = 520;
  return (
    <Stage>
      <g opacity={(1 - site) * c1}><T x={760} y={500} s="23" a="middle" z={220} c={C.text} w={900} /><T x={760} y={570} s="Todesopfer" a="middle" z={40} c={C.dim} /></g>
      <g opacity={(1 - site) * c2}><T x={1250} y={500} s="11" a="middle" z={140} c={C.dim} w={800} /><T x={1250} y={570} s="Verletzte" a="middle" z={36} c={C.dim} /></g>
      <T x={960} y={720} s="Erster tödlicher Unfall einer Magnetschwebebahn" a="middle" z={34} c={C.amber} o={first * (1 - site)} />
      <g opacity={site}>
        <rect x={0} y={gy} width={W} height={14} fill={C.concrete} />
        {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={120 + i * 240} y={gy + 14} width={22} height={300} fill="#6d6b65" />)}
        <line x1={0} y1={gy + 314} x2={W} y2={gy + 314} stroke="#3e4a32" strokeWidth={6} />
        {/* wreck */}
        <path d="M640 520 L900 520 L960 470 L1030 505 L1100 520 L1120 520 L1120 470 L1060 455 L990 440 L950 470 L900 470 L640 470 Z" fill="#cfd4da" opacity={0.85} />
        <rect x={1125} y={480} width={70} height={40} fill={C.yellow} transform="rotate(-12 1160 500)" />
        {/* ladders + helpers */}
        {[700, 860, 1210].map((x, i) => <g key={i} opacity={ramp(t, d * 0.65 + i * 0.4, d * 0.75 + i * 0.4)}><line x1={x} y1={gy + 314} x2={x + 40} y2={gy + 10} stroke={C.amber} strokeWidth={5} /><line x1={x + 18} y1={gy + 314} x2={x + 58} y2={gy + 10} stroke={C.amber} strokeWidth={5} /></g>)}
        {Array.from({ length: 46 }).map((_, i) => { const x = 380 + ((i * 97) % 1160), yy = gy + 300 - ((i * 37) % 30); return <circle key={i} cx={x} cy={yy} r={6} fill={i % 5 === 0 ? C.red : C.amber} opacity={ramp(t, d * 0.6 + (i % 10) * 0.12, d * 0.66 + (i % 10) * 0.12)} />; })}
        <T x={960} y={300} s="≈ 200 Helfer · Fahrweg auf Stelzen" a="middle" z={34} c={C.text} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- LAYERS: what the system protects against - and what it doesn't
export const LayersScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const items: [string, string, string][] = [["ENTGLEISEN", "Fahrzeug umklammert den Träger", "✓"], ["ZWEI ZÜGE STOSSEN ZUSAMMEN", "Antrieb steckt im Fahrweg", "✓"], ["HINDERNIS AUF DEM FAHRWEG", "System kennt es nicht", "?"]];
  const human = ramp(t, d * 0.72, d * 0.82);
  return (
    <Stage>
      {items.map(([a, b, m], i) => {
        const x = 520 + i * 440, o = ramp(t, 0.3 + i * d * 0.17, 0.9 + i * d * 0.17);
        const col = i === 2 ? C.amber : C.green;
        return <g key={a} opacity={o} transform={`translate(${x} 520)`}>
          <path d="M0 -200 L150 -145 L150 20 Q150 140 0 200 Q-150 140 -150 20 L-150 -145 Z" fill="#0c141c" stroke={col} strokeWidth={6} />
          {a.split(" ").reduce<string[]>((acc, w) => { const l = acc[acc.length - 1]; if (l && (l + " " + w).length <= 14) acc[acc.length - 1] = l + " " + w; else acc.push(w); return acc; }, []).map((line, j) => <T key={j} x={0} y={-70 + j * 30} s={line} a="middle" z={22} c={col} ls={0.1} />)}
          <T x={0} y={40} s={b} a="middle" z={20} c={C.text} w={600} />
          <T x={0} y={130} s={m} a="middle" z={m === "?" ? 80 : 44} c={col} w={800} />
        </g>;
      })}
      <g opacity={human} transform="translate(1400 860)"><T x={0} y={0} s="→ nur ein Mensch, der daran denkt" a="middle" z={34} c={C.amber} /></g>
    </Stage>
  );
};

// ---------------------------------------------------------------- VERDICT
export const VerdictScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const a = ramp(t, 0.2, 1.0), b = ramp(t, d * 0.25, d * 0.37), c = ramp(t, d * 0.45, d * 0.57), e = ramp(t, d * 0.72, d * 0.82);
  return (
    <Stage>
      <g opacity={a}>
        <path d="M960 230 L1180 320 L740 320 Z" fill="none" stroke={C.dim} strokeWidth={4} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={790 + i * 80} y={340} width={22} height={150} fill="none" stroke={C.dim} strokeWidth={4} />)}
        <line x1={740} y1={510} x2={1180} y2={510} stroke={C.dim} strokeWidth={4} />
        <T x={960} y={580} s="LANDGERICHT OSNABRÜCK" a="middle" z={30} c={C.dim} ls={0.2} />
      </g>
      <T x={960} y={665} s="Fahrlässige Tötung in 23 Fällen" a="middle" z={50} o={b} />
      <T x={960} y={750} s="2 Fahrdienstleiter · Bewährungsstrafen" a="middle" z={56} c={C.amber} w={900} o={c} />
      <T x={960} y={830} s="Später: Prozess gegen zwei Betriebsleiter" a="middle" z={32} c={C.dim} o={e} />
    </Stage>
  );
};

// ---------------------------------------------------------------- END (memorial + channel)
export const EndScene: React.FC<{ t: number; d: number }> = ({ t, d }) => (
  <Stage bg="#000" grid={false}>
    <g opacity={ramp(t, d * 0.35, d * 0.55)}>
      {Array.from({ length: 23 }).map((_, i) => { const row = i < 12 ? 0 : 1, n = row ? 11 : 12, j = row ? i - 12 : i; const x = 960 + (j - (n - 1) / 2) * 52, y = 360 + row * 56; const fl = 0.85 + 0.15 * Math.sin(t * 6 + i * 1.9);
        return <g key={i}><circle cx={x} cy={y} r={18} fill="#ffc777" opacity={0.15 * fl} /><circle cx={x} cy={y} r={5.5 * fl} fill="#ffe2ad" /></g>; })}
      <T x={960} y={540} s="In Erinnerung an die 23 Opfer von Lathen" a="middle" z={46} w={500} />
      <T x={960} y={600} s="22. September 2006" a="middle" z={32} c={C.dim} w={500} />
      <T x={960} y={900} s="Quellen: Presseberichte (dpa, AFP), Landgericht Osnabrück, Landtag Niedersachsen · Rekonstruktion vereinfacht" a="middle" z={20} c="#56657a" w={500} />
    </g>
    <g opacity={ramp(t, d * 0.6, d * 0.75)} transform="translate(960 735)">
      <g transform="translate(-235 0)"><LogoMark size={56} t={t} /></g>
      <T x={-190} y={14} s="DIE SEKUNDE DAVOR" z={38} w={800} ls={0.12} />
      <T x={-190} y={52} s="@DieSekundeDavor3D" z={22} c={C.dim} w={500} mono ls={0.08} />
    </g>
  </Stage>
);
