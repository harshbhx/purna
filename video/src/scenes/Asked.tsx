// We asked the people who study neglect: the letters go out, nine lamps light.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, Line, Room, soft } from "../ui";

// Where the personal emails went (the outreach sheet, 1 Dec 2026).
const COUNTRIES = ["India", "Italy", "Switzerland", "USA", "Germany", "Belgium", "France", "UK", "Netherlands", "Canada", "Japan", "Australia", "Spain", "Finland", "Hong Kong", "South Korea", "Israel", "Hungary", "Iceland", "Norway", "Uganda", "Denmark", "Lithuania", "Brazil"];

const Count: React.FC<{ at: number; to: number; suffix?: string; x: number; label: string }> = ({ at, to, suffix = "", x, label }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 1.4);
  const v = Math.round(to * (0.5 + 0.5 * p));
  return (
    <div style={{ position: "absolute", left: x, top: 300, width: 520, opacity: Math.min(1, p * 3) }}>
      <div style={{ ...soft, fontSize: 170, lineHeight: 1, color: C.cream, fontVariantNumeric: "tabular-nums" }}>{v}{suffix}</div>
      <div style={{ fontFamily: F.sans, fontSize: 32, color: C.muted, marginTop: 12 }}>{label}</div>
    </div>
  );
};

export const Asked: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const l1 = cue(s, 1), l2 = cue(s, 2);
  const marq = frame * 1.6;
  const lamps = prog(frame, l2 - 0.2, 1.6, (x) => x);
  return (
    <>
      <Room glowX={0.5} glowY={0.75}>
        <Line text="Then we asked the people who study neglect." from={0.3} y={100} w={1680} size={76} />
        <Count at={l1} to={100} suffix="+" x={140} label="personal emails, one question each" />
        <Count at={l1 + 0.5} to={24} x={700} label="countries" />
        <div style={{ position: "absolute", left: 1260, top: 300, width: 520, opacity: prog(frame, l2, 0.5) }}>
          <div style={{ ...soft, fontSize: 170, lineHeight: 1, color: C.gold }}>9</div>
          <div style={{ fontFamily: F.sans, fontSize: 32, color: C.cream, marginTop: 12 }}>wrote back with real feedback</div>
        </div>
        {Array.from({ length: 16 }, (_, i) => {
          const q = prog(frame, l1 - 0.3 + i * 0.22, 1.6, (x) => x);
          if (q <= 0 || q >= 1) return null;
          const x = 160 + q * 1800, y = 900 - Math.sin(q * Math.PI) * (300 + (i % 4) * 70) - q * 120;
          return (
            <svg key={i} width={54} height={38} viewBox="0 0 54 38" style={{ position: "absolute", left: x, top: y, opacity: Math.sin(q * Math.PI), transform: `rotate(${-18 + q * 30}deg)` }}>
              <rect x={1} y={1} width={52} height={36} rx={5} fill={C.paper} />
              <path d="M2 3 L27 21 L52 3" fill="none" stroke={C.brick} strokeWidth={2.5} />
            </svg>
          );
        })}
        <svg viewBox="0 0 1920 200" width={1920} height={200} style={{ position: "absolute", left: 0, top: 560 }}>
          <DiyaDefs />
          {Array.from({ length: 9 }, (_, i) => <Diya key={i} x={1880 - 140 - i * 180} y={110} s={9} lit={Math.max(0, Math.min(1, lamps * 9 - i))} dim={0.35 + 0.65 * Math.min(1, Math.max(0, lamps * 9 - i))} sway={Math.sin(frame / 8 + i) * 3} />)}
        </svg>
        <div style={{ position: "absolute", left: 0, top: 800, width: 1920, overflow: "hidden", opacity: prog(frame, l1 + 0.3, 0.8) * 0.85 }}>
          <div style={{ whiteSpace: "nowrap", transform: `translateX(${-(marq % 2400)}px)`, fontFamily: F.sans, fontSize: 30, color: C.dim, letterSpacing: "0.02em" }}>
            {[...COUNTRIES, ...COUNTRIES, ...COUNTRIES].map((c, i) => <span key={i} style={{ marginRight: 46 }}>{c}</span>)}
          </div>
        </div>
      </Room>
    </>
  );
};
