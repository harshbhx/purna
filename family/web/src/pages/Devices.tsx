// Where Purna runs today, and where it's going next.
import { AnyHeadset } from "@/components/site/any-headset";
import { Device } from "@/components/site/device";
import { DeviceList } from "@/components/site/device-list";
import { NotifyForm } from "@/components/site/notify-form";
import { H2, Lede, PageHead, Panel, Section } from "@/components/site/parts";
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
      <AnyHeadset />
      <Section id="soon" labelledBy="soon-h" className="pt-0 md:pt-0">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.3fr]"><H2 id="soon-h">{d.soonH}</H2><Lede>{d.soonB}</Lede></div>
        <div className="mt-12"><DeviceList full /></div>
      </Section>
      <Panel on="petal" id="tell-me" labelledBy="tell-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.15fr]">
          <div><H2 id="tell-h">{t.notify.h}</H2><Lede className="mt-5">{t.notify.b}</Lede></div>
          <NotifyForm />
        </div>
      </Panel>
      <p className="wrap m-0 max-w-none py-14 text-[16px] text-muted-foreground"><span className="block max-w-[100ch]">{d.marks}</span></p>
    </SiteFrame>
  );
}
