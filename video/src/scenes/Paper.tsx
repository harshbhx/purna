// The clinic's paper test: the right side gets crossed out, the left stays untouched. Then the gap at home.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Line, Room, Text } from "../ui";

/** The sheet's targets: whole rings and rings with a gap, in a jittered grid. Shared with the lift. */
export const SHEET = Array.from({ length: 48 }, (_, i) => {
  const c = i % 8, r = Math.floor(i / 8);
  const j = (n: number) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
  return { i, x: 70 + c * 108 + j(1) * 22, y: 70 + r * 92 + j(2) * 18, chip: (i * 7) % 3 === 0 ? (i % 2 ? "L" : "R") : null } as { i: number; x: number; y: number; chip: "L" | "R" | null };
});
export const Sheet: React.FC<{ marks?: number; style?: React.CSSProperties }> = ({ marks = 0, style }) => {
  const right = SHEET.filter((t) => !t.chip && t.x > 450).sort((a, b) => b.x - a.x || a.y - b.y);
  return (
    <svg viewBox="0 0 900 600" width={900} height={600} style={style}>
      <rect width={900} height={600} rx={12} fill={C.paper} />
      <rect x={14} y={14} width={872} height={572} rx={8} fill="none" stroke="#E3D7C5" strokeWidth={2} />
      {SHEET.map((t) => (
        <path key={t.i} transform={`translate(${t.x} ${t.y})`} d={t.chip === "L" ? "M-6,-15 A16,16 0 1,1 -15,6" : t.chip === "R" ? "M6,-15 A16,16 0 1,0 15,6" : "M0,-16 A16,16 0 1,1 -0.1,-16"} fill="none" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      ))}
      {right.map((t, k) => {
        const p = Math.max(0, Math.min(1, marks * right.length - k));
        return p > 0 ? <path key={t.i} d={`M${t.x - 20},${t.y + 18} L${t.x - 20 + 40 * p},${t.y + 18 - 36 * p}`} stroke={C.brick} strokeWidth={5} strokeLinecap="round" /> : null;
      })}
    </svg>
  );
};

export const Paper: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, 0.2, 0.8);
  const marks = prog(frame, 0.9, cue(s, 1) - 1.2, (x) => x);
  const g = prog(frame, cue(s, 1) + 0.3, 0.8);
  return (
    <Room glowX={0.35}>
      <div style={{ position: "absolute", left: 120, top: 150, opacity: a, transform: `rotate(-2deg) translateY(${(1 - a) * 40}px)` }}><Sheet marks={marks} /></div>
      <Line text="In the clinic: paper." from={0.4} x={1110} y={150} w={740} size={72} />
      <Text at={1.3} x={1114} y={340} w={680} size={32}>Cross out every target on the sheet. The right side gets done; the left is left.</Text>
      <Line text="At home: almost nothing." from={cue(s, 1)} x={1110} y={500} w={740} size={72} color={C.terra} />
      <div style={{ position: "absolute", left: 1114, top: 700, display: "flex", gap: 18, alignItems: "center", opacity: g }}>
        {["Visit", "", "", "", "", "", "Visit"].map((v, i) => (
          <div key={i} style={{ width: v ? 96 : 40, height: 40, borderRadius: 20, background: v ? "rgba(232,163,61,.2)" : "transparent", border: `2px ${v ? "solid" : "dashed"} ${v ? C.gold : C.line2}`, color: C.gold, fontSize: 20, display: "grid", placeItems: "center", fontFamily: "inherit" }}>{v}</div>
        ))}
      </div>
    </Room>
  );
};
