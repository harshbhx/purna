// What we read before building: the findings in docs/10-RESEARCH.md, counted by theme, with the sources
// drifting past underneath. Everything comes from src/research.json ("sources"), so a new finding is one edit.
import React from "react";
import { useCurrentFrame } from "remotion";
import { inOut, prog } from "../lib";
import { Backdrop } from "../kit";
import { Hairline, Ink, LampMark, Leave } from "../motion";
import { RESEARCH } from "../research";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Count, HALO, Line, soft, TagView } from "../ui";

const S = RESEARCH.sources;
const X0 = 1010, Y0 = 236;

/** One theme of the reading: a lamp catches, the theme rises in beside it, its count fills in. */
const Theme: React.FC<{ name: string; n: number; at: number; y: number; h: number }> = ({ name, n, at: t0, y, h }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, t0 + 0.1, 0.55);
  return (
    <div style={{ position: "absolute", left: X0 + 44, top: y - h / 2, width: 1800 - X0 - 44, height: h, display: "flex", alignItems: "center", justifyContent: "space-between", textShadow: HALO }}>
      <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: 4 }}>
        <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 105}%)`, ...soft, fontWeight: 480, fontSize: Math.min(38, h * 0.42), color: C.cream }}>{name}</span>
      </span>
      <span style={{ ...soft, fontSize: Math.min(44, h * 0.5), color: C.gold, fontVariantNumeric: "tabular-nums", opacity: p }}><Count at={t0 + 0.1} to={n} dur={0.6} /></span>
    </div>
  );
};

/** The sources, drifting past slowly in two rows: texture, not something to read word by word. */
const Drift: React.FC<{ y: number; dir: 1 | -1; items: string[]; at: number }> = ({ y, dir, items, at: t0 }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, t0, 1.0);
  const x = dir * (frame * 1.1) - (dir > 0 ? 900 : 0);
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1920, overflow: "hidden", opacity: 0.55 * a, WebkitMaskImage: "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)" }}>
      <div style={{ display: "flex", width: "max-content", gap: 56, transform: `translateX(${x}px)`, ...soft, fontStyle: "italic", fontWeight: 400, fontSize: 28, color: C.muted, whiteSpace: "nowrap", textShadow: HALO }}>
        {[...items, ...items, ...items].map((c, i) => <span key={i}>{c}</span>)}
      </div>
    </div>
  );
};

export const Research: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const g = S.groups, k = g.length;
  const h = Math.min(88, 470 / Math.max(1, k));
  const when = (i: number) => 1.1 + i * Math.min(0.55, 3.6 / Math.max(1, k));
  const big = prog(frame, 0.6, 0.8, inOut);
  const half = Math.ceil(S.cited.length / 2);
  return (
    <Backdrop level={0.6} exposure={0.72} blur={8} dim={0.56} view={{ cx: 960, cy: 360, from: 1.1, to: 1.16, drift: -12 }}>
      <Line text="We started with the research." from={0.2} y={76} w={1700} size={80} />
      <Leave order={2}>
        <Drift y={782} dir={-1} items={S.cited.slice(0, half)} at={1.2} />
        <Drift y={840} dir={1} items={S.cited.slice(half)} at={1.6} />
      </Leave>
      <Leave order={1}>
        <div style={{ position: "absolute", left: 116, top: 196, ...soft, fontSize: 250, lineHeight: 1, color: C.gold, opacity: big, transform: `translateY(${(1 - big) * 24}px)`, textShadow: HALO, fontVariantNumeric: "tabular-nums" }}>
          <Count at={0.6} to={S.total} dur={1.6} />
        </div>
        <div style={{ position: "absolute", left: 128, top: 470, width: 640, fontFamily: F.sans, fontSize: 34, lineHeight: 1.3, color: C.cream, opacity: prog(frame, 1.0, 0.6), textShadow: HALO }}>findings from published research, each one written down with its source</div>
        <TagView at={1.6} x={128} y={606}>{S.where}, in the repository</TagView>
        <Ink>
          <Hairline d={`M${X0} ${Y0 - h / 2 - 6} V${Y0 + (k - 1) * h + h / 2}`} at={0.9} dur={1.6} width={1.2} opacity={0.35} />
          {g.map((_, i) => <Hairline key={i} d={`M${X0 + 44} ${Y0 + i * h + h / 2} H1800`} at={when(i) + 0.1} dur={0.7} width={1} opacity={0.2} glow={false} />)}
          {g.map((_, i) => <LampMark key={i} x={X0} y={Y0 + i * h + 8} at={when(i)} s={3.2} i={i} />)}
        </Ink>
        {g.map(([name, n], i) => <Theme key={name} name={name} n={n} at={when(i)} y={Y0 + i * h} h={h} />)}
      </Leave>
    </Backdrop>
  );
};
