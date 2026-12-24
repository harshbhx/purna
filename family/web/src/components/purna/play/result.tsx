// What a round came to, in the order people want it: the flower, one sentence, keeping it, another round (with what stands on
// the table a tap away), then the search on the table and every number folded away. Keeping it comes before another round, so
// that nobody plays on past it, and the card keeps the rounds before it too if nobody has saved those. The person who played
// sees the flower first; the rest is for whoever sits with them.
//
// A sitting is a few rounds: about ten minutes, on most days. So once it's kept, another round is the thing to press, with how much of
// today's ten there has been, and right under it the way to stop, which needs no reason and asks when the next one is. After
// "tired", or ten minutes, that question comes first. Nothing counts days in a row, and a first day may be one round.
import { Check, ChevronRight, Clock, Play as PlayIcon, RotateCcw, Send, Stethoscope } from "lucide-react";
import { useState, type ReactNode } from "react";
import { RoundFlower } from "@/components/brand/round-flower";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SITE } from "@/lib/facts";
import { flowerOf } from "@/lib/flower";
import { fmtDate, fmtWhen } from "@/lib/format";
import { measuresIn, STRINGS } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";
import { sideWord } from "@/lib/objects";
import { PLAY, sentenceOf } from "@/lib/play-text";
import { readActive } from "@/lib/round";
import { bisectWords, measures, readPlayed, toCard, unsaved, worthKeeping } from "@/lib/session";
import { shareFlower } from "@/lib/share-flower";
import type { Goes } from "@/lib/in-a-row";
import { TEN, today } from "@/lib/ten-minutes";
import type { SessionCard, SessionJson } from "@/lib/types";
import { whereIs } from "@/lib/unsent";
import { XR } from "@/lib/xr-text";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { BackToList } from "@/components/clinic/back-to-list";
import { newcomer } from "@/lib/new-person";
import { NextOne } from "./next-one";
import { SaveCard } from "./save-card";

export function Result({ session, comfort, step, lang, known, saved, calm, onAgain, things, checkBefore, table, replay, missed, note, onTried, onSee, onKept, went, done = false, older = false, due = false }: {
  session: SessionJson; comfort: Comfort | null; step: "more" | "fewer" | null; lang: Lang;
  /** The name on the family page this device has, and the rounds saved there. */
  known?: string; saved?: SessionCard[]; calm: boolean; onAgain: () => void;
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
  /** The page this sitting's rounds have gone to by themselves since, by its name. */
  went?: string;
  /** "That's enough for today" was pressed between two rounds. */
  done?: boolean;
  /** This one is from before, not the round that has just been played. */
  older?: boolean;
  /** A check was somebody else's try, so it's still to be done: that comes next. */
  due?: boolean;
}) {
  const t = PLAY[lang], n = session.near, right = session.settings.side === "R";
  const simple = session.settings.feedback === "simple", petals = flowerOf(session), sentence = sentenceOf(t, session);
  // Nothing found has no flower to keep or send.
  const none = n.leftHits + n.rightHits === 0;
  // The rounds before it that aren't saved yet go with it. When this one has nothing to keep, the card is about those alone, and
  // when it was somebody else's, the page turns to the one before it: what's asked about is always what's shown, or says when it was.
  const [toKeep] = useState(() => { const before = unsaved(!!known).filter((s) => s.sessionId !== session.sessionId); return !went && worthKeeping(session, !!known) ? [session, ...before] : before; });
  const [keep, ...also] = toKeep;
  const tried = () => { setKept(true); onTried(keep); if (also.length) onSee(also[0]); };
  // Until the card has done its work, it's the one thing to press.
  const [kept, setKept] = useState(!!went), [day] = useState(() => { const d = today([...readPlayed().map(toCard), ...(saved ?? [])]); return { ...d, minutes: Math.max(d.minutes, Math.floor(readActive() / 60)) }; }), ten = day.minutes >= TEN;
  /** Somebody a therapist has just started with: their page is made on the therapist's own, not as a page of this device, and what's
   *  left of today, or tomorrow, isn't settled here. */
  const [fresh, setFresh] = useState(newcomer);
  const waits = !!went && whereIs(session.sessionId) === "here";                          // no internet: they go oldest first, so this one is the last to leave
  const [enough, setEnough] = useState(done), stop = enough || ten || comfort === "tired";
  const [sent, setSent] = useState(false);
  const share = async () => { setSent((await shareFlower(petals, sentence, fmtDate(session.startedAt, { weekday: "long", day: "numeric", month: "long" }, lang), STRINGS[lang].round.notTest, `${t.shareLine(known ?? null)}\n${SITE}/play`)) === "saved"); };
  return (
    <div id="play-result" className="flex flex-col gap-16 md:gap-24">
      <section aria-labelledby="result-h" className="grid items-center gap-x-16 gap-y-7 lg:grid-cols-[1.08fr_1fr]">
        <div className="flex flex-col items-center gap-4 lg:gap-6">
        <RoundFlower petals={petals} left={[n.leftHits, n.leftTotal]} right={[n.rightHits, n.rightTotal]} label={sentence} blooms={!calm}
          words={{ left: t.left, right: t.right, of: STRINGS[lang].ofN }} className="w-full max-w-[330px] lg:max-w-[500px] [&_svg]:mx-auto [&_svg]:max-w-[36svh] lg:[&_svg]:max-w-none" />
        <p id="petals-say" className="m-0 max-w-[34ch] text-center text-[17px] leading-snug text-balance text-night-muted lg:max-w-none">{t.petals}{petals.some((p) => !p.found) && ` ${t.dashed}`}</p>
        </div>
        <div className="flex flex-col items-start gap-5">
          <h1 id="result-h" tabIndex={-1} className="display m-0 text-[clamp(34px,4.1vw,56px)] leading-[1.05] text-balance outline-none">
            {simple ? <span id="play-simple">{sentence}</span> : sentence}
          </h1>
          {checkBefore !== undefined && !simple && (
            <p id="check-before" className="m-0 max-w-[48ch] text-[19px] leading-normal text-night-muted">
              {checkBefore ? `${t.check.before(fmtDate(checkBefore.startedAt, { day: "numeric", month: "long" }, lang), checkBefore.leftHits, checkBefore.leftTotal, checkBefore.rightHits, checkBefore.rightTotal)} ${t.check.chance}` : t.check.alone}
            </p>
          )}
          {comfort === "tired" && <p className="m-0 text-[19px] text-night-muted">{t.tiredB}</p>}
          {comfort === "fine" && step && <p className="m-0 text-[19px] text-night-muted">{step === "more" ? t.more : t.fewer}</p>}
          {comfort === "dizzy" && <Alert variant="danger">{t.dizzyB}</Alert>}
          {ten && comfort !== "dizzy" && <Alert id="break-due">{t.rest}</Alert>}
          {note}
          {went && !fresh && (
            <div id="went" className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[19px]">
              <p role="status" className="m-0 flex items-start gap-2.5 font-semibold">{waits ? <Clock className="mt-0.5 size-6 shrink-0" aria-hidden="true" strokeWidth={2.4} /> : <Check className="size-6 shrink-0 text-marigold" aria-hidden="true" strokeWidth={2.6} />}{waits ? t.kept(went) : t.saved(went)}</p>
              <Button asChild size="lg" variant="night"><a href="/family">{t.open}</a></Button>
            </div>
          )}
          {fresh && <BackToList name={fresh.name} onNobody={() => setFresh(null)} />}
          {keep && !fresh && <SaveCard key={keep.sessionId} session={keep} t={t} h={keep !== session ? t.unsaved(toKeep.length) : none ? t.saveRound : undefined} known={known} when={older || keep !== session ? fmtWhen(keep.startedAt, lang) : undefined} also={also} alsoSays={XR[lang].also(also.length)} onTried={tried} goesOn={!!onKept && !stop} onSaved={(to) => { setKept(true); onKept?.(to); }} />}
          {stop && !fresh && comfort !== "dizzy" && <NextOne lang={lang} asked={enough} />}
          {comfort !== "dizzy" && <Button id="play-again" size="xl" variant={stop || fresh || (keep && !kept) ? "night" : "flame"} className="max-sm:w-full" onClick={onAgain}><RotateCcw className="!size-5" />{due ? t.check.start : checkBefore !== undefined ? t.check.usual : t.again}</Button>}
          {!stop && !fresh && comfort !== "dizzy" && (
            <div className="flex w-full flex-col items-start gap-4">
              {day.first ? <p id="play-today" className="m-0 text-[17px] text-night-muted">{t.firstDay}</p> : day.minutes > 0 && !older && (
                <div id="play-today" className="w-full max-w-[360px]">
                  <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-white/14"><div className="h-full rounded-full bg-marigold" style={{ width: `${(100 * day.minutes) / TEN}%` }} /></div>
                  <p className="m-0 mt-2.5 text-[17px] leading-snug text-night-muted">{t.minutes(day.minutes)}</p>
                </div>
              )}
              <Button id="play-stop" size="lg" variant="night" className="max-sm:w-full" onClick={() => setEnough(true)}>{t.enough}</Button>
            </div>
          )}
          {comfort !== "dizzy" && things}
          {!none && <Button id="play-share" size="lg" variant="night" onClick={() => void share()}><Send />{t.share}</Button>}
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
          <Button id="play-doctor" variant="night" asChild><a href="/doctor#played"><Stethoscope />{t.therapist}</a></Button>
        </div>
      </section>
    </div>
  );
}
