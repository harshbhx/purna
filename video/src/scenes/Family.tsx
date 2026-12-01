// One pinch sends the session home: the family's phone and the therapist's read-only view.
import React from "react";
import { staticFile, useCurrentFrame } from "remotion";
import { cue, inOut, lerp, prog } from "../lib";
import type { SceneScript } from "../script";
import { C } from "../theme";
import { Label, Line, Room, Text } from "../ui";

export const Family: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const ph = prog(frame, 0.6, 0.8);
  const tv = prog(frame, cue(s, 2) - 0.2, 0.8);
  const push = prog(frame, cue(s, 2) + 1.2, 3, inOut);
  return (
    <Room glowX={0.55}>
      <Line text="One pinch sends it home." from={0.2} y={90} w={1680} size={80} />
      {/* the family's phone: the left card of devpost/gallery/03-family-on-a-phone.png */}
      <div style={{ position: "absolute", left: 140, top: 250, width: 430, height: 640, borderRadius: 44, background: "#0E0906", padding: 14, boxShadow: "0 30px 90px rgba(0,0,0,.6)", opacity: ph, transform: `translateY(${(1 - ph) * 40}px)` }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 32, overflow: "hidden", position: "relative", background: "#F7F2EA" }}>
          <img src={staticFile("img/family.png")} style={{ position: "absolute", width: 1500 * 1.0, left: -318, top: -92 }} />
        </div>
      </div>
      <Text at={cue(s, 1) + 0.4} x={140} y={910} w={460} size={28} color={C.cream}>The family: one plain sentence, a trend</Text>
      {/* the therapist's view: devpost/gallery/04-therapist-view.png */}
      <div style={{ position: "absolute", left: 660, top: 250, width: 1140, height: 640, borderRadius: 24, overflow: "hidden", background: "#F7F2EA", boxShadow: "0 30px 90px rgba(0,0,0,.6)", opacity: tv, transform: `translateY(${(1 - tv) * 40}px)` }}>
        <img src={staticFile("img/therapist.png")} style={{ position: "absolute", width: 1500 * lerp(1.0, 1.22, push), left: lerp(-128, -300, push), top: lerp(-110, -250, push) }} />
      </div>
      {tv > 0 ? <Label at={cue(s, 2) + 0.5} x={1180} y={186}>Example view · simulated sessions, not a real person</Label> : null}
      <Text at={cue(s, 2) + 0.4} x={660} y={910} w={1140} size={28} color={C.cream}>The therapist: a 7-day read-only link with every number a cancellation test gives</Text>
    </Room>
  );
};
