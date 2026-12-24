// What the build adds round the pages: each one's head, made from scripts/pages.ts; the words of the public pages already in
// their HTML, so search engines and slow phones have them before any script runs; the sitemap and robots.txt.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Plugin } from "vite";
import { headOf, robots, sitemap, type Address } from "./head";
import { markdown } from "./markdown";
import { PAGES } from "./pages";

/** The two typefaces every first screen uses, so the words don't jump when they arrive. */
const FONTS = [/^gabarito-latin-wght-normal-.*\.woff2$/, /^atkinson-hyperlegible-next-latin-wght-normal-.*\.woff2$/];
export const fontLinks = (out: string, later = false) => readdirSync(join(out, "assets")).filter((f) => FONTS.some((r) => r.test(f))).map((f) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${f}" crossorigin${later ? ' fetchpriority="low"' : ""}>`).join("\n  ");

const TMP = resolve(__dirname, "../.tmp/prerender");
/** What web/src/prerender.tsx can draw, once site() has built it for Node: a page by its file, a guide or help page by its address. */
export const drawing = () => import(`${pathToFileURL(join(TMP, "prerender.mjs")).href}?${Date.now()}`) as Promise<{ draw: (file: string) => string | null; drawRound: () => string; drawLate: () => string; drawReading: (path: string) => string }>;
export const intoRoot = (html: string, drawn: string) => html.replace('<div id="root"></div>', () => `<div id="root">${drawn}</div>`);
/** How a page looks comes before what it does. Nothing shows until its styles are here, and over an older connection (HTTP/1.1, as through many a
 *  hospital's network) a browser asks for six things at a time, in the order they stand in: behind fifty scripts, the styles came last. */
export function looksFirst(html: string): string {
  const styles = html.match(/^[ \t]*<link rel="stylesheet"[^>]*>\n/gm) ?? [], at = html.search(/^[ \t]*<script type="module"/m);
  return at < 0 ? html : styles.reduce((rest, l) => rest.replace(l, ""), html).replace(/^[ \t]*<script type="module"/m, (first) => styles.join("") + first);
}

/** `more`: addresses other plugins add (the guides), for the sitemap. */
export function site(more: () => Address[] = () => []): Plugin {
  let out = "", root = "", building = false;
  return {
    name: "purna-site",
    configResolved(c) { out = c.build.outDir; root = c.root; building = c.command === "build"; },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const p = PAGES.find((x) => x.file === basename(ctx.filename));
        return p ? html.replace("<!--head-->", headOf(p)) : html;
      },
    },
    async closeBundle() {
      if (!building || !existsSync(join(out, "index.html"))) return;
      // Draw the public pages with the same components the browser uses, in English. (Vite is asked for here and not at the
      // top, so the tests can read the heads without starting a build.)
      const [{ build }, { default: react }] = await Promise.all([import("vite"), import("@vitejs/plugin-react")]);
      await build({
        configFile: false, root, logLevel: "error", publicDir: false, plugins: [react(), markdown()], resolve: { alias: { "@": resolve(root, "src") } },
        build: { ssr: resolve(root, "src/prerender.tsx"), outDir: TMP, emptyOutDir: true, rollupOptions: { output: { entryFileNames: "prerender.mjs" } } },
      });
      const { draw, drawRound, drawLate } = await drawing();
      for (const p of PAGES) {
        const file = join(out, p.file);
        if (!existsSync(file)) continue;
        // Where there are no words until the scripts have run, the letters don't hold those up on a weak line.
        let html = looksFirst(readFileSync(file, "utf8")).replace("</head>", `  ${fontLinks(out, !p.drawn && !p.early)}\n</head>`);
        const drawn = p.drawn ? draw(p.file) : null;
        // A page that can only be drawn where it runs says what's going on while it doesn't (components/site/late.tsx).
        html = drawn ? intoRoot(html, drawn) : html.replace('<div id="root"></div>', () => `<div id="root">${p.early ? `<div data-early>${drawRound()}</div>` : ""}</div>\n  ${drawLate()}`);
        writeFileSync(file, html);
      }
      writeFileSync(join(out, "sitemap.xml"), sitemap([...PAGES.filter((p) => !p.hidden).map((p) => p.path), ...more()]));
      writeFileSync(join(out, "robots.txt"), robots());
    },
  };
}
