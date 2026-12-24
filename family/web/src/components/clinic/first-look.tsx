// The top of someone's page: one sentence on what has changed, and the first days and the latest as two flowers. A petal is a whole one that
// stood on the table in those rounds, in the direction it stood, and a lit one was found. When there were more than a flower can hold, a
// petal stands for a few of them, and as big a share is lit as was found.
import type { CSSProperties } from "react";
import { Flower } from "@/components/brand/flower";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { changeOf, comparedDays } from "@/lib/change";
import { COMPARE, ends, headline } from "@/lib/findings";
import { sideAngles, type Petal } from "@/lib/flower";
import { toCard } from "@/lib/session";
import type { SessionCard, SessionJson } from "@/lib/types";

/** An empty flower, for someone with no rounds, or none to show. */
export const BUD: Petal[] = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle, i) => ({ angle, side: i < 4 ? "R" : "L", found: false, at: -1 }));

/** Petals a side that still read as petals. */
const PETALS = 18, FEWER = 12;
/** Several rounds as one flower. A line knows its whole ones by their direction from the middle (family/src/lib/petals.ts). */
export function flowerOfAll(cards: SessionCard[]): Petal[] {
  return (["R", "L"] as const).flatMap((side) => {
    const mine = cards.flatMap((c) => {
      const [hits, total] = side === "R" ? [c.rightHits, c.rightTotal] : [c.leftHits, c.leftTotal], bits = c.petals?.split("/")[side === "R" ? 1 : 0] ?? "";
      return Array.from({ length: total }, (_, k) => ({ a: (k + 0.5) / total, found: bits.length === total ? bits[k] === "1" : k < hits }));
    }).sort((p, q) => p.a - q.a);
    const n = mine.length > PETALS ? FEWER : mine.length, lit = mine.filter((m) => m.found).length, part = Array.from({ length: n }, (_, k) => { const some = mine.slice(Math.floor((k * mine.length) / n), Math.floor(((k + 1) * mine.length) / n)); return some.filter((m) => m.found).length / Math.max(1, some.length); });
    // As many as were found, where most were found.
    const on = new Set(part.map((v, k) => ({ v, k })).sort((p, q) => q.v - p.v || p.k - q.k).slice(0, mine.length ? Math.round((n * lit) / mine.length) : 0).map(({ k }) => k));
    let at = 0;
    return sideAngles(n, side).map((angle, k) => ({ angle, side, found: on.has(k), at: on.has(k) ? at++ : -1 }));
  });
}
const sums = (cs: SessionCard[]) => cs.reduce((a, c) => [a[0] + c.leftHits, a[1] + c.leftTotal, a[2] + c.rightHits, a[3] + c.rightTotal], [0, 0, 0, 0]);

function Rounds({ of: cs, title }: { of: SessionCard[]; title: string }) {
  const calm = useReducedMotion(), [l, lt, r, rt] = sums(cs), words = `${title}: found ${l} of ${lt} on the left and ${r} of ${rt} on the right.`;
  return (
    <figure className="m-0 flex min-w-0 flex-col items-center gap-3">
      <div className="w-full max-w-[212px]" style={{ "--each": `${Math.max(14, 60 - cs.length * 14)}ms`, "--wait": "60ms" } as CSSProperties}><Flower petals={flowerOfAll(cs)} label={words} blooms={!calm} className="aspect-square" /></div>
      <figcaption className="text-center">
        <span className="block text-[17px] font-semibold">{title}</span>
        <span aria-hidden="true" className="mt-1 flex flex-wrap justify-center gap-x-4 text-[16px] text-muted-foreground tabular-nums">
          {([["bg-marigold", `${l} of ${lt} left`], ["bg-white", `${r} of ${rt} right`]] as const).map(([c, w]) => <span key={c} className="inline-flex items-center gap-2 whitespace-nowrap"><i className={`size-3 rounded-full ${c}`} />{w}</span>)}
        </span>
      </figcaption>
    </figure>
  );
}

/** `sessions`: practice, newest first; `before`: the lines of older rounds. */
export function FirstLook({ sessions, before = [] }: { sessions: SessionJson[]; before?: SessionCard[] }) {
  // Until there are enough days, or enough with rounds like the latest one, the petals beside it are the days that count so far.
  const said = headline(sessions, before), pair = ends(sessions, before), cards = [...sessions.map(toCard), ...before], change = pair ? null : changeOf(cards), count = change ? change.like : comparedDays(cards), left = COMPARE - count, like = change ? " like it" : "";
  return (
    <section id="first-look" aria-labelledby="answer" className="on-night panel scroll-mt-32 !rounded-[32px]">
      <div className="grid items-center gap-x-12 gap-y-9 p-6 sm:p-9 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] xl:p-11">
        <div className="min-w-0">
          <p id="answer" className="display m-0 text-[clamp(28px,2.75vw,46px)] leading-[1.08] text-balance">{said.line}</p>
          <p className="m-0 mt-4 max-w-[52ch] text-[17px] text-muted-foreground">{said.why}</p>
        </div>
        {pair ? (
          <div className="grid grid-cols-2 gap-5 sm:gap-9"><Rounds of={pair.first} title={`First ${pair.k} days${pair.at}`} /><Rounds of={pair.now} title={`Latest ${pair.k} days${pair.at}`} /></div>
        ) : !sessions.length ? (
          <div className="mx-auto w-full max-w-[190px]"><Flower petals={BUD} className="aspect-square" /></div>
        ) : left <= 0 ? (
          // Enough days, and yet not the same tables: only what the latest round came to can be drawn.
          <div className="mx-auto w-full max-w-[260px]"><Rounds of={cards.slice(0, 1)} title="The latest round" /></div>
        ) : (
          <div className="grid grid-cols-2 items-center gap-5 sm:gap-9">
            <Rounds of={cards.slice(0, 1)} title={sessions.length === 1 ? "The first round" : "The latest round"} />
            {/* The days still needed, as petals still to come. */}
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-full max-w-[132px]"><Flower petals={[45, 135, 225, 315].map((angle, i) => ({ angle, side: i < 2 ? "R" : "L", found: i < count, at: i }))} className="aspect-square" /></div>
              <p className="m-0 text-[16px] text-muted-foreground">{left === 1 ? `One more day${like}` : `${left} more days${like}`}, and the start can be compared with now</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
