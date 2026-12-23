// A small table seen from above, with a search on it: the lamps found, numbered and joined in the order they came, a bell on
// the ones that came after a hint, and a dashed ring round each whole one that was never found. A hint is drawn where it
// comes from: a bell at the left edge, or light. The lamps are the product's own flat drawing. The page plays searches on it,
// and the printed page uses it standing still.
import type { CSSProperties } from "react";
import { TableItem } from "@/components/purna/table-items";
import type { ItemJson } from "@/lib/types";
import { cn } from "@/lib/utils";

/** What's drawn, in centimetres on the table, and how much bigger than life the lamps are, so a phone shows them well. */
export const VIEW = { x: -36, y: -25.4, w: 72, h: 48.6 }, LAMP = 1.24;
/** Where something on the table is in the picture, in percent. */
export const placeOf = (it: { x: number; u: number }): CSSProperties => ({ left: `${((it.x - VIEW.x) / VIEW.w) * 100}%`, top: `${((it.u - 1 - VIEW.y) / VIEW.h) * 100}%` });

export interface Found { id: number; cued?: boolean }
export type Hint = "bell" | "light" | null;
const BELL = "M0,-1.9 C1.42,-1.9 1.84,-0.86 1.84,0.2 C1.84,0.95 2.06,1.28 2.37,1.66 H-2.37 C-2.06,1.28 -1.84,0.95 -1.84,0.2 C-1.84,-0.86 -1.42,-1.9 0,-1.9 Z";

/** `over`: the search has ended, so what was never found gets its ring. `still`: for paper, where nothing is drawn in one
 *  stroke after another. */
export function SmallTable({ items, found, given, view = VIEW, hint = null, over = false, no = null, still = false, label, className }: {
  items: ItemJson[]; found: Found[]; /** One that's lit without having been found: it has no number and no line. */ given?: number; /** Only this part of the table, with what has its middle in it. */ view?: typeof VIEW; hint?: Hint; over?: boolean; /** A broken one that was just touched. */ no?: { id: number; n: number } | null; still?: boolean; label?: string; className?: string;
}) {
  const at = new Map(items.map((i) => [i.id, i])), lit = new Set([...found.map((f) => f.id), ...(given === undefined ? [] : [given])]), path = found.map((f) => ({ ...at.get(f.id)!, cued: f.cued }));
  const seen = view === VIEW ? items : items.filter((i) => i.x < view.x + view.w && i.u > view.y && i.u < view.y + view.h);
  return (
    <svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio={view === VIEW ? undefined : "xMinYMid slice"} className={cn("pt block h-auto w-full select-none", className)} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <defs>
        <radialGradient id="nt-glow"><stop offset="0" stopColor="#ffb11a" stopOpacity=".5" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></radialGradient>
        <linearGradient id="pt-beam" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#ffb11a" stopOpacity=".95" /><stop offset="1" stopColor="#ffb11a" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} className="pt-top" />
      <rect x={VIEW.x} y={VIEW.y} width="25" height={VIEW.h} fill="url(#pt-beam)" className={cn("pt-beam", hint && "pt-hint", hint === "light" && "pt-sweeps")} />
      {path.slice(1).map((b, i) => {
        const line = { x1: path[i].x, y1: path[i].u, x2: b.x, y2: b.u, pathLength: 1 };
        return <g key={b.id} className={still ? undefined : "step-draws"}><line {...line} className="pt-under" /><line {...line} className="pt-line" /></g>;
      })}
      {seen.map((it) => <g key={no?.id === it.id ? `${it.id}-${no.n}` : it.id} className={no?.id === it.id ? "pt-no" : undefined}><TableItem it={{ ...it, scale: LAMP }} lit={lit.has(it.id)} /></g>)}
      {over && items.filter((it) => it.kind === "whole" && !lit.has(it.id)).map((it) => <circle key={it.id} cx={it.x} cy={it.u} r="5.4" className={cn("pt-missed", !still && "fades")} />)}
      {path.map((it, i) => (
        <g key={it.id} transform={`translate(${it.x + 3.5} ${it.u - 3.6})`} className={cn("pt-badge", it.cued && "pt-cued", !still && "fades")}>
          {it.cued ? <path d={BELL} /> : <circle r="1.95" />}<text y={it.cued ? 1.05 : 0.94} textAnchor="middle">{i + 1}</text>
        </g>
      ))}
      <g transform="translate(-31.2 5.2) scale(1.5)" className={cn("pt-bell", hint === "bell" && "pt-rings")}><g><path d={BELL} /><circle cy="2.1" r=".55" /></g></g>
    </svg>
  );
}
