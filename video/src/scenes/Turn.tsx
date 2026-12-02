// The same moment from two sides: what the glasses draw, and the head turning, seen from the front.
import React from "react";
import { OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { inOut, lerp, prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import { Feather, Hairline, Ink } from "../motion";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Line } from "../ui";

export const Turn: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const a = prog(frame, 0.2, 0.8);
  const push = prog(frame, 1.2, 5.5, inOut);
  // both.mp4 is 1280 x 704: the patient's view on the left, the front view on the right, on one clock
  const Wd = 1440, Hd = 792;
  return (
    <Backdrop level={0.7} exposure={0.7} blur={8} dim={0.46} view={{ cx: 960, from: 1.12, to: 1.17 }}>
      <Line text="The same moment, from the front." from={0.2} x={240} y={34} w={1440} size={66} />
      <Feather x={240} y={140} w={Wd} h={Hd} at={0.15} dur={1.2} edge={0.07}>
        {/* the recording has its own captions along the top: scaled up from the bottom edge, they fall outside the frame */}
        <div style={{ position: "absolute", inset: 0, transform: `scale(${lerp(1.1, 1.135, push)})`, transformOrigin: "50% 100%" }}>
          <OffthreadVideo src={staticFile("both.mp4")} trimBefore={Math.round(15.4 * 30)} playbackRate={1.25} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      </Feather>
      <Ink><Hairline d={`M960 ${140 + 40} V${140 + Hd - 40}`} at={0.7} dur={0.9} width={2.5} /></Ink>
      <Tag at={0.9} x={300} y={140 + Hd - 70}>Lens Studio Preview · the glasses' view</Tag>
      <Tag at={1.2} x={1000} y={140 + Hd - 70}>Front view · the Preview's stand-in avatar</Tag>
    </Backdrop>
  );
};
