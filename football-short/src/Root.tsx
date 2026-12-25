import React from "react";
import { Composition } from "remotion";
import { CastSheet } from "./videos/penalty/CastSheet";
import { PenaltyShort, PENALTY_FRAMES } from "./videos/penalty/Penalty";
import { Ueberlingen, UEBERLINGEN_FRAMES } from "./videos/ueberlingen/Ueberlingen";

import { Denmark92, DENMARK_FRAMES } from "./videos/denmark92/Denmark92";

import { Shvetsiya, SHVETSIYA_FRAMES } from "./videos/shvetsiya/Shvetsiya";
import { Samolet, SAMOLET_FRAMES } from "./videos/samolet/Samolet";

// DENI 2D-3D: one composition per short.
export const Root: React.FC = () => (
  <>
    <Composition id="PenaltyShort" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PenaltyShort720" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={720} height={1280} />
    <Composition id="Ueberlingen" component={Ueberlingen} durationInFrames={UEBERLINGEN_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Denmark92" component={Denmark92} durationInFrames={DENMARK_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Shvetsiya" component={Shvetsiya} durationInFrames={SHVETSIYA_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="Samolet" component={Samolet} durationInFrames={SAMOLET_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PenaltyCast" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
