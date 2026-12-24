// Every day of practice on one line: how much was found on the side they miss, with the other side kept quiet behind it. A day is all its
// rounds together. Drawn at the real width of its box, so the words in it stay readable. The date and counts of one day are always
// written out above; pointing, touching or the arrow keys choose which. It always stands on night.
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { inDays } from "@/lib/days";
import { dayToDay } from "@/lib/session";
import { fmtDate } from "@/lib/format";
import { useLang, useT } from "@/lib/i18n";
import type { SessionCard } from "@/lib/types";

/** A day's rounds, added up. */
interface Sum { id: string; startedAt: string; n: number; leftHits: number; leftTotal: number; rightHits: number; rightTotal: number }
const sums = (cards: SessionCard[]): Sum[] => inDays(cards).map(({ rounds: [first, ...more] }) => more.reduce<Sum>((a, c) => ({ ...a, n: a.n + 1, leftHits: a.leftHits + c.leftHits, leftTotal: a.leftTotal + c.leftTotal, rightHits: a.rightHits + c.rightHits, rightTotal: a.rightTotal + c.rightTotal }), { ...first, n: 1 }));

/** `cards`: in any order. `href`: the address of a round. */
export function SideChart({ cards: rounds, side, name, href }: { cards: SessionCard[]; side: "L" | "R"; name: string; href: (id: string) => string }) {
  const t = useT(), lang = useLang(), r = t.rounds, cards = useMemo(() => sums(rounds), [rounds]), n = cards.length;
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(640), [at, setAt] = useState(n - 1), [numbers, setNumbers] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || 640);
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  useEffect(() => setAt(n - 1), [n]);

  const shares = useMemo(() => cards.map((c) => {
    const l = c.leftTotal ? c.leftHits / c.leftTotal : null, q = c.rightTotal ? c.rightHits / c.rightTotal : null;
    return side === "R" ? { missed: q, other: l } : { missed: l, other: q };
  }), [cards, side]);
  const band = useMemo(() => dayToDay(shares.map((s) => s.missed)), [shares]);

  const W = Math.max(260, Math.round(width)), H = W < 520 ? 236 : 304, L = 56, R = 14, T = 16, B = 40, step = (W - L - R) / Math.max(1, n - 1);
  const x = (i: number) => (n === 1 ? (L + W - R) / 2 : L + i * step), y = (v: number) => T + (1 - v) * (H - T - B);
  const line = (key: "missed" | "other") => shares.map((s, i) => (s[key] === null ? "" : `${x(i).toFixed(1)},${y(s[key]!).toFixed(1)}`)).filter(Boolean).join(" ");
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const soft = band && [...band.centre.map((c, i) => [i, c, 1] as const), ...band.centre.map((c, i) => [i, c, -1] as const).reverse()].filter(([, c]) => c !== null).map(([i, c, up]) => `${x(i).toFixed(1)},${y(clamp(c! + up * band.spread)).toFixed(1)}`).join(" ");
  const dot = Math.max(1.8, Math.min(5.5, step * 0.4));
  const day = (c: Sum) => fmtDate(c.startedAt, { weekday: "short", day: "numeric", month: "short" }, lang);
  // Dates along the bottom: the first and the last always, and as many between as fit.
  const every = Math.max(1, Math.ceil(96 / Math.max(1, step))), dated = (i: number) => i === n - 1 || (i % every === 0 && (n - 1 - i) * step >= 84);

  const nearest = (e: PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W;
    setAt(Math.max(0, Math.min(n - 1, Math.round((px - L) / Math.max(1, step)))));
  };
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setAt(Math.max(0, Math.min(n - 1, to)));
  };
  const c = cards[Math.min(at, n - 1)], s = shares[Math.min(at, n - 1)], words = t.found(c.leftHits, c.leftTotal, c.rightHits, c.rightTotal);
  const other = side === "R" ? t.left : t.right;
  return (
    <div id="trend" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <p className="m-0 text-[18px] leading-snug"><span className="mr-2 font-semibold">{day(c)}</span>{c.n > 1 && <span className="mr-2 text-night-muted">{r.inDay(c.n)}</span>} {words}</p>
        {c.n === 1 && <a href={href(c.id)} className="inline-flex min-h-12 items-center text-[17px] font-semibold">{t.see}</a>}
      </div>
      <div ref={box} role="slider" tabIndex={0} aria-label={r.chart} aria-valuemin={1} aria-valuemax={n} aria-valuenow={at + 1} aria-valuetext={`${day(c)}. ${c.n > 1 ? `${r.inDay(c.n)}. ` : ""}${words}`} onKeyDown={keys}
        className="w-full rounded-2xl outline-none focus-visible:outline-3 focus-visible:outline-offset-6 focus-visible:outline-ring">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="block h-auto w-full cursor-pointer touch-pan-y select-none" onPointerMove={(e) => { if (e.pointerType === "mouse" || e.buttons) nearest(e); }} onPointerDown={nearest}>
          {([[1, r.all], [0.5, r.half], [0, r.none]] as const).map(([v, label]) => (
            <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#ffffff" strokeOpacity={v ? 0.13 : 0.3} /><text x={L - 12} y={y(v)} dy=".34em" textAnchor="end" className="fill-night-muted text-[17px]">{label}</text></g>
          ))}
          {cards.map((q, i) => dated(i) && <text key={q.id} x={x(i)} y={H - 9} textAnchor={i === n - 1 && n > 1 ? "end" : i === 0 ? "start" : "middle"} dx={i === n - 1 && n > 1 ? R - 2 : i === 0 ? -8 : 0} className="fill-night-muted text-[17px]">{fmtDate(q.startedAt, { day: "numeric", month: "short" }, lang)}</text>)}
          {soft && <polygon data-band points={soft} className="fill-marigold/14" />}
          <line x1={x(at)} x2={x(at)} y1={T - 8} y2={H - B} stroke="#ffffff" strokeOpacity=".5" strokeWidth="1.5" />
          <polyline data-line="other" points={line("other")} fill="none" className="stroke-lilac" strokeOpacity=".62" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <polyline data-line="missed" points={line("missed")} fill="none" className="thread draws" style={{ stroke: "var(--marigold)", strokeWidth: 3.5, animationDuration: "1.1s" }} pathLength={1} strokeLinejoin="round" strokeLinecap="round" />
          {shares.map((q, i) => q.missed !== null && <circle key={cards[i].id} cx={x(i)} cy={y(q.missed)} r={i === at ? dot + 3 : dot} className="fill-marigold stroke-night" strokeWidth={dot < 4 ? 1 : 2.5} />)}
          {s.other !== null && s.other !== s.missed && <circle cx={x(at)} cy={y(s.other)} r="5" className="fill-lilac stroke-night" strokeWidth="2" />}
          {s.missed !== null && <circle cx={x(at)} cy={y(s.missed)} r="11" fill="none" stroke="#ffffff" strokeWidth="2" />}
        </svg>
      </div>
      <ul className="m-0 flex list-none flex-wrap items-center gap-x-7 gap-y-2 p-0 text-[17px] text-night-muted">
        <li className="flex items-center gap-2.5"><svg viewBox="0 0 34 14" aria-hidden="true" className="h-3.5 w-[34px] shrink-0"><line x1="2" x2="32" y1="7" y2="7" className="stroke-marigold" strokeWidth="3.5" strokeLinecap="round" /><circle cx="17" cy="7" r="5.5" className="fill-marigold" /></svg>{r.missed(side)}</li>
        <li className="flex items-center gap-2.5"><svg viewBox="0 0 34 14" aria-hidden="true" className="h-3.5 w-[34px] shrink-0"><line x1="2" x2="32" y1="7" y2="7" className="stroke-lilac" strokeOpacity=".75" strokeWidth="2" strokeLinecap="round" /></svg>{other}</li>
        {band && <li id="band-note" className="flex items-center gap-2.5"><span aria-hidden="true" className="h-[18px] w-[34px] shrink-0 rounded-md bg-marigold/22" />{r.band(name)}</li>}
      </ul>
      <div>
        <button type="button" aria-expanded={numbers} onClick={() => setNumbers((v) => !v)} className="inline-flex min-h-12 cursor-pointer items-center text-[17px] font-semibold text-link underline decoration-[1.5px] underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-ring">{numbers ? r.noTable : r.table}</button>
        {numbers && (
          <table id="numbers" className="mt-2 w-full border-collapse text-left text-[17px] tabular-nums">
            <thead><tr className="text-night-muted">{[r.day, ...(cards.some((q) => q.n > 1) ? [r.h] : []), t.left, t.right].map((h) => <th key={h} scope="col" className="border-b border-border py-2.5 pr-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{cards.slice().reverse().map((q) => (
              <tr key={q.id}><th scope="row" className="border-b border-border py-2.5 pr-3 font-normal">{q.n === 1 ? <a href={href(q.id)} className="inline-block py-1.5">{day(q)}</a> : <span className="inline-block py-1.5">{day(q)}</span>}</th>{cards.some((x) => x.n > 1) && <td className="border-b border-border pr-3">{q.n}</td>}<td className="border-b border-border pr-3">{t.ofN(q.leftHits, q.leftTotal)}</td><td className="border-b border-border">{t.ofN(q.rightHits, q.rightTotal)}</td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
