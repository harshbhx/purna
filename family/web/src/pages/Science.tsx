// What's known, what we measure, and what nobody knows yet. In English, with a link behind every claim (docs/10-RESEARCH.md).
import type { ReactNode } from "react";
import { BenchChart } from "@/components/site/bench-chart";
import { Cut } from "@/components/site/cut";
import { LineTest } from "@/components/site/line-test";
import { H2, Lede, PageHead, Still, Panel, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";

const A = ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>;

const MEASURES: { t: string; b: ReactNode }[] = [
  { t: "Both sides of the table", b: <>How many whole ones they found on the left and on the right. Missing one side of the space around you is the best-known kind of neglect.</> },
  { t: "Both sides of each thing", b: <>Some are broken on their left, some on their right. Someone who can’t see the left of each object taps the ones that look whole to them. Paper tests such as the <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC3358702">Ota</A> and the <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC3486857">Apples Test</A> tell the two apart the same way.</> },
  { t: "The Centre of Cancellation", b: <>One number for how far the finds lean to a side, from <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC3129646">Rorden and Karnath</A>. We show it without a pass mark, because <A to="https://www.psy.ox.ac.uk/publications/1098321">fixed cut-offs give false alarms</A>.</> },
  { t: "Where the search began", b: <>People with left neglect often start on the right. It’s one of the <A to="https://doi.org/10.1136/jnnp.73.2.160">most sensitive signs on paper</A>, and the table records it every time.</> },
  { t: "The path", b: <>The order, the crossings and the times they went back. <A to="https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4636511/">How a search is organised</A> says things the count alone doesn’t.</> },
  { t: "What the hint did", b: <>What was found before the first bell and what only after one, by side, so waiting for the bell can’t pass for getting better.</> },
];

const EVIDENCE: { claim: string; body: ReactNode }[] = [
  { claim: "Practising a search may make people better at it", body: <>Training to scan toward the missed side improves scanning, says a <A to="https://www.ncbi.nlm.nih.gov/books/NBK585577/">handbook of stroke care</A>, over more than 40 sessions. It calls the evidence too weak to recommend it. Seven small trials put together showed <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/">no clear gain on tests of neglect</A>.</> },
  { claim: "Whether that reaches daily life is very uncertain", body: <>The Cochrane review of treatments for neglect couldn’t say whether they help people live more independently. <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/">Cochrane, 2021</A>. The closest thing to Purna is practice in virtual reality. Five small trials of it, 129 people in all, found a small gain in everyday life and none on tests of neglect, and the authors rate that evidence as low. <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC13881542">Liang and others, 2026</A></> },
  { claim: "Sound from the missed side may help", body: <>In 21 people with neglect, their own music, moving from right to left, made their searching better for up to three hours. <A to="https://doi.org/10.1016/j.cortex.2021.12.009">Kaufmann, Cazzoli and others, 2022</A>. We know of no study of a bell that rings when somebody is stuck. And neglect can affect hearing too, so Purna has a sound check.</> },
  { claim: "Seeing where you looked may help", body: <>In Japan, 20 people in the first weeks after a stroke were shown a film of where their eyes had gone, and a therapist talked them through it. After five days they did better on tests and in everyday things than after five days of therapy alone. Some of that can be healing by itself, the authors say. <A to="https://da.lib.kobe-u.ac.jp/da/kernel/D1008330/D1008330.pdf">Kobe University thesis</A></> },
  { claim: "Practice at home is possible", body: <>In a trial with 20 people, half of them lifted rods by the middle: twice with a researcher, then ten times at home by themselves. They did better than the half who practised a look-alike. <A to="https://research-portal.uea.ac.uk/en/publications/efficacy-of-home-based-visuomotor-feedback-training-in-stroke-pat/">Rossit and others, 2017</A>. The big trial of it, with 206 people, now runs in hospitals. <A to="https://www.isrctn.com/ISRCTN34708853">SIGHT</A></> },
  { claim: "Training the family isn’t enough", body: <>In a trial in 14 hospitals in India, training families to carry on the rehabilitation at home didn’t reduce death or dependency. So in Purna the family watches and encourages, and the therapist decides. <A to="https://researchonline.lshtm.ac.uk/4052645">ATTEND, The Lancet, 2017</A></> },
];

export function Science() {
  return (
    <SiteFrame at="science" english plain>
      <PageHead h="What we know, and what nobody knows yet." lede="Purna is built on tests that therapists have used for decades. That makes it a sensible way to practise and to watch a search. It doesn’t make it a treatment, and we don’t call it one."
        picture={<Still src="scenes/half-home" alt="A home seen from above, with a man at the table in the middle. The right half is in daylight. The left half is dark." width={1200} height={1200} eager className="rounded-3xl md:rounded-[48px]" />} />
      <Panel on="petal" labelledBy="what-h">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-2">
          <div>
            <H2 id="what-h">The eyes work. The attention doesn’t go there.</H2>
            <div className="mt-7 flex max-w-[54ch] flex-col gap-5 text-[20px]">
              <p className="m-0">Spatial neglect is a problem of attention, not of sight. After a stroke on one side of the brain, a person stops noticing the opposite side of the world: of the room, of the plate, sometimes of their own body.</p>
              <p className="m-0">It follows roughly 4 in 10 strokes on the right side of the brain and 2 in 10 on the left. <A to="https://doi.org/10.1016/j.rehab.2020.10.010">Esposito and colleagues, 2021, a review of 41 studies</A></p>
              <p className="m-0">Fewer people with it go home. In one American rehabilitation hospital with 108 people, 65 in 100 with neglect went home, and 94 in 100 without it. They stayed 23 days instead of 13. The two groups weren’t matched for how bad the stroke was. <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC4519421">Chen and colleagues, 2015</A></p>
              <p className="m-0">Many don’t know they have it. That makes it hard to work on, and hard to live with. <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC3039433">Kortte and Hillis</A></p>
            </div>
          </div>
          <div className="rounded-3xl bg-card p-6 md:rounded-[40px] md:p-10"><LineTest /></div>
        </div>
      </Panel>
      <Section labelledBy="plate-h">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
          <Cut name="plate" alt="A plate with only its right half eaten." className="mx-auto w-[86%] max-w-[440px]" />
          <div>
            <H2 id="plate-h">The plate is real</H2>
            <div className="mt-7 flex max-w-[56ch] flex-col gap-5 text-[20px]">
              <p className="m-0">People with moderate to severe neglect may eat from only one side of it. <A to="https://pmc.ncbi.nlm.nih.gov/articles/PMC4602245">Li and Malhotra, Practical Neurology, 2015</A></p>
              <p className="m-0">Turning helps because the food isn’t the problem, the side is. Oliver Sacks wrote about a woman who had learned to turn herself right round in her chair until the missing half came into view (“Eyes Right!”, in <i>The Man Who Mistook His Wife for a Hat</i>, 1985). We haven’t seen a study of turning the plate itself.</p>
              <p className="m-0">But nobody can turn a street, a page or a room for them. That’s what practice is for.</p>
            </div>
          </div>
        </div>
      </Section>
      <Section labelledBy="measure-h">
        <H2 id="measure-h">What a round measures</H2>
        <Lede className="mt-6">The task is a cancellation test, moved from paper to a table: find every whole one, leave the broken ones.</Lede>
        <dl className="m-0 mt-12 grid gap-x-14 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {MEASURES.map((x) => <div key={x.t}><dt className="display text-[27px] leading-[1.12]">{x.t}</dt><dd className="m-0 mt-2.5 max-w-[42ch] text-[18px] text-muted-foreground">{x.b}</dd></div>)}
        </dl>
        <p className="m-0 mt-12 text-[19px]"><a href="/docs/measures">Every measure, with its formula</a></p>
      </Section>
      <Panel labelledBy="evidence-h">
        <H2 id="evidence-h">What the research says about practice</H2>
        <dl className="m-0 mt-12 flex flex-col">
          {EVIDENCE.map((x) => (
            <div key={x.claim} className="grid gap-x-14 gap-y-2 border-t-2 border-border py-8 lg:grid-cols-[1fr_1.25fr]">
              <dt className="display max-w-[24ch] text-[27px] leading-[1.12]">{x.claim}</dt>
              <dd className="m-0 max-w-[60ch] text-[19px] text-muted-foreground">{x.body}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Section labelledBy="limits-h">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.5fr]">
          <H2 id="limits-h">Where Purna stops</H2>
          <div className="flex max-w-[62ch] flex-col gap-5 text-[20px]">
            <p className="m-0"><b className="font-semibold">It’s been tested so far only with simulated players.</b> Every example on this site comes from them. The first pilot with people who have neglect is in preparation.</p>
            <p className="m-0"><b className="font-semibold">It isn’t a test for neglect.</b> It has no norms and no cut-off, and it can’t tell neglect from a missing part of the visual field. That needs a clinician.</p>
            <p className="m-0"><b className="font-semibold">It covers the space on a table.</b> Not neglect of the body, such as an arm left hanging, and not the far side of a room.</p>
            <p className="m-0"><b className="font-semibold">Getting better at Purna isn’t the same as getting better.</b> People can learn a task. So the pilot looks for change with independent tests, before and after, and Purna’s own numbers are never the result.</p>
            <p className="m-0"><b className="font-semibold">Its rules are simple on purpose.</b> There is no artificial intelligence deciding anything. Every sentence on a results page comes from a rule you can read in the code.</p>
          </div>
        </div>
      </Section>
      <Panel on="night" labelledBy="bench-h">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <H2 id="bench-h">Five simulated players go first</H2>
            <Lede className="mt-6">Each is a script with its own way of searching. Three are in the chart: one looks everywhere, one misses the left of the table, one misses the left side of each thing. The fourth misses the right, and the fifth has lost part of the visual field but has no neglect. Whenever Purna’s engine changes they play again, and each must come out the way the research says it should. That checks the arithmetic. It isn’t evidence about people.</Lede>
            <p className="m-0 mt-7 text-[19px]"><a href="/results">What all five show</a></p>
          </div>
          <div className="rounded-3xl bg-white p-5 md:rounded-[36px] md:p-8"><BenchChart alt="Bar charts for three of the simulated players, averages of 200 rounds each. Found on the left: typical 100%, left neglect 65%, object neglect 100%. Hints needed in a round: 0, 2.9, 0. Broken ones picked with the gap on their left: 0, 0, 5.6. Furthest turn of the head to the left: 27, 16 and 29 degrees." /></div>
        </div>
      </Panel>
      <Section labelledBy="next-h">
        <H2 id="next-h">The first pilot asks one thing</H2>
        <Lede className="mt-6">Can people with neglect use Purna safely and comfortably, at home, with their family next to them? We’re looking for the clinic that will lead it. Whether practice helps in daily life, nobody knows yet: that’s for bigger studies after it.</Lede>
        <div className="mt-9 flex flex-wrap gap-3"><Button asChild size="xl"><a href="/pilot">See the plan</a></Button><Button asChild size="xl" variant="outline"><a href="/docs/evidence">All the references</a></Button></div>
      </Section>
    </SiteFrame>
  );
}
