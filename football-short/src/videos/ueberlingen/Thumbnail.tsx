// YouTube thumbnail (1280x720): the two aircraft nose to nose in the night sky, one hook line.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Sky3D } from "./Sky3D";

const FONT = '"Inter Display", Inter, sans-serif';

export const Thumbnail: React.FC = () => {
  const { width } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sky3D shot="thumb" t={0.05} d={1} />
      {/* red danger glow between the noses */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 18% 26% at 50% 44%, rgba(255,40,20,0.55), rgba(255,40,20,0) 70%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 55%, rgba(0,0,0,0.85) 100%)" }} />
      <AbsoluteFill style={{ width: 1280, height: 720, transform: `scale(${width / 1280})`, transformOrigin: "0 0" }}>
        <div style={{ position: "absolute", left: 40, top: 34, padding: "8px 18px", background: "#d81b12", color: "#fff", fontFamily: FONT, fontWeight: 900, fontSize: 38, letterSpacing: "0.04em", borderRadius: 6 }}>
          ÜBERLINGEN 2002
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 30, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 132, lineHeight: 1, color: "#fff", letterSpacing: "-0.01em",
          textShadow: "0 6px 18px rgba(0,0,0,0.9), 0 0 3px #000" }}>
          <span style={{ color: "#ffd21a" }}>50</span> SEKUNDEN
        </div>
        {/* conflicting commands */}
        <div style={{ position: "absolute", right: 70, top: 150, fontFamily: FONT, fontWeight: 900, fontSize: 46, color: "#3ef08a", textShadow: "0 3px 10px #000" }}>▲ STEIGEN</div>
        <div style={{ position: "absolute", right: 70, top: 206, fontFamily: FONT, fontWeight: 900, fontSize: 46, color: "#ff4b3e", textShadow: "0 3px 10px #000" }}>▼ SINKEN</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
