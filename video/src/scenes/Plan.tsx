// Planned with the Devpost skill, built with CLAD and the Lens Studio MCP, on one tested engine.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import { Backdrop } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { leaving, useExit } from "../clock";
import { Hairline, Ink, LampMark } from "../motion";
import { TagView, HALO, Line, soft, Text } from "../ui";

const BRIEF: [string, string][] = [
  ["User", "Ramesh, 64: a right-side stroke; misses the left half of his world"],
  ["The moment", "Stuck on the right, a bell from the left, the head turns"],
  ["Done 1", "Start puts 12 whole and 12 chipped diyas 65 cm ahead"],
  ["Done 2", "A pinch lights a whole diya; a chipped one only ticks"],
  ["Done 3", "After 6 s stuck: the bell from the left, the beam pulses"],
  ["Done 4", "The thread replays the exact order lit"],
  ["Done 5", "The report: left vs right, chipped, order, head turn"],
];
const STEPS = ["plan-lens skill", "design-brief.md", "CLAD", "Lens Studio MCP", "PurnaEngine"];

const Row: React.FC<{ k: string; v: string; at: number; y: number; i: number }> = ({ k, v, at, y, i }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at + 0.1, 0.7), o = useExit(1 + (i % 3));
  return (
    <div style={{ position: "absolute", left: 124, top: y, width: 1040, display: "flex", gap: 24, alignItems: "baseline", textShadow: HALO, clipPath: `inset(-30% ${(1 - p) * 100}% -30% 0)`, ...leaving(o) }}>
      <span style={{ width: 190, flex: "none", ...soft, fontStyle: "italic", fontSize: 30, color: C.gold, whiteSpace: "nowrap" }}>{k}</span>
      <span style={{ fontFamily: F.sans, fontSize: 26, whiteSpace: "nowrap", color: C.cream }}>{v}</span>
    </div>
  );
};

const Step: React.FC<{ label: string; at: number; y: number; i: number; hero: boolean }> = ({ label, at, y, i, hero }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at + 0.12, 0.55), o = useExit(2 + (i % 3));
  return (
    <div style={{ position: "absolute", left: 1300, top: y - 28, overflow: "hidden", paddingBottom: 6, ...leaving(o) }}>
      <div style={{ ...(hero ? { ...soft, fontSize: 46, color: C.gold } : { fontFamily: F.sans, fontSize: 36, fontWeight: 600, color: C.cream }), transform: `translateY(${(1 - p) * 105}%)`, textShadow: HALO, whiteSpace: "nowrap" }}>{label}</div>
    </div>
  );
};

export const Plan: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const l2 = cue(s, 1);
  const stepAt = STEPS.map((_, i) => (i < 2 ? 0.8 + i * 0.6 : l2 + (i - 2) * 1.1));
  const Y0 = 270, DY = 128, X = 1250;
  return (
    <Backdrop level={0.8} exposure={0.75} blur={7} dim={0.5} view={{ cx: 1400, from: 1.1, to: 1.16, drift: 14 }}>
      <Line text="Planned first. Then built." from={0.2} y={76} w={1700} size={84} />
      <TagView at={0.5} x={124} y={212}>devpost/design-brief.md · written by the plan-lens skill</TagView>
      <Ink>
        {BRIEF.map((_, i) => <Hairline key={i} d={`M124 ${330 + i * 82} H1150`} at={0.85 + i * 0.42} dur={0.6} width={1} opacity={0.22} glow={false} />)}
        {STEPS.slice(1).map((_, i) => <Hairline key={i} d={`M${X} ${Y0 + i * DY + 26} V${Y0 + (i + 1) * DY - 26}`} at={stepAt[i + 1] - 0.45} dur={0.45} width={2} opacity={0.7} />)}
        {STEPS.map((_, i) => <LampMark key={i} x={X} y={Y0 + i * DY + 8} at={stepAt[i]} s={3.6} i={i} />)}
      </Ink>
      {BRIEF.map(([k, v], i) => <Row key={k} k={k} v={v} at={0.85 + i * 0.42} y={266 + i * 82} i={i} />)}
      {STEPS.map((st, i) => <Step key={st} label={st} at={stepAt[i]} y={Y0 + i * DY} i={i} hero={i === STEPS.length - 1} />)}
      <Text at={l2 + 3.6} x={1300} y={Y0 + 4 * DY + 44} w={560} size={27} color={C.muted}>One engine for the glasses, the browser and the tests</Text>
    </Backdrop>
  );
};
