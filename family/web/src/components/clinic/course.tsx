// Over time: one column for each day of practice, the same in every chart, so an eye going down reads one day and an eye going
// across reads the weeks. A day is all its rounds together (lib/days). Point at a day, or move along the slider under the charts, and its
// numbers are written above.
import { useEffect, useMemo, useState, type PointerEvent, type ReactNode } from "react";
import { Term } from "@/components/purna/term";
import { Button } from "@/components/ui/button";
import { type DayRound, dayRounds, inDays, levelsOf } from "@/lib/days";
import { COMPARE } from "@/lib/findings";
import { fix, fmtDate, fmtWhen, signed, titleCase } from "@/lib/format";
import { COMFORT_WORDS, dayToDay, lookStats } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { foundBeforeHint } from "../../../../../Assets/Scripts/Core/Report";
import { SideDot, useWidth } from "./parts";

type Side = "L" | "R";
const DAY = 864e5, share = (h: number, t: number) => (t ? h / t : null), pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`), WORD = { L: "left", R: "right" };
const hard = (s: SessionJson) => s.comfort === "tired" || s.comfort === "dizzy";
const mine = (s: SessionJson, side: Side) => (side === "R" ? [s.near.rightHits, s.near.rightTotal] : [s.near.leftHits, s.near.leftTotal]) as [number, number];

/** Where each round goes across the chart, 0 to 1: by its date, but never closer to the last one than `least`. */
export function places(starts: string[], least: number): number[] {
  const t = starts.map((s) => +new Date(s)), n = t.length;
  if (n < 2) return n ? [0.5] : [];
  const gaps = t.slice(1).map((v, i) => Math.max(0, v - t[i]) / DAY), widest = Math.max(...gaps, 0.01);
  if (least * (n - 1) >= 1) return t.map((_, i) => i / (n - 1));
  let lo = 0, hi = widest;                                       // the smallest gap, in days, that keeps them apart
  for (let i = 0; i < 30; i++) { const g = (lo + hi) / 2, all = gaps.reduce((a, x) => a + Math.max(x, g), 0); if (g / all >= least) hi = g; else lo = g; }
  const wide = gaps.map((x) => Math.max(x, hi)), all = wide.reduce((a, b) => a + b, 0), out = [0];
  for (const g of wide) out.push(out[out.length - 1] + g / all);
  return out;
}

export function Course({ sessions, side, name, onSee }: { /** Newest first. */ sessions: SessionJson[]; side: Side; name: string; onSee: (round: string) => void }) {
  const [skip, setSkip] = useState(false), any = sessions.some(hard), rounds = useMemo(() => new Map(inDays(sessions).map((d) => [d.rounds[0].sessionId, d.rounds])), [sessions]);
  const list = useMemo(() => dayRounds(sessions).filter((s) => !(skip && hard(s))).reverse(), [sessions, skip]);
  const [picked, setPicked] = useState<number | null>(null), [ref, width] = useWidth<HTMLDivElement>(860);
  useEffect(() => setPicked(null), [list]);
  const n = list.length, i = picked === null || picked >= n ? n - 1 : picked, at = list[i];
  if (!sessions.length) return null;
  if (rounds.size === 1) return <p id="trend" className="m-0 rounded-[24px] bg-surface p-6 text-[17px]"><b className="font-semibold">1 of {COMPARE} days before Purna compares.</b> A chart starts with the second one.</p>;

  const L = 52, R = width < 560 ? 18 : 104, inner = Math.max(120, width - L - R), pad = Math.min(26, inner / (n * 2)), xs = places(list.map((s) => s.startedAt), Math.min(26, inner / Math.max(1, n)) / (inner - 2 * pad)).map((v) => L + pad + v * (inner - 2 * pad));
  const step = Math.max(1, Math.ceil((n * 58) / inner)), dates = list.map((s, k) => ({ k, words: fmtDate(s.startedAt) })).filter(({ k }) => (n - 1 - k) % step === 0);
  const point = (e: PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / Math.max(1, r.width)) * width; let best = 0; xs.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(xs[best] - x)) best = k; }); if (best !== i) setPicked(best); };
  const shared = { width, L, R, xs, i, point, leave: () => setPicked(null), pick: () => at && onSee(at.sessionId) };
  const main = list.map((s) => share(...mine(s, side))), other = list.map((s) => share(...mine(s, side === "R" ? "L" : "R"))), band = dayToDay(main), points = band ? Math.round(band.spread * 100) : 0;
  const cocs = list.map((s) => s.near.coc), [up, down] = [1, -1].map((way) => [0.1, 0.25, 0.5, 0.75, 1].find((r) => r >= Math.max(way > 0 && side === "L" ? 0.25 : way < 0 && side === "R" ? 0.25 : 0, ...cocs.map((c) => way * (c ?? 0)))) ?? 1), cued = list.every((s) => s.near.cuedFinds);
  // The same choice as pointing, for a finger or the keyboard: it slides from the first round to the last.
  const slider = n > 1 && at && (
    <div style={{ paddingLeft: xs[0], paddingRight: width - xs[n - 1] }}>
      <input id="course-round" type="range" min={0} max={n - 1} step={1} value={i} onChange={(e) => setPicked(Number(e.target.value))} aria-label="Day" aria-valuetext={`${fmtDate(at.startedAt, { day: "numeric", month: "long" })}: ${at.near.leftHits} of ${at.near.leftTotal} left, ${at.near.rightHits} of ${at.near.rightTotal} right, Centre of Cancellation ${fix(at.near.coc)}`} className="cl-range cc-slider" />
    </div>
  );
  return (
    <div className="@container"><div className="grid gap-x-12 gap-y-10 @min-[980px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div ref={ref} id="trend" className="min-w-0">
        {any && (
          <label className="mb-4 flex min-h-9 w-fit items-center gap-3 text-[16px]"><input id="skip-tired" type="checkbox" className="switch" checked={skip} onChange={(e) => setSkip(e.target.checked)} />Leave out rounds that felt tired or dizzy</label>
        )}
        {at && <Reading s={at} rounds={rounds.get(at.sessionId)!} side={side} onSee={onSee} />}

        <Chart title={`Found on each side`} h={width < 560 ? 190 : 232} {...shared} label={`Found on each side on ${n} days. ${WORD[side]}: ${pct(main[0])} at first, ${pct(main[n - 1])} now. ${WORD[side === "R" ? "L" : "R"]}: ${pct(other[0])} at first, ${pct(other[n - 1])} now.`}
          foot={band ? <span id="band-note">{points ? `The band is ${name}’s usual change from one day to the next, about ${points} points either way. A change inside it may be chance.` : `${name}’s score hardly moves from one day to the next, so there’s no band to draw.`}</span> : <span id="band-note">{main.filter((v) => v !== null).length} of {COMPARE} days before Purna draws their usual ups and downs.</span>}>
          {(y) => {
            const line = (vs: (number | null)[], s: Side) => { const p = vs.map((v, k) => [xs[k], v] as const).filter((q): q is readonly [number, number] => q[1] !== null); return <>{p.length > 1 && <polyline points={p.map(([x, v]) => `${x},${y(v)}`).join(" ")} fill="none" strokeWidth={s === side ? 2.75 : 2} strokeLinejoin="round" strokeLinecap={s === "R" ? "butt" : "round"} strokeDasharray={s === "R" ? "7 5" : undefined} className={s === "L" ? "stroke-side-l" : "stroke-side-r"} />}{p.map(([x, v], k) => <circle key={k} cx={x} cy={y(v)} r={s === side ? 5 : 4} strokeWidth="2" className={cn("stroke-background", s === "L" ? "fill-side-l" : "fill-side-r")} />)}</>; };
            const a = main[n - 1] ?? 0, b = other[n - 1] ?? 0, close = Math.abs(y(a) - y(b)) < 20, up = a >= b ? -1 : 1, clamp = (v: number) => Math.max(0, Math.min(1, v));
            const [upper, lower] = band ? [band.centre.map((c, k) => (c === null ? null : `${xs[k]},${y(clamp(c + band.spread))}`)), band.centre.map((c, k) => (c === null ? null : `${xs[k]},${y(clamp(c - band.spread))}`))].map((x) => x.filter(Boolean)) : [[], []];
            return (
              <>
                {[0, 0.5, 1].map((v) => <g key={v}><line x1={L} x2={width - R} y1={y(v)} y2={y(v)} className="stroke-border" /><text x={L - 9} y={y(v) + 5} textAnchor="end" className="cc-tick">{v * 100}%</text></g>)}
                {band && points > 0 && <polygon data-band points={[...upper, ...lower.slice().reverse()].join(" ")} className={side === "R" ? "fill-side-r" : "fill-side-l"} fillOpacity=".14" />}
                {/* The dashes go over the solid line, so both show where they run together. */}{line(side === "R" ? other : main, "L")}{line(side === "R" ? main : other, "R")}
                {R > 40 && <><text x={xs[n - 1] + 13} y={y(a) + 5 + (close ? up * 9 : 0)} className="cc-end">{WORD[side][0].toUpperCase() + WORD[side].slice(1)} {pct(main[n - 1])}</text><text x={xs[n - 1] + 13} y={y(b) + 5 - (close ? up * 9 : 0)} className="cc-end cc-quiet">{side === "R" ? "Left" : "Right"} {pct(other[n - 1])}</text></>}
              </>
            );
          }}
        </Chart>
        <p className="m-0 mt-1 mb-7 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-muted-foreground"><Key side="L" words="Left, solid" /><Key side="R" words="Right, dashed" /></p>

        {cued && (
          <Chart title={`How the ${WORD[side]} ones were found`} h={112} {...shared} low={0} label={`How whole ones on the ${WORD[side]} were found, day by day: ${list.map((s) => { const [h, t] = mine(s, side), c = side === "R" ? s.near.cuedFinds!.right : s.near.cuedFinds!.left; return `${fmtDate(s.startedAt)}: ${h - c} on their own, ${c} after a hint, ${t - h} not found`; }).join("; ")}.`}
            foot={<span className="flex flex-wrap gap-x-5 gap-y-1"><Swatch kind="own" side={side} words="On their own" /><Swatch kind="hint" side={side} words="After a hint" /><Swatch kind="never" side={side} words="Not found" /></span>}>
            {(y) => list.map((s, k) => {
              const [h, t] = mine(s, side), c = side === "R" ? s.near.cuedFinds!.right : s.near.cuedFinds!.left, w = Math.min(24, Math.max(6, (n > 1 ? Math.min(...xs.slice(1).map((x, q) => x - xs[q])) : 40) - 4)), x = xs[k] - w / 2;
              let from = 0;
              return <g key={s.sessionId}>{([["own", h - c], ["hint", c], ["never", t - h]] as const).map(([kind, v]) => { if (!v || !t) return null; const y0 = y(from / t), y1 = y((from + v) / t); from += v; return <rect key={kind} x={x + (kind === "never" ? 0.75 : 0)} y={y1 + 1} width={w - (kind === "never" ? 1.5 : 0)} height={Math.max(1, y0 - y1 - 2)} rx="3.5" className={`cc-${kind}`} style={{ "--c": side === "R" ? "var(--right)" : "var(--left)" } as React.CSSProperties} />; })}</g>;
            })}
          </Chart>
        )}

        <Marks className="mt-7" title={<><Term slug="hint">Hints</Term>{list.some((s) => s.many > 1) && " a round"}</>} xs={xs} width={width} i={i} words={list.map((s) => hintsOf(s))} />
        {any && !skip && <Marks className="mt-4" title={<Term slug="comfort-check">Felt</Term>} xs={xs} width={width} i={i} words={list.map((s) => (s.comfort === "tired" ? "Tired" : s.comfort === "dizzy" ? "Dizzy" : ""))} rest="Fine, where nothing is written" />}

        <Chart className="mt-7" title={<><Term slug="centre-of-cancellation">Centre of Cancellation</Term></>} h={116} {...shared} low={-down} high={up} label={`Centre of Cancellation, from −1 on the left to +1 on the right: ${fix(cocs[0])} at first, ${fix(cocs[n - 1])} now.`}
          foot="Where the finds sat on average: +1 is the right end of the table, −1 the left end, 0 even." dates={dates} slider={slider}>
          {(y) => (
            <>
              {[up, 0, -down].filter((v) => v === 0 || Math.abs(v) >= 0.25).map((v) => <g key={v}><line x1={L} x2={width - R} y1={y(v)} y2={y(v)} className={v === 0 ? "stroke-input" : "stroke-border"} /><text x={L - 9} y={y(v) + 5} textAnchor="end" className="cc-tick">{v > 0 ? "+" : ""}{v === 0 ? "0" : String(Number(v)).replace("-", "−")}</text></g>)}
              <polyline points={cocs.map((c, k) => (c === null ? null : `${xs[k]},${y(c)}`)).filter(Boolean).join(" ")} fill="none" strokeWidth="2.25" strokeLinejoin="round" className="stroke-foreground" />
              {cocs.map((c, k) => c !== null && <circle key={k} cx={xs[k]} cy={y(c)} r="4.5" strokeWidth="2" className="fill-foreground stroke-background" />)}
              {R > 40 && cocs[n - 1] !== null && <text x={xs[n - 1] + 13} y={y(cocs[n - 1]!) + 5} className="cc-end">{signed(cocs[n - 1])}</text>}
            </>
          )}
        </Chart>
      </div>
      <div className="flex min-w-0 flex-col gap-10">
        <Facing sessions={list} side={side} on={at?.sessionId} />
        <Pace sessions={sessions} />
      </div>
    </div></div>
  );
}

/** One thing for each round, written under its own column. The same numbers are in the reading and in the table. */
function Marks({ title, xs, width, i, words, rest, className }: { title: ReactNode; xs: number[]; width: number; i: number; words: string[]; rest?: string; className?: string }) {
  const tight = words.some((w, k) => k > 0 && w && words[k - 1] && xs[k] - xs[k - 1] < (w.length + words[k - 1].length) * 3.8 + 6);
  return (
    <div className={className}>
      <p className="m-0 text-[17px] font-semibold">{title}{rest && <span className="ml-3 text-[15px] font-normal text-muted-foreground">{rest}</span>}</p>
      <svg viewBox={`0 0 ${width} 24`} width={width} height="24" aria-hidden="true" className="block max-w-full overflow-visible">{words.map((w, k) => <text key={k} x={xs[k]} y="17" textAnchor="middle" className={cn("cc-tick", k === i && "cc-now")}>{tight && w.length > 2 ? w[0] : w}</text>)}</svg>
    </div>
  );
}

const Key = ({ side, words }: { side: Side; words: string }) => <span className="inline-flex items-center gap-2"><svg width="30" height="10" aria-hidden="true"><line x1="1" x2="29" y1="5" y2="5" strokeWidth="2.75" strokeLinecap="round" strokeDasharray={side === "R" ? "7 5" : undefined} className={side === "L" ? "stroke-side-l" : "stroke-side-r"} /></svg>{words}</span>;
const Swatch = ({ kind, side, words }: { kind: "own" | "hint" | "never"; side: Side; words: string }) => <span className="inline-flex items-center gap-2"><svg width="16" height="16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="3.5" className={`cc-${kind}`} style={{ "--c": side === "R" ? "var(--right)" : "var(--left)" } as React.CSSProperties} /></svg>{words}</span>;

/** Hints in a round, on average over the day's. */
const hintsOf = (s: SessionJson) => { const v = s.cues.hint1 + s.cues.hint2; return Number.isInteger(v) ? String(v) : v.toFixed(1); };

/** The numbers of the day pointed at. Always there, so nothing hides behind a pointer. */
function Reading({ s, rounds, side, onSee }: { s: DayRound; /** The day's, the first one first. */ rounds: SessionJson[]; side: Side; onSee: (round: string) => void }) {
  const n = s.near, some = rounds.map(foundBeforeHint), before = some.every((b) => b) ? { found: some.reduce((a, b) => a + b!.found, 0), total: some.reduce((a, b) => a + b!.total, 0) } : null, levels = levelsOf(rounds).map(titleCase);
  const cells: [ReactNode, string][] = [
    [<><SideDot side="L" className="size-2.5" /> Left</>, `${n.leftHits} of ${n.leftTotal}`], [<><SideDot side="R" className="size-2.5 border-2" /> Right</>, `${n.rightHits} of ${n.rightTotal}`],
    ...(before ? [[`${side === "R" ? "Right" : "Left"} before a hint`, `${before.found} of ${before.total}`] as [string, string]] : []), [s.many > 1 ? "Hints a round" : "Hints", hintsOf(s)], ["CoC", fix(n.coc)], ...(s.comfort ? [["Felt", COMFORT_WORDS[s.comfort]] as [string, string]] : []),
  ];
  return (
    <div id="course-reading" className="mb-5 flex flex-wrap items-center gap-x-7 gap-y-2 rounded-[20px] bg-surface px-5 py-3.5">
      <p className="m-0 min-w-[150px] text-[16px] leading-snug"><b className="block font-semibold">{s.many > 1 ? fmtDate(s.startedAt, { weekday: "short", day: "numeric", month: "short" }) : fmtWhen(s.startedAt)}</b><span className="text-muted-foreground">{s.many > 1 && `${s.many} rounds, `}{levels.length > 1 ? `${levels.slice(0, -1).join(", ")} and ${levels[levels.length - 1]}` : levels[0]}</span></p>
      <dl className="m-0 flex flex-wrap gap-x-7 gap-y-2">{cells.map(([k, v], i) => <div key={i}><dt className="flex items-center gap-1.5 text-[14.5px] text-muted-foreground">{k}</dt><dd className="m-0 text-[17px] font-semibold tabular-nums">{v}</dd></div>)}</dl>
      <Button variant="link" className="no-print ml-auto h-auto min-h-9 px-0 text-[16px]" onClick={() => onSee(s.sessionId)}>{s.many > 1 ? "See the first search" : "See this search"}</Button>
    </div>
  );
}

function Chart({ title, h, width, L, R, xs, i, low = 0, high = 1, label, foot, dates, slider, point, leave, pick, className, children }: {
  title: ReactNode; h: number; width: number; L: number; R: number; xs: number[]; i: number; low?: number; high?: number; label: string; foot?: ReactNode; dates?: { k: number; words: string }[]; slider?: ReactNode; point: (e: PointerEvent<SVGSVGElement>) => void; leave: () => void; pick: () => void; className?: string;
  children: (y: (v: number) => number) => ReactNode;
}) {
  const top = 10, bottom = dates ? 28 : 8, y = (v: number) => top + (1 - (v - low) / (high - low)) * (h - top - 8);
  return (
    <figure className={cn("m-0", className)}>
      <figcaption className="mb-1 text-[17px] font-semibold">{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${h + bottom - 8}`} width={width} height={h + bottom - 8} role="img" aria-label={label} className="block max-w-full cursor-pointer touch-pan-y overflow-visible" onPointerMove={point} onPointerLeave={(e) => { if (e.pointerType === "mouse") leave(); }} onClick={pick}>
        <line x1={xs[i]} x2={xs[i]} y1={top - 4} y2={h} className="cc-cross" />
        {children(y)}
        {dates?.map(({ k, words }) => <text key={k} x={xs[k]} y={h + 16} textAnchor={xs[k] > width - 34 ? "end" : "middle"} className={cn("cc-tick", k === i && "cc-now")}>{words}</text>)}
      </svg>
      {slider}
      {foot && <div className="mt-1 text-[15px] leading-normal text-muted-foreground" style={{ paddingLeft: L, paddingRight: R > 40 ? 24 : 0 }}>{foot}</div>}
    </figure>
  );
}

/** The share of the time spent facing the left half. */
export function leftShare(attention: number[]): number {
  return Math.round(attention.slice(0, Math.floor(attention.length / 2)).reduce((a, b) => a + b, 0) * 100);
}

/** Where they faced, one row for each of the latest days: the table from its left end to its right end, stronger where they faced longer. */
export function Facing({ sessions, side, on }: { /** Oldest first, one for each day. */ sessions: SessionJson[]; side: Side; on?: string }) {
  const rows = sessions.filter((s) => s.head?.attention?.length).slice(-14), most = Math.max(...rows.flatMap((s) => s.head.attention!), 0.0001), part = (s: SessionJson) => (side === "R" ? 100 - leftShare(s.head.attention!) : leftShare(s.head.attention!));
  return (
    <section aria-labelledby="facing-h">
      <h3 id="facing-h" className="m-0 font-sans text-[17px] font-semibold tracking-normal">Where they faced</h3>
      {!rows.length ? <p className="m-0 mt-1 text-[16px] text-muted-foreground">Nothing to show yet: older rounds didn’t record it.</p> : (
        <>
          <table id="attention-over-time" className="mt-2 w-full border-separate border-spacing-y-[3px] text-[15px]">
            <caption className="sr-only">Where they faced on each day, oldest first. Time on the {WORD[side]} half went from {part(rows[0])}% to {part(rows[rows.length - 1])}%.</caption>
            <thead><tr className="text-muted-foreground"><th scope="col" className="w-[62px] text-left font-normal">Day</th><th scope="col" className="font-normal"><span className="flex justify-between"><span>Left end</span><span>Right end</span></span></th><th scope="col" className="w-[76px] text-right font-normal">{side === "R" ? "Right" : "Left"} half</th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.sessionId} className={s.sessionId === on ? "font-semibold" : undefined}>
                  <th scope="row" className={cn("text-left tabular-nums", s.sessionId === on ? "font-semibold" : "font-normal")}>{fmtDate(s.startedAt)}</th>
                  <td aria-hidden="true"><div className={cn("cc-face", s.sessionId === on && "cc-face-on")}>{s.head.attention!.map((v, i, a) => <span key={i} className={i === a.length / 2 ? "cc-half" : undefined} style={{ "--v": `${Math.round((v / most) * 100)}%` } as React.CSSProperties} />)}</div></td>
                  <td className="text-right tabular-nums">{part(s)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="m-0 mt-1.5 text-[15px] leading-normal text-muted-foreground">Stronger where they faced longer: with the head on glasses or a headset, with the view on a screen.</p>
        </>
      )}
    </section>
  );
}

/** Seconds to find one, by thirds of the table: the first days and the latest. */
export function Pace({ sessions }: { /** Newest first. */ sessions: SessionJson[] }) {
  const st = lookStats(dayRounds(sessions));
  if (!st) return null;
  const many = (w: string) => (st.k === 1 ? `${w} day` : `${w} ${st.k} days`), rows = [...(st.earlier ? [{ name: many("First"), cols: st.earlier.cols, now: false }] : []), { name: many("Latest"), cols: st.recent.cols, now: true }];
  const most = Math.max(1, ...rows.flatMap((r) => r.cols.map((v) => v ?? 0))), words = (v: number | null) => (v === null ? "none found" : `${v.toFixed(1)} s`), THIRDS = ["Left third", "Middle", "Right third"];
  return (
    <figure id="look" className="m-0" role="group" aria-labelledby="pace-h">
      <h3 id="pace-h" className="m-0 font-sans text-[17px] font-semibold tracking-normal">Seconds to find one</h3>
      <div role="img" aria-label={`Seconds to find one, by part of the table. ${rows.map((r) => `${r.name}: ${THIRDS.map((c, i) => `${c} ${words(r.cols[i])}`).join(", ")}`).join(". ")}.`} className="mt-3 grid gap-3.5">
        {THIRDS.map((c, i) => (
          <div key={c} className="grid grid-cols-[92px_minmax(0,1fr)] items-center gap-x-3">
            <span className="text-[15.5px]">{c}</span>
            <div className="flex flex-col gap-1.5">
              {rows.map((r) => <div key={r.name} className="flex items-center gap-2.5"><span className={cn("h-3 rounded-r-[4px]", r.now ? "bg-foreground" : "bg-input/60")} style={{ width: `calc((100% - 5.4rem) * ${(r.cols[i] ?? 0) / most})`, minWidth: r.cols[i] === null ? 0 : 3 }} /><span className={cn("text-[15px] whitespace-nowrap tabular-nums", !r.now && "text-muted-foreground")}>{words(r.cols[i])}</span></div>)}
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-muted-foreground">{rows.map((r) => <span key={r.name} className="inline-flex items-center gap-2"><span aria-hidden="true" className={cn("inline-block size-3 rounded-[3px]", r.now ? "bg-foreground" : "bg-input/60")} />{r.name}</span>)}</figcaption>
    </figure>
  );
}
