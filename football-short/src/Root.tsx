import React from "react";
import { Composition } from "remotion";
import { CastSheet } from "./videos/penalty/CastSheet";
import { PenaltyShort, PENALTY_FRAMES } from "./videos/penalty/Penalty";
import { TrautmannShort, TRAUTMANN_FRAMES } from "./videos/trautmann/Trautmann";

// DENI 2D-3D: one composition per short.
export const Root: React.FC = () => (
  <>
    <Composition id="PenaltyShort" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PenaltyShort720" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={720} height={1280} />
    <Composition id="TrautmannShort" component={TrautmannShort} durationInFrames={TRAUTMANN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="TrautmannShort720" component={TrautmannShort} durationInFrames={TRAUTMANN_FRAMES} fps={30} width={720} height={1280} />
    <Composition id="PenaltyCast" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
