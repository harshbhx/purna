// Try a round in any browser: the site's real twelve-lamp round, recorded (scripts/try.mjs), on the laptop on the table.
import React from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { inOut, prog } from "../lib";
import { OnQuad, Tag } from "../kit";
import { Leave } from "../motion";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import { lightUp } from "../stage/look";
import { PLATES } from "../stage/plates";
import { C, FPS } from "../theme";
import { Line, SHADOW, soft } from "../ui";
import { PAPER_GLOW, Shot } from "./Family";

/** When the laptop wakes and the recording starts (seconds), and when each lamp in it is clicked: the sound uses these (scripts/score.py). */
export const TRY_AT = 0.4;
export const TRY_CLICKS = [29, 46, 63, 80, 97, 114].map((f) => TRY_AT + f / 30);
const SW = 1280, SH = 800;   // the recording's own size

export const Try: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const meta = PLATES.desk;
  const on = prog(frame, TRY_AT - 0.15, 0.5), push = prog(frame, 0.2, 6, inOut);
  const look = lightUp(meta, t + 60, () => 0.9, {
    w: { moon: 0.5, bokeh: 0.5, screen_phone: 0.7 * on, screen_laptop: 0.72 * on }, tint: { screen_phone: PAPER_GLOW, screen_laptop: PAPER_GLOW },
    exposure: 1.05, zoom: 1.04 + 0.1 * push, cx: 1318, cy: 100,
  });
  return (
    <AbsoluteFill>
      <Stage plate="desk" look={look}>
        <Shot src="img/family.png" crop={[320, 92, 406, 880]} on={meta.screens!.phone.corners} show={on} />
        <OnQuad corners={meta.screens!.laptop.corners} w={SW} h={SH} opacity={on} glow={on} style={{ background: "#F5EDE1" }}>
          <Sequence from={Math.round(TRY_AT * FPS)} layout="none">
            <OffthreadVideo src={staticFile("try.mp4")} muted style={{ position: "absolute", left: 0, top: 0, width: SW, height: SH }} />
          </Sequence>
        </OnQuad>
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(5,3,2,.5), transparent 42%)" }} />
      <Line text="Try a round." from={0.3} y={90} w={760} size={100} />
      <Line text="No glasses needed." from={0.75} y={214} w={760} size={56} color={C.muted} />
      <Leave order={1}>
<div style={{ position: "absolute", left: 124, top: 322, ...soft, fontWeight: 520, fontSize: 60, color: C.gold, textShadow: SHADOW, opacity: prog(frame, 1.3, 0.6) }}>purna.byharsh.cv</div>
      </Leave>
      <Tag x={944} y={742} at={1.0}>The real site, recorded · the desk is a 3D illustration</Tag>
    </AbsoluteFill>
  );
};
