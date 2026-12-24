// The help centre (/docs) and its pages (/docs/<name>). The words are in content/docs, checked and drawn ahead of time by
// scripts/guides.ts, so a page is there before this runs. Old addresses with a # (/docs#safety, in emails people still have)
// are sent on by public/help-links.js.
import pages from "virtual:purna/pages";
import { ChevronDown, Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Listen } from "@/components/reading/listen";
import { Prose, Words } from "@/components/reading/prose";
import { OnThisPage, PageActions, Trail } from "@/components/reading/parts";
import { HelpSearch, SearchDialog, useSlash } from "@/components/reading/search";
import { SiteFrame } from "@/components/site/site";
import { FlowerTile } from "@/components/brand/flower";
import { Button } from "@/components/ui/button";
import type { GlossaryTerm } from "@/data/glossary";
import { mailto, REPO } from "@/lib/facts";
import { flowerFrom } from "@/lib/flower";
import { HELP_GROUPS, longDate, type Page, type PageMeta } from "@/lib/reading";
import { cn } from "@/lib/utils";

export const HELP = pages.filter((p) => p.shelf === "docs");
const inGroup = (id: string) => HELP.filter((p) => p.group === id);
const page = (id: string) => HELP.find((p) => p.id === id)!;

// ---------- the front page ----------

const OFTEN: [id: string, words: string][] = [["safety", "Is it safe?"], ["carers", "The first round"], ["measures", "What the numbers mean"], ["privacy", "Delete everything"], ["trouble", "Something isn’t working"]];
const DOOR: Record<string, string> = {
  families: "on-petal lg:col-span-7", therapists: "on-night lg:col-span-5", data: "on-dusk lg:col-span-4", research: "bg-dusk-deep dark:bg-night-raised lg:col-span-4", developers: "border-2 border-border lg:col-span-4",
};
/** A shelf's pages that live elsewhere on the site. */
const ALSO: Record<string, [href: string, words: string]> = { families: ["/guides/questions-for-the-therapist", "Questions for the therapist"], research: ["/science", "The short version"], developers: [REPO, "The source code"] };

export function Docs() {
  const go = useCallback(() => document.querySelector<HTMLInputElement>("#help-search input")?.focus(), []);
  useSlash(go);
  return (
    <SiteFrame at="help" plain english>
      {/* The answers to a search hang over the edge of this panel, so it doesn't clip. */}
      <section aria-labelledby="page-h" className="relative z-20 px-3 md:px-4">
        <div className="panel on-marigold !overflow-visible">
          <div className="wrap flex flex-col items-center pt-14 pb-12 text-center md:pt-24 md:pb-20">
            <h1 id="page-h" className="display m-0 text-[clamp(46px,7.4vw,108px)] text-balance">How can we help?</h1>
            <div id="help-search" className="mt-9 w-full max-w-[780px] text-left md:mt-11"><HelpSearch floating /></div>
            <ul aria-label="Asked most" className="m-0 mt-5 flex max-w-[1000px] list-none flex-wrap justify-center gap-2.5 p-0">
              {OFTEN.map(([id, w]) => <li key={id}><a href={id === "privacy" ? "/docs/privacy#delete-everything" : page(id).path} className="inline-flex min-h-12 items-center rounded-full bg-[#2a1140]/9 px-5 py-2 text-[17px] text-foreground no-underline transition-colors hover:bg-[#2a1140]/17">{w}</a></li>)}
            </ul>
          </div>
        </div>
      </section>
      <div className="mt-3 grid gap-3 px-3 md:mt-4 md:gap-4 md:px-4 lg:grid-cols-12">
        {HELP_GROUPS.map((g) => {
          const big = g.id === "families" || g.id === "therapists", also = ALSO[g.id];
          return (
            <section key={g.id} aria-labelledby={`${g.id}-h`} className={cn("panel flex flex-col p-7 md:p-10 tiny:p-4", DOOR[g.id])}>
              <h2 id={`${g.id}-h`} className={cn("display m-0", big ? "text-[clamp(38px,4.4vw,64px)] tiny:text-[28px]" : "text-[clamp(31px,2.9vw,42px)] tiny:text-[28px]")}>{g.title}</h2>
              <p className="m-0 mt-3 max-w-[40ch] text-[19px] text-pretty leading-[1.4] text-muted-foreground">{g.line}</p>
              <ul className={cn("m-0 mt-auto list-none p-0 pt-9", big && "md:pt-14", g.id === "families" && "grid gap-x-12 sm:grid-cols-2")}>
                {[...inGroup(g.id).map((p): [string, string] => [p.path, p.menu]), ...(also ? [also] : [])].map(([href, w]) => (
                  <li key={href} className="border-t-2 border-border"><a href={href} className="block py-3.5 text-[19px] leading-snug font-semibold no-underline decoration-2 underline-offset-[5px] hover:underline">{w}</a></li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <section aria-labelledby="other-h" className="wrap grid gap-x-16 gap-y-12 py-20 md:py-28 lg:grid-cols-2">
        <div className="grid grid-cols-[auto_1fr] items-start gap-x-6">
          <FlowerTile petals={flowerFrom(4, 4, 4, 4)} className="w-[76px] md:w-[92px]" />
          <div>
            <h2 id="other-h" className="display m-0 text-[clamp(28px,2.7vw,38px)]">About neglect itself</h2>
            <p className="m-0 mt-3 max-w-[46ch] text-[19px] text-muted-foreground">What it is, what helps at home, what to ask the therapist. The guides are for anyone, with or without Purna.</p>
            <p className="m-0 mt-4 text-[19px] font-semibold"><a href="/guides">Read the guides</a></p>
          </div>
        </div>
        <div>
          <h2 className="display m-0 text-[clamp(28px,2.7vw,38px)]">Still stuck? Write to us.</h2>
          <p className="m-0 mt-3 max-w-[50ch] text-[19px] text-pretty text-muted-foreground">Harsh, who makes Purna, reads every email and answers within three days. For anything urgent about someone’s health, call their doctor or your emergency number first.</p>
          <div className="mt-6 flex flex-wrap gap-3"><Button asChild size="lg"><a href={mailto("Help with Purna")}>Write an email</a></Button><Button asChild size="lg" variant="outline"><a href="/docs/report">Report a problem</a></Button></div>
          <Emergency className="mt-9" />
        </div>
      </section>
    </SiteFrame>
  );
}

function Emergency({ className }: { className?: string }) {
  return (
    <p id="emergency" className={cn("no-print m-0 border-l-[5px] border-danger pl-5 text-[17px] leading-[1.45]", className)}>
      Purna can’t detect a stroke. A drooping face, a weak arm, or sudden trouble speaking or seeing: <b className="font-semibold">call your local emergency number now.</b> <a href="/docs/safety#emergencies">The signs</a>
    </p>
  );
}

// ---------- one page ----------

/** Every page, by shelf. Beside a page only its own shelf is open; `all` opens them all (the menu on a phone). */
function Menu({ now, group, all = false }: { now: string; group: string; all?: boolean }) {
  return (
    <nav aria-label="Help pages" className="flex flex-col gap-1">
      {HELP_GROUPS.map((g) => (
        <details key={g.id} open={all || g.id === group} className="group/shelf">
          <summary className="-mx-3.5 flex min-h-12 cursor-pointer list-none items-center justify-between rounded-xl px-3.5 text-[17px] font-semibold outline-none hover:bg-muted focus-visible:outline-3 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">{g.title}<ChevronDown aria-hidden="true" className="size-4.5 text-muted-foreground transition-transform group-open/shelf:rotate-180" /></summary>
          <ul className="m-0 list-none p-0 pt-0.5 pb-4">
            {inGroup(g.id).map((p) => (
              <li key={p.id}><a href={p.path} aria-current={p.id === now ? "page" : undefined} className={cn("-mx-3.5 block rounded-xl px-3.5 py-[7px] text-[17px] leading-snug text-foreground no-underline hover:bg-muted", p.id === now ? "bg-petal font-semibold hover:bg-petal" : "text-muted-foreground")}>{p.menu}</a></li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}

const Step = ({ to, next }: { to: PageMeta; next?: boolean }) => (
  <a href={to.path} className={cn("group flex flex-col gap-1 rounded-3xl bg-surface p-6 text-foreground no-underline md:p-7", next && "sm:items-end sm:text-right")}>
    <span className="text-[16px] text-muted-foreground">{next ? "Next" : "Before this"}</span>
    <span className="display text-[23px] leading-[1.15] decoration-2 underline-offset-4 group-hover:underline">{to.menu}</span>
  </a>
);

export function DocPage({ page: p, glossary }: { page: Page; glossary?: GlossaryTerm[] }) {
  const [finding, setFinding] = useState(false);
  useSlash(useCallback(() => setFinding(true), []));
  useEffect(() => { document.title = `${p.menu} | Purna help`; }, [p]);
  const letters = glossary ? [...new Set(glossary.map((t) => t.name[0].toUpperCase()))].sort() : [];
  return (
    <SiteFrame at="help" plain english>
      <div className="reading-page wrap grid grid-cols-[minmax(0,1fr)] gap-x-12 pt-6 pb-20 md:pt-10 md:pb-28 lg:grid-cols-[232px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)_204px] xl:gap-x-16 print:block print:p-0">
        <div className="no-print lg:sticky lg:top-[108px] lg:max-h-[calc(100dvh-124px)] lg:self-start lg:overflow-y-auto lg:pr-4 lg:pb-6 lg:pl-3.5 lg:-ml-3.5">
          <div className="flex gap-2.5 lg:block">
            {/* On a phone every page of the help centre folds into one line that says where you are; it opens without a script. */}
            <details className="group min-w-0 flex-1 rounded-3xl bg-surface lg:hidden">
              <summary className="flex min-h-[54px] cursor-pointer list-none items-center gap-3 rounded-3xl px-5 text-[17px] outline-none focus-visible:outline-3 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1 truncate font-semibold">{p.menu}</span><span className="shrink-0 text-[16px] text-muted-foreground">All help</span><ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180" />
              </summary>
              <div className="px-5 pt-3 pb-7"><Menu now={p.id} group={p.group} all /></div>
            </details>
            <Button type="button" variant="outline" onClick={() => setFinding(true)} aria-keyshortcuts="/" className="h-[54px] shrink-0 justify-start max-lg:w-[54px] max-lg:px-0 max-lg:[&]:justify-center lg:mb-5 lg:h-12 lg:w-full lg:font-normal">
              <Search aria-hidden="true" className="!size-5" /><span className="max-lg:sr-only">Search help</span><kbd aria-hidden="true" className="ml-auto hidden rounded-md border-2 border-border px-1.5 font-sans text-[14px] leading-5 text-muted-foreground lg:block">/</kbd>
            </Button>
          </div>
          <div className="hidden lg:block"><Menu now={p.id} group={p.group} /></div>
        </div>

        <article id="doc-body" aria-labelledby="page-h" className="mt-9 min-w-0 lg:mt-0 print:mt-0">
          <Trail to="/docs" name="Help" group={HELP_GROUPS.find((g) => g.id === p.group)!.title} />
          <h1 id="page-h" className="display m-0 mt-4 max-w-[16ch] text-[clamp(41px,4.9vw,68px)] leading-[1] text-balance print:mt-0 print:text-[25pt]">{p.title}</h1>
          <p className="m-0 mt-6 max-w-[703px] text-[20px] leading-[1.45] text-pretty text-muted-foreground md:text-[22px] print:mt-3 print:max-w-none print:text-[12.5pt] print:text-black"><Words of={p.lede} /></p>
          <p data-quiet="" className="m-0 mt-5 text-[16px] text-muted-foreground print:mt-2 print:text-[9pt]">Last reviewed {longDate(p.reviewed)}. {p.minutes} minute read.</p>
          <div className="no-print mt-5 empty:hidden"><Listen of="#doc-body" /></div>
          {p.group === "families" && <Emergency className="mt-8 max-w-[703px]" />}
          {p.summary.length > 0 && (
            <section aria-labelledby="short-h" className="on-petal mt-9 max-w-[703px] rounded-3xl p-6 md:rounded-[32px] md:p-9 print:mt-4 print:max-w-none print:p-0">
              <h2 id="short-h" className="display m-0 text-[24px] print:text-[13pt]">In short</h2>
              <div className="reading mt-3 !text-[18.5px] print:mt-1.5 print:!text-[11pt]"><ul>{p.summary.map((s, i) => <li key={i}><Words of={s} /></li>)}</ul></div>
            </section>
          )}
          <div className="mt-11 md:mt-14 print:mt-5"><Prose blocks={p.blocks} terms={p.terms} /></div>
          {glossary && (
            <div className="reading">
              {letters.map((L) => (
                <section key={L} aria-label={L} className="grid gap-x-8 border-t-2 border-border pt-7 pb-4 not-first:mt-6 sm:grid-cols-[64px_1fr]">
                  <h2 className="display !m-0 !text-[34px] text-link">{L}</h2>
                  <dl className="m-0 flex flex-col gap-7">
                    {glossary.filter((t) => t.name[0].toUpperCase() === L).map((t) => (
                      <div key={t.slug} id={t.slug} className="scroll-mt-32 rounded-2xl target:bg-petal target:shadow-[0_0_0_14px_var(--petal-bg)]">
                        <dt className="text-[20px] leading-snug font-semibold">{t.name}</dt><dd className="m-0 mt-1 text-muted-foreground">{t.short.split("*").map((s, i) => (i % 2 ? <em key={i}>{s}</em> : s))}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
          )}
          {p.sources.length > 0 && (
            <section data-quiet="" aria-labelledby="sources-h" className="mt-14 max-w-[703px] border-t-2 border-border pt-8 print:mt-6 print:max-w-none print:border-t print:pt-4">
              <h2 id="sources-h" className="display m-0 text-[25px] print:text-[13pt]">Sources</h2>
              <div className="reading-sources mt-4 print:mt-2"><Prose blocks={p.sources} className="!text-[17px] print:!text-[9pt]" /></div>
            </section>
          )}
          {p.related.length > 0 && (
            <section aria-labelledby="related-h" className="no-print mt-14 max-w-[703px]">
              <h2 id="related-h" className="display m-0 text-[25px]">Read next</h2>
              <ul className="m-0 mt-4 list-none p-0">
                {p.related.map((r) => (
                  <li key={r.path} className="border-t-2 border-border py-4"><a href={r.path} className="text-[19px] font-semibold">{r.menu}</a><p className="m-0 mt-1 text-[17px] leading-snug text-muted-foreground">{r.description}</p></li>
                ))}
              </ul>
            </section>
          )}
          <PageActions title={p.title} className="mt-9" />
          <p className="no-print m-0 mt-6 max-w-[66ch] text-[17px] text-muted-foreground">Something unclear, or wrong? <a href={mailto(`Help page: ${p.menu}`)}>Write to us</a>, or <a href={`${REPO}/blob/main/family/web/src/content/docs/${p.id}.md`}>change it on GitHub</a>.</p>
          <nav aria-label="Previous and next page" className="no-print mt-12 grid max-w-[703px] gap-3 sm:grid-cols-2">{p.prev ? <Step to={p.prev} /> : <span className="hidden sm:block" />}{p.next && <Step to={p.next} next />}</nav>
        </article>
        <OnThisPage toc={p.toc} className="sticky top-[108px] hidden self-start xl:block" />
      </div>
      <SearchDialog open={finding} onOpenChange={setFinding} />
    </SiteFrame>
  );
}
