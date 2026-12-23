// Checks, one under the other. Each row is one check, seen along the table from its far left end to its far right: a dot for
// every whole lamp, in the order they stood, bright if it was found. Every check has ten on each side at the same distances
// (Core/Check.ts), so the eye can go straight down: as more is found on a side, the bright part grows toward it.
// The family's page and the therapist's both use it. It always stands on night.
import type { ReactNode } from "react";
import { reachOf } from "@/lib/checks";
import type { SessionCard, SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface Strip { id: string; day: string; left: [found: number, of: number]; right: [found: number, of: number]; reach: ReturnType<typeof reachOf>; /** A few words under the day, and a line under the dots. */ more?: ReactNode; note?: ReactNode }

export function stripOf(r: SessionCard | SessionJson, day: string): Strip {
  const n = "settings" in r ? r.near : r;
  return { id: "settings" in r ? r.sessionId : r.id, day, left: [n.leftHits, n.leftTotal], right: [n.rightHits, n.rightTotal], reach: reachOf(r) };
}

const HALF = 100, R = 3.9;
/** Every dot the same step apart, so the same place on the table is the same place in every row. `paper`: ink, for a print. */
export function Dots({ reach, paper = false }: { reach: NonNullable<Strip["reach"]>; paper?: boolean }) {
  const [l, r] = [reach.filter((d) => d.x < 0), reach.filter((d) => d.x >= 0)], step = (HALF - 3) / Math.max(1, l.length, r.length);
  const dots = [...l.map((d, i) => ({ d, x: (i - l.length + 0.5) * step - 3 })), ...r.map((d, i) => ({ d, x: (i + 0.5) * step + 3 }))];
  const faint = paper ? "#5f4c72" : "#ffffff", right = paper ? "#2a1140" : "#ffffff";
  return (
    <svg viewBox={`${-HALF} -8 ${2 * HALF} 16`} aria-hidden="true" className="block h-auto w-full max-w-[620px] overflow-visible">
      <line x1="0" x2="0" y1="-8" y2="8" stroke={faint} strokeOpacity=".4" strokeWidth=".8" />
      {dots.map(({ d, x }) => d.found
        ? <circle key={x} cx={x} cy="0" r={R} fill={x < 0 ? "#ffb11a" : right} />
        : <circle key={x} cx={x} cy="0" r={R - 0.6} fill="none" stroke={faint} strokeOpacity={paper ? 0.9 : 0.62} strokeWidth=".9" strokeDasharray="2 1.55" />)}
    </svg>
  );
}

/** `rows`: oldest first. `day`: the heading of the first column. `open`: what a day's name does. */
export function CheckStrips({ rows, words, caption, open, className }: {
  rows: Strip[]; words: { day: string; left: string; right: string; of: (a: number, b: number) => string }; caption: string;
  open?: (id: string) => { href?: string; onClick?: () => void }; className?: string;
}) {
  return (
    <table id="checks" className={cn("block w-full text-left text-[17px]", className)}>
      <caption className="sr-only">{caption}</caption>
      <thead className="sr-only"><tr><th scope="col">{words.day}</th><th scope="col">{words.left}</th><td /><th scope="col">{words.right}</th>{rows.some((r) => r.note) && <td />}</tr></thead>
      <tbody className="flex flex-col">
        {rows.map((r) => {
          const go = open?.(r.id), name = "inline-flex min-h-11 items-center text-[17px] font-semibold text-white underline decoration-white/40 underline-offset-4 outline-none hover:decoration-white focus-visible:outline-3 focus-visible:outline-ring";
          return (
            <tr key={r.id} data-check={r.id} className="grid grid-cols-2 items-center gap-x-5 border-t border-white/16 py-3 first:border-t-0 sm:grid-cols-[8.2em_4.4em_minmax(0,1fr)_4.8em] sm:gap-x-6">
              <th scope="row" className="font-semibold max-sm:col-span-2">
                {go ? go.href ? <a href={go.href} className={name}>{r.day}</a> : <button type="button" onClick={go.onClick} className={cn(name, "cursor-pointer")}>{r.day}</button> : r.day}
                {r.more && <span className="block text-[15px] font-normal text-night-muted">{r.more}</span>}
              </th>
              <td className="tabular-nums max-sm:order-2"><span className="font-semibold">{words.of(...r.left)}</span><span className="block text-[15px] text-night-muted">{words.left}</span></td>
              <td className="max-sm:order-1 max-sm:col-span-2 max-sm:py-2">{r.reach && <Dots reach={r.reach} />}</td>
              <td className="text-right tabular-nums max-sm:order-3"><span className="font-semibold">{words.of(...r.right)}</span><span className="block text-[15px] text-night-muted">{words.right}</span></td>
              {r.note && <td className="text-[15px] leading-snug text-night-muted tabular-nums max-sm:order-4 max-sm:col-span-2 max-sm:pt-1.5 sm:col-span-2 sm:col-start-3">{r.note}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
