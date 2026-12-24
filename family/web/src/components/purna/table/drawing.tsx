// The table as a flat drawing from above: for devices that can't draw the live one, and for anyone who wants every item
// to be a real button (a screen reader, a switch). Only the part you're facing can be reached, as on the live table.
import { useMemo } from "react";
import { TableItem } from "@/components/purna/table-items";
import type { FeelLevel } from "@/lib/feel-neglect";
import { nameOfItem, type PlayText } from "@/lib/play-text";
import { secondFinger } from "@/lib/second-finger";
import type { Item, Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { VIEW_CM } from "./camera";

/** The table, in centimetres. */
export const W = 70, D = 45;
const BEAM_OPACITY = [0, 0.35, 0.6, 0.9];
/** How far from its middle each one takes a press (cm): a little more than it's wide, for a finger, but never past halfway to its
 *  neighbour. There the one that happens to lie on top would take it. */
export const reaches = (items: Item[]): number[] => items.map((a) => {
  const half = Math.min(...items.map((b) => (b === a ? Infinity : Math.hypot(a.x - b.x, a.u - b.u) / 2)));
  return Math.max(a.sizeCm / 2, Math.min(a.sizeCm / 2 + 1.4, half));
});

export function Drawing({ t, items, lit, theme, side, large, neglect, cx, cue, beam, held, dwell, onPick, onHover }: {
  t: PlayText; items: Item[]; lit: ReadonlySet<number>; theme: Theme; side: Side; large: boolean; neglect: FeelLevel; cx: number;
  cue: "none" | "hint1" | "hint2"; beam: number; held: number | null; dwell: number; onPick: (it: Item) => void; onHover?: (id: number | null) => void;
}) {
  const left = cx - VIEW_CM / 2, right = cx + VIEW_CM / 2, r = (items[0]?.sizeCm ?? 6) / 2, far = neglect === "strong" ? 0.62 : 0.5, reach = useMemo(() => reaches(items), [items]);
  return (
    <svg viewBox={`${-W / 2 - 1} ${-D / 2 - 1} ${W + 2} ${D + 2}`} className={`m-auto block h-auto max-h-full w-full select-none ${large ? "hc" : ""}`}>
      <defs>
        <radialGradient id="nt-glow"><stop offset="0" stopColor="#ffb11a" stopOpacity=".55" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></radialGradient>
        <linearGradient id="neglect-fade" x1={side === "R" ? "1" : "0"} x2={side === "R" ? "0" : "1"} y1="0" y2="0">
          <stop offset="0" stopColor="#1f1030" stopOpacity="1" />
          <stop offset={far - 0.2} stopColor="#1f1030" stopOpacity={neglect === "strong" ? 0.97 : 0.85} />
          <stop offset={far} stopColor="#1f1030" stopOpacity="0" />
        </linearGradient>
        {/* Strong: the neglected half of every object slips away (object-centred neglect). */}
        <linearGradient id="obj-fade-grad" x1={side === "R" ? "1" : "0"} x2={side === "R" ? "0" : "1"} y1="0" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.15" />
          <stop offset="0.56" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <mask id="obj-fade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#obj-fade-grad)" /></mask>
        <clipPath id="view-clip"><rect x={left} y={-D / 2} width={VIEW_CM} height={D} /></clipPath>
      </defs>
      <rect x={-W / 2} y={-D / 2} width={W} height={D} rx="2.4" fill="#3b1f58" />
      <rect x={left} y={-D / 2} width={VIEW_CM} height={D} fill="#ffffff" opacity=".07" />
      <g clipPath="url(#view-clip)">
        <rect x={side === "R" ? W / 2 - 2.2 : -W / 2} y={-D / 2} width="2.2" height={D} fill="#ffb11a" opacity={cue === "hint1" ? 1 : BEAM_OPACITY[beam] ?? 0} className={cue === "hint1" ? "beam-pulse" : undefined} />
        {cue === "hint2" && <rect x={side === "R" ? W / 2 - 8 : -W / 2} y={-D / 2} width="8" height={D} fill="#ffb11a" opacity=".35" className={side === "R" ? "beam-sweep beam-sweep-right" : "beam-sweep"} />}
        {items.map((it, i) => {
          const on = lit.has(it.id), near = it.x > left + 1 && it.x < right - 1;
          const drawn = <TableItem it={{ ...it, scale: it.sizeCm / 6 }} lit={on} theme={theme} />;
          return (
            <g key={it.id} role="button" tabIndex={near ? 0 : -1} className="diya-btn"
              aria-label={nameOfItem(t, it, on)} aria-pressed={it.kind === "whole" ? on : undefined}
              onClick={() => onPick(it)} {...secondFinger(() => onPick(it))}
              onPointerEnter={onHover ? () => onHover(it.id) : undefined} onPointerLeave={onHover ? () => onHover(null) : undefined}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onPick(it); } }}>
              <circle className="hit" cx={it.x} cy={it.u - 0.8} r={r + 1.4} fill="transparent" />
              {neglect === "strong" ? <g mask="url(#obj-fade)">{drawn}</g> : drawn}
              {held === it.id && dwell > 0 && dwell < 1 && (
                <circle cx={it.x} cy={it.u - 0.8} r={r + 1.2} fill="none" stroke="#fff" strokeWidth=".35" strokeDasharray={`${dwell * 2 * Math.PI * (r + 1.2)} 999`} transform={`rotate(-90 ${it.x} ${it.u - 0.8})`} />
              )}
              {/* All that takes a press: a lamp's flame and its glow reach far over its neighbours, also while nobody sees them (styles.css). */}
              <circle className="takes" cx={it.x} cy={it.u + it.sizeCm * 0.06} r={reach[i]} fill="transparent" />
            </g>
          );
        })}
        {neglect !== "off" && <rect x={left} y={-D / 2} width={VIEW_CM} height={D} fill="url(#neglect-fade)" pointerEvents="none" />}
      </g>
      <rect x={left} y={-D / 2} width={VIEW_CM} height={D} fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth=".3" strokeDasharray="1 1" pointerEvents="none" />
    </svg>
  );
}
