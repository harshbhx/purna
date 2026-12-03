import { ArrowLeftRight, BellRing, ChevronDown, CirclePlay, Clock, Eye, Glasses, Hand, Languages, Link2, Lock, MessageSquareOff, MonitorPlay, Pause, Printer, Route, Send, Shapes, ShieldCheck, Smartphone, Trash2, ZoomIn } from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { DuskSky } from "@/components/purna/dusk-sky";
import { NightTable } from "@/components/purna/night-table";
import { Replay } from "@/components/purna/replay";
import { SessionCard } from "@/components/purna/session-card";
import { SessionStory } from "@/components/purna/session-story";
import { SiteFooter } from "@/components/purna/site-footer";
import { SiteHeader } from "@/components/purna/site-header";
import { ThreeSearchers } from "@/components/purna/three-searchers";
import { TrendChart } from "@/components/purna/trend-chart";
import { ViewWindow } from "@/components/purna/view-window";
import { GlowCard } from "@/components/purna/glow-card";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { fix, fmtDate } from "@/lib/format";
import { progress, toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { SkipLink } from "@/components/purna/skip-link";
import { TryRound } from "@/components/purna/try-round";
import { FACTS, FEEDBACK } from "@/lib/facts";
import { cn } from "@/lib/utils";

/** How many replies show before "Show all". */
const FEATURED = 3;

function Section({ id, labelledBy, className, wide, children }: { id?: string; labelledBy: string; className?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn("relative", className)}>
      <div className={cn("mx-auto px-5 py-20 md:py-28", wide ? "max-w-7xl" : "max-w-6xl")}>{children}</div>
    </section>
  );
}

function H2({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return <h2 id={id} className={cn("display m-0 max-w-[18ch] text-[36px] leading-[1.05] font-semibold tracking-[-0.04em] text-balance md:text-[52px]", className)}>{children}</h2>;
}

function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-5 mb-0 max-w-[56ch] text-[18px] leading-relaxed text-muted-foreground md:text-[19px]", className)}>{children}</p>;
}

export function Landing({ demo, onPaired, onExample }: { demo: SessionJson[]; onPaired: (key: string) => void; onExample: () => void }) {
  const reduce = useReducedMotion();
  const recent = useMemo(() => demo.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), [demo]);
  const healthy = demo.find((s) => s.near.leftHits === s.near.leftTotal && s.near.fpChipLeft === 0) ?? demo[0];
  const neglect = demo.find((s) => s.near.leftHits < s.near.leftTotal) ?? demo[0];
  const prog = progress(recent);
  const [allReplies, setAllReplies] = useState(false);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function pair(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) return setErr("Type the code shown on the glasses, like DIYA-7K3P.");
    if (!name.trim()) return setErr("Type what you call them, like Papa or Ramesh.");
    setBusy(true);
    try {
      const r = await api<{ familyKey: string }>("/pair", { method: "POST", body: { code, name } });
      setErr("");
      onPaired(r.familyKey);
    } catch (x) {
      setErr((x as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    { title: "Put the glasses on", icon: <Glasses />, content: "Someone at home starts it in ten seconds and picks Easy, Standard or Hard. Nothing is shared unless they turn sharing on.", img: "/media/lens/patient-and-family.jpg", alt: "Lens Studio Preview of Purna: on the left, what the patient sees, clay diyas on a table; on the right, what the family sees, a person in glasses at the same table." },
    { title: "Light the whole diyas", icon: <Hand />, content: "Clay diyas appear across the real dining table (or tea cups, or apples). A pinch lights a whole one. Chipped ones are left alone.", img: "/media/lens/lens-pinch.jpg", alt: "Lens Studio Preview of Purna: clay diyas on a round table, two of them lit after a pinch." },
    { title: "A hint from the quiet side, never the answer", icon: <BellRing />, content: "Stuck for six seconds? A soft bell rings from the side they miss, usually the left, and a gentle beam sweeps there. It points to the side, not to a diya, so the searching stays theirs.", img: "/media/lens/lens-turn-left.jpg", alt: "Lens Studio Preview of Purna: the view turned to the left of the table, where the beam has drawn attention." },
    { title: "See their own search", icon: <Route />, content: "A glowing thread replays the order they found the diyas. The ones they missed show where they were.", img: "/media/lens/lens-replay.jpg", alt: "Lens Studio Preview of Purna: a glowing thread joins the diyas in the order they were found." },
    { title: "Send it home", icon: <Send />, content: "One pinch sends the session to the family page. New glasses show a code like DIYA-7K3P, typed in once.", img: "/media/lens/lens-report.jpg", alt: "Lens Studio Preview of Purna: the report card floating over the table, 5 of 6 found on the left and 6 of 6 on the right, labelled practice result, not a diagnosis." },
  ];

  const reasons = [
    { t: "They see their own search", b: "People with neglect often don’t know what they missed. Showing patients where they looked during search improved neglect and self-awareness in a crossover study.", src: "Kobe University", href: "https://da.lib.kobe-u.ac.jp/da/kernel/D1008330/D1008330.pdf" },
    { t: "Movement only drifts toward the quiet side", b: "Following motion toward the neglected side reduces neglect; motion away from it may make it worse. Purna’s warm-up only ever moves that way, and tests check it for both sides.", src: "Review", href: "https://www.elsevier.es/es-revista-international-journal-clinical-health-psychology-355-articulo-virtual-reality-eye-movement-training-S1697260025000870" },
    { t: "Some diyas are chipped", b: "Neglect can be about one side of each object, not only one side of your space. Shapes with a gap on one side tell the two apart, as in the Ota and Apples tests.", src: "Ota et al.", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3358702" },
    { t: "The family watches, the therapist decides", b: "Family-led rehabilitation didn’t reduce death or dependency in India’s ATTEND trial. Purna gives families visibility and leaves therapy to the therapist.", src: "Lancet, 2017", href: "https://researchonline.lshtm.ac.uk/4052645" },
  ];

  const privacy = [
    { icon: <Glasses />, t: "Nothing identifying leaves the glasses", b: "No name, face, camera image or location. The family types the name they use at home." },
    { icon: <Lock />, t: "Keys kept as fingerprints", b: "Family keys and doctor links are stored only as one-way hashes, so even a copy of the database can’t open a page." },
    { icon: <Clock />, t: "Doctor links expire", b: "Seven days by default, and you can stop one at any time." },
    { icon: <Trash2 />, t: "One button deletes it all", b: "Sessions, notes, links and the paired glasses, gone for good." },
  ];

  const more = [
    { icon: <ArrowLeftRight />, t: "Left or right", b: "Set for the side that’s harder to notice. Hints, the beam and the warm-up follow." },
    { icon: <Shapes />, t: "Lamps, cups or apples", b: "Pick what feels familiar at home. The task and every number stay the same." },
    { icon: <MessageSquareOff />, t: "No reading, no speech", b: "Nothing in the Lens needs words, so it suits people with aphasia, in any language." },
    { icon: <Languages />, t: "Family site in five languages", b: "English, Español, Français, Português and हिन्दी for the family’s screens." },
    { icon: <Pause />, t: "Rest when tired", b: "An open palm pauses. A break after 10 minutes. Fine, tired or dizzy after each session shapes the next." },
    { icon: <Eye />, t: "Look to light", b: "Can’t pinch? Rest your view on a lamp for a moment and it lights." },
    { icon: <ZoomIn />, t: "Large and clear", b: "Bigger lamps, a brighter table and a louder bell for low vision or hearing." },
    { icon: <Printer />, t: "One page for the therapist", b: "Every number, the trend and the latest search, printed on a single A4 page." },
  ];

  return (
    <div id="landing" className="bg-background">
      <SkipLink />
      <SiteHeader onExample={onExample} />
      <main id="main" tabIndex={-1} className="outline-none">
        {/* Hero: "Look left." under a dusk sky, lamplight rising from the left; below it, the night table on a lit stage. */}
        <section id="top" aria-labelledby="hero-h" className="relative -mt-[76px] overflow-hidden pt-[76px]">
          <DuskSky />
          <div className="relative z-[2] mx-auto max-w-6xl px-5 pt-12 text-center md:pt-20">
            <p className="chip glass mx-auto m-0 mb-8 w-fit text-foreground/90">
              <span aria-hidden="true" className="size-2 rounded-full bg-flame shadow-[0_0_12px_2px_var(--glow)]" />
              A Lens for Snap Spectacles, free and open source
            </p>
            <h1 id="hero-h" className="display m-0 font-semibold">
              <span className="block text-[clamp(64px,18vw,168px)] leading-[0.9] font-semibold tracking-[-0.06em]">
                <span className="hook-word">Look</span> <span className="hook-word hook-left">left.</span>
              </span>
              <span className="mt-5 block text-[24px] leading-[1.15] font-medium tracking-[-0.03em] text-balance text-foreground/75 sm:text-[30px] md:mt-7 md:text-[38px]">Practice noticing the left side, at home.</span>
            </h1>
            <p className="mx-auto mt-6 mb-0 max-w-[50ch] text-[18px] leading-relaxed text-foreground/80 md:text-[20px]">
              After a stroke, many people stop noticing one side of the world. Purna is a Lens for Snap Spectacles: clay lamps appear on their own table, and a soft bell from the side they miss helps them look that way.
            </p>
            <div className="hero-actions mt-9 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-full px-7"><a id="try-round-link" href="#try" className="no-underline">Try a round</a></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-6"><a id="watch-video" href={FACTS.video} rel="noreferrer" className="no-underline"><CirclePlay aria-hidden="true" />Watch the 3-minute video</a></Button>
            </div>
            <p className="hero-actions mt-5 mb-0 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[16px]">
              <button type="button" className="link-btn" onClick={onExample}>See an example</button>
              <a href="#code" className="inline-flex min-h-6 items-center">I have a code</a>
              <a id="try-table" href="/play" className="inline-flex min-h-6 items-center">Play the full table</a>
            </p>
          </div>

          <div className="relative z-[2] mx-auto mt-14 max-w-[940px] px-4 pb-16 md:mt-16 md:pb-20">
            <div className="stage-tilt glow-under">
              <div className="lamp-edge rounded-[34px] p-2 shadow-[0_60px_120px_-50px_var(--shade)]">
                <div className="band-night grain overflow-hidden rounded-[27px] p-4 md:p-6">
                  <div className="relative z-[2] flex items-center justify-between px-1 pb-3 text-[13.5px] text-night-muted">
                    <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-flame shadow-[0_0_10px_var(--flame)]" aria-hidden="true" />Through the glasses</span>
                    <span>Standard, 6 s hints</span>
                  </div>
                  <div className="relative z-[2]"><NightTable session={healthy} /></div>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-col items-stretch gap-3 md:flex-row md:items-center md:justify-between">
              <figure className="glass m-0 flex items-center gap-3 rounded-2xl p-1.5 pr-4 text-left shadow-[0_24px_50px_-30px_var(--shade)] md:max-w-[360px]">
                <video src="/media/glasses-view.mp4" poster="/media/glasses-view.jpg" width={540} height={540} muted loop playsInline autoPlay={!reduce} preload="metadata" aria-hidden="true" className="block size-[76px] shrink-0 rounded-[11px] object-cover" />
                <figcaption className="text-[13.5px] leading-snug text-muted-foreground"><span className="block font-semibold text-foreground">The real Lens</span>recorded in Lens Studio Preview, not yet on the glasses</figcaption>
              </figure>
              <p id="honest-label" className="glass m-0 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-left text-[14.5px] leading-snug text-foreground/90 md:max-w-[480px]">
                <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-link" aria-hidden="true" />
                <span>A practice tool, not a medical device. Not yet tried with patients. Free and open source; nothing is for sale. <a href="/docs#safety">Read the safety guide</a></span>
              </p>
            </div>
          </div>
        </section>

        {/* Who shaped it, in one line, right under the fold. */}
        <div className="relative z-[2] mx-auto max-w-6xl px-5">
          <p className="m-0 flex flex-col gap-x-3 gap-y-1.5 border-y border-border py-5 text-[15.5px] text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center">
            <span className="font-semibold text-foreground">{FACTS.emails} emails</span>
            <span aria-hidden="true" className="hidden text-link sm:inline">to</span>
            <span className="font-semibold text-foreground">{FACTS.repliers} researchers and clinicians who wrote back</span>
            <span aria-hidden="true" className="hidden text-link sm:inline">to</span>
            <span className="font-semibold text-foreground">{FACTS.feedbackPrs} changes to Purna</span>
            <a href="#feedback" className="sm:ml-auto">Read what they said</a>
          </p>
        </div>

        {/* Try a round */}
        <Section id="try" labelledBy="try-h">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-end">
            <H2 id="try-h">Try a round, and read it like a therapist</H2>
            <Lede className="lg:mt-0">Twelve lamps, six of them whole. Light the whole ones with a tap, a click or the keyboard. Then see the same summary a therapist gets after a real session on the glasses.</Lede>
          </div>
          <div className="glow-under mt-12">
            <div className="lamp-edge rounded-[30px] p-4 shadow-[var(--raise)] md:p-6"><TryRound /></div>
          </div>
        </Section>

        {/* Problem */}
        <Section labelledBy="problem-h" className="band-dusk">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
            <H2 id="problem-h" className="md:text-[60px]">After a stroke, half the world can go quiet.</H2>
            <div className="flex flex-col gap-5 text-[18px] leading-relaxed text-foreground/85 lg:pt-3">
              <p className="m-0">Many people who have a stroke on the right side of the brain stop noticing things on their left. They leave half the plate, miss the first words of a line, bump the left door frame. Their eyes work. Their attention doesn’t, and they usually don’t know it. Less often, a stroke on the left side does the same to the right.</p>
              <p className="m-0">It’s called spatial neglect. Therapists train it with paper scanning sheets in the clinic, a few times a month. Purna brings that practice home, for either side, and measures it.</p>
            </div>
          </div>
          <dl className="mt-16 grid gap-y-10 border-t border-border pt-10 sm:grid-cols-3 sm:divide-x sm:divide-border">
            {[
              { n: "12 million", label: "new strokes a year worldwide; one in four adults will have one", src: "World Stroke Organization", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11786524/" },
              { n: "40%", label: "of right-hemisphere strokes are followed by neglect, roughly, and about 20% of left-hemisphere ones", src: "UEA review", href: "https://ueaeprints.uea.ac.uk/id/eprint/78250/1/Accepted_Manuscript.pdf" },
              { n: "4 min", label: "a day of practice at the dining table, started by the family in ten seconds", src: "Purna", href: "#how" },
            ].map((f, i) => (
              <div key={f.src} className={cn("sm:px-8", i === 0 && "sm:pl-0")}>
                <dt className="sr-only">{f.src}</dt>
                <dd className="m-0">
                  <span className="display block text-[52px] leading-none font-semibold tabular-nums md:text-[64px]">{f.n}</span>
                  <span className="mt-4 block max-w-[30ch] text-[15.5px] leading-relaxed text-muted-foreground">{f.label} (<a href={f.href}>{f.src}</a>)</span>
                </dd>
              </div>
            ))}
          </dl>
          <ul aria-label="Made for more people" className="mt-16 grid list-none grid-cols-2 gap-x-5 gap-y-8 p-0 sm:gap-x-8 lg:grid-cols-4">
            {more.map((x) => (
              <li key={x.t} className="flex flex-col gap-3">
                <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-xl bg-[color-mix(in_oklch,var(--flame)_16%,var(--card))] text-link shadow-[0_0_0_1px_var(--edge)] [&_svg]:size-5">{x.icon}</span>
                <span><span className="block text-[15.5px] font-semibold sm:text-[16.5px]">{x.t}</span><span className="mt-1 block text-[14px] leading-relaxed text-muted-foreground sm:text-[15px]">{x.b}</span></span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Why glasses */}
        <Section id="glasses" labelledBy="glasses-h">
          <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <H2 id="glasses-h">Why glasses, and not a tablet</H2>
              <Lede>Neglect is about the space around you, so the practice belongs in that space. Each thing good AR does is something this task needs.</Lede>
              <div className="raised mt-10 rounded-3xl p-5"><ViewWindow /></div>
            </div>
            <ol className="m-0 grid list-none gap-0 p-0">
              {[
                { t: "It shares your view", b: "The lamps sit on the person's real dining table, so finding the left ones takes a real turn of the head toward the real left. A screen held in front of the face moves with it." },
                { t: "It draws in the world", b: "Lamps are life-size and stay where they are put. The glasses draw in a narrow window, so the head has to travel, and the glasses measure how far it turned." },
                { t: "It leaves your body free", b: "No controller and no stylus. A pinch lights a lamp, and for a hand that can't pinch, looking at a lamp for a moment does the same. The bell comes from the side that is missed." },
              ].map((x, i) => (
                <li key={x.t} className={cn("py-7", i > 0 && "border-t border-border")}>
                  <h3 className="display m-0 text-[26px] leading-snug font-semibold">{x.t}</h3>
                  <p className="mt-2 mb-0 max-w-[52ch] text-[17px] leading-relaxed text-foreground/80">{x.b}</p>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        {/* Session, told with the real Lens */}
        <Section id="how" labelledBy="how-h" className="band-dusk">
          <H2 id="how-h">A session at the table</H2>
          <Lede className="mb-16">No score, no timer, no failure sounds. Just lamps to light, and a hint from the quiet side when they need one.</Lede>
          <SessionStory steps={steps} />
        </Section>

        {/* Reading a session */}
        <Section id="read" labelledBy="read-h">
          <H2 id="read-h">Three ways to search the same table</H2>
          <Lede className="mb-12">One layout, three simulated searchers, run through the real Purna engine. Switch between them to see what each measure catches. These are scripted players, not patients.</Lede>
          <ThreeSearchers />
        </Section>

        {/* Families */}
        <Section id="families" labelledBy="fam-h" className="band-dusk">
          <div className="grid items-center gap-16 lg:grid-cols-[1fr_1fr] [&>*]:min-w-0">
            <div>
              <H2 id="fam-h">What the family sees</H2>
              <Lede className="mb-9">Children who live in another city can follow every session, without reading a chart.</Lede>
              <ul className="m-0 flex list-none flex-col gap-4 p-0 text-[17px]">
                {["One plain sentence for every session", "The left and right side as two bars", "A trend line that shows the left side coming back", "A gentle reminder after three quiet days, never a notification", "Brothers and sisters join with one invite link"].map((t) => (
                  <li key={t} className="flex items-start gap-3.5"><span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-flame shadow-[0_0_10px_var(--glow)]" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="glow-under flex justify-center">
              <div id="family-preview" aria-label="Example of the family page" className="w-full max-w-[370px] rounded-[44px] border-[10px] border-[oklch(0.2_0.03_280)] bg-background p-5 shadow-[0_50px_90px_-40px_var(--shade)] ring-1 ring-[var(--edge)] lg:rotate-[2deg]">
                <p className="m-0 text-[13px] text-muted-foreground">Example</p>
                <p className="display m-0 mt-0.5 mb-4 text-[26px] font-semibold">Papa’s practice</p>
                <SessionCard c={toCard(recent[0])} />
                <div className="mt-4 rounded-2xl border border-border bg-card p-3">
                  <p className="m-0 mb-1 text-[13px] font-semibold">Over {recent.length} sessions</p>
                  <TrendChart points={recent.slice().reverse().map((s) => ({ date: s.startedAt, left: s.near.leftHits / s.near.leftTotal, right: s.near.rightHits / s.near.rightTotal }))} height={170} />
                </div>
                <div className="mt-4 rounded-2xl bg-warn-bg p-3.5 text-[14px] leading-relaxed text-warn"><b className="font-semibold">Note from the therapist</b><br />Good progress on the left. Keep hints at 6 s; try Hard on Friday.</div>
              </div>
            </div>
          </div>
        </Section>

        {/* Therapists */}
        <Section id="therapists" labelledBy="doc-h">
          <div className="grid items-start gap-14 lg:grid-cols-[1.3fr_1fr]">
            <div className="order-2 min-w-0 lg:order-1">
              {prog && (
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  {[
                    { l: "Left side found", a: prog.left[0] * 100, b: prog.left[1] * 100, s: "%" },
                    { l: "Hints per session", a: prog.hints[0], b: prog.hints[1], s: "", d: 1 },
                    { l: "Centre of Cancellation", a: prog.coc[0], b: prog.coc[1], s: "", d: 2 },
                  ].map((t) => (
                    <div key={t.l} className="raised rounded-2xl p-4">
                      <p className="m-0 text-[13px] text-muted-foreground">{t.l}</p>
                      <p className="m-0 mt-1.5 text-[22px] font-semibold tracking-[-0.02em] tabular-nums">{t.d ? t.a.toFixed(t.d) : Math.round(t.a)}{t.s} → {t.d ? t.b.toFixed(t.d) : Math.round(t.b)}{t.s}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="raised overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-border px-4 py-3 text-[13px] text-muted-foreground"><span>Papa: Purna practice</span><span>Read only, 7-day link</span></div>
                <Table id="doctor-preview" label="Example therapist table, scrolls sideways">
                  <TableCaption>Example sessions as the therapist sees them</TableCaption>
                  <TableHeader><TableRow>{["Date", "Left", "Right", "CoC", "Ego asym", "Hints", "Max left"].map((h) => <TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader>
                  <TableBody>
                    {recent.slice(0, 5).map((s) => (
                      <TableRow key={s.sessionId}>
                        <TableCell>{fmtDate(s.startedAt)}</TableCell>
                        <TableCell>{s.near.leftHits}/{s.near.leftTotal}</TableCell>
                        <TableCell>{s.near.rightHits}/{s.near.rightTotal}</TableCell>
                        <TableCell>{fix(s.near.coc)}</TableCell>
                        <TableCell>{fix(s.near.egoAsym)}</TableCell>
                        <TableCell>{s.cues.hint1 + s.cues.hint2}</TableCell>
                        <TableCell>{Math.round(s.head.maxLeftDeg)}°</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <figure className="raised m-0 mt-4 rounded-3xl p-5">
                <div className="mb-3 flex items-center justify-between text-[13px] text-muted-foreground"><span>Replay of a practice session</span><span>{fmtDate(neglect.startedAt, { weekday: "short", day: "numeric", month: "short" })}</span></div>
                <div id="landing-replay"><Replay session={neglect} /></div>
                <figcaption className="mt-3 text-sm leading-relaxed text-muted-foreground">Numbers are the order they found the diyas, dashed circles were missed, open rings are chipped diyas. Example from a simulated player.</figcaption>
              </figure>
            </div>
            <div className="order-1 min-w-0 lg:sticky lg:top-28 lg:order-2">
              <H2 id="doc-h">What the therapist gets</H2>
              <Lede className="mb-9">A read-only link that lasts seven days. Every session, with the numbers a cancellation test gives.</Lede>
              <ul className="m-0 flex list-none flex-col gap-4 p-0 text-[17px]">
                {["Centre of Cancellation, and asymmetry for the person’s left and each object’s left", "Search order, path crossings, revisits and head turn", "A 2D replay of every session", "CSV download, a print layout, and notes back to the family"].map((t) => (
                  <li key={t} className="flex items-start gap-3.5"><span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-flame shadow-[0_0_10px_var(--glow)]" />{t}</li>
                ))}
              </ul>
              <div className="mt-9 flex flex-col gap-3 text-[16px]">
                <a id="doctor-demo-link" href="/doctor#demo">See the full therapist view with example data</a>
                <span>A clinician? <a id="clinicians-link" href="/docs#clinicians">Read the five-minute briefing</a>: what Purna is, what's proven, and what we'd value your view on.</span>
              </div>
            </div>
          </div>
        </Section>

        {/* Feedback: the first three, then all of them. */}
        <Section id="feedback" labelledBy="feedback-h" className="band-dusk">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-end">
            <H2 id="feedback-h">Built with the people who study neglect</H2>
            <div>
              <p className="m-0 text-[18px] leading-relaxed text-foreground/85">I'm an engineering student, not a clinician. So I wrote to researchers and clinicians, one personal email each, with one question from their own work.</p>
              <p className="mt-4 mb-0 text-[18px] leading-relaxed"><strong className="font-semibold">{FACTS.repliers} of them wrote back</strong> in the first five days, out of {FACTS.emails} emails. Their feedback became {FACTS.feedbackPrs} merged pull requests in Purna.</p>
            </div>
          </div>
          <ol id="feedback-list" className="mt-14 grid list-none gap-4 p-0 md:grid-cols-3">
            {FEEDBACK.map((f, i) => (
              <li key={`${f.pr}-${i}`} hidden={!allReplies && i >= FEATURED} className={cn("lamp-edge flex flex-col rounded-3xl p-6 shadow-[var(--raise)]", i < FEATURED && "md:min-h-[22rem]")}>
                <p className={cn("m-0 text-[15px] leading-snug", f.named ? "font-semibold text-foreground" : "text-muted-foreground")}>{f.who}</p>
                <p className="m-0 mt-5 text-[13.5px] text-muted-foreground">What they told us</p>
                <p className="mt-1.5 mb-0 text-[18px] leading-snug font-medium tracking-[-0.01em]">{f.said}</p>
                <p className="m-0 mt-5 text-[13.5px] text-muted-foreground">What changed</p>
                <p className="mt-1.5 mb-0 text-[16px] leading-relaxed text-foreground/85">{f.changed} <a href={`https://github.com/harshbhx/purna/pull/${f.pr}`} aria-label={`Pull request ${f.pr}`}>#{f.pr}</a></p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <Button type="button" variant="outline" size="lg" aria-expanded={allReplies} aria-controls="feedback-list" onClick={() => setAllReplies((v) => !v)}>
              <ChevronDown aria-hidden="true" className={cn("transition-transform duration-300", allReplies && "rotate-180")} />
              {allReplies ? "Show the first three" : `Show all ${FEEDBACK.length} replies`}
            </Button>
            <a id="compare-link" href={FACTS.compare} className="text-[16px]">See every line that changed, before and after</a>
          </div>
          <p className="mt-6 mb-0 max-w-[70ch] text-[15px] leading-relaxed text-muted-foreground">Their words are paraphrased. People are named only with written permission. This is feedback on a design, not an endorsement: nobody has tried Purna with patients yet.</p>
        </Section>

        {/* Research */}
        <Section id="research" labelledBy="res-h">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <H2 id="res-h">Why it’s built this way</H2>
            <p className="m-0 text-[17px] text-muted-foreground">Every choice traces to a published finding. <a href="/docs#research">Read all the research</a></p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {reasons.map((r) => (
              <GlowCard key={r.t} className="rounded-3xl p-8">
                <h3 className="display m-0 text-[26px] leading-snug font-semibold">{r.t}</h3>
                <p className="mt-3 mb-0 text-[16.5px] leading-relaxed text-muted-foreground">{r.b} <a href={r.href}>{r.src}</a></p>
              </GlowCard>
            ))}
          </div>
        </Section>

        {/* On your glasses */}
        <Section id="get" labelledBy="get-h" className="band-dusk">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr]">
            <div>
              <H2 id="get-h">Getting Purna onto the glasses</H2>
              <Lede>No code and no computer for the family. A published Lens opens from a link, through the Spectacles app on a phone.</Lede>
              <p className="mt-6 mb-0 rounded-2xl border border-dashed border-flame/50 px-4 py-3 text-[15.5px] leading-relaxed text-foreground/85"><strong className="font-semibold">Where it is today:</strong> Purna runs in Lens Studio's Preview and hasn't been sent to Snap for publishing yet. When it's published, its link will be on this page.</p>
            </div>
            <ol className="m-0 grid list-none gap-3 p-0">
              {[
                { icon: <Link2 />, t: "From a link, on the phone", b: "Open the Spectacles app, tap the Spectacles icon, then Developer Tools and Lens Unlock, and paste Purna's Lens link. It opens on the glasses and stays unlocked for 24 hours.", href: "https://support.spectacles.com/hc/en-us/articles/37298351028884-Lens-Unlock", src: "Spectacles Support" },
                { icon: <Glasses />, t: "From Lens Explorer, on the glasses", b: "Once Snap's team has reviewed it, Purna can be added to Lens Explorer, the list of Lenses on Spectacles. Reviews take a few working days.", href: "https://developers.snap.com/spectacles/get-started/start-building/publishing-lens", src: "Snap for Developers" },
                { icon: <MonitorPlay />, t: "For a therapist with Lens Studio", b: "Open the project from GitHub in Lens Studio and press Preview, or send it to paired glasses as a draft that only they can see.", href: "https://github.com/harshbhx/purna#open-the-lens-in-lens-studio", src: "How to open it" },
                { icon: <Smartphone />, t: "No glasses at all", b: "Play the same engine in a browser: the table, the bell from the left, the replay and the report.", href: "/play", src: "Try the table" },
              ].map((x) => (
                <li key={x.t} className="raised flex gap-4 rounded-2xl p-5">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_oklch,var(--flame)_16%,var(--card))] text-link [&_svg]:size-5">{x.icon}</span>
                  <span>
                    <span className="block text-[17px] font-semibold">{x.t}</span>
                    <span className="mt-1 block text-[15.5px] leading-relaxed text-muted-foreground">{x.b} <a href={x.href}>{x.src}</a></span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        {/* Honest limits, and privacy */}
        <Section id="limits" labelledBy="limits-h">
          <H2 id="limits-h">What we know, and what we don't</H2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { t: "Known", tone: "border-t-success", items: ["The Lens runs in the Lens Studio preview.", `${FACTS.tests} automated tests pass; each change runs the ones it affects.`, "The scoring follows published methods, such as the Centre of Cancellation.", "On the test bench, simulated players with different search styles get different, sensible results."] },
              { t: "Not known", tone: "border-t-flame", items: ["Whether practising with Purna helps anyone. It hasn't been tried with patients, and past treatments for neglect, drugs included, have mostly not worked well.", "How comfortable the glasses are over weeks of use.", "Whether a weak hand can pinch reliably enough.", "How its numbers agree with standard neglect tests."] },
              { t: "Next", tone: "border-t-side-r", items: ["A small, supervised pilot led by a clinic, with ethics approval.", "Neglect assessed before and after with independent tests, by someone who doesn't know how much the person practised.", "People with a visual field cut but no neglect included, to check the measures don't mistake one for the other.", "The feedback the person sees and the therapist view designed with clinicians, not just checked by them.", "A second route to explore: the glasses point out something on the neglected side, such as a person, so they help even if practice doesn't."] },
            ].map((col) => (
              <div key={col.t} className={cn("raised rounded-3xl border-t-[3px] p-6", col.tone)}>
                <h3 className="display m-0 text-[24px] font-semibold">{col.t}</h3>
                <ul className="mt-4 mb-0 flex list-none flex-col gap-3 p-0 text-[16px] leading-relaxed text-foreground/85">
                  {col.items.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-6 mb-0 text-[15px] text-muted-foreground">The bench uses simulated players, not patients. <a href="/docs#results">Read the results so far</a></p>
          <h2 id="priv-h" className="display mt-24 mb-0 text-[32px] font-semibold md:text-[40px]">Private by design</h2>
          <div className="mt-10 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {privacy.map((p) => (
              <div key={p.t}>
                <span className="flex size-11 items-center justify-center rounded-xl bg-[color-mix(in_oklch,var(--right)_14%,var(--card))] text-foreground shadow-[0_0_0_1px_var(--edge)] [&_svg]:size-5" aria-hidden="true">{p.icon}</span>
                <h3 className="mt-4 mb-1.5 text-[17px] font-semibold">{p.t}</h3>
                <p className="m-0 text-[15.5px] leading-relaxed text-muted-foreground">{p.b}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Code: under the evening sky */}
        <section id="code" aria-labelledby="code-h" className="band-night relative overflow-hidden">
          <DuskSky tone="night" warmth={1.2} className="no-fade" />
          <div className="relative z-[2] mx-auto flex max-w-xl flex-col items-center px-5 py-28 text-center md:py-36">
            <h2 id="code-h" className="display m-0 text-[40px] leading-tight font-semibold text-night-foreground md:text-[56px]">Have a code from the glasses?</h2>
            <p className="mt-5 mb-0 text-[18px] leading-relaxed text-night-muted">After the first session the glasses show a code. Type it here once and you’ll see every practice from then on.</p>
            <form id="pair" noValidate onSubmit={pair} className="glass mt-11 w-full rounded-3xl p-5 text-left md:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="pair-code" className="text-night-muted">Code</Label>
                  <Input id="pair-code" name="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="DIYA-7K3P" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12}
                    className="border-white/15 bg-white/5 tracking-[0.12em] text-night-foreground uppercase placeholder:text-night-muted/70 focus-visible:border-flame focus-visible:ring-flame/25" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="pair-name" className="text-night-muted">What do you call them?</Label>
                  <Input id="pair-name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Papa" autoComplete="off" maxLength={40}
                    className="border-white/15 bg-white/5 text-night-foreground placeholder:text-night-muted/70 focus-visible:border-flame focus-visible:ring-flame/25" />
                </div>
              </div>
              <div id="pair-msg" className="mt-3 empty:hidden">{err && <Alert variant="danger">{err}</Alert>}</div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button type="submit" variant="flame" size="lg" disabled={busy}>See their practice</Button>
                <Button type="button" variant="night" size="lg" onClick={onExample}>See an example</Button>
              </div>
            </form>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
