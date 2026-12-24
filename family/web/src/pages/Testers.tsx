// Twenty minutes with someone over sixty: how anyone can try Purna with a grandparent or a neighbour, and tell us what went
// wrong. One page to hold, the same words on the screen, and an email that fills itself in. It tries out Purna and not
// people, and it isn't for anyone who has had a stroke. In English.
import { Cut } from "@/components/site/cut";
import { H2, Lede, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { ALONE, ASK, INSTEAD, NUDGES, QUESTIONS, READY, SAY, SOURCES, TASKS, WAIT } from "@/components/testers/kit";
import { Tell } from "@/components/testers/tell";
import { Thirty } from "@/components/testers/thirty";
import { Button } from "@/components/ui/button";

export const KIT = "/print/try-purna-with-someone.pdf";
const Dots = ({ list, className = "" }: { list: string[]; className?: string }) => (
  <ul className={`m-0 list-none p-0 ${className}`}>{list.map((x) => <li key={x} className="relative pl-6 before:absolute before:top-[.55em] before:left-0 before:size-2.5 before:rounded-full before:bg-foreground not-first:mt-3">{x}</li>)}</ul>
);
const H3 = ({ children }: { children: string }) => <h3 className="display m-0 text-[clamp(25px,2.4vw,32px)] leading-[1.12] text-balance">{children}</h3>;

export function Testers() {
  return (
    <SiteFrame english plain>
      <section aria-labelledby="page-h" className="wrap grid items-center gap-x-16 gap-y-14 pt-10 pb-16 md:pt-[clamp(20px,5vh,56px)] md:pb-24 lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 id="page-h" className="display m-0 max-w-[14ch] text-[clamp(46px,min(6.4vw,11vh),92px)] text-balance">Twenty minutes with someone over sixty</h1>
          {/* Change this once the first five have sat down. */}
          <Lede className="mt-7">We haven’t watched anyone over sixty use Purna yet. Sit beside somebody, hand them a phone, and say almost nothing. Whatever they trip over is ours to fix.</Lede>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button asChild size="xl"><a href={KIT}>Print the page</a></Button>
            <Button asChild size="xl" variant="outline"><a href="#tell">Tell us what you saw</a></Button>
          </div>
          <p className="m-0 mt-7 max-w-[50ch] text-[17px] text-muted-foreground">You’re trying out Purna, not a person. No names, no filming, no questions about health.</p>
        </div>
        <Thirty />
      </section>

      <Panel on="petal" labelledBy="who-h">
        <H2 id="who-h">Ask someone honest</H2>
        <div className="mt-9 grid gap-x-16 gap-y-12 md:mt-11 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Dots list={ASK} className="max-w-[44ch] text-[20px] leading-[1.45]" />
            <p className="m-0 mt-8 max-w-[46ch] text-[20px] leading-[1.45]"><b className="font-semibold">Have ready:</b> {READY.map((x, i) => (i ? x.charAt(0).toLowerCase() + x.slice(1) : x)).join(", ").replace(/, tea$/, ", and tea")}.</p>
          </div>
          <div>
            <H3>If they’ve had a stroke</H3>
            <p className="m-0 mt-4 max-w-[46ch] text-[20px] leading-[1.5]">Then Purna is made for them, but this isn’t the way to try it out. For that there’s <a href="/pilot">the first pilot</a>, in preparation, with a doctor in charge. If you look after someone, <a href="/for-families">start with what helps at home</a>.</p>
            <p className="m-0 mt-4 max-w-[46ch] text-[18px] leading-[1.5] text-muted-foreground">Don’t ask anyone, either, who’s ever had a seizure or isn’t well that day.</p>
          </div>
        </div>
      </Panel>

      <Section id="kit" labelledBy="kit-h">
        <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.05fr_1fr]">
          <a href={KIT} aria-label="Open the page, a PDF" className="relative mx-auto block aspect-[.9] w-full max-w-[520px]">
            <Still src="papers/try-purna" alt="The sheet: who to ask, what to say, six things to ask for with room for a tick and a few words, what to do when they’re stuck, and the end." width={860} height={1216} className="absolute top-0 left-[12%] !w-[63%] -rotate-[2deg] rounded-[4px] shadow-[0_24px_50px_-20px_rgb(42_17_64/0.55)] ring-1 ring-[#2a1140]/8" />
            <Cut name="glasses" sizes="220px" className="!absolute right-[7%] bottom-[3%] w-[36%] sm:right-0 [rotate:-9deg]" />
          </a>
          <div>
            <H2 id="kit-h">One page, and a pen</H2>
            <Lede className="mt-6">Everything to say and room to write, on one sheet you can hold while you sit beside them. A new one for each person. A4, and it works in grey.</Lede>
            <div className="mt-8 flex flex-wrap gap-3"><Button asChild size="xl"><a href={KIT} download>Download it</a></Button></div>
            <p className="m-0 mt-6 text-[18px] text-muted-foreground">No printer? It’s all below.</p>
          </div>
        </div>
      </Section>

      <Panel on="night" id="words" labelledBy="words-h">
        <H2 id="words-h" className="max-w-[22ch]">Say this first, word for word</H2>
        <div className="mt-10 max-w-[52ch] font-display text-[clamp(23px,2.35vw,32px)] leading-[1.32] font-medium tracking-[-0.012em] md:mt-12">
          {SAY.map((x) => <p key={x} className="m-0 text-balance not-first:mt-[.8em]">{x}</p>)}
        </div>
      </Panel>

      <Section id="ask" labelledBy="ask-h">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
          <H2 id="ask-h">Then ask for these</H2>
          <Lede>One at a time, in these words. Then lean back, and don’t say how it’s done. {ALONE}</Lede>
        </div>
        <ol className="m-0 mt-11 list-none border-b-2 border-border p-0 md:mt-14">
          {TASKS.map((x, i) => (
            <li key={x.id} className="grid grid-cols-[2.2rem_1fr] items-baseline gap-x-4 gap-y-1.5 border-t-2 border-border py-5 md:grid-cols-[3.4rem_1.5fr_1fr] md:gap-x-8">
              <span className="display text-[clamp(28px,3vw,38px)] leading-none">{i + 1}</span>
              <p className="m-0 max-w-[40ch] text-[clamp(20px,1.9vw,24px)] leading-[1.35] font-semibold text-pretty">{x.say}</p>
              <p className="col-start-2 m-0 max-w-[40ch] text-[18px] leading-[1.45] text-pretty text-muted-foreground md:col-start-3">{x.watch}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14 grid gap-x-14 gap-y-12 text-[18.5px] leading-[1.5] md:mt-16 lg:grid-cols-3">
          <div>
            <H3>When they’re stuck</H3>
            <p className="m-0 mt-4 max-w-[42ch]"><b className="font-semibold">Count to {WAIT}.</b> Then ask: “{NUDGES[0]}” And then: “{NUDGES[1]}” Only then show them, and write down what you showed.</p>
            <dl className="m-0 mt-6">{INSTEAD.map((x) => <div key={x.dont} className="not-first:mt-3"><dt className="text-muted-foreground">Not {x.dont}</dt><dd className="m-0 font-semibold">{x.say}</dd></div>)}</dl>
          </div>
          <div>
            <H3>At the end, ask</H3>
            <Dots list={QUESTIONS} className="mt-4 max-w-[36ch]" />
            <p className="m-0 mt-6 max-w-[40ch]">Then delete together what was saved: on the family’s page, <b className="font-semibold">Family</b>, and at the very bottom <b className="font-semibold">Delete everything</b>.</p>
          </div>
          <div>
            <H3>Stop if it feels bad</H3>
            <p className="m-0 mt-4 max-w-[42ch]">Dizzy, sick, very tired, or their eyes hurt: that’s it for the day. If a face droops, an arm goes weak or words come out wrong, call your emergency number at once.</p>
          </div>
        </div>
      </Section>

      <Panel on="marigold" id="tell" labelledBy="tell-h"><Tell /></Panel>

      <Section id="then" labelledBy="then-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
          <H2 id="then-h">Two of five, and it gets fixed</H2>
          <div className="max-w-[60ch] text-[20px] leading-[1.5]">
            <p className="m-0">Whatever two of five people trip over gets fixed before the next five sit down. Small rounds, with the mending in between, are <a href={SOURCES.five.href}>old advice</a> and good advice.</p>
            <p className="m-0 mt-5">What went wrong is written down as Purna’s fault, and once it’s fixed, it’s on <a href="/updates">What’s new</a>. Nothing about the person goes with it: not their words, not their age, not how they did.</p>
            <p className="m-0 mt-5">This tries out a product. It isn’t research, and we publish nothing about the people who helped. For that, an ethics committee would have to say yes first.</p>
            <p className="m-0 mt-5">Does thinking aloud feel odd to them? Ask two friends at once. They’ll tell each other. In <a href={SOURCES.pairs.href}>a study with frail older people</a>, trying things in pairs worked best.</p>
            <p className="m-0 mt-7 text-[17px] text-muted-foreground">Also read for this: <a href={SOURCES.moderated.href}>GOV.UK’s service manual</a> on asking without giving the answer away, and <a href={SOURCES.older.href}>Megan Chan</a> on trying websites with older people.</p>
          </div>
        </div>
      </Section>
    </SiteFrame>
  );
}
