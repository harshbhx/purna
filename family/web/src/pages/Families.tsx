// For the wife, the daughter, the brother. What to do today first, what Purna gives them second.
import type { ReactNode } from "react";
import { Device } from "@/components/site/device";
import { Chair, Clock, TIPS } from "@/components/family/drawn";
import { Cut } from "@/components/site/cut";
import { H2, H3, Lede, PageHead, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { KESSLER } from "@/lib/facts";
import { cn } from "@/lib/utils";

export function Families() {
  const { t } = useSite(), f = t.families;
  return (
    <SiteFrame at="families">
      {/* Her hand next to his, on the side he misses. */}
      <PageHead h={f.h} lede={f.lede} picture={<Still src="scenes/hands" alt="" width={1120} height={1120} eager className="rounded-3xl md:rounded-[48px]" />}>
        <Button asChild size="xl"><a href="/play">{f.start}</a></Button>
        <Button asChild size="xl" variant="outline"><a href="/family#example">{f.example}</a></Button>
      </PageHead>
      <section id="today" aria-labelledby="help-h" className="scroll-mt-24">
        <div className="wrap grid items-end gap-x-16 gap-y-3 pb-9 md:pb-12 lg:grid-cols-[1fr_auto]">
          <H2 id="help-h">{f.helpH}</H2>
          <p className="m-0 max-w-[34ch] text-[18px] text-pretty text-muted-foreground lg:pb-1.5">{f.helpB} <a href={KESSLER} className="whitespace-nowrap">{f.helpSource}</a></p>
        </div>
        <TwoSides tips={f.help} />
      </section>
      <Section labelledBy="see-h">
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-x-20 gap-y-11 lg:grid-cols-[1.3fr_1fr] lg:grid-rows-[auto_1fr]">
          <div className="lg:self-end"><H2 id="see-h">{f.seeH}</H2><Lede className="mt-5">{f.seeB}</Lede></div>
          {/* On a phone the flower comes first and its explanation after. */}
          <Device kind="phone" src="family" alt={t.show.family.alt} className="mx-auto w-[250px] md:w-[320px] lg:col-start-2 lg:row-span-2 lg:row-start-1" />
          <dl className="m-0 grid gap-x-12 gap-y-7 sm:grid-cols-2 lg:self-start">
            {f.see.map((x) => <div key={x.t}><dt className="display text-[24px] leading-[1.14] text-balance">{x.t}</dt><dd className="m-0 mt-2 max-w-[36ch] text-[18px] text-pretty text-muted-foreground">{x.b}</dd></div>)}
          </dl>
        </div>
      </Section>
      <Panel on="night" id="first" labelledBy="first-h">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <H2 id="first-h">{f.firstH}</H2>
            <p className="m-0 mt-9 max-w-[38ch] border-l-4 border-marigold pl-5 text-[19px] font-semibold">{f.emergency}</p>
            <p className="m-0 mt-5 text-[18px]"><a href="/docs/safety">{f.safety}</a></p>
          </div>
          <ol className="m-0 flex list-none flex-col p-0">
            {f.first.map((x, i) => (
              <li key={x.t} className="grid grid-cols-[auto_1fr] gap-x-6 border-t border-border py-7 first:border-t-0 first:pt-0">
                <span aria-hidden="true" className="display grid size-12 place-items-center rounded-full bg-marigold text-[24px] text-[#2a1140]">{i + 1}</span>
                <div><h3 className="display m-0 text-[27px]">{x.t}</h3><p className="m-0 mt-1.5 max-w-[46ch] text-[19px] text-night-muted">{x.b}</p></div>
              </li>
            ))}
          </ol>
        </div>
        <Button asChild size="xl" className="mt-12"><a href="/play">{f.start}</a></Button>
      </Panel>
      <Section labelledBy="print-h">
        <H2 id="print-h">{f.printH}</H2>
        <Lede className="mt-4">{f.printB}</Lede>
        <div className="mt-10 grid gap-x-12 gap-y-12 md:mt-12 md:gap-y-14 lg:grid-cols-3">
          {[{ ...f.sheets, href: "/paper", file: undefined, art: <PracticeSheet />, wide: "sm:w-[268px]" }, { ...f.card, href: "/print/fridge-card.pdf", file: true, art: <FridgeCard />, wide: "sm:w-[190px]" }, { ...f.line, href: "/print/starting-line.pdf", file: true, art: <StartingLine />, wide: "sm:w-[190px]" }].map((x) => (
            <div key={x.href} className="grid grid-cols-[96px_1fr] content-start gap-x-6 gap-y-7 sm:grid-cols-[268px_1fr] sm:items-center sm:gap-x-10 lg:grid-cols-1 tiny:grid-cols-[minmax(0,1fr)]">
              <a href={x.href} download={x.file} tabIndex={-1} aria-hidden="true" className="flex max-w-full items-start max-sm:pt-1 sm:items-end lg:h-[268px]"><span className={`block w-full max-w-full ${x.wide}`}>{x.art}</span></a>
              <div>
                <H3>{x.t}</H3>
                <p className="m-0 mt-2.5 max-w-[36ch] text-[18px] text-pretty text-muted-foreground md:text-[19px]">{x.b}</p>
                <Button asChild size="lg" variant="outline" className="mt-5"><a href={x.href} download={x.file}>{x.cta}</a></Button>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </SiteFrame>
  );
}

/** The advice as a table with two halves: what goes on the side they miss, in the dark, and what goes on the side they notice.
 *  The things lie at the outer edges and the words between them. The numbers are the places in `families.help`. */
const HALVES: { tips: [tip: number, wide: string][]; missed?: boolean }[] = [
  { missed: true, tips: [[0, "w-[88px] md:w-[140px]"], [1, "w-[88px] md:w-[138px]"], [4, "w-[92px] md:w-[146px]"]] },
  { tips: [[2, "w-[92px] md:w-[156px]"], [3, "w-[80px] md:w-[124px]"], [5, "w-[92px] md:w-[150px]"]] },
];
const Thing = ({ name, className }: { name: (typeof TIPS)[number]; className: string }) => (name === "chair" ? <Chair className={className} /> : name === "clock" ? <Clock className={className} /> : <Cut name={name} sizes="160px" className={className} />);
function TwoSides({ tips }: { tips: { t: string; b: string }[] }) {
  return (
    <div className="px-3 md:px-4">
      <div className="panel grid lg:grid-cols-2">
        {HALVES.map(({ missed, tips: here }) => (
          <ul key={String(missed)} className={cn("m-0 grid list-none gap-10 px-5 py-12 md:gap-14 md:px-10 md:py-20 lg:grid-rows-3 lg:gap-12 lg:px-[clamp(28px,3.6vw,64px)]", missed ? "on-night" : "on-petal")}>
            {here.map(([i, wide]) => (
              <li key={i} className={cn("grid grid-cols-[96px_minmax(0,1fr)] items-center gap-x-5 md:grid-cols-[166px_minmax(0,1fr)] md:gap-x-9", !missed && "lg:grid-cols-[minmax(0,1fr)_166px]")}>
                <span className={cn("grid place-items-center", !missed && "lg:order-2")}><Thing name={TIPS[i]} className={wide} /></span>
                <div><h3 className="display m-0 text-[clamp(24px,2.3vw,31px)] leading-[1.1] text-balance">{tips[i].t}</h3><p className="m-0 mt-2 max-w-[38ch] text-[18px] leading-[1.5] text-pretty text-muted-foreground md:text-[19px]">{tips[i].b}</p></div>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

/** Small drawings of the three, so it's clear what comes out of the printer. */
const Sheet = ({ w = 190, h = 268, children }: { w?: number; h?: number; children: ReactNode }) => (
  <svg viewBox={`0 0 ${w} ${h}`} className="block w-full rounded-lg shadow-[0_18px_40px_-20px_rgb(23_10_38/0.5)] ring-1 ring-border"><rect width={w} height={h} fill="#fff" />{children}</svg>
);
/** Daisies on it: where each stands, and which way its petals are missing (0 for a whole one). */
const DAISIES = [[52, 62, 0], [92, 50, 90], [131, 66, 0], [176, 48, -90], [214, 62, 0], [66, 100, -90], [108, 96, 0], [152, 106, 90], [196, 98, 0], [236, 104, -90], [48, 138, 0], [90, 142, 90], [132, 144, -90], [176, 142, 0], [222, 144, 90]] as const;
function PracticeSheet() {
  return (
    <Sheet w={268} h={190}>
      <rect x="60" y="19" width="148" height="8" rx="4" fill="#2a1140" /><rect x="15" y="40" width="8" height="122" rx="4" fill="#ffb11a" />
      {DAISIES.map(([x, y, off]) => (
        <g key={`${x} ${y}`} transform={`translate(${x} ${y})`} fill="none" stroke="#2a1140" strokeWidth="1.1">
          {Array.from({ length: 12 }, (_, i) => i * 30).filter((a) => !off || Math.cos(((a - off) * Math.PI) / 180) < 0.4).map((a) => <ellipse key={a} cy="-8.2" rx="2.1" ry="5" transform={`rotate(${a})`} />)}
          <circle r="2.7" fill="#fff" />
        </g>
      ))}
      <rect x="40" y="172" width="62" height="4.5" rx="2.2" fill="#cdbfe0" /><rect x="176" y="172" width="62" height="4.5" rx="2.2" fill="#cdbfe0" />
    </Sheet>
  );
}
const lines = (x: number, y: number, w: number[], ink = "#cdbfe0") => w.map((v, i) => <rect key={i} x={x} y={y + i * 11} width={v} height="4.5" rx="2.2" fill={ink} />);
function FridgeCard() {
  return (
    <Sheet>
      <rect width="190" height="74" fill="#ffb11a" /><rect x="18" y="20" width="112" height="10" rx="5" fill="#2a1140" /><rect x="18" y="38" width="86" height="10" rx="5" fill="#2a1140" />
      {[0, 1, 2, 3].map((i) => <g key={i}><circle cx="28" cy={98 + i * 38} r="8" fill="#2a1140" />{lines(46, 92 + i * 38, [70, 118], "#cdbfe0")}</g>)}
      <rect x="18" y="244" width="60" height="5" rx="2.5" fill="#2a1140" />
    </Sheet>
  );
}
function StartingLine() {
  return <Sheet><rect x="14" y="16" width="11" height="236" rx="5.5" fill="#ffb11a" />{lines(38, 30, [132, 124, 134, 98, 0, 130, 134, 120, 136, 76, 0, 128, 134, 126, 110])}</Sheet>;
}
