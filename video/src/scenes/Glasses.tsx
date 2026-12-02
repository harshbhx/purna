// Why it has to be glasses: three reasons, each a small drawing that lights as it is said.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import { Backdrop } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Hairline, Ink, Leave } from "../motion";
import { Diya, DiyaDefs, HALO, Line, soft } from "../ui";

const View: React.FC<{ p: number; t: number }> = ({ p, t }) => (
  <svg viewBox="0 0 300 220" width={300} height={220}>
    <defs><linearGradient id="gl-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.gold} stopOpacity=".5" /><stop offset="1" stopColor={C.gold} stopOpacity="0" /></linearGradient></defs>
    <path d={`M96 66 L${150 - 132 * p} 208 L${150 + 132 * p} 208 L204 66 Z`} fill="url(#gl-cone)" opacity={0.75} />
    {/* the glasses, seen from the wearer's side */}
    <g fill="rgba(20,14,10,.85)" stroke={C.cream} strokeWidth={5} strokeLinejoin="round">
      <rect x={78} y={34} width={64} height={42} rx={15} /><rect x={158} y={34} width={64} height={42} rx={15} />
    </g>
    <path d="M142 50 Q150 42 158 50 M78 46 L52 38 M222 46 L248 38" fill="none" stroke={C.cream} strokeWidth={5} strokeLinecap="round" />
    <DiyaDefs />
    <Diya x={150} y={168} s={4.6} lit={Math.max(0, p * 1.4 - 0.4)} sway={Math.sin(t * 3) * 3} />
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
        <path d="M-26 60 L-30 0 Q-30 -10 -22 -10 Q-15 -10 -15 0 L-15 -40 Q-15 -50 -7 -50 Q1 -50 1 -40 L1 -46 Q1 -56 9 -56 Q17 -56 17 -46 L17 -38 Q17 -46 25 -46 Q33 -46 33 -36 L33 20 Q33 50 10 60 Z" fill="#3A2A1E" stroke={C.muted} strokeWidth={4} strokeLinejoin="round" />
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
    <Backdrop level={0.85} exposure={0.85} blur={5} dim={0.34} view={{ cx: 960, cy: 400, from: 1.06, to: 1.12 }}>
      <Line text="Why glasses?" from={0.3} y={100} w={1680} size={104} align="center" x={120} />
      <Leave>
      <Ink>{[1, 2].map((i) => <Hairline key={i} d={`M${120 + i * 560} 330 V800`} at={cols[i].at - 0.2} dur={0.8} width={1.2} opacity={0.4} />)}</Ink>
      {cols.map((c, i) => {
        const p = prog(frame, c.at, 0.7);
        return (
          <div key={i} style={{ position: "absolute", left: 150 + i * 560, top: 300, width: 500, height: 540, opacity: p, transform: `translateY(${(1 - p) * 26}px)`, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 40, textShadow: HALO, background: `radial-gradient(46% 34% at 50% 30%, rgba(232,163,61,${0.16 * p}), transparent)` }}>
            <div style={{ transform: "scale(1.22)", transformOrigin: "50% 0", marginBottom: 46 }}>
            {i === 0 ? <View p={p} t={t} /> : i === 1 ? <World p={p} f={frame} /> : <Free p={p} t={t} />}</div>
            <div style={{ ...soft, fontWeight: 500, fontSize: 48, color: C.cream, marginTop: 34, textAlign: "center", padding: "0 20px" }}>{c.title}</div>
            <div style={{ fontFamily: F.sans, fontSize: 29, color: C.muted, marginTop: 14 }}>{c.note}</div>
          </div>
        );
      })}
      </Leave>
    </Backdrop>
  );
};
