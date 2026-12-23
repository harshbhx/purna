// Five ways of searching the same table, side by side, on one clock. They stand finished; press play, or move the slider, and
// all five start again together: a light follows each head, and the lamps come on as each one finds them.
import { Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { DATA, type Seen } from "./data";
import { inWords, NAMES } from "./names";
import { BELL, Searched } from "./searched";

const { items, players } = DATA.five, WHOLE = items.filter(([, , k]) => k === 0).length;
/** The longest search, and how much faster than life they're played back (the words above the tables say so too). */
const LAST = Math.ceil(Math.max(...players.map((p) => p.seconds)));
export const SPEED = 4;

/** A clock that runs from the first second to the last. `at` is null once everybody has finished. */
function useClock() {
  const [at, setAt] = useState<number | null>(null), [running, setRunning] = useState(false), now = useRef(0);
  useEffect(() => {
    if (!running) return;
    let id = 0, before = performance.now(), drawn = 0;
    const step = (t: number) => {
      now.current += ((t - before) / 1000) * SPEED;
      before = t;
      if (now.current >= LAST) { setAt(null); setRunning(false); return; }
      if (t - drawn > 60) { drawn = t; setAt(now.current); }         // often enough for the eye, and kind to a slow phone
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [running]);
  const press = useCallback(() => { if (!running && at === null) { now.current = 0; setAt(0); } setRunning((v) => !v); }, [running, at]);
  const move = useCallback((t: number) => { setRunning(false); now.current = t; setAt(t >= LAST ? null : t); }, []);
  return { at, running, press, move };
}

const foundBy = (s: Seen, at: number | null) => s.touched.filter(([t, , w]) => (w === 1 || w === 2) && (at === null || t <= at)).length;

export function Five({ words, labels }: { /** What gives each one away. */ words: ReactNode[]; /** The same pictures for someone who can't see them. */ labels: string[] }) {
  const { at, running, press, move } = useClock(), calm = useReducedMotion(), sec = at === null ? LAST : Math.floor(at), done = players.filter((s) => at === null || at >= s.seconds).length;
  return (
    <div className="rf">
      {players.map((s, i) => (
        <figure key={NAMES[i].id} className="m-0">
          <Searched items={items} seen={s} at={at} id={NAMES[i].id} label={labels[i]} still={calm} />
          <figcaption className="mt-5">
            <div className="flex items-baseline justify-between gap-5"><h3 className="display m-0 text-[27px] leading-[1.12] text-balance">{NAMES[i].title}</h3><p className="rf-count">{foundBy(s, at)} of {WHOLE}</p></div>
            <p className="m-0 mt-2 max-w-[40ch] text-[18px] leading-[1.5] text-muted-foreground">{words[i]}</p>
          </figcaption>
        </figure>
      ))}
      <div className="rf-side">
        {/* On a phone this is a slim bar that stays in reach while the tables go by. */}
        <div className="rf-clock">
          <p className="rf-time"><b className="display">{sec}</b> <span aria-hidden="true" className="rf-s">s</span><span className="rf-seconds">seconds</span></p>
          <p className="rf-say">{at === null ? "All five have finished." : done ? `${inWords(done)[0].toUpperCase()}${inWords(done).slice(1)} of five ${done === 1 ? "has" : "have"} finished.` : "Nobody has finished yet."}</p>
          <input type="range" min={0} max={LAST} step={0.5} value={at ?? LAST} onChange={(e) => move(Number(e.target.value))} aria-label="Seconds since they sat down" aria-valuetext={`${sec} seconds. Found by each: ${players.map((s) => foundBy(s, at)).join(", ")}`} className="rt-range" />
          <Button className="rf-play h-12" onClick={press}>{running ? <Pause /> : <Play />}<span>{running ? "Pause" : at === null ? "Play all five" : "Carry on"}</span></Button>
        </div>
        <Key />
      </div>
    </div>
  );
}

function Key() {
  const mark = (draw: ReactNode) => <svg viewBox="-3 -3 6 6" aria-hidden="true" className="size-[26px] shrink-0">{draw}</svg>;
  const rows: [ReactNode, string][] = [
    [mark(<g className="rt-n"><circle r="2.35" /><text y="1.15" textAnchor="middle">1</text></g>), "The first one found, and the last"],
    [mark(<path d={BELL} className="rt-bell" />), "Found only after the bell"],
    [mark(<circle r="2.4" className="rt-missed" />), "Whole, and never found"],
    [mark(<g className="rt-cross"><circle r="2.2" /><path d="M-.85,-.85L.85,.85M.85,-.85L-.85,.85" /></g>), "Broken, and touched"],
    [<span key="l" aria-hidden="true" className="block h-[18px] w-[26px] shrink-0 rounded-[5px] bg-linear-to-r from-[#12061d] to-[#6f4f9b]" />, "Paler where they faced longer"],
  ];
  return <ul className="rf-key">{rows.map(([draw, words]) => <li key={words}>{draw}{words}</li>)}</ul>;
}
