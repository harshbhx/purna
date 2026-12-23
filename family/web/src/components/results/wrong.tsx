// How often Purna is wrong. What both pages told families in whom nothing changed, by the rule Purna had until 23 December 2026
// and by the one it has now; what the new one costs when something really does change; and what the therapist's findings say
// about each kind of search.
import { cn } from "@/lib/utils";
import { DATA, type Change } from "./data";
import { CHANGED_ON, FAMILIES, MARKS, SAID_AFTER, WOBBLE } from "./limits";
import { inWords, NAMES } from "./names";

/** The first rule, or the one Purna has now. */
export type Which = "before" | "now";
/** After the first of MARKS, or after the second. */
export type At = 0 | 1;
export const runOf = (grow: number, level: Change["level"] = "home", { wobble = WOBBLE as number, tie = 0 } = {}) => DATA.change.find((c) => c.grow === grow && c.level === level && c.wobble === wobble && c.tie === tie)!;
/** How many families were told each thing by then, and how many had been told "more" or "less" at least once. */
export function told(c: Change, rule: Which, at: At) {
  const n = { m: 0, h: 0, l: 0, s: 0, a: 0 }, said = c[rule][at];
  for (const x of said.toLowerCase()) n[x as keyof typeof n]++;
  return { more: n.m + n.h, alone: n.h, less: n.l, quiet: n.s + n.a, ever: said.replace(/[^A-Z]/g, "").length };
}

/** Five hundred families in whom nothing changed, one dot each, and what they were told after the last round. */
export function Alarms({ rule }: { rule: Which }) {
  const { more, less } = told(runOf(0), rule, 1), cols = 25, at = (i: number) => ({ cx: (i % cols) * 20 + 10, cy: Math.floor(i / cols) * 20 + 10 });
  return (
    <svg viewBox={`0 0 500 ${(FAMILIES / cols) * 20}`} role="img" aria-label={`${FAMILIES} dots, one for each family in whom nothing changed, ${rule === "now" ? "by the rule Purna has now" : `by the rule it had until ${CHANGED_ON}`}. After ${MARKS[1]} rounds ${more} were told that more is being found, ${less} that less is, and the other ${FAMILIES - more - less} heard nothing wrong. Simulated.`} className="block h-auto w-full">
      {Array.from({ length: FAMILIES }, (_, i) => (i < more ? <circle key={i} {...at(i)} r="8" className="rw-more" /> : i < more + less ? <circle key={i} {...at(i)} r="6.4" className="rw-less" /> : <circle key={i} {...at(i)} r="3.4" className="rw-quiet" />))}
    </svg>
  );
}

const pct = (n: number) => Math.round((n / FAMILIES) * 100);
const RULES: [rule: Which, name: string][] = [["before", "Before"], ["now", "Now"]];
/** What both rules told families, one bar under the other: when nothing changes, and when they really come to look further. */
export function Told() {
  return (
    <div className="rw-told">
      {([0, 1] as const).map((at) => (
        <div key={at}>
          <h4 className="display m-0 text-[27px]">After {inWords(MARKS[at])} rounds</h4>
          {[0, 10, 20].map((g) => (
            <div key={g} className="mt-6">
              <p className="m-0 text-[17px]">{g ? <>They look <b className="font-semibold">{g} cm</b> further</> : <b className="font-semibold">Nothing changes</b>}</p>
              <dl className="m-0 mt-1.5 flex flex-col gap-1">
                {RULES.map(([rule, name]) => {
                  const t = told(runOf(g), rule, at), [m, l] = [pct(t.more), pct(t.less)], s = 100 - m - l;
                  return (
                    <div key={rule} className="rw-row">
                      <dt>{name}</dt>
                      <dd className="m-0">
                        <span className="rw-bar" aria-hidden="true">{([["rw-m", m], ["rw-s", s], ["rw-l", l]] as const).map(([c, v]) => v > 0 && <span key={c} className={cn("rw-seg", c)} style={{ width: `${v}%` }}><span className={v < 10 ? "rw-one" : undefined}>{v}<i>%</i></span></span>)}</span>
                        <span className="sr-only">{m}% read “finding more”, {l}% “finding less”, and {s}% neither.</span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
export const ToldKey = () => <ul className="m-0 flex list-none flex-wrap gap-x-8 gap-y-2.5 p-0 text-[17px]">{([["rw-m", "“Finding more”"], ["rw-s", "“No clear change”, or everything found"], ["rw-l", "“Finding less”"]] as const).map(([c, words]) => <li key={c} className="flex items-center gap-3"><span aria-hidden="true" className={cn("h-[22px] w-9 shrink-0 rounded-[7px]", c)} />{words}</li>)}</ul>;

/** The findings that say something has changed, as the script counts them, by the titles the therapist reads. */
export const CHANGES = { alone: "Finds more of the left without a hint", tidier: "Searches in a tidier order", turns: "Turns further to the left", "start-now": "Now starts on the left more often", waiting: "More of the left now comes only after a hint" } as const;
/** How many therapist's pages showed one of them by then, or any (no id). */
export const foundIn = (c: Change, at: At, id?: keyof typeof CHANGES) => (id ? c.findings[at][Object.keys(CHANGES).indexOf(id)] : c.anyFinding[at]);

/** Every run in one table: the level, the size of an ordinary day, and what both rules said. */
export function AllRuns() {
  const level = { home: "Purna’s choice", standard: "Standard" }, pair = (c: Change, rule: Which, at: At) => { const t = told(c, rule, at); return `${pct(t.more)}, ${pct(t.less)}`; };
  const cols: [head: string, cell: (c: Change) => string][] = [
    ["Level", (c) => level[c.level]], ["An ordinary day", (c) => `${c.wobble} cm${c.tie ? ", in runs" : ""}`],
    ...([0, 1] as const).flatMap((at) => RULES.map(([rule]): [string, (c: Change) => string] => [`${rule === "now" ? "Now" : "First rule"}, ${MARKS[at]} rounds: more, less`, (c) => pair(c, rule, at)])),
    [`At least once by the ${MARKS[1]}th: first rule, now`, (c) => `${pct(told(c, "before", 1).ever)}, ${pct(told(c, "now", 1).ever)}`], [`Any finding about change, ${MARKS[1]} rounds`, (c) => `${pct(foundIn(c, 1))}`],
  ];
  return (
    <table className="rr-table rr-fold rr-runs">
      <thead><tr><th scope="col">Really changed</th>{cols.map(([h]) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{DATA.change.map((c) => <tr key={`${c.level}${c.grow}${c.wobble}${c.tie}`}><th scope="row">{c.grow === 0 ? "Nothing" : c.grow > 0 ? `${c.grow} cm further` : `${-c.grow} cm less far`}</th>{cols.map(([h, cell]) => <td key={h} data-h={h}>{cell(c)}</td>)}</tr>)}</tbody>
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
