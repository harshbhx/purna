// The end: every lamp on the table lights, the right side first, then the left. The name, where to go, and who made it.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { cue, lineTimes, prog, sceneFrames } from "../lib";
import { Tag } from "../kit";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import { catchLight, lightUp } from "../stage/look";
import { PLATES } from "../stage/plates";
import { C, F, FPS } from "../theme";
import { SHADOW, soft, Text } from "../ui";
import { LEFT, RIGHT } from "./Hook";

export const Close: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const l1 = lineTimes(s)[0].to + 0.1;               // the left side lights once "Purna means whole" has been said
  const end = sceneFrames(s) / FPS, by = end - 1.9;    // a short card, as films end: who made it
  const whenLit = (i: number) => (RIGHT.includes(i) ? 0.2 + RIGHT.indexOf(i) * 0.13 : l1 - 0.15 + LEFT.indexOf(i) * 0.2);
  const whole = prog(frame, l1 - 0.2, 1.4);
  const look = lightUp(PLATES.hero, t, (i) => catchLight(t - whenLit(i)), {
    w: { moon: 0.35, bokeh: 0.8 }, exposure: 1.35, zoom: 1.08 - 0.05 * (t / 8), cx: 960, cy: 470, drift: [10 - 20 * (t / 8), 0],
    quiet: { edge: 940, soft: 80, amount: 1 - whole },
  });
  const name = prog(frame, 0.45, 0.8), card = prog(frame, by, 0.4), sig = prog(frame, by + 0.15, 0.6);
  return (
    <AbsoluteFill>
      <Stage plate="hero" look={look} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,3,2,.55), transparent 34%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 42, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 30 }}>
        <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: 26, marginBottom: -26 }}>
          <span style={{ display: "inline-block", ...soft, fontSize: 168, lineHeight: 1, color: C.cream, transform: `translateY(${(1 - name) * 105}%)`, textShadow: SHADOW }}>Purna</span>
        </span>
        <span lang="hi" style={{ fontFamily: F.deva, fontSize: 84, color: C.gold, opacity: prog(frame, 0.8, 0.7), textShadow: SHADOW }}>पूर्ण</span>
        <span style={{ ...soft, fontWeight: 460, fontSize: 64, color: C.cream, opacity: prog(frame, cue(s, 0) + 0.3, 0.7), textShadow: SHADOW }}>means whole.</span>
      </div>
      <Text at={l1 + 0.9} x={0} y={252} w={1920} align="center" size={36} color={C.cream} style={{ fontWeight: 500 }}>purna.byharsh.cv <span style={{ color: C.dim, margin: "0 18px" }}>·</span> github.com/harshbhx/purna</Text>
      <Tag right={56} y={48} at={0.8}>3D illustration</Tag>
      <AbsoluteFill style={{ background: "#050302", opacity: 0.9 * card }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center", opacity: sig, transform: `translateY(${(1 - sig) * 14}px)`, textShadow: SHADOW }}>
        <span style={{ fontFamily: F.sans, fontSize: 34, color: C.muted, marginRight: 18 }}>by</span>
        <span style={{ ...soft, fontSize: 88, color: C.cream }}>Harsh Bhanushali</span>
      </div>
      {/* The limits stay on screen to the very end, through the last card. */}
      <Text at={l1 + 1.0} x={0} y={868} w={1920} align="center" size={24} color={C.muted}>A practice tool, not a medical device. Not yet tried with patients. Built for Learn AR with SPECS.</Text>
    </AbsoluteFill>
  );
};
