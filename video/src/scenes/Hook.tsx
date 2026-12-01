// Cold open: the real Lens on the right; its left half goes quiet as the line is spoken.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, inOut, prog, within } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Footage, Line, Quiet, Room, soft, Text } from "../ui";

export const Hook: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const q = prog(frame, within(s, 0, 0.45), 1.6, inOut);
  const big = prog(frame, within(s, 0, 0.55), 0.7);
  return (
    <Room glowX={0.72}>
      <Footage from={0.2} speed={1.25} x={930} y={66} size={880}>
        <Quiet edge={440} amount={q} />
      </Footage>
      <Line text="Half the world can go quiet." from={0.25} y={150} w={700} size={88} />
      <div style={{ position: "absolute", left: 120, top: 430, ...soft, fontSize: 190, lineHeight: 1, color: C.gold, opacity: big, transform: `translateY(${(1 - big) * 30}px)` }}>1 in 2</div>
      <Text at={within(s, 0, 0.62)} x={124} y={640} w={700} size={36} color={C.cream}>people after a right-hemisphere stroke stop noticing the left side.</Text>
      <Text at={cue(s, 1)} x={124} y={770} w={700} size={36} color={C.terra} weight={600}>Most of them don't know it.</Text>
      <Text at={within(s, 0, 0.9)} x={124} y={850} w={760} size={20} color={C.dim}>Cavedoni et al., Virtual Reality, 2022: about 50% after right-brain stroke</Text>
      <div style={{ position: "absolute", left: 930 + 70, top: 66 + 880 - 64, fontFamily: F.sans, fontSize: 22, color: C.muted, opacity: q }}>the half that goes unseen</div>
    </Room>
  );
};
