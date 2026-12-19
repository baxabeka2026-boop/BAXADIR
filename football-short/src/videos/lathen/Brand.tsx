// Channel identity "Die Sekunde davor": a clock face whose sweep stops one second before twelve (the red mark).
// LogoMark is an SVG <g> centred on 0,0 (size = radius). Compositions: avatar, banner, watermark, video thumbnail.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Maglev3D } from "./Maglev3D";

const FONT = '"Inter Display", Inter, sans-serif';
const MONO = '"JetBrains Mono", monospace';
export const BRAND = { amber: "#ffb547", red: "#ff3b2f", ink: "#05080d", text: "#f2f4f7", dim: "#8a97a8" };

const arc = (r: number, a0: number, a1: number) => {
  const p = (a: number) => [Math.sin((a * Math.PI) / 180) * r, -Math.cos((a * Math.PI) / 180) * r];
  const [x0, y0] = p(a0), [x1, y1] = p(a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
};

export const LogoMark: React.FC<{ size: number; t?: number; bg?: boolean }> = ({ size: r, bg = true }) => (
  <g>
    {bg && <circle r={r} fill={BRAND.ink} />}
    <circle r={r * 0.82} fill="none" stroke="#1d2733" strokeWidth={r * 0.1} />
    <path d={arc(r * 0.82, 0, 354)} fill="none" stroke={BRAND.amber} strokeWidth={r * 0.1} strokeLinecap="butt" />
    {Array.from({ length: 12 }).map((_, i) => { const a = (i * 30 * Math.PI) / 180; return <line key={i} x1={Math.sin(a) * r * 0.56} y1={-Math.cos(a) * r * 0.56} x2={Math.sin(a) * r * 0.64} y2={-Math.cos(a) * r * 0.64} stroke="#5d6b7c" strokeWidth={r * 0.035} />; })}
    <circle cx={0} cy={-r * 0.82} r={r * 0.09} fill={BRAND.red} />
    <line x1={0} y1={r * 0.12} x2={Math.sin((-6 * Math.PI) / 180) * r * 0.74} y2={-Math.cos((-6 * Math.PI) / 180) * r * 0.74} stroke={BRAND.text} strokeWidth={r * 0.05} strokeLinecap="round" />
    <circle r={r * 0.07} fill={BRAND.text} />
  </g>
);

// 800x800 profile picture (YouTube crops to a circle)
export const Avatar: React.FC = () => (
  <AbsoluteFill style={{ background: BRAND.ink }}>
    <svg viewBox="-400 -400 800 800" width="100%" height="100%"><LogoMark size={330} /></svg>
  </AbsoluteFill>
);

// 150x150 video watermark
export const Watermark: React.FC = () => (
  <AbsoluteFill style={{ background: "transparent" }}>
    <svg viewBox="-75 -75 150 150" width="100%" height="100%"><circle r={73} fill="rgba(5,8,13,0.85)" /><LogoMark size={64} bg={false} /></svg>
  </AbsoluteFill>
);

// 2560x1440 channel banner; everything important inside the 1546x423 safe area in the centre
export const Banner: React.FC = () => (
  <AbsoluteFill style={{ background: BRAND.ink }}>
    <Maglev3D shot="legacy" t={4} d={8} />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(5,8,13,0.85) 0%, rgba(5,8,13,0.35) 50%, rgba(5,8,13,0.85) 100%)" }} />
    <div style={{ position: "absolute", left: 507, top: 508, width: 1546, height: 423, display: "flex", alignItems: "center", gap: 46 }}>
      <svg viewBox="-160 -160 320 320" width={300} height={300}><LogoMark size={150} /></svg>
      <div style={{ fontFamily: FONT, color: BRAND.text }}>
        <div style={{ fontSize: 104, fontWeight: 900, letterSpacing: "0.04em", lineHeight: 1, whiteSpace: "nowrap" }}>DIE SEKUNDE DAVOR</div>
        <div style={{ fontSize: 46, fontWeight: 500, color: "#d5dbe3", marginTop: 26 }}>Katastrophen, Sekunde für Sekunde – in 3D rekonstruiert</div>
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: "0.3em", color: BRAND.amber, marginTop: 22 }}>BAHN · LUFT · STRASSE · WASSER</div>
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: "0.08em", color: "#9aa6b5", marginTop: 14 }}>@DieSekundeDavor3D</div>
      </div>
    </div>
  </AbsoluteFill>
);

// 1280x720 thumbnail for the Lathen video
export const LathenThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Maglev3D shot="thumb" t={0} d={1} />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.35) 46%, rgba(0,0,0,0) 70%)" }} />
    <svg viewBox="0 0 1280 720" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <defs><filter id="tg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      {/* red ring on the work car */}
      <ellipse cx={1060} cy={480} rx={215} ry={150} fill="none" stroke={BRAND.red} strokeWidth={12} filter="url(#tg)" />
      <path d="M740 250 Q 840 230 880 345" fill="none" stroke={BRAND.red} strokeWidth={12} strokeLinecap="round" />
      <path d="M860 333 L 884 359 L 898 319 Z" fill={BRAND.red} />
    </svg>
    <div style={{ position: "absolute", left: 58, top: 70, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.7)" }}>
      <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 0.95, letterSpacing: "0.01em" }}>ER STAND<br />NOCH DA.</div>
      <div style={{ display: "inline-block", marginTop: 26, background: BRAND.red, color: "#fff", fontSize: 40, fontWeight: 800, padding: "8px 18px", letterSpacing: "0.04em" }}>23 TOTE · 170 KM/H</div>
    </div>
    <div style={{ position: "absolute", left: 58, bottom: 44, display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, color: "#e6ebf1", fontSize: 26, letterSpacing: "0.25em" }}>
      <svg viewBox="-40 -40 80 80" width={46} height={46}><LogoMark size={38} /></svg>TRANSRAPID · LATHEN 2006
    </div>
  </AbsoluteFill>
);

// Bad Aibling 2016 thumbnail: two trains meeting head-on on the single track, in fog.
import { Rail3D } from "../badaibling/Rail3D";
export const BadAiblingThumb: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Rail3D shot="thumb" t={0} d={6} />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.35) 44%, rgba(0,0,0,0) 66%)" }} />
    <svg viewBox="0 0 1280 720" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <defs><filter id="bg2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      {/* red ring on the oncoming train, same track */}
      <ellipse cx={668} cy={362} rx={112} ry={74} fill="none" stroke={BRAND.red} strokeWidth={11} filter="url(#bg2)" />
      <path d="M530 175 Q 620 160 640 268" fill="none" stroke={BRAND.red} strokeWidth={12} strokeLinecap="round" />
      <path d="M621 262 L 641 292 L 659 259 Z" fill={BRAND.red} />
    </svg>
    <div style={{ position: "absolute", left: 58, top: 70, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.7)" }}>
      <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 0.95, letterSpacing: "0.01em" }}>NUR EIN<br />GLEIS.</div>
      <div style={{ display: "inline-block", marginTop: 26, background: BRAND.red, color: "#fff", fontSize: 40, fontWeight: 800, padding: "8px 18px", letterSpacing: "0.04em" }}>12 TOTE · 2 ZÜGE</div>
    </div>
    <div style={{ position: "absolute", left: 58, bottom: 44, display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, color: "#e6ebf1", fontSize: 26, letterSpacing: "0.25em" }}>
      <svg viewBox="-40 -40 80 80" width={46} height={46}><LogoMark size={38} /></svg>BAD AIBLING 2016
    </div>
  </AbsoluteFill>
);

// Überlingen 2002 thumbnail in channel style: the two aircraft converging, ring on the collision point.
import { Sky3D } from "../ueberlingen/Sky3D";
export const UeberlingenThumb2: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sky3D shot="thumb" t={0.05} d={1} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 42%)" }} />
    <svg viewBox="0 0 1280 720" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
      <defs><filter id="ug" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <ellipse cx={640} cy={428} rx={265} ry={78} transform="rotate(-21 640 428)" fill="none" stroke={BRAND.red} strokeWidth={12} filter="url(#ug)" />
      <path d="M700 150 Q 790 190 735 290" fill="none" stroke={BRAND.red} strokeWidth={12} strokeLinecap="round" />
      <path d="M716 284 L 732 316 L 752 286 Z" fill={BRAND.red} />
    </svg>
    <div style={{ position: "absolute", left: 58, top: 46, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.7)" }}>
      <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 0.95, letterSpacing: "0.01em" }}>50 SEKUNDEN.</div>
      <div style={{ display: "inline-block", marginTop: 22, background: BRAND.red, color: "#fff", fontSize: 40, fontWeight: 800, padding: "8px 18px", letterSpacing: "0.04em" }}>71 TOTE · 2 FLUGZEUGE</div>
    </div>
    <div style={{ position: "absolute", right: 60, bottom: 44, display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, color: "#e6ebf1", fontSize: 26, letterSpacing: "0.25em" }}>
      <svg viewBox="-40 -40 80 80" width={46} height={46}><LogoMark size={38} /></svg>ÜBERLINGEN 2002
    </div>
  </AbsoluteFill>
);
