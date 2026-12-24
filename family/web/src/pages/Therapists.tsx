// For therapists, in English only: what they see, what they set, how it fits a week, and the pilot we're asking for.
import { Device } from "@/components/site/device";
import { H2, Lede, PageHead, Panel, Questions, Section, Ticks } from "@/components/site/parts";
import { PilotForm } from "@/components/site/pilot-form";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";

const SEE = [
  { t: "The search itself", b: "Every find in order, played back on the table: where they started, how they moved, where they went back." },
  { t: "Two kinds of neglect, kept apart", b: "Some things are broken on their left, some on their right. So missing the left of the table and missing the left of each thing are counted separately, as in the Ota and Apples tests." },
  { t: "What the bell changed", b: "What they found before the first hint and what they only found after one. If someone starts waiting for the bell, you’ll see it." },
  { t: "One number you know", b: "The Centre of Cancellation: how far the finds lean to one side, for every round and over time. Every table is different, so it isn’t always zero when everything is found." },
  { t: "Change you can trust", b: "Every day is set against every later one, among rounds played the same way. The page only says more or less when chance would rarely do that." },
  { t: "What happens at home", b: "Minutes at the table, day by day. And what the family noticed: food left on one side, a missed sleeve, a bumped door." },
];
const WEEK = [
  { t: "In your session", b: <>Open <a href="/doctor">your list</a> and press Start with someone new. Play the first round together. The family scans one code, and has the page on their phone.</> },
  { t: "At home", b: <>They press Start: about ten minutes, most days. No study has compared amounts, so you decide what suits. No screen today? <a href="/paper">Print a sheet</a>.</> },
  { t: "Between two people", b: "Your list puts first whoever has a reason: a dizzy round, days without one, or suddenly missing more. When you’ve written to them, it says so." },
  { t: "At the next visit", b: "One sentence on what has changed, the minutes, every search, and one page for their doctor. Then set the next round." },
];
const ASKED = [
  { q: "Who is it for?", a: "Adults with left or right spatial neglect after a stroke who can sit safely, understand “find the whole ones” after a short demonstration, and point or tap with one hand. With severe neglect, start with you in the room." },
  { q: "Who should not use it?", a: <>Anyone who is medically unstable or can’t sit safely, and anyone with photosensitive epilepsy until their doctor agrees. Nothing in Purna flashes. The <a href="/docs/safety">safety guide</a> has the full list.</> },
  { q: "Is it a test for neglect?", a: "No. It isn’t validated, it has no norms and no cut-off, and it can’t tell neglect from a visual field cut. Use your own assessment, and use Purna to see what happens between assessments." },
  { q: "Does it work?", a: <>Nobody knows yet whether it helps in daily life. That’s still very uncertain even for the treatments tried so far. Purna has been tested so far only with simulated players. <a href="/pilot">The first pilot</a> with people who have neglect is in preparation, to see whether Purna is safe and comfortable at home. The <a href="/science">science page</a> says what is known and what isn’t.</> },
  { q: "What do I need?", a: <>A browser. Start with the person in your room, or open the link a family sends you. There’s no account and nothing to install. <a href="/doctor">Your list</a> is kept in your own browser. Links stop by themselves, and the family can stop one at any time.</> },
  { q: "What can I give the family?", a: <>Three things to print. <a href="/logos/paper/purna-leaflet-to-fold.pdf">The leaflet</a> says what neglect is, what helps today and when to call for help, on one sheet to fold. No clinician has reviewed it yet, so please read it first. <a href="/print/fridge-card.pdf">The fridge card</a> has what helps on one page, and <a href="/paper">a practice sheet</a> is for days without a screen.</> },
  { q: "What does it cost?", a: "Nothing is for sale today. Families never pay. The plan is that clinics pay by the month, after the pilot. It isn’t settled yet." },
  { q: "What does Purna store?", a: <>The rounds, a name the family chose (it can be “Dad”), and your notes. No faces, no photos, no location. Everything can be deleted with one button. <a href="/docs/privacy">Privacy, in full</a>.</> },
];

export function Therapists() {
  const { t } = useSite();
  return (
    <SiteFrame at="therapists" english plain>
      <PageHead h="See how they search when you’re not there." lede="Purna is home practice for spatial neglect. The person finds the whole lamps among broken ones, on both sides of a table. You get every search, step by step, on one page.">
        <Button asChild size="xl"><a href="/doctor#demo">Open the example</a></Button>
        <Button asChild size="xl" variant="outline"><a href="/play">Try a round yourself</a></Button>
        <p className="m-0 basis-full text-[18px]">Somebody with you now, or back again? <a href="/doctor">Open your list</a></p>
      </PageHead>
      <Panel on="night" inner="!pb-0 md:!pt-20">
        <Device kind="laptop" src="therapist" alt={t.show.therapist.alt} eager className="mx-auto max-w-[1080px]" />
      </Panel>
      <Section labelledBy="see-h">
        <H2 id="see-h">What you see</H2>
        <dl className="m-0 mt-12 grid gap-x-14 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
          {SEE.map((x) => <div key={x.t}><dt className="display text-[27px] leading-[1.12]">{x.t}</dt><dd className="m-0 mt-2.5 max-w-[42ch] text-[18px] text-muted-foreground">{x.b}</dd></div>)}
        </dl>
      </Section>
      <Panel on="night" labelledBy="along-h">
        <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.12fr]">
          <div>
            <H2 id="along-h">Or watch it as it happens</H2>
            <Lede className="mt-6">Beside them, or on a call from anywhere. They read you six letters, and you see the table on your own phone: bright where they look, dark where they haven’t looked yet. When they wear a headset, it shows you what you can’t see from outside.</Lede>
            <Ticks className="mt-7" items={["You can pause the round", "They always see that somebody is watching", "Nothing of it is kept"]} />
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"><Button asChild size="xl" variant="flame"><a href="/along">Type the letters</a></Button><a className="text-[19px]" href="/docs/therapists#watching-a-round-as-it-happens">How it works</a></div>
          </div>
          <img src="/media/along/table.webp" width={1400} height={1091} loading="lazy" alt="An example round from above. The right half of the table is bright and three clay lamps are lit there. The left half is dark, with dashed rings round the whole lamps still to find. At the near edge, a head from above, turned to the right." className="h-auto w-full" />
        </div>
      </Panel>
      <Panel labelledBy="week-h">
        <H2 id="week-h">How it fits a week</H2>
        <ol className="m-0 mt-12 grid list-none gap-x-10 gap-y-11 p-0 md:grid-cols-2 lg:grid-cols-4">
          {WEEK.map((x, i) => (
            <li key={x.t}>
              <span aria-hidden="true" className="display grid size-12 place-items-center rounded-full bg-marigold text-[24px] text-[#2a1140]">{i + 1}</span>
              <h3 className="display m-0 mt-5 text-[25px]">{x.t}</h3>
              <p className="m-0 mt-2 max-w-[34ch] text-[18px] text-muted-foreground">{x.b}</p>
            </li>
          ))}
        </ol>
      </Panel>
      <Section labelledBy="ask-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.6fr]">
          <div><H2 id="ask-h">What therapists ask us</H2><p className="m-0 mt-6 text-[19px]"><a href="/docs/clinicians">The five-minute briefing</a></p><p className="m-0 mt-2 text-[19px]"><a href="/docs/therapists">Guide for therapists</a></p></div>
          <Questions list={ASKED} />
        </div>
      </Section>
      <Panel on="petal" id="pilot" labelledBy="pilot-h">
        <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <H2 id="pilot-h">Run the first pilot with us</H2>
            <Lede className="mt-6">Purna has been tested so far only with simulated players. The first pilot with people who have neglect is in preparation. It needs one clinic to lead it, and a yes from that clinic’s ethics committee. It asks whether people can use Purna safely and comfortably at home, not whether it treats anything.</Lede>
            <p className="m-0 mt-5 text-[19px]"><a href="/pilot">Read the whole plan</a></p>
            <h3 className="display m-0 mt-10 mb-5 text-[26px]">What we’d bring</h3>
            <Ticks items={["The software, free, set up for your protocol", "Every number as a file you can analyse yourself", "Changes you ask for before you start", "Technical help from Harsh, who built it"]} />
          </div>
          <PilotForm />
        </div>
      </Panel>
    </SiteFrame>
  );
}
