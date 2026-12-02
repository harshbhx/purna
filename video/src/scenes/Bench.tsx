// The patient bench: three simulated searchers on the real engine, 200 layouts each (README, docs/img/bench.svg).
// Each measure is drawn as beams of light along the table, one colour per searcher, the value at the tip.
import React from "react";
import { useCurrentFrame } from "remotion";
import { leaving, useExit } from "../clock";
import { prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import { Hairline, Ink } from "../motion";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { HALO, Line, soft } from "../ui";

const WHO = [
  { name: "Healthy", color: C.blue },
  { name: "Left neglect", color: C.terra },
  { name: "Object neglect", color: C.gold },
];
const PANELS: { title: string; v: number[]; max: number; fmt: (x: number) => string }[] = [
  { title: "Left lamps found", v: [100, 64.8, 100], max: 100, fmt: (x) => `${x.toFixed(0)}%` },
  { title: "Hints per session", v: [0, 2.92, 0.01], max: 3.2, fmt: (x) => x.toFixed(1) },
  { title: "Chipped lamps lit, on the left", v: [0, 0, 5.63], max: 6, fmt: (x) => x.toFixed(1) },
  { title: "Head on the left half", v: [49.9, 4.4, 51.9], max: 100, fmt: (x) => `${x.toFixed(0)}%` },
];
const L = 560, GAP = 54;   // the longest beam, and the space between beams

const Panel: React.FC<{ k: number; x: number; y: number }> = ({ k, x, y }) => {
  const frame = useCurrentFrame();
  const pn = PANELS[k], t0 = 0.8 + k * 0.4;
  const head = prog(frame, t0, 0.6), o = useExit(1 + k);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 780, ...leaving(o) }}>
      <div style={{ ...soft, fontSize: 38, fontWeight: 520, color: C.cream, opacity: head, transform: `translateY(${(1 - head) * 14}px)`, textShadow: HALO }}>{pn.title}</div>
      {pn.v.map((v, i) => {
        const p = prog(frame, t0 + 0.25 + i * 0.12, 1.1);
        const len = (v / pn.max) * L * p, c = WHO[i].color, by = 74 + i * GAP;
        return (
          <div key={i} style={{ position: "absolute", left: 0, top: by, opacity: Math.min(1, p * 4) }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: Math.max(10, len), height: 12, borderRadius: 12, background: `linear-gradient(90deg, ${c}33, ${c})`, boxShadow: `0 0 18px ${c}66` }} />
            <div style={{ position: "absolute", left: Math.max(10, len) - 7, top: -1, width: 14, height: 14, borderRadius: 14, background: "#FFF3DC", boxShadow: `0 0 14px 3px ${c}` }} />
            <div style={{ position: "absolute", left: Math.max(10, len) + 22, top: -14, fontFamily: F.sans, fontSize: 30, fontWeight: 700, color: C.cream, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", textShadow: HALO }}>{pn.fmt(v * p)}</div>
          </div>
        );
      })}
    </div>
  );
};

export const Bench: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const lg = prog(frame, 0.7, 0.6), o = useExit(1);
  const spots: [number, number][] = [[150, 300], [1010, 300], [150, 610], [1010, 610]];
  return (
    <Backdrop level={0.7} exposure={0.7} blur={8} dim={0.55} view={{ cx: 1400, cy: 300, from: 1.1, to: 1.16, drift: 14 }}>
      <Line text="The measures tell search styles apart." from={0.2} y={72} w={1700} size={76} />
      <Tag x={124} y={196} tone="gold" at={0.6}>Simulated players, not patients · the real engine · 200 layouts each</Tag>
      <div style={{ position: "absolute", right: 124, top: 190, display: "flex", gap: 34, fontFamily: F.sans, fontSize: 26, color: C.cream, opacity: lg, textShadow: HALO, ...leaving(o) }}>
        {WHO.map((w) => <span key={w.name} style={{ display: "flex", alignItems: "center", gap: 12 }}><i style={{ width: 26, height: 8, borderRadius: 8, background: w.color, boxShadow: `0 0 10px ${w.color}` }} />{w.name}</span>)}
      </div>
      <Ink>
        {spots.map(([x, y], k) => <Hairline key={k} d={`M${x - 14} ${y + 60} V${y + 60 + 3 * GAP + 4}`} at={0.9 + k * 0.4} dur={0.5} width={1.5} opacity={0.5} />)}
      </Ink>
      {spots.map(([x, y], k) => <Panel key={k} k={k} x={x} y={y} />)}
    </Backdrop>
  );
};
