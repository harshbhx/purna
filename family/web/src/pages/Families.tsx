// For the wife, the daughter, the brother. What to do today first, what Purna gives them second.
import type { ReactNode } from "react";
import { Device } from "@/components/site/device";
import { H2, Lede, PageHead, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { KESSLER } from "@/lib/facts";

export function Families() {
  const { t } = useSite(), f = t.families;
  return (
    <SiteFrame at="families">
      {/* Her hand next to his, on the side he misses. */}
      <PageHead h={f.h} lede={f.lede} picture={<Still src="scenes/hands" alt="" width={1120} height={1120} eager className="rounded-3xl md:rounded-[48px]" />}>
        <Button asChild size="xl"><a href="/play">{f.start}</a></Button>
        <Button asChild size="xl" variant="outline"><a href="/family#example">{f.example}</a></Button>
      </PageHead>
      <Panel on="petal" id="today" labelledBy="help-h">
        <H2 id="help-h">{f.helpH}</H2>
        <p className="m-0 mt-4 text-[19px] text-muted-foreground">{f.helpB} <a href={KESSLER} className="whitespace-nowrap">{f.helpSource}</a></p>
        <ul className="m-0 mt-12 grid list-none gap-x-14 gap-y-10 p-0 md:grid-cols-2 lg:grid-cols-3">
          {f.help.map((x) => (
            <li key={x.t} className="border-t-[3px] border-marigold pt-5">
              <h3 className="display m-0 max-w-[18ch] text-[27px] leading-[1.12]">{x.t}</h3>
              <p className="m-0 mt-2.5 max-w-[38ch] text-[19px] text-muted-foreground">{x.b}</p>
            </li>
          ))}
        </ul>
      </Panel>
      <Section labelledBy="see-h">
        <div className="grid items-center gap-x-20 gap-y-14 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <H2 id="see-h">{f.seeH}</H2>
            <Lede className="mt-5">{f.seeB}</Lede>
            <dl className="m-0 mt-11 grid gap-x-12 gap-y-9 sm:grid-cols-2">
              {f.see.map((x) => <div key={x.t}><dt className="text-[21px] font-semibold">{x.t}</dt><dd className="m-0 mt-1.5 max-w-[36ch] text-[18px] text-muted-foreground">{x.b}</dd></div>)}
            </dl>
          </div>
          <Device kind="phone" src="family" alt={t.show.family.alt} className="mx-auto w-[270px] md:w-[320px]" />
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
        <div className="mt-12 grid gap-x-12 gap-y-14 md:grid-cols-2">
          {[{ ...f.card, href: "/print/fridge-card.pdf", art: <FridgeCard /> }, { ...f.line, href: "/print/starting-line.pdf", art: <StartingLine /> }].map((x) => (
            <div key={x.href} className="grid items-center gap-7 sm:grid-cols-[190px_1fr]">
              <a href={x.href} tabIndex={-1} aria-hidden="true" className="block w-[190px]">{x.art}</a>
              <div>
                <h3 className="display m-0 text-[30px]">{x.t}</h3>
                <p className="m-0 mt-2.5 max-w-[36ch] text-[19px] text-muted-foreground">{x.b}</p>
                <Button asChild size="lg" variant="outline" className="mt-5"><a href={x.href} download>{x.cta}</a></Button>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </SiteFrame>
  );
}

/** Small drawings of the two sheets, so it's clear what comes out of the printer. */
const Sheet = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 190 268" className="block w-full rounded-lg shadow-[0_18px_40px_-20px_rgb(23_10_38/0.5)] ring-1 ring-border"><rect width="190" height="268" fill="#fff" />{children}</svg>
);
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
