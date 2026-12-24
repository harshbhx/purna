// One HTML file for every guide (/guides/<name>) and every help page (/docs/<name>), made from two templates (web/templates)
// once the site is built. Each has its own title, description, canonical link and data for search engines,
// and its words already inside, so it can be found, opens at once on a slow phone, and works without JavaScript.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import type { Plugin } from "vite";
import { SITE } from "../web/src/lib/facts";
import { words, type Page, type Shelf } from "../web/src/lib/reading";
import { headOf, type Address } from "./head";
import { library, markdown, PAGE, plain } from "./markdown";
import { crumbs, HOME_CARD, ORG, type Page as Head } from "./pages";
import { drawing, fontLinks, intoRoot } from "./site";

const web = resolve(__dirname, "../web");
const TEMPLATE: Record<Shelf, string> = { guides: "templates/guide.html", docs: "templates/help.html" };

/** The questions and answers of a page, if it has a "Questions people ask" part. */
export function questions(p: Page): { q: string; a: string }[] {
  const from = p.blocks.findIndex((b) => b[0] === "h2" && words(b[2]) === "Questions people ask"), out: { q: string; a: string }[] = [];
  if (from < 0) return out;
  for (const b of p.blocks.slice(from + 1)) {
    if (b[0] === "h2") break;
    if (b[0] === "h3") out.push({ q: words(b[2]), a: "" });
    else if (out.length) out[out.length - 1].a = `${out[out.length - 1].a} ${plain([b])}`.trim();
  }
  return out;
}

/** The answer in a chat: the first sentence of the page, and the next ones as long as it all fits in two lines. */
export function answer(p: Page): string {
  let out = "";
  for (const s of words(p.lede).split(/(?<=[.?!]) (?=[“A-Z])/)) { if (out && `${out} ${s}`.length > 90) break; out = `${out} ${s}`.trim(); }
  return out;
}

const links = (list: unknown): string[] => (Array.isArray(list) ? (list[0] === "a" && typeof list[1] === "string" ? [list[1]] : list.flatMap(links)) : []);

/** What a search engine and a shared link show for one page. */
export function headFor(p: Page): Head {
  const url = SITE + p.path, asked = questions(p), file = `${p.path.slice(1)}.html`, share: Head["share"] = [p.title, answer(p)];
  if (p.shelf === "docs") return {
    file, path: p.path, title: `${p.menu} | Purna help`, description: p.description, share, card: "home", cardAlt: HOME_CARD,
    data: [crumbs("Help", "/docs", p.title, p.path), { "@type": "WebPage", "@id": url, name: p.title, description: p.description, inLanguage: "en", dateModified: p.reviewed, publisher: { "@id": ORG["@id"] } }],
  };
  const own = existsSync(join(web, `public/og/guides/${p.id}.jpg`)), card = own ? `guides/${p.id}` : "families";
  return {
    file, path: p.path, title: `${p.tab ?? p.title} | Purna`, description: p.description, share, card, cardAlt: own ? p.title : "Purna for families.", article: { published: p.published, changed: p.reviewed },
    data: [
      ORG, crumbs("Guides", "/guides", p.title, p.path),
      {
        "@type": "Article", "@id": `${url}#article`, headline: p.title, description: p.description, inLanguage: "en", isAccessibleForFree: true, mainEntityOfPage: url,
        datePublished: p.published, dateModified: p.reviewed, image: `${SITE}/og/${card}.jpg`,
        author: { "@type": "Person", name: "Harsh Bhanushali", url: `${SITE}/about` }, publisher: { "@id": ORG["@id"] },
        about: { "@type": "MedicalCondition", name: "Spatial neglect", alternateName: ["Hemispatial neglect", "Unilateral neglect"] },
        citation: [...new Set(links(p.sources))].filter((x) => x.startsWith("https://")),
      },
      ...(asked.length ? [{ "@type": "FAQPage", mainEntity: asked.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }] : []),
    ],
  };
}

/** Every address made here, with the day it was last checked: for the sitemap. */
export const addresses = (): Address[] => library().meta.map((m) => ({ path: m.path, changed: m.reviewed }));

/** Goes after site(), which draws the pages, and before versions(), which lists the finished ones. */
export function guides(): Plugin[] {
  let out = "";
  const chunks = new Map<string, string>();
  return [markdown(), {
    name: "purna-guides",
    config: () => ({ build: { rollupOptions: { input: { guide: join(web, TEMPLATE.guides), help: join(web, TEMPLATE.docs) } } } }),
    configResolved(c) { out = resolve(c.root, c.build.outDir); },
    // While developing, /guides/<name> and /docs/<name> come straight from their templates.
    configureServer(server) {
      server.middlewares.use((req, _res, next) => { const m = /^\/(guides|docs)\/[a-z0-9-]+(?=$|\?)/.exec(req.url ?? ""); if (m) req.url = `/${TEMPLATE[m[1] as Shelf]}`; next(); });
    },
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        const p = ctx.server ? library().pages.find((x) => ctx.originalUrl?.split(/[?#]/)[0] === x.path) : undefined;
        return p ? html.replace("<!--head-->", () => headOf(headFor(p))) : html;
      },
    },
    generateBundle(_, bundle) {
      for (const f of Object.values(bundle)) { const m = f.type === "chunk" && f.facadeModuleId ? PAGE.exec(f.facadeModuleId) : null; if (m) chunks.set(`/${m[1]}/${m[2]}`, f.fileName); }
    },
    closeBundle: {
      sequential: true,           // so it waits for site(), and versions() waits for it
      async handler() {
        if (!existsSync(join(out, TEMPLATE.docs))) return; // the build stopped before this
        const { drawReading } = await drawing(), fonts = fontLinks(out);
        const from = { guides: readFileSync(join(out, TEMPLATE.guides), "utf8"), docs: readFileSync(join(out, TEMPLATE.docs), "utf8") };
        for (const p of library().pages) {
          const file = join(out, `${p.path.slice(1)}.html`), own = chunks.get(p.path);
          const ahead = [fonts, own ? `<link rel="modulepreload" crossorigin href="/${own}">` : ""].filter(Boolean).join("\n  ");
          mkdirSync(dirname(file), { recursive: true });
          writeFileSync(file, intoRoot(from[p.shelf].replace("<!--head-->", () => headOf(headFor(p))).replace("</head>", () => `  ${ahead}\n</head>`), drawReading(p.path)));
        }
        rmSync(join(out, "templates"), { recursive: true });
      },
    },
  }];
}
