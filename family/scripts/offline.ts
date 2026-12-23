// The list of everything a round needs without the internet, for the service worker (web/sw.js): the pages, and every file
// they load now or later, read from the finished build so it can't fall behind.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";

/** Pages that open without the internet. The safety page is one: it says what to do when someone feels unwell. */
export const OFFLINE_PAGES = ["/play", "/paper", "/family", "/docs/safety", "/offline"];
const ENTRIES = ["play", "paper", "family", "offline"];
/** Loaded only after someone switches the camera on, and half a megabyte: "Turn with your head" works offline once it's been used online. */
const LEAVE_OUT = /facefilter/i;
/** Fonts for browsers from before 2016. */
const OLD = /\.woff$/;

interface Chunk { type: string; fileName: string; name: string; isEntry?: boolean; imports: string[]; dynamicImports: string[]; moduleIds?: string[]; viteMetadata?: { importedCss: Set<string>; importedAssets: Set<string> } }

/** Every file reached from these entries: scripts, those they load later, styles, fonts, sounds and pictures. */
export function reached(bundle: Record<string, unknown>, entries: string[]): string[] {
  const all = bundle as Record<string, Chunk>, seen = new Set<string>();
  const visit = (file: string) => {
    const c = all[file];
    if (seen.has(file) || !c || c.type !== "chunk" || c.moduleIds?.some((m) => LEAVE_OUT.test(m))) return;
    seen.add(file);
    for (const f of [...(c.viteMetadata?.importedCss ?? []), ...(c.viteMetadata?.importedAssets ?? [])]) seen.add(f);
    for (const f of [...c.imports, ...c.dynamicImports]) visit(f);
  };
  for (const c of Object.values(all)) if (c.type === "chunk" && c.isEntry && entries.includes(c.name)) visit(c.fileName);
  return [...seen].sort();
}
/** The files a finished page names itself. */
export const named = (html: string) => [...html.matchAll(/(?:src|href)="(\/[^"#?]+\.(?:js|css|woff2|svg|png|webmanifest|avif|webp))"/g)].map((m) => m[1]);

export function offline(): Plugin {
  let out = "", root = "", files: string[] = [];
  return {
    name: "purna-offline",
    configResolved(c) { out = c.build.outDir; root = c.root; },
    generateBundle(_, bundle) { files = reached(bundle, ENTRIES); },
    closeBundle() {
      if (!existsSync(join(out, "play.html"))) return;
      const pages = OFFLINE_PAGES.map((p) => readFileSync(join(out, `${p.slice(1)}.html`), "utf8"));
      const table = readdirSync(join(out, "media/table")).filter((f) => f.endsWith(".avif") && !f.startsWith("show-")).map((f) => `/media/table/${f}`);    // offline, the live table is already there
      const list = [...new Set([...files.map((f) => `/${f}`), ...pages.flatMap(named), ...table])].filter((f) => !OLD.test(f) && existsSync(join(out, f))).sort();
      const code = readFileSync(resolve(root, "sw.js"), "utf8"), hash = createHash("sha256").update(code);
      for (const p of pages) hash.update(p);
      for (const f of list) hash.update(f).update(readFileSync(join(out, f)));
      const say: Record<string, string> = { __BUILD__: hash.digest("hex").slice(0, 12), __PAGES__: JSON.stringify(OFFLINE_PAGES), __FILES__: JSON.stringify(list) };
      writeFileSync(join(out, "sw.js"), code.replace(/__(BUILD|PAGES|FILES)__/g, (k) => say[k]));
      const mb = list.reduce((n, f) => n + statSync(join(out, f)).size, 0) / 1e6;
      console.log(`offline: ${OFFLINE_PAGES.length} pages, ${list.length} files, ${mb.toFixed(1)} MB`);
    },
  };
}
