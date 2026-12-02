// The report card, as the Lens draws it: a ring moves to each of its four tiles as it is named.
import React from "react";
import { staticFile, useCurrentFrame } from "remotion";
import { at, inOut, lerp, prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Feather, Leave } from "../motion";
import { HALO, Line, soft } from "../ui";

// The card inside the 1100 px Preview screenshot (docs/img/lens/report-card.jpg), and its four tiles.
const CROP = { x: 110, y: 420, w: 880, h: 480 };
const TILES: { word: string; name: string; box: [number, number, number, number] }[] = [
  { word: "left and right", name: "Left and right", box: [228, 456, 282, 152] },
  { word: "chipped lamps", name: "Chipped lamps", box: [612, 456, 234, 126] },
  { word: "search order", name: "Search order", box: [240, 614, 240, 116] },
  { word: "head turn", name: "Head turn", box: [654, 614, 164, 88] },
];
const X = 900, Y = 262, K = 940 / CROP.w;

export const Report: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const times = TILES.map((t) => at(s, 0, t.word));
  let box = TILES[0].box.slice() as number[], cur = -1;
  TILES.forEach((t, i) => {
    const p = prog(frame, times[i] - 0.12, 0.42, inOut);
    if (p > 0) { box = box.map((v, k) => lerp(v, t.box[k], p)); cur = i; }
  });
  const a = prog(frame, 0.25, 0.7), ring = prog(frame, times[0] - 0.15, 0.35);
  return (
    <Backdrop level={0.7} exposure={0.75} blur={7} dim={0.42} view={{ cx: 500, from: 1.14, to: 1.18, drift: -12 }}>
      <Line text="Four plain numbers." from={0.3} y={92} w={760} size={76} />
      <Leave>
      {TILES.map((t, i) => {
        const p = prog(frame, times[i], 0.5), on = cur === i ? 1 : 0.42;
        return (
          <div key={t.name} style={{ position: "absolute", left: 124, top: 270 + i * 118, display: "flex", alignItems: "baseline", gap: 28, opacity: p * on, transform: `translateX(${(1 - p) * -24}px)`, textShadow: HALO }}>
            <span style={{ width: 44, ...soft, fontSize: 64, lineHeight: 1, color: C.gold, fontVariantNumeric: "tabular-nums" }}>{i + 1}</span>
            <span style={{ fontFamily: F.sans, fontSize: 46, color: C.cream }}>{t.name}</span>
          </div>
        );
      })}
      </Leave>
      <Tag at={0.5} x={X + 20} y={Y - 56}>Lens Studio Preview · the report card</Tag>
      <Feather x={X} y={Y} w={CROP.w * K} h={CROP.h * K} at={0.2} edge={0.06} origin={[0.2, 0.3]}>
        <img src={staticFile("img/report-card.jpg")} style={{ position: "absolute", width: 1100 * K, height: 1100 * K, left: -CROP.x * K, top: -CROP.y * K }} />
        {/* a pool of light that moves to each tile as it is named; the rest of the card sinks back */}
        <div style={{ position: "absolute", inset: 0, opacity: ring, background: `radial-gradient(${box[2] * K * 0.75}px ${box[3] * K * 0.85}px at ${(box[0] + box[2] / 2 - CROP.x) * K}px ${(box[1] + box[3] / 2 - CROP.y) * K}px, transparent 70%, rgba(6,4,2,.6) 100%)` }} />
      </Feather>
    </Backdrop>
  );
};
