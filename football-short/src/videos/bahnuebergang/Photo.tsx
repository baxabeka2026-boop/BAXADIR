// Real photographs and real footage in the level crossing film: always labelled ECHTES FOTO / ECHTES VIDEO with author, year and licence.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile } from "remotion";
import { FONT, MONO } from "../eschede/Diagrams";
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, out = Easing.out(Easing.cubic);
const A43 = 1800 / 1350, A32 = 1800 / 1200;
export const PHOTOS = {
  golm: { ar: A43, credit: "onnola, 2012 · CC BY-SA 2.0" },
  golmhaus: { ar: A43, credit: "onnola, 2012 · CC BY-SA 2.0" },
  mgbf: { ar: A43, credit: "Chris Yunker, 2014 · CC BY 2.0" },
  erndte1: { ar: 1800 / 1201, credit: "Andreas Trojak, 2017 · CC BY 2.0" },
  erndte2: { ar: 1800 / 1201, credit: "Andreas Trojak, 2017 · CC BY 2.0" },
  cockpit: { ar: A43, credit: "Christian Allinger, 2011 · CC BY 2.0" },
  cockpit2: { ar: A43, credit: "Sakis4K, 2021 · CC BY 2.0" },
  fahrer: { ar: 1800 / 723, credit: "Stefan Woidig, 2016 · CC0" },
  ic: { ar: 1800 / 1205, credit: "kaffeeeinstein, 2011 · CC BY-SA 2.0" },
  kommt: { ar: A43, credit: "frauelster, 2011 · CC BY 2.0" },
  regen: { ar: 1800 / 1011, credit: "Marlon Freiberger, 2019 · CC BY-SA 2.0" },
  rettung: { ar: A32, credit: "Christian Allinger, 2013 · CC BY 2.0" },
  nacht: { ar: A43, credit: "TraumTeufel666, 2010 · CC BY-SA 2.0" },
  lichtspur: { ar: 1800 / 1201, credit: "089Stefan, 2014 · CC BY-SA 2.0" },
  ice: { ar: A43, credit: "Christian Allinger, 2009 · CC BY 2.0" },
  halb: { ar: 1800 / 913, credit: "Harald Bischoff, 2013 · CC BY-SA 3.0" },
  leer: { ar: 1800 / 1192, credit: "Torsten Maue, 2012 · CC BY 2.0" },
  leer2: { ar: 1800 / 1192, credit: "Torsten Maue, 2012 · CC BY 2.0" },
  kreuz: { ar: 1201 / 1800, credit: "Thomas Kohler, 2010 · CC BY 2.0" },
  kreuz2: { ar: 1800 / 1201, credit: "Thomas Kohler · CC BY 2.0" },
  schild: { ar: 1800 / 1201, credit: "Dorit Mundt, 2017 · CC0" },
  schranke: { ar: A43, credit: "Thomas Kohler, 2009 · CC BY 2.0" },
  schranke2: { ar: 1800 / 1201, credit: "Thomas Kohler, 2011 · CC BY 2.0" },
  zu: { ar: 1800 / 1204, credit: "Ralf Sternberg, 2008 · CC BY 2.0" },
  winter: { ar: 1800 / 1195, credit: "liebeslakritze, 2010 · CC BY-SA 2.0" },
  rb: { ar: A43, credit: "calvinbasti, 2008 · CC BY 2.0" },
  wald: { ar: 1800 / 1013, credit: "Thomas Kohler, 2019 · CC BY 2.0" },
  ct1: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" }, ct2: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" }, ct3: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" }, ct4: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" }, ct5: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" }, ct6: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" },
  ctend: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" },
  ctwrack: { ar: 1800 / 1199, credit: "NCDOT, 2018 · CC BY 2.0" },
} as const;
export type PhotoId = keyof typeof PHOTOS;
const RED = "#e0251b", url = (id: string) => staticFile(`bahn/${id}.jpg`);
export const Plate: React.FC<{ s?: string; c?: string }> = ({ s = "ECHTES FOTO", c = RED }) => <div style={{ display: "inline-block", fontFamily: MONO, fontWeight: 800, fontSize: 27, letterSpacing: "0.2em", color: "#fff", background: c, padding: "7px 10px 7px 20px", borderRadius: 5 }}>{s}</div>;
const Credit: React.FC<{ s: string; style?: React.CSSProperties; k?: string }> = ({ s, style, k = "Foto" }) => <div style={{ fontFamily: MONO, fontSize: 20, color: "#d3dae2", letterSpacing: "0.03em", textShadow: "0 1px 6px rgba(0,0,0,0.9)", ...style }}>{k}: {s}</div>;
const Flash: React.FC<{ t: number }> = ({ t }) => (t < 0.3 ? <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: interpolate(t, [0, 0.05, 0.3], [0.7, 0.6, 0], cl) }} /> : null);
const Print: React.FC<{ id: string; x: number; y: number; w: number; h: number; rot?: number; z: number; ox?: number; oy?: number; o?: number }> = ({ id, x, y, w, h, rot = 0, z, ox = 0.5, oy = 0.5, o = 1 }) => (
  <div style={{ position: "absolute", left: x - 14, top: y - 14, width: w + 28, height: h + 28, background: "#f3efe6", boxShadow: "0 26px 70px rgba(0,0,0,0.75)", transform: `rotate(${rot}deg)`, opacity: o }}><div style={{ position: "absolute", left: 14, top: 14, width: w, height: h, overflow: "hidden", background: "#111" }}><Img src={url(id)} style={{ width: w, height: h, objectFit: "cover", transform: `scale(${z})`, transformOrigin: `${ox * 100}% ${oy * 100}%` }} /></div></div>
);
const Back: React.FC<{ id: string; z: number }> = ({ id, z }) => <><Img src={url(`${id}_bg`)} style={{ position: "absolute", left: -120, top: -260, width: 2160, height: 1600, objectFit: "cover", transform: `scale(${z})` }} /><div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(4,7,12,0.25), rgba(4,7,12,0.66))" }} /></>;
/** print on the left, facts on the right */
export const PhotoCard: React.FC<{ id: PhotoId; t: number; d: number; title: string; sub?: string; ox?: number; oy?: number; zoom?: number; flash?: boolean }> = ({ id, t, d, title, sub, ox = 0.5, oy = 0.5, zoom = 0.07, flash = true }) => { const P = PHOTOS[id], h = 690, w = Math.min(1080, h * P.ar), k = t / Math.max(d, 0.1), a = interpolate(t, [0, 0.5], [0, 1], { ...cl, easing: out }), q = interpolate(t, [0.15, 0.55], [0, 1], { ...cl, easing: out }), x = 130 + (1020 - Math.min(w, 1020)) * 0.3;
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, overflow: "hidden" }}><Back id={id} z={1 + 0.05 * k} />
    <Print id={id} x={x} y={195} w={w} h={h} rot={-1.4 + 0.7 * k - 1.2 * (1 - a)} z={1.02 + zoom * k} ox={ox} oy={oy} />
    <div style={{ position: "absolute", left: x + w + 70, top: 350, width: 1850 - (x + w + 70), opacity: q, transform: `translateX(${(1 - q) * 26}px)` }}><Plate /><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 58, lineHeight: 1.08, color: "#fff", marginTop: 26, textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}>{title}</div>{sub && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 33, lineHeight: 1.25, color: "#d9e0e8", marginTop: 16, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{sub}</div>}<Credit s={P.credit} style={{ marginTop: 32, lineHeight: 1.45 }} /></div>
    {flash && <Flash t={t} />}</div></AbsoluteFill>); };
/** photo fills the picture band; slow push towards (ox, oy) */
export const PhotoFull: React.FC<{ id: PhotoId; t: number; d: number; z0?: number; z1?: number; ox: number; oy: number; flash?: boolean; plate?: string; dim?: number; credit?: string }> = ({ id, t, d, z0 = 1.02, z1 = 1.18, ox, oy, flash = true, plate, dim = 0, credit }) => { const P = PHOTOS[id], w = 1920, h = w / P.ar, k = Math.min(1, t / Math.max(d, 0.1)), z = z0 + (z1 - z0) * k, fx = interpolate(k, [0, 1], [0.5 * 0.4 + ox * 0.6, ox]), fy = interpolate(k, [0, 1], [0.5 * 0.35 + oy * 0.65, oy]), lx = Math.min(0, Math.max(1920 - w * z, 960 - fx * w * z)), ly = Math.min(138, Math.max(942 - h * z, 540 - fy * h * z));
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 138, width: 1920, height: 804, overflow: "hidden" }}><Img src={url(id)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transform: `translate(${lx}px, ${ly - 138}px) scale(${z})`, transformOrigin: "0 0" }} />{dim > 0 && <div style={{ position: "absolute", inset: 0, background: `rgba(3,6,12,${dim})` }} />}
    <div style={{ position: "absolute", left: 130, top: 52, opacity: interpolate(t, [0.1, 0.35], [0, 1], cl) }}><Plate s={plate} /></div><Credit s={credit ?? P.credit} style={{ position: "absolute", left: 130, bottom: 24, background: "rgba(5,8,12,0.62)", padding: "5px 12px" }} />{flash && <Flash t={t} />}</div></AbsoluteFill>); };
/** the staged crash test as the sequence of photographs the camera took */
export const CrashTest: React.FC<{ t: number; d: number; children?: React.ReactNode }> = ({ t, d, children }) => { const L: PhotoId[] = ["ct1", "ct2", "ct3", "ct4", "ct5", "ct6"], T = [0, 0.17, 0.34, 0.47, 0.6, 0.72].map((x) => x * d), i = T.filter((x) => t >= x).length - 1;
  return <AbsoluteFill><PhotoFull id={L[i]} t={t} d={d} z0={1.1} z1={1.34} ox={i < 2 ? 0.5 : 0.56} oy={0.5} flash={false} plate="ECHTER CRASHTEST" />{t < 0.3 && <Flash t={t} />}{children}</AbsoluteFill>; };
/** real footage (public/bahn/uh/0001.jpg ..., extracted by scripts/bu_footage.sh) on a blurred enlargement of itself; `from` = second in the extracted reel */
export const Footage: React.FC<{ t: number; d: number; from: number; rate?: number; title: string; sub?: string; flash?: boolean }> = ({ t, d, from, rate = 1, title, sub, flash = true }) => { const i = Math.max(1, Math.min(737, 1 + Math.floor((from + t * rate) * 25))), src = staticFile(`bahn/uh/${String(i).padStart(4, "0")}.jpg`), h = 700, w = (h * 4) / 3, x = 130, a = interpolate(t, [0, 0.4], [0, 1], { ...cl, easing: out }), q = interpolate(t, [0.15, 0.55], [0, 1], { ...cl, easing: out }), z = 1.01 + (0.03 * t) / Math.max(d, 0.1);
  return (<AbsoluteFill style={{ background: "#05070b" }}><div style={{ position: "absolute", left: 0, top: 138, width: 1920, height: 804, overflow: "hidden" }}><Img src={src} style={{ position: "absolute", left: -100, top: -300, width: 2120, height: 1500, objectFit: "cover", filter: "blur(36px) brightness(0.42)" }} />
    <div style={{ position: "absolute", left: x, top: 47, width: w, height: h, overflow: "hidden", border: "5px solid #f3efe6", boxShadow: "0 26px 70px rgba(0,0,0,0.75)", transform: `scale(${0.97 + 0.03 * a})` }}><Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} /></div>
    <div style={{ position: "absolute", left: x + w + 76, top: 210, width: 1840 - (x + w + 76), opacity: q, transform: `translateX(${(1 - q) * 26}px)` }}><Plate s="ECHTES VIDEO" /><div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 56, lineHeight: 1.1, color: "#fff", marginTop: 24, textShadow: "0 3px 18px rgba(0,0,0,0.8)" }}>{title}</div>{sub && <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 33, lineHeight: 1.25, color: "#d9e0e8", marginTop: 14 }}>{sub}</div>}<Credit k="Video" s="Flash112, 2006 · CC BY-SA 2.0 DE · gekürzt" style={{ marginTop: 30, lineHeight: 1.45 }} /></div>{flash && <Flash t={t} />}</div></AbsoluteFill>); };
