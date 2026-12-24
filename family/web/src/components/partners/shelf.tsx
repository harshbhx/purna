// Everything in one place: Purna on one page, lying on the table to be picked up, and every other file and page, grouped by
// what the reader came for.
import { Cut } from "@/components/site/cut";
import { H2 } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { FACTS, REPO } from "@/lib/facts";

export const ONE_PAGE = "/print/purna-one-page.pdf";
export interface Thing { name: string; note: string; href: string; /** A file to keep, not a page to read. */ save?: boolean }
export const SHELF: { why: string; things: Thing[] }[] = [
  { why: "To pass on", things: [
    { name: "Purna on one page", note: "PDF, one sheet of A4", href: ONE_PAGE },
    { name: "The film", note: "Three minutes, on YouTube", href: FACTS.video },
    { name: "Purna in fifty words, or a hundred", note: "To copy", href: "/brand#facts" },
  ] },
  { why: "To plan a pilot", things: [
    { name: "The first pilot", note: "Who, how long, what’s measured, what stops it", href: "/pilot" },
    { name: "One page for the doctor", note: "PDF: the hours, the cost and what could go wrong", href: "/print/pilot-for-the-doctor.pdf" },
    { name: "The protocol", note: "PDF, six pages, a draft to change", href: "/print/pilot-plan.pdf" },
    { name: "One page for a student and a guide", note: "PDF, for a master’s dissertation", href: "/print/pilot-dissertation.pdf" },
    { name: "All its papers in Word", note: "The protocol, the information sheet, the consent form and more", href: "/print/pilot-papers.docx", save: true },
    { name: "Briefing for clinicians", note: "Five minutes to read", href: "/docs/clinicians" },
  ] },
  { why: "To check the evidence", things: [
    { name: "Test results", note: "From simulated players, and how often it’s wrong", href: "/results" },
    { name: "Every simulated round", note: "CSV, to work with yourself", href: "/data/purna-simulated-rounds.csv", save: true },
    { name: "The science", note: "What’s known, and what nobody knows yet", href: "/science" },
    { name: "Every source we read", note: "And what we took from it", href: "/docs/research" },
  ] },
  { why: "To check safety and data", things: [
    { name: "Trust", note: "Risks, privacy, security, and what isn’t solved", href: "/trust" },
    { name: "Answers for your IT team", note: "PDF, three pages", href: "/print/it-answers.pdf" },
    { name: "Safety", note: "What families read before the first round", href: "/docs/safety" },
    { name: "Privacy", note: "What’s kept, for how long, and how it’s deleted", href: "/docs/privacy" },
  ] },
  { why: "To see it work", things: [
    { name: "A round", note: "A couple of minutes, on any device", href: "/play" },
    { name: "The example clinic", note: "Four people, all simulated", href: "/doctor#demo" },
    { name: "The example family", note: "What they get after each round", href: "/family#example" },
  ] },
  { why: "To write about it, or build on it", things: [
    { name: "The brand kit", note: "ZIP, logos and icons", href: "/logos/purna-brand.zip", save: true },
    { name: "Pictures, colours and facts", note: "Free to use with an article", href: "/brand" },
    { name: "The code", note: "On GitHub, MIT licence", href: REPO },
  ] },
];

export function Shelf() {
  return (
    <>
      <div className="grid items-center gap-x-16 gap-y-12 lg:grid-cols-[1.12fr_1fr]">
        <div className="pointer-events-none relative mx-auto w-full max-w-[600px] px-[9%] pt-[6%] pb-[9%] lg:order-2">
          <a href={ONE_PAGE} aria-label="Open Purna on one page, a PDF" className="pointer-events-auto block rounded-[3px] shadow-[0_1px_2px_rgb(42_17_64/0.18),14px_22px_44px_-12px_rgb(42_17_64/0.42)] [rotate:-2.2deg] focus-visible:outline-3 focus-visible:outline-offset-6 focus-visible:outline-ring">
            <picture>
              <source type="image/avif" srcSet="/print/purna-one-page.avif" />
              <img src="/print/purna-one-page.webp" alt="The sheet: what Purna is, the problem in numbers, how a round goes, what works today, who shaped it, where it stands and what it needs." width={1240} height={1754} loading="lazy" decoding="async" className="block h-auto w-full rounded-[3px]" />
            </picture>
          </a>
          <Cut name="mug" sizes="180px" className="pointer-events-none !absolute top-[-3%] right-[-3%] w-[31%]" />
          <Cut name="glasses" sizes="260px" className="pointer-events-none !absolute bottom-[1%] left-[1%] w-[44%] [rotate:14deg]" />
        </div>
        <div>
          <H2 id="shelf-h">Everything in one place</H2>
          <p className="m-0 mt-7 max-w-[44ch] text-[20px] leading-[1.5] text-muted-foreground md:text-[22px]">Start with the sheet: all of this on one page of A4, to forward or to print. It works in grey.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild size="xl"><a href={ONE_PAGE} download>Download the sheet</a></Button>
            <Button asChild size="xl" variant="outline"><a href={FACTS.video}>Watch the film</a></Button>
          </div>
        </div>
      </div>
      <div className="mt-16 grid gap-x-14 gap-y-12 sm:grid-cols-2 md:mt-20 lg:grid-cols-3">
        {SHELF.map((g) => (
          <section key={g.why}>
            <h3 className="display m-0 text-[25px] leading-[1.15]">{g.why}</h3>
            <ul className="m-0 mt-4 list-none p-0">
              {g.things.map((x) => (
                <li key={x.name} className="border-t-2 border-border py-3 text-[18.5px] md:py-3.5 leading-snug">
                  <a href={x.href} className="font-semibold" {...(x.save ? { download: true } : {})}>{x.name}</a>
                  <span className="mt-1 block text-[17px] text-pretty text-muted-foreground">{x.note}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
