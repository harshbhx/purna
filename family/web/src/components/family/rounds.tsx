// Rounds: whether the side they miss is changing, in one sentence and one line; the garden, where every round is a flower; and
// the checks, one under the other.
import { useMemo, useState } from "react";
import { Flower } from "@/components/brand/flower";
import { CheckStrips, stripOf } from "@/components/purna/check-strips";
import { Button } from "@/components/ui/button";
import { checkDue, checksOf, practiceOf } from "@/lib/checks";
import { changeOf, compared, ENOUGH, isFair, type Change } from "@/lib/change";
import { petalPath, sideAngles } from "@/lib/flower";
import { fmtDate } from "@/lib/format";
import { foundWords, presetName, useLang, useT } from "@/lib/i18n";
import { useStart } from "@/lib/start";
import type { SessionCard } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useApp } from "./app";
import { Block, BlockH, Small } from "./block";
import { SmallFlower } from "./flowers";
import { TabTitle } from "./frame";
import { SideChart } from "./side-chart";

/** How many flowers the garden shows before it's asked for the earlier ones. */
const BED = 24;

export function Rounds() {
  const words = useT(), t = words.rounds, lang = useLang(), { me } = useApp(), practice = practiceOf(me.sessions), n = practice.length, listed = me.sessions.length, total = me.total ?? listed;
  const c = useMemo(() => changeOf(me.sessions), [me.sessions]), first = practice[n - 1];
  return (
    <>
      <TabTitle sub={total > listed ? t.newest(listed, total, words.tabs.family) : first && t.since(n, fmtDate(first.startedAt, { day: "numeric", month: "long" }, lang))}>{t.h}</TabTitle>
      <div className="flex flex-col gap-3 lg:gap-4">
        {c && <Changing c={c} />}
        <Garden />
        {!c && <NotYet n={compared(me.sessions).length} />}
        <Checks />
      </div>
    </>
  );
}

function Changing({ c }: { c: Change }) {
  const t = useT().rounds, lang = useLang(), { me, to } = useApp(), name = me.patient.name, alone = c.by === "alone";
  const oldest = useMemo(() => practiceOf(me.sessions).reverse(), [me.sessions]);
  return (
    <Block on="night" id="change">
      <div className="grid gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.5fr]">
        <div className="flex flex-col gap-4 lg:pt-1">
          <BlockH id="change" className="text-[clamp(33px,3.6vw,48px)] leading-[1.03]">{alone ? t.change.alone(c.side) : t.change[c.is](c.side)}</BlockH>
          <div className="flex max-w-[44ch] flex-col gap-3 text-[18px] leading-normal text-night-muted">
            {c.is !== "all" && isFair(c) && <p className="m-0 font-semibold text-white">{(alone ? t.alone : t.counts)(...c.first, ...c.last, c.k)}</p>}
            <p className="m-0">{t.why[c.is](name)}{c.mixed && c.is !== "all" && ` ${t.mixed}`}{c.level && c.level !== c.now && ` ${t.mixedAt(presetName(c.level, lang))}`}{c.turned && ` ${t.turned}`}</p>
          </div>
        </div>
        <SideChart cards={oldest} side={c.side} name={name} href={(id) => to("rounds", id)} />
      </div>
    </Block>
  );
}

function Garden() {
  const t = useT().rounds, { me } = useApp(), start = useStart();
  const oldest = useMemo(() => practiceOf(me.sessions).reverse(), [me.sessions]), [whole, setWhole] = useState(false);
  const hidden = whole ? 0 : Math.max(0, oldest.length - BED), few = oldest.length < ENOUGH;
  return (
    <Block id="garden">
      <BlockH id="garden">{t.gardenH}</BlockH>
      <Small className="mt-2.5 text-[18px]">{t.gardenB}</Small>
      {hidden > 0 && <Button size="lg" variant="outline" className="mt-6 self-start" onClick={() => setWhole(true)}>{t.earlier(hidden)}</Button>}
      <ol className={cn("m-0 mt-7 grid list-none gap-x-4 gap-y-6 p-0", few ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3 sm:grid-cols-5 lg:grid-cols-10")}>
        {oldest.slice(hidden).map((c) => <li key={c.id}><Tile c={c} /></li>)}
        <li>
          <a href={start.href} className="group flex flex-col gap-2.5 rounded-[26px] text-center text-[17px] leading-tight text-muted-foreground no-underline outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring">
            <span className="block aspect-square rounded-[26%] border-2 border-dashed border-input/70 p-[13%] transition-colors group-hover:border-foreground">
              <Flower ground="page" petals={[...sideAngles(4, "R").map((angle) => ({ angle, side: "R" as const, found: false, at: -1 })), ...sideAngles(4, "L").map((angle) => ({ angle, side: "L" as const, found: false, at: -1 }))]} className="opacity-60" />
            </span>
            {t.next}
          </a>
        </li>
      </ol>
    </Block>
  );
}

function Tile({ c }: { c: SessionCard }) {
  const lang = useLang(), { to } = useApp();
  return (
    <a href={to("rounds", c.id)} data-round={c.id}
      className="session-card group flex flex-col gap-2.5 rounded-[26px] text-center text-[17px] leading-tight text-foreground no-underline outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring">
      <SmallFlower c={c} className="transition-transform duration-300 ease-out-soft group-hover:-translate-y-1 group-active:scale-[0.97]" />
      <span className="when">{fmtDate(c.startedAt, { day: "numeric", month: "short" }, lang)}</span>
      <span className="sr-only">. {foundWords(c, lang)}</span>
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
