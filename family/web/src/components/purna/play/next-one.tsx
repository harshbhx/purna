// When the next round is: one question where a sitting ends, and one press. Somebody who has settled on a time is likelier to come back
// than somebody who only means to (for people after a stroke: Marquardt and others, 2017, Rehabilitation Psychology 62(4)). It goes into their
// own calendar, and that reminds them, not Purna: on Android as Google Calendar's own form, filled in, and anywhere else as a file made here.
// Google gets a time, "A round with Purna" and the address of /play, and only when it's pressed.
import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getKey } from "@/lib/api";
import { googleOnce, makeOnce } from "@/lib/calendar";
import { daysFrom } from "@/lib/family";
import { keepHere, readHere } from "@/lib/here";
import { locale, STRINGS } from "@/lib/i18n";
import type { Lang } from "@/lib/lang";
import { saveFile } from "@/lib/my-data";
import { PLAY, sentences } from "@/lib/play-text";
import { cn } from "@/lib/utils";

/** Morning, afternoon, evening: times to choose from, not a guess at what's best. */
const HOURS = [10, 16, 19];
/** "10 am", or "16:00" where the clock has 24 hours. */
const clock = (d: Date, l: string | undefined) => { const hour = d.toLocaleTimeString(l, { hour: "numeric" }); return /^\d+$/.test(hour) ? d.toLocaleTimeString(l, { hour: "2-digit", minute: "2-digit" }) : hour; };

/** `bright`: it's the one thing to do now, so it's the yellow one. `more`: something the next one brings. */
export function NextOne({ lang, bright = false, more }: { lang: Lang; bright?: boolean; more?: string }) {
  const t = PLAY[lang].next, f = STRINGS[lang].family, [picked, setPicked] = useState<number | null>(null), android = /Android/.test(navigator.userAgent);
  const at = (h: number) => { const d = daysFrom(new Date(), 1); d.setHours(h, 0, 0, 0); return d; };
  const event = (h: number) => ({ at: at(h), url: `${location.origin}/play`, title: f.event, body: f.eventB });
  const pick = (h: number) => {
    setPicked(h);
    if (!android) saveFile("purna.ics", "text/calendar;charset=utf-8", makeOnce(event(h)));
    const { steps = [] } = readHere();
    if (getKey() && !steps.includes("remind")) keepHere({ steps: [...steps, "remind"] });        // one of the first steps on the family's page
  };
  const look = (h: number) => ({ size: "lg", variant: bright ? (picked === null || picked === h ? "default" : "outline") : picked === h ? "flame" : "night", className: "px-4 whitespace-nowrap tabular-nums" }) as const;
  return (
    <section id="next-one" aria-labelledby="next-h" className={cn("flex w-full scroll-my-5 flex-col gap-3.5 rounded-3xl p-6 sm:p-7", bright ? "on-marigold" : "bg-night-raised")}>
      <h2 id="next-h" tabIndex={-1} className="display m-0 text-[28px] leading-tight outline-none">{t.h}</h2>
      {more && <p id="next-more" className="m-0 text-[18px] leading-snug">{more}</p>}
      <p id="next-at" className="m-0 text-[18px]">{t.at}</p>
      <div role="group" aria-labelledby="next-at" className="-mt-1 flex flex-wrap items-center gap-2.5">
        {HOURS.map((h) => {
          const words = <>{picked === h && <Check />}{clock(at(h), locale(lang))}</>;
          return android
            ? <Button key={h} asChild {...look(h)}><a href={googleOnce(event(h))} target="_blank" rel="noopener noreferrer" onClick={() => pick(h)}>{words}</a></Button>
            : <Button key={h} {...look(h)} aria-pressed={picked === h} onClick={() => pick(h)}>{words}</Button>;
        })}
        {getKey() && <a href="/family#family" className="inline-flex min-h-[52px] items-center pr-1 text-[18px] font-semibold">{t.other}</a>}
      </div>
      <p role="status" className="m-0 text-[16px] leading-snug text-muted-foreground">{android ? t.google : picked !== null ? f.added : sentences(f.remindB).slice(1).join(" ")}</p>
    </section>
  );
}
