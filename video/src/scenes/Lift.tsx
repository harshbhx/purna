// Paper to glasses: the sheet lies down into a table and its rings become clay lamps.
import React from "react";
import { useCurrentFrame } from "remotion";
import { inOut, lerp, prog } from "../lib";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Diya, DiyaDefs, Line, Room } from "../ui";
import { Sheet } from "./Paper";

const LAMPS = Array.from({ length: 24 }, (_, i) => {
  const c = i % 8, r = Math.floor(i / 8);
  return { x: 130 + c * 92 + (r % 2) * 40, y: 110 + r * 185, chip: (i * 5) % 2 === 1 ? ((i % 4) < 2 ? "L" : "R") : null } as { x: number; y: number; chip: "L" | "R" | null };
});

export const Lift: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const lie = prog(frame, 0.4, 1.6, inOut);
  const swap = prog(frame, 1.6, 1.0);
  const t = frame / 30;
  return (
    <Room glowX={0.5} glowY={0.6}>
      <Line text="From paper, to your own table." from={0.3} y={70} w={1700} size={80} />
      <div style={{ position: "absolute", left: 510, top: 250, width: 900, height: 600, perspective: 1600 }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 100%", transform: `rotateX(${lerp(0, 58, lie)}deg) scale(${lerp(1, 1.12, lie)})` }}>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - swap }}><Sheet marks={0} /></div>
        </div>
      </div>
      {/* the table in perspective, drawn upright so the lamps keep their shape */}
      <svg viewBox="0 0 1920 1080" width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: swap }}>
        <DiyaDefs />
        <defs><radialGradient id="lift-wood" cx="50%" cy="70%" r="70%"><stop offset="0" stopColor="#6B4A33" /><stop offset="1" stopColor="#3A271B" /></radialGradient></defs>
        <path d={`M${960 - 560} 880 L${960 + 560} 880 L${960 + 380} 470 L${960 - 380} 470 Z`} fill="url(#lift-wood)" />
        <path d={`M${960 - 560} 880 L${960 + 560} 880 L${960 + 560} 900 L${960 - 560} 900 Z`} fill="#2A1C13" />
        {LAMPS.map((l, i) => {
          const d = (600 - l.y) / 600, k = 1 - d * 0.36;
          const x = 960 + (l.x - 450) * k * 1.2, y = 840 - d * 330;
          const litAt = 2.3 + (1 - l.x / 900) * 1.4 + (i % 3) * 0.08; // the right side lights first
          const lit = l.chip ? 0 : prog(frame, litAt, 0.5);
          return <Diya key={i} x={x} y={y} s={9 * k * lerp(0.5, 1, swap)} chip={l.chip} lit={lit} sway={Math.sin(t * 3 + i) * 3} />;
        })}
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, top: 930, height: 4, background: `linear-gradient(90deg, transparent, ${C.gold}, transparent)`, opacity: 0.3 * swap }} />
    </Room>
  );
};
