// One guide (/guides/<name>): the question, the answer in its first two sentences, then the rest. Its words come from
// content/guides, and are already in the page before this runs (scripts/guides.ts).
import { useEffect } from "react";
import { Pieces, Prose, Words } from "@/components/reading/prose";
import { Listen } from "@/components/reading/listen";
import { Art, GROUND, OnThisPage, PageActions, Trail, TryRound } from "@/components/reading/parts";
import { SiteFrame } from "@/components/site/site";
import { mailto } from "@/lib/facts";
import { GUIDE_GROUPS, longDate, type Page } from "@/lib/reading";
import { cn } from "@/lib/utils";
import { GuideTile } from "./Guides";

export function Guide({ page }: { page: Page }) {
  useEffect(() => { document.title = `${page.tab ?? page.title} | Purna`; }, [page]);
  const checked = longDate(page.reviewed);
  return (
    <SiteFrame at="guides" plain english>
      <article className="reading-page pb-20 md:pb-28 print:pb-0" aria-labelledby="page-h">
        <header className="px-3 md:px-4 print:px-0">
          <div className={cn("panel", GROUND[page.ground])}>
            <div className="wrap grid items-center gap-x-10 pt-8 md:pt-12 lg:min-h-[560px] lg:grid-cols-[1.45fr_1fr] lg:py-14 print:block print:p-0">
              <div className="relative z-10">
                <Trail to="/guides" name="Guides" group={GUIDE_GROUPS.find((g) => g.id === page.group)!.title} />
                <h1 id="page-h" className="display m-0 mt-6 max-w-[15ch] text-[clamp(41px,5.5vw,82px)] leading-[0.99] text-balance print:mt-0 print:max-w-none print:text-[25pt]">{page.title}</h1>
                <p className="m-0 mt-6 max-w-[48ch] text-[20px] leading-[1.45] text-pretty md:text-[23px] print:mt-3 print:max-w-none print:text-[12.5pt]"><Words of={page.lede} /></p>
                <p data-quiet="" className="m-0 mt-6 text-[17px] text-muted-foreground print:mt-2 print:text-[9pt]">{page.minutes} minute read. Checked on {checked}.</p>
                <div className="no-print mt-5 empty:hidden"><Listen of=".reading-page" /></div>
              </div>
              <Art name={page.art} eager sizes="(min-width: 1024px) 40vw, 84vw" className="no-print mx-auto mt-8 aspect-(--hung) w-[calc(var(--room)*78%)] max-w-[calc(var(--room)*440px)] max-lg:rounded-t-[36px] lg:mt-0 lg:aspect-(--whole) lg:w-[calc(var(--room)*100%)] lg:max-w-none lg:rounded-[36px] lg:data-edge:-mb-14 lg:data-edge:self-end lg:data-edge:rounded-none" />
            </div>
          </div>
        </header>
        <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-x-14 pt-12 md:pt-20 lg:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[264px_minmax(0,1fr)] xl:gap-x-24 print:block print:px-0 print:pt-5">
          <OnThisPage toc={page.toc} className="sticky top-32 hidden self-start lg:block" />
          <div className="min-w-0 max-w-[720px] print:max-w-none">
            <Prose blocks={page.blocks} size="guide" />
            {!page.quiet && <TryRound />}
            <section data-quiet="" aria-labelledby="sources-h" className="mt-16 border-t-2 border-border pt-9 print:mt-6 print:border-t print:pt-4">
              <h2 id="sources-h" className="display m-0 text-[27px] print:text-[13pt]">Where this comes from</h2>
              <div className="reading reading-sources mt-5 !text-[17px] print:mt-2 print:!text-[9pt]"><Pieces list={page.sources} /></div>
              <p className="m-0 mt-7 max-w-[720px] text-[17px] text-pretty text-muted-foreground print:mt-3 print:max-w-none print:text-[9pt]">Written by <a href="/about">Harsh Bhanushali</a>, who makes Purna and isn’t a clinician. Checked against these sources on {checked}. No clinician has reviewed it yet: if you are one and something is off, please <a href={mailto(`Guide: ${page.title}`)}>tell us</a>. It isn’t medical advice, and their own doctor or therapist knows more than any page.</p>
              <PageActions title={page.title} className="mt-7" />
            </section>
          </div>
        </div>
        <section data-quiet="" aria-labelledby="more-h" className="no-print mt-20 md:mt-28">
          <div className="wrap"><h2 id="more-h" className="display m-0 text-[clamp(32px,3.6vw,48px)]">People also ask</h2></div>
          <div className="mt-8 grid gap-3 px-3 md:gap-4 md:px-4 lg:grid-cols-3">{page.related.slice(0, 3).map((g) => <GuideTile key={g.id} guide={g} small />)}</div>
        </section>
      </article>
    </SiteFrame>
  );
}
