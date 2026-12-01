// Why it has to be glasses: three reasons, each a small drawing that lights as it is said.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, LightIn, Line, Room } from "../ui";

const View: React.FC<{ p: number; t: number }> = ({ p, t }) => (
  <svg viewBox="0 0 300 220" width={300} height={220}>
    <path d={`M150 60 L${150 - 130 * p} 200 L${150 + 130 * p} 200 Z`} fill="rgba(232,163,61,.16)" />
    <circle cx={150} cy={48} r={30} fill={C.clay} stroke={C.muted} strokeWidth={4} />
    <rect x={118} y={40} width={64} height={16} rx={8} fill={C.gold} />
    <path d={`M${150 - 50} 200 Q150 ${200 - 18 * Math.sin(t)} ${150 + 50} 200`} stroke={C.line2} strokeWidth={4} fill="none" />
  </svg>
);
const World: React.FC<{ p: number; f: number }> = ({ p, f }) => (
  <svg viewBox="0 0 300 220" width={300} height={220}>
    <DiyaDefs />
    <path d="M30 190 L270 190 L230 120 L70 120 Z" fill="#5A3E2B" />
    {[[90, 160], [150, 150], [210, 160], [120, 135], [180, 135]].map(([x, y], i) => <Diya key={i} x={x} y={y} s={4} lit={Math.min(1, p * 1.6 - i * 0.12)} sway={Math.sin(f / 7 + i) * 3} />)}
  </svg>
);
const Free: React.FC<{ p: number; t: number }> = ({ p, t }) => (
  <svg viewBox="0 0 300 220" width={300} height={220}>
    {[-1, 1].map((k) => (
      <g key={k} transform={`translate(${150 + k * 62} ${130 - 10 * p}) scale(${k} 1) rotate(${-8 + 4 * Math.sin(t + k)})`}>
        <path d="M-26 60 L-30 0 Q-30 -10 -22 -10 Q-15 -10 -15 0 L-15 -40 Q-15 -50 -7 -50 Q1 -50 1 -40 L1 -46 Q1 -56 9 -56 Q17 -56 17 -46 L17 -38 Q17 -46 25 -46 Q33 -46 33 -36 L33 20 Q33 50 10 60 Z" fill={C.clay} stroke={C.muted} strokeWidth={4} strokeLinejoin="round" />
      </g>
    ))}
  </svg>
);

export const Glasses: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const cols = [
    { at: cue(s, 0) + 0.7, title: "It shares your view", note: "Where you look is the task" },
    { at: cue(s, 1), title: "It draws in your world", note: "Lamps on your own table" },
    { at: cue(s, 2), title: "It leaves your body free", note: "No controller, no screen to hold" },
  ];
  return (
    <LightIn>
      <Room glowX={0.5} glowY={0.55}>
        <Line text="Why glasses?" from={0.3} y={110} w={1680} size={96} align="center" x={120} />
        {cols.map((c, i) => {
          const p = prog(frame, c.at, 0.7);
          return (
            <div key={i} style={{ position: "absolute", left: 150 + i * 560, top: 300, width: 500, height: 520, borderRadius: 28, background: `rgba(243,233,220,${0.03 + 0.04 * p})`, border: `1.5px solid ${p > 0.5 ? "rgba(232,163,61,.45)" : C.line}`, opacity: 0.25 + 0.75 * p, transform: `translateY(${(1 - p) * 26}px)`, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 50 }}>
              {i === 0 ? <View p={p} t={t} /> : i === 1 ? <World p={p} f={frame} /> : <Free p={p} t={t} />}
              <div style={{ fontFamily: F.display, fontVariationSettings: '"SOFT" 100', fontSize: 46, color: C.cream, marginTop: 34, textAlign: "center", padding: "0 20px" }}>{c.title}</div>
              <div style={{ fontFamily: F.sans, fontSize: 28, color: C.muted, marginTop: 14 }}>{c.note}</div>
            </div>
          );
        })}
      </Room>
    </LightIn>
  );
};
