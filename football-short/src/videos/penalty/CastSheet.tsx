// Character sheet for review: striker, keeper, referee in their poses + the ball and the thought bubble.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { Pen, bodyFront, bodySide, fxBall, fxThink } from "./toon";
import { STRIKER, KEEPER, REF } from "./people";

const Cell: React.FC<{ w: number; h: number; draw: (p: Pen) => void }> = ({ w, h, draw }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, w, h); draw(new Pen(g)); }, [w, h, draw]);
  return <canvas ref={ref} width={w} height={h} style={{ width: w * 0.34, height: h * 0.34 }} />;
};
export const CastSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "#e9e2d0", flexDirection: "row", flexWrap: "wrap", alignContent: "flex-start", padding: 20 }}>
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, STRIKER, { mode: "stand", expr: "smile", seed: 3 })} />
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, STRIKER, { mode: "stand", expr: "dazed", seed: 3 })} />
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, STRIKER, { mode: "stand", expr: "laugh", spread: 1, seed: 3 })} />
    <Cell w={600} h={1000} draw={(p) => bodySide(p, STRIKER, { mode: "march", phase: 0.2, stride: 1.6, expr: "stern", seed: 3 })} />
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, KEEPER, { mode: "stand", expr: "nervous", spread: 0.35, seed: 5 })} />
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, KEEPER, { mode: "fall", expr: "shock", seed: 5 })} />
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, KEEPER, { mode: "sit", expr: "dazed", seed: 5 })} />
    <Cell w={600} h={1000} draw={(p) => bodyFront(p, REF, { mode: "stand", expr: "whistle", wave: 1, seed: 7 })} />
    <Cell w={256} h={256} draw={(p) => fxBall(p, 0.4)} />
    <Cell w={700} h={560} draw={(p) => fxThink(p, 1, "left")} />
    <Cell w={700} h={560} draw={(p) => fxThink(p, 1, "loop")} />
  </AbsoluteFill>
);
