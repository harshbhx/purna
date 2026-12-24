// After an accident the live database can be put back to an earlier minute (docs/18-IF-SOMETHING-GOES-WRONG.md says when). That
// brings back whatever people have deleted since. So one step comes before it, and one after:
//   npm run put-back -- before     writes down what was deleted, and says what to type next
//   npm run put-back -- after      deletes the same things again, checks that they've gone, and throws the note away
// If the deleting was the accident, `before` takes --wrong-from <the minute it began>: what went from then on isn't deleted again.
// To practise on a copy: --local <the folder given to `wrangler dev --persist-to`>.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { again, left, LIST, total, type Gone, type What } from "../src/lib/gone";

interface Joined { email: string; device: string; lang: string; created_at: number }
const NOTE = resolve(".tmp/put-back.json"), LINES = resolve(".tmp/put-back.sql"), [step, ...rest] = process.argv.slice(2);
/** What was typed after this word, if it's there. */
const said = (word: string): string | undefined => { const i = rest.indexOf(word); if (i >= 0 && !rest[i + 1]) throw new Error(`Nothing after ${word}.`); return i < 0 ? undefined : rest[i + 1]; };
const folder = said("--local"), wrongFrom = said("--wrong-from"), local = folder !== undefined;
const text = (s: string | number) => (typeof s === "number" ? String(s) : `'${s.replaceAll("'", "''")}'`);
const say = (n: Record<What, number>) => `${n.page} pages, ${n.round} rounds, ${n.note} notes, ${n.link} links`;

/** Asks the database, or changes it. The live one goes by its name, from a folder without our wrangler.toml: the id in there is
 *  only a placeholder. */
function ask<T>(sql: string[]): T[] {
  writeFileSync(LINES, sql.join(";\n") + ";\n", { mode: 0o600 });       // the addresses on the email list pass through it
  const where = local ? ["--local", "--persist-to", resolve(folder)] : ["--remote"], one = sql.length === 1 ? ["--command", sql[0]] : ["--file", LINES];
  const answer = execFileSync(resolve("node_modules/.bin/wrangler"), ["d1", "execute", "purna", ...where, "--yes", "--json", ...one], { cwd: local ? process.cwd() : tmpdir(), encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 });
  return (JSON.parse(answer.slice(answer.indexOf("["))) as { results?: T[] }[]).flatMap((r) => r.results ?? []);
}
const count = (gone: Gone[]) => total(left(gone).flatMap((sql) => ask<Record<What, number>>([sql])));

mkdirSync(resolve(".tmp"), { recursive: true });
if (step === "before") {
  if (existsSync(NOTE)) throw new Error(`There's a note already, from an earlier try: ${NOTE}. If that one was never finished, run "after" first. If it's of no use any more, delete it.`);
  const from = wrongFrom === undefined ? Infinity : Date.parse(wrongFrom);
  if (Number.isNaN(from)) throw new Error(`--wrong-from takes a minute like 2027-03-03T10:00:00+05:30, not "${wrongFrom}".`);
  const all = ask<Gone & { at: number }>([LIST]), gone = all.filter((g) => g.at < from), lately = gone.filter((g) => g.at > Date.now() - 86_400_000).length, list = ask<Joined>(["SELECT email, device, lang, created_at FROM notify"]);
  writeFileSync(NOTE, JSON.stringify({ gone, list }), { mode: 0o600 });
  const n = { page: 0, round: 0, note: 0, link: 0 };
  for (const g of gone) n[g.what]++;
  console.log(`Written down: ${say(n)} that people deleted or stopped in the last 30 days, and the ${list.length} addresses on the email list.${all.length > gone.length ? `\nLeft out, because the deleting was the accident: ${all.length - gone.length}.` : ""}${lately ? `\n${lately} of them went in the last 24 hours. If that was the accident, delete ${NOTE} and begin again with --wrong-from and the minute it began: "after" would delete them all again.` : ""}\n
Now put the database back, from a folder outside this repository:\n
  cd ${tmpdir()} && npx wrangler d1 time-travel restore purna --timestamp=2027-03-03T10:00:00+05:30\n
with your own minute, the last one when all was well. It prints a bookmark: write it down, because with it this can be undone. If the tables have
changed since that minute, run the last build on Cloudflare again. Then:\n
  npm run put-back -- after`);
} else if (step === "after") {
  const { gone, list } = JSON.parse(readFileSync(NOTE, "utf8")) as { gone: Gone[]; list: Joined[] };
  console.log(`Had come back: ${say(count(gone))}.`);
  if (gone.length) ask(again(gone));
  // The list as it was a moment before: without who had taken their address off, and with who has joined since. An empty one was
  // part of the accident, or never had anybody on it: then what came back stays.
  if (list.length) ask(["DELETE FROM notify", ...list.map((j) => `INSERT INTO notify (email, device, lang, created_at) VALUES (${[j.email, j.device, j.lang, j.created_at].map(text).join(", ")})`)]);
  const still = count(gone);
  if (Object.values(still).some((n) => n > 0)) throw new Error(`Still there: ${say(still)}. The note stays: ${NOTE}. Run this again.`);
  // They've been deleted twice now, and may have to be a third time.
  if (gone.length) ask(gone.map((g) => `INSERT OR REPLACE INTO gone (what, id, at) VALUES (${[g.what, g.id, Date.now()].map(text).join(", ")})`));
  for (const f of [NOTE, LINES]) rmSync(f, { force: true });
  console.log("All of them have gone again, and the note is thrown away.");
} else throw new Error('Say "before" or "after": npm run put-back -- before');
