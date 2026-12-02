// The tests: how many, how much of the engine they cover, and how a pull request runs only what its change reaches.
import React from "react";
import { useCurrentFrame } from "remotion";
import { at, cue, inOut, prog } from "../lib";
import { Backdrop } from "../kit";
import { RESEARCH } from "../research";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { leaving, useExit } from "../clock";
import { Hairline, Leave } from "../motion";
import { Count, HALO, SHADOW, soft, Text } from "../ui";

// What depends on what (.github/workflows/ci.yml: the "What this change touches" job)
const NODES = [
  { id: "engine", label: "Shared engine", x: 1420, y: 530, r: 92 },
  { id: "lens", label: "Lens", x: 1150, y: 320, r: 62 },
  { id: "bench", label: "Bench", x: 1690, y: 320, r: 62 },
  { id: "server", label: "Server", x: 1120, y: 730, r: 62 },
  { id: "web", label: "Web", x: 1420, y: 800, r: 62 },
  { id: "e2e", label: "End to end", x: 1720, y: 730, r: 62 },
];
const EDGES: [string, string][] = [["engine", "lens"], ["engine", "bench"], ["engine", "server"], ["engine", "web"], ["engine", "e2e"], ["web", "e2e"], ["server", "e2e"]];

/** One part of the test suite: a short line of light, the count, what it covers. */
const Part: React.FC<{ at: number; n: string; i: number; children: React.ReactNode }> = ({ at: t0, n, i, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, t0 + 0.1, 0.55), o = useExit(2 + i);
  return (
    <div style={{ position: "relative", paddingTop: 16, ...leaving(o) }}>
      <svg width={380} height={4} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><Hairline d="M0 2 H380" at={t0} dur={0.6} width={1.2} opacity={0.5} /></svg>
      <div style={{ display: "flex", alignItems: "baseline", gap: 14, opacity: p, transform: `translateY(${(1 - p) * 14}px)`, textShadow: HALO }}>
        <span style={{ ...soft, fontSize: 46, color: C.gold, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{n}</span>
        <span style={{ fontFamily: F.sans, fontSize: 24, lineHeight: 1.25, color: C.cream }}>{children}</span>
      </div>
    </div>
  );
};

export const Built: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const t = frame / 30, T = RESEARCH.tests;
  const tCov = cue(s, 0) + 2.6;
  const cov = prog(frame, tCov, 1.4, inOut) * (T.coverage / 100);
  const tWeb = cue(s, 1) + 0.2, tEng = at(s, 1, "Touch the shared engine");
  const webOnly = prog(frame, tWeb, 0.5) * (1 - prog(frame, tEng - 0.2, 0.3));
  const all = prog(frame, tEng, 1.2, (x) => x);
  const lit = (id: string) => {
    if (all > 0) return id === "engine" ? 1 : Math.min(1, Math.max(0, all * 2 - (id === "e2e" ? 1 : 0.4)));
    return id === "web" || id === "e2e" ? webOnly : 0;
  };
  const g = prog(frame, 0.8, 0.8);
  return (
    <Backdrop level={0.7} exposure={0.7} blur={8} dim={0.5} view={{ cx: 500, cy: 300, from: 1.12, to: 1.18, drift: -14 }}>
      <Leave order={0}>
      <div style={{ position: "absolute", left: 120, top: 96, ...soft, fontSize: 260, lineHeight: 1, color: C.gold, opacity: prog(frame, 0.3, 0.4), textShadow: SHADOW }}><Count at={0.3} to={T.total} dur={1.6} /></div>
      <Text at={0.6} x={128} y={376} w={760} size={40} color={C.cream}>automated tests</Text>
      <div style={{ position: "absolute", left: 128, top: 470, display: "flex", alignItems: "center", gap: 30, opacity: prog(frame, tCov - 0.3, 0.5), textShadow: SHADOW }}>
        <svg width={170} height={170} viewBox="-85 -85 170 170">
          <circle r={70} fill="rgba(18,12,9,.5)" stroke="rgba(243,233,220,.2)" strokeWidth={14} />
          <circle r={70} fill="none" stroke={C.gold} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - cov} transform="rotate(-90)" />
          <text x={0} y={13} textAnchor="middle" style={{ font: `600 40px ${F.sans}`, fill: C.cream }}>{Math.round(cov * 100)}%</text>
        </svg>
        <div style={{ fontFamily: F.sans, fontSize: 33, color: C.cream, width: 440, lineHeight: 1.3 }}>of the engine's lines covered by its tests</div>
      </div>
      </Leave>
      <div style={{ position: "absolute", left: 128, top: 700, width: 820, display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 40, rowGap: 26 }}>
        {T.parts.map(([nn, what], i) => <Part key={what} at={1.2 + i * 0.2} n={nn} i={i}>{what}</Part>)}
      </div>
      <Leave order={2}>
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, opacity: g }}>
        {EDGES.map(([a, b], i) => {
          const A = NODES.find((n) => n.id === a)!, B = NODES.find((n) => n.id === b)!;
          const on = Math.min(lit(a), lit(b));
          const k = (t * 0.9 + i * 0.21) % 1;
          return (
            <g key={i}>
              <line x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={on > 0.5 ? C.gold : "rgba(243,233,220,.22)"} strokeWidth={on > 0.5 ? 4 : 2.5} opacity={0.5 + 0.5 * on} />
              {on > 0.5 ? <circle cx={A.x + (B.x - A.x) * k} cy={A.y + (B.y - A.y) * k} r={7} fill={C.flame} /> : null}
            </g>
          );
        })}
        {NODES.map((n) => {
          const on = lit(n.id);
          return (
            <g key={n.id}>
              {on > 0 ? <circle cx={n.x} cy={n.y} r={n.r + 26 * on} fill="rgba(232,163,61,.16)" /> : null}
              <circle cx={n.x} cy={n.y} r={n.r} fill={on > 0.5 ? "#3A2A1A" : "#1C140E"} stroke={on > 0.5 ? C.gold : "rgba(243,233,220,.25)"} strokeWidth={3} />
            </g>
          );
        })}
      </svg>
      {NODES.map((n) => (
        <div key={n.id} style={{ position: "absolute", left: n.x - n.r + 8, top: n.y - n.r, width: 2 * n.r - 16, height: 2 * n.r, display: "grid", placeItems: "center", textAlign: "center", lineHeight: 1.15, fontFamily: F.sans, fontSize: n.id === "engine" ? 28 : 24, fontWeight: 600, color: lit(n.id) > 0.5 ? C.flame : C.muted, opacity: g }}>{n.label}</div>
      ))}
      <div style={{ position: "absolute", left: 1030, top: 156, width: 780, textAlign: "center", fontFamily: F.sans, fontSize: 28, color: C.cream, opacity: webOnly + all > 0 ? 1 : 0 }}>
        {all > 0 ? "A change to the engine: everything that depends on it runs" : "A change to the site: only the web and end-to-end tests run"}
      </div>
      </Leave>
    </Backdrop>
  );
};
