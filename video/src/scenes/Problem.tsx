// What neglect looks like at home: half a plate, half a page, lying on the table as the dark takes their left
// halves. And what it costs: falls (the number, with its source).
import React from "react";
import { useCurrentFrame } from "remotion";
import { leaving, useExit } from "../clock";
import { at, inOut, prog } from "../lib";
import { Backdrop } from "../kit";
import { Hairline, Ink } from "../motion";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { HALO, Line, soft } from "../ui";

/** The dark that takes the left half: a soft edge that sweeps in from the left and stops at the middle. */
const Shade: React.FC<{ id: string; q: number; w: number; h: number; x?: number; y?: number }> = ({ id, q, w, h, x = 0, y = 0 }) => {
  const e = 0.5 * q;
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <stop offset={0} stopColor="#0B0705" stopOpacity={0.9 * Math.min(1, q * 3)} />
          <stop offset={Math.max(0, e - 0.05)} stopColor="#0B0705" stopOpacity={0.9 * Math.min(1, q * 3)} />
          <stop offset={Math.min(1, e + 0.03)} stopColor="#0B0705" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
    </>
  );
};

const Plate: React.FC<{ q: number }> = ({ q }) => (
  <svg viewBox="-260 -260 520 520" width={520} height={520} style={{ overflow: "visible" }}>
    <circle r={240} fill="#E9DCC8" /><circle r={186} fill="#F6EDE0" stroke="#D9C7AE" strokeWidth={3} />
    {[[-95, -40, 70, "#FBF6EE"], [-70, 85, 52, C.gold], [95, -60, 60, "#C9894E"], [90, 80, 58, C.terra], [-120, 30, 30, "#7C8B4A"], [130, 10, 28, "#7C8B4A"]].map(([x, y, r, f], i) => (
      <circle key={i} cx={x as number} cy={y as number} r={(r as number) * ((x as number) < 0 ? 1 : 1 - 0.8 * q)} fill={f as string} />
    ))}
    <clipPath id="pb-disc"><circle r={241} /></clipPath>
    <g clipPath="url(#pb-disc)"><Shade id="pb-shade" q={q} x={-260} y={-260} w={520} h={520} /></g>
  </svg>
);
const Page: React.FC<{ q: number; write: number }> = ({ q, write }) => (
  <svg viewBox="0 0 440 560" width={400} height={510}>
    <rect width={440} height={560} rx={6} fill={C.paper} />
    {Array.from({ length: 13 }, (_, i) => {
      const w = Math.max(0, Math.min(1, write * 15 - i));   // the lines write themselves, top to bottom
      const lw = 170 - (i * 23) % 50, rw = 182 - (i * 37) % 70;
      return (
        <g key={i}>
          <rect x={34} y={50 + i * 36} width={lw * w} height={11} rx={5} fill="#7E6A55" />
          <rect x={224} y={50 + i * 36} width={rw * w} height={11} rx={5} fill="#7E6A55" />
          <rect x={224} y={46 + i * 36} width={rw * Math.max(0, Math.min(1, q * 16 - i))} height={19} rx={5} fill={C.gold} opacity={0.32} />
        </g>
      );
    })}
    <Shade id="pg-shade" q={q} w={440} h={560} />
  </svg>
);

/** An object set down on the table: it settles out of the air, lying back in perspective, with a shadow. */
const OnTable: React.FC<{ at: number; x: number; y: number; tilt: number; turn?: number; children: React.ReactNode; order: number }> = ({ at: t0, x, y, tilt, turn = 0, children, order }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, t0, 1.0), o = useExit(order);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) perspective(1600px) rotateX(${tilt + (1 - p) * 14}deg) rotateZ(${turn}deg) translateY(${(1 - p) * -50}px) scale(${0.94 + 0.06 * p})`, opacity: p * (1 - o), filter: `drop-shadow(0 ${30 * p}px ${36 * p}px rgba(0,0,0,.6))` }}>
      {children}
    </div>
  );
};

const Caption: React.FC<{ at: number; x: number; y: number; children: React.ReactNode }> = ({ at: t0, x, y, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, t0, 0.6), o = useExit(3);
  return (
    <div style={{ position: "absolute", left: x - 300, top: y, width: 600, textAlign: "center", ...soft, fontStyle: "italic", fontWeight: 420, fontSize: 42, color: C.cream, textShadow: HALO, clipPath: `inset(-20% ${(1 - p) * 50}% -20% ${(1 - p) * 50}%)`, ...leaving(o) }}>{children}</div>
  );
};

export const Problem: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t1 = at(s, 1, "Half the plate"), t2 = at(s, 1, "Half the page");
  const q1 = prog(frame, t1, 1.2, inOut), q2 = prog(frame, t2, 1.4, inOut);
  const write = prog(frame, 0.9, 1.6, inOut);
  const st = prog(frame, 2.0, 0.7), o = useExit(1);
  return (
    <Backdrop side="R" quiet={1} exposure={1.0} dim={0.3} view={{ cx: 1200, from: 1.08, to: 1.13 }}>
      <Line text="Left spatial neglect" from={0.25} y={84} w={1100} size={104} />
      {/* what it costs, as a number with its source */}
      <div style={{ position: "absolute", left: 1448, top: 70, width: 400, opacity: st, transform: `translateY(${(1 - st) * 18}px)`, textShadow: HALO, ...leaving(o) }}>
        <div style={{ ...soft, fontSize: 104, lineHeight: 1, color: C.gold, fontVariantNumeric: "tabular-nums" }}>6.5×</div>
        <div style={{ fontFamily: F.sans, fontSize: 26, lineHeight: 1.3, color: C.cream, marginTop: 8 }}>as many falls in inpatient rehab, with neglect</div>
        <div style={{ fontFamily: F.sans, fontSize: 20, color: C.muted, marginTop: 10 }}>Chen et al., 2015 · Arch Phys Med Rehabil</div>
      </div>
      <Ink><Hairline d="M1420 66 V300" at={2.0} dur={0.6} width={1.5} opacity={0.7} /></Ink>
      <OnTable at={0.45} x={600} y={600} tilt={46} order={1}><Plate q={q1} /></OnTable>
      <OnTable at={0.7} x={1290} y={610} tilt={40} turn={-4} order={2}><Page q={q2} write={write} /></OnTable>
      <Caption at={t1 + 0.5} x={600} y={812}>Half the plate, left</Caption>
      <Caption at={t2 + 0.5} x={1290} y={812}>Half the page, unread</Caption>
    </Backdrop>
  );
};
