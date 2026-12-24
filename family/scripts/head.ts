// A page's <head>, the sitemap and robots.txt, as text. scripts/site.ts puts them in the build.
import { SITE } from "../web/src/lib/facts";
import type { Page } from "./pages";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** What a chat shows for a link to this page: a name without the brand, which stands beside it anyway, and a line. */
export const shared = (p: Page): [name: string, line: string] => p.share ?? [p.title.replace(/ \| Purna( help)?$/, ""), p.description ?? ""];

/** Everything in a page's <head> but its script. */
export function headOf(p: Page): string {
  const url = SITE + p.path, card = `${SITE}/og/${p.card ?? "home"}.jpg`, [name, line] = shared(p), L: string[] = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`,
    `<meta name="color-scheme" content="light dark">`,
    `<script src="/theme.js"></script>`,
    `<title>${esc(p.title)}</title>`,
  ];
  if (p.description) L.push(`<meta name="description" content="${esc(p.description)}">`);
  if (p.hidden) L.push(`<meta name="robots" content="noindex">`);
  else {
    L.push(`<link rel="canonical" href="${url}">`);
    for (const [lang, path] of p.languages ?? []) L.push(`<link rel="alternate" hreflang="${lang}" href="${SITE}${path}">`);
  }
  // An invite and a therapist's link are sent to people who don't know Purna, so they show a card too. Without og:url: the key is
  // in the part of the address after the #, and an app that opens og:url in place of the link would lose it.
  if (!p.hidden || p.share) L.push(`<meta property="og:type" content="${p.article ? "article" : "website"}">`, `<meta property="og:site_name" content="Purna">`, ...(p.hidden ? [] : [`<meta property="og:url" content="${url}">`]),
    `<meta property="og:title" content="${esc(name)}">`, `<meta property="og:description" content="${esc(line)}">`, `<meta property="og:image" content="${card}">`,
    `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`, `<meta property="og:image:alt" content="${esc(p.cardAlt ?? "Purna")}">`, `<meta name="twitter:card" content="summary_large_image">`);
  if (p.article) L.push(`<meta property="article:published_time" content="${p.article.published}">`, `<meta property="article:modified_time" content="${p.article.changed}">`);
  L.push(...(p.night ? [`<meta name="theme-color" content="#170a26">`] : [`<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">`, `<meta name="theme-color" content="#170a26" media="(prefers-color-scheme: dark)">`]),
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`, `<link rel="icon" href="/favicon.ico" sizes="32x32">`, `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`, `<link rel="manifest" href="/manifest.webmanifest">`);
  for (const { src, widths, sizes } of p.preload ?? []) L.push(`<link rel="preload" as="image" type="image/avif" imagesrcset="${src}-s.avif ${widths[0]}w, ${src}.avif ${widths[1]}w" imagesizes="${sizes}" fetchpriority="high">`);
  if (p.data) L.push(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": p.data }).replace(/</g, "\\u003c")}</script>`);
  return L.join("\n  ");
}

/** An address for the sitemap, with the day its words last changed where that's known. */
export type Address = string | { path: string; changed?: string };
export const sitemap = (list: Address[]) => {
  const rows = list.map((a) => (typeof a === "string" ? { path: a, changed: undefined } : a));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.map((a) => `  <url><loc>${SITE}${a.path}</loc>${a.changed ? `<lastmod>${a.changed}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`;
};
/** /doctor and /join say "noindex" themselves, and a crawler has to be let in to read that: a page that's only shut off here can
 *  still be listed (developers.google.com/search/docs/crawling-indexing/block-indexing). */
export const robots = () => `# Purna: the public pages are welcome. Private views say so themselves, and the API is not for crawling.\nUser-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`;
