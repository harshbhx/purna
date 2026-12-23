// Which measure tells which two apart. One row for each question, one column for each measure, and in every cell how many
// times in a hundred that measure alone would put the two in the right order. On a phone each question opens by itself, with
// the measures that help first.
import { cn } from "@/lib/utils";
import { DATA } from "./data";
import { MEASURES, QUESTIONS } from "./names";

/** How good a measure is at one question, in four steps, each with a look and a name. */
export const STEPS = [{ from: 90, name: "Nearly always right", like: 95 }, { from: 75, name: "Mostly right", like: 80 }, { from: 60, name: "A little better than a coin", like: 65 }, { from: 0, name: "A coin would do as well", like: 50 }] as const;
export const stepOf = (n: number) => STEPS.findIndex((s) => n >= s.from);
/** Out of a hundred, and never 100 unless it really is. */
export const outOf100 = (p: number) => (p < 1 ? Math.min(99, Math.round(p * 100)) : 100);

export const Disc = ({ n, className }: { n: number; className?: string }) => <span className={cn("ra-disc", `ra-${stepOf(n)}`, className)}>{n}</span>;

export function Key() {
  return <ul className="m-0 flex list-none flex-wrap gap-x-9 gap-y-2.5 p-0 text-[17px]">{STEPS.map((s) => <li key={s.name} className="flex items-center gap-3"><Disc n={s.like} className="ra-small" />{s.name}</li>)}</ul>;
}

export function Apart() {
  const rows = DATA.apart.map((a) => ({ id: a.id, words: QUESTIONS[a.id], right: a.right.map(outOf100) }));
  return (
    <>
      <table className="ra-table max-lg:hidden">
        <caption className="sr-only">How many times in a hundred each measure alone puts one round of each player in the right order. Simulated players.</caption>
        <thead><tr><th scope="col">The question</th>{MEASURES.map((m) => <th key={m.id} scope="col">{m.short}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.id}><th scope="row">{r.words}</th>{r.right.map((n, i) => <td key={MEASURES[i].id}><Disc n={n} /></td>)}</tr>)}</tbody>
      </table>
      <div className="lg:hidden">
        {rows.map((r) => {
          const all = r.right.map((n, i) => ({ m: MEASURES[i], n })).sort((a, b) => b.n - a.n), helps = all.filter((x) => stepOf(x.n) < 3), no = all.filter((x) => stepOf(x.n) === 3);
          return (
            <details key={r.id} className="ra-fold" open={r.id === "field"}>
              <summary><span className="display text-[22px] leading-[1.15]">{r.words}</span><span aria-hidden="true" className="ra-plus" /></summary>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">{helps.map((x) => <li key={x.m.id} className="flex items-center gap-3.5 text-[17px] leading-snug"><Disc n={x.n} className="ra-small" />{x.m.name}</li>)}</ul>
              {no.length > 0 && <p className="m-0 mt-3 text-[17px] leading-normal text-muted-foreground"><b className="font-semibold text-foreground">No use here:</b> {no.map((x) => `${x.m.name[0].toLowerCase()}${x.m.name.slice(1)} (${x.n})`).join("; ")}.</p>}
            </details>
          );
        })}
      </div>
    </>
  );
}

/** The first question again, by how far past the middle they still look by themselves: a few measures of one round, and one check. */
const HERE = ["left", "coc", "turn", "extra", "hints"] as const, ON_A_PHONE = ["left", "hints"];
export function Milder() {
  return (
    <table className="ra-table ra-milder">
      <caption className="sr-only">The question “misses the left, or typical?” by how far past the middle they look by themselves. Simulated players.</caption>
      <thead><tr><th scope="col">They look this far past the middle</th>{HERE.map((id) => <th key={id} scope="col" className={cn(!ON_A_PHONE.includes(id) && "max-md:hidden")}>{MEASURES.find((m) => m.id === id)!.short}</th>)}<th scope="col">Found on the left in a check</th></tr></thead>
      <tbody>{DATA.mild.map((b) => <tr key={b.from}><th scope="row">{b.from} to {b.to} cm</th>{HERE.map((id) => <td key={id} className={cn(!ON_A_PHONE.includes(id) && "max-md:hidden")}><Disc n={outOf100(b.right[MEASURES.findIndex((m) => m.id === id)])} /></td>)}<td><Disc n={outOf100(b.check)} /></td></tr>)}</tbody>
    </table>
  );
}
