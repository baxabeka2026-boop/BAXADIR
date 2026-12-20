// Eschede 1998 thumbnail in channel style: the train at the bridge pier, ring on the car hitting the pier.
import React from "react";
import { AbsoluteFill } from "remotion";
import { ICE3D } from "./ICE3D";
import { BRAND, LogoMark } from "../lathen/Brand";

const FONT = '"Inter Display", Inter, sans-serif';
const MONO = '"JetBrains Mono", monospace';
export const RING = { cx: 826, cy: 282, rx: 128, ry: 74, rot: -12 };

export const EschedeThumb: React.FC<{ bare?: boolean }> = ({ bare }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <ICE3D shot="thumb" t={0} d={6} />
    {!bare && <>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.35) 44%, rgba(0,0,0,0) 66%)" }} />
      <svg viewBox="0 0 1280 720" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <defs><filter id="esg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
        <ellipse cx={RING.cx} cy={RING.cy} rx={RING.rx} ry={RING.ry} transform={`rotate(${RING.rot} ${RING.cx} ${RING.cy})`} fill="none" stroke={BRAND.red} strokeWidth={11} filter="url(#esg)" />
        <path d="M440 120 Q 640 70 700 222" fill="none" stroke={BRAND.red} strokeWidth={12} strokeLinecap="round" />
        <path d="M680 216 L 704 246 L 718 209 Z" fill={BRAND.red} />
      </svg>
      <div style={{ position: "absolute", left: 58, top: 70, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.7)" }}>
        <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 0.95, letterSpacing: "0.01em" }}>EIN<br />RISS.</div>
        <div style={{ display: "inline-block", marginTop: 26, background: BRAND.red, color: "#fff", fontSize: 40, fontWeight: 800, padding: "8px 18px", letterSpacing: "0.04em" }}>101 TOTE · 200 KM/H</div>
      </div>
      <div style={{ position: "absolute", left: 58, bottom: 44, display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, color: "#e6ebf1", fontSize: 26, letterSpacing: "0.25em" }}>
        <svg viewBox="-40 -40 80 80" width={46} height={46}><LogoMark size={38} /></svg>ESCHEDE 1998
      </div>
    </>}
  </AbsoluteFill>
);
