// The same moment from two sides: what the glasses draw, and the head turning, seen from the front.
import React from "react";
import { OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { inOut, lerp, prog } from "../lib";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Label, Line, Room } from "../ui";

export const Turn: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const a = prog(frame, 0.2, 0.8);
  const push = prog(frame, 1.2, 5.5, inOut);
  // both.mp4 is 1280 x 704: the patient's view on the left, the front view on the right, on one clock
  const Wd = 1440, Hd = 792;
  return (
    <Room glowX={0.5}>
      <Line text="The same moment, from the front." from={0.2} x={240} y={36} w={1440} size={64} />
      <div style={{ position: "absolute", left: 240, top: 140, width: Wd, height: Hd, borderRadius: 26, overflow: "hidden", opacity: a, transform: `translateY(${(1 - a) * 30}px)`, boxShadow: "0 30px 90px rgba(0,0,0,.55), 0 0 0 1.5px rgba(232,163,61,.28)" }}>
        <div style={{ position: "absolute", inset: 0, transform: `scale(${lerp(1, 1.05, push)})`, transformOrigin: "70% 45%" }}>
          <OffthreadVideo src={staticFile("both.mp4")} trimBefore={Math.round(15.4 * 30)} playbackRate={1.25} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
        <div style={{ position: "absolute", left: Wd / 2 - 1.5, top: 0, width: 3, height: Hd, background: C.gold, opacity: 0.7, boxShadow: "0 0 24px rgba(232,163,61,.6)" }} />
      </div>
      <Label at={0.9} x={264} y={872}>Lens Studio Preview · the glasses' view</Label>
      <Label at={1.2} x={984} y={872}>Front view · the Preview's stand-in avatar</Label>
    </Room>
  );
};
