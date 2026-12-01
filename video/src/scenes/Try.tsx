// Try a round in any browser: the landing page's twelve-lamp table, lit by a cursor.
import React from "react";
import { useCurrentFrame } from "remotion";
import { clamp01, lerp, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, LightIn, Line, Room, Text } from "../ui";

// The try-round layout: two rows of six, a whole and a chipped lamp in each pair (family/web/src/components/purna/try-round.tsx).
const COLS = [-26, -16, -6, 6, 16, 26], ROWS = [-5.5, 6];
const ITEMS = ROWS.flatMap((u, r) => COLS.map((x, c) => ({ x, u, whole: (c + r) % 2 === 0, chip: (c + r) % 4 === 1 ? "L" : "R" as "L" | "R" })));
const ORDER = ITEMS.map((it, i) => ({ ...it, i })).filter((it) => it.whole).sort((a, b) => b.x - a.x); // right to left

export const Try: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const win = prog(frame, 0.3, 0.7);
  const sx = (x: number) => 600 + x * 18, sy = (u: number) => 255 + u * 22;
  const t = frame / 30, T0 = 1.3, step = 0.42;
  const k = Math.min(ORDER.length - 1, Math.max(0, Math.floor((t - T0) / step)));
  const f = clamp01(((t - T0) / step) % 1 * 2);
  const prev = ORDER[Math.max(0, k - 1)], cur = ORDER[k];
  const cx = t < T0 ? 1100 : lerp(sx(prev.x), sx(cur.x), k === 0 ? 1 : f), cy = t < T0 ? 700 : lerp(sy(prev.u), sy(cur.u), k === 0 ? 1 : f) + 8;
  const done = prog(frame, T0 + step * ORDER.length + 0.1, 0.6);
  return (
    <LightIn>
      <Room glowX={0.55}>
        <Line text="Try a round. No glasses needed." from={0.3} y={80} w={1700} size={80} />
        <div style={{ position: "absolute", left: 160, top: 210, width: 1600, height: 640, borderRadius: 22, background: C.paper, overflow: "hidden", boxShadow: "0 30px 90px rgba(0,0,0,.55)", opacity: win, transform: `translateY(${(1 - win) * 30}px)` }}>
          <div style={{ height: 60, background: C.paper2, display: "flex", alignItems: "center", gap: 12, padding: "0 24px" }}>
            {[C.terra, C.gold, "#B9C48A"].map((c) => <i key={c} style={{ width: 14, height: 14, borderRadius: 14, background: c }} />)}
            <div style={{ marginLeft: 24, padding: "8px 22px", borderRadius: 10, background: C.paper, fontFamily: F.sans, fontSize: 24, color: "#6B5646" }}>purna.dualmindlab.tech</div>
          </div>
          <div style={{ position: "absolute", left: 40, top: 100, width: 1160, height: 500, borderRadius: 18, background: C.night }}>
            <svg viewBox="0 0 1160 500" width={1160} height={500} style={{ position: "absolute", inset: 0 }}>
              <DiyaDefs />
              <line x1={600} y1={40} x2={600} y2={460} stroke={C.line2} strokeDasharray="6 8" strokeWidth={2} />
              {ITEMS.map((it, i) => {
                const n = ORDER.findIndex((o) => o.i === i);
                const lit = it.whole && n >= 0 ? prog(frame, T0 + n * step + step * 0.5, 0.3) : 0;
                return <Diya key={i} x={sx(it.x)} y={sy(it.u)} s={8} chip={it.whole ? null : it.chip} lit={lit} sway={Math.sin(frame / 8 + i) * 3} />;
              })}
              <g transform={`translate(${cx} ${cy})`}><path d="M0 0 L0 30 L8 23 L14 36 L19 34 L13 21 L23 21 Z" fill={C.cream} stroke={C.ink} strokeWidth={2} /></g>
            </svg>
          </div>
          <div style={{ position: "absolute", left: 1230, top: 100, width: 330, height: 500, borderRadius: 18, background: "#FFFDF8", border: "1.5px solid #E3D7C5", padding: 28, opacity: done, fontFamily: F.sans, color: C.ink }}>
            <div style={{ fontFamily: F.display, fontSize: 32, lineHeight: 1.15 }}>You lit 6 of 6 whole lamps</div>
            <div style={{ marginTop: 26, fontSize: 21, color: "#6B5646" }}>Centre of Cancellation</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>0.00, in the middle</div>
            <div style={{ marginTop: 18, fontSize: 21, color: "#6B5646" }}>Search began</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>on the right</div>
            <div style={{ marginTop: 18, fontSize: 18, color: "#6B5646" }}>Worked out by the same code the glasses run. Nothing is sent.</div>
          </div>
        </div>
        <Text at={1.0} x={160} y={872} w={1600} size={30} color={C.cream} align="center">purna.dualmindlab.tech</Text>
      </Room>
    </LightIn>
  );
};
