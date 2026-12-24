// Then and now: two searches on their tables, on one clock. Play them, drag through them, or step from one moment to the
// next; every step is also in words. The page keeps which rounds are shown, so a finding or a date can open its round here.
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { inDays, type Day } from "@/lib/days";
import { flowerOf } from "@/lib/flower";
import { fmtDate, fmtTime, fmtWhen } from "@/lib/format";
import { momentWords, searchTime, type SearchTime } from "@/lib/search-time";
import { COMFORT_WORDS, levelWords, therapistRows } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Flower } from "@/components/brand/flower";
import { Choice } from "./parts";
import { endWords, Lanes } from "./search-lanes";
import { SearchTable, TableKey } from "./search-table";

const SPEEDS: [number, string][] = [[1, "1×"], [2, "2×"], [4, "4×"]];
const by = (ss: SessionJson[], id: string | null) => ss.find((s) => s.sessionId === id) ?? null;
/** How many moments have happened at `t`. */
const upTo = (time: SearchTime, t: number) => { let n = 0; while (n < time.moments.length && time.moments[n].t <= t + 0.001) n++; return n; };

export function SearchPlayer({ sessions, show, compare, onShow, onCompare }: {
  /** Newest first. */ sessions: SessionJson[]; show: string; compare: string | null; onShow: (id: string) => void; onCompare: (id: string | null) => void;
}) {
  const main = by(sessions, show) ?? sessions[0], beside = compare === main.sessionId ? null : by(sessions, compare);
  // Older on the left, newer on the right, whichever was picked first.
  const pair = useMemo(() => (beside ? [main, beside].sort((a, b) => a.startedAt.localeCompare(b.startedAt)) : [main]), [main, beside]);
  const times = useMemo(() => pair.map(searchTime), [pair]), end = Math.max(...times.map((t) => t.length)), gap = end > 120 ? 60 : 15, max = Math.max(30, Math.ceil(end / gap) * gap);      // a check can take five minutes
  const [t, setT] = useState(end), [playing, setPlaying] = useState(false), [speed, setSpeed] = useState(2), rate = useRef(speed);
  rate.current = speed;
  useEffect(() => { setT(end); setPlaying(false); }, [end, pair]);
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = 0;
    const tick = (ms: number) => {
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0;
      last = ms;
      setT((v) => { const next = v + dt * rate.current; if (next < end) return next; setPlaying(false); return end; });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, end]);

  const stops = useMemo(() => [...new Set([0, ...times.flatMap((x) => x.moments.map((m) => Math.round(m.t * 100) / 100)), end])].sort((a, b) => a - b), [times, end]);
  const step = (way: 1 | -1) => { setPlaying(false); setT((v) => (way > 0 ? stops.find((s) => s > v + 0.02) ?? end : stops.slice().reverse().find((s) => s < v - 0.02) ?? 0)); };
  const toggle = () => { if (!playing && t >= end - 0.02) setT(0); setPlaying((p) => !p); };
  const seek = (v: number) => { setPlaying(false); setT(Math.max(0, Math.min(end, v))); };
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const tag = (e.target as HTMLElement).tagName, slider = tag === "INPUT" && (e.target as HTMLInputElement).type === "range";
    if (e.altKey || e.ctrlKey || e.metaKey || (!slider && tag !== "DIV")) return;
    const act: Record<string, () => void> = { ArrowRight: () => step(1), ArrowLeft: () => step(-1), ArrowUp: () => step(1), ArrowDown: () => step(-1), Home: () => seek(0), End: () => seek(end), " ": toggle };
    if (act[e.key]) { e.preventDefault(); act[e.key](); }
  };

  /** What's on a table right now: the latest thing that happened, or how it ended. */
  const now = (s: SessionJson, x: SearchTime): string => {
    const k = upTo(x, t);
    if (t >= x.length - 0.001) return endWords(s, x);
    return k ? momentWords(x.moments[k - 1], s) : "About to start";
  };
  const over = t >= end - 0.02, pct = (t / max) * 100;
  const said = `${t.toFixed(0)} seconds. ${pair.map((s, i) => `${pair.length > 1 ? `${fmtDate(s.startedAt)}: ` : ""}${now(s, times[i])}`).join(". ")}`;
  return (
    <div className="on-dusk rounded-[28px] p-4 sm:p-6 xl:p-7" onKeyDown={onKey}>
      <div className={cn("grid gap-x-7 gap-y-8", pair.length > 1 && "lg:grid-cols-2")}>
        {pair.map((s, i) => (
          <TableCard key={s.sessionId} session={s} time={times[i]} shown={upTo(times[i], t)} over={t >= times[i].length - 0.001} now={over ? null : now(s, times[i])}
            main={s === main} alone={pair.length === 1} sessions={sessions} onPick={(id) => (s === main ? onShow(id) : onCompare(id))} />
        ))}
      </div>

      <div className="mt-6 rounded-[22px] bg-card p-4 sm:p-5">
        <div className="relative">
          <div className="flex flex-col gap-5">{pair.map((s, i) => <Lanes key={s.sessionId} session={s} time={times[i]} max={max} onSeek={seek} />)}</div>
          {/* The playhead runs through both rounds. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 left-[52px] sm:left-[64px]"><span className="cl-head" style={{ left: `${pct}%` }} /></div>
        </div>
        <div className="mt-1 pl-[52px] sm:pl-[64px]">
          <input id="search-time" type="range" min={0} max={max} step={0.1} value={t} aria-label="Time in the search" aria-valuetext={said} onChange={(e) => seek(Number(e.target.value))} className="cl-range" />
          <div aria-hidden="true" className="relative mt-0.5 h-5 text-[14px] text-muted-foreground tabular-nums">
            {Array.from({ length: max / gap + 1 }, (_, i) => i * gap).map((v) => <span key={v} className={cn("absolute whitespace-nowrap", v === 0 ? "" : v === max ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${(v / max) * 100}%` }}>{v}{v === max || v === 0 ? " s" : ""}</span>)}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-1.5">
            <Button id="search-play" onClick={toggle} className="min-w-[124px]">{playing ? <Pause /> : <Play />}{playing ? "Pause" : over ? "Play it" : "Play"}</Button>
            <Button variant="soft" size="icon" aria-label="One step back" onClick={() => step(-1)} disabled={t <= 0}><ChevronLeft /></Button>
            <Button variant="soft" size="icon" aria-label="One step on" onClick={() => step(1)} disabled={over}><ChevronRight /></Button>
          </div>
          <Choice name="speed" legend="Speed" quiet value={speed} options={SPEEDS} onChange={setSpeed} />
          <p className="m-0 text-[16px] font-semibold tabular-nums"><span className="sr-only">Now at </span>{t.toFixed(1)} s</p>
          <p className="m-0 ml-auto hidden text-[15px] text-muted-foreground xl:block">On the time line: arrow keys step, space plays</p>
        </div>
        <TableKey sessions={pair} className="mt-4 border-t border-border pt-4" />
        {!times.every((x) => x.allHints) && <p className="m-0 mt-3 text-[15px] text-muted-foreground">An older round here kept only when its first hint came, so later hints aren’t drawn.</p>}
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <More id="search-steps" title="The same, in words"><div className={cn("grid gap-x-8 gap-y-6", pair.length > 1 && "sm:grid-cols-2")}>{pair.map((s, i) => <Steps key={s.sessionId} session={s} time={times[i]} at={upTo(times[i], t)} onSeek={seek} />)}</div></More>
        <More id="search-numbers" title={pair.length > 1 ? "Every number for these two" : "Every number for this round"}><RoundNumbers sessions={pair} /></More>
      </div>
    </div>
  );
}

function TableCard({ session: s, time, shown, over, now, main, alone, sessions, onPick }: {
  session: SessionJson; time: SearchTime; shown: number; over: boolean; now: string | null; main: boolean; alone: boolean; sessions: SessionJson[]; onPick: (id: string) => void;
}) {
  const n = s.near, hints = s.cues.hint1 + s.cues.hint2, id = main ? "show-round" : "compare-round";
  return (
    <figure className={cn("m-0 min-w-0", main && !alone && "max-lg:-order-1", alone && "mx-auto w-full max-w-[860px]")}>
      <figcaption className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <div className="relative min-w-0">
          <label htmlFor={id} className="sr-only">{main ? "Round shown" : "Round to compare with"}</label>
          <select id={id} value={s.sessionId} onChange={(e) => onPick(e.target.value)} className="ct-pick display">
            {sessions.map((x) => <option key={x.sessionId} value={x.sessionId}>{fmtDate(x.startedAt, { day: "numeric", month: "long" })}{x.settings.check ? ", check" : sessions.length < 2 ? "" : x === sessions[0] ? ", latest" : x === sessions[sessions.length - 1] ? ", first" : ""}</option>)}
          </select>
          <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-0 size-5 -translate-y-1/2" />
        </div>
        <p className="m-0 text-[16px] text-muted-foreground tabular-nums"><b className="font-semibold text-foreground">{n.leftHits} of {n.leftTotal}</b> left, <b className="font-semibold text-foreground">{n.rightHits} of {n.rightTotal}</b> right</p>
      </figcaption>
      <SearchTable session={s} moments={time.moments} shown={shown} over={over} />
      <div className="mt-2 flex items-baseline justify-between gap-3 text-[15px] text-muted-foreground"><span>Left</span><span className="text-center">{now ?? "They sit on this side"}</span><span>Right</span></div>
      <p className="m-0 mt-1.5 text-[16px]">{levelWords(s)}, {hints === 0 ? "no hints" : hints === 1 ? "1 hint" : `${hints} hints`}{s.comfort ? `, felt ${COMFORT_WORDS[s.comfort].toLowerCase()}` : ""}</p>
    </figure>
  );
}

/** Every day as a flower, oldest first: the quickest way to see the weeks. A day of several rounds opens them in a second row, in the order
 *  they were played. */
export function RoundStrip({ sessions, show, compare, onShow, onCompare }: { sessions: SessionJson[]; show: string; compare: string | null; onShow: (id: string) => void; onCompare: (id: string | null) => void }) {
  const row = useRef<HTMLDivElement>(null), days = useMemo(() => inDays(sessions), [sessions]), has = (d: Day<SessionJson>, id: string | null) => d.rounds.some((s) => s.sessionId === id), day = days.find((d) => has(d, show));
  useEffect(() => { const el = row.current; if (el) el.scrollLeft = el.scrollWidth; }, [sessions]);
  const found = ({ near: n }: SessionJson) => `${n.leftHits} of ${n.leftTotal} on the left, ${n.rightHits} of ${n.rightTotal} on the right`;
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div className="flex max-w-full min-w-0 flex-col gap-1.5">
        <div ref={row} id="strip-days" role="group" aria-label="Every day, oldest first. Press one to show its first search." className="relative -mx-1 flex max-w-full gap-1 overflow-x-auto px-1 py-1.5">
          {days.map((d) => {
            const on = d === day, also = has(d, compare) && !on, [first] = d.rounds, many = d.rounds.length > 1;
            return (
              <button key={d.key} type="button" aria-pressed={on} onClick={() => onShow(first.sessionId)} className={cn("cr-round", on && "cr-on", also && "cr-also")}>
                <span aria-hidden="true" className="size-11 sm:size-12"><Flower petals={flowerOf(first)} ground="page" /></span>
                <span className="text-[14px] leading-none whitespace-nowrap tabular-nums">{fmtDate(first.startedAt)}</span>
                {many ? <span className="-mt-0.5 text-[13px] leading-none whitespace-nowrap">{d.rounds.length} rounds</span> : first.settings.check && <span className="-mt-0.5 text-[13px] leading-none">check</span>}
                <span className="sr-only">, {many ? "the first: " : ""}{found(first)}{also ? ", shown beside it" : ""}</span>
              </button>
            );
          })}
        </div>
        {day && day.rounds.length > 1 && (
          <div id="strip-rounds" role="group" aria-label={`The rounds on ${fmtDate(day.rounds[0].startedAt, { day: "numeric", month: "long" })}, in the order they were played. Press one to show its search.`} className="relative -mx-1 flex max-w-full gap-1 overflow-x-auto px-1 py-1.5">
            {day.rounds.map((s) => {
              const on = s.sessionId === show, also = s.sessionId === compare && !on;
              return (
                <button key={s.sessionId} type="button" aria-pressed={on} onClick={() => onShow(s.sessionId)} className={cn("cr-round", on && "cr-on", also && "cr-also")}>
                  <span aria-hidden="true" className="size-11 sm:size-12"><Flower petals={flowerOf(s)} ground="page" /></span>
                  <span className="text-[14px] leading-none whitespace-nowrap tabular-nums">{fmtTime(s.startedAt)}</span>
                  {s.settings.check && <span className="-mt-0.5 text-[13px] leading-none">check</span>}
                  <span className="sr-only">, {found(s)}{also ? ", shown beside it" : ""}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      {sessions.length > 1 && (
        <label className="flex min-h-11 items-center gap-3 pb-1 text-[16px]">
          <input id="compare-on" type="checkbox" className="switch" checked={!!compare && compare !== show} onChange={(e) => onCompare(e.target.checked ? (sessions[sessions.length - 1].sessionId === show ? sessions[0] : sessions[sessions.length - 1]).sessionId : null)} />
          Beside another round
        </label>
      )}
    </div>
  );
}

function More({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <Collapsible className="min-w-0 rounded-[22px] bg-card">
      <CollapsibleTrigger id={id} className="group flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 rounded-[22px] px-5 py-3 text-left text-[16.5px] font-semibold hover:bg-muted">
        {title}<ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="px-5 pt-1 pb-5">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function Steps({ session: s, time, at, onSeek }: { session: SessionJson; time: SearchTime; at: number; onSeek: (t: number) => void }) {
  return (
    <div>
      <h3 className="m-0 mb-1 font-sans text-[15px] font-semibold tracking-normal text-muted-foreground">{fmtWhen(s.startedAt)}</h3>
      <ol className="m-0 flex list-none flex-col p-0 text-[16px]">
        {time.moments.map((m, i) => (
          <li key={i} className="border-t border-border/70 first:border-0">
            <button type="button" aria-current={i === at - 1 || undefined} onClick={() => onSeek(m.t)} className="flex w-full cursor-pointer gap-3 rounded-lg px-1.5 py-1.5 text-left leading-snug hover:bg-muted aria-[current]:bg-muted aria-[current]:font-semibold">
              <span className="w-[3.6em] shrink-0 text-right text-muted-foreground tabular-nums">{m.t.toFixed(1)} s</span><span>{momentWords(m, s)}</span>
            </button>
          </li>
        ))}
        <li className="border-t border-border/70 px-1.5 py-1.5 text-muted-foreground">{endWords(s, time)}. {s.near.leftHits + s.near.rightHits === s.near.leftTotal + s.near.rightTotal ? "Nothing left." : `Never found: ${s.near.leftTotal - s.near.leftHits} on the left, ${s.near.rightTotal - s.near.rightHits} on the right.`}</li>
      </ol>
    </div>
  );
}

/** Every number the round has, two rounds side by side. */
function RoundNumbers({ sessions }: { sessions: SessionJson[] }) {
  const cols = sessions.map((s) => new Map(therapistRows(s))), rows = [...new Set(cols.flatMap((c) => [...c.keys()]))];
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Every number, scrolls sideways">
      <table className="w-full border-collapse text-[15px] tabular-nums">
        <thead><tr className="text-left align-bottom"><th scope="col" className="py-2 pr-3 font-semibold text-muted-foreground">Measure</th>{sessions.map((s) => <th key={s.sessionId} scope="col" className="px-2 py-2 font-semibold">{fmtDate(s.startedAt)}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r} className="border-t border-border/70 align-top"><th scope="row" className="py-1.5 pr-3 text-left font-normal text-muted-foreground">{r}</th>{cols.map((c, i) => <td key={i} className="px-2 py-1.5 [overflow-wrap:anywhere]">{c.get(r) ?? "–"}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
