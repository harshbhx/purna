// The name, and what stands behind it, before anything is explained.
import React from "react";
import { useCurrentFrame } from "remotion";
import { prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Chip, LightIn, Mark, Room, soft, Text } from "../ui";

export const Title: React.FC<{ s: SceneScript }> = () => {
  const frame = useCurrentFrame();
  const name = prog(frame, 0.55, 0.8);
  const deva = prog(frame, 1.0, 0.8);
  return (
    <LightIn>
      <Room glowX={0.5} glowY={0.3}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 120, display: "flex", justifyContent: "center" }}><Mark size={150} at={0.25} /></div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 40 }}>
          <span style={{ ...soft, fontSize: 210, lineHeight: 1, color: C.cream, opacity: name, transform: `translateY(${(1 - name) * 30}px)`, display: "inline-block" }}>Purna</span>
          <span lang="hi" style={{ fontFamily: F.deva, fontSize: 104, color: C.muted, opacity: deva }}>पूर्ण</span>
        </div>
        <Text at={1.2} x={0} y={560} w={1920} align="center" size={46} color={C.cream}>Practice noticing the left side, at home.</Text>
        <div style={{ position: "absolute", left: 0, right: 0, top: 690, display: "flex", justifyContent: "center", gap: 22, flexWrap: "wrap", padding: "0 140px" }}>
          <Chip at={1.9} strong="Planned">with the Devpost skill pack</Chip>
          <Chip at={2.2} strong="Built">with CLAD + the Lens Studio MCP</Chip>
          <Chip at={2.5} strong="Shaped">by 9 neglect researchers</Chip>
        </div>
      </Room>
    </LightIn>
  );
};
