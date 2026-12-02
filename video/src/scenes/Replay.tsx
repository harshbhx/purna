// The replay: a thread through the lamps in the order they were lit.
import React from "react";
import { useCurrentFrame } from "remotion";
import { prog } from "../lib";
import { Backdrop } from "../kit";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Leave } from "../motion";
import { Diya, DiyaDefs, Footage, Line, Text } from "../ui";

// The order from the family site's example replay (a whole search, right side first).
const PTS: [number, number][] = [[620, 120], [560, 230], [700, 110], [660, 300], [520, 330], [600, 400], [330, 280], [250, 160], [170, 300], [120, 380], [210, 420], [380, 430]];

export const Replay: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const p = prog(frame, 1.2, 3.8, (x) => x);
  const n = p * (PTS.length - 1), k = Math.floor(n);
  const d = PTS.slice(0, k + 1).map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + (n % 1 > 0 && k + 1 < PTS.length ? ` L${PTS[k][0] + (PTS[k + 1][0] - PTS[k][0]) * (n % 1)} ${PTS[k][1] + (PTS[k + 1][1] - PTS[k][1]) * (n % 1)}` : "");
  return (
    <Backdrop level={0.7} exposure={0.75} blur={7} dim={0.42} view={{ cx: 500, from: 1.1, to: 1.16, drift: 16 }}>
      <Footage from={28.6} speed={1} x={980} y={70} size={860} labelAt={0.6} at={0.1} origin={[0.3, 0.5]} label="Lens Studio Preview · the real Lens" />
      <Line text="See your own search." from={0.3} y={92} w={840} size={76} />
      <Leave><div style={{ position: "absolute", left: 120, top: 226, width: 800, height: 540, opacity: prog(frame, 0.7, 0.6) }}>
        <svg viewBox="-20 -10 800 540" width={800} height={540}>
          <DiyaDefs />
          <line x1={380} y1={40} x2={380} y2={480} stroke="rgba(243,233,220,.22)" strokeWidth={2} strokeDasharray="8 8" />
          <path d={d} fill="none" stroke={C.gold} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 8px rgba(232,163,61,.7))" }} />
          {PTS.map(([x, y], i) => <Diya key={i} x={x} y={y + 8} s={4.4} lit={n >= i ? 1 : 0} dim={n >= i ? 1 : 0.5} sway={Math.sin(frame / 7 + i) * 3} />)}
        </svg>
      </div></Leave>
      <Text at={2.4} x={124} y={790} w={800} size={26} color={C.muted}>The same thread the Lens draws over the table, shown flat. An example search: the left side came last.</Text>
    </Backdrop>
  );
};
