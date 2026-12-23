// How often Purna is wrong: what the family's page and the therapist's say about change when nothing changed, and when
// something did; and what the therapist's findings say about each kind of search.
import { cn } from "@/lib/utils";
import { DATA, type Change } from "./data";
import { FAMILIES, GROWTHS, SAID_AFTER, WOBBLE } from "./limits";
import { NAMES } from "./names";

export type Page = "family" | "therapist";
export const runOf = (grow: number, level: Change["level"] = "home", wobble: number = WOBBLE) => DATA.change.find((c) => c.grow === grow && c.level === level && c.wobble === wobble)!;
/** How many pages said each thing after the last round. */
export function saidBy(c: Change, page: Page) {
  const n = { m: 0, l: 0, s: 0, a: 0, u: 0 };
  for (const x of c[page].toLowerCase()) n[x as keyof typeof n]++;
  return { more: n.m, less: n.l, quiet: n.s + n.a + n.u };
}
/** Pages that had said "more" or "less" at least once along the way. */
export const everSaid = (c: Change, page: Page) => c[page].replace(/[^A-Z]/g, "").length;

/** Five hundred families in whom nothing changed, one dot each. */
export function Alarms() {
  const { more, less } = saidBy(runOf(0), "family"), cols = 25, at = (i: number) => ({ cx: (i % cols) * 20 + 10, cy: Math.floor(i / cols) * 20 + 10 });
  return (
    <svg viewBox={`0 0 500 ${(FAMILIES / cols) * 20}`} role="img" aria-label={`${FAMILIES} dots, one for each family in whom nothing changed. ${more} were told that more is being found, ${less} that less is, and the other ${FAMILIES - more - less} heard nothing wrong. Simulated.`} className="block h-auto w-full">
      {Array.from({ length: FAMILIES }, (_, i) => (i < more ? <circle key={i} {...at(i)} r="8" className="rw-more" /> : i < more + less ? <circle key={i} {...at(i)} r="6.4" className="rw-less" /> : <circle key={i} {...at(i)} r="3.4" className="rw-quiet" />))}
    </svg>
  );
}

/** The findings that say something has changed, as the script counts them, by the titles the therapist reads. */
export const CHANGES = { alone: "Finds more of the left before any hint", tidier: "Searches in a tidier order", turns: "Turns further to the left", "start-now": "Now starts on the left more often", waiting: "More of the left now comes only after a hint" } as const;
/** How many therapist's pages showed one of them, or any (no id). */
export const foundIn = (c: Change, id?: keyof typeof CHANGES) => (id ? c.findings[Object.keys(CHANGES).indexOf(id)] : c.anyFinding);

const pct = (n: number) => Math.round((n / FAMILIES) * 100);
/** What one of the two pages said after twelve rounds, for every size of real change. */
export function Heard({ page, title }: { page: Page; title: string }) {
  return (
    <div>
      <h4 className="display m-0 text-[27px]">{title}</h4>
      <dl className="m-0 mt-5 flex flex-col gap-4">
        {[0, ...GROWTHS].map((g) => {
          const { more, less } = saidBy(runOf(g), page), [m, l] = [pct(more), pct(less)], s = 100 - m - l;
          return (
            <div key={g}>
              <dt className="text-[17px]">{g ? <>They look <b className="font-semibold">{g} cm</b> further</> : <b className="font-semibold">Nothing changes</b>}</dt>
              <dd className="m-0 mt-1">
                <span className="rw-bar" aria-hidden="true">{([["rw-m", m], ["rw-s", s], ["rw-l", l]] as const).map(([c, v]) => v > 0 && <span key={c} className={cn("rw-seg", c)} style={{ width: `${v}%` }}><span className={v < 10 ? "rw-one" : undefined}>{v}<i>%</i></span></span>)}</span>
                <span className="sr-only">{m}% read “finding more”, {l}% “finding less”, and {s}% neither.</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
export const HeardKey = () => <ul className="m-0 flex list-none flex-wrap gap-x-8 gap-y-2.5 p-0 text-[17px]">{([["rw-m", "“Finding more”"], ["rw-s", "“No clear change”, or everything found"], ["rw-l", "“Finding less”"]] as const).map(([c, words]) => <li key={c} className="flex items-center gap-3"><span aria-hidden="true" className={cn("h-[22px] w-9 shrink-0 rounded-[7px]", c)} />{words}</li>)}</ul>;

/** Every run in one table: the level, the size of an ordinary day, and what both pages said. */
export function AllRuns() {
  const level = { home: "Purna’s choice", standard: "Standard" }, heads = ["Really changed", "Level", "An ordinary day", "Family’s page: more, less", "Therapist’s page: more, less", "Either word at least once: family’s, therapist’s", "Any finding about change"];
  return (
    <table className="rr-table rr-fold rr-runs">
      <thead><tr>{heads.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{DATA.change.map((c) => {
        const f = saidBy(c, "family"), t = saidBy(c, "therapist"), cells = [level[c.level], `${c.wobble} cm`, `${pct(f.more)}, ${pct(f.less)}`, `${pct(t.more)}, ${pct(t.less)}`, `${pct(everSaid(c, "family"))}, ${pct(everSaid(c, "therapist"))}`, `${pct(foundIn(c))}`];
        return <tr key={`${c.level}${c.grow}${c.wobble}`}><th scope="row">{c.grow === 0 ? "Nothing" : c.grow > 0 ? `${c.grow} cm further` : `${-c.grow} cm less far`}</th>{cells.map((v, i) => <td key={heads[i + 1]} data-h={heads[i + 1]}>{v}</td>)}</tr>;
      })}</tbody>
    </table>
  );
}

const SAYS: Record<string, string> = { left: "Misses more on the left", right: "Misses more on the right", start: "Starts on the right", objects: "Takes things broken on their left for whole", slowLeft: "Takes longer on the left", slowRight: "Takes longer on the right" };
/** Which findings are true of which player: the ones we built in. */
const TRUE: Record<(typeof NAMES)[number]["id"], string[]> = { typical: [], left: ["left", "start", "slowLeft"], right: ["right", "slowRight"], object: ["objects"], field: ["slowLeft"] };
/** Of a hundred therapist's pages, how many would show each finding. A disc: it's true of that player. A ring: it isn't. */
export function Findings() {
  const { ids, players } = DATA.said;
  return (
    <figure className="m-0">
      <table className="ra-table rw-said">
        <thead><tr><th scope="col">The player</th>{ids.map((id) => <th key={id} scope="col">{SAYS[id]}</th>)}<th scope="col">None of these</th></tr></thead>
        <tbody>{players.map((p, i) => (
          <tr key={NAMES[i].id}><th scope="row">{NAMES[i].title}</th>
            {[...p.share, p.none].map((v, k) => {
              const n = Math.round(v * 100), id = ids[k], fits = id ? TRUE[NAMES[i].id].includes(id) : i === 0;
              return <td key={id ?? "none"} data-h={id ? SAYS[id] : "None of these"} className={cn(!n && "rw-zero")}><span className={cn("ra-disc", fits ? "ra-0" : n ? "rw-ring" : "ra-3")}>{n}</span></td>;
            })}
          </tr>
        ))}</tbody>
      </table>
      <figcaption className="mt-6 flex max-w-[76ch] flex-wrap items-center gap-x-8 gap-y-2.5 text-[17px] text-muted-foreground">
        <span className="flex items-center gap-3"><span aria-hidden="true" className="ra-disc ra-small ra-0" />True of that player</span><span className="flex items-center gap-3"><span aria-hidden="true" className="ra-disc ra-small rw-ring" />Not true of that player</span>
        <span className="basis-full">Simulated. {FAMILIES} players of each kind, {SAID_AFTER} rounds each. Out of 100.</span>
      </figcaption>
    </figure>
  );
}
