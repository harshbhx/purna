// After `npm run build`: the installers the site serves (dist/install.sh and dist/install.ps1) must be byte-identical
// to the master copies at the repo root (setup.sh and setup.ps1), and fit `irm | iex` and `curl | bash`.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const pairs = [["setup.sh", "install.sh"], ["setup.ps1", "install.ps1"]];
let bad = 0;
const fail = (m) => { console.error("FAIL " + m); bad++; };

for (const [from, to] of pairs) {
  const src = resolve(here, "../..", from);
  const out = resolve(here, "../dist", to);
  if (!existsSync(out)) { fail(`dist/${to} is missing (run npm run build)`); continue; }
  const a = readFileSync(src);
  const b = readFileSync(out);
  if (!a.equals(b)) fail(`dist/${to} differs from ${from}`);
  if (a[0] === 0xef && a[1] === 0xbb && a[2] === 0xbf) fail(`${from} starts with a UTF-8 BOM`);
  if (to === "install.sh" && a.subarray(0, 2).toString() !== "#!") fail("install.sh does not start with #!");
  if (!bad) console.log(`ok  dist/${to} == ${from} (${b.length} bytes)`);
}
process.exit(bad ? 1 : 0);
