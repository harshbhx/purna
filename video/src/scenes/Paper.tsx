// The clinic's paper test on the table: the right side gets crossed out, the left stays untouched. Then the gap at home.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { cue, exit, lerp, prog } from "../lib";
import { OnQuad, Tag } from "../kit";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import { PLATES } from "../stage/plates";
import { C, F, FPS } from "../theme";
import { Line, SHADOW, Text } from "../ui";

const SW = 1000, SH = 707;   // the sheet, as a flat drawing laid onto the paper in the plate
/** The whole rings on the right half, in the order a pencil would reach them: right to left, top to bottom. */
export const sheetMarks = () => {
  const m = PLATES.paper.paper!.marks.map(([u, v, whole], i) => ({ i, u, v, whole: whole === 1 }));
  return { all: m, right: m.filter((t) => t.whole && t.u > 0.52).sort((a, b) => Math.round((b.u - a.u) * 6) || a.v - b.v) };
};
/** The pencil marks, laid on the sheet in the plate: the first `done` of them (the last one still being drawn). */
export const Crosses: React.FC<{ done: number; opacity?: number }> = ({ done, opacity = 1 }) => (
  <OnQuad corners={PLATES.paper.paper!.corners} w={SW} h={SH} opacity={opacity}>
    <svg viewBox={`0 0 ${SW} ${SH}`} width={SW} height={SH}>
      {sheetMarks().right.map((m, k) => {
        const p = Math.max(0, Math.min(1, done - k));
        return p > 0 ? <path key={m.i} d={`M${m.u * SW - 14},${m.v * SH + 14} l${28 * p},${-28 * p}`} stroke="#8E2F16" strokeWidth={5} strokeLinecap="round" opacity={0.92} /> : null;
      })}
    </svg>
  </OnQuad>
);
/** Where the camera sits over the sheet: this scene and the next share it, so the cut between them is invisible. */
export const PAPER_VIEW = { cx: 900, cy: 770, from: 1.1, to: 1.17 };

export const Paper: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const l1 = cue(s, 1), end = l1 + 4;
  const { right } = sheetMarks();
  const done = prog(frame, 1.0, l1 - 1.6, (x) => x) * right.length;
  const dimmer = prog(frame, l1 - 0.2, 1.4);
  const look = {
    w: { room: lerp(0.62, 0.36, dimmer), moon: 0.45 }, exposure: 1.2, zoom: lerp(PAPER_VIEW.from, PAPER_VIEW.to, Math.min(1, t / end)), cx: PAPER_VIEW.cx, cy: PAPER_VIEW.cy,
    quiet: { edge: 880, soft: 70, amount: 0.75 * dimmer }, time: t,
  };
  const away = prog(frame, l1 - 0.3, 0.35, exit), g = prog(frame, l1 + 0.6, 0.8);
  return (
    <AbsoluteFill>
      <Stage plate="paper" look={look}><Crosses done={done} /></Stage>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,5,3,.66), transparent 40%)" }} />
      <Line text="In the clinic: paper." from={0.35} to={l1 - 0.3} y={76} w={1300} size={96} />
      <div style={{ opacity: 1 - away }}>
        <Text at={1.2} x={126} y={204} w={1300} size={38} color={C.cream}>Cross out every target on the sheet.</Text>
        <Text at={2.6} x={126} y={258} w={1300} size={38} color={C.gold}>The right side gets done. The left stays untouched.</Text>
      </div>
      <Line text="At home: almost nothing." from={l1} y={76} w={1500} size={96} color={C.terra} />
      <div style={{ position: "absolute", left: 128, top: 214, display: "flex", gap: 14, alignItems: "center", opacity: g, textShadow: SHADOW }}>
        {["Clinic visit", "", "", "", "", "", "", "Clinic visit"].map((v, i) => (
          <div key={i} style={{ width: v ? 178 : 44, height: 48, borderRadius: 24, background: v ? "rgba(60,40,16,.72)" : "rgba(20,14,10,.35)", border: `2px ${v ? "solid" : "dashed"} ${v ? C.gold : "rgba(243,233,220,.4)"}`, color: C.gold, fontFamily: F.sans, fontSize: 24, fontWeight: 500, display: "grid", placeItems: "center" }}>{v}</div>
        ))}
        <span style={{ fontFamily: F.sans, fontSize: 28, color: C.muted, marginLeft: 12 }}>the days between</span>
      </div>
      <Tag right={56} y={48}>3D illustration</Tag>
    </AbsoluteFill>
  );
};
