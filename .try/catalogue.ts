import { family } from "../family/web-test/truth/people";
import { pagesOf } from "../family/web-test/truth/pages";
import { at, browser } from "./world";
import { writeFileSync } from "node:fs";
browser();
const [from, to, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]], seen = new Map<string, { n: number; ex: string; seed: number }>();
const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)";
const shape = (t: string, name: string) => t.split(name).join("NAME").replace(new RegExp(`(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)?,? ?(?:${MONTH} \\d{1,2}|\\d{1,2} ${MONTH})(?:,? \\d{4})?`, "g"), " DAY").replace(/\d+(?:\.\d+)?/g, "#").replace(/\s+/g, " ").trim();
let t0 = performance.now(), rounds = 0;
for (let i = from; i <= to; i++) {
  const f = family(i, 60);
  rounds += f.rounds.length;
  try {
    const p = at(f.tz, f.now, () => pagesOf(f));
    const add = (page: string, t: string) => { const k = `${page} | ${shape(t, f.name)}`, had = seen.get(k); if (had) had.n++; else seen.set(k, { n: 1, ex: t, seed: i }); };
    for (const k of ["today", "rounds", "week", "clinic", "list", "everyone", "sheet"] as const) for (const t of p[k]) add(k, t);
    for (const t of p.note.split("\n")) for (const s of t.split(/(?<=[.!?]) (?=[A-Z])/)) add("note", s);
    for (const t of p.starters) for (const s of t.text.split(/(?<=[.!?]) (?=[A-Z])/)) add(`starter ${t.id}`, s);
    for (const e of p.each) { add("round", e.words); for (const l of e.lines) add("round line", l); for (const [k, v] of e.rows) add("round row", `${k}: ${v}`); }
  } catch (e) { console.log("seed", i, (e as Error).stack?.split("\n").slice(0, 4).join(" / ")); }
}
writeFileSync(out, [...seen].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => `${v.n}\t${k}\t(${v.seed}) ${v.ex}`).join("\n"));
console.log(to - from + 1, "families,", rounds, "rounds,", seen.size, "shapes,", ((performance.now() - t0) / (to - from + 1)).toFixed(0), "ms each");
