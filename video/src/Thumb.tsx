// The YouTube thumbnail, from the film's own table: the right side lit, the left side dark, and two words.
//   npm run still -- thumb      (writes out/thumbnail.png, 1280 x 720)
import React from "react";
import { AbsoluteFill } from "remotion";
import { RIGHT } from "./scenes/Hook";
import { Stage } from "./stage/Stage";
import { lightUp } from "./stage/look";
import { PLATES } from "./stage/plates";
import { C, F } from "./theme";
import { SHADOW, soft, useFonts } from "./ui";

export const Thumb: React.FC = () => {
  useFonts();
  const look = lightUp(PLATES.hero, 2.4, (i) => (RIGHT.includes(i) ? 1 : 0), {
    w: { moon: 0.4, bokeh: 0.85 }, exposure: 1.55, zoom: 1.1, cx: 1200, cy: 520, quiet: { edge: 940, soft: 70, amount: 1 },
  });
  return (
    <AbsoluteFill style={{ background: "#050302" }}>
      <Stage plate="hero" look={look} />
      <div style={{ position: "absolute", left: 104, top: 236, ...soft, fontSize: 268, lineHeight: 0.96, color: C.cream, letterSpacing: "-0.03em", textShadow: SHADOW }}>Look<br />left.</div>
      <div style={{ position: "absolute", left: 118, top: 846, display: "flex", alignItems: "baseline", gap: 24, textShadow: SHADOW }}>
        <span style={{ ...soft, fontSize: 92, color: C.gold }}>Purna</span>
        <span lang="hi" style={{ fontFamily: F.deva, fontSize: 62, color: C.cream }}>पूर्ण</span>
      </div>
    </AbsoluteFill>
  );
};
