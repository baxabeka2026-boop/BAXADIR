// Kaprun Short cover, 1080 x 1920, channel style: own 3D scene, people walking down past the fire.
import React from "react";
import { AbsoluteFill } from "remotion";
import { BRAND, LogoMark } from "../lathen/Brand";
import { Scene3D } from "./Scene3D";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace';
export const KaprunShortThumb: React.FC = () => (<AbsoluteFill style={{ background: "#000" }}>
  <Scene3D shot="hookTwelve" t={2.1} d={2.8} portrait />
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.6) 26%, rgba(0,0,0,0) 42%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.55) 100%)" }} />
  <div style={{ position: "absolute", left: 70, top: 190, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.85)" }}><div style={{ fontSize: 176, fontWeight: 900, lineHeight: 0.94, letterSpacing: "-0.01em" }}>ZUM<br />FEUER?</div><div style={{ display: "inline-block", marginTop: 30, background: BRAND.red, fontSize: 58, fontWeight: 800, padding: "10px 26px", textShadow: "none" }}>155 TOTE · 12 ENTKAMEN</div></div>
  <svg viewBox="0 0 1080 1920" width="1080" height="1920" style={{ position: "absolute", inset: 0 }}><defs><filter id="kst" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs><ellipse cx={500} cy={985} rx={215} ry={205} fill="none" stroke={BRAND.red} strokeWidth={15} filter="url(#kst)" /><path d="M150 660 Q 130 850 236 930" fill="none" stroke={BRAND.red} strokeWidth={17} strokeLinecap="round" /><path d="M206 946 L 268 956 L 246 894 Z" fill={BRAND.red} stroke={BRAND.red} strokeWidth={8} strokeLinejoin="round" /></svg>
  <div style={{ position: "absolute", left: 70, bottom: 150, display: "flex", alignItems: "center", gap: 20, fontFamily: MONO, fontWeight: 700, color: "#fff", fontSize: 44, letterSpacing: "0.2em", background: "rgba(5,8,13,0.72)", padding: "14px 24px 14px 18px", borderRadius: 12 }}><svg viewBox="-40 -40 80 80" width={70} height={70}><LogoMark size={38} /></svg>KAPRUN 2000</div>
</AbsoluteFill>);
