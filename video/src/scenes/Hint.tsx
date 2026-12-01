// The one spatial moment: stuck on the right, a bell from the left, the head turns.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, cue, inOut, lerp, prog, within } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Footage, Line, Room, Text } from "../ui";

const Bell: React.FC<{ at: number }> = ({ at: t0 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30 - t0;
  if (t < 0) return null;
  return (
    <svg width={220} height={220} viewBox="-110 -110 220 220" style={{ position: "absolute", left: 20, top: 300, overflow: "visible" }}>
      {[0, 0.6, 1.2].map((d, i) => {
        const q = ((t - d) % 1.8) / 1.8;
        return t - d > 0 ? <circle key={i} r={30 + q * 80} fill="none" stroke={C.gold} strokeWidth={3} opacity={(1 - q) * 0.8} /> : null;
      })}
      <g transform={`rotate(${Math.sin(t * 9) * 12 * Math.exp(-t * 0.6)})`}>
        <path d="M-22 14 Q-22 -22 0 -26 Q22 -22 22 14 L28 20 L-28 20 Z" fill={C.gold} />
        <circle cx={0} cy={26} r={6} fill={C.flame} />
      </g>
    </svg>
  );
};

export const Hint: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const bellAt = at(s, 0, "a soft bell");
  const turn = prog(frame, within(s, 1, 0.55), 2.2, inOut);
  const deg = Math.round(lerp(0, 32, turn));
  const arc = prog(frame, within(s, 1, 0.5), 0.6);
  return (
    <Room glowX={0.28}>
      <Footage from={15.2} speed={1.12} x={130} y={66} size={880} labelAt={0.2} />
      <Bell at={bellAt} />
      <Line text="A bell from the left." from={0.3} x={1110} y={150} w={700} size={84} />
      <Text at={bellAt + 0.3} x={1114} y={340} w={680} size={34} color={C.cream}>After a pause, a soft bell and a beam of light, on the side that was missed.</Text>
      <Text at={cue(s, 1)} x={1114} y={480} w={680} size={34} color={C.gold} weight={600}>It points to a side, never to the answer.</Text>
      <div style={{ position: "absolute", left: 1114, top: 600, display: "flex", alignItems: "center", gap: 30, opacity: arc }}>
        <svg viewBox="-110 -110 220 130" width={220} height={130}>
          <path d="M-90 0 A90 90 0 0 1 90 0" fill="none" stroke={C.line2} strokeWidth={10} strokeLinecap="round" />
          <path d={`M0 -90 A90 90 0 0 0 ${-90 * Math.sin((deg / 90) * (Math.PI / 2) * 1)} ${-90 * Math.cos((deg / 90) * (Math.PI / 2))}`} fill="none" stroke={C.gold} strokeWidth={10} strokeLinecap="round" />
          <line x1={0} y1={0} x2={-80 * Math.sin((deg * Math.PI) / 180)} y2={-80 * Math.cos((deg * Math.PI) / 180)} stroke={C.cream} strokeWidth={5} strokeLinecap="round" />
          <circle r={9} fill={C.cream} />
        </svg>
        <div>
          <div style={{ fontFamily: F.display, fontSize: 96, color: C.cream, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{deg}°</div>
          <div style={{ fontFamily: F.sans, fontSize: 26, color: C.muted }}>head turn to the left, measured</div>
        </div>
      </div>
    </Room>
  );
};
