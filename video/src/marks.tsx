// Circles drawn onto real footage, each with a plain label, so a viewer who knows nothing can see what is what.
// A ring draws itself (stroke-dashoffset), then the label follows along a short leader line.
import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { prog } from "./lib";
import { C, F } from "./theme";
import { SHADOW } from "./ui";

export type Side = "r" | "l" | "t" | "b";

/** One mark: an ellipse around (x, y) in frame pixels, and a label on one side. */
export const Mark: React.FC<{
  at: number; x: number; y: number; rx: number; ry?: number; color?: string;
  title: string; note?: string; side?: Side; w?: number; gap?: number; until?: number;
}> = ({ at, x, y, rx, ry = rx, color = C.gold, title, note, side = "r", w = 380, gap = 46, until }) => {
  const frame = useCurrentFrame();
  const draw = prog(frame, at, 0.7);
  const lab = prog(frame, at + 0.35, 0.5);
  const gone = until === undefined ? 0 : prog(frame, until, 0.4);
  if (draw <= 0 || gone >= 1) return null;
  // where the leader leaves the ring, and where the label sits
  const dir = { r: [1, 0], l: [-1, 0], t: [0, -1], b: [0, 1] }[side];
  const ax = x + dir[0] * rx, ay = y + dir[1] * ry;
  const bx = ax + dir[0] * gap, by = ay + dir[1] * gap;
  const box: React.CSSProperties =
    side === "r" ? { left: bx + 10, top: by - 30, width: w, textAlign: "left" } :
    side === "l" ? { left: bx - 10 - w, top: by - 30, width: w, textAlign: "right" } :
    side === "t" ? { left: bx - w / 2, top: by - 96, width: w, textAlign: "center" } :
                   { left: bx - w / 2, top: by + 8, width: w, textAlign: "center" };
  const ring = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: 1 - gone, pointerEvents: "none" }}>
      <svg style={{ position: "absolute", inset: 0, overflow: "visible" }} width="100%" height="100%">
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke="rgba(10,6,4,.55)" strokeWidth={9}
          strokeDasharray={ring} strokeDashoffset={ring * (1 - draw)}  />
        <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="none" stroke={color} strokeWidth={4.5} strokeLinecap="round"
          strokeDasharray={ring} strokeDashoffset={ring * (1 - draw)}
          style={{ filter: `drop-shadow(0 0 6px ${color})` }} />
        <line x1={ax} y1={ay} x2={ax + (bx - ax) * lab} y2={ay + (by - ay) * lab} stroke={color} strokeWidth={3} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", ...box, opacity: lab, transform: `translateY(${(1 - lab) * 10}px)`, textShadow: SHADOW }}>
        <div style={{ fontFamily: F.sans, fontWeight: 700, fontSize: 34, lineHeight: 1.15, color }}>{title}</div>
        {note ? <div style={{ fontFamily: F.sans, fontSize: 26, lineHeight: 1.3, color: C.cream, marginTop: 4 }}>{note}</div> : null}
      </div>
    </div>
  );
};

/** A round magnifier: a zoomed piece of a still, so a small detail (the missing piece of rim) can be seen. */
export const Magnifier: React.FC<{
  at: number; src: string; srcW: number; srcH: number; sx: number; sy: number; zoom: number;
  x: number; y: number; size: number; color?: string; from?: [number, number];
}> = ({ at, src, srcW, srcH, sx, sy, zoom, x, y, size, color = C.terra, from }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.6);
  if (p <= 0) return null;
  const s = zoom;
  return (
    <>
      {from ? (
        <svg style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }} width="100%" height="100%">
          <line x1={from[0]} y1={from[1]} x2={from[0] + (x + size / 2 - from[0]) * p} y2={from[1] + (y + size / 2 - from[1]) * p}
            stroke={color} strokeWidth={3} strokeDasharray="2 9" strokeLinecap="round" />
        </svg>
      ) : null}
      <div style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: "50%", overflow: "hidden",
        border: `5px solid ${color}`, boxShadow: `0 0 0 3px rgba(10,6,4,.6), 0 18px 50px rgba(0,0,0,.6), 0 0 22px ${color}`,
        opacity: p, transform: `scale(${0.85 + 0.15 * p})` }}>
        <Img src={staticFile(src)} style={{ position: "absolute", width: srcW * s, height: srcH * s,
          left: size / 2 - sx * s, top: size / 2 - sy * s, maxWidth: "none" }} />
      </div>
    </>
  );
};
