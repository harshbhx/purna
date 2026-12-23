// One table, two searches. First yours: the lamps light as you tap them, on the engine every round of Purna runs on. Then the
// same table, searched by a simulated player who misses the left. It's the quickest way to see what neglect does, what the
// bell is for, and what the family and the therapist get afterwards.
//
// Their search is their-search.json: one round by the simulated players the engine is tested with (tools/test/bench.ts). The
// test plays it again and compares, so what's shown here is always what the engine does.
import { useEffect, useMemo, useRef, useState } from "react";
import { Flower } from "@/components/brand/flower";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { flowerOf } from "@/lib/flower";
import { OBJECTS } from "@/lib/objects";
import { searchTime } from "@/lib/search-time";
import type { SessionJson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PurnaEngine } from "../../../../../Assets/Scripts/Core/PurnaEngine";
import { placeOf, SmallTable, VIEW, type Found, type Hint } from "./table";
import theirs from "./their-search.json";
import "./partners.css";

export const THEIRS = theirs as unknown as SessionJson;
const ITEMS = THEIRS.near.items, WHOLE = ITEMS.filter((i) => i.kind === "whole").length;
/** The lamp in the middle is lit from the start, so the table says by itself what a tap does. */
const GIVEN = ITEMS.find((i) => i.kind === "whole" && Math.abs(i.x) < 6)!.id;
/** A lamp's own space for a fingertip, in cm: they stand 11.6 cm apart or more, so none reaches into another's. */
const TAP = 11.4;

/** The sentence the family gets (lib/i18n foundWords, in English; the test compares the two). */
export const sentence = ({ near: n }: SessionJson) => (n.leftHits + n.rightHits === n.leftTotal + n.rightTotal ? "Found them all, on both sides." : `Found ${n.leftHits} of ${n.leftTotal} on the left and ${n.rightHits} of ${n.rightTotal} on the right.`);
/** And what it comes to, for whoever is watching. */
export const missed = ({ near: n }: SessionJson) => `They never found ${["one", "two", "three", "four"][n.leftTotal - n.leftHits - 1]}, all on the left.`;
const foundIn = (s: SessionJson | null, given?: number): Found[] => s?.near.events.filter((e) => e.r === "lit" && e.id !== given).map((e) => ({ id: e.id, cued: e.cued })) ?? [];

/** The replay, step by step: how much of the search has happened, the words that go with it, and how long it stays. The long
 *  waits are shortened, and every step stays long enough to be read. */
export interface Beat { shown: number; says?: string; hint?: Hint; ms: number }
export function beats(s: SessionJson): Beat[] {
  const { moments } = searchTime(s), wait = s.settings.hintDelayS, out: Beat[] = [];
  let finds = 0, bells = 0;
  moments.forEach((m, i) => {
    if (m.kind === "hint") out.push({ shown: finds, hint: "bell", says: ++bells === 1 ? "So a bell rings from the left." : "The bell again.", ms: bells === 1 ? 2700 : 1700 });
    else if (m.kind === "sweep") out.push({ shown: finds, hint: "light", says: "Then light, from the same side.", ms: 2000 });
    else if (m.kind === "found") {
      out.push({ shown: ++finds, says: m.cued ? "One more, after the bell." : finds === 1 ? "They start on the right." : undefined, ms: m.cued ? 2300 : 640 });
      if (!m.cued && moments[i + 1]?.kind === "hint") out.push({ shown: finds, says: `Then nothing, for ${wait} seconds.`, ms: 2200 });
    }
  });
  return out;
}

type Stage = "ready" | "yours" | "found" | "theirs" | "end";

export function TwoSearches() {
  const calm = useReducedMotion(), steps = useMemo(() => beats(THEIRS), []);
  const [stage, setStage] = useState<Stage>("ready"), [mine, setMine] = useState<SessionJson | null>(null), [at, setAt] = useState(0);
  const [says, setSays] = useState(""), [no, setNo] = useState<{ id: number; n: number } | null>(null), [hint, setHint] = useState<Hint>(null);
  const engine = useRef<PurnaEngine | null>(null), t0 = useRef(0), clock = useRef(0), words = useRef<HTMLHeadingElement>(null);
  const now = () => (performance.now() - t0.current) / 1000, stop = () => window.clearInterval(clock.current);
  const look = () => { if (engine.current) setMine(engine.current.report(new Date().toISOString(), "yours")); };
  useEffect(() => stop, []);

  /** Yours: the clock starts with the first tap, with one lamp lit already, and the engine says when a hint is due and when the round is over. */
  function begin(): PurnaEngine {
    const e = (engine.current = new PurnaEngine({ seed: THEIRS.settings.seed, preset: THEIRS.settings.preset }));
    t0.current = performance.now();
    e.start(0);
    e.pinch(0, GIVEN, 0);
    stop();
    clock.current = window.setInterval(() => {
      const f = e.tick(now(), 0);
      if (f.cue !== "none") { setHint(f.cue === "hint1" ? "bell" : "light"); setSays(f.cue === "hint1" ? "Stuck? This is when a bell rings." : "Then light comes, from the same side."); }
      if (e.phase === "replay") { stop(); setHint(null); look(); setSays(""); setStage("found"); }
    }, 100);
    setStage("yours");
    return e;
  }
  function pick(id: number) {
    const e = stage === "ready" ? begin() : engine.current, kind = e?.pinch(now(), id, 0);
    if (kind === "chipped") { setNo((x) => ({ id, n: (x?.n ?? 0) + 1 })); setSays("That one has a piece missing."); } else if (kind === "lit") { setSays(""); setHint(null); }
    look();
  }

  function watch() {
    stop();
    setHint(null);
    setSays("");
    if (stage === "yours") { engine.current = null; setMine(null); }
    setAt(calm ? steps.length : 0);
    setStage(calm ? "end" : "theirs");
    words.current?.focus({ preventScroll: true });
  }
  useEffect(() => {
    if (stage !== "theirs") return;
    if (at >= steps.length) { setStage("end"); return; }
    const id = window.setTimeout(() => setAt((n) => n + 1), steps[at].ms);
    return () => window.clearTimeout(id);
  }, [stage, at, steps]);
  function again() {
    stop();
    engine.current = null;
    setMine(null);
    setNo(null);
    setSays("");
    setStage("ready");
    words.current?.focus({ preventScroll: true });
  }
  // Their buttons are gone once the last lamp is lit, so the focus goes to the words above the table.
  useEffect(() => { if (stage === "found" && document.activeElement === document.body) words.current?.focus({ preventScroll: true }); }, [stage]);

  const playing = stage === "ready" || stage === "yours", replaying = stage === "theirs" || stage === "end", step = steps[Math.min(at, steps.length - 1)], done = stage === "end";
  const found = replaying ? foundIn(THEIRS).slice(0, done ? undefined : step.shown) : foundIn(mine, GIVEN), lit = new Set([...found.map((f) => f.id), ...(replaying ? [] : [GIVEN])]);
  const said = replaying ? steps.slice(0, at + 1).reverse().find((s) => s.says)?.says ?? "" : says;
  return (
    <div role="group" aria-labelledby="try-h">
      {/* Two lines and one line are kept for the words, so the table never moves under a finger. */}
      <h2 id="try-h" ref={words} tabIndex={-1} className="display m-0 flex min-h-[2.2em] items-end text-[clamp(27px,2.5vw,34px)] leading-[1.1] text-balance outline-none">
        {playing ? "Find the whole lamps. Leave the broken ones." : stage === "found" ? (mine && sentence(mine).replace("Found", "You found")) || "" : stage === "theirs" ? "A simulated player who misses the left." : missed(THEIRS)}
      </h2>
      <p aria-live="polite" className="m-0 mt-1.5 min-h-[1.55em] text-[18px] text-muted-foreground max-[374px]:min-h-[3.1em]">
        {playing ? said || "One is lit. Tap the other seven." : stage === "found" ? "Now see how it goes for someone else." : stage === "theirs" ? said : "Those are the ones in dashed rings."}
      </p>
      <div className="relative mt-4" data-stage={stage}>
        <SmallTable items={ITEMS} found={found} given={replaying ? undefined : GIVEN} hint={replaying ? (stage === "theirs" && step.hint) || null : hint} over={done || (stage === "found" && lit.size < WHOLE)} no={no}
          label={`A table seen from above, with ${WHOLE} whole lamps and ${ITEMS.length - WHOLE} broken ones. ${found.length ? `Found so far: ${found.length}.` : ""}`} />
        {playing && ITEMS.map((it) => (
          <button key={it.id} type="button" onClick={() => pick(it.id)} aria-pressed={it.kind === "whole" ? lit.has(it.id) : undefined}
            aria-label={`${it.kind === "whole" ? (lit.has(it.id) ? OBJECTS.lamps.done : "Whole lamp") : OBJECTS.lamps.flawedLabel(it.chip)}, ${it.x < 0 ? "left" : "right"} side of the table`}
            style={{ ...placeOf(it), width: `${(TAP / VIEW.w) * 100}%` }} className="absolute aspect-square -translate-1/2 cursor-pointer touch-manipulation rounded-full border-0 bg-transparent p-0 outline-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-white" />
        ))}
      </div>
      <div className="mt-5 min-h-[62px]">
        {playing && <Button variant="outline" size="lg" className="max-sm:px-5" onClick={watch}>Watch someone who misses the left</Button>}
        {stage === "found" && <Button size="lg" className="max-sm:px-5" onClick={watch}>Watch someone who misses the left</Button>}
        {stage === "theirs" && <Button variant="outline" size="lg" onClick={() => setAt(steps.length)}>Show the end</Button>}
        {done && (
          <>
            <div className={cn("grid gap-x-8 gap-y-5", mine && "sm:grid-cols-2")}>
              {mine && <Got who="You" s={mine} />}
              <Got who="A simulated player who misses the left" s={THEIRS} />
            </div>
            <p className="m-0 mt-6 max-w-[54ch] text-[18px]">After every round, <a href="/family#example">the family</a> gets a flower and a sentence like these, and <a href="/doctor#demo">the therapist</a> gets the whole search.</p>
            <Button variant="outline" size="lg" className="mt-5" onClick={again}>{mine ? "Start again" : "Now you try"}</Button>
          </>
        )}
      </div>
    </div>
  );
}

/** What a round leaves behind: its flower, and its one sentence. */
function Got({ who, s }: { who: string; s: SessionJson }) {
  return (
    <div className="flex items-center gap-4">
      <div className="size-[92px] shrink-0"><Flower petals={flowerOf(s)} ground="page" blooms /></div>
      <p className="m-0 text-[18px] leading-snug"><b className="block font-semibold">{who}</b><span className="mt-1 block text-muted-foreground">{sentence(s)}</span></p>
    </div>
  );
}
