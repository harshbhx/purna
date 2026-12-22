// For therapists: every search on one page, setting the next round, and the pilot we're asking for.
import { PageHead, Section, H2, Midline } from "@/components/site/parts";
import { SearchPreview } from "@/components/site/previews";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { CONTACT, mailto } from "@/lib/facts";
import { PointList } from "./Families";

export function Therapists() {
  const { t } = useSite();
  const p = t.therapists;
  return (
    <SiteFrame at="therapists" plain>
      <div className="wrap grid gap-x-16 gap-y-12 pt-14 pb-20 md:pt-20 md:pb-28 lg:grid-cols-[1.05fr_1fr] lg:items-center">
        <PageHead bare h={p.h} lede={p.lede}>
          <Button asChild size="xl"><a href="/doctor#demo" className="no-underline">{p.example}</a></Button>
          <Button asChild size="xl" variant="outline"><a href="/docs#clinicians" className="no-underline">{p.brief}</a></Button>
        </PageHead>
        <SearchPreview label={t.who.therapistAlt} />
      </div>
      <Midline at={60} />
      <Section labelledBy="see-h">
        <H2 id="see-h">{p.seeH}</H2>
        <PointList points={p.see} />
      </Section>
      <Section labelledBy="set-h" tint>
        <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_1.18fr]">
          <div>
            <H2 id="set-h">{p.setH}</H2>
            <p className="m-0 mt-5 max-w-[42ch] text-[19px] leading-[1.55] text-muted-foreground">{p.setB}</p>
          </div>
          <ul className="m-0 list-none border-t border-border p-0">
            {p.set.map((x) => <li key={x} className="border-b border-border py-4 text-[19px] md:py-5 md:text-[21px]">{x}</li>)}
          </ul>
        </div>
      </Section>
      <section id="pilot" aria-labelledby="pilot-h" className="band-night">
        <div className="wrap grid gap-x-16 gap-y-12 py-24 md:py-32 lg:grid-cols-[1.18fr_1fr]">
          <div>
            <H2 id="pilot-h">{p.pilotH}</H2>
            <p className="m-0 mt-7 max-w-[52ch] text-[20px] leading-[1.55] text-muted-foreground md:text-[21px]">{p.pilotB}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="xl" variant="flame"><a href={mailto("Purna pilot")} className="no-underline">{p.pilotCta}</a></Button>
              <Button asChild size="xl" variant="night"><a href="/docs#therapists" className="no-underline">{p.guide}</a></Button>
            </div>
            <p className="m-0 mt-5 text-[17px] text-muted-foreground">{CONTACT}</p>
          </div>
          <div className="lg:pt-3">
            <h3 className="m-0 text-[21px] font-semibold">{p.pilotAsk}</h3>
            <ul className="m-0 mt-4 list-none border-t border-border p-0">
              {p.pilotList.map((x) => <li key={x} className="border-b border-border py-4 text-[18px]">{x}</li>)}
            </ul>
          </div>
        </div>
      </section>
    </SiteFrame>
  );
}
