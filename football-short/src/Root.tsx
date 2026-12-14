import React from "react";
import { Composition } from "remotion";
import { CastSheet } from "./videos/penalty/CastSheet";
import { PenaltyShort, PENALTY_FRAMES } from "./videos/penalty/Penalty";
import { Ueberlingen, UEBERLINGEN_FRAMES } from "./videos/ueberlingen/Ueberlingen";
import { BadAibling, BADAIBLING_FRAMES } from "./videos/badaibling/BadAibling";
import { Thumbnail as UeberlingenThumb } from "./videos/ueberlingen/Thumbnail";

// DENI 2D-3D: one composition per short.
export const Root: React.FC = () => (
  <>
    <Composition id="PenaltyShort" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PenaltyShort720" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={720} height={1280} />
    <Composition id="Ueberlingen" component={Ueberlingen} durationInFrames={UEBERLINGEN_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="UeberlingenThumb" component={UeberlingenThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="BadAibling4K" component={BadAibling} durationInFrames={BADAIBLING_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="BadAibling1080" component={BadAibling} durationInFrames={BADAIBLING_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="PenaltyCast" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
