// The end card: the mark lights, the name, what it means, and where to go. Lamps light on both sides.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, LightIn, Mark, Room, soft, Text } from "../ui";

export const Close: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const name = prog(frame, 0.5, 0.8);
  const row = (i: number) => {
    // the right half lights first, then the left: every lamp, on both sides
    const right = i >= 6;
    return prog(frame, (right ? 0.6 + (11 - i) * 0.12 : cue(s, 1) + (5 - i) * 0.12), 0.5);
  };
  return (
    <LightIn>
      <Room glowX={0.5} glowY={0.35}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 90, display: "flex", justifyContent: "center" }}><Mark size={130} at={0.2} /></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 245, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 36, opacity: name }}>
          <span style={{ ...soft, fontSize: 180, lineHeight: 1, color: C.cream }}>Purna</span>
          <span lang="hi" style={{ fontFamily: F.deva, fontSize: 92, color: C.muted }}>पूर्ण</span>
        </div>
        <Text at={cue(s, 0)} x={0} y={470} w={1920} align="center" size={44} color={C.gold} style={{ fontFamily: F.display }}>means whole.</Text>
        <svg viewBox="0 0 1920 120" width={1920} height={120} style={{ position: "absolute", left: 0, top: 540 }}>
          <DiyaDefs />
          <line x1={960} y1={10} x2={960} y2={110} stroke={C.gold} strokeWidth={2} opacity={0.4} />
          {Array.from({ length: 12 }, (_, i) => <Diya key={i} x={430 + i * 96 + (i >= 6 ? 20 : -20)} y={80} s={6.5} lit={row(i)} dim={0.4 + 0.6 * row(i)} sway={Math.sin(frame / 8 + i) * 3} />)}
        </svg>
        <Text at={cue(s, 1)} x={0} y={690} w={1920} align="center" size={40} color={C.cream}>Every lamp, on both sides.</Text>
        <Text at={cue(s, 1) + 0.6} x={0} y={790} w={1920} align="center" size={30} color={C.muted}>purna.dualmindlab.tech   ·   github.com/harshbhx/purna</Text>
        <Text at={cue(s, 1) + 1.0} x={0} y={850} w={1920} align="center" size={22} color={C.dim}>A practice tool, not a medical device. Not yet tried with patients. Built for Learn AR with SPECS.</Text>
      </Room>
    </LightIn>
  );
};
