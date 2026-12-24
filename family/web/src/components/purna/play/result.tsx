// What a round came to, and where a sitting ends: the flower, one sentence, and then one thing at a time. The person who played sees that
// much; the search on the table and every number, folded away, come under it for whoever sits with them.
//
// The one thing is the yellow one, and there's never a second (`now`). First it's keeping the flower, because a round that nobody saves is
// gone with the tab. Once that's done it's another round, while today has room for one: from there on they follow each other
// (lib/in-a-row), so whoever practises sees this page twice, after the first round of the day and at the end. At the end it's when the next
// one is, with how today was above it: after "tired", after ten minutes, after a check, whenever they say that it's enough, and after the
// very first round there is. What stands on the table is chosen with another round, and on the first screen, and in Settings.
//
// Purna suggests about ten minutes, on most days, or their therapist another amount (`amount`), and it's said in words, never as a bar to
// fill. After "tired", or all of the amount, the question about the next one is there even before the flower is kept. After ten minutes a
// rest is suggested, whatever the amount. Nothing counts days in a row, and a first day may be one round.
import { ChevronRight, Play as PlayIcon, RotateCcw, Send, Stethoscope } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { RoundFlower } from "@/components/brand/round-flower";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useSteady } from "@/hooks/use-steady";
import { SITE } from "@/lib/facts";
import { flowerOf } from "@/lib/flower";
import { fmtDate, fmtWhen } from "@/lib/format";
import { measuresIn, STRINGS } from "@/lib/i18n";
import type { Goes } from "@/lib/in-a-row";
import type { Lang } from "@/lib/lang";
import { sideWord } from "@/lib/objects";
import { PLAY, sentenceOf, sentences } from "@/lib/play-text";
import { readActive } from "@/lib/round";
import { bisectWords, isKept, measures, readPlayed, toCard, unsaved, worthKeeping } from "@/lib/session";
import { shareFlower } from "@/lib/share-flower";
import { amountFor, roundsToday, TEN, today } from "@/lib/ten-minutes";
import type { SessionCard, SessionJson } from "@/lib/types";
import { isShut, sendUnsent, whereIs } from "@/lib/unsent";
import { cn } from "@/lib/utils";
import { XR } from "@/lib/xr-text";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { BackToList } from "@/components/clinic/back-to-list";
import { newcomer } from "@/lib/new-person";
import { DayFlowers } from "./day-flowers";
import { NextOne } from "./next-one";
import { OnPage, SaveCard } from "./save-card";

export function Result({ session, comfort, step, lang, known, saved, amount = amountFor(), calm, onAgain, things, checkBefore, table, replay, missed, note, onTried, onSee, onKept, older = false, due = false, went, done = false, trial = false }: {
  session: SessionJson; comfort: Comfort | null; step: "more" | "fewer" | null; lang: Lang;
  /** The name on the family page this device has, and the rounds saved there. */
  known?: string; saved?: SessionCard[]; /** How much is suggested, and by whom. */ amount?: ReturnType<typeof amountFor>; calm: boolean; /** `over`: the sitting had come to its end, so this begins another one. */ onAgain: (over: boolean) => void;
  /** What the next round's table can hold, to choose from. */
  things?: ReactNode;
  /** After a check: the one before it, null when there wasn't one. */
  checkBefore?: SessionCard | null;
  /** The search, drawn on the table; none when the therapist asked for one plain line. `replay` plays it back. */
  table: ReactNode | null; replay?: () => void; missed: boolean; note?: ReactNode;
  /** It was somebody else's try: a round the therapist chose goes on waiting. */
  onTried: (s: SessionJson) => void;
  /** Turns the page to a round before it, which is asked about next. */
  onSee: (s: SessionJson) => void;
  /** Somebody has said whose round it is, and that's where it went: so do the next ones of this sitting (lib/in-a-row). */
  onKept?: (to: Goes) => void;
  /** This one is from before, not the round that has just been played. */
  older?: boolean;
  /** A check was somebody else's try, so it's still to be done: that comes next. */
  due?: boolean;
  /** The rounds of this sitting have gone to this person's page by themselves, so there's nothing to save. */
  went?: string;
  /** "That's enough for today" was pressed before this page came, so it's the end already. */
  done?: boolean;
  /** With Feel neglect on it was somebody trying what it's like, so there's nothing to keep, and nothing for a therapist to see. */
  trial?: boolean;
}) {
  const t = PLAY[lang], n = session.near, right = session.settings.side === "R", steady = useSteady();
  const simple = session.settings.feedback === "simple", petals = flowerOf(session), sentence = sentenceOf(t, session);
  // Nothing found has no flower to keep or send.
  const none = n.leftHits + n.rightHits === 0;
  // The rounds before it that aren't saved yet go with it. When this one has nothing to keep, or is kept already, the card is about those
  // alone, and when it was somebody else's, the page turns to the one before it: what's asked about is always what's shown, or says when it was.
  const [there] = useState(() => went !== undefined || isKept(session.sessionId)), waits = there && whereIs(session.sessionId) === "here", name = went ?? known;
  // On its way. Only once that has been tried is it known whether it has to wait here, or that their page doesn't open, or won't have it.
  const [looked, setLooked] = useState(false), shut = waits && isShut(session.sessionId), not = there && looked && whereIs(session.sessionId) === "refused";
  useEffect(() => { let on = true; void sendUnsent().then(() => { if (on) setLooked(true); }); return () => { on = false; }; }, []);
  const [toKeep] = useState(() => { if (trial) return []; const before = unsaved(!!known).filter((s) => s.sessionId !== session.sessionId); return !there && worthKeeping(session, !!known) ? [session, ...before] : before; });
  const [keep, ...also] = toKeep;
  const [kept, setKept] = useState(false), [trying, setTrying] = useState(false), [enough, setEnough] = useState(done);
  const tried = () => { setTrying(true); onTried(keep); if (also.length) onSee(also[0]); };
  const [all] = useState(() => [...readPlayed().map(toCard), ...(saved ?? [])]), [day] = useState(() => { const d = today(all); return { ...d, minutes: Math.max(d.minutes, Math.floor(readActive() / 60)) }; }), ten = day.minutes >= TEN;
  /** How much there's been today, beside what's suggested. */
  const minutes = amount.days ? t.minutesSet(day.minutes, amount.minutes, amount.days) : t.minutes(day.minutes);
  /** Somebody a therapist has just started with: their page is made on the therapist's own, not as a page of this device, and what's
   *  left of today, or tomorrow, isn't settled here. */
  const [fresh, setFresh] = useState(() => (trial ? null : newcomer()));
  /** The one thing to do now. `room`: that's another round, because today has room for one, and it isn't their first day. */
  const rests = day.minutes >= amount.minutes || enough || comfort === "tired", room = !rests && !day.first && checkBefore === undefined && (there || kept);
  const now = fresh ? "list" : keep && !kept && !trying ? "keep" : comfort === "dizzy" ? "rest" : trying || due || older || room || (!there && !keep && !rests) ? "again" : "when";
  // Said just now, on this page: the question about the next one takes the place of the button that was pressed.
  useEffect(() => { if (enough && !done) document.getElementById("next-h")?.focus({ preventScroll: true }); }, [enough, done]);
  // Kept: the question comes where the button was, and all of it is in view.
  useEffect(() => { if (kept) document.getElementById("next-one")?.scrollIntoView?.({ block: "nearest" }); }, [kept]);
  const next = comfort === "fine" && step ? (step === "more" ? t.more : t.fewer) : undefined;
  const [sent, setSent] = useState(false);
  const share = async () => { setSent((await shareFlower(petals, sentence, fmtDate(session.startedAt, { weekday: "long", day: "numeric", month: "long" }, lang), STRINGS[lang].round.notTest, `${t.shareLine(name ?? null)}\n${SITE}/play`)) === "saved"); };
  return (
    <div id="play-result" data-now={now} className={cn("flex flex-col gap-16 md:gap-24", !steady && "pointer-events-none")}>
      <section aria-labelledby="result-h" className="grid items-center gap-x-16 gap-y-6 lg:grid-cols-[1.08fr_1fr] lg:gap-y-7">
        <div className="flex flex-col items-center gap-4 lg:gap-6">
        <RoundFlower petals={petals} left={[n.leftHits, n.leftTotal]} right={[n.rightHits, n.rightTotal]} label={sentence} blooms={!calm}
          words={{ left: t.left, right: t.right, of: STRINGS[lang].ofN }} className={cn("w-full max-w-[330px] lg:max-w-[500px] [&_svg]:mx-auto lg:[&_svg]:max-w-none", there ? "[&_svg]:max-w-[29svh]" : "[&_svg]:max-w-[36svh]")} />
        {/* What a petal is, until they've seen a few. */}
        {all.length < 4 && <p id="petals-say" className="m-0 max-w-[34ch] text-center text-[17px] leading-snug text-balance text-night-muted lg:max-w-none">{t.petals}{petals.some((p) => !p.found) && ` ${t.dashed}`}</p>}
        </div>
        {/* min-w-0: a name of forty letters in one word is broken inside the column, and doesn't make it wider than a phone. */}
        <div className="flex min-w-0 flex-col items-start gap-5">
          <h1 id="result-h" tabIndex={-1} className="display m-0 text-[clamp(34px,4.1vw,56px)] leading-[1.05] text-balance outline-none">
            {simple ? <span id="play-simple">{sentence}</span> : sentence}
          </h1>
          {checkBefore !== undefined && !simple && (
            <p id="check-before" className="m-0 max-w-[48ch] text-[19px] leading-normal text-night-muted">
              {checkBefore ? `${t.check.before(fmtDate(checkBefore.startedAt, { day: "numeric", month: "long" }, lang), checkBefore.leftHits, checkBefore.leftTotal, checkBefore.rightHits, checkBefore.rightTotal)} ${t.check.chance}` : t.check.alone}
            </p>
          )}
          {comfort === "tired" && <p className="m-0 text-[19px] text-night-muted">{t.tiredB}</p>}
          {next && now !== "when" && <p className="m-0 text-[19px] text-night-muted">{next}</p>}
          {comfort === "dizzy" && <Alert variant="danger">{t.dizzyB}</Alert>}
          {note}
          {fresh && <BackToList name={fresh.name} onNobody={() => setFresh(null)} />}
          {keep && !fresh && <SaveCard key={keep.sessionId} session={keep} t={t} h={keep !== session ? t.unsaved(toKeep.length) : none ? t.saveRound : undefined} known={known} when={older || keep !== session ? fmtWhen(keep.startedAt, lang) : undefined} also={also} alsoSays={XR[lang].also(also.length)} onTried={tried} goesOn={!!onKept && !rests} onSaved={(to) => { setKept(true); if (!rests) onKept?.(to); }} folded={keep === session && !older} />}
          {ten && comfort !== "dizzy" ? <DayFlowers id="break-due" lang={lang} rounds={now === "when" ? roundsToday(all) : []} says={amount.minutes > TEN ? `${t.rest} ${minutes}` : t.rest} />
            : (now === "when" || (now === "again" && room && !older)) && (day.first || day.minutes > 0) && <DayFlowers lang={lang} rounds={roundsToday(all)} says={day.first ? t.firstDay : comfort === "tired" ? sentences(minutes)[0] : minutes} />}
          {(now === "when" || (now === "keep" && rests && comfort !== "dizzy")) && <NextOne lang={lang} bright={now === "when"} more={next} />}
          {not && <SaveCard session={session} t={t} known={known} onTried={() => onTried(session)} onSaved={() => setKept(true)} />}
          {there && !keep && !not && <OnPage says={shut ? sentences(t.shut)[0] : waits ? (looked ? t.kept(name ?? "") : t.saving) : name ? t.saved(name) : STRINGS[lang].noticed.said.saved} waits={waits && !shut} open={t.open} />}
          {comfort !== "dizzy" && <Button id="play-again" size="xl" variant={now === "again" ? "flame" : "night"} className="max-sm:w-full" onClick={() => onAgain(rests)}><RotateCcw className="!size-5" />{due ? t.check.start : checkBefore !== undefined ? t.check.usual : t.again}</Button>}
          {now === "again" && !due && things}
          {now === "again" && room && !older && <Button id="play-stop" size="lg" variant="ghost" className="-ml-3 px-3 text-night-muted" onClick={() => setEnough(true)}>{t.enough}</Button>}
          {!none && !fresh && <Button id="play-share" size="lg" variant="ghost" className="-ml-3 px-3" onClick={() => void share()}><Send />{t.share}</Button>}
          <p role="status" className="m-0 text-[16px] text-night-muted empty:hidden">{sent && t.shared}</p>
        </div>
      </section>
      {table && (
        <section aria-labelledby="see-h">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <div>
              <h2 id="see-h" className="display m-0 text-[clamp(30px,3.4vw,44px)]">{t.seeH}</h2>
              <p className="m-0 mt-2 max-w-[60ch] text-[18px] text-night-muted">{!!n.events.length && <>{t.seeLine} </>}{missed && t.seeMissed}</p>
            </div>
            {replay && <Button id="play-back" size="lg" variant="night" onClick={replay}><PlayIcon />{t.replay}</Button>}
          </div>
          {table}
        </section>
      )}
      <section className="flex flex-col gap-5">
        <details id="play-numbers" className="group rounded-3xl bg-night-raised px-6 sm:px-8">
          <summary className="flex min-h-[72px] cursor-pointer list-none items-center justify-between gap-4 text-[21px] font-semibold outline-none focus-visible:outline-3 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">{t.numbers}<ChevronRight className="size-6 transition-transform group-open:rotate-90" aria-hidden="true" /></summary>
          <dl id="play-measures" className="m-0 grid gap-x-14 pb-6 lg:grid-cols-2">
            {(lang === "en" ? measures(session) : measuresIn(session, lang)).map((m) => (
              <div key={m.label} className="flex justify-between gap-5 border-t border-border py-3 text-[17px]"><dt className="text-night-muted">{m.label}</dt><dd className="m-0 text-right font-semibold tabular-nums">{m.value}</dd></div>
            ))}
          </dl>
          {session.bisection && (
            <p id="bisect-note" lang="en" className="m-0 pb-6 text-[16px] text-night-muted">
              Line halving: the middles were marked {bisectWords(session.bisection.meanDevPct).toLowerCase()} on average. People with {sideWord(right ? "R" : "L")} neglect often mark toward the {right ? "left" : "right"}. It's a trend to watch, never a pass or fail.
            </p>
          )}
        </details>
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4">
          <p className="m-0 max-w-[60ch] text-[16px] text-night-muted">{STRINGS[lang].notDiagnosis}</p>
          {!fresh && !trial && <Button id="play-doctor" variant="night" asChild><a href="/doctor#played"><Stethoscope />{t.therapist}</a></Button>}
        </div>
      </section>
    </div>
  );
}
