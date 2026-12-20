// 2D reconstruction graphics for Eschede: "case file" blueprints (technical drawings with dimension lines),
// a route map, the switch plan, the five clues of the investigation, the verdict and the memorial end card.
// SVG authored at 1920x1080; the picture band is y 138..942 in the 2.39:1 frame.
import React from "react";
import { interpolate, Easing } from "remotion";
import { LogoMark } from "../lathen/Brand";

const W = 1920, H = 1080;
export const FONT = '"Inter Display", Inter, sans-serif';
export const MONO = '"JetBrains Mono", monospace';
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.33, 0, 0.2, 1);
export const ramp = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: ease });
export const C = { bg: "#061321", grid: "#0d2236", grid2: "#0a1b2c", ink: "#d6e9ff", dim: "#6f8eaf", cyan: "#6fd3ff", red: "#ff4a3d", green: "#3ee08a", amber: "#ffb547", white: "#f4f7ff", steel: "#b9c6d4", rubber: "#2b2f35", paper: "#e9e2cf" };

// ---------------------------------------------------------------- primitives
export const Stage: React.FC<{ children: React.ReactNode; bg?: string; grid?: boolean; sheet?: string }> = ({ children, bg = C.bg, grid = true, sheet }) => (
  <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, background: bg }}>
    <defs>
      <radialGradient id="vg" cx="50%" cy="50%" r="72%"><stop offset="55%" stopColor="#000" stopOpacity="0" /><stop offset="100%" stopColor="#000" stopOpacity="0.7" /></radialGradient>
      <filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <filter id="gl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      <pattern id="gridS" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 L0 0 0 20" fill="none" stroke={C.grid2} strokeWidth="1" /></pattern>
      <pattern id="gridL" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="url(#gridS)" /><path d="M100 0 L0 0 0 100" fill="none" stroke={C.grid} strokeWidth="1.6" /></pattern>
      <pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="12" stroke={C.ink} strokeWidth="2" opacity="0.45" /></pattern>
      <pattern id="hatchR" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><line x1="0" y1="0" x2="0" y2="10" stroke={C.cyan} strokeWidth="2" opacity="0.5" /></pattern>
      <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill={C.ink} /></marker>
      <marker id="arR" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill={C.red} /></marker>
    </defs>
    {grid && <rect width={W} height={H} fill="url(#gridL)" opacity={0.9} />}
    {children}
    {sheet && <TitleBlock s={sheet} />}
    <rect width={W} height={H} fill="url(#vg)" />
  </svg>
);
const TitleBlock: React.FC<{ s: string }> = ({ s }) => (
  <g transform="translate(1440 838)" opacity={0.9}>
    <rect width={400} height={78} fill="none" stroke={C.dim} strokeWidth={2} />
    <line x1={0} y1={30} x2={400} y2={30} stroke={C.dim} strokeWidth={1.5} />
    <line x1={250} y1={30} x2={250} y2={78} stroke={C.dim} strokeWidth={1.5} />
    <T x={12} y={22} s="AKTE ESCHEDE · ICE 884 · 03.06.1998" z={15} c={C.dim} mono />
    <T x={12} y={62} s={s} z={22} c={C.ink} mono w={700} />
    <T x={262} y={62} s="DIE SEKUNDE DAVOR" z={13} c={C.dim} mono />
  </g>
);
export const T: React.FC<{ x: number; y: number; s: string; c?: string; z?: number; a?: "start" | "middle" | "end"; o?: number; w?: number; mono?: boolean; ls?: number }> = ({ x, y, s, c = C.ink, z = 30, a = "start", o = 1, w = 700, mono = false, ls = 0.02 }) => (
  <text x={x} y={y} fill={c} fontSize={z} fontFamily={mono ? MONO : FONT} fontWeight={w} textAnchor={a} opacity={o} letterSpacing={`${ls}em`}>{s}</text>
);
/** a path drawn on like a pen stroke (k 0..1) */
const Pen: React.FC<{ d: string; k: number; c?: string; w?: number; fill?: string; dash?: string; o?: number; f?: string }> = ({ d, k, c = C.ink, w = 3, fill = "none", dash, o = 1, f }) => (
  k <= 0 ? null : <path d={d} pathLength={1} stroke={c} strokeWidth={w} fill={fill} opacity={o} filter={f} strokeLinecap="round" strokeLinejoin="round"
    strokeDasharray={dash ?? "1 1"} strokeDashoffset={dash ? undefined : 1 - k} />
);
/** dimension line with arrows and a value */
const Dim: React.FC<{ x1: number; y1: number; x2: number; y2: number; s: string; o: number; c?: string; off?: number }> = ({ x1, y1, x2, y2, s, o, c = C.ink, off = -14 }) => {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
  return (
    <g opacity={o}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={2} markerStart="url(#ar)" markerEnd="url(#ar)" />
      {vert ? <T x={mx + 14} y={my + 8} s={s} z={24} c={c} mono w={600} /> : <T x={mx} y={my + off} s={s} z={24} c={c} a="middle" mono w={600} />}
    </g>
  );
};
const Leader: React.FC<{ x: number; y: number; tx: number; ty: number; s: string; o: number; c?: string; sub?: string }> = ({ x, y, tx, ty, s, o, c = C.ink, sub }) => (
  <g opacity={o}>
    <circle cx={x} cy={y} r={5} fill={c} />
    <polyline points={`${x},${y} ${tx},${ty} ${tx + (tx > x ? 30 : -30)},${ty}`} fill="none" stroke={c} strokeWidth={2} />
    <T x={tx + (tx > x ? 40 : -40)} y={ty + 9} s={s} z={26} c={c} a={tx > x ? "start" : "end"} w={700} />
    {sub && <T x={tx + (tx > x ? 40 : -40)} y={ty + 40} s={sub} z={20} c={C.dim} a={tx > x ? "start" : "end"} mono w={500} />}
  </g>
);
const Stamp: React.FC<{ x: number; y: number; s: string; o: number; c?: string; rot?: number; z?: number }> = ({ x, y, s, o, c = C.red, rot = -8, z = 40 }) => {
  const sc = 1 + (1 - o) * 0.6, w = s.length * z * 0.62 + 50;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${sc})`} opacity={o}>
      <rect x={-w / 2} y={-z * 0.95} width={w} height={z * 1.5} fill="none" stroke={c} strokeWidth={5} rx={6} />
      <T x={0} y={z * 0.15} s={s} z={z} c={c} a="middle" w={900} ls={0.08} />
    </g>
  );
};
const Header: React.FC<{ k: string; title: string; o: number; c?: string }> = ({ k, title, o, c = C.amber }) => (
  <g opacity={o}>
    <T x={150} y={220} s={k} z={22} c={c} mono ls={0.3} />
    <line x1={150} y1={238} x2={150 + 80 * o} y2={238} stroke={c} strokeWidth={3} />
    <T x={150} y={292} s={title} z={52} c={C.white} w={300} />
  </g>
);
const Check: React.FC<{ x: number; y: number; ok: boolean; o: number; s: string; z?: number }> = ({ x, y, ok, o, s, z = 28 }) => (
  <g opacity={o} transform={`translate(${x} ${y})`}>
    <circle r={20} fill="none" stroke={ok ? C.green : C.red} strokeWidth={4} />
    {ok ? <path d="M-9 0 L-2 8 L10 -8" stroke={C.green} strokeWidth={5} fill="none" strokeLinecap="round" /> : <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke={C.red} strokeWidth={5} strokeLinecap="round" />}
    <T x={36} y={z * 0.34} s={s} z={z} c={ok ? C.green : C.ink} w={650} />
  </g>
);

// ---------------------------------------------------------------- wheel sections (half profile, axle at the left)
/** half cross-section of a wheel as seen in a radial cut: x right = towards rim, y down = axle direction */
const Monoblock: React.FC<{ x: number; y: number; k: number; s?: number }> = ({ x, y, k, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Pen k={k} d="M0 -40 L0 40 L60 40 L60 22 L250 30 L250 66 L320 72 L326 60 L330 -60 L320 -66 L250 -60 L250 -30 L60 -22 L60 -40 Z" w={3.5} fill={k > 0.98 ? "url(#hatch)" : "none"} />
    <Pen k={ramp(k, 0.6, 1)} d="M330 -60 Q352 -64 352 -44 L340 -40" w={3.5} />
  </g>
);
const Resilient: React.FC<{ x: number; y: number; k: number; s?: number; thin?: number; crack?: number; xray?: number }> = ({ x, y, k, s = 1, thin = 0, crack = 0, xray = 0 }) => {
  const tt = 34 - thin * 18; // tyre thickness
  const r0 = 302 - tt; // inner radius of tyre (x)
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* wheel body */}
      <Pen k={k} d={`M0 -40 L0 40 L60 40 L60 22 L230 28 L230 56 L${r0 - 16} 56 L${r0 - 16} -56 L230 -56 L230 -28 L60 -22 L60 -40 Z`} w={3.5} fill={k > 0.98 ? "url(#hatch)" : "none"} />
      {/* rubber ring */}
      <rect x={r0 - 16} y={-56} width={16} height={112} fill={C.rubber} stroke={C.amber} strokeWidth={3} opacity={ramp(k, 0.4, 0.8)} />
      {/* steel tyre */}
      <Pen k={ramp(k, 0.3, 1)} d={`M${r0} -66 L${r0 + tt} -64 L${r0 + tt + 4} -52 L${r0 + tt} 64 L${r0} 66 Z`} w={3.5} c={C.cyan} fill={k > 0.98 ? "url(#hatchR)" : "none"} />
      <Pen k={ramp(k, 0.7, 1)} d={`M${r0 + tt + 4} -52 Q${r0 + tt + 24} -58 ${r0 + tt + 22} -40 L${r0 + tt + 10} -36`} w={3.5} c={C.cyan} />
      {crack > 0 && <path d={`M${r0} 10 l${6 * crack} -6 l${4 * crack} 8 l${6 * crack} -5 l${5 * crack} 7`} stroke={C.red} strokeWidth={4} fill="none" filter="url(#gl2)" opacity={0.4 + 0.6 * xray} />}
    </g>
  );
};

// ---------------------------------------------------------------- MAP
const LON0 = 10.15, LAT0 = 52.96, SC = 620, CL = Math.cos((53 * Math.PI) / 180);
const P = (lon: number, lat: number): [number, number] => [900 + (lon - LON0) * CL * SC, 540 - (lat - LAT0) * SC];
const LINE: [number, number][] = [[9.74, 52.376], [9.93, 52.5], [10.08, 52.623], [10.24, 52.735], [10.42, 52.86], [10.56, 52.965], [10.53, 53.08], [10.41, 53.25], [10.2, 53.4], [10.006, 53.553]];
const TOWNS: [string, number, number, boolean][] = [["Hannover", 9.74, 52.376, false], ["Celle", 10.08, 52.623, false], ["Eschede", 10.24, 52.735, true], ["Uelzen", 10.56, 52.965, false], ["Lüneburg", 10.41, 53.25, false], ["Hamburg", 10.006, 53.553, false]];
export const MapScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const draw = ramp(t, 0.3, d * 0.45), lbl = ramp(t, d * 0.45, d * 0.6), br = ramp(t, d * 0.62, d * 0.75);
  const pd = "M" + LINE.map(([a, b]) => P(a, b).map((n) => n.toFixed(1)).join(" ")).join(" L");
  const [ex, ey] = P(10.24, 52.735);
  const pulse = 0.5 + 0.5 * Math.sin(t * 5);
  return (
    <Stage sheet="BLATT 1 · STRECKE">
      <ellipse cx={P(10.3, 52.95)[0]} cy={P(10.3, 52.95)[1]} rx={170} ry={120} fill="#1a3b2a" opacity={0.35 * ramp(t, 0.2, 1.5)} />
      <T x={P(10.0, 53.06)[0]} y={P(10.0, 53.06)[1]} s="LÜNEBURGER HEIDE" z={26} c="#79b98d" ls={0.3} o={ramp(t, 0.5, 1.6)} />
      <Pen k={draw} d={pd} c={C.white} w={7} f="url(#gl2)" />
      <path d={pd} stroke={C.red} strokeWidth={2.5} fill="none" strokeDasharray="14 10" opacity={draw} />
      {TOWNS.map(([n, lo, la, hi], i) => { const [x, y] = P(lo, la); const o = ramp(t, 0.6 + i * 0.4, 1.1 + i * 0.4); return (
        <g key={n} opacity={o}>
          <circle cx={x} cy={y} r={hi ? 12 : 9} fill={C.bg} stroke={hi ? C.red : C.ink} strokeWidth={4} />
          {hi && <circle cx={x} cy={y} r={22 + 16 * pulse} fill="none" stroke={C.red} strokeWidth={3} opacity={0.8 - 0.6 * pulse} />}
          <T x={x + (n === "Hamburg" || n === "Lüneburg" ? 24 : -24)} y={y + 10} s={n} z={hi ? 38 : 30} a={n === "Hamburg" || n === "Lüneburg" ? "start" : "end"} c={hi ? C.white : C.ink} w={hi ? 800 : 600} />
        </g>
      ); })}
      <g opacity={lbl}>
        <T x={P(9.74, 52.376)[0] + 26} y={P(9.74, 52.376)[1] + 10} s="← aus München" z={24} c={C.dim} mono />
      </g>
      <g opacity={br}>
        <line x1={ex + 20} y1={ey + 10} x2={ex + 260} y2={ey + 120} stroke={C.amber} strokeWidth={2.5} />
        <rect x={ex + 260} y={ey + 70} width={430} height={110} fill="#081a2b" stroke={C.amber} strokeWidth={2.5} />
        <T x={ex + 282} y={ey + 112} s="STRASSENBRÜCKE" z={24} c={C.amber} mono ls={0.08} />
        <T x={ex + 282} y={ey + 156} s="Landkreis Celle, Niedersachsen" z={26} c={C.ink} w={600} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- WHEEL: monoblock vs rubber-sprung (blueprint)
export const WheelScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), a = ramp(t, 0.6, d * 0.3), b = ramp(t, d * 0.42, d * 0.7), lb = ramp(t, d * 0.62, d * 0.78), st = ramp(t, d * 0.84, d * 0.9);
  const vib = Math.sin(t * 40) * 3 * ramp(t, d * 0.3, d * 0.34) * (1 - ramp(t, d * 0.4, d * 0.44));
  return (
    <Stage sheet="BLATT 2 · RADSATZ">
      <Header k="SCHNITT A–A · M 1:5" title="Zwei Räder" o={h} />
      <g opacity={1 - 0.55 * b}>
        <T x={230} y={395} s="MONOBLOCKRAD" z={26} c={C.cyan} mono ls={0.12} o={a} />
        <Monoblock x={230} y={590 + vib} k={a} s={1.55} />
        <line x1={210} y1={430} x2={210} y2={750} stroke={C.dim} strokeWidth={2} strokeDasharray="18 6 4 6" opacity={a} />
        <T x={230} y={810} s="ein Stück Stahl" z={26} c={C.ink} w={600} o={a} />
      </g>
      <g>
        <T x={960} y={395} s="GUMMIGEFEDERTES RAD" z={26} c={C.amber} mono ls={0.12} o={b} />
        <Resilient x={960} y={590} k={b} s={1.55} />
        <line x1={940} y1={430} x2={940} y2={750} stroke={C.dim} strokeWidth={2} strokeDasharray="18 6 4 6" opacity={b} />
        <Leader x={960 + 200} y={590 + 30} tx={1180} ty={800} s="Radkörper" o={lb} />
        <Leader x={960 + 410} y={590 - 60} tx={1500} ty={420} s="Gummiring" c={C.amber} o={lb} sub="dämpft Vibrationen" />
        <Leader x={960 + 470} y={590 + 60} tx={1540} ty={720} s="Radreifen" c={C.cyan} o={lb} sub="dünner Stahlring" />
      </g>
      <Stamp x={600} y={880} s="STRASSENBAHN-PRINZIP" o={st} c={C.amber} z={34} />
    </Stage>
  );
};

// ---------------------------------------------------------------- FATIGUE: the rolling tyre flexes, a crack grows inside
export const FatigueScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), roll = ramp(t, 0.6, 1.6), thin = ramp(t, d * 0.35, d * 0.6), crack = ramp(t, d * 0.62, d * 0.9), lab = ramp(t, d * 0.7, d * 0.8);
  const cx = 700, cy = 610, R = 220;
  const flex = 1 + 0.02 * Math.sin(t * 14) * roll * (1 + thin);
  const rev = Math.floor(interpolate(t, [0.6, d], [0, 480000], clamp));
  const tth = 34 - thin * 20;
  const ang = t * 3;
  return (
    <Stage sheet="BLATT 3 · ERMÜDUNG">
      <Header k="SEITENANSICHT · RADREIFEN" title="Stauchen. Dehnen. Immer wieder." o={h} />
      <line x1={330} y1={cy + R + 2} x2={1080} y2={cy + R + 2} stroke={C.steel} strokeWidth={6} opacity={roll} />
      <g transform={`translate(${cx} ${cy}) scale(${1 / flex} ${flex})`} opacity={roll}>
        <circle r={R} fill="none" stroke={C.cyan} strokeWidth={tth} opacity={0.85} />
        <circle r={R - tth / 2 - 8} fill="none" stroke={C.amber} strokeWidth={14} opacity={0.8} />
        <circle r={R - tth / 2 - 18} fill="url(#hatch)" stroke={C.ink} strokeWidth={3} />
        <circle r={36} fill={C.bg} stroke={C.ink} strokeWidth={3} />
        {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={0} y1={0} x2={Math.cos(ang + i) * 120} y2={Math.sin(ang + i) * 120} stroke={C.ink} strokeWidth={2} opacity={0.5} />)}
        {crack > 0 && <g transform={`rotate(${(ang * 180) / Math.PI})`}>
          <path d={`M${R - tth / 2} 0 l${-10 * crack} 8 l${-6 * crack} -9 l${-8 * crack} 10 l${-6 * crack} -6`} stroke={C.red} strokeWidth={5} fill="none" filter="url(#gl2)" />
        </g>}
      </g>
      {/* load arrow at contact */}
      <g opacity={roll}><line x1={cx} y1={cy - R - 70} x2={cx} y2={cy - R - 12} stroke={C.red} strokeWidth={5} markerEnd="url(#arR)" /><T x={cx + 18} y={cy - R - 40} s="Last" z={24} c={C.red} mono /></g>
      <g transform="translate(1180 450)" opacity={roll}>
        <T x={0} y={0} s="UMDREHUNGEN" z={22} c={C.dim} mono ls={0.3} />
        <T x={0} y={70} s={rev.toLocaleString("de-DE")} z={72} c={C.white} mono w={700} />
        <T x={0} y={150} s="REIFENSTÄRKE" z={22} c={C.dim} mono ls={0.3} o={ramp(t, d * 0.33, d * 0.4)} />
        <rect x={0} y={170} width={520} height={30} fill="none" stroke={C.dim} strokeWidth={2} opacity={ramp(t, d * 0.33, d * 0.4)} />
        <rect x={0} y={170} width={520 * (1 - thin * 0.55)} height={30} fill={thin > 0.6 ? C.amber : C.cyan} opacity={ramp(t, d * 0.33, d * 0.4)} />
        <T x={0} y={240} s={thin > 0.5 ? "abgefahren → dünner → verformt stärker" : "neu"} z={24} c={C.ink} w={600} o={ramp(t, d * 0.33, d * 0.4)} />
        <g opacity={lab}>
          <circle cx={14} cy={300} r={10} fill={C.red} filter="url(#gl2)" />
          <T x={40} y={309} s="Riss wächst von innen" z={30} c={C.red} w={800} />
          <T x={40} y={345} s="von außen nicht sichtbar" z={22} c={C.dim} mono />
        </g>
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- SWITCH PLAN: the derailment sequence from above
export const SwitchScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), lay = ramp(t, 0.4, 1.8);
  const yA = 600, yB = 460; // ICE track (A) and other track (B)
  const X = (m: number) => 180 + m * 4.6; // metres from 0 (start of view) to x
  const sw1 = 40, sw2 = 150, br = 300, xl = 40; // m
  const prog = interpolate(t, [d * 0.18, d * 0.95], [-120, 360], clamp); // nose position (m)
  const g1 = prog > sw1 + 10 ? ramp(prog, sw1 + 10, sw1 + 30) : 0; // guard rail torn
  const flip = prog > sw2 + 20 ? 1 : 0;
  const cars = [{ L: 21 }, ...Array.from({ length: 7 }, () => ({ L: 26.4 }))];
  let off = 0;
  const lab = (a: number, b: number) => ramp(t, d * a, d * b);
  return (
    <Stage sheet="BLATT 4 · WEICHEN">
      <Header k="DRAUFSICHT · VOR ESCHEDE" title="Zwei Weichen vor der Brücke" o={h} />
      <g opacity={lay}>
        {/* tracks */}
        {[yA, yB].map((y) => <g key={y}><line x1={X(-140)} y1={y - 7} x2={X(380)} y2={y - 7} stroke={C.steel} strokeWidth={3} /><line x1={X(-140)} y1={y + 7} x2={X(380)} y2={y + 7} stroke={C.steel} strokeWidth={3} /></g>)}
        {/* crossovers */}
        <path d={`M${X(sw1)} ${yB} C${X(sw1 + xl * 0.5)} ${yB} ${X(sw1 + xl * 0.5)} ${yA} ${X(sw1 + xl)} ${yA}`} stroke={C.steel} strokeWidth={5} fill="none" />
        <path d={`M${X(sw2)} ${yA} C${X(sw2 + xl * 0.5)} ${yA} ${X(sw2 + xl * 0.5)} ${yB} ${X(sw2 + xl)} ${yB}`} stroke={flip ? C.red : C.steel} strokeWidth={flip ? 7 : 5} fill="none" filter={flip ? "url(#gl2)" : undefined} />
        {/* guard rail at switch 1 (on the ICE track) */}
        <line x1={X(sw1 + 26)} y1={yA + 14 + g1 * 30} x2={X(sw1 + 38)} y2={yA + 14 + g1 * 46} stroke={g1 > 0 ? C.red : C.amber} strokeWidth={6} />
        {/* bridge with the pier between the tracks */}
        <rect x={X(br) - 22} y={yB - 120} width={44} height={yA - yB + 240} fill="#14263a" stroke={C.ink} strokeWidth={2} opacity={0.85} />
        <rect x={X(br) - 10} y={(yA + yB) / 2 - 22} width={20} height={44} fill={C.ink} />
        <T x={X(br)} y={yB - 135} s="BRÜCKE" z={22} c={C.ink} a="middle" mono />
      </g>
      {/* the train */}
      {cars.map((c, i) => {
        const front = prog - off, back = front - c.L; off += c.L + 1.5;
        const div = i >= 3; // rear part takes the crossover once switch 2 is flipped
        const yAt = (m: number) => { if (!div || !flip || m < sw2) return yA; const k = Math.min(1, (m - sw2) / xl); return yA + (yB - yA) * (k * k * (3 - 2 * k)); };
        const fx = Math.min(front, i === 3 ? br - 6 : 1e9), bx = fx - c.L;
        if (fx < -140) return null;
        const y1 = yAt(fx), y2 = yAt(bx);
        return <line key={i} x1={X(Math.max(-140, bx))} y1={y2} x2={X(fx)} y2={y1} stroke={i === 0 ? C.white : i === 1 ? C.amber : "#e6edf5"} strokeWidth={22} strokeLinecap="butt" opacity={0.95} />;
      })}
      {/* loose tyre under car 1 */}
      {prog > -60 && <circle cx={X(Math.min(prog - 21 - 20, 1e9))} cy={yA + 16} r={9} fill={C.red} filter="url(#gl2)" />}
      <g>
        <Leader x={X(sw1)} y={yA + 10} tx={X(sw1) - 40} ty={760} s="WEICHE 1" o={lab(0.05, 0.12)} />
        <Leader x={X(sw1 + 32)} y={yA + 30} tx={X(sw1 + 32) + 60} ty={800} s="Radlenker" c={C.red} o={lab(0.38, 0.44)} sub="herausgerissen" />
        <Leader x={X(sw2)} y={yA} tx={X(sw2) + 10} ty={330} s="WEICHE 2" o={lab(0.1, 0.18)} sub={flip ? "umgestellt" : undefined} />
        <Leader x={X(sw2 - 60)} y={yA + 16} tx={X(sw2 - 120)} ty={330} s="loser Radreifen" c={C.red} o={lab(0.24, 0.3)} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- RESCUE (overlay on the 3D aftermath)
export const RescueOverlay: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const a = ramp(t, d * 0.45, d * 0.55), b = ramp(t, d * 0.75, d * 0.85);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <rect width={W} height={H} fill="#000" opacity={0.55 * a} />
      <g opacity={a}>
        <T x={760} y={600} s="101" z={190} c={C.white} a="end" w={800} />
        <T x={760} y={660} s="Todesopfer" z={34} c={C.ink} a="end" w={500} />
      </g>
      <g opacity={b}>
        <T x={1180} y={590} s="≈ 88" z={130} c="#c9d4e2" a="middle" w={700} />
        <T x={1180} y={650} s="Schwerverletzte" z={34} c={C.ink} a="middle" w={500} />
      </g>
      <T x={960} y={780} s="Das schwerste Zugunglück der Bundesrepublik" z={32} c={C.amber} a="middle" w={650} o={b} />
    </svg>
  );
};

// ---------------------------------------------------------------- CASE BOARD: the investigation starts
const CLUES: [string, string][] = [["SPUR 1", "Das Rad"], ["SPUR 2", "Der Verschleiß"], ["SPUR 3", "Die Kontrolle"], ["SPUR 4", "Die zwei Minuten"], ["SPUR 5", "Die Brücke"]];
const CARD_POS: [number, number][] = [[330, 420], [720, 330], [1110, 430], [1500, 340], [920, 700]];
const ClueIcon: React.FC<{ i: number }> = ({ i }) => {
  switch (i) {
    case 0: return <g><circle r={34} fill="none" stroke={C.cyan} strokeWidth={6} /><circle r={22} fill="none" stroke={C.amber} strokeWidth={5} /><circle r={8} fill={C.ink} /></g>;
    case 1: return <g><circle r={34} fill="none" stroke={C.ink} strokeWidth={3} /><circle r={26} fill="none" stroke={C.red} strokeWidth={3} strokeDasharray="6 5" /><line x1={-34} y1={46} x2={34} y2={46} stroke={C.ink} strokeWidth={3} markerStart="url(#ar)" markerEnd="url(#ar)" /></g>;
    case 2: return <g><circle cx={-6} cy={-6} r={24} fill="none" stroke={C.ink} strokeWidth={5} /><line x1={12} y1={12} x2={34} y2={34} stroke={C.ink} strokeWidth={8} strokeLinecap="round" /><path d="M-18 -6 l8 -5 l6 8 l7 -6" stroke={C.red} strokeWidth={3} fill="none" /></g>;
    case 3: return <g><circle r={32} fill="none" stroke={C.ink} strokeWidth={4} /><line x1={0} y1={0} x2={0} y2={-24} stroke={C.ink} strokeWidth={4} /><line x1={0} y1={0} x2={18} y2={8} stroke={C.red} strokeWidth={4} /><T x={0} y={62} s="2:00" z={20} c={C.dim} a="middle" mono /></g>;
    default: return <g><rect x={-44} y={-20} width={88} height={12} fill={C.ink} /><rect x={-6} y={-8} width={12} height={40} fill={C.ink} /><line x1={-50} y1={34} x2={50} y2={34} stroke={C.steel} strokeWidth={4} /></g>;
  }
};
const Card: React.FC<{ x: number; y: number; i: number; o: number; hi?: boolean }> = ({ x, y, i, o, hi }) => (
  <g transform={`translate(${x} ${y}) rotate(${[-3, 2, -2, 3, 1][i]}) scale(${0.9 + 0.1 * o})`} opacity={o}>
    <rect x={-150} y={-110} width={300} height={220} fill={C.paper} rx={4} />
    <rect x={-150} y={-110} width={300} height={220} fill="none" stroke={hi ? C.red : "#bfb69d"} strokeWidth={hi ? 6 : 2} rx={4} />
    <g transform="translate(0 -18)" style={{ filter: "invert(1) hue-rotate(180deg)" }}><ClueIcon i={i} /></g>
    <T x={-130} y={-80} s={CLUES[i][0]} z={20} c="#7a2a1f" mono w={800} ls={0.15} />
    <T x={0} y={88} s={CLUES[i][1]} z={30} c="#1b1f24" a="middle" w={800} />
    <circle cx={0} cy={-104} r={10} fill={C.red} />
  </g>
);
export const CaseBoard: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), str = ramp(t, d * 0.72, d * 0.95);
  const pts = CARD_POS.map(([x, y]) => `${x},${y - 104}`).join(" ");
  return (
    <Stage bg="#1d1712" grid={false}>
      <rect width={W} height={H} fill="#2b2119" />
      {Array.from({ length: 40 }).map((_, i) => <circle key={i} cx={(i * 397) % 1920} cy={140 + ((i * 211) % 800)} r={2 + (i % 3)} fill="#3a2d22" />)}
      <T x={150} y={230} s="DIE ERMITTLUNG" z={24} c={C.amber} mono ls={0.3} o={h} />
      <T x={150} y={290} s="Nicht ein Fehler. Eine Kette." z={50} c={C.white} w={300} o={ramp(t, d * 0.6, d * 0.7)} />
      {CARD_POS.map(([x, y], i) => <Card key={i} x={x} y={y + 60} i={i} o={ramp(t, d * (0.18 + i * 0.09), d * (0.24 + i * 0.09))} />)}
      <polyline points={CARD_POS.map(([x, y]) => `${x},${y + 60 - 104}`).join(" ")} fill="none" stroke={C.red} strokeWidth={4} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - str} opacity={0.9} />
      {void pts}
    </Stage>
  );
};

// ---------------------------------------------------------------- CLUE 1: the wheel, never tested for high speed
export const Clue1: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), a = ramp(t, 0.5, d * 0.3), st = ramp(t, d * 0.3, d * 0.36), wi = ramp(t, d * 0.5, d * 0.6), mono = ramp(t, d * 0.6, d * 0.78);
  return (
    <Stage sheet="SPUR 1 · DAS RAD">
      <Header k="SPUR 1" title="Das Rad selbst" o={h} />
      <g opacity={1 - 0.5 * wi}>
        <Resilient x={200} y={620} k={a} s={1.35} />
        <T x={200} y={800} s="Bauart aus dem Straßenbahnbau" z={24} c={C.dim} mono o={a} />
        <Stamp x={560} y={470} s="NICHT AUSREICHEND GEPRÜFT" o={st} z={30} />
      </g>
      <g opacity={wi}>
        <rect x={1000} y={360} width={760} height={430} fill="#08192a" stroke={C.green} strokeWidth={3} rx={8} />
        <T x={1030} y={410} s="WAS WÄRE, WENN …" z={26} c={C.green} mono ls={0.15} />
        <Monoblock x={1060} y={565} k={mono} s={1.1} />
        <Check x={1060} y={720} ok o={ramp(t, d * 0.78, d * 0.86)} s="kein Reifen, der abspringen kann" />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- CLUE 2: wear limits 920 / 854 / 890 mm
export const Clue2: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), n = ramp(t, 0.5, d * 0.2), wear = ramp(t, d * 0.25, d * 0.55), nl = ramp(t, d * 0.75, d * 0.85);
  const cx = 620, cy = 590, s = 0.36; // mm -> px (radius)
  const D = 920 - 66 * wear;
  return (
    <Stage sheet="SPUR 2 · VERSCHLEISS">
      <Header k="SPUR 2" title="Der Verschleiß" o={h} />
      <circle cx={cx} cy={cy} r={(920 / 2) * s} fill="none" stroke={C.dim} strokeWidth={2} strokeDasharray="10 8" opacity={n} />
      <circle cx={cx} cy={cy} r={(D / 2) * s} fill="none" stroke={C.cyan} strokeWidth={14 - 7 * wear} opacity={n} />
      <circle cx={cx} cy={cy} r={(854 / 2) * s} fill="none" stroke={C.red} strokeWidth={3} strokeDasharray="4 6" opacity={ramp(t, d * 0.4, d * 0.5)} />
      <circle cx={cx} cy={cy} r={(890 / 2) * s} fill="none" stroke={C.green} strokeWidth={4} opacity={nl} filter="url(#gl2)" />
      <circle cx={cx} cy={cy} r={110} fill="url(#hatch)" stroke={C.ink} strokeWidth={2} opacity={n} />
      <Dim x1={cx - (D / 2) * s} y1={cy + 210} x2={cx + (D / 2) * s} y2={cy + 210} s={`Ø ${Math.round(D)} mm`} o={n} off={40} />
      <g transform="translate(1100 430)">
        <g opacity={n}><rect x={0} y={-30} width={18} height={18} fill={C.dim} /><T x={34} y={-14} s="neu: 920 mm" z={32} c={C.ink} w={650} /></g>
        <g opacity={ramp(t, d * 0.4, d * 0.5)}><rect x={0} y={40} width={18} height={18} fill={C.red} /><T x={34} y={56} s="damals erlaubt bis: 854 mm" z={32} c={C.red} w={750} /></g>
        <g opacity={nl}><rect x={0} y={110} width={18} height={18} fill={C.green} /><T x={34} y={126} s="nach dem Unglück: 890 mm" z={32} c={C.green} w={750} /></g>
        <T x={0} y={220} s="dünner Reifen = stärkere Verformung" z={26} c={C.dim} mono o={ramp(t, d * 0.55, d * 0.65)} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- CLUE 3: the crack inside, invisible to the eye
export const Clue3: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), a = ramp(t, 0.4, 1.6), lens = ramp(t, d * 0.15, d * 0.5), xr = ramp(t, d * 0.55, d * 0.7);
  const lx = interpolate(lens, [0, 1], [560, 1280]);
  return (
    <Stage sheet="SPUR 3 · PRÜFUNG">
      <Header k="SPUR 3" title="Die Kontrolle" o={h} />
      {/* tyre section, large */}
      <g opacity={a}>
        <path d="M480 520 L1420 520 L1440 560 L1420 700 L480 700 Z" fill="url(#hatchR)" stroke={C.cyan} strokeWidth={4} />
        <T x={480} y={500} s="RADREIFEN · SCHNITT" z={22} c={C.cyan} mono ls={0.15} />
        <T x={460} y={735} s="Innenseite" z={22} c={C.dim} mono a="end" />
        <T x={1450} y={735} s="Lauffläche" z={22} c={C.dim} mono />
      </g>
      {/* hidden crack from the inner face */}
      <path d="M900 700 l10 -22 l-8 -14 l12 -20 l-6 -18" stroke={C.red} strokeWidth={6} fill="none" filter="url(#gl)" opacity={xr} />
      {/* inspector's magnifier sweeping the outside surface */}
      <g opacity={lens > 0 && lens < 1 ? 1 : 0.0} transform={`translate(${lx} 470)`}>
        <circle r={60} fill="#ffffff10" stroke={C.ink} strokeWidth={6} /><line x1={42} y1={42} x2={90} y2={90} stroke={C.ink} strokeWidth={12} strokeLinecap="round" />
      </g>
      <Check x={560} y={830} ok o={ramp(t, d * 0.42, d * 0.5)} s="Sichtprüfung außen: unauffällig" z={26} />
      <Check x={1120} y={830} ok={false} o={ramp(t, d * 0.68, d * 0.76)} s="innen: Ermüdungsriss" z={26} />
    </Stage>
  );
};

// ---------------------------------------------------------------- CLUE 4: six kilometres vs two kilometres
export const Clue4: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), ax = ramp(t, 0.4, 1.5), run = ramp(t, d * 0.15, d * 0.55), brake = ramp(t, d * 0.55, d * 0.8), lab = ramp(t, d * 0.8, d * 0.9);
  const X = (km: number) => 240 + km * 240; // 0..6 km
  return (
    <Stage sheet="SPUR 4 · BREMSWEG">
      <Header k="SPUR 4" title="Die zwei Minuten" o={h} />
      <g opacity={ax}>
        <line x1={X(0)} y1={640} x2={X(6.2)} y2={640} stroke={C.steel} strokeWidth={5} />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <g key={k}><line x1={X(k)} y1={628} x2={X(k)} y2={652} stroke={C.dim} strokeWidth={3} /><T x={X(k)} y={690} s={`${k} km`} z={22} c={C.dim} a="middle" mono /></g>)}
        <g transform={`translate(${X(0)} 640)`}><circle r={14} fill={C.red} filter="url(#gl2)" /><T x={0} y={-36} s="Radreifen bricht" z={24} c={C.red} a="middle" w={700} /></g>
        <g transform={`translate(${X(6)} 640)`}><rect x={-18} y={-80} width={36} height={160} fill="#14263a" stroke={C.ink} strokeWidth={2} /><T x={0} y={-96} s="Brücke" z={24} c={C.ink} a="middle" w={700} /></g>
      </g>
      {/* what happened: the train runs on to the bridge in ~1:50 */}
      <g opacity={run}>
        <rect x={X(0) + run * (X(6) - X(0)) - 60} y={598} width={60} height={20} fill={C.white} rx={4} />
        <T x={X(3)} y={560} s="200 km/h · ≈ 1:50 Minuten bis zur Brücke" z={26} c={C.ink} a="middle" w={600} />
      </g>
      {/* what could have happened: emergency stop within ~2 km */}
      <g opacity={brake}>
        <path d={`M${X(0)} 760 Q${X(1)} 740 ${X(2)} 760`} fill="none" stroke={C.green} strokeWidth={5} filter="url(#gl2)" />
        <rect x={X(2) - 60} y={742} width={60} height={20} fill={C.green} rx={4} opacity={0.9} />
        <T x={X(2) + 20} y={760} s="STOP" z={26} c={C.green} w={900} />
        <Dim x1={X(0)} y1={810} x2={X(2)} y2={810} s="Schnellbremsung ≈ 2 km" o={1} c={C.green} off={40} />
      </g>
      <g opacity={lab}>
        <Dim x1={X(2)} y1={880} x2={X(6)} y2={880} s="≈ 4 km Reserve" o={1} c={C.amber} off={-14} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- CLUE 5: the bridge pier beside the track
export const Clue5: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const h = ramp(t, 0.2, 1.0), a = ramp(t, 0.4, d * 0.25), hit = ramp(t, d * 0.3, d * 0.42), fall = ramp(t, d * 0.42, d * 0.6), alt = ramp(t, d * 0.72, d * 0.86);
  const gx = 300, gy = 760; // ground left
  return (
    <Stage sheet="SPUR 5 · BRÜCKE">
      <Header k="SPUR 5 · ANSICHT QUER" title="Die Brücke" o={h} />
      <g opacity={1 - 0.6 * alt}>
        <line x1={gx - 40} y1={gy} x2={gx + 960} y2={gy} stroke={C.steel} strokeWidth={4} opacity={a} />
        {/* abutments */}
        <Pen k={a} d={`M${gx} ${gy} L${gx} ${gy - 260} L${gx + 70} ${gy - 260} L${gx + 70} ${gy} Z`} fill="url(#hatch)" />
        <Pen k={a} d={`M${gx + 850} ${gy} L${gx + 850} ${gy - 260} L${gx + 920} ${gy - 260} L${gx + 920} ${gy} Z`} fill="url(#hatch)" />
        {/* deck halves drop at the pier */}
        <g transform={`rotate(${fall * 16} ${gx + 70} ${gy - 260})`}><Pen k={a} d={`M${gx + 70} ${gy - 290} L${gx + 460} ${gy - 290} L${gx + 460} ${gy - 260} L${gx + 70} ${gy - 260} Z`} fill={C.grid} /></g>
        <g transform={`rotate(${-fall * 16} ${gx + 850} ${gy - 260})`}><Pen k={a} d={`M${gx + 460} ${gy - 290} L${gx + 850} ${gy - 290} L${gx + 850} ${gy - 260} L${gx + 460} ${gy - 260} Z`} fill={C.grid} /></g>
        {/* pier */}
        <g transform={`rotate(${-hit * 18} ${gx + 460} ${gy})`}><Pen k={a} d={`M${gx + 445} ${gy} L${gx + 445} ${gy - 260} L${gx + 475} ${gy - 260} L${gx + 475} ${gy} Z`} fill={C.ink} c={hit > 0 ? C.red : C.ink} /></g>
        {/* tracks, the derailed car (end view) */}
        <rect x={gx + 220} y={gy - 8} width={150} height={8} fill={C.steel} opacity={a} />
        <rect x={gx + 560} y={gy - 8} width={150} height={8} fill={C.steel} opacity={a} />
        <g transform={`translate(${gx + 300 + hit * 80} ${gy - 8}) rotate(${hit * 8})`} opacity={a}><rect x={-75} y={-190} width={150} height={190} rx={22} fill="#e9eef5" /><rect x={-75} y={-140} width={150} height={40} fill="#1f272e" /><rect x={-75} y={-70} width={150} height={10} fill={C.red} /></g>
        <Leader x={gx + 460} y={gy - 150} tx={gx + 620} ty={gy - 380} s="Pfeiler direkt am Gleis" c={C.red} o={ramp(t, d * 0.2, d * 0.3)} />
      </g>
      <g opacity={alt}>
        <rect x={1260} y={360} width={520} height={420} fill="#08192a" stroke={C.green} strokeWidth={3} rx={8} />
        <T x={1290} y={410} s="WAS WÄRE, WENN …" z={26} c={C.green} mono ls={0.15} />
        <path d="M1300 650 L1300 560 L1330 560 L1330 650 Z M1710 650 L1710 560 L1740 560 L1740 650 Z" fill="url(#hatch)" stroke={C.ink} strokeWidth={2} />
        <path d="M1330 540 Q1520 505 1710 540 L1710 560 L1330 560 Z" fill={C.grid} stroke={C.green} strokeWidth={4} />
        <line x1={1290} y1={650} x2={1750} y2={650} stroke={C.steel} strokeWidth={3} />
        <Check x={1300} y={720} ok o={ramp(t, d * 0.86, d * 0.93)} s="ohne Pfeiler am Gleis" z={26} />
      </g>
    </Stage>
  );
};

// ---------------------------------------------------------------- CHAIN: five places where it could have stopped
export const ChainScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const items = ["anderes Rad", "strengere Grenze", "bessere Prüfung", "schnelle Bremsung", "Brücke ohne Pfeiler"];
  const h = ramp(t, 0.2, 1.0), fin = ramp(t, d * 0.82, d * 0.92);
  return (
    <Stage sheet="BLATT 10 · ERGEBNIS">
      <Header k="DIE KETTE" title="Fünf Stellen. Keine hat gehalten." o={h} c={C.red} />
      {items.map((s, i) => {
        const x = 300 + i * 330, o = ramp(t, d * (0.2 + i * 0.1), d * (0.26 + i * 0.1));
        return (
          <g key={i} opacity={o}>
            <ellipse cx={x} cy={560} rx={120} ry={66} fill="none" stroke={fin > 0 ? C.red : C.ink} strokeWidth={14} filter={fin > 0 ? "url(#gl2)" : undefined} />
            {i < 4 && <ellipse cx={x + 165} cy={560} rx={60} ry={30} fill="none" stroke={fin > 0 ? C.red : C.dim} strokeWidth={10} />}
            <T x={x} y={570} s={`${i + 1}`} z={42} c={C.white} a="middle" w={800} />
            <Check x={x - 110} y={700} ok={false} o={fin} s={s} z={24} />
            {fin <= 0 && <T x={x} y={708} s={s} z={24} c={C.green} a="middle" w={650} />}
          </g>
        );
      })}
      <T x={960} y={860} s="101 Tote" z={44} c={C.red} a="middle" w={900} o={fin} />
    </Stage>
  );
};

// ---------------------------------------------------------------- VERDICT
export const VerdictScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const a = ramp(t, 0.3, 1.2), b = ramp(t, d * 0.3, d * 0.42), c = ramp(t, d * 0.55, d * 0.67);
  return (
    <Stage grid={false}>
      <g opacity={a}>
        <T x={960} y={330} s="LANDGERICHT LÜNEBURG · 2003" z={30} c={C.amber} a="middle" mono ls={0.2} />
        <line x1={760} y1={360} x2={1160} y2={360} stroke={C.amber} strokeWidth={2} />
        <T x={960} y={460} s="Strafverfahren gegen drei Ingenieure" z={52} c={C.white} a="middle" w={300} />
      </g>
      <T x={960} y={570} s="eingestellt gegen Geldauflage" z={46} c={C.ink} a="middle" w={700} o={b} />
      <Stamp x={960} y={720} s="KEINE VERURTEILUNG" o={c} z={46} />
    </Stage>
  );
};

// ---------------------------------------------------------------- END CARD: 101 cherry blossoms
export const EndScene: React.FC<{ t: number; d: number }> = ({ t, d }) => {
  const a = ramp(t, 0.3, 1.5), b = ramp(t, 1.5, 2.8), c = ramp(t, d * 0.45, d * 0.6);
  return (
    <Stage grid={false} bg="#05070b">
      {Array.from({ length: 101 }).map((_, i) => {
        const row = Math.floor(i / 17), col = i % 17, o = ramp(t, 0.2 + i * 0.018, 0.6 + i * 0.018);
        return <circle key={i} cx={960 - 8 * 52 + col * 52 + (row % 2) * 26} cy={240 + row * 34} r={9} fill="#f2c6d2" opacity={o * 0.85} filter="url(#gl2)" />;
      })}
      <T x={960} y={520} s="In Erinnerung an die 101 Opfer von Eschede" z={44} c={C.white} a="middle" w={300} o={a} />
      <T x={960} y={570} s="3. Juni 1998" z={28} c={C.dim} a="middle" mono o={b} />
      <g opacity={c} transform="translate(960 700)">
        <g transform="translate(-230 0)"><LogoMark size={40} /></g>
        <T x={-170} y={12} s="DIE SEKUNDE DAVOR" z={40} c={C.white} w={800} ls={0.08} />
        <T x={-170} y={52} s="@DieSekundeDavor3D" z={22} c={C.dim} w={500} mono ls={0.08} />
      </g>
      <T x={960} y={890} s="Quellen: Presseberichte, Landgericht Lüneburg, Untersuchungsberichte · Rekonstruktion vereinfacht" z={17} c={C.dim} a="middle" mono o={c} />
    </Stage>
  );
};
