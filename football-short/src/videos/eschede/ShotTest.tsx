// Dev helper: frame i shows shot i (at k = KS) so every 3D shot can be checked as a still.
import React from "react";
import { useCurrentFrame } from "remotion";
import { ICE3D, Shot } from "./ICE3D";
export const SHOTS: Shot[] = ["hookRush", "hookBridge", "title", "iceChase", "iceFront", "morning", "wheelCam", "cabin", "switchAir", "approachBridge", "impact", "powercar", "aftermath", "legacy", "thumb"];
const KS = [0.75, 0.85, 0.5, 0.5, 0.5, 0.5, 0.6, 0.6, 0.5, 0.9, 0.5, 0.5, 0.5, 0.5, 0.5];
export const EsShotTest: React.FC = () => {
  const f = useCurrentFrame();
  const i = f % SHOTS.length, d = 8, t = d * KS[i];
  return <ICE3D shot={SHOTS[i]} t={t} d={d} cue={d * 0.4} />;
};
