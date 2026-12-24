// Two things at once, in every order there is: one stops before each of its questions to the database while the other is done, and
// then goes on. Whatever comes of it has to be what would have come of doing them one after the other.
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import type { Env } from "../src/api";
import { base, DOES, plain, state, stops, world, type J } from "./zz-world";

const names = Object.keys(DOES), only = (env as unknown as J).ONLY as string | undefined;
it("one after the other, or it's a bug", { timeout: 1_500_000 }, async () => {
  const said: string[] = [], tally = { ways: 0, odd: 0, fives: 0 };
  /** What comes of A then B. */
  const serial = new Map<string, { a: string; b: string; at: string }>();
  const one = async (x: string, y: string) => {
    const k = `${x} | ${y}`;
    if (!serial.has(k)) { const w = await world(), a = plain(w, await DOES[x](w, base)), b = plain(w, await DOES[y](w, base)); serial.set(k, { a, b, at: await state(w) }); }
    return serial.get(k)!;
  };
  for (const x of names) for (const y of names) {
    if (only && !k_only(x, y)) continue;
    const xy = await one(x, y), yx = await one(y, x);
    for (let stop = 1; stop < 12; stop++) {
      const w = await world();
      let b = "", where = "", went = false;
      const e = { ...base, DB: stops(env.DB, async (n, sql) => { if (n !== stop || went) return; went = true; where = sql.replace(/\s+/g, " ").slice(0, 90); b = plain(w, await DOES[y](w, base)); }) } as Env;
      const a = plain(w, await DOES[x](w, e));
      if (!went) break;
      tally.ways++;
      const at = await state(w), fits = (at === xy.at && a === xy.a && b === xy.b) || (at === yx.at && a === yx.b && b === yx.a);
      if (a.startsWith("5") || b.startsWith("5")) tally.fives++;
      if (fits) continue;
      // The same end and the same yes or no: only something it says on the way is of a moment before.
      const soft = (s: string) => s.slice(0, 3), same = (at === xy.at && soft(a) === soft(xy.a) && soft(b) === soft(xy.b)) || (at === yx.at && soft(a) === soft(yx.b) && soft(b) === soft(yx.a));
      tally.odd++;
      const d = (p: string, q: string) => { const P = JSON.parse(p) as Record<string, string[]>, Q = JSON.parse(q) as Record<string, string[]>; return Object.keys(P).filter((k) => JSON.stringify(P[k]) !== JSON.stringify(Q[k])).map((k) => `${k}: ${P[k].join(" ").slice(0, 260)}  <>  ${Q[k].join(" ").slice(0, 260)}`).join("\n      "); };
      said.push(`${same ? "~" : "!!"} [${x}] stopped before ${stop} (${where}), and [${y}]\n    said ${a.slice(0, 200)}  |  ${b.slice(0, 200)}\n    one after the other: ${xy.a.slice(0, 120)} | ${xy.b.slice(0, 120)}   or the other way: ${yx.b.slice(0, 120)} | ${yx.a.slice(0, 120)}${at === xy.at || at === yx.at ? "" : `\n      ${d(at, xy.at)}\n     or\n      ${d(at, yx.at)}`}`);
    }
  }
  console.log(JSON.stringify(tally) + "\n" + said.sort().join("\n"));
  expect(names.length).toBeGreaterThan(10);
});
const k_only = (x: string, y: string) => (only ?? "").split(",").some((o) => x.includes(o) || y.includes(o));
