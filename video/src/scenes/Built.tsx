// Built like a product: the tests on every change, and all of it open.
import React from "react";
import { useCurrentFrame } from "remotion";
import { cue, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Chip, Room, soft, Text } from "../ui";

const CHECKS = ["Core logic + patient bench", "Purna Family: Worker, D1, web", "End to end: Chrome, phone + desktop", "Shell scripts"];

export const Built: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, 0.3, 1.6);
  return (
    <Room glowX={0.3}>
      <div style={{ position: "absolute", left: 120, top: 120, ...soft, fontSize: 300, lineHeight: 1, color: C.gold, fontVariantNumeric: "tabular-nums", opacity: Math.min(1, p * 3) }}>{Math.round(381 * (0.5 + 0.5 * p))}</div>
      <Text at={0.6} x={128} y={450} w={760} size={40} color={C.cream}>automated tests on every change</Text>
      <div style={{ position: "absolute", left: 120, top: 560, width: 820, display: "flex", flexWrap: "wrap", gap: 16 }}>
        <Chip at={1.0} strong="135">engine and bench</Chip>
        <Chip at={1.2} strong="88">server</Chip>
        <Chip at={1.4} strong="93">web components</Chip>
        <Chip at={1.6} strong="65 × 2">end to end</Chip>
        <Chip at={1.8} strong="99%">of the engine's lines</Chip>
        <Chip at={2.0} strong="axe">light and dark</Chip>
      </div>
      <div style={{ position: "absolute", left: 1040, top: 170, width: 760, borderRadius: 24, background: C.night2, border: `1.5px solid ${C.line2}`, padding: "30px 36px", opacity: prog(frame, 0.8, 0.6) }}>
        <div style={{ fontFamily: F.sans, fontSize: 24, color: C.dim, marginBottom: 18 }}>github.com/harshbhx/purna · every pull request</div>
        {CHECKS.map((c, i) => {
          const q = prog(frame, 1.4 + i * 0.5, 0.4);
          return (
            <div key={c} style={{ display: "flex", alignItems: "center", gap: 20, padding: "16px 0", borderTop: i ? `1px solid ${C.line}` : undefined, fontFamily: F.sans, fontSize: 30, color: C.cream }}>
              <svg width={34} height={34} viewBox="0 0 34 34"><circle cx={17} cy={17} r={15} fill="none" stroke={q > 0.9 ? C.gold : C.line2} strokeWidth={3} /><path d="M10 17.5 L15 22 L24 12" fill="none" stroke={C.gold} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - q} /></svg>
              {c}
            </div>
          );
        })}
      </div>
      <Text at={cue(s, 1)} x={1040} y={640} w={760} size={46} color={C.gold} weight={600} style={{ fontFamily: F.display }}>All of it open source.</Text>
      <Text at={cue(s, 1) + 0.4} x={1042} y={710} w={760} size={28} color={C.muted}>MIT licence · the Lens, the engine, the site, the research notes</Text>
    </Room>
  );
};
