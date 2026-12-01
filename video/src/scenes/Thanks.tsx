// The credits: who shaped Purna, with their titles. Named only with written permission; the rest by role.
// The cards are laid out from src/research.json, however many people it lists.
import React from "react";
import { useCurrentFrame } from "remotion";
import { prog } from "../lib";
import { Backdrop } from "../kit";
import { RESEARCH, type Person } from "../research";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, GLASS, Line, Text } from "../ui";

/** When each credit arrives (seconds): the sound cue for it uses the same numbers (scripts/score.py). */
export const creditAt = (i: number, n: number) => 0.7 + i * Math.min(0.3, 3.6 / n);

const Card: React.FC<{ p: Person; i: number; n: number; h: number; big: boolean }> = ({ p, i, n, h, big }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, creditAt(i, n), 0.55);
  const k = big ? 1 : 0.86;
  return (
    <div style={{ position: "relative", height: h, borderRadius: 20, padding: `${24 * k}px ${22 * k}px 0 ${86 * k}px`, ...GLASS, borderColor: p.named ? "rgba(232,163,61,.6)" : "rgba(243,233,220,.12)", opacity: a, transform: `perspective(1200px) rotateX(${(1 - a) * 28}deg) translateY(${(1 - a) * 22}px)`, transformOrigin: "50% 0%", overflow: "hidden" }}>
      <svg viewBox="-12 -12 24 20" width={56 * k} height={47 * k} style={{ position: "absolute", left: 18 * k, top: 28 * k, overflow: "visible" }}><DiyaDefs /><Diya x={0} y={2} s={1.6} lit={prog(frame, creditAt(i, n) + 0.25, 0.5)} sway={Math.sin(frame / 8 + i) * 3} /></svg>
      <div style={{ fontFamily: F.sans, fontSize: big ? 31 : 28, fontWeight: 700, color: p.named ? C.gold : C.cream, lineHeight: 1.18 }}>{p.name}</div>
      <div style={{ fontFamily: F.sans, fontSize: big ? 24 : 23, color: big ? C.cream : C.muted, opacity: big ? 0.86 : 1, lineHeight: 1.32, marginTop: 8 * k }}>{p.role}</div>
    </div>
  );
};

export const Thanks: React.FC<{ s: SceneScript }> = () => {
  const named = RESEARCH.people.filter((p) => p.named), others = RESEARCH.people.filter((p) => !p.named);
  const n = named.length + others.length;
  const colsN = Math.max(1, Math.min(4, named.length)), rowsN = Math.ceil(named.length / colsN);
  const colsU = others.length <= 4 ? Math.max(1, others.length) : others.length <= 9 ? 3 : 4, rowsU = Math.ceil(others.length / colsU);
  const gap = 18, between = rowsN && rowsU ? 16 : 0;
  const room = 930 - 184 - 74 - gap * Math.max(0, rowsN + rowsU - 1) - between;
  const u = Math.min(170, room / (1.3 * rowsN + rowsU)), hN = 1.3 * u, hU = u;
  const end = 184 + rowsN * hN + rowsU * hU + gap * Math.max(0, rowsN + rowsU - 1) + between;
  return (
    <Backdrop level={0.9} exposure={0.8} blur={6} dim={0.46} view={{ cx: 960, cy: 500, from: 1.06, to: 1.12 }}>
      <Line text="Shaped by the people who study neglect" from={0.2} x={120} y={56} w={1680} size={72} />
      <div style={{ position: "absolute", left: 120, top: 184, width: 1680, display: "flex", flexDirection: "column", gap: gap + between }}>
        {named.length ? <div style={{ display: "grid", gridTemplateColumns: `repeat(${colsN}, 1fr)`, gap }}>{named.map((p, i) => <Card key={i} p={p} i={i} n={n} h={hN} big />)}</div> : null}
        {others.length ? <div style={{ display: "grid", gridTemplateColumns: `repeat(${colsU}, 1fr)`, gap }}>{others.map((p, i) => <Card key={i} p={p} i={named.length + i} n={n} h={hU} big={false} />)}</div> : null}
      </div>
      <Text at={creditAt(n, n) + 0.3} x={120} y={end + 26} w={1680} size={25} color={C.cream} align="center">Named with their written permission; the others by role until they agree. This is feedback on a design, not an endorsement of a product.</Text>
    </Backdrop>
  );
};
