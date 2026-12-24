// Whatever headset someone has. The three kinds there are, at the same moment of the same round; a test of one's own; and the
// ones whole sittings have been played on in a simulator (data/headsets.json, written by `npm run headsets`).
import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import played from "@/data/headsets.json";
import { locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { H2, Lede, Panel, Section, Still, Ticks } from "./parts";
import { useSite } from "./site";

/** The day they were played, written one way in English whatever the browser prefers: the page is made before anybody opens it, and
 *  an Indian or a British browser that writes it otherwise would draw the whole page again. */
const DAY = (lang: Parameters<typeof locale>[0]) => new Date(played.date).toLocaleDateString(locale(lang) ?? "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

type Opens = "own" | "clear" | "room" | "phone";
type Press = "hands" | "controllers" | "eyes" | "head" | "tap";
export interface PlayedOn { id: string; name: string; opens: Opens; presses: Press[]; /** Whole rounds, every lamp found. */ rounds: number }
const KINDS = ["cameras", "clear", "room"] as const;
/** How many of them a phone shows before somebody asks for all. */
const FIRST = 6;

export function AnyHeadset() {
  const { t, lang } = useSite(), d = t.devicesPage, a = d.any, list = played.headsets as PlayedOn[];
  const [all, setAll] = useState(false), next = useRef<HTMLLIElement>(null);
  useEffect(() => { if (all) next.current?.focus({ preventScroll: true }); }, [all]);
  return (
    <>
      <Panel on="night" id="any" labelledBy="any-h">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1fr_1.1fr]"><H2 id="any-h">{a.h}</H2><Lede>{a.lede}</Lede></div>
        <ul className="m-0 mt-12 grid list-none gap-x-5 gap-y-14 p-0 md:mt-16 md:grid-cols-3 lg:gap-x-7">
          {a.kinds.map((k, i) => (
            <li key={k.t}>
              <Still src={`devices/${KINDS[i]}`} alt="" width={1000} height={1250} className="aspect-[4/5] rounded-3xl object-cover lg:rounded-[36px]" />
              <h3 className="display m-0 mt-6 text-[clamp(23px,2vw,28px)] leading-[1.1] text-balance">{k.t}</h3>
              <p className="m-0 mt-3 max-w-[40ch] text-[18px] leading-normal text-pretty">{k.b}</p>
              <p className="m-0 mt-3 text-[16px] text-muted-foreground">{k.which}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Button asChild size="xl"><a href="/look">{a.look}</a></Button>
          <p className="m-0 text-[16px] text-muted-foreground">{a.foot}</p>
        </div>
      </Panel>
      <Section id="test" labelledBy="try-h">
        <div className="grid items-center gap-x-20 gap-y-14 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <H2 id="try-h">{d.tryH}</H2>
            <Lede className="mt-6">{d.tryB}</Lede>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Button asChild size="xl"><a href="/xr?test">{d.tryCta}</a></Button>
              <a href="/docs/headsets" className="text-[18px]">{a.setup}</a>
            </div>
          </div>
          <figure className="m-0">
            <div className="on-night rounded-[32px] px-7 py-9 sm:px-10 sm:py-11 md:rounded-[40px]">
              <p className="display m-0 mb-8 max-w-[13ch] text-[clamp(30px,3.1vw,42px)] text-balance">{a.report.h}</p>
              <Ticks items={a.report.lines} />
            </div>
            <figcaption className="mt-4 text-[16px] text-muted-foreground">{a.report.foot}</figcaption>
          </figure>
        </div>
      </Section>
      <Section labelledBy="played-h" className="pt-0 md:pt-0">
        <div className="grid items-start gap-x-20 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
          <div className="lg:sticky lg:top-28">
            <H2 id="played-h" className="text-[clamp(32px,3.6vw,48px)]">{a.listH}</H2>
            <Lede className="mt-5">{a.listB}</Lede>
            <p className="m-0 mt-5 text-[16px] text-muted-foreground">{a.asOf(DAY(lang))}</p>
          </div>
          <div>
          <ul id="played" className="m-0 flex list-none flex-col border-b-2 border-border p-0">
            {list.map((h, i) => (
              <li key={h.id} ref={i === FIRST ? next : undefined} tabIndex={i === FIRST ? -1 : undefined} className={cn("grid grid-cols-[28px_1fr] items-start gap-x-4 gap-y-1 border-t-2 border-border py-4 outline-none sm:grid-cols-[28px_1fr_auto]", !all && i >= FIRST && "max-sm:hidden")}>
                <span aria-hidden="true" className="mt-0.5 grid size-7 place-items-center rounded-full bg-marigold text-[#2a1140]"><Check strokeWidth={3} className="size-4" /></span>
                <div>
                  <h3 className="m-0 text-[20px] leading-snug font-semibold">{h.name}</h3>
                  <p className="m-0 mt-0.5 text-[17px] text-muted-foreground">{a.opens[h.opens]}: {h.presses.map((p) => a.presses[p]).join(", ")}</p>
                </div>
                <p className="m-0 pt-0.5 text-[17px] text-muted-foreground tabular-nums max-sm:col-start-2">{a.rounds(h.rounds)}</p>
              </li>
            ))}
          </ul>
          {!all && <Button variant="outline" size="lg" className="mt-6 sm:hidden" aria-controls="played" onClick={() => setAll(true)}>{a.all(list.length)}</Button>}
          </div>
        </div>
      </Section>
    </>
  );
}
