// What the build adds round the pages: each one's head, made from scripts/pages.ts; the words of the public pages already in
// their HTML, so search engines and slow phones have them before any script runs; the sitemap and robots.txt.
import react from "@vitejs/plugin-react";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build, type Plugin } from "vite";
import { SITE } from "../web/src/lib/facts";
import { PAGES, type Page } from "./pages";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Everything in a page's <head> but its script. */
export function headOf(p: Page): string {
  const url = SITE + p.path, card = `${SITE}/og/${p.card ?? "home"}.jpg`, L: string[] = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`,
    `<meta name="color-scheme" content="light dark">`,
    `<script src="/theme.js"></script>`,
    `<title>${esc(p.title)}</title>`,
  ];
  if (p.description) L.push(`<meta name="description" content="${esc(p.description)}">`);
  if (p.hidden) L.push(`<meta name="robots" content="noindex">`);
  else {
    L.push(`<link rel="canonical" href="${url}">`, `<meta property="og:type" content="website">`, `<meta property="og:site_name" content="Purna">`, `<meta property="og:url" content="${url}">`,
      `<meta property="og:title" content="${esc(p.title)}">`, `<meta property="og:description" content="${esc(p.description ?? "")}">`, `<meta property="og:image" content="${card}">`,
      `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`, `<meta property="og:image:alt" content="${esc(p.cardAlt ?? "Purna")}">`, `<meta name="twitter:card" content="summary_large_image">`);
  }
  L.push(`<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">`, `<meta name="theme-color" content="#170a26" media="(prefers-color-scheme: dark)">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`, `<link rel="icon" href="/favicon.ico" sizes="32x32">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`, `<link rel="manifest" href="/manifest.webmanifest">`);
  for (const src of p.preload ?? []) L.push(`<link rel="preload" as="image" type="image/${src.split(".").pop()}" href="${src}" fetchpriority="high">`);
  if (p.data) L.push(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": p.data }).replace(/</g, "\\u003c")}</script>`);
  return L.join("\n  ");
}

export const sitemap = (paths: string[]) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join("\n")}\n</urlset>\n`;
export const robots = () => `# Purna: the public pages are welcome. Private views and the API are not for crawling.\nUser-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /doctor\nDisallow: /join\n\nSitemap: ${SITE}/sitemap.xml\n`;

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
