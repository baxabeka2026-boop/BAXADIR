// "Raus oder Gas?" thumbnails in the channel style: 3D scene, big white title, red plate, red ellipse round the car with an arrow from the title, logo.
import React from "react";
import { AbsoluteFill } from "remotion";
import { BRAND, LogoMark } from "../lathen/Brand";
import { Scene3D } from "./Scene3D";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace';
export const BahnThumb: React.FC = () => (<AbsoluteFill style={{ background: "#000" }}>
  <div style={{ position: "absolute", inset: 0, filter: "contrast(1.1) saturate(1.2) brightness(1.06)" }}><Scene3D shot="thumb" t={1} d={2} full /></div>
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,6,14,0.72) 0%, rgba(3,6,14,0.42) 34%, rgba(3,6,14,0) 56%)" }} />
  <svg viewBox="0 0 1280 720" width="1280" height="720" style={{ position: "absolute", inset: 0 }}><defs><filter id="bg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs><ellipse cx={783} cy={468} rx={246} ry={132} fill="none" stroke={BRAND.red} strokeWidth={13} filter="url(#bg)" /><path d="M1068 176 Q 1150 300 1040 380" fill="none" stroke={BRAND.red} strokeWidth={15} strokeLinecap="round" /><path d="M1054 346 L 1004 402 L 1078 394 Z" fill={BRAND.red} stroke={BRAND.red} strokeWidth={6} strokeLinejoin="round" /></svg>
  <div style={{ position: "absolute", left: 50, top: 34, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.85)" }}><div style={{ fontSize: 126, fontWeight: 900, lineHeight: 0.96, whiteSpace: "nowrap" }}>RAUS ODER GAS?</div><div style={{ display: "inline-block", marginTop: 20, background: BRAND.red, fontSize: 46, fontWeight: 800, padding: "8px 20px", letterSpacing: "0.03em", textShadow: "none" }}>NUR 26 SEKUNDEN</div></div>
  <div style={{ position: "absolute", left: 40, bottom: 32, display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, fontWeight: 700, color: "#fff", fontSize: 25, letterSpacing: "0.22em", background: "rgba(5,8,13,0.72)", padding: "7px 14px 7px 12px", borderRadius: 8 }}><svg viewBox="-40 -40 80 80" width={42} height={42}><LogoMark size={38} /></svg>BAHNÜBERGANG 2026</div>
</AbsoluteFill>);
