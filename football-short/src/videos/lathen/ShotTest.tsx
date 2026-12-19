// Dev helper: frame i shows shot i (at k = KS) so every 3D shot can be checked as a still.
import React from "react";
import { useCurrentFrame } from "remotion";
import { Maglev3D, Shot } from "./Maglev3D";
export const SHOTS: Shot[] = ["hookGlide", "hookObstacle", "title", "trackChase", "trackWide", "morning", "morningHigh", "control", "approachAir", "approachCab", "impact", "legacy", "thumb"];
const KS = [0.5, 0.8, 0.5, 0.5, 0.5, 0.4, 0.5, 0.3, 0.5, 0.7, 0.85, 0.5, 0.5];
export const ShotTest: React.FC = () => {
  const f = useCurrentFrame();
  const i = f % SHOTS.length, d = 8, t = d * KS[i];
  return <Maglev3D shot={SHOTS[i]} t={t} d={d} cue={d * 0.95} />;
};
