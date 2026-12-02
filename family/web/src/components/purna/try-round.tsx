// "Try a round": twelve lamps, six whole. The visitor lights the whole ones and gets the same summary a
// therapist gets after a real session, worked out by the same engine code the glasses run (Core/Metrics).
// It lets people try the task; it does not imitate neglect.
import { RotateCcw } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { TableItem } from "@/components/purna/night-table";
import { Button } from "@/components/ui/button";
import { fieldResult, searchStart, thirdOf, type PinchEvent } from "../../../../../Assets/Scripts/Core/Metrics";
import { NEAR_FIELD, type Item, type Side } from "../../../../../Assets/Scripts/Core/PurnaTypes";

const COLS = [-26, -16, -6, 6, 16, 26];
const ROWS = [-5.5, 6];
const SCALE = 1;

/** A small seeded shuffle, so a round can be repeated in tests. */
function shuffled<T>(list: T[], seed: number): T[] {
  let a = seed >>> 0;
  const rnd = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Twelve places, half on each side. Each side gets three whole lamps and three chipped ones. The whole lamps on
 * the right mirror the ones on the left, so finding all six gives a Centre of Cancellation of exactly zero.
 */
export function roundItems(seed: number): Item[] {
  const left = shuffled(COLS.filter((x) => x < 0).flatMap((x) => ROWS.map((u) => ({ x, u }))), seed);
  const items: Item[] = [];
  let id = 1;
  left.forEach((p, i) => {
    const whole = i < 3;
    for (const side of ["L", "R"] as Side[]) {
      items.push({ id: id++, space: "near", x: side === "L" ? p.x : -p.x, u: p.u, kind: whole ? "whole" : "chipped", chip: whole ? null : (i + (side === "L" ? 0 : 1)) % 2 === 0 ? "L" : "R", side, sizeCm: 6 * SCALE });
    }
  });
  return items.sort((a, b) => a.u - b.u || a.x - b.x);
}

const THIRD_WORDS = { left: "on the left", middle: "in the middle", right: "on the right" } as const;

export function TryRound({ seed }: { seed?: number }) {
  const [round, setRound] = useState(0);
  const base = useMemo(() => seed ?? Math.floor(Math.random() * 1e6), [seed]);
  const items = useMemo(() => roundItems(base + round * 7), [base, round]);
  const [events, setEvents] = useState<PinchEvent[]>([]);
  const [done, setDone] = useState(false);
  const t0 = useRef<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const lit = new Set(events.filter((e) => e.r === "lit").map((e) => e.id));
  const touched = new Set(events.map((e) => e.id));
  const wholeTotal = items.filter((i) => i.kind === "whole").length;

  function finish(evs: PinchEvent[]) {
    setEvents(evs);
    setDone(true);
    setTimeout(() => resultRef.current?.focus(), 0);
  }
  function pick(it: Item) {
    if (done || touched.has(it.id)) return;
    const now = performance.now() / 1000;
    if (t0.current === null) t0.current = now;
    const next = [...events, { t: Math.round((now - t0.current) * 100) / 100, id: it.id, r: it.kind === "whole" ? "lit" : "chipped", yaw: 0 } as PinchEvent];
    if (next.filter((e) => e.r === "lit").length === wholeTotal) finish(next);
    else setEvents(next);
  }
  function again() {
    setEvents([]);
    setDone(false);
    t0.current = null;
    setRound((r) => r + 1);
  }

  const r = done ? fieldResult(NEAR_FIELD, items, events, "finish") : null;
  const start = done ? searchStart(NEAR_FIELD, items, events) : null;
  const seconds = events.length ? events[events.length - 1].t : 0;
  const chippedLit = r ? r.fpChipLeft + r.fpChipRight : 0;

  return (
    <div id="try-round" className="grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <div className="rounded-[24px] bg-night p-3 shadow-[0_30px_60px_-30px_var(--shade)] md:p-4">
        <p id="try-rule" className="m-0 px-1 pb-2 text-[14.5px] text-night-muted">Light every whole lamp. Leave the chipped ones.</p>
        <svg viewBox="-33 -14 66 28" role="group" aria-labelledby="try-rule" className="block w-full rounded-2xl bg-[oklch(0.25_0.04_300)]">
          <line x1="0" y1="-13" x2="0" y2="13" stroke="var(--night-foreground)" strokeOpacity=".16" strokeWidth=".25" strokeDasharray="1 1" />
          {items.map((it) => {
            const on = lit.has(it.id);
            const label = it.kind === "whole" ? (on ? "Lit lamp" : "Whole lamp") : `Chipped lamp, gap on the ${it.chip === "L" ? "left" : "right"}`;
            return (
              <g
                key={it.id}
                role="button"
                tabIndex={done ? -1 : 0}
                aria-label={label}
                aria-pressed={it.kind === "whole" ? on : undefined}
                aria-disabled={done || undefined}
                className="diya-btn try-lamp"
                data-kind={it.kind}
                onClick={() => pick(it)}
                onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pick(it); } }}
              >
                <circle className="hit" cx={it.x} cy={it.u - 0.8} r="4.9" fill="transparent" />
                <TableItem it={{ ...it, scale: SCALE }} lit={on} />
                {it.kind === "chipped" && touched.has(it.id) && <text x={it.x} y={it.u + 5.6} textAnchor="middle" fontSize="1.9" fill="var(--night-muted)">chipped</text>}
              </g>
            );
          })}
          <text x="-31" y="13" fontSize="1.8" fill="var(--night-muted)">Left</text>
          <text x="31" y="13" fontSize="1.8" textAnchor="end" fill="var(--night-muted)">Right</text>
        </svg>
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-3">
          <p className="m-0 text-[14px] text-night-muted" aria-live="polite">{done ? "Round finished." : `${lit.size} of ${wholeTotal} whole lamps lit`}</p>
          {!done && events.length > 0 && <Button id="try-done" size="sm" variant="night" onClick={() => finish(events)}>I'm done</Button>}
          {done && <Button id="try-again" size="sm" variant="night" onClick={again}><RotateCcw />Try again</Button>}
        </div>
      </div>

      <div id="try-result" ref={resultRef} tabIndex={-1} aria-live="polite" className="rounded-[24px] border border-border bg-card p-5 outline-none md:p-6">
        {!r && (
          <>
            <h3 className="m-0 text-[21px] font-semibold">Your round, as a therapist would see it</h3>
            <p className="mt-2 mb-0 text-[16px] leading-relaxed text-muted-foreground">Light the lamps and the summary appears here: how many you found on each side, where your search sat, and where it began. It is worked out by the same code the glasses run.</p>
            <p className="mt-3 mb-0 text-[14.5px] text-muted-foreground">Nothing you do here is sent anywhere.</p>
          </>
        )}
        {r && (
          <>
            <h3 className="m-0 text-[21px] font-semibold">You lit {r.leftHits + r.rightHits} of {wholeTotal} whole lamps{seconds > 0 ? ` in ${Math.max(1, Math.round(seconds))} seconds` : ""}</h3>
            <dl className="mt-4 mb-0 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 text-[15.5px]">
              <dt className="text-muted-foreground">Left side</dt>
              <dd className="m-0"><SideBar hits={r.leftHits} total={r.leftTotal} tone="l" /></dd>
              <dt className="text-muted-foreground">Right side</dt>
              <dd className="m-0"><SideBar hits={r.rightHits} total={r.rightTotal} tone="r" /></dd>
              <dt className="text-muted-foreground">Where your search sat</dt>
              <dd className="m-0">
                <CocScale coc={r.coc} />
              </dd>
              <dt className="text-muted-foreground">Search began</dt>
              <dd className="m-0 font-medium">{start === null ? "No lamp lit" : THIRD_WORDS[thirdOf(start)]}</dd>
              <dt className="text-muted-foreground">Chipped lamps picked</dt>
              <dd className="m-0 font-medium">{chippedLit}</dd>
            </dl>
            <p className="mt-4 mb-0 text-[15px] leading-relaxed text-muted-foreground">
              This is the summary a therapist gets after a real session. People with left neglect may find fewer lamps on the left without knowing they missed any; their number would sit to the right of zero. Purna shows that as a practice trend, never as a diagnosis.
            </p>
            <p className="mt-3 mb-0 text-[15px]"><a id="try-full" href="/play">Play the full table, with the bell and the narrow view of the glasses</a></p>
          </>
        )}
      </div>
    </div>
  );
}

function SideBar({ hits, total, tone }: { hits: number; total: number; tone: "l" | "r" }) {
  return (
    <span className="flex items-center gap-3">
      <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <span className={tone === "l" ? "block h-full rounded-full bg-side-l" : "block h-full rounded-full bg-side-r"} style={{ width: `${total ? (hits / total) * 100 : 0}%` }} />
      </span>
      <span className="font-medium tabular-nums">{hits} of {total}</span>
    </span>
  );
}

/** Centre of Cancellation on its fixed scale: -1 is the far left, 0 the middle, +1 the far right. */
function CocScale({ coc }: { coc: number | null }) {
  if (coc === null) return <span className="font-medium">No lamp lit</span>;
  const words = Math.abs(coc) < 0.05 ? "in the middle" : coc < 0 ? "a little to the left" : "a little to the right";
  return (
    <span className="flex flex-col gap-1">
      <span className="font-medium tabular-nums">{coc > 0 ? "+" : ""}{coc.toFixed(2)}, {Math.abs(coc) >= 0.25 ? words.replace("a little ", "") : words}</span>
      <span className="relative block h-2.5 rounded-full bg-muted" aria-hidden="true">
        <span className="absolute top-[-3px] bottom-[-3px] left-1/2 w-px bg-foreground/40" />
        <span className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground" style={{ left: `${50 + Math.max(-1, Math.min(1, coc)) * 50}%` }} />
      </span>
      <span className="flex justify-between text-[12.5px] text-muted-foreground" aria-hidden="true"><span>Left</span><span>Centre of Cancellation</span><span>Right</span></span>
    </span>
  );
}
