// One pinch sends the session home: the family's phone and the therapist's read-only view, on the same table.
import React from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { cue, inOut, prog } from "../lib";
import { OnQuad, Tag } from "../kit";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import { lightUp } from "../stage/look";
import { PLATES } from "../stage/plates";
import { C, F, FPS } from "../theme";
import { GLASS, Line } from "../ui";

export const PAPER_GLOW: [number, number, number] = [1.0, 0.95, 0.88];   // the colour the app's pages throw on the table

/** A crop of a screenshot (x, y, w, h in the image's own pixels), laid on a device's screen. */
export const Shot: React.FC<{ src: string; crop: [number, number, number, number]; on: number[][]; show: number }> = ({ src, crop: [x, y, w, h], on, show }) => (
  <OnQuad corners={on} w={w} h={h} opacity={show} glow={show}>
    <img src={staticFile(src)} style={{ position: "absolute", left: -x, top: -y, width: 1500 }} />
  </OnQuad>
);

const Note: React.FC<{ at: number; x: number; y: number; w: number; who: string; children: React.ReactNode }> = ({ at, x, y, w, who, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, padding: "20px 26px", borderRadius: 20, ...GLASS, background: "rgba(18,12,9,.74)", opacity: p, transform: `translateY(${(1 - p) * 18}px)` }}>
      <div style={{ fontFamily: F.sans, fontSize: 27, fontWeight: 700, color: C.gold }}>{who}</div>
      <div style={{ fontFamily: F.sans, fontSize: 32, lineHeight: 1.26, color: C.cream, marginTop: 4 }}>{children}</div>
    </div>
  );
};

export const Family: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const meta = PLATES.desk;
  const ph = prog(frame, 0.5, 0.7), tv = prog(frame, cue(s, 2) - 0.25, 0.7);
  const push = prog(frame, cue(s, 2) + 0.4, 4, inOut);
  const look = lightUp(meta, t + 20, () => 0.9, {
    w: { moon: 0.5, bokeh: 0.5, screen_phone: 0.75 * ph, screen_laptop: 0.75 * tv }, tint: { screen_phone: PAPER_GLOW, screen_laptop: PAPER_GLOW },
    exposure: 1.05, zoom: 1.0 + 0.05 * push + 0.02 * (t / 9), cx: 1318, cy: 320,
  });
  return (
    <AbsoluteFill>
      <Stage plate="desk" look={look}>
        <Shot src="img/family.png" crop={[320, 92, 406, 880]} on={meta.screens!.phone.corners} show={ph} />
        <Shot src="img/therapist.png" crop={[158, 50, 1184, 740]} on={meta.screens!.laptop.corners} show={tv} />
      </Stage>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,3,2,.5), transparent 30%)" }} />
      <Line text="One pinch sends it home." from={0.2} y={70} w={760} size={84} />
      <Note at={cue(s, 1) + 0.2} x={486} y={592} w={372} who="The family">one plain sentence, and a trend</Note>
      <Note at={cue(s, 2) + 0.4} x={930} y={724} w={850} who="The therapist">a 7-day read-only link, with every number a cancellation test gives</Note>
      <Tag x={124} y={290} at={1.0}>The real app, with example data: simulated sessions, not a real person</Tag>
      <Tag x={124} y={346} at={1.3}>The desk is a 3D illustration</Tag>
    </AbsoluteFill>
  );
};
