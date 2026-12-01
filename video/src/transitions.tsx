// The scene changes. Every one meets at the same quiet frame (the night ground), so each scene can be
// rendered on its own file and still join the next one seamlessly.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { clamp01, exit as easeExit, inOut, out } from "./lib";
import type { Into } from "./script";
import { C, FPS, H, W } from "./theme";

export const ENTER = Math.round(0.6 * FPS), LEAVE = Math.round(0.45 * FPS);
const GOLD = `0 0 36px 8px rgba(232,163,61,.55)`;

/** The content's own look while it arrives or leaves (scale, tilt, opacity). */
export const contentStyle = (kind: Into, p: number, role: "in" | "out"): React.CSSProperties => {
  if (kind === "lift") {
    return role === "in"
      ? { opacity: out(p), transform: `perspective(1800px) translateY(${(1 - out(p)) * 90}px) rotateX(${(1 - out(p)) * 14}deg)` }
      : { opacity: 1 - easeExit(p), transform: `perspective(1800px) rotateX(${-easeExit(p) * 24}deg) scale(${1 - 0.06 * p})`, transformOrigin: "50% 100%" };
  }
  if (kind === "iris" && role === "out") return { transform: `scale(${1 - 0.04 * p})` };
  if (kind === "seam") return { transform: `scale(${role === "in" ? 1.03 - 0.03 * out(p) : 1 - 0.03 * p})` };
  return {};
};

/** What covers the frame while a scene arrives (p 0 = covered, 1 = clear) or leaves (p 0 = clear, 1 = covered). */
export const Cover: React.FC<{ kind: Into; p: number; role: "in" | "out" }> = ({ kind, p, role }) => {
  if (kind === "cut" || kind === "lift") return null;
  const c = role === "in" ? 1 - out(p) : inOut(p); // how much is covered
  if (c <= 0.001) return null;
  if (kind === "seam") {
    const w = (W / 2) * c;
    return (
      <AbsoluteFill>
        <div style={{ position: "absolute", left: 0, top: 0, width: w, height: H, background: C.night, borderRight: `3px solid ${C.gold}`, boxShadow: GOLD }} />
        <div style={{ position: "absolute", right: 0, top: 0, width: w, height: H, background: C.night, borderLeft: `3px solid ${C.gold}`, boxShadow: GOLD }} />
      </AbsoluteFill>
    );
  }
  if (kind === "sweep") {
    // light travels right to left: arriving, the frame is revealed from the right; leaving, it is covered from the right
    const edge = role === "in" ? W * c : W * (1 - c);
    return role === "in" ? (
      <AbsoluteFill>
        <div style={{ position: "absolute", left: 0, top: 0, width: edge, height: H, background: C.night }} />
        <div style={{ position: "absolute", left: edge - 2, top: 0, width: 4, height: H, background: C.gold, boxShadow: GOLD }} />
      </AbsoluteFill>
    ) : (
      <AbsoluteFill>
        <div style={{ position: "absolute", left: edge, top: 0, right: 0, height: H, background: C.night }} />
        <div style={{ position: "absolute", left: edge - 2, top: 0, width: 4, height: H, background: C.gold, boxShadow: GOLD }} />
      </AbsoluteFill>
    );
  }
  // iris: the frame closes to a flame at the centre, and opens again from it
  const r = (1 - c) * 1150;
  const flame = clamp01(1 - r / 260);
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <mask id={`iris-${role}`}><rect width={W} height={H} fill="white" /><circle cx={W / 2} cy={H / 2} r={r} fill="black" /></mask>
          <radialGradient id={`iris-g-${role}`}><stop offset="0" stopColor="#FFB23F" stopOpacity=".7" /><stop offset="1" stopColor="#FFB23F" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill={C.night} mask={`url(#iris-${role})`} />
        <circle cx={W / 2} cy={H / 2} r={r} fill="none" stroke={C.gold} strokeWidth={3} opacity={0.9} />
        {flame > 0 ? (
          <g transform={`translate(${W / 2} ${H / 2 + 20}) scale(${2.4 * flame})`} opacity={flame}>
            <circle cx={0} cy={-14} r={34} fill={`url(#iris-g-${role})`} />
            <path d="M0 -40c5 9 9 14 9 20a9 9 0 0 1-18 0c0-6 4-11 9-20z" fill={C.gold} />
            <path d="M0 -30c2.4 4.6 4 7.4 4 10.4a4 4 0 0 1-8 0c0-3 1.6-5.8 4-10.4z" fill={C.flame} />
          </g>
        ) : null}
      </svg>
    </AbsoluteFill>
  );
};

/** The progress of the arrival and of the leaving at this frame. */
export const usePhase = (frames: number) => {
  const f = useCurrentFrame();
  return { pin: clamp01(f / ENTER), pout: clamp01((f - (frames - LEAVE)) / LEAVE) };
};
