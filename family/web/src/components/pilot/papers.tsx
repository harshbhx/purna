// The five papers, as they come out of the printer. The pictures are of the PDFs themselves (scripts/papers/pilot).
import { H2, Lede, Panel, Still } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { Src } from "./parts";
import { PAPERS } from "./plan";

export const pdf = (file: string) => `/print/${file}.pdf`;

/** The first page of the information sheet, beside the words about it. */
export const SheetPicture = () => (
  <a href={pdf("pilot-information-sheet")} className="mx-auto block w-full max-w-[430px] rounded-[10px] outline-none focus-visible:outline-3 focus-visible:outline-offset-8 focus-visible:outline-ring">
    <Still src="papers/pilot-information-sheet" alt="The first page of the information sheet: large print between two bright lines, one down each side." width={860} height={1216} className="rounded-[10px] print:shadow-none shadow-[0_30px_70px_-34px_rgb(23_10_38/0.6)] ring-1 ring-border" />
  </a>
);

export function Papers() {
  return (
    <Panel id="papers" labelledBy="papers-h">
      <H2 id="papers-h">The papers, ready to print</H2>
      <Lede className="mt-6">Five drafts for your ethics committee to change, with blanks where your clinic fills something in. Each prints on A4, in colour or in grey.</Lede>
      <ul className="m-0 mt-14 grid list-none gap-x-9 gap-y-12 p-0 sm:grid-cols-2 lg:grid-cols-5 lg:gap-x-7">
        {PAPERS.map((p) => (
          <li key={p.file} className="grid grid-cols-[112px_1fr] print:block gap-x-6 gap-y-5 sm:grid-cols-1 sm:grid-rows-[auto_1fr]">
            <Still src={`papers/${p.file}`} alt="" width={860} height={1216} className="rounded-[6px] print:hidden shadow-[0_18px_40px_-22px_rgb(23_10_38/0.55)] ring-1 ring-border" />
            <div className="flex flex-col items-start">
              <h3 className="display m-0 text-[25px] leading-[1.08]">{p.t}</h3>
              <p className="m-0 mt-2 text-[17px] leading-[1.45] text-muted-foreground">{p.b}</p>
              <a href={pdf(p.file)} className="mt-auto inline-flex min-h-12 items-center pt-2 text-[18px] font-semibold">Print {p.pages === 1 ? "one page" : "two pages"}<span className="sr-only">: {p.t}</span></a>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-14 grid items-center gap-x-14 gap-y-7 border-t-2 border-border pt-10 lg:grid-cols-[1.5fr_1fr]">
        <p className="m-0 max-w-[66ch] text-[19px] text-muted-foreground">They follow <Src id="icmr">ICMR’s national guidelines</Src> on what a sheet and a form must say, the <Src id="consort">CONSORT advice for pilot trials</Src>, and what <Src id="aphasia">people with aphasia told researchers in Sheffield</Src> makes a page easier to read.</p>
        <div className="lg:justify-self-end"><Button asChild size="xl" variant="outline"><a href="/print/pilot-papers.docx" download>All five in Word, to change</a></Button></div>
      </div>
    </Panel>
  );
}
