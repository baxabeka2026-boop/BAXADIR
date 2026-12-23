// Cover for the Überlingen Short in channel style (title, red plate, red ring + arrow, logo): 1080x1920 and 1280x720.
import React from "react";
import { AbsoluteFill } from "remotion";
import { ShortSky3D } from "./ShortSky3D";
import { BRAND, LogoMark } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace';
type L = { w: number; h: number; x: number; y: number; z: number; plate: number; ring: [number, number, number, number, number]; arrow: string; tip: [number, number, number]; foot: [number, number, number]; shade: string };
const TALL: L = { w: 1080, h: 1920, x: 70, y: 150, z: 178, plate: 62, ring: [542, 1150, 150, 262, -16], arrow: "M880 600 C 960 700 900 830 742 920", tip: [716, 936, 150], foot: [70, 1730, 38], shade: "linear-gradient(180deg, rgba(0,0,0,0.8) 0%, rgba(0,0,0,0.45) 26%, rgba(0,0,0,0) 44%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.6) 100%)" };
const WIDE: L = { w: 1280, h: 720, x: 58, y: 66, z: 108, plate: 40, ring: [946, 468, 96, 178, -39], arrow: "M430 400 C 520 490 680 530 818 506", tip: [834, 502, -13], foot: [58, 630, 26], shade: "linear-gradient(90deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.5) 36%, rgba(0,0,0,0) 56%)" };
export const UeberlingenShortThumb: React.FC<{ wide?: boolean }> = ({ wide }) => {
  const l = wide ? WIDE : TALL, [cx, cy, rx, ry, rot] = l.ring, [tx, ty, ta] = l.tip, s = l.w / (wide ? 1280 : 1080), k = wide ? 1 : 1.7;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: "contrast(1.12) saturate(1.25) brightness(1.1)" }}><ShortSky3D shot="cover" t={0.55} d={1} /></AbsoluteFill>
      <AbsoluteFill style={{ background: l.shade }} />
      <svg viewBox={`0 0 ${l.w} ${l.h}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 0 10px rgba(255,59,47,0.6))" }}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} fill="none" stroke={BRAND.red} strokeWidth={11 * k * s} />
        <path d={l.arrow} fill="none" stroke={BRAND.red} strokeWidth={13 * k} strokeLinecap="round" />
        <path d="M14 0 L-22 -20 L-22 20 Z" transform={`translate(${tx} ${ty}) rotate(${ta}) scale(${k})`} fill={BRAND.red} />
      </svg>
      <div style={{ position: "absolute", left: l.x, top: l.y, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.7)" }}>
        <div style={{ fontSize: l.z, fontWeight: 900, lineHeight: 0.95, letterSpacing: "-0.01em" }}>ZWEI<br />BEFEHLE.</div>
        <div style={{ display: "inline-block", marginTop: l.plate * 0.6, background: BRAND.red, fontSize: l.plate, fontWeight: 800, padding: "8px 18px", letterSpacing: "0.03em" }}>71 TOTE · 2 FLUGZEUGE</div>
      </div>
      <div style={{ position: "absolute", left: l.foot[0], top: l.foot[1], display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, color: "#eef2f6", fontSize: l.foot[2], letterSpacing: "0.2em", whiteSpace: "nowrap" }}>
        <svg viewBox="-40 -40 80 80" width={l.foot[2] * 1.8} height={l.foot[2] * 1.8}><LogoMark size={38} /></svg>ÜBERLINGEN 2002
      </div>
    </AbsoluteFill>
  );
};
