// The replay: a thread through the lamps in the order they were lit.
import React from "react";
import { useCurrentFrame } from "remotion";
import { prog } from "../lib";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Diya, DiyaDefs, Footage, Line, Room, Text } from "../ui";

// The order from the family site's example replay (a whole search, right side first).
const PTS: [number, number][] = [[620, 120], [560, 230], [700, 110], [660, 300], [520, 330], [600, 400], [330, 280], [250, 160], [170, 300], [120, 380], [210, 420], [380, 430]];

export const Replay: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const p = prog(frame, 1.2, 3.8, (x) => x);
  const n = p * (PTS.length - 1);
  const d = PTS.slice(0, Math.floor(n) + 1).map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") + (n % 1 > 0 && Math.floor(n) + 1 < PTS.length ? ` L${PTS[Math.floor(n)][0] + (PTS[Math.floor(n) + 1][0] - PTS[Math.floor(n)][0]) * (n % 1)} ${PTS[Math.floor(n)][1] + (PTS[Math.floor(n) + 1][1] - PTS[Math.floor(n)][1]) * (n % 1)}` : "");
  const card = prog(frame, 0.8, 0.7);
  return (
    <Room glowX={0.6}>
      <Footage from={28.6} speed={1} x={940} y={66} size={880} labelAt={0.2} />
      <Line text="See your own search." from={0.3} y={150} w={760} size={84} />
      <div style={{ position: "absolute", left: 120, top: 330, width: 760, height: 520, borderRadius: 24, background: C.night2, border: `1.5px solid ${C.line2}`, opacity: card, transform: `translateY(${(1 - card) * 24}px)` }}>
        <svg viewBox="0 0 760 520" width={760} height={520}>
          <DiyaDefs />
          <line x1={380} y1={40} x2={380} y2={480} stroke={C.line2} strokeWidth={2} strokeDasharray="8 8" />
          <path d={d} fill="none" stroke={C.gold} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round" />
          {PTS.map(([x, y], i) => <Diya key={i} x={x} y={y + 8} s={4.4} lit={n >= i ? 1 : 0} dim={n >= i ? 1 : 0.45} sway={Math.sin(frame / 7 + i) * 3} />)}
        </svg>
      </div>
      <Text at={2.4} x={140} y={860} w={720} size={24} color={C.dim}>The same thread the Lens draws over the real table, shown flat</Text>
    </Room>
  );
};
