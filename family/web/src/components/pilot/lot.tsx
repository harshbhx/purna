// The one thing worth adding: a start drawn by lot, which gives this pilot a first hint about daily life for the price of some
// phone calls. Drawn as three lines, one for each third of the people. The protocol lists what else could be added.
import { Phone as Call } from "lucide-react";
import { H2, Section } from "@/components/site/parts";
import { Src } from "./parts";
import { CHOICES, LOT_CALLS, LOT_SHOWS, N, WAITS } from "./plan";

const lot = CHOICES[0], third = N.start / WAITS.length, WORD = ["", "one week", "two weeks", "three weeks"], HOME = N.weeks - 2;
const Dot = () => <i className="z-1 -mx-[9px] size-[18px] shrink-0 rounded-full bg-foreground" />;
const Week = ({ home }: { home?: boolean }) => <span className={`grid h-12 flex-1 place-items-center ${home ? "bg-marigold text-[#2a1140] [print-color-adjust:exact]" : "border-y-2 border-border bg-background text-muted-foreground"}`}><Call className="size-[18px]" /></span>;

/** Three lines: a visit, the weeks of waiting, a visit, two weeks of practice, a visit. A phone stands for the call in each week. */
const Lines = () => (
  <figure className="m-0">
    <div role="img" aria-label={`Three groups of ${third} people. After the first visit they wait ${WAITS.map((w) => WORD[w]).join(", ")}, with a phone call every week. Then a second visit, ${HOME} weeks of practice at home with a call every week, and the last visit.`} className="flex flex-col gap-4">
      {WAITS.map((w) => (
        <div key={w} className="flex items-center gap-4 max-sm:flex-col max-sm:items-start max-sm:gap-2">
          <span className="w-24 shrink-0 text-[17px] text-muted-foreground max-sm:w-auto">{WORD[w].charAt(0).toUpperCase() + WORD[w].slice(1)}</span>
          <span className="flex w-full items-center px-[9px]">
            <Dot />{Array.from({ length: w }, (_, i) => <Week key={i} />)}<Dot />{Array.from({ length: HOME }, (_, i) => <Week key={i} home />)}<Dot />
            {Array.from({ length: Math.max(...WAITS) - w }, (_, i) => <span key={i} className="flex-1" />)}
          </span>
        </div>
      ))}
    </div>
    <figcaption className="mt-5 max-w-[60ch] text-[17px] text-muted-foreground">Dots are visits, and nobody has more of them than before. White weeks are waiting, with usual care. Marigold weeks are practice at home. A phone is a call.</figcaption>
  </figure>
);

export const Lot = () => (
  <Section id="add" labelledBy="add-h">
    <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <H2 id="add-h">One thing worth adding</H2>
        <div className="mt-7 flex max-w-[56ch] flex-col gap-4 text-[19px]">
          <p className="m-0 text-[21px] font-semibold">{lot.t}.</p>
          <p className="m-0">{lot.gives} {lot.how}</p>
          <p className="m-0"><b className="font-semibold">Its price:</b> {lot.costs}</p>
        </div>
      </div>
      <Lines />
    </div>
    <p className="m-0 mt-10 max-w-[78ch] text-[18px] text-muted-foreground">It’s a hint and not a proof. Say something goes wrong on six days in ten. If practice brought that to three at once, {LOT_SHOWS.atOnce} of 100 such pilots would show it. If it came slowly over the two weeks, only {LOT_SHOWS.slowly} would. That’s from our own simulation, with a known method (<Src id="lot" />). With the lot, {N.start} people mean {N.start * N.calls + LOT_CALLS} calls in all. <a href="/print/pilot-plan.pdf">The protocol</a> says how it’s done, and what else you could add.</p>
  </Section>
);
