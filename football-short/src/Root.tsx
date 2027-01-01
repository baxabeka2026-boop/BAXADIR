import { BahnThumb } from "./videos/bahnuebergang/Thumb";
import { Bahn, BAHN_FRAMES } from "./videos/bahnuebergang/Bahn";
import { BuShotTest, SHOTS as BU_SHOTS } from "./videos/bahnuebergang/Scene3D";
import React from "react";
import { Composition } from "remotion";
import { CastSheet } from "./videos/penalty/CastSheet";
import { PenaltyShort, PENALTY_FRAMES } from "./videos/penalty/Penalty";
import { Ueberlingen, UEBERLINGEN_FRAMES } from "./videos/ueberlingen/Ueberlingen";
import { BadAibling, BADAIBLING_FRAMES } from "./videos/badaibling/BadAibling";
import { BaShotTest } from "./videos/badaibling/ShortRail3D";
import { BadAiblingShort, BA_SHORT_FRAMES } from "./videos/badaibling/Short";
import { WuppertalShort, WU_SHORT_FRAMES } from "./videos/wuppertal/Short";
import { Thumbnail as UeberlingenThumb } from "./videos/ueberlingen/Thumbnail";
import { ShotTest as LathenShotTest } from "./videos/lathen/ShotTest";
import { Lathen, LATHEN_FRAMES } from "./videos/lathen/Lathen";
import { EschedeThumb } from "./videos/eschede/Thumb";
import { EschedeShort, SHORT_FRAMES } from "./videos/eschede/Short";
import { EschedeShortThumb } from "./videos/eschede/ShortThumb";
import { UShotTest } from "./videos/ueberlingen/ShortSky3D";
import { UeberlingenShort, UE_SHORT_FRAMES } from "./videos/ueberlingen/Short";
import { UeberlingenShortThumb } from "./videos/ueberlingen/ShortThumb";
import { VShotTest } from "./videos/eschede/Short3D";
import { EsShotTest } from "./videos/eschede/ShotTest";
import { Teneriffa, TENERIFFA_FRAMES } from "./videos/teneriffa/Teneriffa";
import { KaShotTest, SHOTS as KA_SHOTS } from "./videos/kaprun/Scene3D";
import { Wuppertal, WUPPERTAL_FRAMES } from "./videos/wuppertal/Wuppertal";
import { Kaprun, KAPRUN_FRAMES } from "./videos/kaprun/Kaprun";
import { KaprunShort, KA_SHORT_FRAMES } from "./videos/kaprun/Short";
import { KaprunShortThumb } from "./videos/kaprun/ShortThumb";
import { KaprunThumbA, KaprunThumbB } from "./videos/kaprun/Thumb";
import { WuShotTest, SHOTS as WU_SHOTS } from "./videos/wuppertal/Rail3D";
import { TeShotTest, SHOTS as TE_SHOTS } from "./videos/teneriffa/Field3D";
import { Eschede, ESCHEDE_FRAMES } from "./videos/eschede/Eschede";
import { Avatar as BrandAvatar, Banner as BrandBanner, Watermark as BrandWatermark, LathenThumb, BadAiblingThumb, UeberlingenThumb2 } from "./videos/lathen/Brand";

// DENI 2D-3D: one composition per short.
export const Root: React.FC = () => (
  <>
    <Composition id="PenaltyShort" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="PenaltyShort720" component={PenaltyShort} durationInFrames={PENALTY_FRAMES} fps={30} width={720} height={1280} />
    <Composition id="Ueberlingen" component={Ueberlingen} durationInFrames={UEBERLINGEN_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="UeberlingenThumb" component={UeberlingenThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="BadAibling4K" component={BadAibling} durationInFrames={BADAIBLING_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="BadAibling1080" component={BadAibling} durationInFrames={BADAIBLING_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Lathen4K" component={Lathen} durationInFrames={LATHEN_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="Lathen1080" component={Lathen} durationInFrames={LATHEN_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="WuppertalShort" component={WuppertalShort} durationInFrames={WU_SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BadAiblingShort" component={BadAiblingShort} durationInFrames={BA_SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="BaShotTest" component={BaShotTest} durationInFrames={32} fps={30} width={540} height={960} />
    <Composition id="BadAiblingThumb" component={BadAiblingThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="UeberlingenThumb2" component={UeberlingenThumb2} durationInFrames={1} fps={30} width={1280} height={720} />
      <Composition id="EschedeThumb" component={EschedeThumb} durationInFrames={1} fps={30} width={1280} height={720} />
      <Composition id="EschedeThumbBare" component={EschedeThumb} defaultProps={{ bare: true }} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="Wuppertal4K" component={Wuppertal} durationInFrames={WUPPERTAL_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="Wuppertal1080" component={Wuppertal} durationInFrames={WUPPERTAL_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Kaprun4K" component={Kaprun} durationInFrames={KAPRUN_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="Kaprun1080" component={Kaprun} durationInFrames={KAPRUN_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="KaprunShort" component={KaprunShort} durationInFrames={KA_SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="KaprunShortThumb" component={KaprunShortThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="KaprunThumbA" component={KaprunThumbA} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="KaprunThumbB" component={KaprunThumbB} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="BahnThumb" component={BahnThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="Bahn1080" component={Bahn} durationInFrames={BAHN_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="Bahn4K" component={Bahn} durationInFrames={BAHN_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="BuShots" component={BuShotTest} durationInFrames={BU_SHOTS.length * 2} fps={30} width={1920} height={1080} />
    <Composition id="KaShots" component={KaShotTest} durationInFrames={KA_SHOTS.length * 2} fps={30} width={1920} height={1080} />
    <Composition id="WuShots" component={WuShotTest} durationInFrames={WU_SHOTS.length * 2} fps={30} width={1920} height={1080} />
    <Composition id="Teneriffa4K" component={Teneriffa} durationInFrames={TENERIFFA_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="Teneriffa1080" component={Teneriffa} durationInFrames={TENERIFFA_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="TeShots" component={TeShotTest} durationInFrames={TE_SHOTS.length * 2} fps={30} width={1920} height={1080} />
    <Composition id="Eschede4K" component={Eschede} durationInFrames={ESCHEDE_FRAMES} fps={30} width={3840} height={2160} />
    <Composition id="Eschede1080" component={Eschede} durationInFrames={ESCHEDE_FRAMES} fps={30} width={1920} height={1080} />
    <Composition id="EschedeShort" component={EschedeShort} durationInFrames={SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="EschedeShortThumb" component={EschedeShortThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="EschedeShortThumbWide" component={EschedeShortThumb} defaultProps={{ wide: true }} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="UeberlingenShort" component={UeberlingenShort} durationInFrames={UE_SHORT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="UeberlingenShortThumb" component={UeberlingenShortThumb} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="UeberlingenShortThumbWide" component={UeberlingenShortThumb} defaultProps={{ wide: true }} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="UeShortShots" component={UShotTest} durationInFrames={28} fps={30} width={1080} height={1920} />
    <Composition id="EsShortShots" component={VShotTest} durationInFrames={33} fps={30} width={1080} height={1920} />
    <Composition id="EsShots" component={EsShotTest} durationInFrames={15} fps={30} width={1920} height={1080} />
    <Composition id="LathenThumb" component={LathenThumb} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="BrandAvatar" component={BrandAvatar} durationInFrames={1} fps={30} width={800} height={800} />
    <Composition id="BrandBanner" component={BrandBanner} durationInFrames={1} fps={30} width={2560} height={1440} />
    <Composition id="BrandWatermark" component={BrandWatermark} durationInFrames={1} fps={30} width={150} height={150} />
    <Composition id="LathenShots" component={LathenShotTest} durationInFrames={13} fps={30} width={1920} height={1080} />
    <Composition id="PenaltyCast" component={CastSheet} durationInFrames={1} fps={30} width={1080} height={1920} />
  </>
);
