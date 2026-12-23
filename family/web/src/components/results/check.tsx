// The check: the same player comes out the same on all four tables, and what two checks differ by when nothing has changed.
import { cn } from "@/lib/utils";
import { DATA } from "./data";
import { TABLES, WOBBLE } from "./limits";
import { NAMES } from "./names";

const { places, forms, again } = DATA.check, FORMS = ["A", "B", "C", "D"], many = TABLES.toLocaleString("en-GB");

/** Every whole lamp of the four tables, from the far left to the far right: the fuller the disc, the more players found it. */
export function Places() {
  const x = (i: number) => 13 + i * 28 + (i > 9 ? 14 : 0), wide = x(19) + 13, mid = (x(9) + x(10)) / 2;
  const words = places.map((p, k) => `Table ${FORMS[k]}: ${p.slice(0, 10).map((v) => Math.round(v * 100)).join(", ")} on the left, and at least ${Math.floor(Math.min(...p.slice(10)) * 100)} everywhere on the right`).join(". ");
  return (
    <figure className="m-0">
      <div role="img" aria-label={`How many in a hundred found each whole lamp, from the far left to the far right. ${words}. Simulated.`} className="grid grid-cols-[34px_minmax(0,1fr)] items-center gap-y-2">
        {places.map((p, k) => [
          <span key={`w${k}`} className="display text-[21px]">{FORMS[k]}</span>,
          <svg key={k} viewBox={`0 0 ${wide} 28`} className="block h-auto w-full">
            {k < 4 && <line x1={mid} x2={mid} y1="-3" y2="31" className="rc-middle" />}
            {p.map((v, i) => <g key={i} transform={`translate(${x(i)} 14)`}><circle r="11.6" className="rc-ring" />{v > 0.002 && <circle r={(11.6 * Math.sqrt(v)).toFixed(2)} className="rc-fill" />}</g>)}
          </svg>,
        ])}
        <span /><span className="flex justify-between text-[17px] text-muted-foreground"><span>Far left</span><span>Middle</span><span>Far right</span></span>
      </div>
      <figcaption className="mt-5 max-w-[60ch] text-[17px] text-muted-foreground">Simulated. {many} players who miss the left, each on tables A, B, C and D. One disc for every whole lamp: the fuller it is, the more of them found it.</figcaption>
    </figure>
  );
}

/** The averages for all five, on every table. */
export function Forms() {
  return (
    <table className="rr-table rr-fold">
      <thead><tr><th scope="col">Found on the left, of 10, on average</th>{FORMS.map((f) => <th key={f} scope="col">Table {f}</th>)}</tr></thead>
      <tbody>{forms.map((f, i) => <tr key={NAMES[i].id}><th scope="row">{NAMES[i].title}</th>{f.map((v, k) => <td key={k} data-h={`Table ${FORMS[k]}`}>{v.left.toFixed(1)}</td>)}</tr>)}</tbody>
    </table>
  );
}

/** Two checks by the same person with nothing changed but the day: how many lamps apart they came out. */
export function Twice() {
  const { counts, needs } = again.find((a) => a.wobble === WOBBLE)!, last = counts.reduce((a, c, i) => (c ? i : a), 0), most = Math.max(...counts), shown = counts.slice(0, last + 1);
  return (
    <figure className="m-0">
      <div role="img" aria-label={`Of ${many} players who did two checks with nothing changed: ${shown.map((c, i) => `${c} came out ${i} lamps apart`).join(", ")}. Simulated.`}>
        <div className="flex items-end gap-1.5 md:gap-2.5">{shown.map((c, i) => <span key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-[17px] font-semibold tabular-nums"><span>{c}</span><span className={cn("rc-bar", i >= needs && "rc-far")} style={{ height: `${Math.max(3, (c / most) * 190).toFixed(0)}px` }} /><span>{i}</span></span>)}</div>
        <p className="m-0 mt-1 text-center text-[17px] text-muted-foreground">lamps apart on the left, of 10</p>
      </div>
      <figcaption className="mt-4 max-w-[54ch] text-[17px] text-muted-foreground">Simulated. {many} players did two checks on two of the tables, and nothing had changed in between but the day.</figcaption>
    </figure>
  );
}
