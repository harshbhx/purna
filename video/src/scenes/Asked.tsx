// We asked the people who study neglect. Every email is one envelope; the ones that came back light up.
// Everything here is counted from src/research.json.
import React from "react";
import { useCurrentFrame } from "remotion";
import { back, cue, prog } from "../lib";
import { Backdrop } from "../kit";
import { RESEARCH } from "../research";
import { Leave } from "../motion";
import type { SceneScript } from "../script";
import { C, F } from "../theme";
import { Count, Line, SHADOW, soft } from "../ui";

const rnd = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
/** The largest envelope that lets `n` of them fit in the field. */
const grid = (n: number, w: number, h: number) => {
  for (let s = 64; s >= 14; s -= 2) { const cols = Math.floor(w / s), rows = Math.floor(h / (s * 0.8)); if (cols * rows >= n) return { s, cols }; }
  return { s: 14, cols: Math.floor(w / 14) };
};

const Stat: React.FC<{ at: number; x: number; to: number; label: string; gold?: boolean }> = ({ at, x, to, label, gold }) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, 0.5);
  return (
    <div style={{ position: "absolute", left: x, top: 236, width: 540, opacity: p, transform: `translateY(${(1 - p) * 20}px)`, textShadow: SHADOW }}>
      <div style={{ ...soft, fontSize: 176, lineHeight: 1, color: gold ? C.gold : C.cream }}><Count at={at} to={to} /></div>
      <div style={{ fontFamily: F.sans, fontSize: 32, color: gold ? C.cream : C.muted, marginTop: 10 }}>{label}</div>
    </div>
  );
};

export const Asked: React.FC<{ s: SceneScript }> = ({ s }) => {
  const frame = useCurrentFrame();
  const l1 = cue(s, 1), l2 = cue(s, 2);
  const n = RESEARCH.emails, r = RESEARCH.people.length;
  const FW = 1680, FH = 250, { s: cell, cols } = grid(n, FW, FH);
  const rows = Math.ceil(n / cols), x0 = 120 + (FW - cols * cell) / 2, y0 = 548 + (FH - rows * cell * 0.8) / 2;
  // which envelopes came back: spread across the field, the same ones every time
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => rnd(a) - rnd(b));
  const replied = new Map(order.slice(0, r).map((i, k) => [i, k]));
  const names = RESEARCH.countries;
  return (
    <Backdrop level={0.45} exposure={0.7} blur={8} dim={0.58} view={{ cx: 960, cy: 300, from: 1.1, to: 1.16 }}>
      <Line text="Then we asked the people who study neglect." from={0.3} y={84} w={1680} size={78} />
      <Leave order={1}>
<Stat at={l1} x={128} to={n} label="personal emails, one question each" />
      <Stat at={l1 + 0.5} x={728} to={names.length} label="countries and regions" />
      <Stat at={l2} x={1288} to={r} label="wrote back with real feedback" gold />
      {Array.from({ length: n }, (_, i) => {
        const c = i % cols, row = Math.floor(i / cols);
        const a = prog(frame, 0.9 + (i / n) * (l1 + 0.4 - 0.9), 0.45, back);   // the emails go out while the first line is spoken
        if (a <= 0) return null;
        const k = replied.get(i);
        const lit = k === undefined ? 0 : prog(frame, l2 - 0.1 + (k / r) * 1.3, 0.45);
        const w = cell * 0.72, h = w * 0.68;
        return (
          <svg key={i} width={w} height={h} viewBox="0 0 54 37" style={{ position: "absolute", left: x0 + c * cell + (cell - w) / 2, top: y0 + row * cell * 0.8 - 5 * lit, opacity: Math.min(1, a) * (0.5 + 0.5 * lit), transform: `scale(${a * (1 + 0.18 * lit)})`, filter: lit > 0 ? `drop-shadow(0 0 ${9 * lit}px rgba(232,163,61,.9))` : undefined }}>
            <rect x={1} y={1} width={52} height={35} rx={5} fill={lit > 0.5 ? C.gold : "#D9CDBB"} />
            <path d="M2 3 L27 21 L52 3" fill="none" stroke={lit > 0.5 ? "#7A4A10" : "#8C7A68"} strokeWidth={3} />
          </svg>
        );
      })}
      <div style={{ position: "absolute", left: 0, top: 838, width: 1920, overflow: "hidden", opacity: prog(frame, l1 + 0.3, 0.8) * 0.9, WebkitMaskImage: "linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)" }}>
        <div style={{ display: "flex", width: "max-content", gap: 26, transform: `translateX(${120 - frame * 1.5}px)`, fontFamily: F.sans, fontSize: 30, color: C.muted, textShadow: SHADOW, whiteSpace: "nowrap" }}>
          {[...names, ...names].map((c, i) => <React.Fragment key={i}><span>{c}</span><span style={{ color: C.gold, opacity: 0.6 }}>·</span></React.Fragment>)}
        </div>
      </div>
      </Leave>
    </Backdrop>
  );
};
