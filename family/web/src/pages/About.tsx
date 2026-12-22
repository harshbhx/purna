// What the name means, who makes Purna, what it holds to, and what the people who study neglect said about it.
import { useEffect, useState } from "react";
import { H2, Section } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { CONTACT, FACTS, mailto } from "@/lib/facts";
import { FEEDBACK } from "@/lib/feedback";

const FEW = 6;

export function About() {
  const { t } = useSite();
  const a = t.about;
  const [all, setAll] = useState(false);
  useEffect(() => { if (location.hash === "#feedback-all") setAll(true); }, []);
  return (
    <SiteFrame at="about">
      <section aria-labelledby="page-h" className="wrap grid gap-x-20 gap-y-4 pt-8 pb-20 md:pb-28 lg:grid-cols-[auto_1fr] lg:items-center lg:pt-12">
        {/* The name, half seen: the left of the word is there, but faint. */}
        <p aria-hidden="true" lang="hi" data-word="पूर्ण" className="half-word font-deva m-0 w-fit text-[clamp(150px,30vw,340px)] font-semibold select-none">
          <span>पूर्ण</span>
        </p>
        <div>
          <h1 id="page-h" className="display m-0 text-[clamp(40px,5.6vw,72px)] leading-[1.02] text-balance">{a.h}</h1>
          <p className="m-0 mt-6 max-w-[48ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]">{a.lede}</p>
        </div>
      </section>
      <Section labelledBy="who-h" tint>
        <div className="grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.35fr]">
          <H2 id="who-h">{a.whoH}</H2>
          <div className="flex max-w-[56ch] flex-col gap-5 text-[20px] leading-[1.55] md:text-[22px]">{a.who.map((x) => <p key={x} className="m-0">{x}</p>)}</div>
        </div>
      </Section>
      <Section labelledBy="beliefs-h">
        <H2 id="beliefs-h">{a.beliefsH}</H2>
        <ul className="m-0 mt-10 list-none border-t border-border p-0">
          {a.beliefs.map((b) => (
            <li key={b.t} className="grid gap-x-12 gap-y-1.5 border-b border-border py-6 md:grid-cols-[1fr_1.35fr] md:py-7">
              <h3 className="m-0 text-[21px] leading-snug font-semibold md:text-[23px]">{b.t}</h3>
              <p className="m-0 max-w-[56ch] text-[18px] text-muted-foreground">{b.b}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section labelledBy="story-h" tint>
        <H2 id="story-h">{a.storyH}</H2>
        <ol className="m-0 mt-10 flex list-none flex-col p-0">
          {a.story.map((s) => (
            <li key={s.d} className="relative grid gap-x-12 gap-y-1 border-l-[3px] border-input pb-9 pl-7 last:border-transparent last:pb-0 md:grid-cols-[220px_1fr]">
              <span aria-hidden="true" className="absolute top-[7px] -left-[9px] size-[15px] rounded-full bg-primary" />
              <p className="m-0 text-[18px] font-semibold">{s.d}</p>
              <p className="m-0 max-w-[58ch] text-[18px] text-muted-foreground">{s.t}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section id="feedback" labelledBy="feedback-h">
        <H2 id="feedback-h">{a.feedbackH}</H2>
        <p className="m-0 mt-6 max-w-[62ch] text-[19px] leading-[1.55] text-muted-foreground">
          {t.people.body({ emails: FACTS.emails, countries: FACTS.countries, repliers: FACTS.repliers, changes: FACTS.feedbackPrs })} {a.feedbackB}
        </p>
        <ul id="feedback-list" className="m-0 mt-10 list-none border-t border-border p-0">
          {FEEDBACK.slice(0, all ? undefined : FEW).map((f, i) => (
            <li key={f.who} id={i === FEW ? "feedback-more" : undefined} tabIndex={i === FEW ? -1 : undefined} lang="en" className="grid gap-x-12 gap-y-5 border-b border-border py-8 outline-none lg:grid-cols-[0.8fr_1.1fr_1.1fr]">
              <h3 className="m-0 text-[19px] leading-snug font-semibold">{f.who}</h3>
              <div><p className="m-0 text-[15px] font-semibold text-muted-foreground">{t.people.said}</p><p className="m-0 mt-1 text-[17px]">{f.said}</p></div>
              <div><p className="m-0 text-[15px] font-semibold text-muted-foreground">{t.people.changed}</p><p className="m-0 mt-1 text-[17px]">{f.changed} <a href={`https://github.com/harshbhx/purna/pull/${f.pr}`} className="whitespace-nowrap">#{f.pr}</a></p></div>
            </li>
          ))}
        </ul>
        <Button variant="outline" size="lg" className="mt-8" aria-expanded={all} aria-controls="feedback-list" onClick={() => setAll((x) => !x)}>{all ? a.showFew : a.showAll(FEEDBACK.length)}</Button>
        <p className="m-0 mt-8 max-w-[62ch] text-[16px] text-muted-foreground">{t.people.caveat}</p>
      </Section>
      <Section id="contact" labelledBy="contact-h" tint>
        <H2 id="contact-h">{a.contactH}</H2>
        <p className="m-0 mt-5 max-w-[50ch] text-[19px] text-muted-foreground">{a.contactB}</p>
        <p className="m-0 mt-6 text-[clamp(22px,3.4vw,34px)] font-semibold"><a href={mailto("Purna")}>{CONTACT}</a></p>
      </Section>
    </SiteFrame>
  );
}
