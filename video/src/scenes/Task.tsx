// The Lens itself: light the whole lamps, leave the chipped ones.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, Footage, LightIn, Line, Room, Text } from "../ui";

const Key: React.FC<{ at: number; y: number; chip?: "L" | null; title: string; note: string }> = ({ at, y, chip = null, title, note }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  return (
    <div style={{ position: "absolute", left: 120, top: y, display: "flex", gap: 26, alignItems: "center", opacity: p, transform: `translateX(${(1 - p) * -20}px)` }}>
      <svg viewBox="-12 -12 24 20" width={96} height={80} style={{ overflow: "visible" }}><DiyaDefs /><Diya x={0} y={2} s={2.2} chip={chip} lit={chip ? 0 : prog(frame, at + 0.3, 0.6)} sway={Math.sin(frame / 8) * 3} /></svg>
      <div>
        <div style={{ fontFamily: F.sans, fontSize: 38, fontWeight: 600, color: chip ? C.terra : C.gold }}>{title}</div>
        <div style={{ fontFamily: F.sans, fontSize: 28, color: C.muted }}>{note}</div>
      </div>
    </div>
  );
};

export const Task: React.FC<{ s: SceneScript }> = ({ s }) => (
  <LightIn>
    <Room glowX={0.7}>
      <Footage from={0.8} speed={1.35} x={940} y={66} size={880} labelAt={0.4} />
      <Line text="Light the whole ones." from={0.4} y={150} w={760} size={84} />
      <Key at={0.9} y={390} title="Whole lamp" note="Pinch it, and it lights" />
      <Key at={1.6} y={520} chip="L" title="Chipped lamp" note="Leave it dark" />
      <Text at={cue(s, 1)} x={124} y={690} w={720} size={34} color={C.cream}>No words to read, so aphasia doesn't get in the way.</Text>
      <Text at={cue(s, 1) + 0.6} x={124} y={810} w={720} size={24} color={C.dim}>12 whole and 12 chipped, 65 cm ahead on a real table</Text>
    </Room>
  </LightIn>
);
