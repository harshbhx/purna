// What anyone can check about Purna: what it is and isn't, what could go wrong, where the data goes, how it's tested, what
// isn't solved, and what a hospital's IT team asks. In English. The words and numbers live in components/trust, where
// web-test/trust.test.tsx holds them to the code; the full texts stay in /docs.
import type { ReactNode } from "react";
import { H2, H3, Lede, PageHead, Panel, Plus, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { ANSWERS, checkedWords, EDITION } from "@/components/trust/answers";
import { CHECKS, UNSOLVED } from "@/components/trust/checks";
import { useOpenOnPaper } from "@/components/trust/paper";
import { Plan } from "@/components/trust/plan";
import { Register } from "@/components/trust/register";
import { ALL } from "@/components/trust/risks";
import { KEPT_SHORT } from "@/components/trust/rooms";
import { Say } from "@/components/trust/say";
import { Button } from "@/components/ui/button";
import { CONTACT, mailto, REPO } from "@/lib/facts";

const PDF = "/print/it-answers.pdf";
const COUNT = ["", "", "", "", "", "", "", "", "", "", "", "", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "twenty-one", "twenty-two"][ALL.length] ?? ALL.length;

/** The straight answers, a word or three each. */
const SHORT: { q: string; to: string; say: string; b: string }[] = [
  { q: "Is it a medical device?", to: "#what", say: "We say no.", b: "That’s how we read the rules: it’s a practice tool, and it doesn’t diagnose or treat anything. No regulator has ruled on it." },
  { q: "Has there been a pilot?", to: "/pilot", say: "Not yet.", b: "Tested so far with simulated players. The first pilot with people who have neglect is in preparation." },
  { q: "Could something go wrong?", to: "#risks", say: "Yes.", b: `We’ve written down ${COUNT} ways it could, what Purna does about each one, and who has to watch for it.` },
  { q: "Does a round leave the device by itself?", to: "#data", say: "No.", b: "Only when somebody presses Save. Then the family sees it, and a therapist they send a link to. If you let someone watch along, they see it live, and it isn’t kept." },
  { q: "Can the family delete everything?", to: "#kept", say: "Yes.", b: "With one button, and without asking us." },
  { q: "Has anyone from outside checked it?", to: "#unsolved", say: "Not yet.", b: "The code is open, so anyone can. Until somebody has, this page is only our word." },
];

const REGULATORS: { where: string; looks: string; page: ReactNode }[] = [
  {
    where: "India", looks: "What the maker says it’s for. Software with a medical purpose, such as diagnosing, monitoring or easing a disease or a disability, is a medical device. Software for general wellness, with no medical purpose, is left out.",
    page: <a href="https://www.cdsco.gov.in/opencms/export/sites/CDSCO_WEB/Pdf-documents/Guidance-document-on-Medical-Device-Software-under-MDR-2017.pdf">CDSCO, on software under the Medical Devices Rules, 2017</a>,
  },
  {
    where: "European Union", looks: "The purpose the maker gives it on the label, in the instructions and in the advertising. Software for life-style and well-being isn’t a medical device.",
    page: <><a href="https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32017R0745">Regulation 2017/745, recital 19 and Article 2</a>, and <a href="https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en">the guidance on software, <span className="whitespace-nowrap">MDCG 2019-11</span></a></>,
  },
  {
    where: "United States", looks: "Whether a low-risk product is meant only for general wellness. One that names a disease can be, but only where healthy living is widely accepted to help with it.",
    page: <a href="https://www.fda.gov/media/90652/download">FDA, policy for low risk devices, January 2026</a>,
  },
];
const BEFORE: string[] = [
  "Its purpose in writing: what it’s for, for whom, and what nobody may use it for.", "Studies with people who have neglect, approved by ethics committees and judged by independent tests.",
  "A risk file, a clinical evaluation and a quality system that stand up to the rules, such as [Article 10 in the EU](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32017R0745).", "The regulator’s decision, country by country, before one word on this site changes.",
];

/** Every answer begins with its short form, in bold: "Not yet." It stands beside the question, and the rest opens. */
const short = (a: string) => /^\*\*([^*]+)\*\*/.exec(a)![1].replace(/[,:.]?$/, ".");

const REPORT: { t: string; b: string; write: string; subject: string }[] = [
  { t: "Something felt unsafe", b: "Even if nothing happened. We read these before anything else.", write: "Write about safety", subject: "Safety" },
  { t: "You found a weakness", b: "A way to see or change what isn’t yours. Please don’t post it in public until it’s fixed.", write: "Write about security", subject: "Security" },
  { t: "It’s hard to use", b: "Because of how you see, hear, move or read. To us that’s a bug.", write: "Write about accessibility", subject: "Accessibility" },
];

export function Trust() {
  useOpenOnPaper();
  return (
    <SiteFrame english plain>
      <PageHead h="Check for yourself." lede="What Purna is, what could go wrong, where the data goes and what isn’t solved yet. The code is open, so nobody has to take our word for it." className="max-w-none">
        <Button asChild size="xl" className="no-print"><a href={PDF} download>Answers for your IT team</a></Button>
        <Button asChild size="xl" variant="outline" className="no-print"><a href="#report">Report a problem</a></Button>
      </PageHead>
      <section aria-label="The short answers" className="wrap pb-20 md:pb-28">
        <dl className="m-0 border-b-2 border-border">
          {SHORT.map((x) => (
            <div key={x.q} className="grid gap-x-10 gap-y-1 border-t-2 border-border py-6 md:py-7 lg:grid-cols-[minmax(0,1.05fr)_290px_minmax(0,1.35fr)] lg:items-center print:grid-cols-[minmax(0,1fr)_200px_minmax(0,1.35fr)] print:items-center print:py-3">
              <dt className="text-[21px] leading-snug font-semibold text-balance md:text-[23px]"><a href={x.to}>{x.q}</a></dt>
              <dd className="display m-0 text-[clamp(46px,5vw,68px)]">{x.say}</dd>
              <dd className="m-0 max-w-[52ch] text-[19px] leading-[1.5] text-muted-foreground">{x.b}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-6 text-[17px] text-muted-foreground">Checked against the code on {checkedWords}.</p>
      </section>

      <Panel on="petal" id="what" labelledBy="what-h">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1.12fr_1fr]">
          <div>
            <H2 id="what-h">What Purna is, and what it isn’t</H2>
            <div className="mt-7 flex max-w-[54ch] flex-col gap-5 text-[20px]">
              <p className="m-0"><b className="font-semibold">It’s practice.</b> Someone looks for the whole things on a table and leaves the broken ones. A bell rings when they’re stuck, and the search is kept for their family and their therapist.</p>
              <p className="m-0"><b className="font-semibold">As we read the rules, it isn’t a medical device, and it makes no medical claim.</b> It doesn’t diagnose, treat or rule out anything, and nobody knows yet whether it helps in daily life. No regulator anywhere has assessed or cleared it.</p>
            </div>
          </div>
          <div className="self-start rounded-3xl bg-card p-6 text-foreground md:rounded-[36px] md:p-9">
            <H3>Before we ever said that it assesses or treats anything</H3>
            <ol className="m-0 mt-6 flex list-none flex-col gap-4 p-0 text-[18px] leading-[1.5]">
              {BEFORE.map((x, i) => <li key={x} className="flex items-start gap-4"><span aria-hidden="true" className="display grid size-9 shrink-0 place-items-center rounded-full bg-marigold text-[18px] text-[#2a1140]">{i + 1}</span><span className="pt-1"><Say>{x}</Say></span></li>)}
            </ol>
            <p className="m-0 mt-6 text-[18px] text-muted-foreground">None of these is in place. The first pilot, now in preparation, asks one thing only: can people use Purna safely and comfortably?</p>
          </div>
        </div>
        <H3 big className="mt-14 max-w-none md:mt-16">How three regulators look at software like this</H3>
        <div className="reading mt-8 !max-w-none">
          <table>
            <thead><tr><th scope="col" className="w-[17%]">Where</th><th scope="col">What they look at</th><th scope="col" className="w-[31%]">Their own page</th></tr></thead>
            <tbody>{REGULATORS.map((r) => <tr key={r.where}><th scope="row">{r.where}</th><td data-h="What they look at">{r.looks}</td><td data-h="Their own page">{r.page}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="m-0 mt-8 max-w-[72ch] text-[19px]">All three begin with what the maker says. So we say practice, and hold to it on every page. But Purna does name a condition, and it shows results to a therapist. Whether that makes it a medical device somewhere is for the regulator there to say. This is how we read their pages, and it isn’t legal advice.</p>
      </Panel>

      <Section id="risks" labelledBy="risks-h" className="scroll-mt-24">
        <H2 id="risks-h">What could go wrong</H2>
        <Lede className="mt-6 max-w-[62ch]">Each one says what’s left once Purna has done its part, and who has to watch for it. Open it to see how it could happen, and what we do.</Lede>
        <Register />
        <div className="mt-12 grid gap-x-14 gap-y-5 text-[18px] text-muted-foreground md:grid-cols-2">
          <p className="m-0 max-w-[58ch]"><b className="font-semibold text-foreground">How likely are they?</b> We don’t say. Purna has been tested with simulated players, so any number would be a guess. The first pilot, now in preparation, would bring the first real ones.</p>
          <p className="m-0 max-w-[58ch]"><b className="font-semibold text-foreground">Who wrote this list?</b> We did, thinking the way <a href="https://www.iso.org/standard/72704.html">ISO 14971</a> does: name the harm, act on it, say what’s left. We don’t claim to meet that standard, and no clinician has reviewed the list yet. <a href={`${REPO}/blob/main/docs/16-RISKS.md`}>The full register</a> says where in the code each answer is.</p>
        </div>
      </Section>

      <Panel on="night" id="data" labelledBy="data-h">
        <H2 id="data-h">Where the data goes</H2>
        <Lede className="mt-6 mb-10 max-w-[58ch]">Think of four rooms. Pick something, and the lights go on wherever it can be seen. Where it stays dark, it never goes.</Lede>
        <Plan />
        <div className="mt-14 grid gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.35fr]">
          <p className="display m-0 text-[clamp(30px,3.2vw,44px)] leading-[1.06] text-balance">There are no other doors.</p>
          <div className="flex max-w-[60ch] flex-col gap-4 text-[19px] text-night-muted">
            <p className="m-0">No advertisers, no analytics, and no scripts, fonts or pictures from anyone else’s site. Nothing is sold, and nothing trains a model.</p>
            <p className="m-0"><b className="font-semibold text-white">Harsh has a door too,</b> because somebody has to look after the place. It’s opened only to mend a fault, or to answer you.</p>
          </div>
        </div>
      </Panel>

      <Section id="kept" labelledBy="kept-h" className="scroll-mt-24">
        <H2 id="kept-h">What’s kept, and until when</H2>
        <dl id="kept-list" className="m-0 mt-10 border-b-2 border-border md:mt-12">
          {KEPT_SHORT.map((k) => (
            <div key={k.until} className="grid gap-x-16 gap-y-2 border-t-2 border-border py-6 md:py-7 lg:grid-cols-[1fr_1.6fr]">
              <dt className="display text-[clamp(24px,2.3vw,31px)] leading-[1.12] text-balance">{k.until}</dt>
              <dd className="m-0 max-w-[62ch] text-[19px] leading-[1.5]">{k.what}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-6 text-[19px]"><a href="/docs/privacy#how-long-we-keep-it">Every line of it, on the privacy page</a></p>
        <div className="mt-14 grid gap-x-16 gap-y-5 lg:grid-cols-[1fr_1.6fr]">
          <H3 big className="max-w-[16ch]">When somebody presses “Delete everything”</H3>
          <div className="flex max-w-[62ch] flex-col gap-4 text-[19px]">
            <p className="m-0">Every round, note, link and name leaves the database at once, and the key opens nothing from then on.</p>
            <p className="m-0">One thing we can’t hurry. Cloudflare <a href="https://developers.cloudflare.com/d1/reference/time-travel/">keeps the database’s own history</a>, so that all of it can be put back to an earlier minute after an accident. It’s always on, and what was deleted stays in it until it runs out, after 30 days at most.</p>
          </div>
        </div>
      </Section>

      <Panel id="checks" labelledBy="checks-h">
        <H2 id="checks-h">How it’s built and checked</H2>
        <Lede className="mt-6 max-w-[60ch]">The code is open, and so are its tests. This is what runs by itself, taken from the files that run it.</Lede>
        <dl className="m-0 mt-12 flex flex-col">
          {CHECKS.map((c) => (
            <div key={c.when} className="grid gap-x-14 gap-y-7 border-t-2 border-border py-9 lg:grid-cols-[1fr_1.75fr]">
              <dt><span className="display block max-w-[16ch] text-[clamp(27px,2.6vw,36px)] leading-[1.1] text-balance">{c.when}</span><span className="mt-3 block max-w-[40ch] text-[18px] text-muted-foreground">{c.b}</span></dt>
              <dd className="m-0"><ul className="m-0 grid list-none gap-x-12 gap-y-7 p-0 md:grid-cols-2">{c.list.map((x) => <li key={x.t}><p className="m-0 text-[20px] font-semibold">{x.t}</p><p className="m-0 mt-1.5 max-w-[42ch] text-[18px] leading-[1.5] text-muted-foreground"><Say>{x.b}</Say></p></li>)}</ul></dd>
            </div>
          ))}
        </dl>
        <p className="m-0 mt-2 flex flex-wrap gap-x-8 gap-y-2 text-[19px]"><a href={`${REPO}/blob/main/.github/workflows/ci.yml`}>The checks before a change</a><a href={`${REPO}/blob/main/.github/workflows/live.yml`}>The checks on the live site</a><a href="/docs/architecture">How Purna is built</a></p>
      </Panel>

      <Panel on="marigold" id="unsolved" labelledBy="unsolved-h">
        <H2 id="unsolved-h">What isn’t solved yet</H2>
        <ol className="m-0 mt-12 grid list-none gap-x-14 gap-y-12 p-0 md:grid-cols-2">
          {UNSOLVED.map((x) => <li key={x.t} className="border-t-[3px] border-[#2a1140] pt-6"><H3 big className="max-w-[15ch]">{x.t}</H3><p className="m-0 mt-4 max-w-[40ch] text-[19px] leading-[1.5]"><Say>{x.b}</Say></p></li>)}
        </ol>
        <p className="m-0 mt-12 text-[19px]"><a href="/docs/security">Security, in full</a></p>
      </Panel>

      <Section id="it" labelledBy="it-h" className="scroll-mt-24">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.5fr)]">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <H2 id="it-h">What your IT team will ask</H2>
            <p className="m-0 mt-6 max-w-[36ch] text-[19px] text-balance text-muted-foreground">Where the honest answer is no, it says no. Open one for the rest of it.</p>
            <Button asChild size="lg" className="no-print mt-8"><a href={PDF} download>Take them as a PDF</a></Button>
            <p className="m-0 mt-4 max-w-[32ch] text-[17px] text-muted-foreground">Three pages for your file, with the list of what’s kept. This is edition {EDITION}, {checkedWords}: if yours says something else, there’s a newer one.</p>
          </div>
          <div className="flex flex-col gap-11 md:gap-14">
            {ANSWERS.map((g) => (
              <section key={g.h} aria-label={g.h}>
                <H3 className="mb-4">{g.h}</H3>
                <ul className="m-0 list-none border-b-2 border-border p-0">
                  {g.list.map((x) => (
                    <li key={x.q} className="border-t-2 border-border">
                      <details className="group">
                        <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_36px] items-center gap-x-6 gap-y-1 py-4 text-[18px] leading-[1.4] outline-none focus-visible:outline-3 focus-visible:outline-ring md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_36px] md:gap-x-8 [&::-webkit-details-marker]:hidden">
                          <span className="font-semibold">{x.q}</span><span className="max-md:col-start-1 max-md:row-start-2">{short(x.a)}</span><Plus className="max-md:col-start-2 max-md:row-span-2 max-md:row-start-1" />
                        </summary>
                        <p className="m-0 max-w-[64ch] pt-1 pb-7 text-[18px] leading-[1.5] text-pretty text-muted-foreground"><Say>{x.a}</Say></p>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </Section>

      <Panel on="petal" id="report" labelledBy="report-h">
        <H2 id="report-h">Something wrong? Tell us.</H2>
        <Lede className="mt-6">Harsh reads every message, and you’ll have an answer within three days. If somebody’s health is at stake, call your local emergency number or their doctor first.</Lede>
        <ul className="m-0 mt-12 grid list-none gap-x-12 gap-y-10 p-0 md:grid-cols-3">
          {REPORT.map((r) => <li key={r.t} className="flex flex-col items-start"><H3>{r.t}</H3><p className="m-0 mt-2.5 mb-6 max-w-[36ch] text-[18px] text-muted-foreground">{r.b}</p><Button asChild size="lg" className="no-print mt-auto"><a href={mailto(r.subject)}>{r.write}</a></Button></li>)}
        </ul>
        <p className="m-0 mt-12 max-w-[70ch] text-[18px] text-muted-foreground">Your mail app opens, with <a href={`mailto:${CONTACT}`}>{CONTACT}</a> filled in. <a href="/docs/report">What helps us most</a> is a few lines on what happened. Programs that look for it will find <a href="/.well-known/security.txt">security.txt</a> in its usual place.</p>
      </Panel>
    </SiteFrame>
  );
}
