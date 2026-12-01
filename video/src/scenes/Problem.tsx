// What neglect looks like at home: half a plate, half a page. And what it costs: falls.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, inOut, prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Glass, Line, Text } from "../ui";

const Plate: React.FC<{ q: number }> = ({ q }) => (
  <svg viewBox="-260 -260 520 520" width={460} height={460}>
    <defs><clipPath id="pb-left"><rect x={-260} y={-260} width={260} height={520} /></clipPath></defs>
    <circle r={240} fill="#E9DCC8" /><circle r={186} fill="#F6EDE0" stroke="#D9C7AE" strokeWidth={3} />
    {[[-95, -40, 70, "#FBF6EE"], [-70, 85, 52, C.gold], [95, -60, 60, "#C9894E"], [90, 80, 58, C.terra], [-120, 30, 30, "#7C8B4A"], [130, 10, 28, "#7C8B4A"]].map(([x, y, r, f], i) => (
      <circle key={i} cx={x as number} cy={y as number} r={(r as number) * (i % 2 === 1 || (x as number) < 0 ? 1 : 1 - 0.75 * q)} fill={f as string} />
    ))}
    <rect x={-260} y={-260} width={260} height={520} fill="#120C08" opacity={0.86 * q} clipPath="url(#pb-left)" />
  </svg>
);
const Page: React.FC<{ q: number }> = ({ q }) => (
  <svg viewBox="0 0 440 560" width={362} height={460}>
    <rect width={440} height={560} rx={10} fill={C.paper} />
    {Array.from({ length: 13 }, (_, i) => (
      <g key={i}>
        <rect x={34} y={50 + i * 36} width={170 - (i * 23) % 50} height={11} rx={5} fill="#BBA990" />
        <rect x={224} y={50 + i * 36} width={182 - (i * 37) % 70} height={11} rx={5} fill="#7E6A55" />
        <rect x={224} y={46 + i * 36} width={(182 - (i * 37) % 70) * Math.max(0, Math.min(1, q * 16 - i))} height={19} rx={5} fill={C.gold} opacity={0.3} />
      </g>
    ))}
    <rect width={220} height={560} fill="#120C08" opacity={0.86 * q} />
  </svg>
);

export const Problem: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t1 = at(s, 1, "Half the plate"), t2 = at(s, 1, "Half the page");
  const q1 = prog(frame, t1, 1.0, inOut), q2 = prog(frame, t2, 1.4, inOut);
  return (
    <Backdrop side="R" quiet={1} exposure={1.0} dim={0.3} view={{ cx: 1200, from: 1.08, to: 1.13 }}>
      <Line text="Left spatial neglect" from={0.25} y={84} w={1100} size={104} />
      <Tag right={56} y={48} tone="gold" at={2.2}>Falls in rehab: 6.5 times as often with neglect · Chen et al., 2015</Tag>
      <Glass x={220} y={262} w={640} h={610} at={0.5}>
        <div style={{ position: "absolute", left: 90, top: 44 }}><Plate q={q1} /></div>
        <Text at={t1 + 0.4} x={0} y={526} w={640} align="center" size={36} color={C.cream}>Half the plate, left</Text>
      </Glass>
      <Glass x={1060} y={262} w={640} h={610} at={0.75}>
        <div style={{ position: "absolute", left: 139, top: 44 }}><Page q={q2} /></div>
        <Text at={t2 + 0.4} x={0} y={526} w={640} align="center" size={36} color={C.cream}>Half the page, unread</Text>
      </Glass>
    </Backdrop>
  );
};
