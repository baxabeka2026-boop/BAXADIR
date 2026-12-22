// Cover for the Eschede Short in channel style (title, red plate, red ring + arrow, logo): 1080x1920 and 1280x720.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Short3D } from "./Short3D";
import { BRAND, LogoMark } from "../lathen/Brand";
const FONT = '"Inter Display", Inter, sans-serif', MONO = '"JetBrains Mono", monospace';
type L = { w: number; h: number; x: number; y: number; z: number; plate: number; ring: [number, number, number, number, number]; arrow: string; tip: [number, number, number]; foot: [number, number, number]; shade: string };
const TALL: L = { w: 1080, h: 1920, x: 70, y: 150, z: 178, plate: 62, ring: [322, 1330, 185, 400, -5], arrow: "M150 640 C 60 720 70 820 160 905", tip: [178, 924, 46], foot: [580, 1740, 38], shade: "linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 26%, rgba(0,0,0,0) 46%, rgba(0,0,0,0) 78%, rgba(0,0,0,0.6) 100%)" };
const WIDE: L = { w: 1280, h: 720, x: 58, y: 66, z: 108, plate: 40, ring: [786, 482, 92, 212, -4], arrow: "M470 400 C 540 420 600 440 660 466", tip: [676, 474, 24], foot: [58, 630, 26], shade: "linear-gradient(90deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.6) 40%, rgba(0,0,0,0) 62%)" };
export const EschedeShortThumb: React.FC<{ wide?: boolean }> = ({ wide }) => {
  const l = wide ? WIDE : TALL, [cx, cy, rx, ry, rot] = l.ring, [tx, ty, ta] = l.tip, s = l.w / (wide ? 1280 : 1080), k = wide ? 1 : 1.7;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: "contrast(1.12) saturate(1.25) brightness(1.1)" }}><Short3D shot="cover" t={0.7} d={1} /></AbsoluteFill>
      <AbsoluteFill style={{ background: l.shade }} />
      <svg viewBox={`0 0 ${l.w} ${l.h}`} width="100%" height="100%" style={{ position: "absolute", inset: 0, filter: "drop-shadow(0 0 10px rgba(255,59,47,0.6))" }}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} fill="none" stroke={BRAND.red} strokeWidth={11 * k * s} />
        <path d={l.arrow} fill="none" stroke={BRAND.red} strokeWidth={13 * k} strokeLinecap="round" />
        <path d="M14 0 L-22 -20 L-22 20 Z" transform={`translate(${tx} ${ty}) rotate(${ta}) scale(${k})`} fill={BRAND.red} />
      </svg>
      <div style={{ position: "absolute", left: l.x, top: l.y, fontFamily: FONT, color: "#fff", textShadow: "0 6px 28px rgba(0,0,0,0.7)" }}>
        <div style={{ fontSize: l.z, fontWeight: 900, lineHeight: 0.95, letterSpacing: "-0.01em" }}>NIEMAND<br />BREMST.</div>
        <div style={{ display: "inline-block", marginTop: l.plate * 0.6, background: BRAND.red, fontSize: l.plate, fontWeight: 800, padding: "8px 18px", letterSpacing: "0.03em" }}>101 TOTE · 200 KM/H</div>
      </div>
      <div style={{ position: "absolute", left: l.foot[0], top: l.foot[1], display: "flex", alignItems: "center", gap: 14, fontFamily: MONO, color: "#eef2f6", fontSize: l.foot[2], letterSpacing: "0.2em" }}>
        <svg viewBox="-40 -40 80 80" width={l.foot[2] * 1.8} height={l.foot[2] * 1.8}><LogoMark size={38} /></svg>ESCHEDE 1998
      </div>
    </AbsoluteFill>
  );
};
