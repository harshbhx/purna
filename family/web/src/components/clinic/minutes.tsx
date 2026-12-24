// Minutes at the table on each of the last two weeks' days, beside a line at what's suggested: Purna's ten, or what the therapist has
// set. A plain drawing, on the page and on paper: it says how much was done, and not whether that was good.
import { fmtDate } from "@/lib/format";
import type { Practice } from "@/lib/practice";
import { TEN } from "@/lib/ten-minutes";

const DAYS = 14, W = 300, H = 76, BASE = 54, TOP = 8, COL = W / DAYS;
const one = (m: number) => (m < 0.1 ? "under 0.1" : m.toFixed(1));

export function Minutes({ practice, line = TEN, now = Date.now(), className }: { practice: Practice; /** Where the line is: the minutes suggested for a day. */ line?: number; now?: number; className?: string }) {
  const by = practice.by.slice(0, DAYS), most = Math.max(line * 1.2, ...by.map((m) => (m ?? 0) * 1.05)), y = (m: number) => BASE - (m / most) * (BASE - TOP);
  const date = (ago: number) => { const d = new Date(now); return fmtDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ago, 12).toISOString()); }, days = by.map((m, ago) => ({ m, ago, x: (DAYS - 1 - ago + 0.5) * COL }));
  const said = days.filter((d) => d.m !== null).reverse().map((d) => `${date(d.ago)} ${one(d.m!)}`).join(", ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Minutes at the table on each of the last ${DAYS} days, beside a line at ${line}. ${said || "None"}.`} className={className ? `cm ${className}` : "cm"}>
      <line x1="0" x2={W} y1={y(line)} y2={y(line)} className="cm-line" />
      <line x1="0" x2={W} y1={BASE} y2={BASE} className="cm-base" />
      {days.map(({ m, ago, x }) => (
        <g key={ago}>
          {m === null ? <circle cx={x} cy={BASE - 4} r="1.5" className="cm-none" /> : (() => { const h = Math.max(4, BASE - y(m)), w = 12, r = Math.min(4, h); return <path d={`M${x - w / 2},${BASE}V${BASE - h + r}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}V${BASE}z`} className="cm-bar" />; })()}
          <rect x={x - COL / 2} y="0" width={COL} height={BASE} fill="transparent"><title>{`${date(ago)}: ${m === null ? "no round" : `${one(m)} minutes`}`}</title></rect>
        </g>
      ))}
      {/* After the days, so that none of them stands over it. */}
      <text x="0" y={y(line) - 5} className="cm-word">{line} min</text>
      <text x="0" y={H - 5} className="cm-word">{date(DAYS - 1)}</text><text x={W} y={H - 5} textAnchor="end" className="cm-word">Today</text>
    </svg>
  );
}
