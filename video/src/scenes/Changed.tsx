// Every reply became a merged change: nine cards light in turn, and three researchers are thanked by name.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Line, Room, Text } from "../ui";

// family/web/src/lib/facts.ts: what each reply changed, and its pull request.
const CARDS: [number, string][] = [
  [139, "A sound check before the bell"],
  [141, "The attention map over time"],
  [143, "A field cut, never read as neglect"],
  [145, "Where the search began"],
  [149, "Marks you can move or undo"],
  [151, "The therapist sets the bell's loudness"],
  [153, "A denser table: 40 lamps"],
  [157, "The hand behind every pinch"],
  [164, "Plain odds; feedback co-designed"],
];

export const Changed: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const a = cue(s, 1) - 0.3, span = cue(s, 2) + 0.6 - a;
  return (
    <Room glowX={0.5}>
      <Line text="Every reply became a change." from={0.2} y={80} w={1700} size={80} />
      <div style={{ position: "absolute", left: 120, top: 230, width: 1680, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 22 }}>
        {CARDS.map(([pr, text], i) => {
          const p = prog(frame, a + (i / CARDS.length) * span, 0.5);
          return (
            <div key={pr} style={{ height: 150, borderRadius: 22, padding: "22px 28px", background: `rgba(243,233,220,${0.03 + 0.05 * p})`, border: `1.5px solid ${p > 0.6 ? "rgba(232,163,61,.5)" : C.line}`, opacity: 0.2 + 0.8 * p, transform: `translateY(${(1 - p) * 20}px)`, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <span style={{ fontFamily: F.sans, fontSize: 34, color: C.cream, lineHeight: 1.2 }}>{text}</span>
              <span style={{ fontFamily: "ui-monospace, monospace", fontSize: 24, color: C.gold }}>merged · #{pr}</span>
            </div>
          );
        })}
      </div>
      <Text at={cue(s, 2) + 0.4} x={120} y={772} w={1680} size={27} color={C.muted}>With thanks to Dr. Ivan De Boi (University of Antwerp), Dr. Peii Chen (Kessler Foundation) and Dr. Brigitte Kaufmann (University of Lucerne), named with permission. Feedback on a design, not an endorsement.</Text>
    </Room>
  );
};
