// What neglect looks like at home: half a plate, half a page.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, inOut, prog } from "../lib";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Line, Room, Text } from "../ui";

const Plate: React.FC<{ q: number }> = ({ q }) => (
  <svg viewBox="-260 -260 520 520" width={560} height={560}>
    <defs><clipPath id="pb-left"><rect x={-260} y={-260} width={260} height={520} /></clipPath></defs>
    <circle r={240} fill="#E9DCC8" /><circle r={186} fill="#F6EDE0" stroke="#D9C7AE" strokeWidth={3} />
    {[[-95, -40, 70, "#FBF6EE"], [-70, 85, 52, C.gold], [95, -60, 60, "#C9894E"], [90, 80, 58, C.terra], [-120, 30, 30, "#7C8B4A"], [130, 10, 28, "#7C8B4A"]].map(([x, y, r, f], i) => (
      <circle key={i} cx={x as number} cy={y as number} r={r as number} fill={f as string} />
    ))}
    <rect x={-260} y={-260} width={260} height={520} fill="#140E0A" opacity={0.88 * q} clipPath="url(#pb-left)" />
    <line x1={0} y1={-250} x2={0} y2={250} stroke={C.gold} strokeWidth={3} opacity={q} />
  </svg>
);
const Page: React.FC<{ q: number }> = ({ q }) => (
  <svg viewBox="0 0 440 560" width={440} height={560}>
    <rect width={440} height={560} rx={10} fill={C.paper} />
    {Array.from({ length: 13 }, (_, i) => (
      <g key={i}>
        <rect x={34} y={50 + i * 36} width={170 - (i * 23) % 50} height={11} rx={5} fill="#BBA990" />
        <rect x={224} y={50 + i * 36} width={182 - (i * 37) % 70} height={11} rx={5} fill="#7E6A55" />
      </g>
    ))}
    <rect width={220} height={560} fill="#140E0A" opacity={0.88 * q} />
    <line x1={220} y1={0} x2={220} y2={560} stroke={C.gold} strokeWidth={3} opacity={q} />
  </svg>
);

export const Problem: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const q1 = prog(frame, at(s, 1, "Half the plate"), 1.0, inOut);
  const q2 = prog(frame, at(s, 1, "Half the page"), 1.0, inOut);
  const a = prog(frame, 0.6, 0.7), b = prog(frame, 0.9, 0.7);
  return (
    <Room glowX={0.6}>
      <Line text="Left spatial neglect" from={0.3} y={90} w={1700} size={96} />
      <div style={{ position: "absolute", left: 250, top: 270, opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}><Plate q={q1} /></div>
      <div style={{ position: "absolute", left: 1150, top: 270, opacity: b, transform: `translateY(${(1 - b) * 30}px)` }}><Page q={q2} /></div>
      <Text at={at(s, 1, "Half the plate") + 0.4} x={250} y={850} w={560} align="center" size={34} color={C.cream}>Half the plate, left</Text>
      <Text at={at(s, 1, "Half the page") + 0.4} x={1090} y={850} w={560} align="center" size={34} color={C.cream}>Half the page, unread</Text>
    </Room>
  );
};
