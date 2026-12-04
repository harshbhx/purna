// What is hard on purpose, and what is easy on purpose, each shown, not just said.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, cue, inOut, lerp, prog } from "../lib";
import { Backdrop } from "../kit";
import { Magnifier } from "../marks";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Line, SHADOW, Text } from "../ui";
import { FRAME } from "./Task";

const Head: React.FC<{ at: number; x: number; y: number; color: string; children: React.ReactNode }> = ({ at, x, y, color, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: p, transform: `translateY(${(1 - p) * 14}px)`, textShadow: SHADOW }}>
      <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 40, color }}>{children}</div>
      <div style={{ height: 4, width: 120 * p, background: color, marginTop: 8, borderRadius: 2 }} />
    </div>
  );
};

/** The glasses' narrow window over a wide table: the left lamps are outside it until the head turns. */
const Window: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  const turn = prog(frame, at + 1.6, 1.6, inOut);
  if (p <= 0) return null;
  const lamps = [[40, 60], [95, 120], [150, 50], [205, 110], [300, 70], [360, 130], [420, 55], [470, 115]];
  const wx = lerp(250, 30, turn);   // the window slides left as the head turns
  return (
    <svg width={700} height={288} viewBox="0 0 560 230" style={{ position: "absolute", left: x, top: y, opacity: p, overflow: "visible" }}>
      <rect x={6} y={20} width={540} height={160} rx={10} fill="none" stroke={C.dim} strokeWidth={2} strokeDasharray="6 8" />
      <text x={12} y={210} fill={C.muted} fontFamily="Atkinson Hyperlegible Next" fontSize={20}>the table</text>
      {lamps.map(([lx, ly], i) => {
        const inside = lx + 20 > wx && lx - 20 < wx + 270;
        return <ellipse key={i} cx={lx + 20} cy={ly + 20} rx={18} ry={11} fill={inside ? C.terra : "rgba(229,138,98,.18)"} />;
      })}
      <rect x={wx} y={8} width={270} height={184} rx={14} fill="rgba(232,163,61,.10)" stroke={C.gold} strokeWidth={4} />
      <text x={wx + 135} y={2} textAnchor="middle" fill={C.gold} fontFamily="Atkinson Hyperlegible Next" fontWeight={700} fontSize={22}>what the glasses draw</text>
      <path d="M 300 222 Q 200 252 100 222" fill="none" stroke={C.cream} strokeWidth={3} strokeLinecap="round" opacity={turn > 0 ? 1 : 0}
        strokeDasharray="260" strokeDashoffset={260 * (1 - turn)} />
      <path d="M 112 212 L 98 222 L 112 232" fill="none" stroke={C.cream} strokeWidth={3} strokeLinecap="round" opacity={turn > 0.9 ? 1 : 0} />
    </svg>
  );
};

const Icon: React.FC<{ at: number; x: number; y: number; kind: "words" | "bell" }> = ({ at, x, y, kind }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.5);
  return (
    <svg width={92} height={92} viewBox="-46 -46 92 92" style={{ position: "absolute", left: x, top: y, opacity: p }}>
      <circle r={42} fill="rgba(232,163,61,.12)" stroke={C.gold} strokeWidth={3} />
      {kind === "words" ? (
        <>
          <text y={11} textAnchor="middle" fill={C.cream} fontFamily="Fraunces" fontSize={34}>Aa</text>
          <line x1={-26} y1={24} x2={26} y2={-24} stroke={C.gold} strokeWidth={5} strokeLinecap="round" />
        </>
      ) : (
        <g>
          <path d="M-17 10 Q-17 -17 0 -21 Q17 -17 17 10 L22 15 L-22 15 Z" fill={C.gold} />
          <circle cy={21} r={5} fill={C.flame} />
        </g>
      )}
    </svg>
  );
};

export const Why: React.FC<{ s: SceneScript }> = ({ s }) => {
  const t1 = cue(s, 1), t2 = cue(s, 2), t3 = cue(s, 3);
  const L = 150, R = 1060;
  return (
    <Backdrop level={0.55} exposure={0.65} blur={9} dim={0.55} view={{ cx: 960, from: 1.12, to: 1.16 }}>
      <Line text="Hard on purpose. Easy on purpose." from={0.25} x={L} y={70} w={1600} size={70} />
      <Head at={cue(s, 0) + 0.3} x={L} y={210} color={C.terra}>Hard on purpose</Head>
      {/* 1. one colour for whole and broken */}
      <Magnifier at={t1} src="img/lens-frame.png" srcW={960} srcH={960} sx={570} sy={457} zoom={2.3} x={L} y={300} size={190} color={C.gold} />
      <Magnifier at={t1 + 0.35} src="img/lens-frame.png" srcW={960} srcH={960} sx={FRAME.broken[0] - 10} sy={FRAME.broken[1]} zoom={2.3} x={L + 220} y={300} size={190} color={C.terra} />
      <Text at={t1 + 0.2} x={L} y={500} w={190} size={24} color={C.cream} align="center">whole</Text>
      <Text at={t1 + 0.5} x={L + 220} y={500} w={190} size={24} color={C.cream} align="center">broken</Text>
      <Text at={t1 + 0.6} x={L + 450} y={316} w={420} size={30} color={C.cream}>The same clay colour, so finding them takes attention to each side, not spotting a colour.</Text>
      {/* 2. the narrow window */}
      <Window at={t2} x={L} y={580} />
      <Text at={t2 + 0.4} x={L + 740} y={660} w={330} size={30} color={C.cream}>The left needs a real head turn, and the glasses measure it.</Text>
      {/* the easy side */}
      <Head at={t3} x={R + 120} y={210} color={C.gold}>Easy on purpose</Head>
      <Icon at={t3 + 0.3} x={R + 120} y={310} kind="words" />
      <Text at={t3 + 0.35} x={R + 240} y={318} w={560} size={32} color={C.cream}>No words to read, so aphasia doesn't get in the way.</Text>
      <Icon at={at(s, 3, "a bell")} x={R + 120} y={460} kind="bell" />
      <Text at={at(s, 3, "a bell") + 0.05} x={R + 240} y={468} w={560} size={32} color={C.cream}>Stuck? A bell and a light point to the side, never to the answer.</Text>
    </Backdrop>
  );
};
