// The task, read off a real frame of the Lens: circles say what each thing is, for a viewer who knows nothing.
// The still is public/img/lens-frame.png, 960 x 960, taken at 6.0 s of public/lens.mp4 (Lens Studio Preview).
import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { at, cue, inOut, lerp, prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import { Magnifier, Mark } from "../marks";
import { Feather } from "../motion";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Line, Text } from "../ui";

// the part of the frame we show: x 40..960, y 280..960 of the still, scaled by K, placed at (X0, Y0)
const SX = 40, SY = 280, K = 1.3, X0 = 60, Y0 = 52;
const px = (x: number) => X0 + (x - SX) * K;
const py = (y: number) => Y0 + (y - SY) * K;
export const FRAME = { lit: [680, 520], broken: [600, 613], chip: [588, 612], hand: [560, 880] } as const;

export const Task: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const W = (960 - SX) * K, H = (960 - SY) * K;
  const push = lerp(1, 1.025, prog(frame, 0.4, 9, inOut));
  const tLit = at(s, 1, "This one"), tHand = at(s, 1, "pinch"), tBroken = at(s, 2, "broken"), tSee = at(s, 2, "See");
  return (
    <Backdrop level={0.6} exposure={0.7} blur={8} dim={0.5} view={{ cx: 960, from: 1.1, to: 1.14 }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: `${X0 + W / 2}px ${Y0 + H / 2}px` }}>
        <Feather x={X0} y={Y0} w={W} h={H} at={0.1} edge={0.04}>
          <Img src={staticFile("img/lens-frame.png")} style={{ position: "absolute", left: -SX * K, top: -SY * K, width: 960 * K, height: 960 * K, maxWidth: "none" }} />
        </Feather>
        <Mark at={tLit} x={px(FRAME.lit[0])} y={py(FRAME.lit[1]) - 8} rx={66} ry={58} color={C.gold}
          title="Whole, so it's lit" note="a pinch lit it" side="r" gap={X0 + W + 40 - px(FRAME.lit[0]) - 66} w={520} />
        <Mark at={tBroken} x={px(FRAME.broken[0])} y={py(FRAME.broken[1])} rx={74} ry={56} color={C.terra}
          title="Broken: leave it" note="a piece of its rim is missing" side="r" gap={X0 + W + 40 - px(FRAME.broken[0]) - 74} w={520} />
        <Mark at={tHand} x={px(FRAME.hand[0])} y={py(FRAME.hand[1])} rx={120} ry={70} color={C.cream}
          title="Your own hand" note="a pinch lights a lamp" side="l" gap={50} w={300} />
      </div>
      <Magnifier at={tSee} src="img/lens-frame.png" srcW={960} srcH={960} sx={FRAME.chip[0]} sy={FRAME.chip[1]} zoom={3}
        x={1370} y={600} size={330} color={C.terra} from={[px(FRAME.chip[0]), py(FRAME.chip[1])]} />
      <Text at={tSee + 0.3} x={1330} y={942} w={420} size={24} color={C.muted} align="center">the broken lamp, 3× closer</Text>
      <Line text="Through the glasses." from={0.3} x={1330} y={70} w={580} size={52} />
      <Text at={cue(s, 0) + 0.8} x={1334} y={146} w={540} size={30} color={C.cream}>Clay lamps on the person's own table, 65 cm away.</Text>
      <Tag at={0.6} x={X0 + 40} y={Y0 + 18}>Lens Studio Preview · a still from the real Lens</Tag>
    </Backdrop>
  );
};
