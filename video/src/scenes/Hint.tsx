// The one spatial moment: stuck on the right, a bell from the left, the head turns.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { at, cue, inOut, lerp, prog, within } from "../lib";
import { Backdrop } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Footage, Line, SHADOW, soft, Text } from "../ui";

const Bell: React.FC<{ at: number }> = ({ at: t0 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30 - t0;
  if (t < 0) return null;
  return (
    <svg width={240} height={240} viewBox="-120 -120 240 240" style={{ position: "absolute", left: 0, top: 380, overflow: "visible" }}>
      {[0, 0.6, 1.2].map((d, i) => {
        const q = ((t - d) % 1.8) / 1.8;
        return t - d > 0 ? <circle key={i} r={34 + q * 96} fill="none" stroke={C.gold} strokeWidth={3} opacity={(1 - q) * 0.85} /> : null;
      })}
      <circle r={46} fill="rgba(20,14,10,.78)" stroke="rgba(232,163,61,.6)" strokeWidth={2} />
      <g transform={`rotate(${Math.sin(t * 9) * 12 * Math.exp(-t * 0.6)})`}>
        <path d="M-20 12 Q-20 -20 0 -24 Q20 -20 20 12 L26 18 L-26 18 Z" fill={C.gold} />
        <circle cx={0} cy={24} r={5.5} fill={C.flame} />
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
  const ring = frame / 30 - bellAt;
  const wash = ring > 0 ? 0.55 * Math.exp(-ring * 0.5) * (0.75 + 0.25 * Math.sin(ring * 3.5)) : 0;
  return (
    <Backdrop side="R" quiet={1 - 0.6 * prog(frame, bellAt, 2.5)} level={0.7} exposure={0.8} blur={7} dim={0.4} view={{ cx: 1300, from: 1.1, to: 1.16, drift: -14 }}>
      <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(232,163,61,.55), rgba(232,163,61,0) 36%)", opacity: wash, mixBlendMode: "screen" }} />
      <Footage from={15.2} speed={1.12} x={120} y={70} size={860} labelAt={0.2} label="Lens Studio Preview · the real Lens" />
      <Bell at={bellAt} />
      <Line text="A bell from the left." from={0.3} x={1070} y={104} w={760} size={88} />
      <Text at={bellAt + 0.3} x={1074} y={330} w={740} size={36} color={C.cream}>After a pause, a soft bell and a beam of light, on the side that was missed.</Text>
      <Text at={cue(s, 1)} x={1074} y={486} w={740} size={36} color={C.gold} weight={600}>It points to a side, never to the answer.</Text>
      <div style={{ position: "absolute", left: 1074, top: 610, display: "flex", alignItems: "center", gap: 30, opacity: arc, textShadow: SHADOW }}>
        <svg viewBox="-110 -110 220 130" width={220} height={130}>
          <path d="M-90 0 A90 90 0 0 1 90 0" fill="none" stroke="rgba(243,233,220,.25)" strokeWidth={10} strokeLinecap="round" />
          <path d={`M0 -90 A90 90 0 0 0 ${-90 * Math.sin((deg * Math.PI) / 180)} ${-90 * Math.cos((deg * Math.PI) / 180)}`} fill="none" stroke={C.gold} strokeWidth={10} strokeLinecap="round" />
          <line x1={0} y1={0} x2={-80 * Math.sin((deg * Math.PI) / 180)} y2={-80 * Math.cos((deg * Math.PI) / 180)} stroke={C.cream} strokeWidth={5} strokeLinecap="round" />
          <circle r={9} fill={C.cream} />
        </svg>
        <div>
          <div style={{ ...soft, fontSize: 100, color: C.cream, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{deg}°</div>
          <div style={{ fontFamily: F.sans, fontSize: 26, color: C.muted, width: 330, lineHeight: 1.25 }}>to the left: an example of the head turn the glasses measure</div>
        </div>
      </div>
    </Backdrop>
  );
};
