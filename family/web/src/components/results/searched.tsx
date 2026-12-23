// One search on the table it happened on, seen from straight above. A pale light lies where the head was pointing, longest
// where it's palest; only what was found is warm. A line joins the lamps in the order they were found, a bell marks the ones
// found only after a hint, a cross a broken one that was touched, and a dashed ring a whole one nobody lit.
import { memo, useMemo } from "react";
import { TableItem } from "@/components/purna/table-items";
import { cn } from "@/lib/utils";
import { NEAR_FIELD } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import type { Results, Seen } from "./data";
import "./results.css";

type Things = Results["five"]["items"];
/** What's drawn, in centimetres: the table is 70 by 45, and flames stand a little above the lamps furthest away. */
const X = -36, Y = -26, W = 72, H = 50.5, HALF = NEAR_FIELD.width / 2;
/** A bell, about 5 cm across. */
export const BELL = "M0,-2C1.5,-2 1.95,-0.9 1.95,0.2C1.95,1 2.2,1.36 2.5,1.75H-2.5C-2.2,1.36 -1.95,1 -1.95,0.2C-1.95,-0.9 -1.5,-2 0,-2Z";

/** Shared by every table on the page, so it's drawn once: the glow round a lit lamp and the light that moves with the head. */
export function TableDefs() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <defs>
        <radialGradient id="nt-glow"><stop offset="0" stopColor="#ffb11a" stopOpacity=".5" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></radialGradient>
        <linearGradient id="rt-head"><stop offset="0" className="rt-pale" stopOpacity="0" /><stop offset=".5" className="rt-pale" stopOpacity=".95" /><stop offset="1" className="rt-pale" stopOpacity="0" /></linearGradient>
      </defs>
    </svg>
  );
}

/** The share of the time spent on each strip, softened over a hand's width or so: nobody looks at a line. From 0 to 1. */
export function softly(faced: number[]): number[] {
  const near = (d: number) => Math.exp(-(d * d) / 7), out = faced.map((_, i) => { let v = 0, w = 0; faced.forEach((f, j) => { v += f * near(i - j); w += near(i - j); }); return v / w; }), most = Math.max(...out);
  return out.map((v) => v / most);
}

/** Where on the table a head turned by `deg` points (cm), as the engine works it out. */
export const facing = (deg: number) => Math.max(-HALF - 4, Math.min(HALF + 4, NEAR_FIELD.centerZ * Math.tan((deg * Math.PI) / 180)));

/** The lamps, and the line through the ones found. It only changes when something is found or touched. */
const Search = memo(function Search({ items, seen, shown, over, id }: { items: Things; seen: Seen; shown: number; over: boolean; id: string }) {
  const now = seen.touched.slice(0, shown), found = now.filter(([, , w]) => w === 1 || w === 2), lit = new Set(found.map(([, i]) => i)), last = found.length - 1;
  return (
    <>
      {items.map(([x, u, k], i) => <TableItem key={i} it={{ id: i, x, u, kind: k ? "chipped" : "whole", chip: k === 1 ? "L" : k === 2 ? "R" : null }} lit={lit.has(i)} />)}
      {found.slice(1).map(([, b], n) => {
        const p = items[found[n][1]], q = items[b], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, cut = Math.min(0.4, 2.9 / len), dx = (q[0] - p[0]) * cut, dy = (q[1] - p[1]) * cut;
        const line = { x1: p[0] + dx, y1: p[1] + dy, x2: q[0] - dx, y2: q[1] - dy };
        return <g key={b}><line {...line} className="rt-under" /><line {...line} className="rt-line" /></g>;
      })}
      {over && items.map(([x, u, k], i) => (k === 0 && !lit.has(i) ? <circle key={`${id}${i}`} cx={x} cy={u + 0.2} r="4.3" className="rt-missed" /> : null))}
      {now.filter(([, , w]) => w === 3).map(([, i]) => <g key={i} transform={`translate(${items[i][0] + (items[i][2] === 1 ? -2.4 : 2.4)} ${items[i][1] - 1.9})`} className="rt-cross"><circle r="1.95" /><path d="M-.78,-.78L.78,.78M.78,-.78L-.78,.78" /></g>)}
      {found.map(([, i, w], n) => {
        const [x, u] = items[i], beside = x > 27 ? -3 : 3;            // a badge stands on the table's side of a lamp at the edge
        if (w === 2) return <path key={i} d={BELL} transform={`translate(${x + beside} ${u - 3})`} className="rt-bell" />;
        return n === 0 || (n === last && over) ? <g key={i} transform={`translate(${x + beside} ${u - 3.2})`} className="rt-n"><circle r="2.35" /><text y="1.15" textAnchor="middle">{n + 1}</text></g> : null;
      })}
    </>
  );
});

/** `seen` null: the table before anyone sits down. `at` null: the whole search. `still`: no light that moves about. */
export function Searched({ items, seen, at = null, id, label, still = false, className }: { items: Things; seen: Seen | null; at?: number | null; id: string; label: string; still?: boolean; className?: string }) {
  const over = !seen || at === null || at >= seen.seconds, shown = !seen ? 0 : over ? seen.touched.length : seen.touched.filter(([t]) => t <= at!).length;
  const pale = useMemo(() => (seen ? softly(seen.faced) : []), [seen]);
  const bare = useMemo(() => items.map(([x, u, k], i) => <TableItem key={i} it={{ id: i, x, u, kind: k ? "chipped" : "whole", chip: k === 1 ? "L" : k === 2 ? "R" : null }} lit={false} />), [items]);
  const head = seen && !over ? facing(seen.yaw[Math.min(seen.yaw.length - 1, Math.floor(at! * 2))] ?? 0) : 0;
  return (
    <svg viewBox={`${X} ${Y} ${W} ${H}`} role="img" aria-label={label} className={cn("rt block h-auto w-full", className)}>
      {seen && <defs><linearGradient id={`rt-lit-${id}`} x1="0" x2="1">{pale.map((v, i) => <stop key={i} offset={`${(((i + 0.5) / pale.length) * 100).toFixed(1)}%`} className="rt-pale" stopOpacity={(v ** 1.5).toFixed(3)} />)}</linearGradient></defs>}
      <rect x={X} y={Y} width={W} height={H} className="rt-top" />
      {seen && <rect x={X} y={Y} width={W} height={H} fill={`url(#rt-lit-${id})`} className="rt-light" style={{ opacity: over ? 1 : 0 }} />}
      {seen && <rect x="-13" y={Y} width="26" height={H} fill="url(#rt-head)" className="rt-light" style={{ opacity: over || still ? 0 : 1, transform: `translateX(${still ? 0 : head.toFixed(1)}px)` }} />}
      {seen && <line x1="0" x2="0" y1={Y} y2={Y + H} className="rt-middle" />}
      {seen ? <Search items={items} seen={seen} shown={shown} over={over} id={id} /> : bare}
    </svg>
  );
}
