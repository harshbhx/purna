// The top of someone's page: one sentence on what has changed, and the first and the latest rounds as two flowers. Every
// petal is a whole one that stood on the table in those rounds, in the direction it stood; a lit one was found.
import type { CSSProperties } from "react";
import { Flower } from "@/components/brand/flower";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { changeOf, compared } from "@/lib/change";
import { COMPARE, ends, headline } from "@/lib/findings";
import { sideAngles, type Petal } from "@/lib/flower";
import { toCard } from "@/lib/session";
import type { SessionJson } from "@/lib/types";

/** An empty flower, for someone with no rounds, or none to show. */
export const BUD: Petal[] = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle, i) => ({ angle, side: i < 4 ? "R" : "L", found: false, at: -1 }));

/** Several rounds as one flower. */
export function flowerOfAll(ss: SessionJson[]): Petal[] {
  return (["R", "L"] as const).flatMap((side) => {
    const mine = ss.flatMap((s) => { const lit = new Set(s.near.events.filter((e) => e.r === "lit").map((e) => e.id)); return s.near.items.filter((i) => i.kind === "whole" && i.side === side).map((i) => ({ a: Math.atan2(Math.abs(i.x), -i.u), found: lit.has(i.id) })); }).sort((p, q) => p.a - q.a);
    let at = 0;
    return sideAngles(mine.length, side).map((angle, k) => ({ angle, side, found: mine[k].found, at: mine[k].found ? at++ : -1 }));
  });
}
const sums = (ss: SessionJson[]) => ss.reduce((a, { near: n }) => [a[0] + n.leftHits, a[1] + n.leftTotal, a[2] + n.rightHits, a[3] + n.rightTotal], [0, 0, 0, 0]);

function Rounds({ ss, title }: { ss: SessionJson[]; title: string }) {
  const calm = useReducedMotion(), [l, lt, r, rt] = sums(ss), words = `${title}: found ${l} of ${lt} on the left and ${r} of ${rt} on the right.`;
  return (
    <figure className="m-0 flex min-w-0 flex-col items-center gap-3">
      <div className="w-full max-w-[212px]" style={{ "--each": `${Math.max(14, 60 - ss.length * 14)}ms`, "--wait": "60ms" } as CSSProperties}><Flower petals={flowerOfAll(ss)} label={words} blooms={!calm} className="aspect-square" /></div>
      <figcaption className="text-center">
        <span className="block text-[17px] font-semibold">{title}</span>
        <span aria-hidden="true" className="mt-1 flex flex-wrap justify-center gap-x-4 text-[16px] text-muted-foreground tabular-nums">
          {([["bg-marigold", `${l} of ${lt} left`], ["bg-white", `${r} of ${rt} right`]] as const).map(([c, w]) => <span key={c} className="inline-flex items-center gap-2 whitespace-nowrap"><i className={`size-3 rounded-full ${c}`} />{w}</span>)}
        </span>
      </figcaption>
    </figure>
  );
}

export function FirstLook({ sessions }: { sessions: SessionJson[] }) {
  // Until there are enough rounds, or enough played like the latest one, the petals beside it are the ones that count so far.
  const said = headline(sessions), pair = ends(sessions), cards = sessions.map(toCard), change = pair ? null : changeOf(cards), count = change ? change.like : compared(cards).length, left = COMPARE - count, like = change ? " like it" : "";
  return (
    <section id="first-look" aria-labelledby="answer" className="on-night panel scroll-mt-32 !rounded-[32px]">
      <div className="grid items-center gap-x-12 gap-y-9 p-6 sm:p-9 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] xl:p-11">
        <div className="min-w-0">
          <p id="answer" className="display m-0 text-[clamp(28px,2.75vw,46px)] leading-[1.08] text-balance">{said.line}</p>
          <p className="m-0 mt-4 max-w-[52ch] text-[17px] text-muted-foreground">{said.why}</p>
        </div>
        {pair ? (
          <div className="grid grid-cols-2 gap-5 sm:gap-9"><Rounds ss={pair.first} title={`First ${pair.k} rounds${pair.at}`} /><Rounds ss={pair.now} title={`Latest ${pair.k} rounds${pair.at}`} /></div>
        ) : !sessions.length ? (
          <div className="mx-auto w-full max-w-[190px]"><Flower petals={BUD} className="aspect-square" /></div>
        ) : (
          <div className="grid grid-cols-2 items-center gap-5 sm:gap-9">
            <Rounds ss={sessions.slice(0, 1)} title={sessions.length === 1 ? "The first round" : "The latest round"} />
            {/* The rounds still needed, as petals still to come. */}
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="w-full max-w-[132px]"><Flower petals={[45, 135, 225, 315].map((angle, i) => ({ angle, side: i < 2 ? "R" : "L", found: i < count, at: i }))} className="aspect-square" /></div>
              <p className="m-0 text-[16px] text-muted-foreground">{left === 1 ? `One more round${like}` : `${left} more rounds${like}`}, and the start can be compared with now</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
