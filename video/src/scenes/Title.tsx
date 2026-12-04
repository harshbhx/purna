// The name, beside one flame, and what stands behind it, before anything is explained.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { at, prog } from "../lib";
import { Tag } from "../kit";
import { TOKENS } from "../research";
import type { SceneScript } from "../script";
import { Stage } from "../stage/Stage";
import { catchLight, lightUp } from "../stage/look";
import { PLATES } from "../stage/plates";
import { C, F, FPS } from "../theme";
import { useExit, leaving } from "../clock";
import { Hairline, Ink, Lamp } from "../motion";
import { HALO, SHADOW, soft, Words } from "../ui";

/** One line of what stands behind Purna: a lamp catches, then the words rise out of the dark beside it. */
const Credit: React.FC<{ at: number; i: number; verb: string; children: React.ReactNode }> = ({ at, i, verb, children }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at + 0.12, 0.6), o = useExit(1 + i);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18, ...leaving(o) }}>
      <Lamp at={at} s={4.4} i={i} style={{ marginTop: -12 }} />
      <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: 6 }}>
        <span style={{ display: "inline-flex", alignItems: "baseline", gap: 14, transform: `translateY(${(1 - p) * 105}%)`, textShadow: HALO }}>
          <b style={{ ...soft, fontSize: 40, fontWeight: 600, color: C.gold }}>{verb}</b>
          <span style={{ fontFamily: F.sans, fontSize: 30, color: C.cream, opacity: 0.9 }}>{children}</span>
        </span>
      </span>
    </div>
  );
};

export const Title: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const look = lightUp(PLATES.macro, t, (i) => (i === 0 ? catchLight(t - 0.35) : 0.5 * prog(frame, 0.2, 2.5)), {
    w: { moon: 0.55, bokeh: 0.3 * prog(frame, 0.3, 2.5) }, exposure: 1.1, zoom: 1.0 + 0.07 * (t / 7), cx: 500, cy: 640, drift: [10 - 20 * (t / 7), 0],
  });
  const name = prog(frame, 0.85, 0.8), deva = prog(frame, 1.25, 0.8), o = useExit(0);
  return (
    <AbsoluteFill>
      <Stage plate="macro" look={look} />
      <div style={{ position: "absolute", left: 1040, top: 150, display: "flex", alignItems: "baseline", gap: 30, ...leaving(o) }}>
        <span style={{ display: "inline-block", overflow: "hidden", paddingBottom: 30, marginBottom: -30 }}>
          <span style={{ display: "inline-block", ...soft, fontSize: 196, lineHeight: 1, color: C.cream, transform: `translateY(${(1 - name) * 105}%)`, textShadow: SHADOW }}>Purna</span>
        </span>
        <span lang="hi" style={{ fontFamily: F.deva, fontSize: 92, color: C.gold, opacity: deva, textShadow: SHADOW }}>पूर्ण</span>
      </div>
      <div style={{ position: "absolute", left: 1048, top: 400, width: 800, ...soft, fontWeight: 460, fontSize: 50, lineHeight: 1.16, color: C.cream, textShadow: SHADOW, ...leaving(o) }}>
        <Words text="Practice for noticing the left side, at home, on Snap Spectacles." at={1.5} />
      </div>
      <Ink><Hairline d="M1048 600 H1560" at={2.35} dur={0.9} width={1.5} /></Ink>
      <div style={{ position: "absolute", left: 1040, top: 636, display: "flex", flexDirection: "column", gap: 22 }}>
        <Credit at={2.6} i={0} verb="Planned">with the Devpost skill pack</Credit>
        <Credit at={2.95} i={1} verb="Built">with CLAD and the Lens Studio MCP</Credit>
        <Credit at={at(s, 1, "Built on")} i={2} verb="Grounded">in {TOKENS.sources} findings from research</Credit>
        <Credit at={at(s, 1, "shaped")} i={3} verb="Shaped">by {TOKENS.repliers} researchers and clinicians</Credit>
      </div>
      <Tag right={56} y={48} at={1.4}>3D illustration</Tag>
    </AbsoluteFill>
  );
};
