// What a round came to, in the order people want it: one sentence, what to do next, Save, then every number folded away.
// The search itself, drawn on the table, sits between the two parts (.play-result in styles.css lays them out).
import { ChevronRight, RotateCcw, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { measuresIn, STRINGS } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";
import { sideWord } from "@/lib/objects";
import { PLAY } from "@/lib/play-text";
import { readActive } from "@/lib/round";
import { bisectWords, measures } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { SaveCard } from "./save-card";

export function ResultHead({ session, comfort, step, lang }: { session: SessionJson; comfort: Comfort | null; step: "more" | "fewer" | null; lang: Lang }) {
  const t = PLAY[lang], n = session.near, found = n.leftHits + n.rightHits, whole = n.leftTotal + n.rightTotal;
  return (
    <div className="play-head flex flex-col gap-3">
      <h1 id="result-h" tabIndex={-1} className="display m-0 text-[clamp(31px,3.5vw,46px)] leading-[1.1] text-balance outline-none">
        {session.settings.feedback === "simple" ? <span id="play-simple">{t.simple(found, found === whole)}</span> : found === whole ? t.all : found === 0 ? t.none : t.result(n.leftHits, n.leftTotal, n.rightHits, n.rightTotal)}
      </h1>
      {comfort === "tired" && <p className="m-0 text-[18px] text-night-muted">{t.tiredB}</p>}
      {comfort === "fine" && step && <p className="m-0 text-[18px] text-night-muted">{step === "more" ? t.more : t.fewer}</p>}
      {comfort === "dizzy" && <Alert variant="danger">{t.dizzyB}</Alert>}
    </div>
  );
}

/** `known`: the name on the family page this device has. `children`: anything to say before the buttons. */
export function ResultRest({ session, comfort, lang, known, onAgain, children }: { session: SessionJson; comfort: Comfort | null; lang: Lang; known?: string; onAgain: () => void; children?: ReactNode }) {
  const t = PLAY[lang], right = session.settings.side === "R";
  return (
    <div className="play-rest flex flex-col gap-6">
      {children}
      {readActive() >= 600 && comfort !== "dizzy" && <Alert id="break-due">{t.rest}</Alert>}
      <div className="flex flex-wrap gap-3">
        {comfort !== "dizzy" && <Button id="play-again" size="xl" variant="flame" onClick={onAgain}><RotateCcw className="!size-5" />{t.again}</Button>}
        <Button id="play-doctor" size="xl" variant="night" asChild><a href="/doctor#played" className="no-underline"><Stethoscope className="!size-5" />{t.therapist}</a></Button>
      </div>
      <SaveCard key={session.sessionId} session={session} t={t} known={known} />
      <details id="play-numbers" className="group rounded-2xl border border-border px-5 sm:px-6">
        <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 text-[18px] font-semibold">{t.numbers}<ChevronRight className="size-5 transition-transform group-open:rotate-90" aria-hidden="true" /></summary>
        <dl id="play-measures" className="m-0 grid gap-2.5 pb-5">
          {(lang === "en" ? measures(session) : measuresIn(session, lang)).map((m) => (
            <div key={m.label} className="flex justify-between gap-5 border-t border-border pt-2.5 text-[16px]"><dt className="text-night-muted">{m.label}</dt><dd className="m-0 text-right font-semibold tabular-nums">{m.value}</dd></div>
          ))}
        </dl>
        {session.bisection && (
          <p id="bisect-note" lang="en" className="m-0 pb-5 text-[15px] text-night-muted">
            Line halving: the middles were marked {bisectWords(session.bisection.meanDevPct).toLowerCase()} on average. People with {sideWord(right ? "R" : "L")} neglect often mark toward the {right ? "left" : "right"}. It's a trend to watch, never a pass or fail.
          </p>
        )}
      </details>
      <p className="m-0 text-[15px] text-night-muted">{STRINGS[lang].notDiagnosis}</p>
    </div>
  );
}
