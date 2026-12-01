// The report card, as the Lens draws it: the camera visits each of its four tiles as it is named.
import React from "react";
import { staticFile, useCurrentFrame } from "remotion";
import { at, inOut, lerp, prog } from "../lib";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Label, Line, Room } from "../ui";

// Tile centres in the 1100 px screenshot (docs/img/lens/report-card.jpg).
const TILES: { word: string; x: number; y: number; name: string }[] = [
  { word: "left and right", x: 370, y: 540, name: "Left and right" },
  { word: "chipped lamps", x: 725, y: 535, name: "Chipped lamps" },
  { word: "search order", x: 365, y: 670, name: "Search order" },
  { word: "head turn", x: 735, y: 660, name: "Head turn" },
];

export const Report: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const times = TILES.map((t) => at(s, 0, t.word));
  // the camera: whole card, then each tile in turn, then back out
  let cx = 550, cy = 600, z = 1;
  TILES.forEach((t, i) => {
    const p = prog(frame, times[i] - 0.15, 0.5, inOut);
    if (p > 0) { cx = lerp(cx, t.x, p); cy = lerp(cy, t.y, p); z = lerp(z, 1.75, p); }
  });
  const back = prog(frame, times[3] + 1.3, 0.7, inOut);
  cx = lerp(cx, 550, back); cy = lerp(cy, 600, back); z = lerp(z, 1, back);
  const S = 900;
  return (
    <Room glowX={0.7}>
      <div style={{ position: "absolute", left: 930, top: 70, width: S, height: S, borderRadius: 28, overflow: "hidden", boxShadow: "0 30px 90px rgba(0,0,0,.55), 0 0 0 1.5px rgba(232,163,61,.28)" }}>
        <img src={staticFile("img/report-card.jpg")} style={{ position: "absolute", width: S * z, height: S * z, left: S / 2 - (cx / 1100) * S * z, top: S / 2 - (cy / 1100) * S * z }} />
      </div>
      <Label at={0.3} x={954} y={94}>Lens Studio Preview · the report card</Label>
      <Line text="Plain numbers." from={0.3} y={150} w={760} size={84} />
      {TILES.map((t, i) => {
        const p = prog(frame, times[i], 0.5);
        return (
          <div key={t.name} style={{ position: "absolute", left: 124, top: 330 + i * 120, display: "flex", alignItems: "center", gap: 22, opacity: p, transform: `translateY(${(1 - p) * 16}px)` }}>
            <span style={{ width: 54, height: 54, borderRadius: 54, border: `2.5px solid ${C.gold}`, display: "grid", placeItems: "center", fontFamily: F.display, fontSize: 28, color: C.gold }}>{i + 1}</span>
            <span style={{ fontFamily: F.sans, fontSize: 44, color: C.cream }}>{t.name}</span>
          </div>
        );
      })}
    </Room>
  );
};
