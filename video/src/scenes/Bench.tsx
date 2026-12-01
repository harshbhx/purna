// The patient bench: three simulated searchers on the real engine, 200 layouts each (README, docs/img/bench.svg).
import React from "react";
import { useCurrentFrame } from "remotion";
import { prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Glass, Line } from "../ui";

const WHO = [
  { name: "Healthy", color: C.blue },
  { name: "Left neglect", color: C.terra },
  { name: "Object neglect", color: C.gold },
];
const PANELS: { title: string; v: number[]; max: number; fmt: (x: number) => string }[] = [
  { title: "Left lamps found", v: [100, 64.8, 100], max: 100, fmt: (x) => `${x.toFixed(0)}%` },
  { title: "Hints per session", v: [0, 2.92, 0.01], max: 3.2, fmt: (x) => x.toFixed(1) },
  { title: "Chipped-on-left lit", v: [0, 0, 5.63], max: 6, fmt: (x) => x.toFixed(1) },
  { title: "Head on the left half", v: [49.9, 4.4, 51.9], max: 60, fmt: (x) => `${x.toFixed(0)}%` },
];

export const Bench: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const BH = 350, base = 760;
  return (
    <Backdrop level={0.7} exposure={0.7} blur={8} dim={0.5} view={{ cx: 1400, cy: 300, from: 1.1, to: 1.16, drift: 14 }}>
      <Line text="The measures tell search styles apart." from={0.2} y={72} w={1700} size={76} />
      <Tag x={124} y={186} tone="gold" at={0.6}>Simulated players, not patients · the real engine · 200 layouts each</Tag>
      <Glass x={100} y={262} w={1720} h={600} at={0.4} />
      <div style={{ position: "absolute", right: 150, top: 290, display: "flex", gap: 34, fontFamily: F.sans, fontSize: 26, color: C.cream, opacity: prog(frame, 0.8, 0.5) }}>
        {WHO.map((w) => <span key={w.name} style={{ display: "flex", alignItems: "center", gap: 10 }}><i style={{ width: 16, height: 16, borderRadius: 4, background: w.color }} />{w.name}</span>)}
      </div>
      {PANELS.map((pn, k) => {
        const x0 = 150 + k * 420;
        return (
          <div key={pn.title} style={{ opacity: prog(frame, 0.6, 0.5) }}>
            <div style={{ position: "absolute", left: x0, top: base + 18, width: 380, fontFamily: F.sans, fontSize: 28, color: C.cream, textAlign: "center" }}>{pn.title}</div>
            <div style={{ position: "absolute", left: x0, top: base, width: 380, height: 2, background: "rgba(243,233,220,.3)" }} />
            {pn.v.map((v, i) => {
              const p = prog(frame, 0.9 + k * 0.35 + i * 0.12, 0.9);
              const h = Math.max(4, (v / pn.max) * BH * p);
              const x = x0 + 40 + i * 110;
              return (
                <div key={i}>
                  <div style={{ position: "absolute", left: x, top: base - h, width: 84, height: h, borderRadius: "6px 6px 0 0", background: WHO[i].color, boxShadow: "0 0 0 2px rgba(18,12,9,.9)" }} />
                  <div style={{ position: "absolute", left: x - 20, width: 124, top: base - h - 44, textAlign: "center", fontFamily: F.sans, fontSize: 28, fontWeight: 600, color: C.cream, opacity: p, fontVariantNumeric: "tabular-nums" }}>{pn.fmt(v * (0.5 + 0.5 * p))}</div>
                </div>
              );
            })}
          </div>
        );
      })}
    </Backdrop>
  );
};
