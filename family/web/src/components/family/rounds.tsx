// Rounds: whether the side they miss is changing, in one sentence and one line; the garden, where every round is a flower and every day a
// bed of them; and the checks, one under the other.
import { useMemo, useState } from "react";
import { Flower } from "@/components/brand/flower";
import { CheckStrips, stripOf } from "@/components/purna/check-strips";
import { Button } from "@/components/ui/button";
import { checkDue, checksOf, practiceOf } from "@/lib/checks";
import { changeOf, comparedDays, ENOUGH, isFair, tables, type Change } from "@/lib/change";
import { inDays } from "@/lib/days";
import { petalPath, sideAngles } from "@/lib/flower";
import { fmtDate, fmtWhen } from "@/lib/format";
import { foundWords, useLang, useT } from "@/lib/i18n";
import { useStart } from "@/lib/start";
import type { SessionCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "./app";
import { Block, BlockH, Small } from "./block";
import { SmallFlower } from "./flowers";
import { TabTitle } from "./frame";
import { SideChart } from "./side-chart";

/** The garden begins with the latest days, until there are about this many flowers, and shows this many more days each time it's asked. */
const BED = 24, MORE = 28;

export function Rounds() {
  const words = useT(), t = words.rounds, lang = useLang(), { me } = useApp(), practice = practiceOf(me.sessions), n = practice.length, listed = me.sessions.length, total = me.total ?? listed;
  const c = useMemo(() => changeOf(me.sessions), [me.sessions]), first = practice[n - 1];
  return (
    <>
      <TabTitle sub={total > listed ? t.newest(listed, total, words.tabs.family) : first && t.since(n, fmtDate(first.startedAt, { day: "numeric", month: "long" }, lang))}>{t.h}</TabTitle>
      <div className="flex flex-col gap-3 lg:gap-4">
        {c && <Changing c={c} />}
        <Garden />
        {!c && <NotYet n={comparedDays(me.sessions)} />}
        <Checks />
      </div>
    </>
  );
}

function Changing({ c }: { c: Change }) {
  const t = useT().rounds, { me, to } = useApp(), name = me.patient.name, alone = c.by === "alone", changed = c.is === "all" ? null : tables(c);
  const oldest = useMemo(() => practiceOf(me.sessions).reverse(), [me.sessions]), ends = useMemo(() => inDays(oldest), [oldest]), left = [...ends.slice(0, c.k), ...ends.slice(-c.k)].some((d) => d.rounds.length > c.each);
  return (
    <Block on="night" id="change">
      <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.5fr]">
        <div className="flex flex-col gap-4 lg:pt-1">
          <BlockH id="change" className="text-[clamp(33px,3.6vw,48px)] leading-[1.03]">{alone ? t.change.alone(c.side) : t.change[c.is](c.side)}</BlockH>
          <div className="flex max-w-[44ch] flex-col gap-3 text-[18px] leading-normal text-night-muted">
            {c.is !== "all" && isFair(c) && <p className="m-0 font-semibold text-white">{(alone ? t.alone : t.counts)(...c.first, ...c.last, c.k)}</p>}
            <p className="m-0">{t.why[c.is](name)}{c.mixed && c.is !== "all" && ` ${t.mixed}`}{changed && ` ${t.tables[changed]}`}</p>
            {c.is !== "all" && isFair(c) && left && <p id="counted" className="m-0">{t.counted(c.each)}</p>}
          </div>
        </div>
        <SideChart cards={oldest} side={c.side} name={name} href={(id) => to("rounds", id)} />
      </div>
    </Block>
  );
}

function Garden() {
  const all = useT(), t = all.rounds, lang = useLang(), { me } = useApp(), start = useStart();
  const days = useMemo(() => inDays(practiceOf(me.sessions)).reverse(), [me.sessions]), n = days.reduce((a, d) => a + d.rounds.length, 0);
  // As many of the latest days as it takes to fill the bed.
  const first = useMemo(() => { let k = 0, sum = 0; while (k < days.length && sum < BED) sum += days[k++].rounds.length; return k; }, [days]), [more, setMore] = useState(0), shown = days.slice(0, first + more), hidden = days.length - shown.length;
  const size = n < ENOUGH ? "w-[132px] sm:w-[176px]" : n <= BED ? "w-[88px] sm:w-[104px]" : "w-[58px] sm:w-[76px]";
  return (
    <Block id="garden">
      <BlockH id="garden">{t.gardenH}</BlockH>
      <Small className="mt-2.5 text-[18px]">{t.gardenB}</Small>
      <ol className={cn("m-0 mt-7 flex list-none flex-wrap p-0", n <= BED ? "gap-x-5 gap-y-7 sm:gap-x-7" : "gap-x-6 gap-y-7 sm:gap-x-9")}>
        <li className="flex flex-col gap-2.5">
          <span aria-hidden="true" className="text-[17px] leading-tight">&nbsp;</span>
          <a href={start.href} className={cn("group block rounded-[26%] outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring", size)} title={t.next}>
            <span className="block aspect-square rounded-[26%] border-2 border-dashed border-input/70 p-[13%] transition-colors group-hover:border-foreground">
              <Flower ground="page" petals={[...sideAngles(4, "R").map((angle) => ({ angle, side: "R" as const, found: false, at: -1 })), ...sideAngles(4, "L").map((angle) => ({ angle, side: "L" as const, found: false, at: -1 }))]} className="opacity-60" />
            </span>
            <span className="sr-only">{t.next}</span>
          </a>
        </li>
        {shown.map((d) => {
          const many = d.rounds.length > 1;
          return (
            <li key={d.key} data-day={d.key} className="flex max-w-full min-w-0 flex-col gap-2.5">
              <p className="m-0 flex items-baseline gap-x-3 text-[17px] leading-tight whitespace-nowrap">
                <span className={many ? "font-semibold" : undefined}>{fmtDate(d.rounds[0].startedAt, { ...(d.rounds.length > 2 && { weekday: "short" }), day: "numeric", month: "short" }, lang)}</span>
                {many && <span className="text-muted-foreground">{t.inDay(d.rounds.length)}</span>}
              </p>
              <ol className="m-0 flex list-none flex-wrap gap-2 p-0">{d.rounds.map((c) => <li key={c.id}><Tile c={c} className={size} /></li>)}</ol>
            </li>
          );
        })}
      </ol>
      {hidden > 0 && <Button size="lg" variant="outline" className="mt-8 self-start" onClick={() => setMore((k) => k + MORE)}>{t.earlier(Math.min(MORE, hidden))}</Button>}
    </Block>
  );
}

function Tile({ c, className }: { c: SessionCard; className: string }) {
  const lang = useLang(), { to } = useApp();
  return (
    <a href={to("rounds", c.id)} data-round={c.id} className={cn("session-card group block rounded-[26%] outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring", className)}>
      <SmallFlower c={c} className="transition-transform duration-300 ease-out-soft group-hover:-translate-y-1 group-active:scale-[0.97]" />
      <span className="sr-only">{fmtWhen(c.startedAt, lang)}. {foundWords(c, lang)}</span>
    </a>
  );
}

/** The checks: what one is, the ones they've done, and when the next is worth doing. */
function Checks() {
  const all = useT(), t = all.check, lang = useLang(), { me, to, demo } = useApp(), start = useStart();
  const done = useMemo(() => checksOf(me.sessions).slice(0, 8).reverse(), [me.sessions]), due = checkDue(me.sessions), asked = !!me.plan?.check;
  const day = (at: string | Date, more: Intl.DateTimeFormatOptions = {}) => fmtDate(new Date(at).toISOString(), { day: "numeric", month: "long", ...more }, lang);
  const when = asked ? t.planned : !done.length ? t.first : due && due.getTime() > Date.now() ? t.from(day(due)) : t.due;
  return (
    <Block on="night" id="check">
      <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.5fr]">
        <div className="flex flex-col items-start gap-4 lg:pt-1">
          <BlockH id="check" className="text-[clamp(33px,3.6vw,48px)] leading-[1.03]">{t.h}</BlockH>
          <p className="m-0 max-w-[44ch] text-[18px] leading-normal text-night-muted">{t.b}</p>
          <p id="check-when" className="m-0 max-w-[44ch] text-[18px] leading-normal font-semibold text-white">{when}</p>
          {!demo && <Button asChild size="lg" variant={asked || (done.length > 0 && when === t.due) ? "default" : "night"} className="mt-1"><a id="start-check" href={start.check}>{t.start}</a></Button>}
        </div>
        {done.length > 0 && (
          <div className="flex min-w-0 flex-col gap-4">
            <CheckStrips rows={done.map((c) => stripOf(c, day(c.startedAt)))} words={{ day: all.rounds.day, left: all.left, right: all.right, of: all.ofN }} caption={t.b} open={(id) => ({ href: to("rounds", id) })} />
            <p className="m-0 max-w-[60ch] text-[17px] leading-normal text-night-muted">{t.key} {done.length > 1 && t.chance}</p>
          </div>
        )}
      </div>
    </Block>
  );
}

/** Before four rounds there's nothing to compare, so it says how far along they are instead of drawing a chart. */
function NotYet({ n }: { n: number }) {
  const t = useT().rounds, petal = petalPath(6, 49.5, 17);
  return (
    <Block on="petal" id="of-four" className="gap-x-8 gap-y-5 sm:flex-row sm:items-center">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="size-[104px] shrink-0 overflow-visible sm:size-[132px]">
        {[0, 1, 2, 3].map((i) => <path key={i} d={petal} transform={`rotate(${45 + i * 90} 50 50)`} className={i < n ? "fill-marigold" : "fill-petal-line"} />)}
      </svg>
      <div>
        <BlockH id="of-four">{t.of4(n)}</BlockH>
        <Small className="mt-2.5 max-w-[56ch] text-[18px]">{t.of4B}</Small>
      </div>
    </Block>
  );
}
