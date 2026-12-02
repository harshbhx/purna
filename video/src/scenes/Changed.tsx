// Every reply became a merged change: one thread of light along the table, a lamp for each change on it.
// Everything comes from src/research.json, so a new change is a new lamp on the thread; past about a dozen
// the thread runs longer than the screen and the camera travels along it.
import React from "react";
import { useCurrentFrame } from "remotion";
import { leaving, useExit } from "../clock";
import { at, cue, inOut, prog } from "../lib";
import { Backdrop } from "../kit";
import { Hairline, Ink, LampMark } from "../motion";
import { RESEARCH, TOKENS } from "../research";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Count, HALO, Line, soft } from "../ui";

/** A list as a sentence: "A, B and C". */
export const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
/** When each change's lamp lights (seconds into the scene). The sound for it uses the same numbers (scripts/score.py). */
export const changeTimes = (s: SceneScript) => {
  const said = s.vo[1] ?? "", l2 = cue(s, 2), n = RESEARCH.changes.length;
  let late = 0;
  return RESEARCH.changes.map((c) => {
    const key = c.text.slice(0, 13);
    return said.includes(key) ? at(s, 1, key) + 0.1 : l2 + 0.05 + (late++ / Math.max(1, n)) * 0.9;
  });
};

const Y = 548;   // the thread

const Change: React.FC<{ x: number; up: boolean; w: number; text: string; pr: number; arrive: number; lit: number; i: number }> = ({ x, up, w, text, pr, arrive, lit, i }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, arrive, 0.6), on = prog(frame, lit, 0.5), o = useExit(1 + (i % 4));
  const rise = (1 - a) * (up ? 30 : -30);
  return (
    <div style={{ position: "absolute", left: x - w / 2, width: w, ...(up ? { bottom: 1080 - Y + 48 } : { top: Y + 48 }), display: "flex", flexDirection: up ? "column" : "column-reverse", alignItems: "center", textAlign: "center", gap: 8, opacity: a * (0.42 + 0.58 * on), transform: `translateY(${rise}px)`, textShadow: HALO, ...leaving(o) }}>
      <span style={{ ...soft, fontSize: 26, color: on > 0.5 ? C.gold : C.muted, fontVariantNumeric: "tabular-nums" }}>#{pr}</span>
      <span style={{ fontFamily: F.sans, fontSize: 27, lineHeight: 1.24, color: C.cream }}>{text}</span>
    </div>
  );
};

export const Changed: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const cards = RESEARCH.changes, n = cards.length;
  const sp = n <= 12 ? 1640 / Math.max(1, n) : 170;              // room for each change along the thread
  const len = sp * n, travel = Math.max(0, len - 1640);
  const pan = travel * prog(frame, 1.0, Math.max(2, cue(s, 2) + 1.2), inOut);
  const x0 = 140 - pan;
  const lit = changeTimes(s), l2 = cue(s, 2);
  const draw0 = 0.6, drawDur = Math.min(2.2, cue(s, 1) + 0.6);
  const reach = (i: number) => draw0 + drawDur * ((i + 0.5) / n);   // when the thread reaches a change
  const p3 = prog(frame, l2 - 0.1, 0.6), o3 = useExit(2);
  const ox = (i: number) => x0 + sp * (i + 0.5);
  return (
    <Backdrop level={0.5} exposure={0.7} blur={8} dim={0.58} view={{ cx: 500, cy: 300, from: 1.12, to: 1.18, drift: -14 }}>
      <Line text="Their feedback became changes." from={0.2} y={78} w={1700} size={84} />
      <Ink>
        <Hairline d={`M${x0 - 60} ${Y} H${x0 + len + 60}`} at={draw0} dur={drawDur + 0.3} width={2} opacity={0.75} />
        {cards.map((c, i) => {
          const up = i % 2 === 0, x = ox(i);
          return (
            <g key={c.pr + c.text}>
              <Hairline d={up ? `M${x} ${Y - 18} V${Y - 40}` : `M${x} ${Y + 18} V${Y + 40}`} at={reach(i)} dur={0.3} width={1.5} opacity={0.6} />
              <circle cx={x} cy={Y} r={4.5} fill={C.gold} opacity={prog(frame, reach(i), 0.25) * (1 - prog(frame, lit[i] - 0.2, 0.3))} />
              <LampMark x={x} y={Y + 6} at={lit[i]} s={3.1} i={i} />
            </g>
          );
        })}
      </Ink>
      {cards.map((c, i) => <Change key={c.pr + c.text} x={ox(i)} up={i % 2 === 0} w={sp * 2 - 34} text={c.text} pr={c.pr} arrive={reach(i)} lit={lit[i]} i={i} />)}
      <div style={{ position: "absolute", left: 0, width: 1920, top: 820, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 24, ...soft, fontSize: 66, lineHeight: 1, color: C.cream, opacity: p3, transform: `translateY(${(1 - p3) * 20}px)`, textShadow: HALO, ...leaving(o3) }}>
        <span style={{ color: C.gold, fontVariantNumeric: "tabular-nums" }}><Count at={l2 - 0.1} to={TOKENS.repliers} dur={0.7} /></span>
        <span>replies</span>
        <svg width={90} height={40} viewBox="0 0 96 44" style={{ alignSelf: "center", margin: "0 4px", overflow: "visible" }}>
          <path d="M4 22 H84 M66 6 L86 22 L66 38" fill="none" stroke={C.gold} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - prog(frame, l2 + 0.4, 0.5)} />
        </svg>
        <span style={{ color: C.gold, fontVariantNumeric: "tabular-nums" }}><Count at={l2 + 0.75} to={TOKENS.changes} dur={0.7} /></span>
        <span>merged pull requests</span>
      </div>
    </Backdrop>
  );
};
