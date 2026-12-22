// Saved versions of the site (versions/README.md): each folder in versions/ is served at /<name>, and versions/live says
// which one everybody gets at the main address. "today" is the site built from this code.
import { cpSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import type { Plugin } from "vite";

const folder = resolve(__dirname, "..", "versions");
export const SAVED = readdirSync(folder, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);

/** Which version the main address shows, checked, so a typing mistake stops the build and not the site. */
export function liveVersion(said = readFileSync(join(folder, "live"), "utf8").trim()): string {
  if (said !== "today" && !SAVED.includes(said)) throw new Error(`versions/live says "${said}". It can be: ${["today", ...SAVED].join(", ")}`);
  return said;
}

/** The addresses of a folder's pages: index.html is "/", play.html is "/play", docs/safety.html is "/docs/safety". */
export const pagesIn = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: "utf8" }).map((f) => f.split(sep).join("/")).filter((f) => f.endsWith(".html") && f !== "404.html").map((f) => (f === "index.html" ? "/" : `/${f.slice(0, -5)}`)).sort();

/** Redirect rules that send every page of today's site to the same page of a saved one, or to its home page if it has none.
 *  A help page (/docs/safety) used to be a part of one long page (/docs#safety), so it goes there. */
export const redirectsTo = (name: string, today: string[], saved: string[]): string =>
  today.map((p) => {
    const [, shelf, id] = p.split("/");
    return `${p} /${name}${saved.includes(p) ? p : id && saved.includes(`/${shelf}`) ? `/${shelf}#${id}` : "/"} 302\n`;
  }).join("");

const BAR = /\s*<!--version-bar-->[\s\S]*?<!--\/version-bar-->/;

export function versions(live = liveVersion()): Plugin {
  let out = "";
  return {
    name: "purna-versions",
    apply: "build",
    configResolved(c) { out = c.build.outDir; },
    closeBundle() {
      if (!existsSync(join(out, "index.html"))) return; // the build stopped before this
      const today = pagesIn(out);
      for (const name of SAVED) cpSync(join(folder, name), join(out, name), { recursive: true });
      if (live === "today") return;
      // Everyone gets the saved version: without the bar, because this is the site now.
      const rules = join(out, "_redirects"), home = join(out, live);
      writeFileSync(rules, redirectsTo(live, today, pagesIn(home)) + readFileSync(rules, "utf8"));
      for (const f of readdirSync(home)) if (f.endsWith(".html")) writeFileSync(join(home, f), readFileSync(join(home, f), "utf8").replace(BAR, ""));
    },
  };
}
