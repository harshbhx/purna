// The small parts of the pilot's page: a table that stands up straight on a phone, lists with whole and broken marks, and
// people in rows, to be counted.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SOURCES } from "./plan";

/** A link to where something comes from. */
export const Src = ({ id, children }: { id: keyof typeof SOURCES; children?: ReactNode }) => <a href={SOURCES[id].href}>{children ?? SOURCES[id].label}</a>;

/** A real table, with lines and no boxes. On a phone each row stands by itself and every cell says which column it's from.
 *  The roles are written out because a table laid out as blocks would lose them. `cols`: the widths on a wide screen.
 *  `slim`: for rows that explain themselves: lower, and the names of the columns only for screen readers. */
export function Rows({ caption, head, rows, cols, className, slim = false }: { caption: string; head: string[]; rows: { key: string; cells: ReactNode[] }[]; cols: string; className?: string; slim?: boolean }) {
  return (
    <div role="table" aria-label={caption} className={cn("w-full text-[19px]", className)}>
      <div role="row" className={cn("sr-only", !slim && "gap-x-10 pb-3 text-[17px] font-semibold text-muted-foreground lg:not-sr-only lg:grid", !slim && cols)}>{head.map((h) => <span key={h} role="columnheader">{h}</span>)}</div>
      {rows.map((r) => (
        <div key={r.key} role="row" className={cn("grid gap-x-10 gap-y-1.5 border-t-2 border-border", slim ? "py-3 lg:items-center lg:py-1.5" : "py-6 lg:py-5", cols)}>
          {r.cells.map((c, i) => <div key={head[i]} role={i ? "cell" : "rowheader"} className={i ? "text-muted-foreground" : undefined}>{i > 0 && !slim && <span className="font-semibold text-foreground lg:hidden">{head[i]}: </span>}{c}</div>)}
        </div>
      ))}
    </div>
  );
}
/** The first cell of a row: what it is, and in smaller words which one. */
export const Name = ({ t, more }: { t: string; more?: ReactNode }) => <><span className="block text-[21px] leading-snug font-semibold">{t}</span>{more && <span className="mt-0.5 block text-[18px] text-muted-foreground">{more}</span>}</>;

/** Whole ones are picked, broken ones are left: the same marks as on Purna's table, so nothing depends on colour. */
export function Marks({ items, whole, className }: { items: string[]; whole: boolean; className?: string }) {
  return (
    <ul className={cn("m-0 flex list-none flex-col p-0 text-[20px] leading-[1.4]", className)}>
      {items.map((x) => (
        <li key={x} className="flex gap-4 border-t-2 border-border py-4 last:border-b-2">
          <svg viewBox="-14 -14 28 28" aria-hidden="true" className="mt-px size-7 shrink-0">{whole ? <circle r="12" fill="var(--marigold)" /> : <path d="M-7.9 -7.9A11.2 11.2 0 1 1 -7.9 7.9" fill="none" stroke="var(--foreground)" strokeWidth="3.4" strokeLinecap="round" />}</svg>
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

/** People in a row, `each` to a line, so that a number can be counted. `kind`: full, the other side's colour, or an outline for
 *  someone who isn't there. */
const BODY = "M-13 17V12.5A13 10.5 0 0 1 13 12.5V17Z";
export function People({ kind, each, label, className }: { kind: ("full" | "right" | "line")[]; each: number; label: string; className?: string }) {
  const w = 38, h = 46;
  return (
    <svg viewBox={`0 0 ${each * w} ${Math.ceil(kind.length / each) * h - 4}`} role="img" aria-label={label} className={cn("block h-auto w-full", className)}>
      {kind.map((k, i) => (
        <g key={i} transform={`translate(${(i % each) * w + w / 2} ${Math.floor(i / each) * h + 22})`} {...(k === "line" ? { fill: "none", stroke: "var(--muted-foreground)", strokeWidth: 1.8, strokeDasharray: "3.6 3", strokeLinejoin: "round" } : { fill: k === "full" ? "var(--marigold)" : "var(--right)" })}>
          <circle cy="-11" r="8.2" /><path d={BODY} />
        </g>
      ))}
    </svg>
  );
}
