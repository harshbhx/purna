// Today: how the week is going and one button to start, then the latest round, what they noticed, and one small thing to try.
import { Check, ChevronRight, RefreshCw, Stethoscope, X } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { RoundFlower } from "@/components/brand/round-flower";
import { useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { checkDue } from "@/lib/checks";
import { KESSLER } from "@/lib/facts";
import { dayKey, dateOf, daysFrom, noticedLately, weekOf } from "@/lib/family";
import { flowerOf, flowerOfCard, petalFor } from "@/lib/flower";
import { fmtDate, fmtWhen } from "@/lib/format";
import { handOn } from "@/lib/hand-on";
import type { Step } from "@/lib/here";
import { foundWords, locale, presetName, useLang, useT } from "@/lib/i18n";
import { dizzyHelp, PLAY } from "@/lib/play-text";
import { useInstall } from "@/lib/install";
import { useStart } from "@/lib/start";
import { NOTICED, type NoticedKind, type SessionCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "./app";
import { Block, BlockH, Small } from "./block";
import { Chair, Clock, TIPS } from "./drawn";
import { TabTitle } from "./frame";
import { Fit, NoticedPicture } from "./pictures";
import { WeekFlower } from "./week-flower";

export function Today() {
  const t = useT(), lang = useLang(), { me, demo } = useApp();
  const newest = me.sessions[0];
  // A page is new until there's a little to look back on: four rounds, or two weeks.
  const fresh = me.sessions.length < 4 || (!!me.patient.createdAt && Date.now() - Date.parse(me.patient.createdAt) < 14 * 86400000);
  const note = me.notes[0] && Date.now() - Date.parse(me.notes[0].createdAt) < 21 * 86400000 ? me.notes[0] : null;
  return (
    <>
      <TabTitle sub={new Date().toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long" })}>{t.practiceOf(me.patient.name)}</TabTitle>
      {demo && <ExampleNote />}
      <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
        <ThisWeek className={newest ? "lg:col-span-7" : "lg:col-span-12"} />
        {newest && <Latest c={newest} className="lg:col-span-5" />}
        {!demo && fresh && <FirstSteps className="lg:col-span-12" />}
        <Noticed className="lg:col-span-12" />
        <SmallThing className={note ? "lg:col-span-7" : "lg:col-span-12"} />
        {note && <NewNote text={note.text} at={note.createdAt} file={note.file} className="lg:col-span-5" />}
      </div>
    </>
  );
}

function ExampleNote() {
  const t = useT(), { leaveExample } = useApp();
  return (
    <p id="demo-note" className="m-0 mb-4 flex flex-wrap items-center gap-x-5 gap-y-1 px-3 text-[17px] text-muted-foreground md:px-4">
      <span className="max-w-[62ch]">{t.exampleB}</span>
      <a href="/family" onClick={(e) => { e.preventDefault(); leaveExample(); window.scrollTo({ top: 0, behavior: "instant" }); }} className="inline-flex min-h-12 items-center font-semibold whitespace-nowrap">{t.exampleLeave}</a>
    </p>
  );
}

function ThisWeek({ className }: { className?: string }) {
  const t = useT(), lang = useLang(), { me, demo } = useApp(), start = useStart(), w = t.week, asked = !!me.plan?.check, due = checkDue(me.sessions);
  const { days, count, before } = useMemo(() => weekOf(me.sessions.map((s) => s.startedAt)), [me.sessions]);
  const first = me.sessions.length === 1 && count === 1, never = !me.sessions.length;
  const line = never ? w.never : first ? w.first : count ? w.days(count) : before ? w.fresh : w.none;
  const theirs = me.amount && t.amount(me.amount.minutes, me.amount.days);        // what the therapist suggests, in place of Purna's own words for how much
  const more = never ? w.neverB : count ? w.each : before ? w.before(before) : theirs ? null : w.few;
  const set = asked ? t.check.planned : me.standing?.aside && (!me.plan || me.plan.stands) ? t.planAside : me.plan ? (me.plan.eased ? t.planEased : (me.plan.stands ? t.planStands : t.planSet)(presetName(me.plan.preset, lang), me.plan.hintDelayS)) : null;
  const short = (d: Date) => d.toLocaleDateString(locale(lang), { weekday: "short" }).replace(/\.$/, ""), long = (d: Date) => d.toLocaleDateString(locale(lang), { weekday: "long" });
  const label = w.aria(days.filter((d) => d.lit).map((d) => long(d.date)).join(", "), long(new Date()));
  return (
    <Block on="night" id="week" className={cn("justify-center lg:min-h-[500px]", className)}>
      {/* The button comes straight after the words, so that it's on the first screen of a phone and of a laptop: it's what this page is opened for every day.
          On a wide screen the sentence runs across the top and the flower has the room under it. */}
      <div className="grid flex-1 items-center gap-x-6 gap-y-5 sm:grid-cols-[1fr_1.2fr] lg:grid-cols-[1fr_1.7fr] lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-y-3">
        <WeekFlower days={days} name={short} label={label} className="order-2 mx-auto max-w-[min(340px,46dvh)] sm:max-w-[460px] lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:mr-0 lg:self-end" />
        <div className="flex h-full flex-col items-start justify-between gap-6 lg:contents">
          <div className="lg:contents">
            <div className="lg:col-span-2 lg:row-start-1">
              <h2 id="week-h" className="m-0 font-sans text-[19px] font-semibold tracking-normal text-night-muted">{w.h}</h2>
              <p id="week-line" className="display m-0 mt-2 text-[clamp(34px,4vw,56px)] leading-[1.02] text-balance">{line}</p>
            </div>
            <p className="m-0 mt-4 max-w-[32ch] text-[18px] leading-normal text-night-muted lg:col-start-1 lg:row-start-2 lg:mt-1">{theirs && <b id="amount-note" className="mb-2 block font-semibold text-white">{theirs}</b>}{more}</p>
          </div>
          <div className="flex w-full flex-col items-start gap-4 lg:col-start-1 lg:row-start-3 lg:mt-5 lg:[&_a]:whitespace-nowrap">
            {set && (
              <p id="plan-note" className="m-0 flex items-start gap-3 rounded-2xl bg-night-raised px-4 py-3 text-[17px] leading-snug">
                <Stethoscope aria-hidden="true" className="mt-0.5 size-[21px] shrink-0 text-marigold" />{set}
              </p>
            )}
            <Button asChild size="xl" className="max-sm:w-full"><a id="start-round" href={asked ? start.check : start.href}>{asked ? t.check.start : t.start}</a></Button>
            {!asked && !demo && due && due.getTime() <= Date.now() && <p id="check-due" className="m-0 text-[17px] leading-snug text-night-muted">{t.check.today} <a href={start.check} className="inline-flex min-h-12 items-center">{t.check.start}</a></p>}
          </div>
        </div>
      </div>
    </Block>
  );
}

/** The newest round, large: its flower, both sides counted, one sentence. */
function Latest({ c, className }: { c: SessionCard; className?: string }) {
  const t = useT(), lang = useLang(), { me, to, full } = useApp(), s = full.get(c.id);
  const petals = useMemo(() => (s ? flowerOf(s) : flowerOfCard(c)), [s, c]);
  return (
    <Block id="latest" className={cn("justify-between gap-6", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <h2 id="latest-h" className="m-0 font-sans text-[19px] font-semibold tracking-normal">{c.check ? t.check.latest : me.sessions.length === 1 ? t.firstRound : t.latest}</h2>
        <span className="when text-[17px] text-muted-foreground">{fmtWhen(c.startedAt, lang)}</span>
      </div>
      <RoundFlower petals={petals} left={[c.leftHits, c.leftTotal]} right={[c.rightHits, c.rightTotal]} words={{ left: t.left, right: t.right, of: t.ofN }} label={foundWords(c, lang)} ground="page" className="latest-round mx-auto w-full max-w-[264px] sm:max-w-[300px] [&_.display]:text-[30px]" />
      {/* The week's flower stands beside it, and its petals are days: so each says what a petal is. */}
      <p id="latest-petals" className="m-0 text-center text-[17px] leading-snug text-balance text-muted-foreground">{t.petals}{petals.some((p) => !p.found) && ` ${t.dashed}`}</p>
      <div className="flex flex-col items-start gap-4">
        <p className="line display m-0 text-[clamp(25px,2.3vw,31px)] leading-[1.12] font-bold text-balance">{foundWords(c, lang)}</p>
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <Button asChild size="lg" variant="outline"><a id="see-latest" href={to("rounds", c.id)}>{t.see}</a></Button>
          {c.comfort && <span className="text-[17px] text-muted-foreground">{t.felt(c.comfort)}</span>}
        </div>
        <p className="m-0 text-[17px] leading-snug text-muted-foreground">{t.notDiagnosis}</p>
        {c.comfort === "dizzy" && <p className="m-0 rounded-2xl bg-danger-bg px-4 py-3 text-[17px] leading-snug text-danger">{dizzyHelp(PLAY[lang])} {t.dizzy}</p>}
      </div>
    </Block>
  );
}

function Noticed({ className }: { className?: string }) {
  const { noticed: n } = useT(), { me, noticed, shares, demo } = useApp();
  const [when, setWhen] = useState<"today" | "yesterday">("today");
  const day = dayKey(daysFrom(new Date(), when === "today" ? 0 : -1)), on = noticed.on(day);
  const lately = useMemo(() => noticedLately(noticed.days), [noticed.days]);
  // Before anyone has been given a link, there's nobody to see it yet: say so.
  const seen = demo || shares.length > 0 || me.notes.length > 0;
  const things = NOTICED.filter((k): k is Exclude<NoticedKind, "none"> => k !== "none"), none = on.indexOf("none") >= 0;
  return (
    <Block on="petal" id="noticed" className={className}>
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-4">
        <div className="max-w-[640px]">
          <BlockH id="noticed">{n.h[when]}</BlockH>
          <Small className="mt-2.5 text-[18px]">{seen ? n.b : n.bNobody}</Small>
        </div>
        <div role="radiogroup" aria-label={n.when.label} className="seg seg-big bg-foreground/8!">
          {(["yesterday", "today"] as const).map((x) => <label key={x}><input type="radio" name="noticed-day" checked={when === x} onChange={() => setWhen(x)} /><span className="min-h-12!">{n.when[x]}</span></label>)}
        </div>
      </div>
      <ul className="m-0 mt-7 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-6">
        {things.map((k) => {
          const mine = on.indexOf(k) >= 0;
          return (
            <li key={k} className="flex">
              <button type="button" data-kind={k} aria-pressed={mine} onClick={() => noticed.tap(day, k)}
                className={cn("relative flex w-full cursor-pointer flex-col items-center gap-3 rounded-[26px] border-[3px] bg-card px-3 pt-5 pb-4 text-center text-[17px] leading-[1.24] font-semibold text-foreground outline-none transition-[border-color,transform] duration-200 ease-out-soft focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring active:scale-[0.98]",
                  mine ? "border-marigold" : "border-transparent hover:border-petal-line")}>
                <NoticedPicture kind={k} h={84} className="w-full px-1" />
                <span>{n.kinds[k]}</span>
                {mine && <span aria-hidden="true" className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-marigold text-[#2a1140] animate-[fade-in_160ms_ease-out]"><Check strokeWidth={3.2} className="size-[18px]" /></span>}
              </button>
            </li>
          );
        })}
      </ul>
      {on.indexOf("pills") >= 0 && <p id="noticed-pills" role="status" className="m-0 mt-4 rounded-2xl bg-danger-bg px-4 py-3 text-[17px] leading-snug text-danger">{n.pillsB}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" data-kind="none" aria-pressed={none} onClick={() => noticed.tap(day, "none")}
          className={cn("inline-flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-full border-[3px] bg-card px-6 text-[18px] font-semibold text-foreground outline-none transition-colors focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring", none ? "border-marigold" : "border-transparent hover:border-petal-line")}>
          {none && <Check aria-hidden="true" strokeWidth={3.2} className="size-5" />}{n.none[when]}
        </button>
        <p id="noticed-said" role="status" className={cn("m-0 max-w-[52ch] flex-1 basis-[190px] text-[17px] leading-snug", noticed.said === "refused" ? "font-semibold text-danger" : "text-muted-foreground")}>{noticed.said ? n.said[noticed.said] : n.own}</p>
      </div>
      {noticed.days.length > 1 && lately.length > 0 && (
        <div id="noticed-lately" className="mt-7 border-t-2 border-petal-line pt-5">
          <h3 className="m-0 font-sans text-[18px] font-semibold tracking-normal">{n.lately}</h3>
          <ul className="m-0 mt-3 flex list-none flex-wrap gap-x-8 gap-y-3 p-0 text-[17px]">
            {lately.map((x) => (
              <li key={x.kind} className="flex items-center gap-2.5">
                <NoticedPicture kind={x.kind as Exclude<NoticedKind, "none">} h={34} />
                <span><span className="sr-only">{n.kinds[x.kind]}: </span>{n.days(x.days)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Block>
  );
}

/** Kessler Foundation's advice for families, one piece a day, each with its thing beside it (TIPS). */
function SmallThing({ className }: { className?: string }) {
  const t = useT(), { t: site } = useSite(), tips = site.families.help;
  const [turn, setTurn] = useState(0), today = Math.floor(dateOf(dayKey(new Date())).getTime() / 86400000), i = (today + turn) % tips.length, thing = TIPS[i], drawn = "float-right mb-3 ml-5 w-[104px] sm:ml-8 sm:w-[172px]";
  return (
    <Block on="marigold" id="tip" className={cn("justify-between gap-6", className)}>
      <div aria-live="polite" className="flow-root">
        {thing === "chair" ? <Chair className={drawn} /> : thing === "clock" ? <Clock className={drawn} /> : <Fit key={i} name={thing} h={168} className="float-right mb-3 ml-5 w-[112px] max-sm:[--h:108px] sm:ml-8 sm:w-[190px]" />}
        <h2 id="tip-h" className="m-0 font-sans text-[19px] leading-snug font-semibold tracking-normal">{t.tip.h}</h2>
        <p className="display m-0 mt-3 text-[clamp(29px,3.1vw,42px)] leading-[1.05] text-balance">{tips[i].t}</p>
        <p className="m-0 mt-3 max-w-[46ch] text-[19px] leading-normal">{tips[i].b}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button size="lg" variant="outline" className="border-[#2a1140]/60 hover:border-[#2a1140]" onClick={() => setTurn((n) => n + 1)}><RefreshCw />{t.tip.another}</Button>
        <p className="m-0 flex flex-1 basis-[240px] flex-wrap items-center gap-x-2 text-[17px] leading-snug">{site.families.helpB} <a href={KESSLER} className="inline-flex min-h-12 items-center">{site.families.helpSource}</a></p>
      </div>
    </Block>
  );
}

function NewNote({ text, at, file, className }: { text: string; at: string; /** It came with a file. */ file?: boolean; className?: string }) {
  const t = useT(), lang = useLang(), { to } = useApp();
  return (
    <Block id="new-note" className={cn("justify-between gap-6", className)}>
      <div>
        <h2 id="new-note-h" className="m-0 font-sans text-[19px] font-semibold tracking-normal">{t.newNote}</h2>
        <blockquote className="m-0 mt-4 text-[20px] leading-[1.45] whitespace-pre-wrap">{text}</blockquote>
        {file && <p id="new-note-file" className="m-0 mt-3 text-[17px] leading-snug text-muted-foreground">{t.own.fromFile} {t.own.fileAsk}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild size="lg" variant="outline"><a href={to("therapist")}>{t.allNotes}</a></Button>
        <span className="text-[17px] text-muted-foreground">{fmtDate(at, { weekday: "long", day: "numeric", month: "long" }, lang)}</span>
      </div>
    </Block>
  );
}

/** What a new page is worth setting up, ticking itself off. Each one done is a petal. */
function FirstSteps({ className }: { className?: string }) {
  const t = useT().steps, { me, shares, own, here, keep, to } = useApp(), { way } = useInstall(), start = useStart();
  const done = here.steps ?? [];
  const mark = (s: Step) => { if (done.indexOf(s) < 0) keep({ steps: [...done, s] }); };
  // A link that's working says it for itself, whichever phone it was made on.
  useEffect(() => { if (shares.length || me.notes.length) mark("share"); }, [shares.length, me.notes.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const steps: { id: string; h: string; b: string; ok: boolean; href?: string; onClick?: () => void; file?: boolean }[] = [
    { id: "round", h: me.sessions.length ? t.round : t.roundYet, b: me.sessions.length ? t.roundB : t.roundYetB, ok: me.sessions.length > 0, href: start.href },
    ...(own ? [] : [
      { id: "share", h: t.share, b: t.shareB, ok: done.indexOf("share") >= 0, href: to("therapist") },
      { id: "invite", h: t.invite, b: t.inviteB, ok: done.indexOf("invite") >= 0, href: to("family") },
    ]),
    { id: "print", h: t.print, b: t.printB, ok: done.indexOf("print") >= 0, href: "/print/fridge-card.pdf", onClick: () => mark("print"), file: true },
    { id: "remind", h: t.remind, b: t.remindB, ok: done.indexOf("remind") >= 0, href: to("family") },
    ...(way ? [{ id: "home", h: t.home, b: way === "ios" ? t.homeSafari : t.homeB, ok: way === "on", href: to("family") }] : []),
  ];
  const n = steps.filter((s) => s.ok).length;
  if (here.hidden || n === steps.length) return null;
  const petal = petalFor(steps.length);
  return (
    <Block on="plain" id="steps" className={cn("gap-6", className)}>
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="size-[72px] shrink-0 overflow-visible">
          {steps.map((s, i) => <path key={s.id} d={petal} transform={`rotate(${(i * 360) / steps.length} 50 50)`} className={s.ok ? "fill-marigold" : "fill-dusk-deep dark:fill-night-raised"} />)}
        </svg>
        <div className="min-w-0 flex-1">
          <BlockH id="steps">{t.h}</BlockH>
          <Small className="mt-1">{t.done(n, steps.length)}</Small>
        </div>
        <button type="button" onClick={() => { keep({ hidden: true }); window.setTimeout(() => handOn("tab-h"), 0); }} aria-label={t.hide} title={t.hide} className="grid size-12 shrink-0 cursor-pointer place-items-center self-start rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:outline-3 focus-visible:outline-ring"><X aria-hidden="true" className="size-6" /></button>
      </div>
      <ul className={cn("m-0 grid list-none gap-x-8 p-0 lg:gap-x-6", steps.length > 5 ? "lg:grid-cols-3" : "lg:grid-cols-5")}>
        {steps.map((s) => {
          const words: ReactNode = (
            <>
              <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-full", s.ok ? "bg-marigold text-[#2a1140]" : "border-2 border-dashed border-input")}>{s.ok && <Check strokeWidth={3} className="size-5" />}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[18px] leading-snug font-semibold">{s.h}{s.ok && <span className="sr-only">, {t.ticked}</span>}</span>
                <span className="mt-0.5 block text-[17px] leading-snug text-muted-foreground">{s.b}</span>
              </span>
              {!s.ok && <ChevronRight aria-hidden="true" className="size-6 shrink-0 self-center text-muted-foreground lg:hidden" />}
            </>
          );
          const shape = "flex min-h-[64px] w-full items-start gap-3.5 py-3.5 text-foreground no-underline lg:flex-col lg:gap-3";
          return (
            <li key={s.id} data-step={s.id} data-done={s.ok || undefined} className="border-t-2 border-border lg:border-t-0">
              {s.ok ? <div className={shape}>{words}</div>
                : <a href={s.href} onClick={s.onClick} {...(s.file ? { target: "_blank", rel: "noopener" } : {})} className={cn(shape, "rounded-xl outline-none hover:text-link focus-visible:outline-3 focus-visible:outline-ring")}>{words}</a>}
            </li>
          );
        })}
      </ul>
    </Block>
  );
}
