// The report card, as the Lens draws it: a ring moves to each of its four tiles as it is named.
import React from "react";
import { staticFile, useCurrentFrame } from "remotion";
import { at, inOut, lerp, prog } from "../lib";
import { Backdrop, Tag } from "../kit";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Line, SHADOW, soft } from "../ui";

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
      {TILES.map((t, i) => {
        const p = prog(frame, times[i], 0.5), on = cur === i ? 1 : 0.6;
        return (
          <div key={t.name} style={{ position: "absolute", left: 124, top: 276 + i * 118, display: "flex", alignItems: "center", gap: 24, opacity: p * on, transform: `translateY(${(1 - p) * 16}px)`, textShadow: SHADOW }}>
            <span style={{ width: 60, height: 60, borderRadius: 60, border: `2.5px solid ${C.gold}`, background: cur === i ? "rgba(232,163,61,.2)" : "rgba(20,14,10,.5)", display: "grid", placeItems: "center", ...soft, fontSize: 31, color: C.gold }}>{i + 1}</span>
            <span style={{ fontFamily: F.sans, fontSize: 46, color: C.cream }}>{t.name}</span>
          </div>
        );
      })}
      <Tag at={0.5} x={X} y={Y - 62}>Lens Studio Preview · the report card</Tag>
      <div style={{ position: "absolute", left: X, top: Y, width: CROP.w * K, height: CROP.h * K, borderRadius: 26, overflow: "hidden", opacity: a, transform: `translateY(${(1 - a) * 26}px)`, boxShadow: "0 40px 110px rgba(0,0,0,.6), 0 0 0 1.5px rgba(232,163,61,.34), 0 0 90px rgba(232,163,61,.10)" }}>
        <img src={staticFile("img/report-card.jpg")} style={{ position: "absolute", width: 1100 * K, height: 1100 * K, left: -CROP.x * K, top: -CROP.y * K }} />
        <div style={{ position: "absolute", left: (box[0] - CROP.x) * K, top: (box[1] - CROP.y) * K, width: box[2] * K, height: box[3] * K, borderRadius: 16, border: `3px solid ${C.gold}`, boxShadow: "0 0 26px rgba(232,163,61,.55), inset 0 0 18px rgba(232,163,61,.18)", opacity: ring }} />
      </div>
    </Backdrop>
  );
};
