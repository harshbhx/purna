// Paper to glasses: the rings leave the sheet as points of light and settle on the table as clay lamps.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp01, inOut, lerp, prog } from "../lib";
import { quadPoint, Tag } from "../kit";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import type { Look } from "../stage/gl";
import { PLATES } from "../stage/plates";
import { FPS } from "../theme";
import { Line } from "../ui";
import { Crosses, PAPER_VIEW, sheetMarks } from "./Paper";

/** When the k-th point of light lands (seconds): the sound for it uses the same numbers (scripts/score.py). */
export const landAt = (k: number, n: number) => 2.3 + (k / n) * 1.5;

export const Lift: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const paper = PLATES.paper, hero = PLATES.hero;
  const swap = prog(frame, 1.3, 1.1, inOut);
  // where each point of light ends: every lamp on the table, whole or chipped, left to right
  const ends = [...hero.lamps.map((l) => ({ x: l.x, y: l.y - l.h * 0.2, whole: true, pass: l.pass })), ...hero.chipped.map((c) => ({ x: c.x, y: c.y - 8, whole: false, pass: "" }))].sort((a, b) => a.x - b.x);
  const n = ends.length;
  const { all } = sheetMarks();
  const sorted = [...all].sort((a, b) => a.u - b.u);
  const picks = ends.map((_, k) => sorted[Math.min(sorted.length - 1, Math.round(((k + 0.5) / n) * sorted.length))]);
  const pz = PAPER_VIEW.to + 0.02 * t;
  const paperLook: Look = { w: { room: lerp(0.36, 0.13, prog(frame, 0.2, 1.4)), moon: lerp(0.45, 0.5, prog(frame, 0.2, 1.4)) }, exposure: 1.2, zoom: pz, cx: PAPER_VIEW.cx, cy: PAPER_VIEW.cy, quiet: { edge: 880, soft: 70, amount: 0.75 * (1 - prog(frame, 0.15, 0.9, inOut)) }, time: t };
  const w: Record<string, number> = { moon: 0.95, room: 0.16, bokeh: 0.6 * swap };
  ends.forEach((e, k) => { if (e.whole) { const x = t - landAt(k, n); w[e.pass] = x <= 0 ? 0 : 0.07 + 0.55 * Math.exp(-x * 3.2); } });
  const hz = 1.02 + 0.035 * (t / 6);
  const heroLook: Look = { w, exposure: 1.9, zoom: hz, cx: 960, cy: 480, drift: [10 - 20 * (t / 6), 0], time: t };
  const where = (k: number, at: number): [number, number, number] => {
    const m = picks[k];
    const [sx, sy] = quadPoint(paper.paper!.corners, m.u, m.v);
    const t0 = 1.3 + k * 0.02, fly = inOut(clamp01((at - t0) / (landAt(k, n) - t0)));
    const up = prog(at * FPS, 0.35 + k * 0.035, 0.9);
    const x0 = PAPER_VIEW.cx + (sx - PAPER_VIEW.cx) * pz, y0 = PAPER_VIEW.cy + (sy - PAPER_VIEW.cy) * pz - 50 * up;
    const x1 = 960 + (ends[k].x - 960) * hz, y1 = 480 + (ends[k].y - 480) * hz;
    return [lerp(x0, x1, fly), lerp(y0, y1, fly) - 170 * Math.sin(Math.PI * fly) * (0.6 + 0.4 * ((k * 7) % 5) / 4), fly];
  };
  return (
    <AbsoluteFill>
      {/* the scene before ends on the crossed-out sheet: the marks are still there at the cut, then they let go */}
      <Stage plate="paper" look={paperLook}><Crosses done={99} opacity={1 - prog(frame, 0.1, 0.7, inOut)} /></Stage>
      <AbsoluteFill style={{ opacity: swap }}><Stage plate="hero" look={heroLook} /></AbsoluteFill>
      {picks.map((_, k) => {
        const up = prog(frame, 0.35 + k * 0.035, 0.9);
        const o = clamp01(up * 2) * (1 - prog(frame, landAt(k, n), 0.45));
        if (o < 0.01) return null;
        const col = ends[k].whole ? "255,214,150" : "217,119,87";
        return [0.09, 0.06, 0.03, 0].map((lag, j) => {
          const [x, y, fly] = where(k, t - lag);
          const r = lerp(8, 12, fly) * (lag ? 1 - lag * 5 : 1);
          return <div key={`${k}-${j}`} style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: r, background: `rgb(${col})`, opacity: o * (lag ? 0.28 - lag * 2 : 1), boxShadow: lag ? undefined : `0 0 ${r * 2.4}px ${r * 0.9}px rgba(${col},${ends[k].whole ? 0.6 : 0.35})` }} />;
        });
      })}
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(5,3,2,.92) 3%, transparent 15%)" }} />
      <Line text="From paper, to your own table." from={0.3} y={84} w={1500} size={88} />
      <Tag right={56} y={48} at={-1}>3D illustration</Tag>
    </AbsoluteFill>
  );
};
