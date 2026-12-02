// The film's motion language without boxes: things are drawn in light on the table, not placed in cards.
//   Hairline  a thin gold line that draws itself (rules, threads, leader lines)
//   Lamp      a small clay lamp that catches light: the marker for a list item, a credit, a step
//   Feather   footage or a picture with no frame: it opens like a pool of light and melts into the dark
//   useExit   every element leaves before the cut, so scene changes read as one movement
import React from "react";
import { useCurrentFrame } from "remotion";
import { leaving, useExit } from "./clock";
import { clamp01, prog } from "./lib";
import { catchLight } from "./stage/look";
import { C, FPS } from "./theme";
import { Diya, DiyaDefs } from "./ui";

/** A thin line of light that draws itself from its first point to its last. */
export const Hairline: React.FC<{ d: string; at: number; dur?: number; color?: string; width?: number; glow?: boolean; opacity?: number; dash?: string }> = ({ d, at, dur = 0.7, color = C.gold, width = 2, glow = true, opacity = 1, dash }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur);
  if (p <= 0) return null;
  return (
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={dash ?? "1 1"} strokeDashoffset={dash ? undefined : 1 - p}
      opacity={opacity * (dash ? p : 1)} style={glow ? { filter: `drop-shadow(0 0 6px rgba(232,163,61,.55))` } : undefined} />
  );
};

/** A whole-screen svg for hairlines and lamps, in film pixels. */
export const Ink: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; order?: number }> = ({ children, style, order = 1 }) => {
  const o = useExit(order);
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none", ...leaving(o), ...style }}>
      <DiyaDefs />
      {children}
    </svg>
  );
};

/** How lit a lamp is: it catches at `at` (a little flare, then steady). */
export const lampLevel = (frame: number, at: number) => clamp01(catchLight(frame / FPS - at) / 1.15);

/** A lamp marker drawn inside an Ink svg, at (x, y): it fades in unlit just before it catches. */
export const LampMark: React.FC<{ x: number; y: number; at: number; s?: number; i?: number }> = ({ x, y, at, s = 3.4, i = 0 }) => {
  const frame = useCurrentFrame();
  const a = prog(frame, at - 0.3, 0.3);
  if (a <= 0) return null;
  const lit = Math.max(0, catchLight(frame / FPS - at));
  return <Diya x={x} y={y} s={s} lit={Math.min(1.1, lit)} dim={a} sway={Math.sin(frame / 7 + i * 1.7) * 3} />;
};

/** A lamp marker as an inline element, for text layouts (width about 7 * s). */
export const Lamp: React.FC<{ at: number; s?: number; i?: number; style?: React.CSSProperties }> = ({ at, s = 4.6, i = 0, style }) => (
  <svg viewBox="-6 -8 12 11" width={12 * s} height={11 * s} style={{ overflow: "visible", flex: "none", ...style }}>
    <DiyaDefs />
    <LampMark x={0} y={0} at={at} s={1} i={i} />
  </svg>
);

/** Footage or a picture with no frame. It opens from `origin` (fractions of its box) like light spreading,
 *  then rests as a soft-edged pool that melts into the table. */
export const Feather: React.FC<{ x: number; y: number; w: number; h: number; at: number; dur?: number; origin?: [number, number]; edge?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ x, y, w, h, at, dur = 1.1, origin = [0.5, 0.5], edge = 0.12, children, style }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, dur);
  const o = useExit(1);
  if (p <= 0) return null;
  const r = 6 + p * 150;   // how far the light has spread, in % of the box
  const e = edge * 100;
  const iris = `radial-gradient(circle at ${origin[0] * 100}% ${origin[1] * 100}%, #000 ${Math.max(0, r - 30)}%, transparent ${r}%)`;
  const sx = `linear-gradient(90deg, transparent, #000 ${e}%, #000 ${100 - e}%, transparent)`;
  const sy = `linear-gradient(180deg, transparent, #000 ${e * 1.3}%, #000 ${100 - e * 1.3}%, transparent)`;
  const mask = `${iris}, ${sx}, ${sy}`;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, overflow: "hidden", maskImage: mask, WebkitMaskImage: mask, maskComposite: "intersect", WebkitMaskComposite: "source-in", opacity: 1 - o, transform: `scale(${1.03 - 0.03 * p})`, ...style }}>
      {children}
    </div>
  );
};

/** Everything inside leaves together before the cut (for drawings and numbers that aren't Lines or Texts). */
export const Leave: React.FC<{ order?: number; children: React.ReactNode }> = ({ order = 1, children }) => {
  const o = useExit(order);
  return <div style={{ position: "absolute", inset: 0, ...leaving(o) }}>{children}</div>;
};
