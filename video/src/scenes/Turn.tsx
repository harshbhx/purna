// The same moment from two sides: what the glasses draw, and the head turning, seen from the front.
import React from "react";
import { OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { at, inOut, lerp, prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import { Feather, Hairline, Ink } from "../motion";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Line } from "../ui";
import { Mark } from "../marks";

export const Turn: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, 0.2, 0.8);
  const push = prog(frame, 1.2, 5.5, inOut);
  // both.mp4 is 1280 x 704: the patient's view on the left, the front view on the right, on one clock
  const Wd = 1440, Hd = 792;
  return (
    <Backdrop level={0.7} exposure={0.7} blur={8} dim={0.46} view={{ cx: 960, from: 1.12, to: 1.17 }}>
      <Line text="The same moment, from across the table." from={0.2} x={240} y={34} w={1440} size={66} />
      <Feather x={240} y={140} w={Wd} h={Hd} at={0.15} dur={1.2} edge={0.07}>
        {/* the recording has its own captions along the top: scaled up from the bottom edge, they fall outside the frame */}
        <div style={{ position: "absolute", inset: 0, transform: `scale(${lerp(1.1, 1.135, push)})`, transformOrigin: "50% 100%" }}>
          <OffthreadVideo src={staticFile("both.mp4")} trimBefore={Math.round(15.4 * 30)} playbackRate={1.25} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        </div>
      </Feather>
      <Ink><Hairline d={`M960 ${140 + 40} V${140 + Hd - 40}`} at={0.7} dur={0.9} width={2.5} /></Ink>
      <Tag at={0.9} x={300} y={140 + Hd - 70}>What the person sees, through the glasses</Tag>
      <Tag at={1.2} x={1000} y={140 + Hd - 70}>Across the table, facing them · Lens Studio Preview</Tag>
      {/* positions in the 1920 frame, read off the render: the avatar's head, and the lamps between us and them */}
      <Mark at={at(s, 0, "avatar")} x={1352} y={318} rx={100} ry={118} color={C.gold}
        title="The person" note="a stand-in avatar; watch the head turn to their left" side="r" gap={60} w={300} />
      <Mark at={at(s, 0, "head turn")} x={1350} y={752} rx={185} ry={96} color={C.terra}
        title="The lamps" note="on the table, between us and them" side="r" gap={30} w={240} />
    </Backdrop>
  );
};
