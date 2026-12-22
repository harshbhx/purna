// This week as a flower of seven petals, Monday at the top and round the clock from there. A day with a round is a lit
// petal; a day without one is just a petal at rest, not a gap: nothing here counts what wasn't done. Today has a ring.
import type { CSSProperties } from "react";
import { petalFor } from "@/lib/flower";
import type { WeekDay } from "@/lib/family";
import { cn } from "@/lib/utils";

const PETAL = petalFor(7), STEP = 360 / 7;

export function WeekFlower({ days, name, label, className }: { days: WeekDay[]; /** The short name of a day. */ name: (d: Date) => string; label: string; className?: string }) {
  let order = 0;
  return (
    <svg viewBox="-25 -14 150 130" role="img" aria-label={label} className={cn("block h-auto w-full overflow-visible", className)}>
      {days.map((d, i) => (
        <g key={d.key} data-day={d.key} data-lit={d.lit || undefined} data-today={d.today || undefined} transform={`rotate(${i * STEP} 50 50)`}>
          {d.today && <path d={PETAL} fill="none" stroke={d.lit ? "#ffffff" : "var(--marigold)"} strokeWidth="5.6" strokeLinejoin="round" />}
          {d.today && <path d={PETAL} className="fill-night stroke-night" strokeWidth="2.8" strokeLinejoin="round" />}
          <path d={PETAL} className={d.ahead ? "fill-night-line/45" : "fill-night-line"} />
          {d.lit && <path d={PETAL} className="petal-opens fill-marigold" style={{ "--i": order++, "--each": "130ms" } as CSSProperties} />}
        </g>
      ))}
      {days.map((d, i) => {
        const a = (i * STEP * Math.PI) / 180, x = 50 + 64.5 * Math.sin(a), y = 50 - 59 * Math.cos(a);
        return <text key={d.key} x={x} y={y} dy=".36em" textAnchor="middle" aria-hidden="true" className={cn("text-[8px]", d.today ? "fill-white font-bold" : "fill-night-muted")}>{name(d.date)}</text>;
      })}
    </svg>
  );
}
