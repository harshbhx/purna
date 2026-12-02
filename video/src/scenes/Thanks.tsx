// The end of the story of how it was made: Purna wasn't built alone. Three strands, research, feedback and
// engineering, draw in and meet in one lamp; then the credits, the people who shaped it, with their titles.
// Named only with written permission; the rest by role. Everything is laid out from src/research.json, and
// when the list grows past the room it has, it rolls slowly upward.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { leaving, useExit } from "../clock";
import { cue, inOut, prog } from "../lib";
import { Backdrop } from "../kit";
import { Hairline, Ink, Lamp, LampMark, Leave } from "../motion";
import { RESEARCH, TOKENS, type Person } from "../research";
import type { SceneScript } from "../script";
import { C, F, FPS } from "../theme";
import { HALO, Line, soft, Text } from "../ui";

/** When the credits start (seconds into the scene): just after the second line begins. scripts/score.py uses it too. */
export const creditsFrom = (s: SceneScript) => cue(s, 1) + 0.5;
/** When each credit arrives: the sound cue for it uses the same numbers (scripts/score.py). */
export const creditAt = (i: number, n: number, t0: number) => t0 + i * Math.min(0.28, 3.4 / n);

const STRANDS: { y: number; n: number; what: string; who: string }[] = [
  { y: 210, n: TOKENS.sources, what: "findings from research", who: "Research" },
  { y: 286, n: TOKENS.repliers, what: "researchers and clinicians", who: "Feedback" },
  { y: 362, n: TOKENS.tests, what: "automated tests", who: "Engineering" },
];
const MEET: [number, number] = [1470, 286];

const Strand: React.FC<{ i: number; at: number }> = ({ i, at: t0 }) => {
  const frame = useCurrentFrame();
  const st = STRANDS[i], p = prog(frame, t0 + 0.15, 0.6);
  return (
    <div style={{ position: "absolute", left: 136, top: st.y - 54, display: "flex", alignItems: "baseline", gap: 14, opacity: p, transform: `translateX(${(1 - p) * -18}px)`, textShadow: HALO, whiteSpace: "nowrap" }}>
      <span style={{ ...soft, fontStyle: "italic", fontSize: 26, color: C.muted, width: 150 }}>{st.who}</span>
      <span style={{ ...soft, fontSize: 40, color: C.gold, fontVariantNumeric: "tabular-nums" }}>{st.n}</span>
      <span style={{ fontFamily: F.sans, fontSize: 26, color: C.cream }}>{st.what}</span>
    </div>
  );
};

const Credit: React.FC<{ p: Person; i: number; n: number; t0: number; w: number; h: number; big: boolean }> = ({ p, i, n, t0, w, h, big }) => {
  const frame = useCurrentFrame();
  const at = creditAt(i, n, t0), a = prog(frame, at + 0.12, 0.6), o = useExit(1 + (i % 4));
  return (
    <div style={{ width: w, height: h, display: "flex", gap: big ? 16 : 12, ...leaving(o) }}>
      <Lamp at={at} s={big ? 4.2 : 3.2} i={i} style={{ marginTop: big ? -4 : -2 }} />
      <div style={{ overflow: "hidden", paddingBottom: 8, flex: 1 }}>
        <div style={{ transform: `translateY(${(1 - a) * 60}px)`, opacity: a, textShadow: HALO }}>
          <div style={big ? { ...soft, fontSize: 32, fontWeight: 600, lineHeight: 1.1, color: C.gold } : { fontFamily: F.sans, fontSize: 23, fontWeight: 700, lineHeight: 1.2, color: C.cream }}>{p.name}</div>
          <div style={{ fontFamily: F.sans, fontSize: big ? 20 : 19, lineHeight: 1.3, color: big ? C.cream : C.muted, opacity: big ? 0.88 : 1, marginTop: big ? 8 : 4 }}>{p.role}</div>
        </div>
      </div>
    </div>
  );
};

export const Thanks: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const named = RESEARCH.people.filter((p) => p.named), others = RESEARCH.people.filter((p) => !p.named);
  const n = named.length + others.length, t0 = creditsFrom(s);
  const meet = cue(s, 0) + 1.6;                                   // the strands meet as the first line lands
  const colsN = Math.max(1, Math.min(4, named.length)), rowsN = Math.ceil(named.length / colsN);
  const colsU = others.length <= 3 ? Math.max(1, others.length) : 4, rowsU = Math.ceil(others.length / colsU);
  const hN = 136, hU = 92, sep = named.length && others.length ? 28 : 0;
  const top = 452, height = rowsN * hN + sep + rowsU * hU, room = 872 - top;
  const roll = Math.max(0, height - room) * prog(frame, t0 + 1.5, durationInFrames / FPS - t0 - 2.5, inOut);
  const wN = (1680 - 36 * (colsN - 1)) / colsN, wU = (1680 - 36 * (colsU - 1)) / colsU;
  const word = prog(frame, meet + 0.2, 0.7);
  return (
    <Backdrop level={0.9} exposure={0.8} blur={6} dim={0.54} view={{ cx: 960, cy: 420, from: 1.06, to: 1.12 }}>
      <Line text="Purna wasn't built alone." from={0.2} x={120} y={52} w={1680} size={72} />
      {/* research, feedback and engineering: three strands of light that meet in one lamp */}
      <Leave order={1}>
        <Ink>
          {STRANDS.map((st, i) => (
            <Hairline key={i} d={`M136 ${st.y} H880 C1120 ${st.y} 1200 ${MEET[1]} ${MEET[0] - 40} ${MEET[1]}`} at={0.5 + i * 0.35} dur={meet - 0.5 - i * 0.35} width={2} opacity={0.85} />
          ))}
          <LampMark x={MEET[0]} y={MEET[1] + 8} at={meet} s={5} />
        </Ink>
        {STRANDS.map((_, i) => <Strand key={i} i={i} at={0.5 + i * 0.35} />)}
        <div style={{ position: "absolute", left: MEET[0] + 52, top: MEET[1] - 52, ...soft, fontSize: 76, color: C.cream, opacity: word, transform: `translateX(${(1 - word) * -16}px)`, textShadow: HALO }}>Purna</div>
      </Leave>
      {/* the people who shaped it */}
      <div style={{ position: "absolute", left: 0, top: top - 20, width: 1920, height: room + 30, overflow: "hidden", WebkitMaskImage: roll > 0 ? "linear-gradient(180deg, transparent, #000 6%, #000 92%, transparent)" : undefined }}>
        <div style={{ position: "absolute", left: 120, top: 20 - roll, width: 1680, display: "flex", flexWrap: "wrap", columnGap: 36 }}>
          {named.map((p, i) => <Credit key={"n" + i} p={p} i={i} n={n} t0={t0} w={wN} h={hN} big />)}
          {sep ? <svg width={1680} height={sep} style={{ overflow: "visible" }}><Hairline d={`M0 ${sep / 2 - 10} H1680`} at={creditAt(named.length, n, t0) - 0.2} dur={1.2} width={1.2} opacity={0.4} /></svg> : null}
          {others.map((p, i) => <Credit key={"u" + i} p={p} i={named.length + i} n={n} t0={t0} w={wU} h={hU} big={false} />)}
        </div>
      </div>
      <Text at={creditAt(n, n, t0) + 0.2} x={120} y={top + Math.min(height, room) + 6} w={1680} size={22} color={C.cream} align="center">Thank you. Named with their written permission; the others by role until they agree. Feedback on a design, not an endorsement of a product.</Text>
    </Backdrop>
  );
};
