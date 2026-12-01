// Pieces the scenes share that sit on the stage: the table as a backdrop, an honest tag, a screen on a device.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { fade, prog } from "./lib";
import type { Look } from "./stage/gl";
import { lightUp } from "./stage/look";
import { PLATES, type PlateId } from "./stage/plates";
import { Stage } from "./stage/Stage";
import { C, F, FPS } from "./theme";

/** The table as a quiet background for cards and footage: the lamps burning low, the camera drifting slowly.
 *  `side` keeps only one half of the table lit ("R": the left stays dark, as it does for someone with neglect). */
export const Backdrop: React.FC<{
  plate?: PlateId; level?: number; exposure?: number; blur?: number; dim?: number; side?: "R" | "both"; quiet?: number;
  view?: { cx?: number; cy?: number; from?: number; to?: number; drift?: number }; look?: Partial<Look>; children?: React.ReactNode;
}> = ({ plate = "hero", level = 0.8, exposure = 0.9, blur = 0, dim = 0.25, side = "both", quiet = 0, view = {}, look = {}, children }) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const { durationInFrames } = useVideoConfig();
  const p = frame / durationInFrames;
  const meta = PLATES[plate];
  const l = lightUp(meta, t + 40, (i) => (side === "R" && meta.lamps[i].side === "L" ? 0 : level), {
    w: { moon: 0.4, bokeh: 0.5 }, exposure, zoom: (view.from ?? 1.04) + ((view.to ?? 1.09) - (view.from ?? 1.04)) * p, cx: view.cx ?? 960, cy: view.cy ?? 470,
    drift: [(view.drift ?? 14) * (p - 0.5), 0], quiet: quiet > 0 ? { edge: 950, soft: 80, amount: quiet } : undefined, ...look,
  });
  return (
    <AbsoluteFill>
      <Stage plate={plate} look={{ ...l, soften: blur }} res={blur >= 4 ? 0.5 : 1} />
      {dim > 0 ? <AbsoluteFill style={{ background: `rgba(9,6,4,${dim})` }} /> : null}
      {children}
    </AbsoluteFill>
  );
};

/** A window onto a plate: the same lit table, framed like a photograph. (px, py) is the plate point at its
 *  centre, and `scale` how big the plate is drawn (1 = full size). */
export const PlateWindow: React.FC<{
  plate: PlateId; look: Look; x: number; y: number; w: number; h: number; scale: number; px: number; py: number; at?: number; radius?: number; children?: React.ReactNode;
}> = ({ plate, look, x, y, w, h, scale, px, py, at = 0, radius = 24, children }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, at, 0.7);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: radius, overflow: "hidden", opacity: a, transform: `translateY(${(1 - a) * 24}px)`, boxShadow: "0 30px 90px rgba(0,0,0,.55), 0 0 0 1.5px rgba(243,233,220,.16)" }}>
      <div style={{ position: "absolute", left: w / 2 - px * scale, top: h / 2 - py * scale, width: 1920, height: 1080, transformOrigin: "0 0", transform: `scale(${scale})` }}>
        <Stage plate={plate} look={look} res={scale <= 0.6 ? 0.6 : 1} />
      </div>
      {children}
    </div>
  );
};

/** A small honest label: what a picture is. Sits in a corner, out of the way. */
export const Tag: React.FC<{ at?: number; x?: number; right?: number; y: number; tone?: "gold" | "quiet"; children: React.ReactNode }> = ({ at = 0.3, x, right, y, tone = "quiet", children }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: x, right, top: y, display: "flex", alignItems: "center", gap: 10, padding: "8px 17px", borderRadius: 999, background: tone === "gold" ? "rgba(60,40,16,.74)" : "rgba(20,14,10,.72)", border: `1.5px solid ${tone === "gold" ? "rgba(232,163,61,.55)" : "rgba(243,233,220,.16)"}`, fontFamily: F.sans, fontSize: 23, fontWeight: 500, color: tone === "gold" ? C.gold : C.muted, whiteSpace: "nowrap", ...fade(frame, at, 0.5) }}>
      <i style={{ width: 8, height: 8, borderRadius: 8, background: tone === "gold" ? C.gold : C.terra }} />
      {children}
    </div>
  );
};

/** The CSS transform that lays a w x h box onto four points of a plate (top left, top right, bottom right, bottom left). */
export const quadMatrix = (w: number, h: number, q: number[][]) => {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, hh = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`;
};
/** Where a point (u, v from 0 to 1) of that box lands on the plate. */
export const quadPoint = (q: number[][], u: number, v: number): [number, number] => {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, hh = (dx1 * sy - sx * dy1) / det;
  const k = g * u + hh * v + 1;
  return [((x1 - x0 + g * x1) * u + (x3 - x0 + hh * x3) * v + x0) / k, ((y1 - y0 + g * y1) * u + (y3 - y0 + hh * y3) * v + y0) / k];
};

/** Anything drawn flat (a screenshot, a live page) laid onto a surface in the plate: a screen, a sheet of paper. */
export const OnQuad: React.FC<{ corners: number[][]; w: number; h: number; opacity?: number; glow?: number; radius?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ corners, w, h, opacity = 1, glow = 0, radius = 0, children, style }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: quadMatrix(w, h, corners), opacity, overflow: "hidden", borderRadius: radius, boxShadow: glow > 0 ? `0 0 ${90 * glow}px rgba(255,238,214,${0.22 * glow})` : undefined, ...style }}>{children}</div>
);
