// The credits: who shaped Purna, with their titles. Named only with written permission; the rest by role.
import React from "react";
import { useCurrentFrame } from "remotion";
import { prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Diya, DiyaDefs, Line, Room, Text } from "../ui";

const PEOPLE: { name: string; role: string; named?: boolean }[] = [
  { name: "Dr. Ivan De Boi and colleagues", role: "Postdoctoral Research Fellow (FWO), University of Antwerp", named: true },
  { name: "Dr. Peii (Peggy) Chen", role: "Kessler Foundation, Center for Stroke Rehabilitation Research", named: true },
  { name: "Dr. Brigitte Kaufmann", role: "Project Leader, SNSF Ambizione, University of Lucerne", named: true },
  { name: "A neuropsychologist", role: "who leads a neurovisual rehabilitation service" },
  { name: "A cognitive neuropsychologist", role: "at a German university hospital, studying apraxia and neglect" },
  { name: "A neuropsychologist", role: "at an Italian university, who validated the Mean Position of Hits" },
  { name: "A rehabilitation physician", role: "deputy head of a neurological rehabilitation department" },
  { name: "A senior lecturer in psychology", role: "at a UK university, who builds open tools for cancellation tests" },
  { name: "A neuropsychologist", role: "at a Dutch university, studying XR training for neglect" },
];

export const Thanks: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  return (
    <Room glowX={0.5} glowY={0.2}>
      <Line text="Shaped by the people who study neglect" from={0.2} x={120} y={60} w={1680} size={70} />
      <div style={{ position: "absolute", left: 120, top: 190, width: 1680, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20 }}>
        {PEOPLE.map((p, i) => {
          const a = prog(frame, 0.7 + i * 0.32, 0.55);
          return (
            <div key={i} style={{ position: "relative", height: 196, borderRadius: 20, padding: "22px 24px 0 92px", background: `rgba(243,233,220,${0.03 + 0.04 * a})`, border: `1.5px solid ${p.named ? "rgba(232,163,61,.5)" : C.line}`, opacity: a, transform: `perspective(1200px) rotateX(${(1 - a) * 28}deg) translateY(${(1 - a) * 22}px)`, transformOrigin: "50% 0%" }}>
              <svg viewBox="-12 -12 24 20" width={60} height={50} style={{ position: "absolute", left: 18, top: 26, overflow: "visible" }}><DiyaDefs /><Diya x={0} y={2} s={1.6} lit={prog(frame, 0.95 + i * 0.32, 0.5)} sway={Math.sin(frame / 8 + i) * 3} /></svg>
              <div style={{ fontFamily: F.sans, fontSize: 29, fontWeight: 700, color: p.named ? C.gold : C.cream, lineHeight: 1.2 }}>{p.name}</div>
              <div style={{ fontFamily: F.sans, fontSize: 24, color: C.muted, lineHeight: 1.35, marginTop: 8 }}>{p.role}</div>
            </div>
          );
        })}
      </div>
      <Text at={3.8} x={120} y={866} w={1680} size={22} color={C.dim} align="center">Named with written permission; the others by their role until they agree. Feedback on a design, not an endorsement.</Text>
    </Room>
  );
};
