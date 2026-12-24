// The papers to print, by who needs them, as one table: a name, what it's for, and a link for each language it comes in. The
// pictures are of the PDFs themselves (scripts/papers/pilot).
import type { ReactNode } from "react";
import { H2, Lede, Panel, Still } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Name, Rows, Src } from "./parts";
import { LANGS, PAPERS, SHELVES, SIDE_BY_SIDE, UNCHECKED, type PaperOnPage } from "./plan";
import "./letters-gu.css";

type Lang = (typeof LANGS)[number]["id"];
export const pdf = (file: string, lang: Lang = "en") => `/print/${file}${lang === "en" ? "" : `-${lang}`}.pdf`;
const word = (lang: Lang) => `/print/pilot-papers${lang === "en" ? "" : `-${lang}`}.docx`;
const COUNT = ["no", "one", "two", "three", "four", "five", "six"], held = PAPERS.filter((p) => p.own).length;

const sheet = "rounded-[8px] ring-1 ring-border print:shadow-none shadow-[0_26px_60px_-30px_rgb(23_10_38/0.6)]";
/** The first page of the information sheet, beside the words about it. */
export const SheetPicture = () => (
  <a href={pdf("pilot-information-sheet")} className="mx-auto block w-full max-w-[430px] rounded-[10px] outline-none focus-visible:outline-3 focus-visible:outline-offset-8 focus-visible:outline-ring">
    <Still src="papers/pilot-information-sheet" alt="The first page of the information sheet: large print between two bright lines, one down each side." width={860} height={1216} className={sheet} />
  </a>
);

/** One link for each language, each a line of its own to press. */
const Links = ({ p }: { p: PaperOnPage }) => (
  <span className="flex flex-wrap gap-x-7">
    {(p.own ? LANGS : LANGS.slice(0, 1)).map((l) => <a key={l.id} href={pdf(p.file, l.id)} className="inline-flex min-h-12 items-center text-[18px] font-semibold"><span className="sr-only">{p.t}{p.own && l.id !== "en" ? `, in ${l.english}` : ""}: </span><bdi lang={l.id}>{p.own ? l.name : `Print ${COUNT[p.pages]} ${p.pages > 1 ? "pages" : "page"}`}</bdi></a>)}
  </span>
);
const row = (p: PaperOnPage): { key: string; cells: ReactNode[] } => ({ key: p.file, cells: [<Name key="n" t={p.t} />, p.b, <Links key="l" p={p} />] });

export const Papers = () => (
  <Panel id="papers" labelledBy="papers-h">
    <div className="grid items-end gap-x-16 gap-y-12 lg:grid-cols-[1.2fr_1fr]">
      <div>
        <H2 id="papers-h">The papers, ready to change</H2>
        <Lede className="mt-6 text-pretty">Drafts for the lead doctor, with blanks for what only your clinic knows. Each prints on A4, in colour or grey, and all of them open in Word.</Lede>
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 print:hidden">
          <Button asChild size="xl"><a href={word("en")} download>All {PAPERS.length} in Word</a></Button>
          {LANGS.slice(1).map((l) => <a key={l.id} href={word(l.id)} download className="inline-flex min-h-12 items-center text-[18px] font-semibold">{COUNT[held].charAt(0).toUpperCase() + COUNT[held].slice(1)} in {l.english}</a>)}
        </div>
      </div>
      <div aria-hidden="true" className="relative mx-auto aspect-[1.35] w-full max-w-[520px] print:hidden">
        {([["pilot-home-card", "right-0 top-[4%] w-[44%] rotate-[5deg]"], ["pilot-information-sheet-gu", "left-[27%] top-[2%] w-[45%] rotate-[1deg]"], ["pilot-for-the-doctor", "left-0 top-0 w-[46%] -rotate-[4deg]"]] as const).map(([f, at]) => <Still key={f} src={`papers/${f}`} alt="" width={440} height={622} className={`!absolute !h-auto ${at} ${sheet}`} />)}
      </div>
    </div>
    {SHELVES.map((s) => <div key={s.id}><h3 className="display m-0 mt-12 text-[27px] leading-[1.12] md:text-[31px]">{s.h}</h3><Rows slim className="mt-4 border-b-2 border-border" caption={s.h} head={["Paper", "What it’s for", "Print it"]} cols="lg:grid-cols-[1fr_1.5fr_1fr]" rows={s.list.map(row)} /></div>)}
    <div className="mt-14 grid gap-x-16 gap-y-6 border-t-2 border-border pt-9 text-[18px] text-muted-foreground md:grid-cols-2">
      <p className="m-0 max-w-[58ch]"><b className="font-semibold text-foreground">In Hindi and Gujarati: {UNCHECKED.charAt(0).toLowerCase() + UNCHECKED.slice(1)}.</b> They’re our own, and every page says so. ICMR asks for the local language and its way back into English (<Src id="icmr">box 4.4</Src>). <a href={SIDE_BY_SIDE}>Every sentence stands beside its English</a>, with the ones we’re least sure of on top.</p>
      <p className="m-0 max-w-[58ch]"><b className="font-semibold text-foreground">What they follow:</b> <Src id="icmr">ICMR’s national guidelines</Src> and its <Src id="icmrForm">common forms</Src>, India’s <Src id="data">rules for personal data</Src>, the <Src id="consort">CONSORT advice for pilot trials</Src>, and what <Src id="aphasia">people with aphasia told researchers in Sheffield</Src> makes a page easier to read.</p>
    </div>
  </Panel>
);
