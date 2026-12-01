// Planned with the Devpost skill, built with CLAD and the Lens Studio MCP, on one tested engine.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import { Backdrop } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { GLASS, Line, Text } from "../ui";

const BRIEF: [string, string][] = [
  ["User", "Ramesh, 64: a right-side stroke in March; misses the left half of his world"],
  ["The moment", "Stuck on the right, a bell from the left, the head turns"],
  ["Done 1", "Start puts 12 whole and 12 chipped diyas 65 cm ahead"],
  ["Done 2", "A pinch lights a whole diya; a chipped one only ticks"],
  ["Done 3", "After 6 s stuck: the bell from the left, the beam pulses"],
  ["Done 4", "The thread replays the exact order lit"],
  ["Done 5", "The report: left vs right, chipped, order, head turn"],
];
const STEPS = ["plan-lens skill", "design-brief.md", "CLAD", "Lens Studio MCP", "PurnaEngine"];

export const Plan: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const doc = prog(frame, 0.5, 0.7);
  const l2 = cue(s, 1);
  return (
    <Backdrop level={0.8} exposure={0.75} blur={7} dim={0.42} view={{ cx: 1400, from: 1.1, to: 1.16, drift: 14 }}>
      <Line text="Planned first. Then built." from={0.2} y={76} w={1700} size={84} />
      <div style={{ position: "absolute", left: 120, top: 220, width: 1000, borderRadius: 20, background: C.paper, color: C.ink, boxShadow: "0 30px 80px rgba(0,0,0,.55)", opacity: doc, transform: doc < 1 ? `translateY(${(1 - doc) * 30}px)` : undefined }}>
        <div style={{ height: 58, borderRadius: "20px 20px 0 0", background: C.paper2, display: "flex", alignItems: "center", padding: "0 28px", fontFamily: "ui-monospace, monospace", fontSize: 24, color: "#6B5646", gap: 14 }}>
          <i style={{ width: 12, height: 12, borderRadius: 12, background: C.terra }} />devpost/design-brief.md<span style={{ marginLeft: "auto", fontFamily: F.sans, fontSize: 21 }}>written by plan-lens</span>
        </div>
        {BRIEF.map(([k, v], i) => {
          const p = prog(frame, 0.9 + i * 0.42, 0.5);
          return (
            <div key={k} style={{ display: "flex", gap: 24, padding: "17px 30px", borderBottom: i < BRIEF.length - 1 ? "1px solid #E3D7C5" : "none", opacity: p, transform: p < 1 ? `translateX(${(1 - p) * 14}px)` : undefined }}>
              <b style={{ width: 150, flex: "none", fontFamily: F.sans, fontSize: 24, color: C.brick }}>{k}</b>
              <span style={{ fontFamily: F.sans, fontSize: 26, lineHeight: 1.3 }}>{v}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 1190, top: 226, width: 620, display: "flex", flexDirection: "column", gap: 0 }}>
        {STEPS.map((st, i) => {
          const p = prog(frame, i < 2 ? 0.8 + i * 0.6 : l2 + (i - 2) * 1.1, 0.5);
          return (
            <div key={st} style={{ opacity: p, transform: `translateY(${(1 - p) * 16}px)` }}>
              <div style={{ padding: "20px 28px", borderRadius: 18, ...GLASS, borderColor: i === 4 ? "rgba(232,163,61,.7)" : "rgba(243,233,220,.14)", fontFamily: i === 1 ? "ui-monospace, monospace" : F.sans, fontSize: 34, fontWeight: 600, color: i === 4 ? C.gold : C.cream }}>{st}</div>
              {i < STEPS.length - 1 ? <div style={{ position: "relative", height: 34, width: 3, background: "rgba(243,233,220,.25)", marginLeft: 40 }}>{p > 0.9 ? <i style={{ position: "absolute", left: -4, top: ((frame / 30 * 1.4 + i * 0.3) % 1) * 34 - 5, width: 11, height: 11, borderRadius: 11, background: C.flame, boxShadow: `0 0 14px ${C.gold}` }} /> : null}</div> : null}
            </div>
          );
        })}
      </div>
      <Text at={l2 + 3.6} x={1190} y={808} w={640} size={27} color={C.muted}>One engine for the glasses, the browser and the tests</Text>
    </Backdrop>
  );
};
