// The hook: one lamp catches on the right. The right side of the table fills with light; the left stays dark.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { at, cue, lerp, prog, within } from "../lib";
import { Tag } from "../kit";
import { Leave } from "../motion";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import { catchLight, lightUp } from "../stage/look";
import { PLATES } from "../stage/plates";
import { C, FPS } from "../theme";
import { SHADOW, soft, Text, Words } from "../ui";

export const RIGHT = [0, 4, 10, 2, 11, 5];   // the right-hand lamps, in the order they catch
export const LEFT = [3, 8, 6, 9, 7, 1];      // and the left-hand ones, nearest the middle first

export const Hook: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const meta = PLATES.hero;
  const tNum = at(s, 0, "about four");
  const starts = [0.15, tNum - 0.2, tNum + 0.5, tNum + 1.2, tNum + 1.9, tNum + 2.5];
  const look = lightUp(meta, t, (i) => { const k = RIGHT.indexOf(i); return k < 0 ? 0 : catchLight(t - starts[k]); }, {
    w: { moon: 0.22 + 0.2 * prog(frame, cue(s, 1), 1.6), bokeh: 0.75 * prog(frame, 0.6, 3) },
    exposure: lerp(2.3, 1.5, prog(frame, tNum - 0.3, 3)),
    zoom: 1.03 + 0.05 * (t / 9), cx: 1180, cy: 520, drift: [-10 + 20 * (t / 9), 0],
    quiet: { edge: 940, soft: 70, amount: 1 },
  });
  const big = prog(frame, tNum, 0.7);
  return (
    <AbsoluteFill>
      <Stage plate="hero" look={look} />
      <Leave order={1}>
<div style={{ position: "absolute", left: 124, top: 236, ...soft, fontSize: 236, lineHeight: 1, color: C.gold, letterSpacing: "-0.03em", opacity: big, transform: `translateY(${(1 - big) * 36}px)`, textShadow: SHADOW }}>4 in 10</div>
      <div style={{ position: "absolute", left: 132, top: 492, width: 740, ...soft, fontWeight: 480, fontSize: 54, lineHeight: 1.14, color: C.cream, textShadow: SHADOW }}>
        <Words text="stop noticing their left side after a right-brain stroke." at={tNum + 0.5} />
      </div>
      <Text at={tNum + 1.5} x={134} y={636} w={780} size={23} color={C.muted}>38% after right-brain damage, in a meta-analysis of 41 studies<br />and 6,324 people · Esposito, Shekhtman &amp; Chen, 2021</Text>
      <div style={{ position: "absolute", left: 132, top: 756, width: 760, ...soft, fontWeight: 480, fontSize: 46, color: C.gold, textShadow: SHADOW }}>
        <Words text="Most don't know it's happening." at={within(s, 1, 0.05)} />
      </div>
      </Leave>
      <Tag right={56} y={48} at={1.2}>3D illustration</Tag>
    </AbsoluteFill>
  );
};
