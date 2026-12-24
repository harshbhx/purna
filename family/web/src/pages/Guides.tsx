// The guides (/guides): the questions people ask, in the words they ask them, each a door to its answer.
import pages from "virtual:purna/pages";
import { Art, GROUND } from "@/components/reading/parts";
import { H2, Lede } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { GUIDE_GROUPS, type PageMeta } from "@/lib/reading";
import { cn } from "@/lib/utils";

/** A big soft door with the question on it. `wide`: the picture stands beside the words instead of under them. `alone`: a wide
 *  one with the whole row to itself. */
export function GuideTile({ guide: g, small = false, wide = false, alone = false, h = 3, className }: { guide: PageMeta; small?: boolean; wide?: boolean; alone?: boolean; h?: 2 | 3; className?: string }) {
  const H = `h${h}` as const;
  return (
    <a href={g.path} className={cn("panel group block text-foreground no-underline outline-offset-[-6px]", GROUND[g.ground], className)}>
      <div className={cn("relative flex h-full flex-col", small ? "min-h-[340px]" : "lg:min-h-[470px]")}>
        <div className={cn("relative z-10 px-7 pt-7 pb-6 md:px-10 md:pt-10", small && "md:px-9 md:pt-9", wide && "md:px-11 md:pt-11 lg:max-w-[52%] lg:pr-0")}>
          <H className={cn("display m-0 text-balance decoration-[3px] underline-offset-[6px] group-hover:underline", alone ? "text-[clamp(33px,4.3vw,64px)]" : wide ? "text-[clamp(33px,3.3vw,50px)]" : small ? "max-w-[15ch] text-[clamp(27px,2.2vw,33px)] leading-[1.06]" : "max-w-[15ch] text-[clamp(31px,2.8vw,43px)] leading-[1.04]")}>{g.title}</H>
          <p className={cn("m-0 mt-4 max-w-[40ch] text-[18px] leading-[1.45] text-pretty text-muted-foreground", wide && "lg:max-w-[34ch] lg:text-[20px]")}>{g.description}</p>
        </div>
        <Art name={g.art} sizes={small ? "220px" : wide ? "(min-width: 1024px) 28vw, 60vw" : "(min-width: 1024px) 20vw, 60vw"} className={cn("pointer-events-none mt-auto ml-auto aspect-(--hung) translate-x-(--right) rounded-tl-[36px] transition-transform duration-500 ease-out-soft group-hover:-translate-y-1.5",
          small ? "w-[calc(var(--room)*200px)]" : "w-[calc(var(--room)*62%)] max-w-[calc(var(--room)*400px)]",
          wide ? "lg:absolute lg:right-0 lg:bottom-0 lg:max-w-none" : !small && "lg:w-[calc(var(--room)*54%)]", wide && (alone ? "lg:w-[calc(var(--room)*31%)]" : "lg:w-[calc(var(--room)*44%)]"))} />
      </div>
    </a>
  );
}

export function Guides() {
  const of = (group: string) => pages.filter((p) => p.shelf === "guides" && p.group === group);
  // Which door is the wide one changes from row to row, so the page never turns into a grid of the same card.
  const span = (i: number) => ((i % 4 === 0 || i % 4 === 3) ? "lg:col-span-7" : "lg:col-span-5");
  return (
    <SiteFrame at="guides" english>
      <section aria-labelledby="page-h" className="wrap grid items-end gap-x-16 gap-y-7 pt-12 pb-14 md:pt-20 md:pb-20 lg:grid-cols-[1.5fr_1fr]">
        <h1 id="page-h" className="display m-0 max-w-[12ch] text-[clamp(46px,min(7.2vw,12.5vh),104px)] text-balance">Plain answers for the people at home.</h1>
        <Lede className="lg:pb-3">What spatial neglect is, what helps today, and what to ask. Each one is short enough to read tonight, with its sources at the end.</Lede>
      </section>
      {GUIDE_GROUPS.map((group, n) => (
        <section key={group.id} aria-labelledby={`${group.id}-h`} className={cn(n > 0 && "pt-20 md:pt-28")}>
          {n > 0 && <div className="wrap mb-10 grid items-end gap-x-16 gap-y-4 lg:grid-cols-[1.25fr_1fr]"><H2 id={`${group.id}-h`}>{group.title}</H2><Lede>{group.line}</Lede></div>}
          {n === 0 && <h2 id={`${group.id}-h`} className="sr-only">{group.title}</h2>}
          <div className="grid gap-3 px-3 md:gap-4 md:px-4 lg:grid-cols-12">
            {of(group.id).map((g, i, all) => { const alone = all.length === 1, cols = alone ? "lg:col-span-12" : all.length > 2 ? span(i) : "lg:col-span-6"; return <GuideTile key={g.id} guide={g} wide={cols !== "lg:col-span-5"} alone={alone} className={cols} />; })}
          </div>
        </section>
      ))}
      <section aria-labelledby="now-h" className="wrap pt-20 pb-16 md:pt-28 md:pb-20">
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.4fr]">
          <h2 id="now-h" className="display m-0 max-w-[14ch] text-[clamp(32px,3.6vw,48px)]">If something changed suddenly</h2>
          <div className="max-w-[64ch] border-l-[5px] border-danger pl-6 text-[20px] md:pl-8">
            <p className="m-0"><b className="font-semibold">Don’t read on. Call your local emergency number now.</b> A drooping face, a weak arm, sudden trouble speaking, seeing or keeping their balance can be a stroke, also in someone who has already had one.</p>
            <p className="m-0 mt-4 text-[18px] text-muted-foreground">For example 112 in the EU and India, 999 in the UK, 911 in the US and Canada, 000 in Australia. <a href="/docs/safety#emergencies">The signs, one by one</a></p>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
