import { ArrowLeftRight, BellRing, CirclePlay, Clock, Eye, Glasses, Hand, Languages, Lock, MessageSquareOff, Pause, Printer, Route, Send, Shapes, ShieldCheck, Trash2, ZoomIn } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { LampContainer } from "@/components/aceternity/lamp";
import { Timeline } from "@/components/aceternity/timeline";
import { NightTable } from "@/components/purna/night-table";
import { Replay } from "@/components/purna/replay";
import { SessionCard } from "@/components/purna/session-card";
import { SiteFooter } from "@/components/purna/site-footer";
import { SiteHeader } from "@/components/purna/site-header";
import { ThreeSearchers } from "@/components/purna/three-searchers";
import { TrendChart } from "@/components/purna/trend-chart";
import BlurText from "@/components/reactbits/BlurText";
import SpotlightCard from "@/components/reactbits/SpotlightCard";
import { useResolvedTheme } from "@/lib/theme";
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

const HEADLINE = "Practice noticing the left side, at home.";

function Section({ id, labelledBy, className, children }: { id?: string; labelledBy: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={className}>
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">{children}</div>
    </section>
  );
}

function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="m-0 max-w-[20ch] text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-balance md:text-[44px]">{children}</h2>;
}

export function Landing({ demo, onPaired, onExample }: { demo: SessionJson[]; onPaired: (key: string) => void; onExample: () => void }) {
  const reduce = useReducedMotion();
  const theme = useResolvedTheme();
  const recent = useMemo(() => demo.slice().sort((a, b) => b.startedAt.localeCompare(a.startedAt)), [demo]);
  const healthy = demo.find((s) => s.near.leftHits === s.near.leftTotal && s.near.fpChipLeft === 0) ?? demo[0];
  const neglect = demo.find((s) => s.near.leftHits < s.near.leftTotal) ?? demo[0];
  const prog = progress(recent);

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
    { title: "Put the glasses on", icon: <Glasses />, content: "Someone at home starts it in ten seconds and picks Easy, Standard or Hard. Nothing is shared unless they turn sharing on." },
    { title: "Light the whole diyas", icon: <Hand />, content: "Clay diyas appear across the real dining table (or tea cups, or apples). A pinch lights a whole one. Chipped ones are left alone." },
    { title: "A hint from the quiet side, never the answer", icon: <BellRing />, content: "Stuck for six seconds? A soft bell rings from the side they miss, usually the left, and a gentle beam sweeps there. It points to the side, not to a diya, so the searching stays theirs." },
    { title: "See their own search", icon: <Route />, content: "A glowing thread replays the order they found the diyas. The ones they missed show where they were." },
    { title: "Send it home", icon: <Send />, content: "One pinch sends the session to the family page. New glasses show a code like DIYA-7K3P, typed in once." },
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

  return (
    <div id="landing" className="bg-background">
      <SkipLink />
      <SiteHeader onExample={onExample} />
      <main id="main" tabIndex={-1} className="outline-none">
        {/* Hero */}
        <section id="top" aria-labelledby="hero-h" className="relative overflow-hidden">
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-16 md:pt-16 lg:grid-cols-[1fr_1.15fr] lg:gap-14 lg:pb-24">
            <div className="reading-line">
              <h1 id="hero-h" aria-label={HEADLINE} className="m-0 text-[40px] leading-[1.04] font-semibold tracking-[-0.02em] text-balance sm:text-[54px] lg:text-[62px]">
                {reduce ? HEADLINE : <BlurText text={HEADLINE} animateBy="words" delay={90} direction="top" className="inline" />}
              </h1>
              <p className="mt-5 mb-0 max-w-[40ch] text-[18px] leading-relaxed text-foreground/85 md:text-[20px]">
                Purna is a Lens for Snap Spectacles, for people who miss one side after a stroke. Clay lamps appear on their own table. They light the whole ones and leave the chipped ones.
              </p>
              <div className="hero-actions mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg"><a id="try-round-link" href="#try" className="no-underline">Try a round</a></Button>
                <Button asChild size="lg" variant="outline"><a id="watch-video" href={FACTS.video} rel="noreferrer" className="no-underline"><CirclePlay aria-hidden="true" />Watch the 3-minute video</a></Button>
              </div>
              <p className="hero-actions mt-4 mb-0 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15.5px]">
                <button type="button" className="link-btn" onClick={onExample}>See an example</button>
                <a href="#code" className="inline-flex min-h-6 items-center">I have a code</a>
                <a id="try-table" href="/play" className="inline-flex min-h-6 items-center">Play the full table</a>
              </p>
              <p id="honest-label" className="mt-6 mb-0 flex max-w-[44ch] items-start gap-2.5 rounded-2xl border border-border bg-card px-4 py-3 text-[15px] leading-snug text-foreground/85"><ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-link" aria-hidden="true" /><span>A practice tool, not a medical device. Not yet tried with patients. Free and open source; nothing is for sale. <a href="/docs#safety">Read the safety guide</a></span></p>
            </div>
            <div className="relative">
              <div className="rounded-[28px] bg-night p-4 shadow-[0_1px_0_#2a211a_inset,0_40px_80px_-32px_rgba(28,22,17,0.6)] ring-1 ring-black/5 md:p-5">
                <div className="flex items-center justify-between px-1 pb-3 text-[13px] text-night-muted">
                  <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-flame" aria-hidden="true" />Through the glasses</span>
                  <span>Standard, 6 s hints</span>
                </div>
                <NightTable session={healthy} />
              </div>
            </div>
          </div>
        </section>

        {/* Try a round */}
        <Section id="try" labelledBy="try-h" className="border-t border-border bg-surface">
          <H2 id="try-h">Try a round, and read it like a therapist</H2>
          <p className="mt-4 mb-10 max-w-[62ch] text-lg leading-relaxed text-muted-foreground">Twelve lamps, six of them whole. Light the whole ones with a tap, a click or the keyboard. Then see the same summary a therapist gets after a real session on the glasses.</p>
          <TryRound />
        </Section>

        {/* Problem */}
        <Section labelledBy="problem-h" className="border-t border-border">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
            <H2 id="problem-h">After a stroke, half the world can go quiet.</H2>
            <div className="flex flex-col gap-5 text-lg leading-relaxed text-foreground/85">
              <p className="m-0">Many people who have a stroke on the right side of the brain stop noticing things on their left. They leave half the plate, miss the first words of a line, bump the left door frame. Their eyes work. Their attention doesn’t, and they usually don’t know it. Less often, a stroke on the left side does the same to the right.</p>
              <p className="m-0">It’s called spatial neglect. Therapists train it with paper scanning sheets in the clinic, a few times a month. Purna brings that practice home, for either side, and measures it.</p>
            </div>
          </div>
          <dl className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              { n: 12, suffix: " million", label: "new strokes a year worldwide; one in four adults will have one", src: "World Stroke Organization", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11786524/" },
              { n: 40, suffix: "%", label: "of right-hemisphere strokes are followed by neglect, roughly, and about 20% of left-hemisphere ones", src: "UEA review", href: "https://ueaeprints.uea.ac.uk/id/eprint/78250/1/Accepted_Manuscript.pdf" },
              { n: 4, suffix: " min", label: "a day of practice at the dining table, started by the family in ten seconds", src: "Purna", href: "#how" },
            ].map((f) => (
              <div key={f.src} className="rounded-2xl border border-border bg-surface p-6">
                <dt className="sr-only">{f.src}</dt>
                <dd className="m-0">
                  <span className="block text-[44px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
                    {f.n}{f.suffix}
                  </span>
                  <span className="mt-3 block text-[15px] leading-relaxed text-muted-foreground">{f.label} (<a href={f.href}>{f.src}</a>)</span>
                </dd>
              </div>
            ))}
          </dl>
          <ul aria-label="Made for more people" className="mt-6 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: <ArrowLeftRight />, t: "Left or right", b: "Set for the side that’s harder to notice. Hints, the beam and the warm-up follow." },
              { icon: <Shapes />, t: "Lamps, cups or apples", b: "Pick what feels familiar at home. The task and every number stay the same." },
              { icon: <MessageSquareOff />, t: "No reading, no speech", b: "Nothing in the Lens needs words, so it suits people with aphasia, in any language." },
              { icon: <Languages />, t: "Family site in five languages", b: "English, Español, Français, Português and हिन्दी for the family’s screens." },
              { icon: <Pause />, t: "Rest when tired", b: "An open palm pauses. A break after 10 minutes. Fine, tired or dizzy after each session shapes the next." },
              { icon: <Eye />, t: "Look to light", b: "Can’t pinch? Rest your view on a lamp for a moment and it lights." },
              { icon: <ZoomIn />, t: "Large and clear", b: "Bigger lamps, a brighter table and a louder bell for low vision or hearing." },
              { icon: <Printer />, t: "One page for the therapist", b: "Every number, the trend and the latest search, printed on a single A4 page." },
            ].map((x) => (
              <li key={x.t} className="flex gap-3 rounded-2xl border border-border bg-card p-4 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-flame">
                {x.icon}
                <span><span className="block text-[15px] font-medium">{x.t}</span><span className="mt-1 block text-[14px] leading-snug text-muted-foreground">{x.b}</span></span>
              </li>
            ))}
          </ul>
        </Section>

        {/* Why glasses */}
        <Section id="glasses" labelledBy="glasses-h" className="border-t border-border">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <H2 id="glasses-h">Why glasses, and not a tablet</H2>
              <p className="mt-4 mb-0 text-lg leading-relaxed text-muted-foreground">Neglect is about the space around you, so the practice belongs in that space. Each thing good AR does is something this task needs.</p>
            </div>
            <ol className="m-0 grid list-none gap-0 p-0">
              {[
                { t: "It shares your view", b: "The lamps sit on the person's real dining table, so finding the left ones takes a real turn of the head toward the real left. A screen held in front of the face moves with it." },
                { t: "It draws in the world", b: "Lamps are life-size and stay where they are put. The glasses draw in a narrow window, so the head has to travel, and the glasses measure how far it turned." },
                { t: "It leaves your body free", b: "No controller and no stylus. A pinch lights a lamp, and for a hand that can't pinch, looking at a lamp for a moment does the same. The bell comes from the side that is missed." },
              ].map((x, i) => (
                <li key={x.t} className={cn("grid gap-1 py-5 md:grid-cols-[15rem_1fr] md:gap-8", i > 0 && "border-t border-border")}>
                  <h3 className="m-0 text-[21px] leading-snug font-semibold">{x.t}</h3>
                  <p className="m-0 text-[16.5px] leading-relaxed text-foreground/85">{x.b}</p>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        {/* Session */}
        <Section id="how" labelledBy="how-h" className="border-t border-border bg-surface">
          <div className="grid gap-14 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
            <div>
              <H2 id="how-h">A session at the table</H2>
              <p className="mt-4 mb-12 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">No score, no timer, no failure sounds. Just lamps to light, and a hint from the quiet side when they need one.</p>
              <div className="steps"><Timeline data={steps} /></div>
            </div>
            <figure className="m-0 self-start lg:sticky lg:top-24">
              <div className="rounded-3xl border border-border bg-card p-5 shadow-[0_24px_48px_-32px_rgba(23,20,15,0.3)]">
                <div className="mb-3 flex items-center justify-between text-[13px] text-muted-foreground"><span>Replay of a practice session</span><span>{fmtDate(neglect.startedAt, { weekday: "short", day: "numeric", month: "short" })}</span></div>
                <div id="landing-replay"><Replay session={neglect} /></div>
              </div>
              <figcaption className="mt-3 text-sm leading-relaxed text-muted-foreground">Numbers are the order they found the diyas, dashed circles were missed, open rings are chipped diyas. Example from a simulated player.</figcaption>
            </figure>
          </div>
        </Section>

        {/* Reading a session */}
        <Section id="read" labelledBy="read-h" className="border-t border-border">
          <H2 id="read-h">Three ways to search the same table</H2>
          <p className="mt-4 mb-10 max-w-[60ch] text-lg leading-relaxed text-muted-foreground">One layout, three simulated searchers, run through the real Purna engine. Switch between them to see what each measure catches. These are scripted players, not patients.</p>
          <ThreeSearchers />
        </Section>

        {/* Families */}
        <Section id="families" labelledBy="fam-h" className="border-t border-border">
          <div className="grid items-center gap-14 lg:grid-cols-2 [&>*]:min-w-0">
            <div>
              <H2 id="fam-h">What the family sees</H2>
              <p className="mt-4 mb-8 max-w-[44ch] text-lg leading-relaxed text-muted-foreground">Children who live in another city can follow every session, without reading a chart.</p>
              <ul className="m-0 flex list-none flex-col gap-3.5 p-0 text-[16px]">
                {["One plain sentence for every session", "The left and right side as two bars", "A trend line that shows the left side coming back", "A gentle reminder after three quiet days, never a notification", "Brothers and sisters join with one invite link"].map((t) => (
                  <li key={t} className="flex items-start gap-3"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-flame" />{t}</li>
                ))}
              </ul>
              <p className="mt-8 mb-0 text-[16px]">A clinician? <a id="clinicians-link" href="/docs#clinicians">Read the five-minute briefing</a>: what Purna is, what's proven, and what we'd value your view on.</p>
            </div>
            <div className="flex justify-center">
              <div id="family-preview" aria-label="Example of the family page" className="w-full max-w-[360px] rounded-[40px] border-[10px] border-[#17140f] bg-background p-5 shadow-[0_40px_80px_-40px_rgba(23,20,15,0.5)]">
                <p className="m-0 text-[13px] text-muted-foreground">Example</p>
                <p className="m-0 mt-0.5 mb-4 text-2xl font-semibold tracking-[-0.025em]">Papa’s practice</p>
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
        <Section id="therapists" labelledBy="doc-h" className="border-t border-border bg-surface">
          <div className="grid items-center gap-14 lg:grid-cols-[1.25fr_1fr]">
            <div className="order-2 min-w-0 lg:order-1">
              {prog && (
                <div className="mb-4 grid gap-3 sm:grid-cols-3">
                  {[
                    { l: "Left side found", a: prog.left[0] * 100, b: prog.left[1] * 100, s: "%" },
                    { l: "Hints per session", a: prog.hints[0], b: prog.hints[1], s: "", d: 1 },
                    { l: "Centre of Cancellation", a: prog.coc[0], b: prog.coc[1], s: "", d: 2 },
                  ].map((t) => (
                    <div key={t.l} className="rounded-2xl border border-border bg-card p-4">
                      <p className="m-0 text-[13px] text-muted-foreground">{t.l}</p>
                      <p className="m-0 mt-1.5 text-[22px] font-semibold tracking-[-0.02em] tabular-nums">{t.d ? t.a.toFixed(t.d) : Math.round(t.a)}{t.s} → {t.d ? t.b.toFixed(t.d) : Math.round(t.b)}{t.s}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_48px_-32px_rgba(23,20,15,0.3)]">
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
                <p className="m-0 mt-4 text-[15px]"><a id="doctor-demo-link" href="/doctor#demo">See the full therapist view with example data</a></p>
              </div>
              <p className="mt-2 mb-0 text-[13px] text-muted-foreground">First three sessions against the last three, from the example data.</p>
            </div>
            <div className="order-1 min-w-0 lg:order-2">
              <H2 id="doc-h">What the therapist gets</H2>
              <p className="mt-4 mb-8 text-lg leading-relaxed text-muted-foreground">A read-only link that lasts seven days. Every session, with the numbers a cancellation test gives.</p>
              <ul className="m-0 flex list-none flex-col gap-3.5 p-0 text-[16px]">
                {["Centre of Cancellation, and asymmetry for the person’s left and each object’s left", "Search order, path crossings, revisits and head turn", "A 2D replay of every session", "CSV download, a print layout, and notes back to the family"].map((t) => (
                  <li key={t} className="flex items-start gap-3"><span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-flame" />{t}</li>
                ))}
              </ul>
              <p className="mt-8 mb-0 text-[16px]">A clinician? <a id="clinicians-link" href="/docs#clinicians">Read the five-minute briefing</a>: what Purna is, what's proven, and what we'd value your view on.</p>
            </div>
          </div>
        </Section>

        {/* Feedback */}
        <Section id="feedback" labelledBy="feedback-h" className="border-t border-border bg-surface">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
            <div className="lg:sticky lg:top-24 lg:self-start">
              <H2 id="feedback-h">Built with the people who study neglect</H2>
              <p className="mt-4 mb-0 text-lg leading-relaxed text-muted-foreground">I'm an engineering student, not a clinician. So I wrote to researchers and clinicians, one personal email each, with one question from their own work.</p>
              <p className="mt-6 mb-0 text-[17px] leading-relaxed"><strong className="font-semibold">{FACTS.repliers} of them wrote back</strong> in the first four days, out of {FACTS.emails} emails. Their feedback became {FACTS.feedbackPrs} merged pull requests in Purna.</p>
              <p className="mt-4 mb-0 text-[15px] leading-relaxed text-muted-foreground">Their words are paraphrased. People are named only with written permission. This is feedback on a design, not an endorsement: nobody has tried Purna with patients yet.</p>
              <p className="mt-4 mb-0 text-[15.5px]"><a id="compare-link" href={FACTS.compare}>See every line that changed, before and after</a></p>
            </div>
            <ol id="feedback-list" className="m-0 list-none p-0">
              {FEEDBACK.map((f, i) => (
                <li key={f.pr} className={cn("grid gap-x-6 gap-y-2 py-6 md:grid-cols-2", i > 0 && "border-t border-border")}>
                  <p className={cn("m-0 text-[15px] md:col-span-2", f.named ? "font-semibold text-foreground" : "text-muted-foreground")}>{f.who}</p>
                  <div>
                    <p className="m-0 text-[13.5px] text-muted-foreground">What they told us</p>
                    <p className="mt-1 mb-0 text-[16px] leading-relaxed">{f.said}</p>
                  </div>
                  <div>
                    <p className="m-0 text-[13.5px] text-muted-foreground">What changed</p>
                    <p className="mt-1 mb-0 text-[16px] leading-relaxed">{f.changed} <a href={`https://github.com/harshbhx/purna/pull/${f.pr}`} aria-label={`Pull request ${f.pr}`}>#{f.pr}</a></p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        {/* Research */}
        <Section id="research" labelledBy="res-h" className="border-t border-border">
          <H2 id="res-h">Why it’s built this way</H2>
          <p className="mt-4 mb-12 text-lg text-muted-foreground">Every choice traces to a published finding. <a href="/docs#research">Read all the research</a></p>
          <div className="grid gap-4 md:grid-cols-2">
            {reasons.map((r) => (
              <SpotlightCard key={r.t} theme={theme} spotlightColor="rgba(245, 158, 11, 0.22)" className="rounded-3xl p-7">
                <h3 className="m-0 text-xl font-semibold tracking-[-0.015em]">{r.t}</h3>
                <p className="mt-3 mb-0 text-[16px] leading-relaxed text-muted-foreground">{r.b} <a href={r.href}>{r.src}</a></p>
              </SpotlightCard>
            ))}
          </div>
        </Section>

        {/* Honest limits */}
        <Section id="limits" labelledBy="limits-h" className="border-t border-border bg-surface">
          <H2 id="limits-h">What we know, and what we don't</H2>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {[
              { t: "Known", items: ["The Lens runs in the Lens Studio preview.", `${FACTS.tests} automated tests pass; each change runs the ones it affects.`, "The scoring follows published methods, such as the Centre of Cancellation.", "On the test bench, simulated players with different search styles get different, sensible results."] },
              { t: "Not known", items: ["Whether practising with Purna helps anyone. It hasn't been tried with patients, and past treatments for neglect, drugs included, have mostly not worked well.", "How comfortable the glasses are over weeks of use.", "Whether a weak hand can pinch reliably enough.", "How its numbers agree with standard neglect tests."] },
              { t: "Next", items: ["A small, supervised pilot led by a clinic, with ethics approval.", "Neglect assessed before and after with independent tests, by someone who doesn't know how much the person practised.", "People with a visual field cut but no neglect included, to check the measures don't mistake one for the other.", "The feedback the person sees and the therapist view designed with clinicians, not just checked by them.", "A second route to explore: the glasses point out something on the neglected side, such as a person, so they help even if practice doesn't."] },
            ].map((col) => (
              <div key={col.t}>
                <h3 className="m-0 text-[21px] font-semibold">{col.t}</h3>
                <ul className="mt-3 mb-0 flex list-none flex-col gap-2.5 p-0 text-[16px] leading-relaxed text-foreground/85">
                  {col.items.map((x) => <li key={x} className="border-l-2 border-border pl-3">{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-8 mb-0 text-[15px] text-muted-foreground">The bench uses simulated players, not patients. <a href="/docs#results">Read the results so far</a></p>
        </Section>

        {/* Privacy */}
        <Section labelledBy="priv-h" className="border-t border-border">
          <H2 id="priv-h">Private by design</H2>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {privacy.map((p) => (
              <div key={p.t}>
                <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground shadow-sm [&_svg]:size-5" aria-hidden="true">{p.icon}</span>
                <h3 className="mt-4 mb-1.5 text-[17px] font-semibold">{p.t}</h3>
                <p className="m-0 text-[15px] leading-relaxed text-muted-foreground">{p.b}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Code: under the lamp */}
        <section id="code" aria-labelledby="code-h" className="dark-band">
          <LampContainer>
            <div className="mx-auto flex max-w-xl flex-col items-center text-center">
              <h2 id="code-h" className="m-0 bg-gradient-to-b from-[#fff7ea] to-[#d9c3a6] bg-clip-text text-[34px] leading-tight font-semibold tracking-[-0.03em] text-transparent md:text-[48px]">Have a code from the glasses?</h2>
              <p className="mt-4 mb-0 text-lg leading-relaxed text-night-muted">After the first session the glasses show a code. Type it here once and you’ll see every practice from then on.</p>
              <form id="pair" noValidate onSubmit={pair} className="mt-10 w-full rounded-3xl border border-white/10 bg-white/[0.04] p-5 text-left backdrop-blur md:p-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pair-code" className="text-night-muted">Code</Label>
                    <Input id="pair-code" name="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="DIYA-7K3P" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12}
                      className="border-white/15 bg-white/5 tracking-[0.12em] text-night-foreground uppercase placeholder:text-night-muted/60 focus-visible:border-flame focus-visible:ring-flame/25" />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="pair-name" className="text-night-muted">What do you call them?</Label>
                    <Input id="pair-name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Papa" autoComplete="off" maxLength={40}
                      className="border-white/15 bg-white/5 text-night-foreground placeholder:text-night-muted/60 focus-visible:border-flame focus-visible:ring-flame/25" />
                  </div>
                </div>
                <div id="pair-msg" className="mt-3 empty:hidden">{err && <Alert variant="danger">{err}</Alert>}</div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="flame" size="lg" disabled={busy}>See their practice</Button>
                  <Button type="button" variant="night" size="lg" onClick={onExample}>See an example</Button>
                </div>
              </form>
            </div>
          </LampContainer>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
