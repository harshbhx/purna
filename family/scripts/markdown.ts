// Markdown in, checked pages out: the words of the guides (web/src/content/guides) and the help pages (web/src/content/docs).
//
// Each page is read once, while the site is built, and turned into the small tree components/reading/prose.tsx draws, so no
// Markdown reader ever reaches the browser. A link or a heading that goes nowhere, a raw HTML tag or an unknown box stops the
// build, with the name of the page. scripts/guides.ts makes the files.
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmTableFromMarkdown } from "mdast-util-gfm-table";
import { gfmTable } from "micromark-extension-gfm-table";
import type { BlockContent, DefinitionContent, PhrasingContent, RootContent } from "mdast";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { Plugin } from "vite";
import { GLOSSARY, termBySlug, WORDS } from "../web/src/data/glossary";
import { CONTACT, SITE } from "../web/src/lib/facts";
import { GUIDE_GROUPS, HELP_GROUPS, words, type Block, type BoxKind, type Findable, type Inline, type Page, type PageMeta, type Shelf } from "../web/src/lib/reading";

const web = resolve(process.cwd(), "web"), content = join(web, "src/content");
const SHELVES: Shelf[] = ["guides", "docs"];
/** Addresses other parts of the site bring: a link to one of these is fine even before its file is here. */
const ELSEWHERE = ["/print/fridge-card.pdf", "/print/starting-line.pdf", "/hackathon", "/paper"];

// ---------- one page ----------

type Front = Record<string, string | string[]>;
/** The few lines between --- and ---: `name: words`, and lists as `- words` lines or [a, b]. */
export function frontMatter(raw: string, name: string): { front: Front; body: string } {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(raw);
  if (!m) throw new Error(`${name}: it has to start with its facts between --- and ---`);
  const front: Front = {}, bare = (v: string) => (/^".*"$/.test(v) ? v.slice(1, -1).replace(/\\"/g, '"') : v);
  let list: string[] | null = null;
  for (const line of m[1].split("\n")) {
    const item = /^\s+- (.+)$/.exec(line), pair = /^([a-z]+):\s*(.*)$/.exec(line);
    if (item && list) list.push(bare(item[1].trim()));
    else if (pair && pair[2] === "") front[pair[1]] = list = [];
    else if (pair) { list = null; front[pair[1]] = /^\[.*\]$/.test(pair[2]) ? pair[2].slice(1, -1).split(",").map((x) => x.trim()).filter(Boolean) : bare(pair[2].trim()); }
    else if (line.trim()) throw new Error(`${name}: can't read this line at the top: ${line}`);
  }
  return { front, body: raw.slice(m[0].length) };
}

export const slugOf = (s: string) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Straight quotes become curly ones, and a number keeps its unit beside it. `before`: the character in front of this piece, so a quote knows which way to face. */
function curl(s: string, before: string): string {
  let out = "";
  for (const c of s) {
    const open = /[\s([{“‘]/.test((out || before).slice(-1) || " ");
    out += c === '"' ? (open ? "“" : "”") : c === "'" ? (open ? "‘" : "’") : c;
  }
  return out.replace(/\.\.\./g, "…").replace(/(\d) (cm|mm|m|km|kg|Hz|KB|MB|GB|px)\b/g, "$1\u00a0$2");
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BY_ALIAS = new Map(WORDS.map((w) => [w.alias.toLowerCase(), w.slug]));
const PATTERN = new RegExp(`(?<![\\w-])(${WORDS.map((w) => esc(w.alias)).join("|")})(?![\\w-])`, "gi");

interface Making { name: string; link: (href: string) => string; seen: Set<string> | null; ids: Set<string>; toc: Page["toc"] }

function inline(nodes: PhrasingContent[], to: Making, explain: boolean, last = { c: "" }): Inline[] {
  const out: Inline[] = [];
  const say = (s: string) => {
    const text = curl(s.replace(/\n/g, " "), last.c);
    if (text) last.c = text.slice(-1);
    if (!explain || !to.seen) { out.push(text); return; }
    let from = 0;
    for (const m of text.matchAll(PATTERN)) {
      const slug = BY_ALIAS.get(m[1].toLowerCase())!;
      if (to.seen.has(slug)) continue;
      to.seen.add(slug);
      if (m.index > from) out.push(text.slice(from, m.index));
      out.push(["term", slug, m[1]]);
      from = m.index + m[1].length;
    }
    if (from < text.length) out.push(text.slice(from));
  };
  for (const n of nodes) {
    if (n.type === "text") say(n.value);
    else if (n.type === "strong") out.push(["b", ...inline(n.children, to, explain, last)]);
    else if (n.type === "emphasis") out.push(["i", ...inline(n.children, to, explain, last)]);
    else if (n.type === "inlineCode") { out.push(["code", n.value]); last.c = "x"; }
    else if (n.type === "link") out.push(["a", to.link(n.url), ...inline(n.children, to, false, last)]);
    else if (n.type === "break") { out.push(["br"]); last.c = " "; }
    else throw new Error(`${to.name}: ${n.type} isn't something these pages can show`);
  }
  return out;
}

const KINDS: Record<string, BoxKind> = { TIP: "tip", IMPORTANT: "important", NOTE: "note", WARNING: "warning", CAUTION: "caution" };

function block(n: RootContent | BlockContent | DefinitionContent, to: Making): Block[] {
  switch (n.type) {
    case "heading": {
      if (n.depth !== 2 && n.depth !== 3) throw new Error(`${to.name}: only ## and ### headings inside a page`);
      const text = inline(n.children, to, false), id = slugOf(words(text));
      if (to.ids.has(id)) throw new Error(`${to.name}: two headings called "${words(text)}"`);
      to.ids.add(id);
      if (n.depth === 2) to.toc.push({ id, words: words(text) });
      return [[n.depth === 2 ? "h2" : "h3", id, text]];
    }
    case "paragraph": {
      const only = n.children[0];
      if (n.children.length === 1 && only.type === "image") {
        const name = /^figure:([a-z-]+)$/.exec(only.url)?.[1];
        if (!name || !only.alt) throw new Error(`${to.name}: a picture is ![what it shows](figure:its-name)`);
        return [["fig", name, curl(only.alt, ""), only.title ? [curl(only.title, "")] : null]];
      }
      return [["p", inline(n.children, to, true)]];
    }
    case "list":
      return [[n.ordered ? "ol" : "ul", n.children.map((li) => li.children.flatMap((c) => (c.type === "paragraph" && !li.spread ? [["t", inline(c.children, to, true)] as Block] : block(c, to))))]];
    case "table": {
      const [head, ...rows] = n.children.map((r) => r.children);
      return [["table", head.map((c) => inline(c.children, to, false)), rows.map((r) => r.map((c) => inline(c.children, to, true)))]];
    }
    case "blockquote": {
      const first = n.children[0];
      const start = first?.type === "paragraph" ? first.children[0] : undefined;
      const mark = start?.type === "text" ? /^\[!([A-Z]+)\]\n?/.exec(start.value) : null;
      if (!mark || !KINDS[mark[1]] || first.type !== "paragraph" || start?.type !== "text") throw new Error(`${to.name}: a coloured box starts with [!TIP], [!IMPORTANT], [!NOTE], [!WARNING] or [!CAUTION]`);
      start.value = start.value.slice(mark[0].length);
      if (!start.value) first.children.shift();
      let title: Inline[] | null = null, rest = n.children;
      if (first.children.length === 1 && first.children[0].type === "strong") { title = inline(first.children[0].children, to, false); rest = rest.slice(1); }
      else if (!first.children.length) rest = rest.slice(1);
      return [["box", KINDS[mark[1]], title, rest.flatMap((c) => block(c, to))]];
    }
    case "code": return [["pre", n.value]];
    default: throw new Error(`${to.name}: ${n.type} isn't something these pages can show`);
  }
}

const text = (f: Front, key: string, name: string): string => {
  const v = f[key];
  if (typeof v !== "string" || !v) throw new Error(`${name}: "${key}" is missing at the top`);
  return v;
};
const many = (f: Front, key: string): string[] => (Array.isArray(f[key]) ? (f[key] as string[]) : []);
const day = (s: string, name: string) => { if (!/^20\d\d-\d\d-\d\d$/.test(s)) throw new Error(`${name}: a date looks like 2026-12-23, not ${s}`); return s; };

export const plain = (list: Block[]): string => list.map((b): string => {
  switch (b[0]) {
    case "h2": case "h3": return words(b[2]);
    case "p": case "t": return words(b[1]);
    case "ul": case "ol": return b[1].map(plain).join(" ");
    case "table": return [b[1], ...b[2]].flat().map(words).join(" ");
    case "box": return [b[2] ? words(b[2]) : "", plain(b[3])].join(" ");
    case "pre": return b[1];
    default: return "";
  }
}).join(" ").replace(/\s+/g, " ").trim();
export const wordCount = (list: Block[]) => plain(list).split(" ").length;

// ---------- all of them ----------

export interface Library { pages: Page[]; meta: PageMeta[]; search: Findable[]; files: string[] }
let kept: { key: string; library: Library } | null = null;

/** Every guide and help page, read, checked and linked to each other. */
export function library(): Library {
  const files = SHELVES.flatMap((s) => readdirSync(join(content, s)).filter((f) => f.endsWith(".md")).map((f) => join(content, s, f)));
  const key = files.map((f) => `${f}:${statSync(f).mtimeMs}`).join("|");
  if (kept?.key === key) return kept.library;

  const known = new Set(files.map((f) => `/${basename(dirname(f))}/${basename(f, ".md")}`));
  const wanted: { from: string; path: string; id: string }[] = [];
  const drafts = files.map((file) => {
    const shelf = basename(dirname(file)) as Shelf, id = basename(file, ".md"), path = `/${shelf}/${id}`, name = `${shelf}/${id}.md`;
    const { front, body } = frontMatter(readFileSync(file, "utf8"), name);
    if (/—/.test(body)) throw new Error(`${name}: no em dashes, please`);
    const link = (href: string): string => {
      const site = href.startsWith(SITE + "/") ? href.slice(SITE.length) : href;
      if (/^https:\/\//.test(site) || site.startsWith(`mailto:${CONTACT}`)) return site;
      const [to, hash = ""] = site.split("#"), md = /^(?:\.\.\/(guides|docs)\/)?([a-z0-9-]+)\.md$/.exec(to);
      const target = to === "" ? path : md ? `/${md[1] ?? shelf}/${md[2]}` : to;
      if (known.has(target)) { if (hash) wanted.push({ from: name, path: target, id: hash }); return target + (hash && `#${hash}`); }
      const bare = target.replace(/\/$/, "") || "/index";
      if (!target.startsWith("/") || !(ELSEWHERE.includes(target) || existsSync(join(web, `${bare}.html`)) || existsSync(join(web, "public", bare)))) throw new Error(`${name}: this link goes nowhere: ${href}`);
      return site;
    };
    const to: Making = { name, link, seen: shelf === "docs" && id !== "glossary" ? new Set() : null, ids: new Set(), toc: [] };
    const tree = fromMarkdown(body, { extensions: [gfmTable()], mdastExtensions: [gfmTableFromMarkdown()] });
    const [h1, lead, ...rest] = tree.children;
    if (h1?.type !== "heading" || h1.depth !== 1 || lead?.type !== "paragraph") throw new Error(`${name}: a page is "# Title", then one paragraph, then the rest`);
    const title = words(inline(h1.children, to, false)), lede = inline(lead.children, to, false);
    const cut = rest.findIndex((n) => n.type === "heading" && n.depth === 2 && n.children[0]?.type === "text" && n.children[0].value === "Sources");
    const blocks = (cut < 0 ? rest : rest.slice(0, cut)).flatMap((n) => block(n, to));
    const quiet: Making = { ...to, seen: null, toc: [] };
    const sources = cut < 0 ? [] : rest.slice(cut + 1).flatMap((n) => block(n, quiet));
    const groups = (shelf === "guides" ? GUIDE_GROUPS : HELP_GROUPS).map((g) => g.id as string), group = text(front, "group", name);
    if (!groups.includes(group)) throw new Error(`${name}: "${group}" isn't one of ${groups.join(", ")}`);
    const reviewed = day(text(front, "reviewed", name), name);
    const meta: PageMeta = {
      shelf, id, path, title, menu: typeof front.menu === "string" ? curl(front.menu, "") : title, ...(typeof front.tab === "string" ? { tab: curl(front.tab, "") } : {}), description: curl(text(front, "description", name), ""), group,
      art: typeof front.art === "string" ? front.art : null, ground: (front.ground as PageMeta["ground"]) ?? "petal",
      reviewed, published: typeof front.published === "string" ? day(front.published, name) : reviewed,
      minutes: Math.max(1, Math.round((words(lede).split(" ").length + wordCount(blocks)) / 200)),
    };
    if (id === "glossary") for (const t of GLOSSARY) to.ids.add(t.slug);
    const summary = many(front, "summary").map((s): Inline[] => { const p = fromMarkdown(s).children[0]; return p?.type === "paragraph" ? inline(p.children, to, false) : [s]; });
    const terms = Object.fromEntries([...(to.seen ?? [])].map((slug) => { const t = termBySlug(slug)!; return [slug, [t.name, t.short]]; })) as Page["terms"];
    return { meta, order: groups.indexOf(group) * 100 + Number(text(front, "order", name)), related: many(front, "related"), quiet: front.invite === "no", keywords: typeof front.keywords === "string" ? front.keywords : "", ids: to.ids, lede, summary, toc: to.toc, blocks, sources, terms };
  }).sort((a, b) => a.order - b.order);

  for (const w of wanted) if (!drafts.find((d) => d.meta.path === w.path)!.ids.has(w.id)) throw new Error(`${w.from}: ${w.path} has no heading #${w.id}`);
  const find = (r: string, d: (typeof drafts)[number]) => {
    const path = r.includes("/") ? `/${r}` : `/${d.meta.shelf}/${r}`, hit = drafts.find((x) => x.meta.path === path);
    if (!hit) throw new Error(`${d.meta.shelf}/${d.meta.id}.md: "${r}" under related isn't a page`);
    return hit.meta;
  };
  const pages = drafts.map((d): Page => {
    const row = drafts.filter((x) => x.meta.shelf === d.meta.shelf), i = row.indexOf(d);
    return { ...d.meta, lede: d.lede, summary: d.summary, toc: d.toc, blocks: d.blocks, sources: d.sources, terms: d.terms, related: d.related.map((r) => find(r, d)), quiet: d.quiet, prev: row[i - 1]?.meta ?? null, next: row[i + 1]?.meta ?? null };
  });
  const search = drafts.flatMap((d): Findable[] => {
    const out: Findable[] = [[d.meta.path, d.meta.title, null, `${words(d.lede)} ${d.meta.description}`, d.keywords]];
    let at: Findable = out[0];
    for (const b of d.blocks) {
      if (b[0] === "h2" || b[0] === "h3") out.push((at = [`${d.meta.path}#${b[1]}`, d.meta.title, words(b[2]), "", ""]));
      else at[3] = `${at[3]} ${plain([b])}`.trim();
    }
    if (d.meta.id === "glossary") for (const t of GLOSSARY) out.push([`${d.meta.path}#${t.slug}`, d.meta.title, t.name, t.short.replace(/[*_]/g, ""), t.aliases.join(" ")]);
    return out;
  });
  kept = { key, library: { pages, meta: drafts.map((d) => d.meta), search, files } };
  return kept.library;
}

// ---------- the pages, for the browser ----------

export const PAGE = /[\\/]content[\\/](guides|docs)[\\/]([a-z0-9-]+)\.md\?page$/;
/** `import page from "@/content/docs/safety.md?page"`, the list of all of them, and the words the search looks through. */
export function markdown(): Plugin {
  const LISTS: Record<string, (l: Library) => unknown> = { "virtual:purna/pages": (l) => l.meta, "virtual:purna/search": (l) => l.search };
  return {
    name: "purna-markdown",
    enforce: "pre",
    resolveId: (id) => (id in LISTS ? `\0${id}` : undefined),
    load(id) {
      const list = LISTS[id.replace(/^\0/, "")], m = PAGE.exec(id);
      if (!list && !m) return undefined;
      const l = library();
      for (const f of l.files) this.addWatchFile(f);
      return `export default ${JSON.stringify(list ? list(l) : l.pages.find((p) => p.shelf === m![1] && p.id === m![2]))}`;
    },
  };
}
