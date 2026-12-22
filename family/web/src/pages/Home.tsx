// The home page: what neglect is, what a round is like, which screens it runs on, who it's for, and what isn't known.
// It opens on the table itself. The right half is lit, the left is dark, and the page does what the game does.
import { ArrowRight, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { FamilyPreview, SearchPreview } from "@/components/site/previews";
import { DeviceList } from "@/components/site/device-list";
import { LampTable } from "@/components/site/lamp-table";
import type { Mood } from "@/components/site/lamp-table/motion";
import { LineTest } from "@/components/site/line-test";
import { H2, Lede, Midline, Section, Still } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { FACTS, NAMED } from "@/lib/facts";
import { inHeadset, startHref } from "@/lib/start";
import { cn } from "@/lib/utils";

/** Links into the old one-page site, kept working: they're in emails people still have. */
const MOVED: Record<string, string> = {
  families: "/for-families", therapists: "/for-therapists", code: "/family", get: "/devices", glasses: "/devices", feedback: "/about#feedback",
  "feedback-list": "/about#feedback", research: "/docs#research", try: "/play", "try-round": "/play", read: "/for-therapists", limits: "#truth",
};
export function movedTo(hash: string): string | null {
  const h = hash.replace(/^#/, "");
  return h.startsWith("k=") ? `/family#${h}` : MOVED[h] ?? null;       // a family key in an old invite link
}

export function Home() {
  const { t } = useSite();
  useEffect(() => {
    const to = movedTo(location.hash);
    if (to) location.replace(to);
  }, []);
  return (
    <SiteFrame at="home" over>
      <Hero />
      <Section labelledBy="neglect-h">
        <div className="grid gap-x-16 gap-y-14 lg:grid-cols-[1.02fr_1fr] lg:items-start">
          <div>
            <H2 id="neglect-h">{t.neglect.h}</H2>
            <p className="m-0 mt-7 max-w-[44ch] text-[21px] leading-[1.5] md:text-[24px]">{t.neglect.p1}</p>
            <p className="m-0 mt-5 max-w-[54ch] text-[18px] text-muted-foreground">{t.neglect.p2} (<a href="https://ueaeprints.uea.ac.uk/id/eprint/78250/1/Accepted_Manuscript.pdf">{t.neglect.source}</a>)</p>
          </div>
          <div className="lg:pt-3"><LineTest /></div>
        </div>
      </Section>
      <Midline at={64} />
      <Section id="how" labelledBy="how-h">
        <div className="flex flex-col gap-5">
          <H2 id="how-h">{t.how.h}</H2>
          <Lede>{t.how.lede}</Lede>
        </div>
        <ol className="m-0 mt-12 grid list-none gap-x-8 gap-y-12 p-0 md:mt-16 md:grid-cols-3">
          {t.how.steps.map((s, i) => (
            <li key={s.t} className="flex flex-col">
              <Still src={`how/${["lamps", "bell", "search"][i]}`} alt={s.alt} width={1080} height={1080} className="aspect-square rounded-2xl" />
              <h3 className="m-0 mt-6 text-[23px] leading-snug font-semibold">{s.t}</h3>
              <p className="m-0 mt-2 max-w-[42ch] text-[17px] text-muted-foreground">{s.b}</p>
            </li>
          ))}
        </ol>
        <Button asChild size="lg" className="mt-12"><a href={startHref()} className="no-underline">{t.how.cta}</a></Button>
      </Section>
      <Midline at={59} />
      <Section id="devices" labelledBy="devices-h">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.18fr]">
          <div>
            <H2 id="devices-h">{t.devices.h}</H2>
            <Lede className="mt-6">{t.devices.lede}</Lede>
            <h3 className="m-0 mt-10 text-[23px] font-semibold">{t.devices.nowT}</h3>
            <p className="m-0 mt-1.5 max-w-[40ch] text-[17px] text-muted-foreground"><b className="font-semibold text-success">{t.devices.now}.</b> {t.devices.nowB}</p>
            <Button asChild size="lg" className="mt-6"><a href={startHref()} className="no-underline">{t.hero.start}</a></Button>
          </div>
          <div>
            <h3 className="m-0 mb-4 text-[17px] font-semibold text-muted-foreground">{t.devices.soon}</h3>
            <DeviceList />
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
              <TextLink href="/devices#tell-me">{t.notify.h}</TextLink>
              <TextLink href="/devices">{t.devices.more}</TextLink>
            </div>
          </div>
        </div>
      </Section>
      <Midline at={55} />
      <Section>
        <div className="grid gap-x-14 gap-y-16 lg:grid-cols-2 lg:grid-rows-[auto_auto] lg:gap-y-10">
          <Half h={t.who.familiesT} b={t.who.familiesB} href="/for-families" link={t.who.familiesL}><FamilyPreview label={t.who.familyAlt} /></Half>
          <Half h={t.who.therapistsT} b={t.who.therapistsB} href="/for-therapists" link={t.who.therapistsL}><SearchPreview label={t.who.therapistAlt} /></Half>
        </div>
      </Section>
      <Midline at={52} />
      <Section id="people" labelledBy="people-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.18fr]">
          <div>
            <H2 id="people-h">{t.people.h}</H2>
            <p className="m-0 mt-6 max-w-[48ch] text-[19px] leading-[1.55] text-muted-foreground">{t.people.body({ emails: FACTS.emails, countries: FACTS.countries, repliers: FACTS.repliers, changes: FACTS.feedbackPrs })}</p>
            <TextLink href="/about#feedback" className="mt-6">{t.people.more}</TextLink>
          </div>
          <div>
            <h3 className="m-0 text-[17px] font-semibold text-muted-foreground">{t.people.thanks}</h3>
            <ul className="m-0 mt-4 grid list-none gap-x-8 gap-y-5 p-0 sm:grid-cols-2">
              {NAMED.map((p) => <li key={p.name}><span className="block text-[19px] leading-snug font-semibold">{p.name}</span><span className="block text-[16px] text-muted-foreground">{p.place}</span></li>)}
            </ul>
            <p className="m-0 mt-8 max-w-[58ch] text-[16px] text-muted-foreground">{t.people.caveat}</p>
          </div>
        </div>
      </Section>
      <Midline at={50} />
      <Section id="truth" labelledBy="truth-h">
        <H2 id="truth-h">{t.truth.h}</H2>
        <div className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">
          {([[t.truth.known, t.truth.knownItems], [t.truth.unknown, t.truth.unknownItems]] as [string, string[]][]).map(([h, items]) => (
            <div key={h}>
              <h3 className="m-0 text-[23px] font-semibold">{h}</h3>
              <ul className="m-0 mt-4 flex list-none flex-col gap-4 p-0 text-[18px]">{items.map((x) => <li key={x} className="max-w-[52ch]">{x}</li>)}</ul>
            </div>
          ))}
        </div>
        <p className="m-0 mt-14 text-[21px] font-semibold md:text-[24px]">{t.truth.next} <a href="/for-therapists#pilot">{t.truth.nextLink}</a></p>
      </Section>
    </SiteFrame>
  );
}

function Hero() {
  const { t, lang } = useSite();
  const [mood, setMood] = useState<Mood>("waiting");
  const [headset] = useState(inHeadset);
  return (
    <section aria-labelledby="hero-h" className="hero band-night relative isolate overflow-hidden">
      <LampTable alt={t.hero.picture} onMood={setMood} className="-z-10" />
      <div aria-hidden="true" className="hero-shade pointer-events-none absolute inset-0 -z-10" />
      <div className="wrap pointer-events-none pt-[clamp(92px,12.5vh,168px)] pb-3 [&_a]:pointer-events-auto">
        {/* "Look left." is short; the other languages need a size smaller to keep their longest word on a phone. */}
        <h1 id="hero-h" className={cn("display m-0 tracking-[-0.024em]", lang === "en" ? "text-[clamp(66px,min(11vw,19vh),152px)] leading-[0.94]" : "max-w-[9em] text-[clamp(48px,min(8.4vw,14vh),116px)] leading-[1]")}>{t.hero.look} {t.hero.left}</h1>
        <p className="m-0 mt-6 max-w-[34ch] text-[19px] leading-[1.45] text-[oklch(0.93_0.012_85)] sm:max-w-[40ch] md:mt-8 md:text-[23px]">{t.hero.body}</p>
        <div className="mt-7 flex flex-wrap items-center gap-3 md:mt-8">
          <Button asChild variant="flame" size="xl" className="max-sm:min-h-14 max-sm:px-6"><a id="start" href={startHref()} className="no-underline">{headset ? t.hero.startXr : t.hero.start}</a></Button>
          <Button asChild variant="night" size="xl" className="px-6 max-sm:min-h-14 max-sm:px-4 max-sm:text-[17px]"><a id="film" href={FACTS.video} className="no-underline"><Play aria-hidden="true" className="!size-5" />{t.hero.film}</a></Button>
        </div>
        <p className="m-0 mt-4 max-w-[36ch] text-[16px] text-[oklch(0.9_0.012_85)] sm:max-w-none md:mt-5">{t.hero.ready}</p>
      </div>
      <div className="wrap pointer-events-none flex flex-col gap-1.5 self-end pb-5 text-[15px] md:flex-row md:items-end md:justify-between md:gap-8 md:pb-7 md:text-[16px]">
        <p id="hero-caption" className="m-0 max-w-[52ch] font-semibold">{mood === "waiting" ? t.hero.tap : mood === "whole" ? t.hero.whole : t.hero.bell}</p>
        <p id="honest-label" className="m-0 max-w-[60ch] text-[oklch(0.86_0.012_85)]">{t.hero.honest}</p>
      </div>
    </section>
  );
}

function Half({ h, b, href, link, children }: { h: string; b: string; href: string; link: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-y-10 lg:row-span-2 lg:grid-rows-subgrid">
      <div>
        <h2 className="display m-0 text-[clamp(30px,3.4vw,42px)] leading-[1.08]">{h}</h2>
        <p className="m-0 mt-4 max-w-[46ch] text-[19px] leading-[1.55] text-muted-foreground">{b}</p>
        <TextLink href={href} className="mt-5">{link}</TextLink>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function TextLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return <a href={href} className={cn("flex w-fit items-center gap-2 text-[18px] font-semibold underline-offset-[5px]", className)}>{children}<ArrowRight aria-hidden="true" className="size-[18px]" /></a>;
}
