// When the family's page can't simply open. An invite was opened on a device that has a page already, often with the only key to
// it: this says whose page is here and whose the link is for, and nothing changes until somebody has chosen. Or the server
// doesn't know the key this device has, which can be its own mistake: then nothing is thrown away unless somebody says so.
import { useEffect, useRef, type ReactNode } from "react";
import { SiteFrame, useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { fmtDate } from "@/lib/format";
import { STRINGS } from "@/lib/i18n";
import { ownName } from "@/lib/own";
import type { Me } from "@/lib/types";

/** What a page answered: itself, that it doesn't know the key, or nothing just now. */
export type Answer = Me | "refused" | "away";
/** The page a link is for, and the one this device has. `own`: that one is kept on this device alone. */
export interface Two { theirs: Answer; mine: Answer; own: boolean }

export function WhichPage({ theirs, mine, own, onOpen, onStay, onAgain }: Two & { onOpen: (me: Me) => void; onStay: () => void; onAgain: () => void }) {
  const { lang } = useSite(), words = STRINGS[lang], t = words.invite;
  const name = typeof mine === "string" ? (own ? ownName() : null) : mine.patient.name, stay = name ? t.stay(name) : t.stayHere;
  if (theirs === "away") {
    return (
      <Big h={words.away.h} b={words.away.b}>
        <Button size="xl" onClick={onAgain}>{words.away.again}</Button>
        <Button size="xl" variant="outline" onClick={onStay}>{stay}</Button>
      </Big>
    );
  }
  if (theirs === "refused") return <Big h={t.deadH} b={t.deadB}><Button size="xl" onClick={onStay}>{name ? t.open(name) : t.stayHere}</Button></Big>;

  const other = theirs.patient.name, same = !!name && name.trim().toLowerCase() === other.trim().toLowerCase();
  /** How many rounds a page has: two pages can have the same name. */
  const has = (p: Answer) => (typeof p === "string" ? "" : p.sessions.length ? words.rounds.since(p.sessions.length, fmtDate(p.sessions[p.sessions.length - 1].startedAt, { day: "numeric", month: "long" }, lang)) : words.noSessions);
  // The page that's here comes first, and is the one to keep. Only when it doesn't open any more does the other one.
  const gone = mine === "refused", choices = [
    <Choice key="stay" about={has(mine)}><Button size="xl" variant={gone ? "outline" : "default"} onClick={onStay}>{gone ? t.notNow : same ? t.stayHere : stay}</Button></Choice>,
    <Choice key="open" about={has(theirs)}><Button size="xl" variant={gone ? "default" : "outline"} onClick={() => onOpen(theirs)}>{same ? t.other : t.open(other)}</Button></Choice>,
  ];
  return (
    <Big h={gone ? t.hGone : name ? t.h(name) : t.hSome} b={same ? t.bSame(other) : t.b(other)} small={own ? t.keeps : t.forgets}>{gone ? choices.reverse() : choices}</Big>
  );
}

/** The key on this device was turned down. */
export function Refused({ onAgain, onForget }: { onAgain: () => void; onForget: () => void }) {
  const { lang } = useSite(), words = STRINGS[lang], t = words.shut;
  return (
    <Big h={t.h} b={t.b}>
      <Button size="xl" onClick={onAgain}>{words.away.again}</Button>
      <div className="basis-full pt-8">
        <p className="m-0 max-w-[46ch] text-[18px] leading-normal text-muted-foreground">{t.gone}</p>
        <Button size="lg" variant="outline" className="mt-4" onClick={onForget}>{t.forget}</Button>
      </div>
    </Big>
  );
}

const Choice = ({ about, children }: { about: string; children: ReactNode }) => <div className="flex flex-col items-start gap-2 max-sm:w-full max-sm:[&>button]:w-full">{children}{about && <span className="px-2 text-[17px] text-muted-foreground">{about}</span>}</div>;

/** One thing to say, large, and what can be done about it. The title takes the focus, so a screen reader says it. */
function Big({ h, b, small, children }: { h: string; b: string; small?: string; children: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return (
    <SiteFrame plain>
      <section id="which" aria-labelledby="page-h" className="wrap flex flex-col items-start gap-6 pt-14 pb-28 md:pt-20">
        <h1 id="page-h" ref={title} tabIndex={-1} className="display m-0 max-w-[16ch] text-[clamp(36px,5.2vw,64px)] leading-[1.04] text-balance outline-none [overflow-wrap:anywhere]">{h}</h1>
        <p className="m-0 max-w-[46ch] text-[19px] leading-[1.55] md:text-[21px] [overflow-wrap:anywhere]">{b}</p>
        <div className="mt-2 flex w-full flex-wrap items-start gap-x-3 gap-y-5">{children}</div>
        {small && <p className="m-0 max-w-[52ch] text-[17px] leading-normal text-muted-foreground">{small}</p>}
      </section>
    </SiteFrame>
  );
}
