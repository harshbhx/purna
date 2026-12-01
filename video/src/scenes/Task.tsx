// The Lens itself, as the Preview recorded it: light the whole lamps, leave the chipped ones.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import { Backdrop, PlateWindow } from "../kit";
import type { SceneScript } from "../script";
import { catchLight, lightUp } from "../stage/look";
import { PLATES } from "../stage/plates";
import { C, F, FPS } from "../theme";
import { Footage, Line, SHADOW, Text } from "../ui";

const Name: React.FC<{ at: number; x: number; title: string; note: string; color: string }> = ({ at, x, title, note, color }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  return (
    <div style={{ position: "absolute", left: x - 190, width: 380, bottom: 22, textAlign: "center", opacity: p, transform: `translateY(${(1 - p) * 12}px)`, textShadow: SHADOW }}>
      <div style={{ fontFamily: F.sans, fontSize: 31, fontWeight: 700, color }}>{title}</div>
      <div style={{ fontFamily: F.sans, fontSize: 26, color: C.cream }}>{note}</div>
    </div>
  );
};

export const Task: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const lit = 1.15;   // the whole lamp catches as the first words land
  const pair = lightUp(PLATES.pair, t, (i) => (i === 0 ? catchLight(t - lit) : 0.5), { w: { moon: 0.75, room: 0.1, bokeh: 0.55 }, exposure: 1.35 });
  const W = 800, H = 352, K = W / 1640;
  return (
    <Backdrop level={0.7} exposure={0.75} blur={7} dim={0.42} view={{ cx: 600, from: 1.1, to: 1.16 }}>
      <Footage from={0.8} speed={1.35} x={980} y={70} size={860} labelAt={0.4} label="Lens Studio Preview · the real Lens" />
      <Line text="Light the whole ones." from={0.35} y={92} w={840} size={76} />
      <PlateWindow plate="pair" look={pair} x={120} y={226} w={W} h={H} scale={K} px={960} py={520} at={0.55}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(8,5,3,.82), transparent 46%)" }} />
        <Name at={lit + 0.2} x={(500 - 960) * K + W / 2} title="Whole" note="a pinch lights it" color={C.gold} />
        <Name at={lit + 0.9} x={(1425 - 960) * K + W / 2} title="Chipped" note="leave it dark" color={C.terra} />
        <div style={{ position: "absolute", right: 14, top: 12, fontFamily: F.sans, fontSize: 19, color: C.muted, opacity: 0.85, textShadow: SHADOW }}>3D illustration</div>
      </PlateWindow>
      <Text at={cue(s, 1)} x={124} y={626} w={800} size={38} color={C.cream}>No words to read, so aphasia doesn't get in the way.</Text>
      <Text at={cue(s, 1) + 0.6} x={124} y={756} w={800} size={26} color={C.muted}>12 whole and 12 chipped lamps, placed 65 cm ahead</Text>
    </Backdrop>
  );
};
