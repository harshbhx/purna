// Purna, for partners and funders: the one link to send to a clinic, a grant, a university or a company. From fast to slow:
// what it is, and a table to try; how big the problem is; what there is today; what's real and can be opened; who shaped it;
// what comes next; what we're looking for; everything to take away; and one way to write. In English.
import type { ReactNode } from "react";
import { Asked } from "@/components/partners/asked";
import { Asks } from "@/components/partners/asks";
import { OpenIt } from "@/components/partners/open-it";
import { Problem } from "@/components/partners/problem";
import { ONE_PAGE, Shelf } from "@/components/partners/shelf";
import { Stands } from "@/components/partners/stands";
import { TodayTable } from "@/components/partners/today-table";
import { TwoSearches } from "@/components/partners/two-searches";
import { Write } from "@/components/partners/write";
import { H2, Lede, Panel, Questions, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";

const ASKED: { q: string; a: ReactNode }[] = [
  { q: "Does it work?", a: <>The software does. Whether practice with Purna helps anyone in daily life, nobody knows yet. <a href="/pilot">The pilot</a> is the first step to finding out, and <a href="/science">the science page</a> says what others have learned so far.</> },
  { q: "Is it a medical device?", a: <>Not as we read the rules. It’s a practice tool, and it doesn’t diagnose or treat anything. No regulator has ruled on it. <a href="/trust">The trust page</a> goes into it.</> },
  { q: "Is there a company behind it?", a: "Not yet. Purna is made and run by one person: Harsh Bhanushali, an engineering student in Vadodara, India. He isn’t a clinician, which is why he keeps asking the people who are." },
  { q: "What happens if Harsh stops?", a: "The code is open, under the MIT licence. Anyone may carry on with it." },
  { q: "Who can see people’s results?", a: <>The family, and whoever they send a link to. Nothing is kept until someone presses Save, and one button deletes it all. In a pilot, people would be known by a code, and the list of names would stay in the clinic.</> },
  { q: "What would make you stop?", a: <>The draft plan says it before anyone starts: if Purna does someone serious harm, if too few people finish, if several feel unwell, if families find it hard to use, or if the therapists wouldn’t use it again. Then we change it or stop, and publish that. <a href="/pilot">The limits are in the plan</a>.</> },
];

export function Partners() {
  return (
    <SiteFrame english plain>
      <section aria-labelledby="page-h" className="wrap grid items-start gap-x-14 gap-y-14 pt-10 pb-16 md:pt-14 md:pb-24 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="lg:pt-4">
          <h1 id="page-h" className="display m-0 text-[clamp(46px,5.7vw,82px)] text-balance"><span className="block">Purna is built.</span> <span className="block">Help us find out if it helps.</span></h1>
          <Lede className="mt-7">It’s free home practice for people who stop noticing one side of the world after a stroke. It works today, on any phone, tablet or laptop. Now it needs <a href="#asks">a clinic, a small grant, and people who know more than we do</a>.</Lede>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button asChild size="xl"><a href="/play">Start a round</a></Button>
            <Button asChild size="xl" variant="outline"><a href={ONE_PAGE}>All of it on one page</a></Button>
          </div>
          <p className="m-0 mt-7 text-[17px] text-muted-foreground">A practice tool, not a medical device. First pilot in preparation.</p>
        </div>
        <TwoSearches />
      </section>
      <Panel on="petal" labelledBy="problem-h"><Problem /></Panel>
      <Section labelledBy="today-h"><TodayTable /></Section>
      <Panel id="real" labelledBy="real-h"><OpenIt /></Panel>
      <Panel on="night" id="asked" labelledBy="asked-h"><Asked /></Panel>
      <Section id="next" labelledBy="stands-h"><Stands /></Section>
      <Panel on="petal" id="asks" labelledBy="asks-h"><Asks /></Panel>
      <div className="overflow-x-clip"><Section id="files" labelledBy="shelf-h"><Shelf /></Section></div>
      <Panel labelledBy="ask-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.6fr]"><H2 id="ask-h">Before you ask</H2><Questions list={ASKED} /></div>
      </Panel>
      <Panel on="marigold" id="write" labelledBy="write-h" className="mb-3 md:mb-4"><Write /></Panel>
    </SiteFrame>
  );
}
