// What the build adds round the pages: each one's head, made from scripts/pages.ts; the words of the public pages already in
// their HTML, so search engines and slow phones have them before any script runs; the sitemap and robots.txt.
import react from "@vitejs/plugin-react";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build, type Plugin } from "vite";
import { headOf, robots, sitemap } from "./head";
import { PAGES } from "./pages";

/** The two typefaces every first screen uses, so the words don't jump when they arrive. */
const FONTS = [/^gabarito-latin-wght-normal-.*\.woff2$/, /^atkinson-hyperlegible-next-latin-wght-normal-.*\.woff2$/];

/** `more`: addresses other plugins add (the guides), for the sitemap. */
export function site(more: () => string[] = () => []): Plugin {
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
      // Draw the public pages with the same components the browser uses, in English.
      const tmp = resolve(root, "../.tmp/prerender");
      await build({
        configFile: false, root, logLevel: "error", publicDir: false, plugins: [react()], resolve: { alias: { "@": resolve(root, "src") } },
        build: { ssr: resolve(root, "src/prerender.tsx"), outDir: tmp, emptyOutDir: true, rollupOptions: { output: { entryFileNames: "prerender.mjs" } } },
      });
      const { draw } = (await import(`${pathToFileURL(join(tmp, "prerender.mjs")).href}?${Date.now()}`)) as { draw: (file: string) => string | null };
      const fonts = readdirSync(join(out, "assets")).filter((f) => FONTS.some((r) => r.test(f))).map((f) => `<link rel="preload" as="font" type="font/woff2" href="/assets/${f}" crossorigin>`).join("\n  ");
      for (const p of PAGES) {
        const file = join(out, p.file);
        if (!existsSync(file)) continue;
        let html = readFileSync(file, "utf8").replace("</head>", `  ${fonts}\n</head>`);
        const drawn = p.drawn ? draw(p.file) : null;
        if (drawn) html = html.replace('<div id="root"></div>', () => `<div id="root">${drawn}</div>`);
        writeFileSync(file, html);
      }
      writeFileSync(join(out, "sitemap.xml"), sitemap([...PAGES.filter((p) => !p.hidden).map((p) => p.path), ...more()]));
      writeFileSync(join(out, "robots.txt"), robots());
    },
  };
}
