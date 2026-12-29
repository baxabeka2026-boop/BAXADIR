// Real photographs in the Kaprun film: a print on a blurred copy of itself, always labelled ECHTES FOTO with author and licence.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile } from "remotion";
import { FONT, MONO } from "../eschede/Diagrams";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, out = Easing.out(Easing.cubic);
export const PHOTOS = {
  bahn: { src: "bahn.jpg", bg: "bahn_bg.jpg", ar: 1800 / 1344, credit: "Adrian Pingstone, 2000 · gemeinfrei" },
  bergstation: { src: "bergstation.jpg", bg: "bergstation_bg.jpg", ar: 1500 / 1386, credit: "Ap320 · CC BY-SA 4.0 · bearbeitet" },
  gedenk: { src: "gedenk_innen.jpg", bg: "gedenk_innen_bg.jpg", ar: 1920 / 1118, credit: "Mrogier, 2007 · CC BY-SA 3.0 · Ausschnitt" },
  aussen: { src: "gedenk_aussen.jpg", bg: "gedenk_aussen_bg.jpg", ar: 1920 / 1440, credit: "Mrogier, 2007 · CC BY 3.0 · Ausschnitt" },
  horn: { src: "horn.jpg", bg: "horn_bg.jpg", ar: 1920 / 870, credit: "Wald1siedel, 2015 · CC BY-SA 3.0" },
  herbst: { src: "herbst.jpg", bg: "herbst_bg.jpg", ar: 1920 / 1000, credit: "Wald1siedel, 2014 · CC BY-SA 3.0 · Ausschnitt" },
  tafel: { src: "tafel.jpg", bg: "tafel_bg.jpg", ar: 1380 / 1520, credit: "pfatterüberalles · CC BY 2.0 · Ausschnitt" },
  // sent by the channel owner; photographer only shown where the picture names one
  blumen: { src: "user/blumen.jpg", bg: "user/blumen_bg.jpg", ar: 1920 / 1426, credit: "www.pruvodce.info" },
  talstation: { src: "user/talstation.jpg", bg: "user/talstation_bg.jpg", ar: 1920 / 1632, credit: "" },
  bergung: { src: "user/bergung.jpg", bg: "user/bergung_bg.jpg", ar: 1920 / 2164, credit: "" },
  tor: { src: "user/tor.jpg", bg: "user/tor_bg.jpg", ar: 1920 / 1126, credit: "" },
  altwagen: { src: "user/altwagen.jpg", bg: "user/altwagen_bg.jpg", ar: 1920 / 1258, credit: "" },
  wrack: { src: "user/wrack.jpg", bg: "user/wrack_bg.jpg", ar: 1920 / 1090, credit: "" },
  drachen: { src: "user/drachen.jpg", bg: "user/drachen_bg.jpg", ar: 1920 / 1268, credit: "" },
  mauer: { src: "user/mauer.jpg", bg: "user/mauer_bg.jpg", ar: 1920 / 1068, credit: "" },
  innen: { src: "user/innen.jpg", bg: "user/innen_bg.jpg", ar: 1920 / 1274, credit: "" },
  band: { src: "user/band.jpg", bg: "user/band_bg.jpg", ar: 1920 / 1268, credit: "" },
} as const;
export type PhotoId = keyof typeof PHOTOS;
const RED = "#e0251b";
const Plate: React.FC<{ s?: string; c?: string }> = ({ s = "ECHTES FOTO", c = RED }) => <div style={{ display: "inline-block", fontFamily: MONO, fontWeight: 800, fontSize: 27, letterSpacing: "0.2em", color: "#fff", background: c, padding: "7px 10px 7px 20px", borderRadius: 5 }}>{s}</div>;
const Credit: React.FC<{ s: string; style?: React.CSSProperties }> = ({ s, style }) => !s ? null : <div style={{ fontFamily: MONO, fontSize: 19, color: "#cbd3dc", letterSpacing: "0.03em", textShadow: "0 1px 6px rgba(0,0,0,0.9)", ...style }}>Foto: {s}</div>;
const Flash: React.FC<{ t: number }> = ({ t }) => (t < 0.32 ? <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: interpolate(t, [0, 0.05, 0.32], [0.85, 0.75, 0], cl) }} /> : null);
const Print: React.FC<{ src: string; x: number; y: number; w: number; h: number; rot?: number; z: number; ox?: number; oy?: number; o?: number }> = ({ src, x, y, w, h, rot = 0, z, ox = 0.5, oy = 0.5, o = 1 }) => (
  <div style={{ position: "absolute", left: x - 14, top: y - 14, width: w + 28, height: h + 28, background: "#f3efe6", boxShadow: "0 26px 70px rgba(0,0,0,0.75)", transform: `rotate(${rot}deg)`, opacity: o }}><div style={{ position: "absolute", left: 14, top: 14, width: w, height: h, overflow: "hidden", background: "#111" }}><Img src={staticFile(`kaprun/${src}`)} style={{ width: w, height: h, objectFit: "cover", transform: `scale(${z})`, transformOrigin: `${ox * 100}% ${oy * 100}%` }} /></div></div>
);
const Back: React.FC<{ src: string; z: number }> = ({ src, z }) => <><Img src={staticFile(`kaprun/${src}`)} style={{ position: "absolute", left: -120, top: -260, width: 2160, height: 1600, objectFit: "cover", transform: `scale(${z})` }} /><div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(4,7,12,0.3), rgba(4,7,12,0.66))" }} /></>;
/** print on the left, facts on the right */
export const PhotoCard: React.FC<{ id: PhotoId; t: number; d: number; title: string; sub?: string; ox?: number; oy?: number; zoom?: number; flash?: boolean }> = ({ id, t, d, title, sub, ox = 0.5, oy = 0.5, zoom = 0.09, flash = true }) => { const P = PHOTOS[id], h = 690, w = Math.min(1120, h * P.ar), k = t / Math.max(d, 0.1), a = interpolate(t, [0, 0.5], [0, 1], { ...cl, easing: out }), q = interpolate(t, [0.18, 0.6], [0, 1], { ...cl, easing: out }), x = 150 + (1020 - Math.min(w, 1020)) * 0.3;
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "hidden" }}><Back src={P.bg} z={1 + 0.05 * k} />
    <Print src={P.src} x={x} y={195} w={w} h={h} rot={-1.6 + 0.8 * k - 1.2 * (1 - a)} z={1.02 + zoom * k} ox={ox} oy={oy} />
    <div style={{ position: "absolute", left: x + w + 74, top: 380, width: 1850 - (x + w + 74), opacity: q, transform: `translateX(${(1 - q) * 26}px)` }}><Plate /><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 60, lineHeight: 1.08, color: "#fff", marginTop: 26, textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}>{title}</div>{sub && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 33, lineHeight: 1.25, color: "#d9e0e8", marginTop: 16, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{sub}</div>}<Credit s={P.credit} style={{ marginTop: 34, lineHeight: 1.45 }} /></div>
    {flash && <Flash t={t} />}</div></AbsoluteFill>); };
/** photo fills the picture band; slow push towards (ox, oy); optional red ellipse */
export const PhotoFull: React.FC<{ id: PhotoId; t: number; d: number; z0?: number; z1?: number; ox: number; oy: number; mark?: { x: number; y: number; rx: number; ry: number; at: number; s?: string }; flash?: boolean }> = ({ id, t, d, z0 = 1.02, z1 = 1.5, ox, oy, mark, flash = true }) => { const P = PHOTOS[id], w = 1920, h = w / P.ar, k = Easing.inOut(Easing.sin)(Math.min(1, t / d)), z = z0 + (z1 - z0) * k, fx = interpolate(k, [0, 1], [0.5, ox]), fy = interpolate(k, [0, 1], [Math.min(0.5, oy + 0.2), oy]), lx = Math.min(0, Math.max(1920 - w * z, 960 - fx * w * z)), ly = Math.min(138, Math.max(942 - h * z, 540 - fy * h * z)), m = mark ? interpolate(t, [mark.at, mark.at + 0.5], [0, 1], { ...cl, easing: out }) : 0;
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 138, width: 1920, height: 804, overflow: "hidden" }}><Img src={staticFile(`kaprun/${P.src}`)} style={{ position: "absolute", left: lx, top: ly - 138, width: w * z, height: h * z }} />
    {mark && m > 0 && <svg width={1920} height={804} style={{ position: "absolute", inset: 0 }}><ellipse cx={lx + mark.x * w * z} cy={ly - 138 + mark.y * h * z} rx={mark.rx * z} ry={mark.ry * z} fill="none" stroke={RED} strokeWidth={9} pathLength={1} strokeDasharray={`${m} 1`} /></svg>}
    <div style={{ position: "absolute", left: 130, top: 52, opacity: interpolate(t, [0.15, 0.45], [0, 1], cl) }}><Plate /></div><Credit s={P.credit} style={{ position: "absolute", left: 130, bottom: 24, background: "rgba(5,8,12,0.6)", padding: "5px 12px" }} />{flash && <Flash t={t} />}</div></AbsoluteFill>); };
/** the 3D reconstruction next to the photo, taken from the same spot */
export const Compare: React.FC<{ t: number; d: number; c: number }> = ({ t, d, c }) => { const w = 846, h = 632, k = t / d, a = interpolate(t, [0, 0.5], [0, 1], { ...cl, easing: out }), b = interpolate(t, [c, c + 0.5], [0, 1], { ...cl, easing: out }), Z = 1.01 + 0.05 * k, lab = (s: string, x: number, o: number, col?: string) => <div style={{ position: "absolute", left: x, top: 848, width: w, textAlign: "center", opacity: o }}><Plate s={s} c={col} /></div>;
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "hidden" }}><Back src="bahn_bg.jpg" z={1 + 0.04 * k} /><Print src="match.jpg" x={84 + (1 - b) * 453} y={174} w={w} h={h} rot={-0.5 * (1 - b)} z={Z} ox={0.5} oy={0.4} o={a} /><Print src="bahn.jpg" x={990 + (1 - b) * 240} y={174} w={w} h={h} z={Z} ox={0.5} oy={0.4} o={b} />{lab("3D-REKONSTRUKTION", 84 + (1 - b) * 453, a, "#2a5f8f")}{lab("ECHTES FOTO · WENIGE WOCHEN VORHER", 990, b)}<Credit s={PHOTOS.bahn.credit} style={{ position: "absolute", left: 990, width: 846, textAlign: "center", top: 910, opacity: b }} />
    {t >= c && <Flash t={t - c} />}</div></AbsoluteFill>); };
/** real footage as a numbered JPG sequence (public/kaprun/<dir>/0001.jpg ...), on a blurred enlargement of itself */
export const Footage: React.FC<{ dir: string; n: number; fps: number; credit: string; ar: number; t: number; d: number; title: string; sub?: string; from?: number }> = ({ dir, n, fps, credit, ar, t, d, title, sub, from = 0 }) => { const i = Math.max(1, Math.min(n, 1 + from + Math.floor(t * fps))), src = staticFile(`kaprun/${dir}/${String(i).padStart(4, "0")}.jpg`), h = 640, w = h * ar, x = 130, a = interpolate(t, [0, 0.5], [0, 1], { ...cl, easing: out }), q = interpolate(t, [0.18, 0.6], [0, 1], { ...cl, easing: out }), z = 1 + (0.03 * t) / Math.max(d, 0.1);
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 138, width: 1920, height: 804, overflow: "hidden" }}><Img src={src} style={{ position: "absolute", left: -100, top: -200, width: 2120, height: 1200, objectFit: "cover", filter: "blur(38px) brightness(0.42)" }} />
    <div style={{ position: "absolute", left: x, top: 82, width: w, height: h, overflow: "hidden", border: "5px solid #f3efe6", boxShadow: "0 26px 70px rgba(0,0,0,0.75)", opacity: a, transform: `scale(${0.97 + 0.03 * a})` }}><Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} /></div>
    <div style={{ position: "absolute", left: x + w + 66, top: 250, width: 1850 - (x + w + 66), opacity: q, transform: `translateX(${(1 - q) * 26}px)` }}><Plate s="ECHTES VIDEO" /><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 50, lineHeight: 1.1, color: "#fff", marginTop: 24, textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}>{title}</div>{sub && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 31, lineHeight: 1.25, color: "#d9e0e8", marginTop: 14 }}>{sub}</div>}<div style={{ fontFamily: MONO, fontSize: 19, lineHeight: 1.45, color: "#cbd3dc", marginTop: 28 }}>Video: {credit}</div></div><Flash t={t} /></div></AbsoluteFill>); };
