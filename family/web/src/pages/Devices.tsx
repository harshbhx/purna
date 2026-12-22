// Where Purna runs today, and where it's going next.
import { DeviceList } from "@/components/site/device-list";
import { PageHead, Section, H2, Still } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";

export function Devices() {
  const { t } = useSite();
  const d = t.devicesPage;
  return (
    <SiteFrame at="devices">
      <PageHead h={d.h} lede={d.lede} />
      <figure className="wrap my-0 pb-20 md:pb-28">
        <Still src="devices/table-by-day" alt={d.pictureAlt} width={1600} height={900} eager className="aspect-[4/3] rounded-[22px] sm:aspect-[2/1]" />
        <figcaption className="mt-3 text-[15px] text-muted-foreground">{d.picture}</figcaption>
      </figure>
      <Section labelledBy="now-h" tint>
        <H2 id="now-h">{d.nowH}</H2>
        <ul className="m-0 mt-10 grid list-none gap-x-12 gap-y-9 p-0 md:grid-cols-3">
          {d.now.map((x) => (
            <li key={x.t}>
              <h3 className="m-0 text-[23px] font-semibold">{x.t}</h3>
              <p className="m-0 mt-2 max-w-[40ch] text-[18px] text-muted-foreground">{x.b}</p>
            </li>
          ))}
        </ul>
        <Button asChild size="xl" className="mt-10"><a href="/play" className="no-underline">{t.hero.start}</a></Button>
      </Section>
      <Section id="soon" labelledBy="soon-h">
        <H2 id="soon-h">{d.soonH}</H2>
        <p className="m-0 mt-5 mb-10 max-w-[58ch] text-[19px] leading-[1.55] text-muted-foreground">{d.soonB}</p>
        <DeviceList full />
        <div id="early" className="mt-16 max-w-[62ch]">
          <h3 className="m-0 text-[23px] font-semibold">{d.tryH}</h3>
          <p className="m-0 mt-2 text-[18px] text-muted-foreground">{d.tryB}</p>
          <Button asChild size="lg" variant="outline" className="mt-5"><a href="/xr" className="no-underline">{d.tryCta}</a></Button>
        </div>
        <p className="m-0 mt-14 max-w-[80ch] text-[15px] text-muted-foreground">{d.marks}</p>
      </Section>
    </SiteFrame>
  );
}
