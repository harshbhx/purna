// Cold open: the real Lens on the right; its left half goes quiet as the line is spoken.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, inOut, prog, within } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Footage, Line, Mark, Quiet, Room, soft, Text } from "../ui";
import { exit, out } from "../lib";

/** The first second and a half: a flame in the dark, a seam drawn from it, then the dark parts on the Lens. */
const Opening: React.FC = () => {
  const frame = useCurrentFrame();
  const flame = prog(frame, 0.0, 0.45, out), seam = prog(frame, 0.35, 0.5, inOut), open = prog(frame, 0.8, 0.75, inOut);
  if (open >= 1) return null;
  const half = 960 * (1 - open);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: half, height: 1080, background: C.night }} />
      <div style={{ position: "absolute", right: 0, top: 0, width: half, height: 1080, background: C.night }} />
      <div style={{ position: "absolute", left: 960 - 1.5 - (960 - half), top: 540 - 540 * seam, width: 3, height: 1080 * seam, background: C.gold, boxShadow: "0 0 40px 10px rgba(232,163,61,.5)", opacity: 1 - open }} />
      <div style={{ position: "absolute", left: 960 + (960 - half) - 1.5, top: 540 - 540 * seam, width: 3, height: 1080 * seam, background: C.gold, boxShadow: "0 0 40px 10px rgba(232,163,61,.5)", opacity: 1 - open }} />
      <div style={{ position: "absolute", left: 960 - 60, top: 540 - 90, opacity: (1 - exit(open)) * flame, transform: `scale(${0.6 + 0.4 * flame})` }}><Mark size={120} at={0} /></div>
    </>
  );
};

export const Hook: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const q = prog(frame, within(s, 0, 0.45), 1.6, inOut);
  const big = prog(frame, within(s, 0, 0.55), 0.7);
  return (
    <Room glowX={0.72}>
      <Footage from={0.2} speed={1.25} x={930} y={66} size={880}>
        <Quiet edge={440} amount={q} />
      </Footage>
      <Line text="Half the world can go quiet." from={1.25} y={150} w={700} size={88} />
      <div style={{ position: "absolute", left: 120, top: 430, ...soft, fontSize: 190, lineHeight: 1, color: C.gold, opacity: big, transform: `translateY(${(1 - big) * 30}px)` }}>1 in 2</div>
      <Text at={within(s, 0, 0.62)} x={124} y={640} w={700} size={36} color={C.cream}>people after a right-hemisphere stroke stop noticing the left side.</Text>
      <Text at={cue(s, 1)} x={124} y={770} w={700} size={36} color={C.terra} weight={600}>Most of them don't know it.</Text>
      <Text at={within(s, 0, 0.9)} x={124} y={850} w={760} size={20} color={C.dim}>Cavedoni et al., Virtual Reality, 2022: about 50% after right-brain stroke</Text>
      <Opening />
      <div style={{ position: "absolute", left: 930 + 70, top: 66 + 880 - 64, fontFamily: F.sans, fontSize: 22, color: C.muted, opacity: q }}>the half that goes unseen</div>
    </Room>
  );
};
