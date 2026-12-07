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
import { LANDING } from "@/lib/landing-text";
import type { Lang } from "@/lib/i18n";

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

export function Landing({ demo, onPaired, onExample, lang = "en", onLang }: { demo: SessionJson[]; onPaired: (key: string) => void; onExample: () => void; lang?: Lang; onLang?: (l: Lang) => void }) {
  const t = LANDING[lang];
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
    if (!code.trim()) return setErr(t.errCode);
    if (!name.trim()) return setErr(t.errName);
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
    { title: t.steps[0].title, icon: <Glasses />, content: t.steps[0].content, img: "/media/lens/patient-and-family.jpg", alt: t.steps[0].alt },
    { title: t.steps[1].title, icon: <Hand />, content: t.steps[1].content, img: "/media/lens/lens-pinch.jpg", alt: t.steps[1].alt },
    { title: t.steps[2].title, icon: <BellRing />, content: t.steps[2].content, img: "/media/lens/lens-turn-left.jpg", alt: t.steps[2].alt },
    { title: t.steps[3].title, icon: <Route />, content: t.steps[3].content, img: "/media/lens/lens-replay.jpg", alt: t.steps[3].alt },
    { title: t.steps[4].title, icon: <Send />, content: t.steps[4].content, img: "/media/lens/lens-report.jpg", alt: t.steps[4].alt },
  ];

  const reasons = [
    { t: t.reasons[0].t, b: t.reasons[0].b, src: t.reasons[0].src, href: "https://da.lib.kobe-u.ac.jp/da/kernel/D1008330/D1008330.pdf" },
    { t: t.reasons[1].t, b: t.reasons[1].b, src: t.reasons[1].src, href: "https://www.elsevier.es/es-revista-international-journal-clinical-health-psychology-355-articulo-virtual-reality-eye-movement-training-S1697260025000870" },
    { t: t.reasons[2].t, b: t.reasons[2].b, src: t.reasons[2].src, href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3358702" },
    { t: t.reasons[3].t, b: t.reasons[3].b, src: t.reasons[3].src, href: "https://researchonline.lshtm.ac.uk/4052645" },
  ];

  const privacy = [
    { icon: <Glasses />, t: t.privacy[0].t, b: t.privacy[0].b },
    { icon: <Lock />, t: t.privacy[1].t, b: t.privacy[1].b },
    { icon: <Clock />, t: t.privacy[2].t, b: t.privacy[2].b },
    { icon: <Trash2 />, t: t.privacy[3].t, b: t.privacy[3].b },
  ];

  const more = [
    { icon: <ArrowLeftRight />, t: t.more[0].t, b: t.more[0].b },
    { icon: <Shapes />, t: t.more[1].t, b: t.more[1].b },
    { icon: <MessageSquareOff />, t: t.more[2].t, b: t.more[2].b },
    { icon: <Languages />, t: t.more[3].t, b: t.more[3].b },
    { icon: <Pause />, t: t.more[4].t, b: t.more[4].b },
    { icon: <Eye />, t: t.more[5].t, b: t.more[5].b },
    { icon: <ZoomIn />, t: t.more[6].t, b: t.more[6].b },
    { icon: <Printer />, t: t.more[7].t, b: t.more[7].b },
  ];

  return (
    <div id="landing" className="bg-background">
      <SkipLink />
      <SiteHeader onExample={onExample} lang={lang} onLang={onLang} />
      <main id="main" tabIndex={-1} lang={lang} className="outline-none">
        {/* Hero: "Look left." under a dusk sky, lamplight rising from the left; below it, the night table on a lit stage. */}
        <section id="top" aria-labelledby="hero-h" className="relative -mt-[76px] overflow-hidden pt-[76px]">
          <DuskSky />
          <div className="relative z-[2] mx-auto max-w-6xl px-5 pt-12 text-center md:pt-20">
            <p className="chip glass mx-auto m-0 mb-8 w-fit text-foreground/90">
              <span aria-hidden="true" className="size-2 rounded-full bg-flame shadow-[0_0_12px_2px_var(--glow)]" />
              {t.chip}
            </p>
            <h1 id="hero-h" className="display m-0 font-semibold">
              <span className={cn("block leading-[0.9] font-semibold tracking-[-0.06em]", (t.look + t.left).length > 12 ? "text-[clamp(52px,12vw,120px)]" : "text-[clamp(64px,18vw,168px)]")}>
                <span className={cn("hook-word", lang === "hi" && "hook-left")}>{t.look}</span> <span className={cn("hook-word", lang !== "hi" && "hook-left")}>{t.left}</span>
              </span>
              <span className="mt-5 block text-[24px] leading-[1.15] font-medium tracking-[-0.03em] text-balance text-foreground/75 sm:text-[30px] md:mt-7 md:text-[38px]">{t.sub}</span>
            </h1>
            <p className="mx-auto mt-6 mb-0 max-w-[50ch] text-[18px] leading-relaxed text-foreground/80 md:text-[20px]">
              {t.intro}
            </p>
            <div className="hero-actions mt-9 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="rounded-full px-7"><a id="try-round-link" href="#try" className="no-underline">{t.tryRound}</a></Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-6"><a id="watch-video" href={FACTS.video} rel="noreferrer" className="no-underline"><CirclePlay aria-hidden="true" />{t.watch}</a></Button>
            </div>
            <p className="hero-actions mt-5 mb-0 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[16px]">
              <button type="button" className="link-btn" onClick={onExample}>{t.seeExample}</button>
              <a href="#code" className="inline-flex min-h-6 items-center">{t.haveCode}</a>
              <a id="try-table" href="/play" className="inline-flex min-h-6 items-center">{t.playFull}</a>
            </p>
          </div>

          <div className="relative z-[2] mx-auto mt-14 max-w-[940px] px-4 pb-16 md:mt-16 md:pb-20">
            <div className="stage-tilt glow-under">
              <div className="lamp-edge rounded-[34px] p-2 shadow-[0_60px_120px_-50px_var(--shade)]">
                <div className="band-night grain overflow-hidden rounded-[27px] p-4 md:p-6">
                  <div className="relative z-[2] flex items-center justify-between px-1 pb-3 text-[13.5px] text-night-muted">
                    <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-flame shadow-[0_0_10px_var(--flame)]" aria-hidden="true" />{t.through}</span>
                    <span>{t.standard}</span>
                  </div>
                  <div className="relative z-[2]"><NightTable session={healthy} /></div>
                </div>
              </div>
            </div>
            <div className="mt-6 flex flex-col items-stretch gap-3 md:flex-row md:items-center md:justify-between">
              <figure className="glass m-0 flex items-center gap-3 rounded-2xl p-1.5 pr-4 text-left shadow-[0_24px_50px_-30px_var(--shade)] md:max-w-[360px]">
                <video src="/media/glasses-view.mp4" poster="/media/glasses-view.jpg" width={540} height={540} muted loop playsInline autoPlay={!reduce} preload="metadata" aria-hidden="true" className="block size-[76px] shrink-0 rounded-[11px] object-cover" />
                <figcaption className="text-[13.5px] leading-snug text-muted-foreground"><span className="block font-semibold text-foreground">{t.realLens}</span>{t.realLensSub}</figcaption>
              </figure>
              <p id="honest-label" className="glass m-0 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-left text-[14.5px] leading-snug text-foreground/90 md:max-w-[480px]">
                <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-link" aria-hidden="true" />
                <span>{t.honest} <a href="/docs#safety">{t.safetyGuide}</a></span>
              </p>
            </div>
          </div>
        </section>

        {/* Who shaped it, in one line, right under the fold. */}
        <div className="relative z-[2] mx-auto max-w-6xl px-5">
          <p className="m-0 flex flex-col gap-x-3 gap-y-1.5 border-y border-border py-5 text-[15.5px] text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center">
            <span className="font-semibold text-foreground">{t.emails(FACTS.emails)}</span>
            <span aria-hidden="true" className="hidden text-link sm:inline">{t.to}</span>
            <span className="font-semibold text-foreground">{t.wroteBack(FACTS.repliers)}</span>
            <span aria-hidden="true" className="hidden text-link sm:inline">{t.to}</span>
            <span className="font-semibold text-foreground">{t.changes(FACTS.feedbackPrs)}</span>
            <a href="#feedback" className="sm:ml-auto">{t.readSaid}</a>
          </p>
        </div>

        {/* Try a round */}
        <Section id="try" labelledBy="try-h">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-end">
            <H2 id="try-h">{t.tryH}</H2>
            <Lede className="lg:mt-0">{t.tryLede}</Lede>
          </div>
          <div className="glow-under mt-12">
            <div className="lamp-edge rounded-[30px] p-4 shadow-[var(--raise)] md:p-6"><TryRound /></div>
          </div>
        </Section>

        {/* Problem */}
        <Section labelledBy="problem-h" className="band-dusk">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
            <H2 id="problem-h" className="md:text-[60px]">{t.problemH}</H2>
            <div className="flex flex-col gap-5 text-[18px] leading-relaxed text-foreground/85 lg:pt-3">
              <p className="m-0">{t.problem1}</p>
              <p className="m-0">{t.problem2}</p>
            </div>
          </div>
          <dl className="mt-16 grid gap-y-10 border-t border-border pt-10 sm:grid-cols-3 sm:divide-x sm:divide-border">
            {[
              { n: t.stats[0].n, label: t.stats[0].label, src: t.stats[0].src, href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11786524/" },
              { n: t.stats[1].n, label: t.stats[1].label, src: t.stats[1].src, href: "https://ueaeprints.uea.ac.uk/id/eprint/78250/1/Accepted_Manuscript.pdf" },
              { n: t.stats[2].n, label: t.stats[2].label, src: t.stats[2].src, href: "#how" },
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
          <ul aria-label={t.moreLabel} className="mt-16 grid list-none grid-cols-2 gap-x-5 gap-y-8 p-0 sm:gap-x-8 lg:grid-cols-4">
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
              <H2 id="glasses-h">{t.glassesH}</H2>
              <Lede>{t.glassesLede}</Lede>
              <div className="raised mt-10 rounded-3xl p-5"><ViewWindow /></div>
            </div>
            <ol className="m-0 grid list-none gap-0 p-0">
              {[
                { t: t.glasses[0].t, b: t.glasses[0].b },
                { t: t.glasses[1].t, b: t.glasses[1].b },
                { t: t.glasses[2].t, b: t.glasses[2].b },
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
          <H2 id="how-h">{t.howH}</H2>
          <Lede className="mb-16">{t.howLede}</Lede>
          <SessionStory steps={steps} />
        </Section>

        {/* Reading a session */}
        <Section id="read" labelledBy="read-h">
          <H2 id="read-h">{t.readH}</H2>
          <Lede className="mb-12">{t.readLede}</Lede>
          <ThreeSearchers />
        </Section>

        {/* Families */}
        <Section id="families" labelledBy="fam-h" className="band-dusk">
          <div className="grid items-center gap-16 lg:grid-cols-[1fr_1fr] [&>*]:min-w-0">
            <div>
              <H2 id="fam-h">{t.famH}</H2>
              <Lede className="mb-9">{t.famLede}</Lede>
              <ul className="m-0 flex list-none flex-col gap-4 p-0 text-[17px]">
                {t.famItems.map((t) => (
                  <li key={t} className="flex items-start gap-3.5"><span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-flame shadow-[0_0_10px_var(--glow)]" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="glow-under flex justify-center">
              <div id="family-preview" aria-label={t.famPreview} className="w-full max-w-[370px] rounded-[44px] border-[10px] border-[oklch(0.2_0.03_280)] bg-background p-5 shadow-[0_50px_90px_-40px_var(--shade)] ring-1 ring-[var(--edge)] lg:rotate-[2deg]">
                <p className="m-0 text-[13px] text-muted-foreground">{t.example}</p>
                <p className="display m-0 mt-0.5 mb-4 text-[26px] font-semibold">{t.papa}</p>
                <SessionCard c={toCard(recent[0])} />
                <div className="mt-4 rounded-2xl border border-border bg-card p-3">
                  <p className="m-0 mb-1 text-[13px] font-semibold">{t.overN(recent.length)}</p>
                  <TrendChart points={recent.slice().reverse().map((s) => ({ date: s.startedAt, left: s.near.leftHits / s.near.leftTotal, right: s.near.rightHits / s.near.rightTotal }))} height={170} />
                </div>
                <div className="mt-4 rounded-2xl bg-warn-bg p-3.5 text-[14px] leading-relaxed text-warn"><b className="font-semibold">{t.noteT}</b><br />{t.note}</div>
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
                    { l: t.progLeft, a: prog.left[0] * 100, b: prog.left[1] * 100, s: "%" },
                    { l: t.progHints, a: prog.hints[0], b: prog.hints[1], s: "", d: 1 },
                    { l: t.progCoc, a: prog.coc[0], b: prog.coc[1], s: "", d: 2 },
                  ].map((t) => (
                    <div key={t.l} className="raised rounded-2xl p-4">
                      <p className="m-0 text-[13px] text-muted-foreground">{t.l}</p>
                      <p className="m-0 mt-1.5 text-[22px] font-semibold tracking-[-0.02em] tabular-nums">{t.d ? t.a.toFixed(t.d) : Math.round(t.a)}{t.s} → {t.d ? t.b.toFixed(t.d) : Math.round(t.b)}{t.s}</p>
                    </div>
                  ))}
                </div>
              )}
              <div className="raised overflow-hidden rounded-3xl">
                <div className="flex items-center justify-between border-b border-border px-4 py-3 text-[13px] text-muted-foreground"><span>{t.docHeadL}</span><span>{t.docHeadR}</span></div>
                <Table id="doctor-preview" label={t.docTableLabel}>
                  <TableCaption>{t.docCaption}</TableCaption>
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
                <div className="mb-3 flex items-center justify-between text-[13px] text-muted-foreground"><span>{t.replayOf}</span><span>{fmtDate(neglect.startedAt, { weekday: "short", day: "numeric", month: "short" })}</span></div>
                <div id="landing-replay"><Replay session={neglect} /></div>
                <figcaption className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.replayCap}</figcaption>
              </figure>
            </div>
            <div className="order-1 min-w-0 lg:sticky lg:top-28 lg:order-2">
              <H2 id="doc-h">{t.docH}</H2>
              <Lede className="mb-9">{t.docLede}</Lede>
              <ul className="m-0 flex list-none flex-col gap-4 p-0 text-[17px]">
                {t.docItems.map((t) => (
                  <li key={t} className="flex items-start gap-3.5"><span aria-hidden="true" className="mt-2.5 size-2 shrink-0 rounded-full bg-flame shadow-[0_0_10px_var(--glow)]" />{t}</li>
                ))}
              </ul>
              <div className="mt-9 flex flex-col gap-3 text-[16px]">
                <a id="doctor-demo-link" href="/doctor#demo">{t.docDemo}</a>
                <span>{t.clinicianA} <a id="clinicians-link" href="/docs#clinicians">{t.clinicianLink}</a>{t.clinicianB}</span>
              </div>
            </div>
          </div>
        </Section>

        {/* Feedback: the first three, then all of them. */}
        <Section id="feedback" labelledBy="feedback-h" className="band-dusk">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:items-end">
            <H2 id="feedback-h">{t.fbH}</H2>
            <div>
              <p className="m-0 text-[18px] leading-relaxed text-foreground/85">{t.fb1}</p>
              <p className="mt-4 mb-0 text-[18px] leading-relaxed"><strong className="font-semibold">{t.fb2a(FACTS.repliers)}</strong>{t.fb2b(FACTS.emails, FACTS.feedbackPrs)}</p>
            </div>
          </div>
          <ol id="feedback-list" className="mt-14 grid list-none gap-4 p-0 md:grid-cols-3">
            {FEEDBACK.map((f, i) => (
              <li key={`${f.pr}-${i}`} lang={lang === "en" ? undefined : "en"} hidden={!allReplies && i >= FEATURED} className={cn("lamp-edge flex flex-col rounded-3xl p-6 shadow-[var(--raise)]", i < FEATURED && "md:min-h-[22rem]")}>
                <p className={cn("m-0 text-[15px] leading-snug", f.named ? "font-semibold text-foreground" : "text-muted-foreground")}>{f.who}</p>
                <p className="m-0 mt-5 text-[13.5px] text-muted-foreground" lang={lang}>{t.told}</p>
                <p className="mt-1.5 mb-0 text-[18px] leading-snug font-medium tracking-[-0.01em]">{f.said}</p>
                <p className="m-0 mt-5 text-[13.5px] text-muted-foreground" lang={lang}>{t.changed}</p>
                <p className="mt-1.5 mb-0 text-[16px] leading-relaxed text-foreground/85">{f.changed} <a href={`https://github.com/harshbhx/purna/pull/${f.pr}`} aria-label={`Pull request ${f.pr}`}>#{f.pr}</a></p>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <Button type="button" variant="outline" size="lg" aria-expanded={allReplies} aria-controls="feedback-list" onClick={() => setAllReplies((v) => !v)}>
              <ChevronDown aria-hidden="true" className={cn("transition-transform duration-300", allReplies && "rotate-180")} />
              {allReplies ? t.showFirst : t.showAll(FEEDBACK.length)}
            </Button>
            <a id="compare-link" href={FACTS.compare} className="text-[16px]">{t.compare}</a>
          </div>
          <p className="mt-6 mb-0 max-w-[70ch] text-[15px] leading-relaxed text-muted-foreground">{t.fbNote}</p>
        </Section>

        {/* Research */}
        <Section id="research" labelledBy="res-h">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <H2 id="res-h">{t.resH}</H2>
            <p className="m-0 text-[17px] text-muted-foreground">{t.resLine} <a href="/docs#research">{t.resAll}</a></p>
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
              <H2 id="get-h">{t.getH}</H2>
              <Lede>{t.getLede}</Lede>
              <p className="mt-6 mb-0 rounded-2xl border border-dashed border-flame/50 px-4 py-3 text-[15.5px] leading-relaxed text-foreground/85"><strong className="font-semibold">{t.todayB}</strong>{t.today}</p>
            </div>
            <ol className="m-0 grid list-none gap-3 p-0">
              {[
                { icon: <Link2 />, t: t.get[0].t, b: t.get[0].b, href: "https://support.spectacles.com/hc/en-us/articles/37298351028884-Lens-Unlock", src: t.get[0].src },
                { icon: <Glasses />, t: t.get[1].t, b: t.get[1].b, href: "https://developers.snap.com/spectacles/get-started/start-building/publishing-lens", src: t.get[1].src },
                { icon: <MonitorPlay />, t: t.get[2].t, b: t.get[2].b, href: "/install", src: t.get[2].src },
                { icon: <Smartphone />, t: t.get[3].t, b: t.get[3].b, href: "/play", src: t.get[3].src },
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
          <H2 id="limits-h">{t.limitsH}</H2>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              { t: t.known, tone: "border-t-success", items: t.knownItems(FACTS.tests) },
              { t: t.notKnown, tone: "border-t-flame", items: t.notKnownItems },
              { t: t.next, tone: "border-t-side-r", items: t.nextItems },
            ].map((col) => (
              <div key={col.t} className={cn("raised rounded-3xl border-t-[3px] p-6", col.tone)}>
                <h3 className="display m-0 text-[24px] font-semibold">{col.t}</h3>
                <ul className="mt-4 mb-0 flex list-none flex-col gap-3 p-0 text-[16px] leading-relaxed text-foreground/85">
                  {col.items.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-6 mb-0 text-[15px] text-muted-foreground">{t.bench} <a href="/docs#results">{t.results}</a></p>
          <h2 id="priv-h" className="display mt-24 mb-0 text-[32px] font-semibold md:text-[40px]">{t.privH}</h2>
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
            <h2 id="code-h" className="display m-0 text-[40px] leading-tight font-semibold text-night-foreground md:text-[56px]">{t.codeH}</h2>
            <p className="mt-5 mb-0 text-[18px] leading-relaxed text-night-muted">{t.codeLede}</p>
            <form id="pair" noValidate onSubmit={pair} className="glass mt-11 w-full rounded-3xl p-5 text-left md:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="pair-code" className="text-night-muted">{t.codeLabel}</Label>
                  <Input id="pair-code" name="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="DIYA-7K3P" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={12}
                    className="border-white/15 bg-white/5 tracking-[0.12em] text-night-foreground uppercase placeholder:text-night-muted/70 focus-visible:border-flame focus-visible:ring-flame/25" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="pair-name" className="text-night-muted">{t.nameLabel}</Label>
                  <Input id="pair-name" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePh} autoComplete="off" maxLength={40}
                    className="border-white/15 bg-white/5 text-night-foreground placeholder:text-night-muted/70 focus-visible:border-flame focus-visible:ring-flame/25" />
                </div>
              </div>
              <div id="pair-msg" className="mt-3 empty:hidden">{err && <Alert variant="danger">{err}</Alert>}</div>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Button type="submit" variant="flame" size="lg" disabled={busy}>{t.seePractice}</Button>
                <Button type="button" variant="night" size="lg" onClick={onExample}>{t.seeExample}</Button>
              </div>
            </form>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
