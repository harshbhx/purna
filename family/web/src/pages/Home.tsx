// The home page, in the order a wife or a daughter needs it: her own kitchen table, what Purna is, why it happens (felt, not
// explained), that it's a known thing with a name, how a round goes, what they get afterwards, and only then who's behind it.
import { useEffect } from "react";
import { FlowerTile } from "@/components/brand/flower";
import { Cut } from "@/components/site/cut";
import { Device } from "@/components/site/device";
import { Notice } from "@/components/site/home/notice";
import { Story } from "@/components/site/home/story";
import { PickTable } from "@/components/site/home/pick-table";
import { NotifyForm } from "@/components/site/notify-form";
import { H2, Lede, Panel, Questions, Section, Still, Ticks } from "@/components/site/parts";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { FACTS, NAMED } from "@/lib/facts";
import { flowerFrom } from "@/lib/flower";
import { SIGN_IDS, type SignId } from "@/lib/site-text";
import type { KitName } from "@/lib/kit";

const SIGN_PICTURE: Record<SignId, KitName> = { plate: "plate", tea: "mug", pills: "pills", book: "book", clock: "clock", daisy: "drawing" };
/** Whoever recognises one gets to what's known about it, and what helps, in one press. The guides are in English, so only there. */
const SIGN_GUIDE: Record<SignId, string> = {
  plate: "eating-half-the-plate", tea: "eating-half-the-plate#what-it-looks-like-at-the-table", pills: "meals-pills-and-reading#pills", book: "meals-pills-and-reading#reading",
  clock: "how-therapists-test-for-neglect#copying-and-drawing", daisy: "how-therapists-test-for-neglect#copying-and-drawing",
};
const SIGN_WIDTH: Record<SignId, string> = { plate: "w-[60%]", tea: "w-[48%]", pills: "w-[24%]", book: "w-[76%]", clock: "w-[56%]", daisy: "w-[44%]" };
/** An example of twelve rounds: found on the left of six, and on the right of six. It goes up and down, as real ones do. */
const GARDEN: [number, number][] = [[1, 6], [2, 6], [1, 5], [3, 6], [2, 6], [3, 6], [4, 6], [3, 6], [5, 6], [4, 6], [5, 6], [6, 6]];

/** Links into the old one-page site, kept working: they're in emails people still have. */
const MOVED: Record<string, string> = {
  families: "/for-families", therapists: "/for-therapists", code: "/family", get: "/devices", glasses: "/devices", feedback: "/about#feedback",
  "feedback-list": "/about#feedback", research: "/docs/research", try: "/play", "try-round": "/play", read: "/for-therapists", limits: "#truth",
};
export function movedTo(hash: string): string | null {
  const h = hash.replace(/^#/, "");
  return h.startsWith("k=") ? `/family#${h}` : MOVED[h] ?? null;       // a family key in an old invite link
}

export function Home() {
  const { t } = useSite();
  useEffect(() => { const to = movedTo(location.hash); if (to) location.replace(to); }, []);
  return (
    <SiteFrame at="home" film>
      <Story />
      <Show />
      <Panel labelledBy="notice-h" id="notice-it">
        <H2 id="notice-h">{t.notice.h}</H2>
        <Lede className="mt-5 mb-10 md:mb-14">{t.notice.lede}</Lede>
        <Notice />
      </Panel>
      <Signs />
      <How />
      <Section labelledBy="table-h"><PickTable /></Section>
      <Garden />
      <Who />
      <People />
      <Truth />
      <OwnTable />
      <Section id="questions" labelledBy="faq-h">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.6fr]">
          <H2 id="faq-h">{t.faq.h}</H2>
          <Questions list={t.faq.list} />
        </div>
      </Section>
    </SiteFrame>
  );
}

/** The three things you get, on the three screens they're used on. */
function Show() {
  const { t } = useSite(), s = t.show;
  return (
    <Section labelledBy="show-h" className="pb-14 md:pb-20">
      <H2 id="show-h" className="mx-auto max-w-[18ch] text-center">{s.h}</H2>
      <div className="relative mx-auto mt-12 max-w-[1080px] md:mt-16">
        <Device kind="laptop" src="therapist" alt={s.therapist.alt} className="mx-auto w-full md:w-[76%]" />
        <Device kind="tablet" src="round" alt={s.round.alt} className="mt-6 w-full md:absolute md:bottom-[-5%] md:left-0 md:mt-0 md:w-[45%]" />
        <Device kind="phone" src="family" alt={s.family.alt} className="mx-auto mt-6 w-[62%] md:absolute md:right-[2%] md:bottom-[-9%] md:mt-0 md:w-[19.5%]" />
      </div>
      <div className="mt-12 grid gap-x-12 gap-y-9 md:mt-24 md:grid-cols-3">
        {[s.round, s.family, s.therapist].map((x) => (
          <div key={x.t}>
            <h3 className="display m-0 text-[28px]">{x.t}</h3>
            <p className="m-0 mt-2.5 max-w-[38ch] text-[19px] text-muted-foreground">{x.b}</p>
          </div>
        ))}
      </div>
      <p className="m-0 mt-8 text-[16px] text-muted-foreground">{s.example}</p>
    </Section>
  );
}

/** The same round on their own table, in a headset and through glasses: built, and waiting for the real thing. */
function OwnTable() {
  const { t } = useSite(), d = t.devices, seen = t.devicesPage.views;
  return (
    <section id="devices" aria-labelledby="devices-h" className="scroll-mt-24 px-3 py-1.5 md:px-4 md:py-2">
      <div className="panel on-petal">
        <div className="relative">
          {/* On a wide screen the words stand on the white wall in the picture, so they're night in dark mode too. */}
          <div className="wrap pt-16 pb-9 md:pt-24 lg:absolute lg:inset-x-0 lg:top-0 lg:z-10 lg:pt-[4vw] lg:pb-0 lg:text-[#2a1140]">
            <H2 id="devices-h" className="max-w-[13ch] lg:text-[clamp(44px,4.9vw,76px)]">{d.h}</H2>
            <p className="m-0 mt-4 max-w-[34ch] text-[20px] leading-[1.45] lg:mt-4 lg:max-w-[min(32vw,31ch)] lg:text-[clamp(17px,1.5vw,22px)]">{d.list.quest.line}</p>
          </div>
          <picture>
            <source media="(max-width: 700px)" type="image/avif" srcSet="/media/devices/own-tall.avif" width={1080} height={1100} />
            <source media="(max-width: 700px)" type="image/webp" srcSet="/media/devices/own-tall.webp" width={1080} height={1100} />
            <source type="image/avif" srcSet="/media/devices/own-wide-s.avif 1200w, /media/devices/own-wide.avif 2400w" sizes="100vw" />
            <img src="/media/devices/own-wide.webp" srcSet="/media/devices/own-wide-s.webp 1200w, /media/devices/own-wide.webp 2400w" sizes="100vw" alt="" width={2400} height={1324} loading="lazy" decoding="async" className="block h-auto w-full" />
          </picture>
        </div>
        <div className="wrap pt-4 pb-16 md:pb-24">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
            <Button asChild size="lg"><a href="/look">{t.devicesPage.any.look}</a></Button>
            <p className="m-0 max-w-[60ch] text-[16px] text-muted-foreground">{seen.quest}</p>
          </div>
          <div className="mt-14 grid items-start gap-x-16 gap-y-14 md:mt-20 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <figure className="m-0">
                <Still src="devices/specs" alt="" width={1400} height={933} className="aspect-[3/2] rounded-3xl object-cover md:rounded-[36px]" />
                <figcaption className="mt-3.5 text-[16px] text-muted-foreground">{seen.specs}</figcaption>
              </figure>
              <Lede className="mt-8">{d.lede}</Lede>
              <p className="m-0 mt-5 text-[19px]"><a href="/devices">{d.more}</a></p>
            </div>
            <div id="tell-me" className="scroll-mt-28"><h3 className="display m-0 mb-1.5 text-[28px]">{t.notify.h}</h3><p className="m-0 mb-7 text-[19px] text-muted-foreground">{t.notify.b}</p><NotifyForm /></div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Signs() {
  const { t, lang } = useSite(), s = t.signs;
  return (
    <Section labelledBy="signs-h">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <H2 id="signs-h">{s.h}</H2>
        <Lede>{s.lede}</Lede>
      </div>
      <ul className="m-0 mt-12 grid list-none grid-cols-2 gap-x-6 gap-y-10 p-0 md:mt-16 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-14">
        {SIGN_IDS.map((id) => (
          <li key={id} className="group relative">
            <div className="grid aspect-[5/4] place-items-center overflow-clip rounded-3xl bg-dusk md:rounded-[40px] dark:bg-night-raised">
              <Cut name={SIGN_PICTURE[id]} sizes="(min-width: 1024px) 28vw, 45vw" className={SIGN_WIDTH[id]} />
            </div>
            <p className="m-0 mt-4 max-w-[30ch] text-[18px] leading-[1.4] font-semibold md:text-[21px]">{lang === "en" ? <a href={`/guides/${SIGN_GUIDE[id]}`} className="font-semibold text-inherit decoration-foreground/35 after:absolute after:inset-0 after:rounded-3xl hover:decoration-current focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring">{s.list[id]}</a> : s.list[id]}</p>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-12 max-w-[60ch] text-[20px] md:mt-16 md:text-[22px]">{s.common} <a href="https://doi.org/10.1016/j.rehab.2020.10.010" className="text-[17px]">{s.source}</a></p>
      <p className="m-0 mt-3 max-w-[60ch] text-[20px] md:text-[22px]"><b className="font-semibold">{s.foot}</b></p>
    </Section>
  );
}

function How() {
  const { t } = useSite(), h = t.how;
  const pictures = ["how-whole", "how-bell"];
  return (
    <Panel on="night" id="how" labelledBy="how-h">
      <H2 id="how-h">{h.h}</H2>
      <Lede className="mt-5">{h.lede}</Lede>
      <ol className="m-0 mt-12 grid list-none gap-x-8 gap-y-14 p-0 md:mt-16 lg:grid-cols-3">
        {h.steps.map((x, i) => (
          <li key={x.t} className="flex flex-col">
            {i < 2 ? <Still src={`table/${pictures[i]}`} alt={x.alt} width={1200} height={960} className="aspect-[5/4] rounded-3xl object-cover md:rounded-[36px]" />
              : <div role="img" aria-label={x.alt} className="grid aspect-[5/4] place-items-center rounded-3xl bg-night-raised p-[9%] md:rounded-[36px]"><div className="aspect-square h-full"><FlowerTile petals={flowerFrom(4, 6, 6, 6)} className="size-full rounded-none !bg-transparent !p-0" /></div></div>}
            <h3 className="display m-0 mt-6 text-[clamp(26px,2.4vw,32px)]">{x.t}</h3>
            <p className="m-0 mt-2.5 max-w-[40ch] text-[19px] text-muted-foreground">{x.b}</p>
          </li>
        ))}
      </ol>
      <Button asChild size="xl" className="mt-12"><a href="/play">{h.cta}</a></Button>
    </Panel>
  );
}

function Garden() {
  const { t } = useSite(), g = t.garden;
  return (
    <Panel labelledBy="garden-h">
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1fr_1fr]">
        <H2 id="garden-h" className="text-[clamp(44px,6.4vw,92px)]">{g.h}</H2>
        <Lede>{g.b}</Lede>
      </div>
      <figure className="m-0 mt-12 md:mt-16">
        <div role="img" aria-label={g.alt} className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 sm:gap-3.5 xl:grid-cols-12 xl:gap-2.5">
          {GARDEN.map(([l, r], i) => <FlowerTile key={i} petals={flowerFrom(l, 6, r, 6)} />)}
        </div>
        <figcaption className="mt-5 flex flex-wrap justify-between gap-x-10 gap-y-2 text-[17px]"><span className="font-semibold">{g.first}</span><span className="font-semibold xl:order-3">{g.last}</span><span className="max-w-[64ch] text-muted-foreground max-xl:w-full">{g.caption}</span></figcaption>
      </figure>
    </Panel>
  );
}

/** Two doors: the people at home, and the people who treat them. */
function Who() {
  const { t } = useSite(), w = t.who;
  return (
    <section className="grid gap-3 px-3 py-1.5 md:grid-cols-2 md:gap-4 md:px-4 md:py-2">
      <a href="/for-families" className="panel on-petal group flex min-h-[420px] flex-col justify-between gap-10 p-7 text-foreground no-underline md:min-h-[540px] md:p-12">
        <div><h2 className="display m-0 max-w-[12ch] text-[clamp(36px,4.2vw,60px)]">{w.familiesT}</h2><p className="m-0 mt-5 max-w-[36ch] text-[20px]">{w.familiesB}</p></div>
        <span className="text-[21px] font-semibold underline decoration-2 underline-offset-[7px] group-hover:decoration-marigold">{w.familiesL}</span>
        <Cut name="mug" sizes="30vw" className="!absolute right-[-3%] bottom-[-3%] -z-10 w-[42%] md:w-[46%]" />
      </a>
      <a href="/for-therapists" className="panel on-night group flex min-h-[420px] flex-col justify-between gap-10 p-7 no-underline md:min-h-[540px] md:p-12">
        <div><h2 className="display m-0 max-w-[12ch] text-[clamp(36px,4.2vw,60px)] text-white">{w.therapistsT}</h2><p className="m-0 mt-5 max-w-[38ch] text-[20px] text-night-muted">{w.therapistsB}</p></div>
        <span className="text-[21px] font-semibold text-white underline decoration-marigold decoration-2 underline-offset-[7px] max-lg:order-last lg:max-w-[36%]">{w.therapistsL}</span>
        <Trail />
      </a>
    </section>
  );
}

/** A search over the table, as the therapist sees it: found in order, two still waiting on the left. On a phone and a tablet it has a
 *  place of its own above the link, because in most languages the link is long enough to run into it. */
function Trail() {
  const pts = [[330, 96], [372, 178], [300, 214], [236, 120], [268, 292], [180, 236], [352, 306]], missed = [[92, 116], [64, 262]];
  return (
    <svg viewBox="0 0 440 380" aria-hidden="true" className="-z-10 -mt-6 -mr-10 -mb-4 w-[72%] self-end lg:absolute lg:right-[-3%] lg:bottom-[-7%] lg:m-0 lg:w-[min(62%,380px)]">
      <rect x="10" y="40" width="420" height="320" rx="34" fill="#3b1f58" />
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" opacity="0.75" />
      {pts.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="17" fill="#ffb11a" /><text x={x} y={y + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#2a1140">{i + 1}</text></g>)}
      {missed.map(([x, y]) => <circle key={x} cx={x} cy={y} r="17" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="7 6" />)}
    </svg>
  );
}

function People() {
  const { t } = useSite(), p = t.people;
  return (
    <Section labelledBy="people-h">
      <H2 id="people-h">{p.h}</H2>
      <p className="m-0 mt-8 max-w-[40ch] font-display text-[clamp(25px,2.9vw,40px)] leading-[1.25] font-medium tracking-[-0.012em] text-pretty">{p.body({ emails: FACTS.emails, countries: FACTS.countries, repliers: FACTS.repliers, changes: FACTS.feedbackPrs })}</p>
      <h3 className="m-0 mt-12 font-sans text-[18px] font-semibold tracking-normal">{p.thanks}</h3>
      <ul lang="en" className="m-0 mt-4 grid list-none grid-cols-2 gap-x-6 gap-y-5 p-0 sm:gap-x-10 lg:grid-cols-4">
        {NAMED.map((x) => <li key={x.name} className="text-[18px] leading-snug"><b className="block font-semibold">{x.name}</b><span className="text-muted-foreground">{x.place}</span></li>)}
      </ul>
      <p className="m-0 mt-8 max-w-[66ch] text-[17px] text-muted-foreground">{p.caveat} <a href="/about#feedback" className="sm:whitespace-nowrap">{p.more}</a></p>
    </Section>
  );
}

function Truth() {
  const { t } = useSite(), x = t.truth;
  return (
    <Panel labelledBy="truth-h">
      <H2 id="truth-h">{x.h}</H2>
      <div className="mt-12 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <div><h3 className="display m-0 mb-5 text-[28px]">{x.known}</h3><Ticks items={x.knownItems} /></div>
        <div>
          <h3 className="display m-0 mb-5 text-[28px]">{x.unknown}</h3>
          <ul className="m-0 flex list-none flex-col gap-3.5 p-0 text-[19px]">
            {x.unknownItems.map((u) => <li key={u} className="flex items-start gap-3"><span aria-hidden="true" className="mt-[5px] size-[22px] shrink-0 rounded-full border-[2.5px] border-dashed border-input" /><span>{u}</span></li>)}
          </ul>
        </div>
      </div>
      <p className="m-0 mt-12 text-[21px]"><b className="font-semibold">{x.next}</b> <a href="/pilot">{x.nextLink}</a></p>
    </Panel>
  );
}
