// 2D reconstruction graphics for Bad Aibling (SVG, authored 1920x1080, image area is the 2.39:1 band y 138..942).
import React from "react";
import { interpolate, Easing } from "remotion";

const W = 1920, H = 1080;
export const FONT = '"Inter Display", Inter, sans-serif';
export const MONO = '"JetBrains Mono", monospace';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);
export const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });
export const C = { bg: "#060a10", grid: "#101b28", line: "#2a3d55", text: "#e9eef5", dim: "#7d8fa6", a: "#ffb547", b: "#57a8ff", red: "#ff4636", green: "#3ee08a", amber: "#ffc23a", white: "#f4f6ff", water: "#173a5c" };

export const Stage: React.FC<{ children: React.ReactNode; bg?: string }> = ({ children, bg = C.bg }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, background: bg }}>
    <defs>
      <radialGradient id="vg" cx="50%" cy="50%" r="72%"><stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.7" /></radialGradient>
      <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <pattern id="gridp" width="60" height="60" patternUnits="userSpaceOnUse"><path d="M60 0 L0 0 0 60" fill="none" stroke={C.grid} strokeWidth="1.2" /></pattern>
    </defs>
    <rect width={W} height={H} fill="url(#gridp)" opacity={0.7} />
    {children}
    <rect width={W} height={H} fill="url(#vg)" />
  </svg>
);

export const T: React.FC<{ x: number; y: number; s: string; c?: string; z?: number; a?: "start" | "middle" | "end"; o?: number; w?: number; mono?: boolean; ls?: number }> = ({ x, y, s, c = C.text, z = 30, a = "start", o = 1, w = 700, mono = false, ls = 0.02 }) => (
  <text x={x} y={y} fill={c} fontSize={z} fontFamily={mono ? MONO : FONT} fontWeight={w} textAnchor={a} opacity={o} letterSpacing={`${ls}em`}>{s}</text>
);

const TrainIcon: React.FC<{ x: number; y: number; rot: number; c: string; s?: number; label?: string }> = ({ x, y, rot, c, s = 1, label }) => (
  <g transform={`translate(${x} ${y})`}>
    <g transform={`rotate(${rot}) scale(${s})`} filter="url(#gl)">
      <rect x={-46} y={-9} width={78} height={18} rx={4} fill={c} />
      <path d={`M32 -9 Q48 -9 50 0 Q48 9 32 9 Z`} fill={c} />
      <circle cx={46} cy={0} r={3} fill="#fff" />
    </g>
    {label && <T x={0} y={-24} s={label} c={c} z={24} a="middle" mono />}
  </g>
);

// ---------------------------------------------------------------- MAP of the Mangfall valley line
const LON0 = 11.62, LON1 = 12.2, LAT0 = 47.80, LAT1 = 47.95, CL = Math.cos((47.87 * Math.PI) / 180);
const SC = 1500 / ((LON1 - LON0) * CL);
const P = (lon: number, lat: number): [number, number] => [210 + (lon - LON0) * CL * SC, 540 - (lat - 47.875) * SC];
const LINE: [number, number][] = [[11.70, 47.886], [11.77, 47.895], [11.84, 47.905], [11.90, 47.885], [11.96, 47.868], [12.01, 47.864], [12.04, 47.857], [12.067, 47.849], [12.10, 47.852], [12.128, 47.856]];
const RIVER: [number, number][] = [[11.66, 47.90], [11.75, 47.905], [11.84, 47.912], [11.91, 47.893], [11.97, 47.876], [12.02, 47.872], [12.06, 47.86], [12.10, 47.86], [12.16, 47.87]];
const path = (pts: [number, number][]) => "M" + pts.map(([a, b]) => P(a, b).map((n) => n.toFixed(1)).join(" ")).join(" L");
const STATIONS: [string, number, number, number][] = [["Holzkirchen", 11.70, 47.886, -1], ["Bad Aibling", 12.01, 47.864, -1], ["Kolbermoor", 12.067, 47.849, 1], ["Rosenheim", 12.128, 47.856, -1]];

export const MapScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const draw = ramp(t, 0.2, d * 0.35);
  const hi = ramp(t, d * 0.45, d * 0.6);
  const seg = LINE.slice(5, 8);
  return (
    <Stage>
      <path d={path(RIVER)} fill="none" stroke={C.water} strokeWidth={9} opacity={0.9} />
      <T x={P(11.80, 47.918)[0]} y={P(11.80, 47.918)[1]} s="Mangfall" c="#3f78ad" z={24} w={600} />
      <path d={path(LINE)} fill="none" stroke={C.text} strokeWidth={5} strokeDasharray="4000" strokeDashoffset={4000 * (1 - draw)} />
      <path d={path(seg)} fill="none" stroke={C.amber} strokeWidth={12} opacity={hi} filter="url(#gl)" />
      {STATIONS.map(([n, lo, la, side], i) => { const [x, y] = P(lo, la); const o = ramp(t, 0.4 + i * 0.5, 0.9 + i * 0.5); return <g key={n} opacity={o}><circle cx={x} cy={y} r={10} fill={C.bg} stroke={C.text} strokeWidth={4} /><T x={x} y={y + (side > 0 ? 50 : -24)} s={n} z={28} a="middle" c={C.text} w={600} /></g>; })}
      <g opacity={hi}><T x={P(12.038, 47.857)[0]} y={P(12.038, 47.857)[1] - 40} s="EINGLEISIG" c={C.amber} z={24} a="middle" ls={0.25} /></g>
      <T x={140} y={230} s="MANGFALLTALBAHN" c={C.dim} z={26} ls={0.25} />
      <T x={140} y={272} s="Holzkirchen – Rosenheim" c={C.text} z={36} />
    </Stage>
  );
};

// ---------------------------------------------------------------- BLOCK logic (stations, single track, interlocking)
const Sig: React.FC<{ x: number; y: number; red: boolean; flip?: boolean; zs?: boolean; s?: number }> = ({ x, y, red, flip, zs, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <line x1={0} y1={0} x2={0} y2={-70} stroke="#7d8fa6" strokeWidth={4} />
    <rect x={-16} y={-118} width={32} height={56} rx={6} fill="#0b0f14" stroke="#33404f" strokeWidth={2} />
    <circle cx={0} cy={-104} r={9} fill={red ? C.red : "#3a1a17"} filter={red ? "url(#gl)" : undefined} />
    <circle cx={0} cy={-77} r={9} fill={!red ? C.green : "#14301f"} filter={!red ? "url(#gl)" : undefined} />
    {zs !== undefined && <g>{[[0, -48], [-10, -34], [10, -34]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={4.5} fill={zs ? C.white : "#2a2e36"} filter={zs ? "url(#gl)" : undefined} />)}</g>}
  </g>
);

export const BlockScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const y = 560, xA = 360, xK = 1560;
  const bIn = ramp(t, d * 0.3, d * 0.55);
  const occ = bIn > 0.05;
  const lock = ramp(t, d * 0.62, d * 0.72);
  return (
    <Stage>
      {/* stations with passing loops */}
      {[xA, xK].map((x, i) => <g key={i}>
        <path d={`M${x - 220} ${y} L${x + 220} ${y}`} stroke={C.text} strokeWidth={6} />
        <path d={`M${x - 170} ${y} L${x - 120} ${y - 70} L${x + 120} ${y - 70} L${x + 170} ${y}`} fill="none" stroke={C.text} strokeWidth={6} />
        <T x={x} y={y + 70} s={i === 0 ? "Bad Aibling" : "Kolbermoor"} a="middle" c={C.dim} z={30} w={600} />
      </g>)}
      <line x1={xA + 220} y1={y} x2={xK - 220} y2={y} stroke={occ ? C.red : C.text} strokeWidth={occ ? 10 : 6} opacity={occ ? 0.9 : 1} />
      <T x={W / 2} y={y - 110} s={occ ? "ABSCHNITT BESETZT" : "EIN GLEIS · KEIN AUSWEICHEN"} a="middle" c={occ ? C.red : C.amber} z={26} ls={0.18} />
      <Sig x={xA + 200} y={y - 12} red={occ} s={0.9} />
      <Sig x={xK - 200} y={y - 12} red flip s={0.9} />
      <TrainIcon x={xA + 40} y={y} rot={0} c={C.a} label="aus Holzkirchen" />
      <TrainIcon x={xK + 80 - bIn * 560} y={y} rot={180} c={C.b} label="aus Rosenheim" />
      {/* signal box + lock */}
      <g transform={`translate(${xA} 300)`} opacity={ramp(t, 0.3, 1)}>
        <rect x={-110} y={-60} width={220} height={90} rx={10} fill="#0d141d" stroke={C.line} strokeWidth={3} />
        <T x={0} y={-12} s="STELLWERK" a="middle" z={22} c={C.dim} ls={0.2} />
        <T x={0} y={18} s="Fahrdienstleiter" a="middle" z={24} />
      </g>
      <g opacity={lock} transform={`translate(${xA + 200} ${y - 190})`}>
        <rect x={-22} y={-4} width={44} height={36} rx={6} fill={C.red} />
        <path d="M-13 -4 V-18 A13 13 0 0 1 13 -18 V-4" fill="none" stroke={C.red} strokeWidth={6} />
        <T x={40} y={22} s="Signal gesperrt" c={C.red} z={26} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- EMERGENCY CALL (wrong button)
export const CallScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const k1 = ramp(t, d * 0.12, d * 0.2), wrong = ramp(t, d * 0.32, d * 0.4), miss = ramp(t, d * 0.45, d * 0.55), again = ramp(t, d * 0.6, d * 0.68), late = ramp(t, d * 0.82, d * 0.9);
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  const wave = (x1: number, x2: number, y: number, c: string, o: number, ph: number) => <g opacity={o}>{[0, 1, 2, 3].map((i) => { const u = ((t * 1.2 + i * 0.25 + ph) % 1); return <circle key={i} cx={x1 + (x2 - x1) * u} cy={y} r={10 + 6 * u} fill="none" stroke={c} strokeWidth={4} opacity={1 - u} />; })}</g>;
  return (
    <Stage>
      <g transform="translate(420 540)" opacity={k1}>
        <rect x={-210} y={-300} width={420} height={600} rx={28} fill="#0c1219" stroke={C.line} strokeWidth={3} />
        <T x={0} y={-240} s="ZUGFUNK · NOTRUF" a="middle" z={24} c={C.dim} ls={0.18} />
        {keys.map((s, i) => { const x = -120 + (i % 3) * 120, y = -150 + Math.floor(i / 3) * 105; const hit = i === 7; return <g key={s}><rect x={x - 44} y={y - 40} width={88} height={78} rx={14} fill={hit && wrong > 0 ? "#3b0f0b" : "#141d28"} stroke={hit && wrong > 0 ? C.red : "#2c3a4c"} strokeWidth={hit ? 4 : 2} /><T x={x} y={y + 12} s={s} a="middle" z={34} c={hit && wrong > 0 ? C.red : C.text} mono /></g>; })}
      </g>
      <T x={420} y={910} s="Falsche Taste" a="middle" z={34} c={C.red} o={wrong} />
      {/* destinations */}
      <g transform="translate(1440 360)"><rect x={-260} y={-50} width={520} height={100} rx={16} fill="#0c1219" stroke={C.line} strokeWidth={3} /><T x={0} y={12} s="Lokführer · beide Züge" a="middle" z={32} /></g>
      <g transform="translate(1440 720)" opacity={miss}><rect x={-260} y={-50} width={520} height={100} rx={16} fill="#0c1219" stroke={C.dim} strokeWidth={3} strokeDasharray="10 8" /><T x={0} y={12} s="falscher Empfänger" a="middle" z={32} c={C.dim} /></g>
      {wave(640, 1180, 680, C.dim, miss * (1 - again), 0)}
      <T x={1440} y={460} s="✗ kein Notruf angekommen" a="middle" z={30} c={C.red} o={miss * (1 - again)} />
      {wave(640, 1180, 380, C.amber, again, 0.3)}
      <T x={1440} y={470} s="2. Versuch …" a="middle" z={30} c={C.amber} o={again * (1 - late)} />
      <g opacity={late} transform={`translate(1440 540) rotate(-6) scale(${1.2 - 0.2 * late})`}>
        <rect x={-190} y={-62} width={380} height={110} rx={10} fill="none" stroke={C.red} strokeWidth={8} />
        <T x={0} y={18} s="ZU SPÄT" a="middle" z={64} c={C.red} w={900} ls={0.1} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- RESCUE (site between canal and hillside)
export const RescueScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const c1 = ramp(t, 0.3, 1.2), c2 = ramp(t, 1.6, 2.4), site = ramp(t, d * 0.35, d * 0.45), boats = ramp(t, d * 0.6, d * 0.8);
  const heli = ramp(t, d * 0.55, d * 0.95);
  return (
    <Stage>
      {/* hillside contours */}
      {Array.from({ length: 9 }).map((_, i) => <path key={i} d={`M0 ${190 + i * 26} C 500 ${120 + i * 30}, 1100 ${150 + i * 34}, 1920 ${210 + i * 24}`} fill="none" stroke="#1f3a2a" strokeWidth={3} opacity={site} />)}
      <T x={1700} y={250} s="Hang · Wald" c="#3f7a55" z={26} a="end" o={site} />
      <path d="M0 640 C 600 600, 1300 620, 1920 660" fill="none" stroke={C.text} strokeWidth={6} opacity={site} />
      <path d="M0 760 C 600 730, 1300 740, 1920 780" fill="none" stroke={C.water} strokeWidth={70} opacity={site} />
      <T x={1700} y={840} s="Kanal" c="#4f8fc4" z={26} a="end" o={site} />
      <g opacity={site} transform="translate(960 622)"><circle r={36 + 8 * Math.sin(t * 5)} fill="none" stroke={C.red} strokeWidth={5} /><path d="M-18 -18 L18 18 M18 -18 L-18 18" stroke={C.red} strokeWidth={7} /></g>
      {[0, 1, 2].map((i) => <g key={i} opacity={boats} transform={`translate(${380 + i * 520 + (1 - boats) * -120} ${760})`}><path d="M-34 -8 L34 -8 L24 10 L-24 10 Z" fill={C.amber} /><T x={0} y={-18} s="Boot" a="middle" z={18} c={C.amber} /></g>)}
      <g opacity={heli} transform={`translate(${200 + heli * 680} ${330 - heli * 40})`}><ellipse rx={36} ry={14} fill={C.text} /><line x1={-60} y1={-20} x2={60} y2={-20} stroke={C.text} strokeWidth={4} /><line x1={30} y1={0} x2={74} y2={-6} stroke={C.text} strokeWidth={6} /></g>
      <g opacity={c1 * (1 - site * 0.75)}><T x={960} y={470} s="12" a="middle" z={210} c={C.text} w={900} /><T x={960} y={540} s="Todesopfer" a="middle" z={40} c={C.dim} /></g>
      <g opacity={c2 * (1 - site * 0.75)}><T x={1450} y={470} s="≈ 90" a="middle" z={120} c={C.dim} w={800} /><T x={1450} y={540} s="Verletzte" a="middle" z={36} c={C.dim} /></g>
    </Stage>
  );
};

// ---------------------------------------------------------------- SAFETY LAYERS vs substitute signal
export const LayersScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const items = [["STELLWERK", "verweigert die Fahrt"], ["ZUGBEEINFLUSSUNG", "würde den Zug bremsen"], ["MENSCH", "muss sich sicher sein"]];
  const arrow = ramp(t, d * 0.42, d * 0.7);
  return (
    <Stage>
      {items.map(([a, b], i) => {
        const x = 520 + i * 440, o = ramp(t, 0.3 + i * 0.6, 0.9 + i * 0.6), broken = i < 2 && arrow > (i + 1) * 0.3;
        const col = i === 2 ? C.amber : broken ? "#5a6474" : C.green;
        return <g key={a} opacity={o} transform={`translate(${x} 520)`}>
          <path d="M0 -190 L130 -140 L130 20 Q130 130 0 190 Q-130 130 -130 20 L-130 -140 Z" fill="#0c141c" stroke={col} strokeWidth={6} />
          <T x={0} y={-40} s={a} a="middle" z={22} c={col} ls={0.15} />
          <T x={0} y={10} s={b} a="middle" z={22} c={C.text} w={600} />
          <T x={0} y={90} s={i === 2 ? "?" : broken ? "überstimmt" : "✓"} a="middle" z={i === 2 ? 70 : 34} c={col} w={800} />
        </g>;
      })}
      <g opacity={arrow > 0 ? 1 : 0}>
        <line x1={160} y1={520} x2={160 + arrow * 1240} y2={520} stroke={C.white} strokeWidth={10} filter="url(#gl)" />
        <path d={`M${170 + arrow * 1240} 520 l-34 -22 v44 z`} fill={C.white} />
        <g transform="translate(160 400)">{[[0, -14], [-12, 6], [12, 6]].map(([a, b], i) => <circle key={i} cx={a} cy={b} r={8} fill={C.white} filter="url(#gl)" />)}</g>
        <T x={160} y={350} s="Ersatzsignal Zs 1" a="middle" z={28} c={C.white} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- VERDICT
export const VerdictScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const a = ramp(t, 0.2, 1.0), b = ramp(t, d * 0.3, d * 0.42), c = ramp(t, d * 0.55, d * 0.68);
  return (
    <Stage>
      <g opacity={a}>
        <path d="M960 250 L1180 340 L740 340 Z" fill="none" stroke={C.dim} strokeWidth={4} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={790 + i * 80} y={360} width={22} height={170} fill="none" stroke={C.dim} strokeWidth={4} />)}
        <line x1={740} y1={550} x2={1180} y2={550} stroke={C.dim} strokeWidth={4} />
        <T x={960} y={620} s="LANDGERICHT TRAUNSTEIN · 2016" a="middle" z={30} c={C.dim} ls={0.2} />
      </g>
      <T x={960} y={710} s="Fahrlässige Tötung" a="middle" z={52} o={b} />
      <T x={960} y={800} s="3 Jahre und 6 Monate Haft" a="middle" z={64} c={C.amber} w={900} o={c} />
    </Stage>
  );
};

export const EndScene: React.FC<{ t: number; d: number }> = ({ t, d }) => (
  <Stage bg="#000">
    <g opacity={ramp(t, d * 0.4, d * 0.6)}>
      {Array.from({ length: 12 }).map((_, i) => { const fl = 0.85 + 0.15 * Math.sin(t * 6 + i * 1.9); return <g key={i}><circle cx={630 + i * 60} cy={430} r={20} fill="#ffc777" opacity={0.15 * fl} /><circle cx={630 + i * 60} cy={430} r={6 * fl} fill="#ffe2ad" /></g>; })}
      <T x={960} y={560} s="In Erinnerung an die 12 Opfer von Bad Aibling" a="middle" z={46} w={500} />
      <T x={960} y={620} s="9. Februar 2016" a="middle" z={32} c={C.dim} w={500} />
      <T x={960} y={900} s="Quellen: Bundesstelle für Eisenbahnunfalluntersuchung · Landgericht Traunstein · Rekonstruktion vereinfacht" a="middle" z={20} c="#56657a" w={500} />
    </g>
  </Stage>
);
