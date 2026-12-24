// What Purna is and what the name means, who makes it, what it holds to, and what the people who study neglect said about it. In English.
import { Cut } from "@/components/site/cut";
import { useEffect, useState } from "react";
import { H2, Lede, Panel, Section } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { CONTACT, FACTS, mailto } from "@/lib/facts";
import { FEEDBACK } from "@/lib/feedback";
import { ONE_LINE } from "@/lib/one-line";

const FEW = 6;
const BELIEFS = [
  { t: "Point to the side, never to the answer", b: "The searching is the practice. An arrow to the right lamp would do it for them." },
  { t: "No scores and no failing", b: "Nobody getting over a stroke needs a screen telling them they lost. A round ends with a flower, and a flower with empty petals is still a flower." },
  { t: "The screen has a left side too", b: "Someone who misses the left misses it on a phone as well. So while they play, everything they need is in the middle or on the side they notice." },
  { t: "The family sees, the therapist decides", b: "Families get plain words. Decisions about therapy stay with the people trained for it." },
  { t: "Say what isn’t known", b: "Nobody knows yet whether practising with Purna helps in daily life. Until a study shows it, we won’t say it does." },
  { t: "Keep as little as possible", b: "No faces, no photos, no locations. One button deletes everything." },
];
const STORY = [
  { d: "November 2026", t: "The first table of clay lamps runs in the simulator for Snap’s glasses." },
  { d: "From the end of November", t: `${FACTS.emails} researchers and clinicians in ${FACTS.countries} countries and regions are asked what’s wrong with it. ${FACTS.repliers} write back, and Purna changes ${FACTS.feedbackPrs} times.` },
  { d: "7 December", t: <>Purna is entered in Learn AR with SPECS, a contest by Devpost and Snap, and finishes in the top 10 of 212 entries. <a href="/hackathon">See it as it was that day</a>.</> },
  { d: "18 December", t: "The headset version opens in a browser, for Meta Quest and Android XR." },
  { d: "23 December", t: "Purna gets its flower, a page for families and one for therapists, and five things to choose from for the table." },
  { d: "Now", t: <>The first pilot is in preparation, and we’re looking for the clinic that will lead it. <a href="/pilot">See the plan</a>.</> },
  { d: "Next", t: "The pilot itself, once a clinic and its ethics committee have said yes. And the first test on a real headset and real glasses." },
];

export function About() {
  const { t } = useSite();
  const [all, setAll] = useState(false);
  useEffect(() => { if (location.hash === "#feedback-all") setAll(true); }, []);
  return (
    <SiteFrame at="about" english plain>
      <section aria-labelledby="page-h" className="px-3 md:px-4">
        <div className="panel on-marigold">
          <div className="wrap grid items-center gap-x-16 gap-y-4 pt-10 pb-14 md:py-20 lg:grid-cols-[auto_1fr]">
            {/* The name, half seen: the left of the word is there, but faint. */}
            <p aria-hidden="true" lang="hi" className="font-deva m-0 w-fit text-[clamp(170px,30vw,380px)] !leading-[1.15] font-semibold select-none">पूर्ण</p>
            <div>
              <h1 id="page-h" className="display m-0 text-[clamp(48px,6.6vw,92px)] text-balance">Purna means whole.</h1>
              <p className="m-0 mt-6 max-w-[44ch] text-[20px] leading-[1.5] md:text-[23px]">{ONE_LINE}</p>
              <p className="m-0 mt-4 max-w-[44ch] text-[18px] leading-[1.5]"><span lang="hi">पूर्ण</span> is a Sanskrit and Hindi word. Say “poor-na”.</p>
            </div>
          </div>
        </div>
      </section>
      <Section labelledBy="who-h">
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.7fr]">
          <H2 id="who-h">Who makes it</H2>
          <div className="flex max-w-[54ch] flex-col gap-6 text-[21px] leading-[1.5] md:text-[25px]">
            <p className="m-0">I’m Harsh Bhanushali, an engineering student in Vadodara, India. I design and build Purna.</p>
            <p className="m-0">I’m not a clinician. So before asking anyone to use it, I wrote to the people who have spent their careers on neglect and asked them what I’d got wrong. Their answers are below, next to what changed.</p>
          </div>
        </div>
      </Section>
      <Panel labelledBy="beliefs-h">
        <H2 id="beliefs-h">What we hold to</H2>
        <dl className="m-0 mt-12 grid gap-x-14 gap-y-11 md:grid-cols-2 lg:grid-cols-3">
          {BELIEFS.map((b) => <div key={b.t}><dt className="display text-[27px] leading-[1.12] text-balance">{b.t}</dt><dd className="m-0 mt-2.5 max-w-[42ch] text-[18px] text-muted-foreground">{b.b}</dd></div>)}
        </dl>
      </Panel>
      <Section labelledBy="daisy-h">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <H2 id="daisy-h">Why a flower</H2>
            <Lede className="mt-6">Ask someone with left neglect to copy a daisy, and they will often draw petals only on its right. Therapists use drawings like this one to look for neglect. Purna’s flower has both sides: the petals on the left are the ones that are lit.</Lede>
            <p className="m-0 mt-5 max-w-[52ch] text-[20px] text-muted-foreground md:text-[22px]">Every round grows one too. Each petal is something they found, in the direction it stood.</p>
          </div>
          <Cut name="drawing" alt="A pencil drawing of a daisy with petals only on its right side." sizes="(min-width: 1024px) 34vw, 80vw" className="mx-auto w-[78%] max-w-[460px]" />
        </div>
      </Section>
      <Panel on="night" labelledBy="story-h">
        <H2 id="story-h">So far</H2>
        <ol className="m-0 mt-12 flex list-none flex-col p-0">
          {STORY.map((s) => (
            <li key={s.d} className="relative grid gap-x-12 gap-y-1 border-l-[3px] border-border pb-10 pl-8 last:border-transparent last:pb-0 md:grid-cols-[230px_1fr]">
              <span aria-hidden="true" className="absolute top-[6px] -left-[10.5px] size-[18px] rounded-full bg-marigold" />
              <p className="display m-0 text-[23px] leading-tight">{s.d}</p>
              <p className="m-0 max-w-[58ch] text-[19px] text-night-muted">{s.t}</p>
            </li>
          ))}
        </ol>
      </Panel>
      <Section id="feedback" labelledBy="feedback-h">
        <H2 id="feedback-h">What they said, and what changed</H2>
        <Lede className="mt-6">We wrote to {FACTS.emails} researchers and clinicians in {FACTS.countries} countries and regions. {FACTS.repliers} wrote back, and Purna changed {FACTS.feedbackPrs} times because of them. Their words are shortened and put in ours. Each change links to the code.</Lede>
        <ul id="feedback-list" className="m-0 mt-12 list-none p-0">
          {FEEDBACK.slice(0, all ? undefined : FEW).map((f, i) => (
            <li key={f.said} id={i === FEW ? "feedback-more" : undefined} className="grid gap-x-12 gap-y-4 border-t-2 border-border py-8 lg:grid-cols-[0.8fr_1.1fr_1.1fr]">
              <h3 className="m-0 font-sans text-[19px] leading-snug font-semibold tracking-normal">{f.who}</h3>
              <div><p className="m-0 text-[17px] font-semibold">They said</p><p className="m-0 mt-1 text-[18px] text-muted-foreground">{f.said}</p></div>
              <div><p className="m-0 text-[17px] font-semibold">What changed</p><p className="m-0 mt-1 text-[18px] text-muted-foreground">{f.changed} <a href={`https://github.com/harshbhx/purna/pull/${f.pr}`} className="whitespace-nowrap">#{f.pr}</a></p></div>
            </li>
          ))}
        </ul>
        <Button variant="outline" size="lg" className="mt-6" aria-expanded={all} aria-controls="feedback-list" onClick={() => setAll((x) => !x)}>{all ? "Show fewer" : `Show all ${FEEDBACK.length}`}</Button>
        <p className="m-0 mt-8 max-w-[66ch] text-[17px] text-muted-foreground">{t.people.caveat}</p>
      </Section>
      <Panel on="petal" id="contact" labelledBy="contact-h">
        <H2 id="contact-h">Talk to us</H2>
        <Lede className="mt-5">Families, therapists, researchers, people with a headset to lend: write any time. Harsh reads every email himself.</Lede>
        <p className="display m-0 mt-8 text-[clamp(26px,4.4vw,56px)]"><a href={mailto("Purna")}>{CONTACT}</a></p>
      </Panel>
    </SiteFrame>
  );
}
