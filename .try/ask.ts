import { family } from "../family/web-test/truth/people";
import { pagesOf } from "../family/web-test/truth/pages";
import { truthOf } from "../family/web-test/truth/raw";
import { check } from "../family/web-test/truth/claims";
import { at, browser } from "./world";
import { writeFileSync } from "node:fs";
browser();
const [from, to, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]], most = Number(process.argv[5] ?? 60);
const wrong = new Map<string, { n: number; ex: string[] }>(), un = new Map<string, { n: number; ex: string }>(), MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|June|July|August|September|October|November|December)";
const shape = (t: string, name: string) => t.split(name).join("NAME").replace(new RegExp(`(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), )?${MONTH} \\d{1,2}(?:, \\d{4})?`, "g"), "DAY").replace(/\d+(?:\.\d+)?/g, "#").slice(0, 170);
let t0 = performance.now(), rounds = 0, claims = 0;
for (let i = from; i <= to; i++) {
  const f = family(i, most); rounds += f.rounds.length;
  try {
    at(f.tz, f.now, () => {
      const p = pagesOf(f), t = truthOf(f), r = check({ today: p.today, rounds: p.rounds, week: p.week, clinic: p.clinic, list: p.list, everyone: p.everyone, sheet: p.sheet }, t);
      claims += r.claims;
      for (const w of r.wrong) { const k = `${w.page} | ${shape(w.text, f.name)}`, had = wrong.get(k) ?? { n: 0, ex: [] }; had.n++; if (had.ex.length < 4) had.ex.push(`(${i}) ${w.text.slice(0, 260)} => ${w.why.slice(0, 200)}`); wrong.set(k, had); }
      for (const w of r.unclaimed) { const k = `${w.page} | ${shape(w.text, f.name)}`, had = un.get(k); if (had) had.n++; else un.set(k, { n: 1, ex: `(${i}) ${w.text.slice(0, 200)}` }); }
    });
  } catch (e) { const k = `threw | ${(e as Error).message}`, had = wrong.get(k) ?? { n: 0, ex: [] }; had.n++; if (had.ex.length < 3) had.ex.push(`(${i}) ${(e as Error).stack?.split("\n").slice(0, 3).join(" / ")}`); wrong.set(k, had); }
}
const text = [`${to - from + 1} families, ${rounds} rounds, ${claims} claims asked about, ${((performance.now() - t0) / (to - from + 1)).toFixed(0)} ms each`, "", "WRONG", ...[...wrong].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${v.n}\t${k}\n${v.ex.map((e) => `\t\t${e}`).join("\n")}`), "", "NOBODY SPEAKS FOR", ...[...un].sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${v.n}\t${k}\t${v.ex}`)].join("\n");
writeFileSync(out, text); console.log(text.split("\n")[0]);
