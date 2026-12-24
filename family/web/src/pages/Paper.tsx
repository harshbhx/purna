// Practice on paper: a fresh sheet every time the page is opened, to print and to do with a pencil. For homes without a
// smartphone, for a ward, for a power cut, and for people who like a pencil. The sheets are dealt by the same engine as a round
// on the screen (components/paper). In English.
import "@/components/paper/paper.css";
import { paperCss, useDesk, type Desk } from "@/components/paper/choice";
import { Asked, Beside, Helps } from "@/components/paper/around";
import { Buttons, Choices, Pile } from "@/components/paper/desk";
import { pile } from "@/components/paper/deal";
import { ForTherapists } from "@/components/paper/for-therapists";
import { LastPage } from "@/components/paper/last-page";
import { Ink, PAPERS, Sheet } from "@/components/paper/sheet";
import { Panel, Section } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { Lang } from "@/lib/lang";
import { memo, type CSSProperties } from "react";

/** Everything that goes to the printer. It's never seen on the screen. */
const Job = memo(({ job, lang }: { job: Desk["job"]; lang: Lang }) => {
  const sheets = pile(job.s, job.many), size = { "--w": PAPERS[job.paper].w, "--h": PAPERS[job.paper].h } as CSSProperties;
  return <div className="paper-job" aria-hidden="true"><style>{paperCss(job.paper)}</style>{sheets.map((s) => <div key={s.number} style={size}><Sheet s={s} paper={job.paper} side={job.side} line={job.line} lang={lang} /></div>)}<LastPage sheets={sheets} paper={job.paper} /></div>;
});
Job.displayName = "Job";

export function Paper() {
  const d = useDesk(useReducedMotion()), { lang } = useSite();
  return (
    <SiteFrame english>
      <Ink />
      <div className="no-print">
        <section aria-labelledby="page-h" className="px-3 md:px-4">
          <div className="panel on-marigold">
            <div className="wrap pt-10 pb-12 md:pt-14 md:pb-16">
              <div className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)]">
                <div>
                  <h1 id="page-h" className="display m-0 text-[clamp(44px,4.6vw,62px)] text-balance">Practice for the side they miss, on paper.</h1>
                  <p className="m-0 mt-5 text-[20px] leading-[1.45] text-pretty">Visual scanning worksheets for people who stop noticing one side after a stroke. New every time, free, and nothing to sign up for.</p>
                  <div className="mt-7 max-lg:hidden"><Buttons d={d} /></div>
                </div>
                <Pile d={d} lang={lang} />
                <div className="lg:hidden"><Buttons d={d} /></div>
              </div>
              <div className="mt-14 border-t-2 border-border pt-10"><Choices d={d} /></div>
            </div>
          </div>
        </section>
        <Panel on="petal" id="beside" labelledBy="beside-h"><Beside job={d.job} /></Panel>
        <Panel on="night" id="helps" labelledBy="helps-h"><Helps /></Panel>
        <Panel id="therapists" labelledBy="therapists-h"><ForTherapists d={d} /></Panel>
        <Section id="asked" labelledBy="asked-h"><Asked /></Section>
      </div>
      <Job job={d.job} lang={lang} />
    </SiteFrame>
  );
}
