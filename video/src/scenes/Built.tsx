// The tests: 381 of them, 99% of the engine covered, and a pull request runs only what its change reaches.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, cue, inOut, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Chip, Room, soft, Text } from "../ui";

// What depends on what (.github/workflows/ci.yml: the "What this change touches" job)
const NODES = [
  { id: "engine", label: "Shared engine", x: 1420, y: 520, r: 92 },
  { id: "lens", label: "Lens", x: 1150, y: 300, r: 62 },
  { id: "bench", label: "Bench", x: 1690, y: 300, r: 62 },
  { id: "server", label: "Server", x: 1110, y: 740, r: 62 },
  { id: "web", label: "Web", x: 1420, y: 820, r: 62 },
  { id: "e2e", label: "End to end", x: 1730, y: 740, r: 62 },
];
const EDGES: [string, string][] = [["engine", "lens"], ["engine", "bench"], ["engine", "server"], ["engine", "web"], ["engine", "e2e"], ["web", "e2e"], ["server", "e2e"]];

export const Built: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const p = prog(frame, 0.3, 1.6);
  const cov = prog(frame, within0(s), 1.4, inOut) * 0.99;
  const tWeb = cue(s, 1) + 0.2, tEng = at(s, 1, "Touch the shared engine");
  const webOnly = prog(frame, tWeb, 0.5) * (1 - prog(frame, tEng - 0.2, 0.3));
  const all = prog(frame, tEng, 1.2, (x) => x);
  const lit = (id: string) => {
    if (all > 0) return id === "engine" ? 1 : Math.min(1, Math.max(0, all * 2 - (id === "e2e" ? 1 : 0.4)));
    return id === "web" || id === "e2e" ? webOnly : 0;
  };
  const g = prog(frame, 0.8, 0.8);
  return (
    <Room glowX={0.3}>
      <div style={{ position: "absolute", left: 120, top: 110, ...soft, fontSize: 250, lineHeight: 1, color: C.gold, fontVariantNumeric: "tabular-nums", opacity: Math.min(1, p * 3) }}>{Math.round(381 * (0.5 + 0.5 * p))}</div>
      <Text at={0.6} x={128} y={380} w={760} size={38} color={C.cream}>automated tests</Text>
      {/* the coverage ring */}
      <div style={{ position: "absolute", left: 128, top: 470, display: "flex", alignItems: "center", gap: 30, opacity: prog(frame, within0(s) - 0.3, 0.5) }}>
        <svg width={170} height={170} viewBox="-85 -85 170 170">
          <circle r={70} fill="none" stroke={C.line2} strokeWidth={14} />
          <circle r={70} fill="none" stroke={C.gold} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - cov} transform="rotate(-90)" />
          <text x={0} y={12} textAnchor="middle" style={{ font: `600 40px ${F.sans}`, fill: C.cream }}>{Math.round(cov * 100)}%</text>
        </svg>
        <div style={{ fontFamily: F.sans, fontSize: 32, color: C.cream, width: 420, lineHeight: 1.3 }}>of the engine's lines covered by its tests</div>
      </div>
      <div style={{ position: "absolute", left: 120, top: 690, width: 820, display: "flex", flexWrap: "wrap", gap: 14 }}>
        <Chip at={1.2} strong="135">engine and bench</Chip>
        <Chip at={1.4} strong="88">server</Chip>
        <Chip at={1.6} strong="93">web</Chip>
        <Chip at={1.8} strong="65 × 2">end to end, axe in light and dark</Chip>
      </div>
      {/* the graph: which tests a change reaches */}
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, opacity: g }}>
        {EDGES.map(([a, b], i) => {
          const A = NODES.find((n) => n.id === a)!, B = NODES.find((n) => n.id === b)!;
          const on = Math.min(lit(a), lit(b));
          const k = ((t * 0.9 + i * 0.21) % 1);
          return (
            <g key={i}>
              <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={on > 0.5 ? C.gold : C.line2} strokeWidth={on > 0.5 ? 4 : 2.5} opacity={0.4 + 0.6 * on} />
              {on > 0.5 ? <circle cx={A.x + (B.x - A.x) * k} cy={A.y + (B.y - A.y) * k} r={7} fill={C.flame} /> : null}
            </g>
          );
        })}
        {NODES.map((n) => {
          const on = lit(n.id);
          return (
            <g key={n.id}>
              {on > 0 ? <circle cx={n.x} cy={n.y} r={n.r + 24 * on} fill="rgba(232,163,61,.14)" /> : null}
              <circle cx={n.x} cy={n.y} r={n.r} fill={on > 0.5 ? "#3A2A1A" : C.night2} stroke={on > 0.5 ? C.gold : C.line2} strokeWidth={3} />
            </g>
          );
        })}
      </svg>
      {NODES.map((n) => (
        <div key={n.id} style={{ position: "absolute", left: n.x - 90, top: n.y - 18, width: 180, textAlign: "center", fontFamily: F.sans, fontSize: n.id === "engine" ? 28 : 24, fontWeight: 600, color: lit(n.id) > 0.5 ? C.flame : C.muted, opacity: g }}>{n.label}</div>
      ))}
      <div style={{ position: "absolute", left: 1040, top: 150, width: 760, textAlign: "center", fontFamily: F.sans, fontSize: 28, color: C.cream, opacity: webOnly + all > 0 ? 1 : 0 }}>
        {all > 0 ? "A change to the engine: everything that depends on it runs" : "A change to the site: only the web and end-to-end tests run"}
      </div>
    </Room>
  );
};
const within0 = (s: SceneScript) => cue(s, 0) + 2.6;
