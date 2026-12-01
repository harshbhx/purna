// Every reply became a merged change. The cards come from src/research.json; the ones the narration names
// light as they are said, and the rest light together as the count is spoken.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, cue, prog } from "../lib";
import { Backdrop } from "../kit";
import { RESEARCH, TOKENS } from "../research";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Count, GLASS, Line, SHADOW, soft } from "../ui";

/** A list as a sentence: "A, B and C". */
export const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1]);
/** When each change's card lights (seconds into the scene). The sound for it uses the same numbers (scripts/score.py). */
export const changeTimes = (s: SceneScript) => {
  const said = s.vo[1] ?? "", l2 = cue(s, 2), n = RESEARCH.changes.length;
  let late = 0;
  return RESEARCH.changes.map((c) => {
    const key = c.text.slice(0, 13);
    return said.includes(key) ? at(s, 1, key) + 0.1 : l2 + 0.05 + (late++ / Math.max(1, n)) * 0.9;
  });
};

export const Changed: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const cards = RESEARCH.changes, n = cards.length;
  const cols = n <= 4 ? Math.max(1, n) : n <= 6 ? 3 : n <= 8 ? 4 : n <= 10 ? 5 : n <= 12 ? 4 : n <= 15 ? 5 : 6, rows = Math.ceil(n / cols);
  const gap = 20, cw = (1680 - gap * (cols - 1)) / cols, ch = Math.min(236, (500 - gap * (rows - 1)) / rows);
  const fs = Math.max(21, Math.min(34, cw / 11, ch / 5.2));
  const enter = 0.8, lit = changeTimes(s), l2 = cue(s, 2);   // the cards arrive, unlit, under the first line
  const bottom = 226 + rows * ch + (rows - 1) * gap;
  const p3 = prog(frame, l2 - 0.1, 0.6);
  return (
    <Backdrop level={0.5} exposure={0.7} blur={8} dim={0.58} view={{ cx: 500, cy: 300, from: 1.12, to: 1.18, drift: -14 }}>
      <Line text="Every reply became a change." from={0.2} y={78} w={1700} size={84} />
      <div style={{ position: "absolute", left: 120, top: 226, width: 1680, display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap }}>
        {cards.map((c, i) => {
          const a = prog(frame, enter + (i / n) * 0.9, 0.5), on = prog(frame, lit[i], 0.45);
          return (
            <div key={c.pr + c.text} style={{ height: ch, borderRadius: 22, padding: `${ch * 0.12}px ${cw * 0.075}px`, ...GLASS, borderColor: on > 0.4 ? "rgba(232,163,61,.62)" : "rgba(243,233,220,.11)", boxShadow: on > 0 ? `0 0 ${46 * on}px rgba(232,163,61,${0.16 * on}), 0 18px 50px rgba(0,0,0,.35)` : "0 18px 50px rgba(0,0,0,.35)", opacity: a * (0.58 + 0.42 * on), transform: `translateY(${(1 - a) * 20}px)`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <span style={{ fontFamily: F.sans, fontSize: fs, color: C.cream, lineHeight: 1.22 }}>{c.text}</span>
              <span style={{ fontFamily: "ui-monospace, monospace", fontSize: Math.max(18, fs * 0.72), color: C.gold, opacity: 0.45 + 0.55 * on }}>merged · #{c.pr}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 124, top: bottom + 46, display: "flex", alignItems: "baseline", gap: 24, ...soft, fontSize: 80, lineHeight: 1, color: C.cream, opacity: p3, transform: `translateY(${(1 - p3) * 20}px)`, textShadow: SHADOW }}>
        <span style={{ color: C.gold, fontVariantNumeric: "tabular-nums" }}><Count at={l2 - 0.1} to={TOKENS.repliers} dur={0.7} /></span>
        <span>replies</span>
        <svg width={96} height={44} viewBox="0 0 96 44" style={{ alignSelf: "center", margin: "0 6px" }}><path d="M4 22 H84 M66 6 L86 22 L66 38" fill="none" stroke={C.gold} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span style={{ color: C.gold, fontVariantNumeric: "tabular-nums" }}><Count at={l2 + 0.75} to={TOKENS.changes} dur={0.7} /></span>
        <span>merged pull requests</span>
      </div>
    </Backdrop>
  );
};
