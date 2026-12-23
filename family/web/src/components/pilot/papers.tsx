// The papers, as they come out of the printer, one language at a time. The pictures are of the PDFs themselves
// (scripts/papers/pilot). Choosing a language is plain HTML and CSS, so it works before any script has run; a browser that
// doesn't know :has() shows all three. /pilot#hindi and /pilot#gujarati open on theirs.
import { useEffect, useRef } from "react";
import { H2, Lede, Panel, Still } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Src } from "./parts";
import { LANGS, PAPERS, SIDE_BY_SIDE, UNCHECKED } from "./plan";
import "./letters-gu.css";

type Lang = (typeof LANGS)[number]["id"];
export const pdf = (file: string, lang: Lang = "en") => `/print/${file}${lang === "en" ? "" : `-${lang}`}.pdf`;
const word = (lang: Lang) => `/print/pilot-papers${lang === "en" ? "" : `-${lang}`}.docx`;

/** The first page of the information sheet, beside the words about it. */
export const SheetPicture = () => (
  <a href={pdf("pilot-information-sheet")} className="mx-auto block w-full max-w-[430px] rounded-[10px] outline-none focus-visible:outline-3 focus-visible:outline-offset-8 focus-visible:outline-ring">
    <Still src="papers/pilot-information-sheet" alt="The first page of the information sheet: large print between two bright lines, one down each side." width={860} height={1216} className="rounded-[10px] print:shadow-none shadow-[0_30px_70px_-34px_rgb(23_10_38/0.6)] ring-1 ring-border" />
  </a>
);

/** A language steps aside when another one is chosen. On paper there's room for all of them. */
const ASIDE: Record<Lang, string> = {
  en: "group-has-[[value=hi]:checked]/papers:hidden group-has-[[value=gu]:checked]/papers:hidden print:block!",
  hi: "group-has-[[value=en]:checked]/papers:hidden group-has-[[value=gu]:checked]/papers:hidden print:block!",
  gu: "group-has-[[value=en]:checked]/papers:hidden group-has-[[value=hi]:checked]/papers:hidden print:block!",
};

function In({ lang, english }: { lang: Lang; english: string }) {
  const list = PAPERS.filter((p) => lang === "en" || p.own), en = lang === "en";
  return (
    <div data-papers={lang} className={ASIDE[lang]}>
      {!en && <p className="m-0 mt-8 max-w-[66ch] text-[19px] text-muted-foreground"><b className="font-semibold text-foreground">{UNCHECKED}.</b> We wrote them, and every page says so at the top. Before a committee sees them, a translator checks them, and somebody else turns them back into English.</p>}
      <ul aria-label={`The papers in ${english}`} className={`m-0 mt-11 grid list-none gap-x-10 gap-y-11 p-0 sm:grid-cols-2 ${en ? "lg:grid-cols-3" : ""}`}>
        {list.map((p) => (
          <li key={p.file} className={`grid grid-cols-[112px_1fr] items-start gap-x-6 print:block ${en ? "md:grid-cols-[132px_1fr]" : "md:grid-cols-[132px_1fr] lg:grid-cols-[176px_1fr] lg:gap-x-8"}`}>
            <Still src={`papers/${p.file}${en ? "" : `-${lang}`}`} alt="" width={440} height={622} className="rounded-[6px] print:hidden shadow-[0_18px_40px_-22px_rgb(23_10_38/0.55)] ring-1 ring-border" />
            <div className="flex h-full flex-col items-start">
              <h3 className="m-0">{en ? <span className="display block text-[25px] leading-[1.08]">{p.t}</span> : <><span lang={lang} className="block text-[25px] leading-[1.25] font-semibold">{p.own![lang]}</span><span className="mt-1 block font-sans text-[18px] leading-[1.35] font-semibold tracking-normal">{p.t}</span></>}</h3>
              <p className="m-0 mt-2 text-[17px] leading-[1.45] text-pretty text-muted-foreground">{p.b}</p>
              <a href={pdf(p.file, lang)} className="mt-auto inline-flex min-h-12 items-center pt-2 text-[18px] font-semibold">Print {p.pages === 1 ? "one page" : "two pages"}<span className="sr-only">: {p.t}{en ? "" : `, in ${english}`}</span></a>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-14 grid items-center gap-x-14 gap-y-7 border-t-2 border-border pt-10 lg:grid-cols-[1.5fr_1fr]">
        {en
          ? <p className="m-0 max-w-[66ch] text-[19px] text-muted-foreground">They follow <Src id="icmr">ICMR’s national guidelines</Src> on what a sheet and a form must say, the <Src id="consort">CONSORT advice for pilot trials</Src>, and what <Src id="aphasia">people with aphasia told researchers in Sheffield</Src> makes a page easier to read.</p>
          : <p className="m-0 max-w-[60ch] text-[19px] text-muted-foreground">For whoever checks them: <a href={SIDE_BY_SIDE}>every sentence, beside the English and its way back into it</a>. The ones we’re least sure of are on top.</p>}
        <div className="lg:justify-self-end"><Button asChild size="xl" variant="outline"><a href={word(lang)} download>{en ? `All ${COUNT[list.length]} in Word, to change` : `All ${COUNT[list.length]} in Word, for the translator`}</a></Button></div>
      </div>
    </div>
  );
}
const COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven"];

export function Papers() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const open = () => { const l = LANGS.find((x) => `#${x.english.toLowerCase()}` === location.hash), radio = l && box.current?.querySelector<HTMLInputElement>(`input[value=${l.id}]`); if (radio) radio.checked = true; };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return (
    <Panel id="papers" labelledBy="papers-h">
      <div ref={box} className="group/papers">
        {LANGS.slice(1).map((l) => <span key={l.id} id={l.english.toLowerCase()} className="block scroll-mt-28" />)}
        <H2 id="papers-h">The papers, ready to print</H2>
        <Lede className="mt-6 text-pretty">Drafts for your ethics committee to change, with blanks for your clinic to fill in. Each prints on A4, in colour or grey.</Lede>
        <fieldset className="no-print m-0 mt-9 min-w-0 border-0 p-0">
          <legend className="mb-3 p-0 text-[18px] font-semibold">Show them in</legend>
          <div className="seg seg-big !bg-dusk-deep dark:!bg-muted max-sm:grid! max-sm:w-full! max-sm:grid-cols-3">
            {LANGS.map((l) => <label key={l.id}><input type="radio" name="papers-in" value={l.id} defaultChecked={l.id === "en"} /><span className="h-full min-h-12! justify-center gap-x-2.5 text-[19px]! max-sm:flex-col max-sm:px-1!"><bdi lang={l.id} className="font-semibold">{l.name}</bdi>{l.id !== "en" && <small className="text-[17px] font-normal">{l.english}</small>}</span></label>)}
          </div>
        </fieldset>
        {LANGS.map((l) => <In key={l.id} lang={l.id} english={l.english} />)}
      </div>
    </Panel>
  );
}
