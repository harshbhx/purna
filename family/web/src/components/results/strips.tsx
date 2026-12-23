// What each measure catches: every round of every player, as bars, one row for each of the five. A row stands out when that
// measure alone tells the player from a typical one at least 8 times in 10. The same numbers are in a table underneath.
import type { ReactNode } from "react";
import { fix } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DATA, type MeasureId, type Spread } from "./data";
import { TABLES } from "./limits";
import { MEASURES, NAMES, type Measure } from "./names";

/** Told from a typical search at least this often, by this measure alone: then its row stands out. */
export const CAUGHT = 0.8;
const W = 240, H = 30;
const say = (v: number, m: Measure) => `${fix(v, m.id === "coc" || m.id === "start" ? 2 : m.id === "extra" ? 1 : 0)}${m.unit ?? ""}`;

/** One row of bars. Every row is as high as its own tallest bar, so the shape can be read however the rounds are spread. */
function Bars({ counts }: { counts: number[] }) {
  const w = W / counts.length, gap = counts.length > 12 ? 1.4 : 4, most = Math.max(...counts);
  const d = counts.map((c, i) => (c ? `M${(i * w + gap / 2).toFixed(2)} ${H}v${-Math.max(1.4, (c / most) * (H - 1)).toFixed(2)}h${(w - gap).toFixed(2)}V${H}z` : "")).join("");
  return <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true"><path d={d} /></svg>;
}

function Chart({ s, m, children }: { s: Spread; m: Measure; children: ReactNode }) {
  const n = s.counts[0].length, at = (v: number) => ((v - s.from) / (s.step * n) + (s.step === 1 ? 0.5 / n : 0)) * 100;
  return (
    <figure id={`m-${s.id}`} className="rs m-0">
      <figcaption><h3 className="display m-0 text-[25px] leading-[1.12] text-balance">{m.name}</h3><p className="m-0 mt-2 max-w-[44ch] text-[17px] leading-[1.48] text-muted-foreground">{children}</p></figcaption>
      <div role="img" aria-label={`${m.name}. ${NAMES.map((p, i) => `${p.title}: ${say(s.usual[i][2], m)} in the middle, half the rounds from ${say(s.usual[i][1], m)} to ${say(s.usual[i][3], m)}`).join(". ")}.`} className="rs-bars mt-4">
        {NAMES.map((p, i) => <div key={p.id} className={cn("rs-row", s.typical[i] >= CAUGHT && "rs-caught")}><span>{p.short}</span><Bars counts={s.counts[i]} /><span className="rs-mid">{say(s.usual[i][2], m)}</span></div>)}
        <div className="rs-row rs-axis"><span /><span className="relative block h-6">{m.ticks.map(([v, words], i) => <span key={v} className={cn("absolute top-0.5 whitespace-nowrap", i === m.ticks.length - 1 ? "right-0" : i > 0 && "-translate-x-1/2")} style={i > 0 && i < m.ticks.length - 1 ? { left: `${at(v)}%` } : undefined}>{words}</span>)}</span><span /></div>
      </div>
    </figure>
  );
}

export function Strips({ says }: { says: Record<MeasureId, ReactNode> }) {
  return (
    <>
      <div className="mt-14 grid gap-x-12 gap-y-11 md:grid-cols-2 lg:grid-cols-3">{DATA.spread.map((s, i) => <Chart key={s.id} s={s} m={MEASURES[i]}>{says[s.id]}</Chart>)}</div>
      <p className="m-0 mt-9 text-[17px] text-muted-foreground">Simulated. Every row holds {TABLES.toLocaleString("en-GB")} rounds, and is as high as its own tallest bar.</p>
      <details className="rr-more mt-3">
        <summary>The numbers behind the bars</summary>
        <p className="m-0 mb-5 max-w-[62ch] text-[18px] text-muted-foreground">Simulated. The middle round of {TABLES.toLocaleString("en-GB")}, and in brackets the two that half of them lie between.</p>
        <table className="rr-table rr-fold">
          <thead><tr><th scope="col">Measure</th>{NAMES.map((p) => <th key={p.id} scope="col">{p.short}</th>)}</tr></thead>
          <tbody>{DATA.spread.map((s, i) => <tr key={s.id}><th scope="row">{MEASURES[i].name}</th>{NAMES.map((p, k) => <td key={p.id} data-h={p.title}><span>{say(s.usual[k][2], MEASURES[i])} <span className="whitespace-nowrap text-muted-foreground">({say(s.usual[k][1], MEASURES[i])} to {say(s.usual[k][3], MEASURES[i])})</span>{s.blank[k] > 0 && <span className="block text-muted-foreground">{s.blank[k]} rounds couldn’t say</span>}</span></td>)}</tr>)}</tbody>
        </table>
      </details>
    </>
  );
}
