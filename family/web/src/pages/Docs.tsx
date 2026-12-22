// Help (/docs): safety, guides, privacy and terms, written in markdown (web/src/content/docs) and rendered as React
// elements (react-markdown, no raw HTML). One page per hash: /docs#safety, /docs#setup, …
// Layout: the menu and search on the left, the page in the middle, "On this page" on the right (wide screens).
import { ArrowLeft, ArrowRight, Check, ChevronDown, Search, TriangleAlert } from "lucide-react";
import { Children, isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { SkipLink } from "@/components/purna/skip-link";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { Button } from "@/components/ui/button";
import { mailto } from "@/lib/facts";
import { cn } from "@/lib/utils";
import { termLinker } from "@/lib/terms";
import { GLOSSARY } from "@/data/glossary";
import overview from "@/content/docs/overview.md?raw";
import safety from "@/content/docs/safety.md?raw";
import setup from "@/content/docs/setup.md?raw";
import carers from "@/content/docs/carers.md?raw";
import therapists from "@/content/docs/therapists.md?raw";
import measures from "@/content/docs/measures.md?raw";
import privacy from "@/content/docs/privacy.md?raw";
import terms from "@/content/docs/terms.md?raw";
import accessibility from "@/content/docs/accessibility.md?raw";
import evidence from "@/content/docs/evidence.md?raw";
import report from "@/content/docs/report.md?raw";
import results from "@/content/docs/results.md?raw";
import glossary from "@/content/docs/glossary.md?raw";
import architecture from "@/content/docs/architecture.md?raw";
import research from "@/content/docs/research.md?raw";
import clinicians from "@/content/docs/clinicians.md?raw";

export interface DocPage { id: string; title: string; group: string; body: string; desc: string; summary?: string[]; related?: string[] }

export const DOCS: DocPage[] = [
  { id: "overview", title: "Overview", group: "Start here", body: overview, desc: "What Purna is, who it's for, and where to begin.", related: ["safety", "carers", "results"] },
  { id: "safety", title: "Safety", group: "Start here", body: safety, desc: "Read before the first session: who shouldn't use it, a safe space, when to stop.",
    summary: ["Purna can't detect a stroke: know the warning signs and call your local emergency number", "Ask a doctor first about seizures, serious conditions or implants; adults only", "Sit down, with someone nearby; stop at dizziness, headache or any new symptom"], related: ["setup", "carers", "report"] },
  { id: "carers", title: "Guide for carers", group: "Start here", body: carers, desc: "Your part: set it up, sit nearby, keep it gentle, share with the therapist.",
    summary: ["You set it up and stay nearby; the therapist plans the practice", "Encourage, don't point; pause when tired, stop if dizzy", "Look at weeks, not single days; share a doctor link when the therapist asks"], related: ["safety", "therapists", "privacy"] },
  { id: "therapists", title: "Guide for therapists", group: "Start here", body: therapists, desc: "Reading the results, setting the next session, limits, and how to pilot it with us.",
    summary: ["A 7-day read-only link shows every session and measure; set the next session or print one page", "Published cut-offs don't carry over: watch change over time", "Not yet used with patients: we'd value your review or a small pilot"], related: ["measures", "results", "evidence"] },
  { id: "measures", title: "What the numbers mean", group: "Using Purna", body: measures, desc: "Each result in plain words, then exactly how it's worked out.",
    summary: ["Four results on the report: left vs right, chipped diyas, search order, head turn", "Plus the attention map, line halving, possible slips and how each session felt", "Definitions and formulas for therapists"], related: ["results", "glossary", "therapists"] },
  { id: "setup", title: "Setting up the glasses", group: "Using Purna", body: setup, desc: "Get the Lens onto Spectacles, run a session, link it to the family site.",
    summary: ["Once Purna is published, it opens from a link in the Spectacles app, no computer needed", "Until then, send it from Lens Studio; a session takes about four minutes, seated at a table", "Sharing is off until you turn it on; the first send shows a DIYA code"], related: ["safety", "carers", "measures"] },
  { id: "glossary", title: "Glossary", group: "Using Purna", body: glossary, desc: "Every term used here, from allocentric neglect to WCAG, in plain words.", related: ["measures", "evidence"] },
  { id: "clinicians", title: "For clinicians", group: "For clinicians and researchers", body: clinicians, desc: "A five-minute briefing: what Purna is, what we ask of you, what's proven and what isn't.",
    summary: ["A practice tool, not a medical device; not yet tried with patients", "Play a round and see the example therapist view in five minutes", "We ask for your judgement, not an endorsement"], related: ["therapists", "research", "measures"] },
  { id: "evidence", title: "Evidence and limits", group: "For clinicians and researchers", body: evidence, desc: "The research behind every design choice, with sources, and what isn't known.",
    summary: ["Every design choice traces to a published finding, linked here", "Whether neglect training helps daily life is uncertain, so Purna claims nothing", "Next: clinician review, then an ethics-approved pilot"], related: ["results", "glossary", "research"] },
  { id: "research", title: "Research", group: "For clinicians and researchers", body: research, desc: "The question Purna asks, every source we read, how it compares, and the pilot we'd like to run.",
    summary: ["Almost 12 million strokes a year; rehab is out of reach for many", "Every source opened and read, with what Purna took from it", "A pilot proposal: supervised first, then two weeks at home"], related: ["evidence", "clinicians", "results"] },
  { id: "results", title: "Results so far", group: "For clinicians and researchers", body: results, desc: "What we tested and the numbers: the patient bench, the automated tests, accessibility.",
    summary: ["The measures separate four simulated search styles on 200 layouts each, right neglect included", "Hundreds of automated tests run on every change", "Nothing yet from patients or real glasses"], related: ["evidence", "measures", "architecture"] },
  { id: "architecture", title: "How it's built", group: "For clinicians and researchers", body: architecture, desc: "One engine in three places, the data contract, the server, security, tests and releases.",
    summary: ["One TypeScript engine runs on the glasses, in the tests and in the browser", "Every session is one checked, versioned JSON document", "Automated tests gate every change; Cloudflare deploys from main"], related: ["results", "privacy", "evidence"] },
  { id: "privacy", title: "Privacy", group: "Policies and contact", body: privacy, desc: "What's stored, where, for how long, and your rights wherever you live.",
    summary: ["No names, faces, camera images or location from the glasses", "Keys stored only as hashes; doctor links expire; unpaired data deleted after 30 days", "Delete everything removes it all, any time"], related: ["terms", "architecture", "report"] },
  { id: "terms", title: "Terms of use", group: "Policies and contact", body: terms, desc: "Plain-language terms for using Purna and Purna Family.", related: ["privacy", "safety"] },
  { id: "accessibility", title: "Accessibility", group: "Policies and contact", body: accessibility, desc: "What we check, what isn't perfect yet, and how to tell us.", related: ["results", "report"] },
  { id: "report", title: "Report a problem", group: "Policies and contact", body: report, desc: "Safety concerns, bugs and security problems: how to reach us.", related: ["safety", "privacy"] },
];


const SOURCE = "https://github.com/harshbhx/purna/blob/main/family/web/src/content/docs/";
const pageFromHash = (): DocPage => DOCS.find((d) => d.id === location.hash.slice(1).split("/")[0]) ?? DOCS[0];
/** "/docs#glossary/hemianopia" points at one glossary entry. */
const termFromHash = () => (location.hash.startsWith("#glossary/") ? location.hash.slice("#glossary/".length) : null);

const text = (n: ReactNode): string =>
  Children.toArray(n).map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement<{ children?: ReactNode }>(c) ? text(c.props.children) : "")).join("");
const slug = (s: string) => "sec-" + s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = (md: string) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[*_`>#|]/g, "").replace(/\s+/g, " ").trim();

/** Splits markdown at each "## " heading (outside code fences), so each section renders as its own small piece of work and
 *  React can yield between them: a long page never blocks a slow phone. */
export function sectionsOf(md: string): string[] {
  const out: string[] = [];
  let cur: string[] = [], fence = false;
  for (const line of md.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    if (!fence && line.startsWith("## ") && cur.some((l) => l.trim() !== "")) { out.push(cur.join("\n")); cur = []; }
    cur.push(line);
  }
  if (cur.some((l) => l.trim() !== "")) out.push(cur.join("\n"));
  return out;
}

/** Splits a page into its title, its first paragraph (the lead) and the rest. */
function parts(body: string) {
  const lines = body.split("\n");
  const title = (lines.find((l) => l.startsWith("# ")) ?? "# ").slice(2).trim();
  const after = lines.slice(lines.findIndex((l) => l.startsWith("# ")) + 1);
  let i = 0;
  while (i < after.length && after[i].trim() === "") i++;
  const leadLines: string[] = [];
  if (after[i] && !after[i].startsWith(">") && !after[i].startsWith("#") && !after[i].startsWith("|")) {
    while (i < after.length && after[i].trim() !== "") leadLines.push(after[i++]);
  }
  const rest = after.slice(i).join("\n");
  const sections = rest.split("\n").filter((l) => l.startsWith("## ")).map((l) => l.slice(3).trim());
  const reviewed = /Last reviewed: ([^.]+)\./.exec(body)?.[1] ?? null;
  const minutes = Math.max(1, Math.round(plain(body).split(" ").length / 200));
  return { title, lead: leadLines.join(" "), rest, sections, reviewed, minutes };
}

function mdWith(link: (c: ReactNode) => ReactNode): Components {
  return {
  ...MD,
  p: ({ children }) => <p className="m-0 mt-4 max-w-[70ch] text-[17px] leading-[1.7]">{link(children)}</p>,
  li: ({ children }) => <li>{link(children)}</li>,
  td: ({ children }) => <td className="border-b border-border px-4 py-3 align-top leading-relaxed">{link(children)}</td>,
  };
}

const MD: Components = {
  h2: ({ children }) => <h2 id={slug(text(children))} className="doc-h2 mb-0 text-[25px] leading-tight font-semibold tracking-[-0.02em]">{children}</h2>,
  h3: ({ children }) => <h3 className="m-0 mt-8 text-[19px] font-semibold tracking-[-0.01em]">{children}</h3>,
  p: ({ children }) => <p className="m-0 mt-4 max-w-[70ch] text-[17px] leading-[1.7]">{children}</p>,
  ul: ({ children }) => <ul className="doc-list m-0 mt-4 flex max-w-[70ch] flex-col gap-2 p-0 text-[17px] leading-[1.65]">{children}</ul>,
  ol: ({ children }) => <ol className="m-0 mt-4 flex max-w-[70ch] list-decimal flex-col gap-2 pl-6 text-[17px] leading-[1.65] marker:font-semibold marker:text-link">{children}</ol>,
  blockquote: ({ children }) => (
    <div className="doc-callout mt-6 flex gap-3 max-w-[74ch] rounded-xl bg-warn-bg px-5 py-4 [&_p]:mt-0 [&_p]:text-[17px] [&_p]:leading-[1.55] [&_p+p]:mt-2">
      <TriangleAlert className="mt-1 size-[18px] shrink-0 text-warn" aria-hidden="true" />
      <div className="min-w-0">{children}</div>
    </div>
  ),
  a: ({ href, children }) => <a href={href}>{children}</a>,
  img: ({ src, alt }) => <img src={src} alt={alt ?? ""} loading="lazy" className="mt-6 block h-auto w-full rounded-2xl border border-border bg-card" />,
  code: ({ children }) => <code className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.86em]">{children}</code>,
  table: ({ children }) => (
    <div role="region" aria-label="Table, scrolls sideways on small screens" tabIndex={0} className="doc-table mt-6 max-w-full overflow-x-auto rounded-xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <table className="w-full border-collapse text-left text-[16px]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-border bg-muted/50 px-4 py-2.5 align-bottom text-[15px] font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-border px-4 py-3 align-top leading-relaxed">{children}</td>,
};

/** Help pages as a plain list: the name, and what's on it. */
function PageList({ pages }: { pages: DocPage[] }) {
  return (
    <ul className="m-0 mt-3 list-none border-t border-border p-0">
      {pages.map((d) => (
        <li key={d.id} className="border-b border-border">
          <a href={`#${d.id}`} className="doc-card group block py-4 no-underline">
            <span className="block text-[19px] leading-snug font-semibold text-link underline-offset-4 group-hover:underline">{d.title}</span>
            <span className="mt-1 block max-w-[64ch] text-[17px] leading-snug text-muted-foreground">{d.desc}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  useEffect(() => {
    setActive(ids[0] ?? null);
    if (typeof IntersectionObserver === "undefined" || !ids.length) return;
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [ids.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

export function Docs() {
  const [page, setPage] = useState<DocPage>(pageFromHash);
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  async function copyLink() {
    const url = `${location.origin}/docs#${page.id}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* no clipboard: the address bar has it */ }
  }
  useEffect(() => {
    const on = () => {
      setPage(pageFromHash());
      setQ("");
      setMenuOpen(false);
      const t = termFromHash();
      if (t) { requestAnimationFrame(() => { const el = document.getElementById(`term-${t}`); el?.scrollIntoView({ block: "center" }); el?.focus({ preventScroll: true }); }); return; }
      window.scrollTo({ top: 0, behavior: "instant" });
      document.getElementById("doc-body")?.focus({ preventScroll: true });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  useEffect(() => { document.title = `${page.title}: Purna help`; }, [page]);
  useEffect(() => {
    // "/" jumps to the search box, as on most docs sites.
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      setMenuOpen(true);
      // On a phone the search sits in the folded menu, so focus it once the menu has opened.
      requestAnimationFrame(() => document.getElementById("doc-search")?.focus());
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  useEffect(() => {
    const t = termFromHash();
    if (t) requestAnimationFrame(() => document.getElementById(`term-${t}`)?.scrollIntoView({ block: "center" }));
  }, []);

  const p = useMemo(() => parts(page.body), [page]);
  const isHome = page.id === "overview";
  const chunks = useMemo(() => sectionsOf(p.rest), [p.rest]);
  const isGlossary = page.id === "glossary";
  const letters = useMemo(() => [...new Set(GLOSSARY.map((t) => t.name[0].toUpperCase()))].sort(), []);
  const sections = isGlossary ? letters : p.sections;
  // One set of seen terms for the whole page, emptied at every render so each term is explained at its first use.
  const seen = useRef(new Set<string>()).current;
  seen.clear();
  const components = useMemo(() => mdWith(termLinker(seen)), [seen]);
  const ids = useMemo(() => sections.map(slug), [sections]);
  const active = useActiveSection(ids);

  const i = DOCS.indexOf(page);
  const prev = DOCS[i - 1], next = DOCS[i + 1];
  const groups = [...new Set(DOCS.map((d) => d.group))];
  const results = q.trim().length < 2 ? [] : DOCS.filter((d) => (d.title + " " + d.desc + " " + plain(d.body)).toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <SkipLink />
      <SiteHeader />
      <div className="no-print bg-danger-bg">
        <p id="emergency" className="wrap my-0 py-2.5 text-[15px] leading-snug">
          Purna can’t detect a stroke. Sudden face drooping, arm weakness, speech or vision problems: <b className="font-semibold">call your local emergency number now.</b> <a href="#safety">Signs to look for</a>
        </p>
      </div>

      <main id="main" tabIndex={-1} className="wrap grid flex-1 gap-10 py-8 outline-none md:py-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[232px_minmax(0,1fr)_200px] [&>*]:min-w-0">
        <aside className="doc-side no-print lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:pr-3">
          <button
            type="button"
            id="doc-menu"
            aria-expanded={menuOpen}
            aria-controls="doc-menu-panel"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex h-12 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 text-left text-[17px] lg:hidden"
          >
            <span className="min-w-0 flex-1 truncate font-semibold">{page.title}</span>
            <span className="text-[15px] text-muted-foreground">All pages</span>
            <ChevronDown className={cn("size-4 shrink-0 transition-transform", menuOpen && "rotate-180")} aria-hidden="true" />
          </button>

          <div id="doc-menu-panel" className={cn("mt-3 lg:mt-0 lg:block", menuOpen ? "block" : "hidden")}>
            <label className="relative block">
              <span className="sr-only">Search the help pages</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input
                id="doc-search"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search help"
                aria-keyshortcuts="/"
                className="h-11 w-full rounded-xl border border-border bg-card pr-10 pl-9 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
              {!q && <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded-md border border-border bg-muted px-1.5 text-[13px] leading-5 text-muted-foreground lg:block">/</kbd>}
            </label>
            {q.trim().length >= 2 && (
              <div className="mt-3 rounded-xl border border-border bg-card p-2" aria-live="polite">
                <p className="m-0 px-2 py-1 text-[15px] text-muted-foreground">{results.length ? `${results.length} page${results.length > 1 ? "s" : ""} mention “${q.trim()}”` : `Nothing mentions “${q.trim()}”`}</p>
                <ul aria-label="Search results" className="m-0 list-none p-0">
                  {results.map((d) => (
                    <li key={d.id}>
                      <a href={`#${d.id}`} className="block rounded-lg px-2 py-1.5 no-underline hover:bg-muted">
                        <span className="block text-[16px] text-foreground">{d.title}</span>
                        <span className="block text-[15px] leading-snug text-muted-foreground">{d.desc}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <nav aria-label="Documentation" className="mt-5">
              {groups.map((g) => {
                const pages = DOCS.filter((d) => d.group === g);
                return (
                  <div key={g} className="doc-group mb-5">
                    <h2 className="m-0 mb-1 px-3 text-[15px] font-semibold text-muted-foreground">{g}</h2>
                    <ul className="m-0 list-none p-0">
                      {pages.map((d) => (
                        <li key={d.id}>
                          <a href={`#${d.id}`} aria-current={d.id === page.id ? "page" : undefined} className={cn("doc-nav block rounded-lg px-3 py-1 text-[16px] text-foreground no-underline hover:bg-muted", d.id === page.id && "doc-nav-on font-semibold")}>{d.title}</a>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </nav>

          </div>
        </aside>

        <article id="doc-body" tabIndex={-1} className="doc outline-none" aria-labelledby="doc-title">
          <header className="doc-header">
            <h1 id="doc-title" className="display m-0 text-[36px] leading-[1.06] text-balance md:text-[46px]">{p.title}</h1>
            {p.lead && (
              <div className="doc-lead mt-5 max-w-[62ch] text-[19px] leading-[1.55] text-muted-foreground [&_p]:m-0">
                <Markdown remarkPlugins={[remarkGfm]} components={{ a: MD.a, p: ({ children }) => <p>{children}</p> }}>{p.lead}</Markdown>
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-border pb-6 text-[15px] text-muted-foreground">
              {p.reviewed && <span>Reviewed {p.reviewed}</span>}
              <span>{p.minutes} min read</span>
              <Button type="button" variant="outline" size="sm" className="no-print sm:ml-auto" onClick={copyLink}>{copied ? "Link copied" : "Copy link"}</Button>
              <span role="status" className="sr-only">{copied ? "Link copied" : ""}</span>
            </div>
          </header>

          {page.summary && (
            <section aria-labelledby="in-short" className="doc-short mt-8 max-w-[74ch] rounded-xl bg-surface px-6 py-5">
              <h2 id="in-short" className="m-0 text-[17px] font-semibold">In short</h2>
              <ul className="m-0 mt-2.5 grid list-none gap-2.5 p-0 text-[17px] leading-snug">
                {page.summary.map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />{t}</li>)}
              </ul>
            </section>
          )}

          <div className="doc-body">
            {chunks.map((chunk, i) => (
              <div key={`${page.id}-${i}`} className="doc-chunk">
                <Markdown remarkPlugins={[remarkGfm]} components={{ ...(isGlossary ? MD : components), h1: () => null }}>
                  {chunk}
                </Markdown>
                {isHome && i === 0 && (
                  <div className="mt-12 flex flex-col gap-10">
                    {groups.map((g) => (
                      <section key={g} aria-label={g}>
                        <h2 className="m-0 text-[17px] font-semibold text-muted-foreground">{g}</h2>
                        <PageList pages={DOCS.filter((d) => d.group === g && d.id !== "overview")} />
                      </section>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isGlossary && letters.map((L) => (
              <section key={L} aria-labelledby={slug(L)}>
                <h2 id={slug(L)} className="doc-h2 m-0 mt-10 scroll-mt-24 text-[25px] font-semibold">{L}</h2>
                <dl className="m-0 mt-3">
                  {GLOSSARY.filter((t) => t.name[0].toUpperCase() === L).map((t) => (
                    <div key={t.slug} id={`term-${t.slug}`} tabIndex={-1} className="glossary-term scroll-mt-28 border-t border-border py-4 outline-none">
                      <dt className="text-[18px] font-semibold">{t.name}</dt>
                      <dd className="m-0 mt-1 max-w-[70ch] text-[17px] leading-relaxed text-muted-foreground [&_p]:m-0"><Markdown components={{ a: MD.a, p: ({ children }) => <p>{children}</p> }}>{t.short}</Markdown></dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>

          {page.related && page.related.length > 0 && (
            <section aria-labelledby="related-h" className="no-print mt-16">
              <h2 id="related-h" className="m-0 text-[17px] font-semibold text-muted-foreground">Read next</h2>
              <PageList pages={page.related.map((id) => DOCS.find((d) => d.id === id)).filter((d): d is DocPage => !!d)} />
            </section>
          )}

          <p className="no-print m-0 mt-10 text-[16px] text-muted-foreground">
            Something unclear or wrong? <a href={mailto(`Purna help: ${page.title}`)}>Write to us</a>, or <a href={`${SOURCE}${page.id}.md`}>suggest an edit on GitHub</a>.
          </p>

          <nav aria-label="Previous and next page" className="no-print mt-6 grid gap-3 sm:grid-cols-2">
            {prev ? (
              <a href={`#${prev.id}`} className="doc-card flex flex-col gap-1 rounded-xl border border-border p-4 no-underline hover:border-foreground/40">
                <span className="flex items-center gap-1.5 text-[15px] text-muted-foreground"><ArrowLeft className="size-3.5" aria-hidden />Previous</span>
                <span className="text-[17px] font-semibold text-foreground">{prev.title}</span>
              </a>
            ) : <span className="hidden sm:block" />}
            {next ? (
              <a href={`#${next.id}`} className="doc-card flex flex-col items-end gap-1 rounded-xl border border-border p-4 text-right no-underline hover:border-foreground/40">
                <span className="flex items-center gap-1.5 text-[15px] text-muted-foreground">Next<ArrowRight className="size-3.5" aria-hidden /></span>
                <span className="text-[17px] font-semibold text-foreground">{next.title}</span>
              </a>
            ) : <span className="hidden sm:block" />}
          </nav>
        </article>

        {sections.length > 1 && (
          <aside className="no-print hidden xl:sticky xl:top-24 xl:block xl:self-start">
            <nav aria-label="On this page">
              <h2 className="m-0 mb-2 text-[15px] font-semibold text-muted-foreground">On this page</h2>
              <ul className="m-0 list-none border-l border-border p-0">
                {sections.map((s) => {
                  const id = slug(s);
                  const on = active === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-current={on ? "location" : undefined}
                        onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" })}
                        className={cn("-ml-px block w-full border-l-2 py-1.5 pr-1 pl-3 text-left text-[15px] leading-snug", on ? "border-primary font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}
                      >
                        {s}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
        )}
      </main>
      <SiteFooter plain />
    </div>
  );
}
