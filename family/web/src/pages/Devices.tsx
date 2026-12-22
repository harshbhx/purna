// Where Purna runs today, and where it's going next.
import { Device } from "@/components/site/device";
import { DeviceList } from "@/components/site/device-list";
import { NotifyForm } from "@/components/site/notify-form";
import { H2, Lede, PageHead, Panel, Section, Still } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";

export function Devices() {
  const { t } = useSite(), d = t.devicesPage;
  return (
    <SiteFrame at="devices">
      <PageHead h={d.h} lede={d.lede}><Button asChild size="xl"><a href="/play">{t.hero.start}</a></Button></PageHead>
      <Panel labelledBy="now-h">
        <H2 id="now-h">{d.nowH}</H2>
        <ul className="m-0 mt-12 grid list-none items-end gap-x-12 gap-y-14 p-0 lg:grid-cols-[0.62fr_1fr_1.3fr]">
          {d.now.map((x, i) => (
            <li key={x.t} className="flex flex-col gap-7">
              <Device kind={(["phone", "tablet", "laptop"] as const)[i]} src={(["round-phone", "round", "round-laptop"] as const)[i]} alt="" className={i === 0 ? "mx-auto w-[210px] lg:w-full" : "w-full"} />
              <div className="lg:min-h-[13.5rem]">
                <h3 className="display m-0 text-[28px]">{x.t}</h3>
                <p className="m-0 mt-2 max-w-[42ch] text-[18px] text-muted-foreground">{x.b}</p>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Section id="soon" labelledBy="soon-h">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.3fr]"><H2 id="soon-h">{d.soonH}</H2><Lede>{d.soonB}</Lede></div>
        <div className="mt-12 grid gap-x-6 gap-y-9 lg:grid-cols-2">
          {(["quest", "specs"] as const).map((k) => (
            <figure key={k} className="m-0">
              <Still src={`devices/${k}`} alt="" width={1400} height={933} className="aspect-[3/2] rounded-3xl object-cover md:rounded-[40px]" />
              <figcaption className="mt-3.5 text-[17px] text-muted-foreground">{d.views[k]}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-14"><DeviceList full /></div>
      </Section>
      <Panel on="petal" id="tell-me" labelledBy="tell-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
          <div><H2 id="tell-h">{t.notify.h}</H2><Lede className="mt-5">{t.notify.b}</Lede></div>
          <NotifyForm />
        </div>
      </Panel>
      <Section labelledBy="early-h">
        <H2 id="early-h" className="text-[clamp(32px,3.6vw,48px)]">{d.tryH}</H2>
        <Lede className="mt-5">{d.tryB}</Lede>
        <Button asChild size="lg" variant="outline" className="mt-7"><a href="/xr">{d.tryCta}</a></Button>
        <p className="m-0 mt-16 max-w-[90ch] text-[16px] text-muted-foreground">{d.marks}</p>
      </Section>
    </SiteFrame>
  );
}
