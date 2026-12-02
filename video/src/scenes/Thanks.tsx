// The credits: who shaped Purna, with their titles, set like a film's credits on the table. Named only with
// written permission; the rest by role. Laid out from src/research.json, however many people it lists: when
// the list grows past the screen, it rolls slowly upward.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { leaving, useExit } from "../clock";
import { inOut, prog } from "../lib";
import { Backdrop } from "../kit";
import { Hairline, Lamp } from "../motion";
import { RESEARCH, type Person } from "../research";
import type { SceneScript } from "../script";
import { C, F, FPS } from "../theme";
import { HALO, Line, soft, Text } from "../ui";

/** When each credit arrives (seconds): the sound cue for it uses the same numbers (scripts/score.py). */
export const creditAt = (i: number, n: number) => 0.7 + i * Math.min(0.3, 3.6 / n);

const Credit: React.FC<{ p: Person; i: number; n: number; w: number; h: number; big: boolean }> = ({ p, i, n, w, h, big }) => {
  const frame = useCurrentFrame();
  const t0 = creditAt(i, n), a = prog(frame, t0 + 0.12, 0.6), o = useExit(1 + (i % 4));
  return (
    <div style={{ width: w, height: h, display: "flex", gap: big ? 18 : 14, ...leaving(o) }}>
      <Lamp at={t0} s={big ? 4.6 : 3.6} i={i} style={{ marginTop: big ? -4 : -2 }} />
      <div style={{ overflow: "hidden", paddingBottom: 8, flex: 1 }}>
        <div style={{ transform: `translateY(${(1 - a) * 60}px)`, opacity: a, textShadow: HALO }}>
          <div style={big ? { ...soft, fontSize: 38, fontWeight: 600, lineHeight: 1.1, color: C.gold } : { fontFamily: F.sans, fontSize: 27, fontWeight: 700, lineHeight: 1.2, color: C.cream }}>{p.name}</div>
          <div style={{ fontFamily: F.sans, fontSize: big ? 23 : 22, lineHeight: 1.32, color: big ? C.cream : C.muted, opacity: big ? 0.88 : 1, marginTop: big ? 10 : 6 }}>{p.role}</div>
        </div>
      </div>
    </div>
  );
};

export const Thanks: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const named = RESEARCH.people.filter((p) => p.named), others = RESEARCH.people.filter((p) => !p.named);
  const n = named.length + others.length;
  const colsN = Math.max(1, Math.min(4, named.length)), rowsN = Math.ceil(named.length / colsN);
  const colsU = others.length <= 2 ? Math.max(1, others.length) : 3, rowsU = Math.ceil(others.length / colsU);
  const hN = 178, hU = 112, sep = named.length && others.length ? 56 : 0;
  const top = 196, height = rowsN * hN + sep + rowsU * hU;
  const room = 880 - top - 70;                                   // above the note and the captions
  const roll = Math.max(0, height - room) * prog(frame, 1.5, durationInFrames / FPS - 2.6, inOut);
  const wN = (1680 - 40 * (colsN - 1)) / colsN, wU = (1680 - 40 * (colsU - 1)) / colsU;
  return (
    <Backdrop level={0.9} exposure={0.8} blur={6} dim={0.5} view={{ cx: 960, cy: 500, from: 1.06, to: 1.12 }}>
      <Line text="Shaped by the people who study neglect" from={0.2} x={120} y={62} w={1680} size={72} />
      <div style={{ position: "absolute", left: 0, top: 170, width: 1920, height: room + 40, overflow: "hidden", WebkitMaskImage: roll > 0 ? "linear-gradient(180deg, transparent, #000 5%, #000 92%, transparent)" : undefined }}>
        <div style={{ position: "absolute", left: 120, top: top - 170 - roll, width: 1680, display: "flex", flexWrap: "wrap", columnGap: 40 }}>
          {named.map((p, i) => <Credit key={"n" + i} p={p} i={i} n={n} w={wN} h={hN} big />)}
          {sep ? <svg width={1680} height={sep} style={{ overflow: "visible" }}><Hairline d={`M0 ${sep / 2 - 14} H1680`} at={creditAt(named.length, n) - 0.2} dur={1.2} width={1.2} opacity={0.45} /></svg> : null}
          {others.map((p, i) => <Credit key={"u" + i} p={p} i={named.length + i} n={n} w={wU} h={hU} big={false} />)}
        </div>
      </div>
      <Text at={creditAt(n, n) + 0.3} x={120} y={top + Math.min(height, room) + 28} w={1680} size={24} color={C.cream} align="center">Named with their written permission; the others by role until they agree. This is feedback on a design, not an endorsement of a product.</Text>
    </Backdrop>
  );
};
