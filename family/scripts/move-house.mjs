// Moves Purna to another address, everywhere at once. docs/15-MOVING-HOUSE.md has the whole move, step by step.
//   node family/scripts/move-house.mjs purna.tech            says what would change
//   node family/scripts/move-house.mjs purna.tech --write    changes it
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(import.meta.url), "../../.."), [to] = process.argv.slice(2).filter((a) => !a.startsWith("--")), write = process.argv.includes("--write");
const from = /SITE = "https:\/\/([^"]+)"/.exec(readFileSync(resolve(ROOT, "family/web/src/lib/facts.ts"), "utf8"))[1];
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(to ?? "") || to === from) { console.error(`Purna lives at ${from}. Say where to: node family/scripts/move-house.mjs purna.tech`); process.exit(1); }
/** What was true on the day it was written stays as it was, and so does every list of all the addresses. */
const PAST = [/^devpost\//, /^family\/versions\//, /^docs\/(03|08|11|12|13|15)-/, /^family\/wrangler\.toml$/, /^family\/web\/public\/_headers$/, /^family\/web-test\/addresses\.test\.ts$/];
const files = execFileSync("git", ["grep", "-Il", "--fixed-strings", from], { cwd: ROOT, encoding: "utf8" }).trim().split("\n").filter((f) => !PAST.some((p) => p.test(f)));
let n = 0;
for (const f of files) {
  const s = readFileSync(resolve(ROOT, f), "utf8"), parts = s.split(from);
  n += parts.length - 1;
  console.log(`${String(parts.length - 1).padStart(4)}  ${f}`);
  if (write) writeFileSync(resolve(ROOT, f), parts.join(to));
}
// The new address joins the old ones on the same Worker: links people already have, and Lenses already installed, keep working.
const w = resolve(ROOT, "family/wrangler.toml"), toml = readFileSync(w, "utf8");
if (!toml.includes(`"${to}"`) && write) writeFileSync(w, toml.replace("routes = [\n", `routes = [\n  { pattern = "${to}", custom_domain = true },\n`));
// So does the line for watching along. Older Safaris open one only to an address that's named, whichever one the page came from.
const h = resolve(ROOT, "family/web/public/_headers"), headers = readFileSync(h, "utf8");
if (!headers.includes(`wss://${to}`) && write) writeFileSync(h, headers.replaceAll("connect-src 'self'", `connect-src 'self' wss://${to}`));
console.log(`${n} places in ${files.length} files, from ${from} to ${to}${write ? ". Changed." : ". Nothing changed yet: add --write."}`);
