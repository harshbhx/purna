// A round as it happens, seen from above: the same table, with a light on what's in front of them. The dark is what they
// haven't looked at yet. Under it, the person from above, turned the way they look.
import { Suspense, useEffect, useRef, useState } from "react";
import { TableItem } from "@/components/purna/table-items";
import { canDraw, LiveTable } from "@/components/purna/table/search-on-table";
import { SearchPath } from "@/components/purna/table/search-path";
import type { Overhead } from "@/components/purna/table/table-view";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { ACROSS, angleOf, darkAt, darkness, DOWN, fromChair, glow } from "@/lib/along-light";
import type { AlongText } from "@/lib/along-text";
import { unlooked, wholeOnes, type Seen } from "@/lib/along-watch";
import { cn } from "@/lib/utils";
import type { Item } from "../../../../../Assets/Scripts/Core/PurnaTypes";

/** What a look at the picture tells, in words, for whoever can't see it. */
export function inWords(k: Seen, t: AlongText): string {
  const u = unlooked(k.strips);
  return `${t.found(k.lit.size, wholeOnes(k))}. ${u.left && u.right ? t.unlooked.both : u.left ? t.unlooked.left : u.right ? t.unlooked.right : t.unlooked.none}`;
}

/** `done`: the round is over, and all of the table can be seen again. */
export function LivePicture({ seen, t, done }: { seen: Seen; t: AlongText; done: boolean }) {
  const [live, setLive] = useState(canDraw), calm = useReducedMotion(), veil = useRef<HTMLDivElement>(null), light = useRef<HTMLDivElement>(null), [place, setPlace] = useState<Overhead | null>(null), head = useRef<SVGSVGElement>(null), latest = useRef(seen);
  latest.current = seen;
  // They're told ten times a second where the person looks; the light goes there smoothly.
  useEffect(() => {
    let raf = 0, last = 0, at = latest.current.look, drawn = "";
    const step = (ms: number) => {
      raf = requestAnimationFrame(step);
      const { look, strips } = latest.current, dt = Math.min(0.1, (ms - last) / 1000);
      last = ms;
      at = calm || Math.abs(look - at) < 0.04 ? look : at + (look - at) * (1 - Math.exp(-dt * 9));
      const key = `${at.toFixed(2)} ${strips}`;
      if (key === drawn) return;
      drawn = key;
      if (veil.current) veil.current.style.backgroundImage = darkness(at, strips);
      if (light.current) light.current.style.backgroundImage = glow(at);
      if (head.current) head.current.style.rotate = `${angleOf(at).toFixed(2)}deg`;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [calm]);

  const { items, lit, table, broken, hint } = seen, theme = table?.theme ?? "lamps", side = table?.side ?? "L", r = (items[0]?.sizeCm ?? 6) / 2, path = done && live;
  /** Where something shows on the picture, in the table's centimetres. A camera sees what stands on a table a little further out. */
  const at = (it: Item): [number, number] => { const p = live && place ? place.at.get(it.id) : undefined; return p && place ? [(p.x / place.w - 0.5) * 2 * ACROSS, (p.y / place.h - 0.5) * 2 * DOWN] : [it.x, it.u]; };
  return (
    <div id="along-picture" className="relative" role="img" aria-label={inWords(seen, t)} data-lit={lit.size} data-look={Math.round(seen.look)} data-strips={seen.strips}>
    <div className="along-top relative aspect-[41/29] w-full overflow-hidden bg-night">
      {live ? (
        <Suspense fallback={null}>
          <LiveTable items={items} lit={lit} theme={theme} side={side} large={false} neglect="off" cx={0} cue="none" beam={0} selected={null} dwell={0} rocked={broken} above dim={1} onOverhead={setPlace} onFail={() => setLive(false)} />
        </Suspense>
      ) : (
        <svg viewBox={`${-ACROSS} ${-DOWN} ${2 * ACROSS} ${2 * DOWN}`} className="absolute inset-0 size-full" aria-hidden="true">
          <rect x={-ACROSS} y={-DOWN} width={2 * ACROSS} height={2 * DOWN} fill="#3b1f58" />
          {items.map((it) => <TableItem key={it.id} it={{ ...it, scale: it.sizeCm / 6 }} lit={lit.has(it.id)} theme={theme} />)}
        </svg>
      )}
      <div ref={veil} className={cn("absolute inset-0 transition-opacity duration-700", done && "opacity-0")} aria-hidden="true" />
      <div ref={light} className={cn("absolute inset-0 mix-blend-screen transition-opacity duration-700", done && "opacity-0")} aria-hidden="true" />
      {/* At the end, the search itself: the ones that were found, in their order, and a ring round each one that wasn't. */}
      {path && place && <div className="fades absolute inset-0" aria-hidden="true"><SearchPath place={place} order={[...lit]} shown={lit.size} items={items} label="" /></div>}
      <svg viewBox={`${-ACROSS} ${-DOWN} ${2 * ACROSS} ${2 * DOWN}`} className="absolute inset-0 size-full" aria-hidden="true">
        {/* A lamp that's lit glows in the dark too: without this the veil turns its flame grey. */}
        {!done && theme === "lamps" && (
          <g className="mix-blend-screen">
            <radialGradient id="along-ember"><stop offset="0" stopColor="#fff3cc" /><stop offset=".34" stopColor="#ffcf52" /><stop offset=".74" stopColor="#e2900f" stopOpacity=".85" /><stop offset="1" stopColor="#8a4306" stopOpacity="0" /></radialGradient>
            {items.filter((it) => lit.has(it.id)).map((it) => <circle key={it.id} cx={at(it)[0]} cy={at(it)[1]} r={r * 1.2} fill="url(#along-ember)" className="transition-opacity duration-300" opacity={darkAt(fromChair(it.x, it.u), angleOf(seen.look), seen.strips).toFixed(2)} />)}
          </g>
        )}
        {/* The whole ones that are still waiting. */}
        {!path && items.filter((it) => it.kind === "whole" && !lit.has(it.id)).map((it) => <circle key={it.id} cx={at(it)[0]} cy={at(it)[1]} r={r * 1.45} fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth=".5" strokeDasharray="1.5 1.2" strokeLinecap="round" />)}
        {broken && items.filter((it) => it.id === broken.id).map((it) => <circle key={broken.n} className="along-broken" cx={at(it)[0]} cy={at(it)[1]} r={r * 1.45} fill="none" stroke="#fff" strokeWidth=".9" />)}
        {hint && (
          <g key={hint.n} className="along-rings" transform={hint.from === "C" ? `translate(0 ${-DOWN})` : `translate(${hint.from === "R" ? ACROSS : -ACROSS} 0)`} fill="none" stroke="#ffb11a" strokeWidth="1.1">
            {[7, 13, 19].map((d, i) => <circle key={d} r={d} style={{ animationDelay: `${i * 160}ms` }} />)}
          </g>
        )}
      </svg>
    </div>
      {/* The person, from above, at the near edge of the table. */}
      <svg ref={head} viewBox="-8 -8 16 16" className={cn("absolute left-1/2 top-full h-auto w-[17%] max-w-[92px] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700", done && "opacity-0")} aria-hidden="true">
        <path d="M-1.7 -4.6 L0 -7.2 L1.7 -4.6 Z" fill="#ffb11a" /><ellipse cx="0" cy="0" rx="4.3" ry="4.9" fill="#2a1140" stroke="#ffb11a" strokeWidth="1.1" />
        <path d="M-4.6 -1.5 a1.6 1.8 0 0 0 0 3 M4.6 -1.5 a1.6 1.8 0 0 1 0 3" fill="none" stroke="#ffb11a" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    </div>
  );
}
