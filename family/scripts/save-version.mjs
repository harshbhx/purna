// Saves the site as it was at one point in its history, so it opens at /<name> for good (versions/README.md):
//   node scripts/save-version.mjs <git tag> <name> "<one sentence for the bar on top>"
// It checks that tag out into a temporary folder, moves the site's own links under /<name>, builds it, and keeps the
// result in versions/<name>. A saved version runs in a box of its own (src/worker.ts): it can't open a family's page.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const [ref, name, sentence] = process.argv.slice(2);
if (!ref || !/^[a-z][a-z0-9-]*$/.test(name ?? "") || !sentence) throw new Error('Usage: node scripts/save-version.mjs <git tag> <name> "<sentence>"');

const family = resolve(import.meta.dirname, ".."), repo = resolve(family, "..");
const work = mkdtempSync(join(tmpdir(), "purna-version-")), old = join(work, "family"), web = join(old, "web");
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" });
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));
const edit = (file, f) => { const was = readFileSync(file, "utf8"), now = f(was); if (now !== was) writeFileSync(file, now); };

run("git", ["worktree", "add", "--detach", work, ref], repo);
try {
  // The site's own addresses: its pages, and the folders in public/. /lens.zip and the installers stay at the root.
  const own = [
    ...readdirSync(web).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5)).filter((p) => p !== "index" && p !== "404"),
    ...readdirSync(join(web, "public")).filter((f) => statSync(join(web, "public", f)).isDirectory()),
  ].join("|");
  // A page can share its address with an API route: api("/doctor") is the server's, href="/doctor" is ours to move.
  const page = new RegExp(`(?<!\\bapi(?:<[^>]*>)?\\()(["'\`(]|location\\.origin\\})/(${own})(?=["'\`)#?/])`, "g");
  const home = /(href=|href: |replace\()(["'`])\/(?=["'`#])/g;
  for (const f of files(join(web, "src"))) if (/\.(tsx?|md)$/.test(f)) edit(f, (s) => s.replace(page, `$1/${name}/$2`).replace(home, `$1$2/${name}/`));

  run("npm", ["ci", "--no-audit", "--no-fund"], old);
  run("npx", ["vite", "build", "--base", `/${name}/`, "--logLevel", "warn"], old);

  const dist = join(old, "dist");
  for (const f of ["_headers", "_redirects", "robots.txt", "sitemap.xml", "manifest.webmanifest", "install.sh", "install.ps1"]) rmSync(join(dist, f), { force: true });
  const bar = `<!--version-bar--><div role="region" aria-label="Saved version" style="position:relative;z-index:80;display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;justify-content:center;padding:9px 16px;background:#2a1140;color:#fff;font:500 15px/1.4 system-ui,sans-serif;text-align:center"><span>${sentence}</span><a href="/" style="color:#ffb11a;font-weight:650">Back to Purna today</a></div><!--/version-bar-->`;
  for (const f of readdirSync(dist)) if (f.endsWith(".html")) {
    edit(join(dist, f), (s) => s
      .replace(/\s*<link rel="manifest"[^>]*>/, "")
      .replace(/<meta charset="utf-8">/, `$&\n  <meta name="robots" content="noindex">`)
      .replace(/<body([^>]*)>/, `<body$1>\n  ${bar}`));
  }
  rmSync(join(family, "versions", name), { recursive: true, force: true });
  cpSync(dist, join(family, "versions", name), { recursive: true });
  console.log(`Saved ${ref} as versions/${name}: ${files(dist).length} files. It opens at /${name} after the next build.`);
} finally {
  run("git", ["worktree", "remove", "--force", work], repo);
}
