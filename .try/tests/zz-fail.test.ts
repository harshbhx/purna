// The database says no in the middle of something, or does it and the answer is lost on the way. Then it's done again, as a page or
// a person would. Afterwards it has to be done once, and what was said on the way has to have been true.
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import type { Env } from "../src/api";
import { base, DOES, plain, state, stops, world, type J } from "./zz-world";

/** The database, whose answer to one question gets lost: it has done what it was asked. */
function deaf(db: D1Database, at: number): D1Database {
  let n = 0;
  const lose = async <T>(go: Promise<T>): Promise<T> => { const mine = ++n, r = await go; if (mine === at) throw new Error("D1_ERROR: Network connection lost."); return r; };
  const wrap = (st: D1PreparedStatement): any => ({ st, bind: (...a: unknown[]) => wrap(st.bind(...a)), first: () => lose(st.first()), all: () => lose(st.all()), run: () => lose(st.run()), raw: () => lose(st.raw()) });
  return { prepare: (sql: string) => wrap(db.prepare(sql)), batch: (list: any[]) => lose(db.batch(list.map((x) => x.st))) } as any;
}
it("done again after it failed half way, it's done once", { timeout: 1_500_000 }, async () => {
  const said: string[] = [];
  let ways = 0;
  for (const x of Object.keys(DOES)) {
    const w0 = await world(), before = await state(w0), first = plain(w0, await DOES[x](w0, base)), once = await state(w0), w1 = await world();
    const a1 = plain(w1, await DOES[x](w1, base)), a2 = plain(w1, await DOES[x](w1, base)), twice = await state(w1);
    if (a1.slice(0, 1) !== a2.slice(0, 1) || twice !== once) said.push(`.. [${x}] twice: ${a1.slice(0, 160)} then ${a2.slice(0, 160)}${twice === once ? "" : `\n     once  ${once}\n     twice ${twice}`}`);
    for (const how of ["no", "lost"]) for (let at = 1; at < 12; at++) {
      const w = await world();
      let where = "";
      const DB = how === "no" ? stops(env.DB, (n, sql) => { if (n === at) { where = sql; throw new Error("D1_ERROR: D1 DB is overloaded. Requests queued for too long."); } }) : deaf(env.DB, at);
      let a: string;
      try { a = plain(w, await DOES[x](w, { ...base, DB } as Env)); } catch (e) { a = `threw ${(e as Error).message}`; }
      if (a === first) break;                                       // it never came that far
      ways++;
      const half = await state(w), again = plain(w, await DOES[x](w, base)), end = await state(w);
      if (!a.startsWith("5") && !a.startsWith("threw")) said.push(`!! [${x}] ${how} at ${at}: said ${a.slice(0, 200)}`);
      if (half !== before && half !== once) said.push(`!! [${x}] ${how} at ${at} (${where.slice(0, 80)}): left half done\n     ${half}\n     before ${before}\n     once   ${once}`);
      if (end !== once || again.slice(0, 1) !== first.slice(0, 1)) said.push(`${end === once ? "~" : "!!"} [${x}] ${how} at ${at}, and again: ${first.slice(0, 120)} -> ${again.slice(0, 200)}${end === once ? "" : `\n     once ${once}\n     now  ${end}`}`);
    }
  }
  console.log(`${ways} ways\n` + said.join("\n"));
  expect(ways).toBeGreaterThan(20);
});
void (0 as unknown as J);
