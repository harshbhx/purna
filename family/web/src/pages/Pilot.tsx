// The first pilot of Purna: the one question it asks, what it asks of whoever is reading, one person's four weeks, what's
// measured and what stops it, consent and data, the steps, the questions a committee will ask, the papers, and how to say
// yes. Everything that is a fact is in components/pilot/plan.ts, which the papers read too. In English.
import { useRef, type ReactNode } from "react";
import { Bigger } from "@/components/pilot/bigger";
import { CheckTable } from "@/components/pilot/check-table";
import { PAPER, useAnswersOnPaper, WHOLE } from "@/components/pilot/on-paper";
import { Papers, SheetPicture } from "@/components/pilot/papers";
import { Marks, Name, People, Rows, Src } from "@/components/pilot/parts";
import { ANSWERS, BESIDE, CLINIC_BRINGS, EMERGENCY, EXTRAS, GRANT_BRINGS, JOIN, LATER, LOAD, N, PURNA_BRINGS, STEPS, STOPS, TRIED, type Measure } from "@/components/pilot/plan";
import { ANSWERED, OPEN } from "@/components/pilot/questions";
import { Weeks } from "@/components/pilot/weeks";
import { H2, Lede, PageHead, Panel, Questions, Section, Still } from "@/components/site/parts";
import { PilotForm } from "@/components/site/pilot-form";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";

const YOU: { key: string; cells: ReactNode[] }[] = [
  { key: "doctor", cells: [<Name t="A stroke doctor" />, "Lead it. You’d decide who joins, how many, what’s measured and when it stops. The plan is our first draft of those answers, and you can change every one.", <a href="#measured">What’s measured, and what stops it</a>] },
  { key: "therapy", cells: [<Name t="A head of therapy" />, "Lend one therapist, for two sessions a person and one call a week, and one assessor who never sees Purna’s results.", <a href="#brings">What each side brings</a>] },
  { key: "committee", cells: [<Name t="On an ethics committee" />, "Read the plan and the papers, change what’s wrong, and say yes or no. Nothing starts without your yes in writing, and anything serious comes back to you.", <><a href="#open">What isn’t settled yet</a><span className="mt-1.5 block"><a href="#papers">The papers</a></span></>] },
  { key: "funder", cells: [<Name t="A funder" />, "Pay for the small things around it: tablets, the assessor’s fee, travel, forms and printing. The software is already free.", <a href="#bigger">What would make a bigger study worth it</a>] },
];
const measures = (list: Measure[]) => list.map((m) => ({ key: m.what, cells: [<Name key="n" t={m.what} more={m.more} />, m.when, m.who] }));
const COLS = "lg:grid-cols-[1.35fr_0.8fr_1.35fr]", HEAD = ["What", "When", "Who"];
const h3 = "display m-0 text-[27px] leading-[1.12] md:text-[31px]";
const DATA = [
  ["Stays in the clinic", "Names and phone numbers, the list that says which code is whose, the signed forms and the test sheets."],
  ["Goes to Purna", "A code. What was found on the table, in what order and when, how far they looked to each side, the hints, and how each session felt."],
  ["Never asked for", "Faces, photos, voices, addresses or medical records."],
];

export function Pilot() {
  const page = useRef<HTMLDivElement>(null);
  useAnswersOnPaper(page);
  return (
    <SiteFrame english plain>
      <div ref={page} className={`${PAPER} ${WHOLE}`}>
        <PageHead h="Can people with neglect use Purna safely at home?" className="!text-[clamp(44px,5.6vw,80px)] max-w-[14ch]"
          lede="After a stroke, many people stop noticing one side. It’s called neglect, and Purna is practice for it. The first pilot asks one thing: can they use it safely and comfortably at home, with their family beside them? It doesn’t ask whether Purna treats anything."
          picture={<div className="aspect-square overflow-clip rounded-3xl md:rounded-[48px] print:hidden"><Still src="story/table-s" alt="A table seen from above. A person sits at it, and someone from the family sits next to them." width={1400} height={1400} eager className="scale-[1.3]" /></div>}>
          <Button asChild size="xl" className="print:hidden"><a href="/print/pilot-plan.pdf">Print the plan</a></Button>
          <Button asChild size="xl" variant="outline" className="print:hidden"><a href="#yes">Talk to us about it</a></Button>
          <p className="m-0 mt-4 w-full max-w-[56ch] text-[18px] text-muted-foreground"><b className="font-semibold text-foreground">First pilot in preparation, planned for 2027.</b> No clinic has agreed yet and no ethics committee has been asked. This is our draft, for a lead doctor to change.</p>
        </PageHead>

        <Panel on="petal" labelledBy="you-h">
          <H2 id="you-h">What it asks of you</H2>
          <Rows className="mt-10" caption="What the pilot asks of each reader" head={["If you’re", "It asks you to", "Start with"]} cols="lg:grid-cols-[0.8fr_1.7fr_1fr]" rows={YOU} />
        </Panel>

        <Weeks />

        <Section labelledBy="join-h">
          <H2 id="join-h">Who can join, and who can’t</H2>
          <div className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">
            <div><h3 className={h3}>They can if they</h3><Marks whole items={JOIN.can} className="mt-5" /></div>
            <div><h3 className={h3}>They can’t if they</h3><Marks whole={false} items={JOIN.cannot} className="mt-5" /></div>
          </div>
          <div className="mt-16 grid gap-x-16 gap-y-12 md:grid-cols-2">
            <div className="flex flex-col gap-5">
              <People each={10} kind={Array.from({ length: N.healthy }, () => "right")} label={`${N.healthy} healthy people`} className="max-w-[440px]" />
              <h3 className={h3}>First, {N.healthy} healthy people</h3>
              <p className="m-0 max-w-[50ch] text-[19px] text-muted-foreground">Of a similar age. They do Purna’s check twice, which shows how much a score moves when nothing has changed. They sign <a href="/print/pilot-volunteers.pdf">a paper of their own</a>, and the committee reviews it with the rest.</p>
            </div>
            <div className="flex flex-col gap-5">
              <People each={10} kind={Array.from({ length: N.start }, (_, i) => (i < N.finish ? "full" : "line"))} label={`${N.finish} to ${N.start} people with neglect`} className="max-w-[440px]" />
              <h3 className={h3}>Then {N.finish} to {N.start} people with neglect</h3>
              <p className="m-0 max-w-[50ch] text-[19px] text-muted-foreground">The lead doctor decides how many. We suggest starting with {N.start}, so that at least {N.finish} finish. They do the check twice in week 1, for the same reason.</p>
            </div>
          </div>
          <div className="mt-16 grid gap-x-16 gap-y-5 border-t-2 border-border pt-10 md:grid-cols-2">
            <h3 className={`${h3} max-w-[22ch] text-balance`}>{LATER.who}</h3>
            <div className="flex max-w-[56ch] flex-col gap-4 text-[19px]">
              <p className="m-0"><b className="font-semibold">They aren’t in this one.</b> {LATER.why} {LATER.then} The lead doctor can still add two or three.</p>
              <p className="m-0">Someone who has both can join, if they see well enough for it. <a href="/guides/neglect-or-visual-field-loss">How the two differ</a></p>
            </div>
          </div>
        </Section>

        <Panel id="measured" labelledBy="measured-h">
          <H2 id="measured-h">What’s measured, and by whom</H2>
          <h3 className={`${h3} mt-14`}>Three things answer the question</h3>
          <Rows className="mt-6" caption="What answers the pilot’s question" head={HEAD} cols={COLS} rows={measures(ANSWERS)} />
          <h3 className={`${h3} mt-16`}>Three more are tried out, because a bigger study would need them</h3>
          <Rows className="mt-6" caption="What is tried out for a bigger study" head={HEAD} cols={COLS} rows={measures(TRIED)} />
          <div className="mt-20 grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.12fr]">
            <div className="flex max-w-[52ch] flex-col gap-5 text-[19px]">
              <p className="display m-0 mb-1.5 max-w-[15ch] text-[clamp(32px,3.8vw,48px)] leading-[1.04] text-balance">Purna’s own numbers are never the result.</p>
              <p className="m-0">People can get better at a task without getting better. So Purna’s check is only set beside the paper test, to see whether the two agree. The tests before and after are done by someone who never sees how the practice went.</p>
              <p className="m-0">Nobody has measured yet how much a check moves by chance. The two in week 1, a few days apart, would begin to show it.</p>
            </div>
            <figure className="m-0 max-w-[640px]">
              <CheckTable className="block h-auto w-full" />
              <figcaption className="mt-5 max-w-[56ch] text-[18px] text-muted-foreground">One of the check’s four tables, used in turn: find the {N.lamps} whole lamps among {N.lamps} broken ones. No bell, no help, {N.checkMinutes} minutes at most. It’s never mixed with the practice. <a href="/docs/measures#the-check">What a check is</a>, or <a href="/play?check">try one</a></figcaption>
            </figure>
          </div>
          <div className="mt-16 grid gap-x-16 gap-y-8 border-t-2 border-border pt-9 text-[19px] md:grid-cols-2">
            <p className="m-0 max-w-[54ch]"><b className="font-semibold">KF-NAP</b> is scored while watching everyday things like dressing and eating, by someone trained in it (<Src id="kfnap" />). It takes 15 to 45 minutes (<Src id="kfnapTime" />).</p>
            <p className="m-0 max-w-[54ch]"><b className="font-semibold">Experts suggested two extras,</b> and the lead doctor decides on each: {EXTRAS.join("; ")}.</p>
          </div>
        </Panel>

        <Panel on="marigold" id="stops" labelledBy="stops-h">
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.45fr]">
            <div>
              <H2 id="stops-h">What stops it</H2>
              <div className={`on-night mt-10 rounded-3xl p-7 md:rounded-[36px] md:p-9 print:border-[3px] print:border-[#2a1140] ${PAPER}`}>
                <p className="display m-0 text-[clamp(38px,4.2vw,54px)]">{EMERGENCY.h}</p>
                <p className="m-0 mt-4 text-[20px]">{EMERGENCY.b}</p>
                <p className="m-0 mt-4 text-[17px] text-muted-foreground">112 is India’s emergency number.<br /><a href="/docs/safety#emergencies" className="inline-block py-1.5">The signs of a stroke</a></p>
              </div>
            </div>
            <div className="lg:pt-1.5">
              <dl className="m-0">
                {STOPS.map((s, i) => (
                  <div key={s.what} className="border-t-[3px] border-[#2a1140] py-7 last:pb-0">
                    <dt className="display leading-none" style={{ fontSize: ["28px", "clamp(34px, 3.4vw, 44px)", "clamp(40px, 5vw, 64px)"][i] }}>{s.what}</dt>
                    <dd className="m-0 mt-3 max-w-[56ch] text-[20px]"><b className="font-semibold">{s.when}</b> {s.then}</dd>
                  </div>
                ))}
              </dl>
              <p className="m-0 mt-8 max-w-[62ch] text-[18px]">Anything serious is reported to the ethics committee within 24 hours, and a report on whether Purna had a part in it follows within 14 days. That’s what <Src id="icmr">India’s national guidelines</Src> ask for (2.6.1).</p>
            </div>
          </div>
        </Panel>

        <Section labelledBy="consent-h">
          <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <H2 id="consent-h">Nobody signs what they haven’t understood</H2>
              <div className="mt-8 flex max-w-[58ch] flex-col gap-5 text-[20px]">
                <p className="m-0">Many people with neglect don’t know they have it (<Src id="aware" />). So the information sheet is read aloud, with the family there. Before anyone signs, they’re asked to say in their own words what they’d do, what isn’t known, and how to stop. It’s in English, <a href="#hindi">Hindi</a> and <a href="#gujarati">Gujarati</a>; the last two are drafts, for a translator to check.</p>
                <p className="m-0">It says that nobody knows yet whether Purna helps, that their usual care won’t change, and that they can leave at any time without a reason. {BESIDE}</p>
                <p className="m-0">And it has a bright line down both sides. Some therapists draw one on a page, so that a reader who misses one side can find where each line of words begins. <a href="/guides/meals-pills-and-reading">Reading, when one side is missing</a></p>
              </div>
            </div>
            <SheetPicture />
          </div>
          <div className="mt-20 grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.75fr]">
            <div>
              <h3 className="display m-0 text-[clamp(32px,3.8vw,48px)] leading-[1.04]">A code, not a name</h3>
              <p className="m-0 mt-5 max-w-[40ch] text-[19px] text-muted-foreground">Purna’s server runs on Cloudflare, so coded results may be handled outside India. If the committee wants them to stay on the tablet, they can: then nothing is sent, and they leave it only as a file.</p>
            </div>
            <dl className="m-0">{DATA.map(([t, b]) => <div key={t} className="grid gap-x-10 gap-y-1 border-t-2 border-border py-5 last:border-b-2 md:grid-cols-[1fr_1.9fr]"><dt className="text-[21px] font-semibold">{t}</dt><dd className="m-0 text-[19px] text-muted-foreground">{b}</dd></div>)}</dl>
          </div>
        </Section>

        <Panel on="petal" id="brings" labelledBy="brings-h">
          <H2 id="brings-h">Who brings what</H2>
          <div className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">
            <div><h3 className={h3}>The clinic</h3><Lines items={CLINIC_BRINGS} /></div>
            <div><h3 className={h3}>Purna</h3><Lines items={PURNA_BRINGS} /><h3 className="m-0 mt-9 font-sans text-[20px] font-semibold tracking-normal">And, once a small grant is in</h3><Lines items={GRANT_BRINGS} /></div>
          </div>
          <h3 className={`${h3} mt-16`}>For {N.start} people, over about three months</h3>
          <dl className="m-0 mt-6 grid grid-cols-3 gap-x-6 md:gap-x-16">
            {([[LOAD.sessions, "sessions with the therapist"], [LOAD.calls, "phone calls"], [LOAD.tests, "rounds of tests"]] as const).map(([n, t]) => <div key={t} className="flex flex-col-reverse justify-end border-t-2 border-petal-line pt-5"><dt className="mt-1.5 text-[18px] leading-tight text-muted-foreground md:text-[20px]">{t}</dt><dd className="display m-0 text-[clamp(52px,6vw,84px)] leading-[.95]">{n}</dd></div>)}
          </dl>
          <p className="m-0 mt-8 max-w-[60ch] text-[19px] text-muted-foreground">Three of each person’s four checks are done at these visits, and each takes {N.checkMinutes} minutes at most.</p>
        </Panel>

        <Section labelledBy="steps-h">
          <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.75fr]">
            <div>
              <H2 id="steps-h">The steps, and how long each takes</H2>
              <p className="m-0 mt-7 max-w-[40ch] text-[19px] text-muted-foreground">The pilot is planned for 2027. There’s no date yet, because the first steps depend on a clinic and its committee.</p>
            </div>
            <ol className="m-0 list-none p-0">
              {STEPS.map((s, i) => (
                <li key={s.t} className="grid grid-cols-[52px_1fr] gap-x-5 border-t-2 border-border py-6 last:border-b-2">
                  <span aria-hidden="true" className={`display grid size-[52px] place-items-center rounded-full text-[25px] ${i ? "bg-surface text-foreground" : "bg-marigold text-[#2a1140]"}`}>{i + 1}</span>
                  <div className="grid gap-x-8 gap-y-1 self-center md:grid-cols-[1.7fr_1fr] md:items-baseline"><p className="m-0 text-[20px] leading-snug font-semibold">{s.t}</p><p className="m-0 text-[19px] text-muted-foreground">{s.long || "This is where it stands."}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        <Bigger />

        <Section labelledBy="ask-h">
          <H2 id="ask-h">What an ethics committee will ask</H2>
          <h3 id="open" className={`${h3} mt-14 scroll-mt-28`}>Not settled yet, and who settles it</h3>
          <Rows className="mt-6" caption="What isn’t settled yet" head={["What", "Who decides", "What we know so far"]} cols="lg:grid-cols-[1.05fr_0.85fr_1.7fr]" rows={OPEN} />
          <div className="mt-24 grid gap-x-16 gap-y-7 lg:grid-cols-[1fr_2.6fr]"><h3 className={h3}>Straight answers</h3><Questions list={ANSWERED} /></div>
        </Section>

        <Papers />

        <Panel on="petal" id="yes" labelledBy="yes-h">
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <H2 id="yes-h">How to say yes</H2>
              <Lede className="mt-6">The next step is twenty minutes, in person or by phone. You’d be saying yes to a conversation, not to a pilot.</Lede>
              <p className="m-0 mt-6 max-w-[50ch] text-[19px]">Tell us how many people with neglect you see, and what you’d want to find out. If something in the plan is wrong, tell us that instead. It helps just as much.</p>
              <p className="m-0 mt-6 max-w-[50ch] text-[19px]">Before we talk, you can <a href="/play">play a round</a>, open <a href="/doctor#demo">the example clinic</a>, and read <a href="/results">the test results</a>.</p>
            </div>
            <PilotForm />
          </div>
        </Panel>
      </div>
    </SiteFrame>
  );
}

const Lines = ({ items }: { items: string[] }) => <ul className="m-0 mt-5 list-none p-0 text-[20px] leading-[1.4]">{items.map((x) => <li key={x} className="border-t-2 border-petal-line py-3.5 last:border-b-2">{x}</li>)}</ul>;
