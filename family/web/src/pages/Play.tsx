// /play: a round in the browser, on the same engine the Lens runs (Assets/Scripts/Core). One thing on the screen at a
// time: a real table and a Start button; the first time, two lamps to learn the rule; the round; how it felt; then the
// same table from above, with your search drawn on it. Everything a therapist may want to change is in Settings, and
// nothing leaves the browser unless you press Save. With a family page on this device, the round a therapist chose there
// comes first, and the level goes on from the rounds saved there.
import { Bell, ChevronLeft, ChevronRight, Eye, Pause, Play as PlayIcon, RotateCcw, SlidersHorizontal, Stethoscope, Undo2, Volume2 } from "lucide-react";
import { Suspense, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Face } from "@/components/purna/play/face";
import { SaveCard } from "@/components/purna/play/save-card";
import { SettingsSheet } from "@/components/purna/play/settings-sheet";
import { Logo } from "@/components/purna/logo";
import { Replay } from "@/components/purna/replay";
import { VIEW_CM } from "@/components/purna/table/camera";
import { Drawing } from "@/components/purna/table/drawing";
import { Lines, type LinesKeys } from "@/components/purna/table/lines";
import { canDraw, LiveTable, searchLabel, useSearch } from "@/components/purna/table/search-on-table";
import { SearchPath } from "@/components/purna/table/search-path";
import type { Overhead } from "@/components/purna/table/table-view";
import { useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { api, getKey } from "@/lib/api";
import { measuresIn, presetName, STRINGS } from "@/lib/i18n";
import { OBJECTS, sideWord } from "@/lib/objects";
import { keepSettings, nextRound, readSettings, stepAfter, withPlan, type PlaySettings } from "@/lib/play-settings";
import { PLAY } from "@/lib/play-text";
import { bisectWords, measures, readPlayed, savePlayed } from "@/lib/session";
import type { Me, Plan, SessionJson } from "@/lib/types";
import { useSounds } from "@/lib/use-sounds";
import { cn } from "@/lib/utils";
import type { BisectLine } from "../../../../Assets/Scripts/Core/Bisect";
import { makeSessionId, PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, DWELL_S, type Comfort, type Item, type Side } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { scoreSoundCheck, soundCheckPlan, type SoundAnswer, type SoundCheckResult } from "../../../../Assets/Scripts/Core/SoundCheck";

/** From the eyes to the middle of the table, cm (docs/02-DESIGN.md §2), and how far along it you can look. */
const DIST = 65, REACH = 20;
/** Practice in this browser tab so far (seconds), to know when a rest is due. */
export const ACTIVE_KEY = "purna.activeS";
/** The turn of the head for a view centred at x cm on the table, in degrees (left is positive). */
export const yawFor = (cx: number) => (Math.atan2(-cx, DIST) * 180) / Math.PI + 0; // + 0 turns -0 into 0

type Stage = "intro" | "check" | "practice" | "task" | "feel" | "result";
type Cue = "none" | "hint1" | "hint2" | "centre";

const readActive = () => { try { return Number(sessionStorage.getItem(ACTIVE_KEY)) || 0; } catch { return 0; } };

/** Challenge starts with drifting lamps, which are made for glasses: on a screen its round goes straight to the table. */
const pastDrift = (e: PurnaEngine, t: number, phase: string) => (phase === "drift" ? e.finish(t).phase : phase);
/** The round as it's kept: marked as played on a screen (lib/session playedOn), without a warm-up that was never shown. */
function recordOf(e: PurnaEngine, startedAt: string, id: string): SessionJson {
  const r = e.report(startedAt, id) as SessionJson, s = { ...r, lensVersion: r.lensVersion + "-web" };
  return s.settings.drift ? { ...s, drift: null, settings: { ...s.settings, drift: false } } : s;
}

const item = (id: number, x: number, u: number, chip: Side | null = null, sizeCm = 6): Item => ({ id, space: "near", x, u, kind: chip ? "chipped" : "whole", chip, side: x < 0 ? "L" : "R", sizeCm });
/** What's on the table before a round, clear of the words: to their right on a wide screen, below them on a tall one. */
const SHOW = {
  wide: [item(1, 8, -11), item(2, 17.5, -8), item(3, 12.5, 0), item(4, 5.5, 6, "L"), item(5, 15.5, 11), item(6, 1, -4)],
  tall: [item(1, 9.5, 21), item(2, -9.5, 23), item(3, 1, 27.5), item(4, -10, 33, "L"), item(5, 9.5, 34), item(6, 0, 38)],
};
const SHOW_LIT = new Set([1, 2, 3, 5]);
const NONE: ReadonlySet<number> = new Set();

export function Play() {
  const { t: site, lang } = useSite();
  const t = PLAY[lang];
  const calm = useReducedMotion();
  const [kept, setKept] = useState(readSettings);               // this device's own settings
  const [page, setPage] = useState<Me | null>(null);            // the family page on this device, if there is one
  const [chosen, setChosen] = useState<{ plan: Plan; used: boolean } | null>(null);  // the round their therapist chose
  const [sheet, setSheet] = useState(false);
  const [live, setLive] = useState(canDraw);                     // this device can draw the live table
  const [stage, setStage] = useState<Stage>("intro");
  const [tall] = useState(() => window.innerHeight > window.innerWidth);
  const [items, setItems] = useState<Item[]>(tall ? SHOW.tall : SHOW.wide);
  const [lit, setLit] = useState<ReadonlySet<number>>(SHOW_LIT);
  const [cx, setCx] = useState(0);
  const [phase, setPhase] = useState("setup");
  const [beam, setBeam] = useState(0);
  const [cue, setCue] = useState<Cue>("none");
  const [says, setSays] = useState("");                          // the one line of words over the table
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);                       // the round has ended; the last flame is still catching
  const [sel, setSel] = useState<number | null>(null);
  const [held, setHeld] = useState<{ id: number; p: number } | null>(null);
  const [rocked, setRocked] = useState<{ id: number; n: number } | null>(null);
  const [lines, setLines] = useState<BisectLine[]>([]);
  const [undone, setUndone] = useState<number | null>(null);
  const [check, setCheck] = useState<{ order: Side[]; answers: SoundAnswer[]; back: Stage } | null>(null);
  const [checked, setChecked] = useState<SoundCheckResult | null>(null);
  const [session, setSession] = useState<SessionJson | null>(null);
  const [comfort, setComfort] = useState<Comfort | null>(null);
  const [place, setPlace] = useState<Overhead | null>(null);
  const engine = useRef<PurnaEngine | null>(null);
  const t0 = useRef(0), cxRef = useRef(0), started = useRef(""), touchedAt = useRef(0), timers = useRef<number[]>([]);
  // True from the moment a round ends (or the rule is learnt) until the next table is set. A ref, because the next frame can
  // come before the page has redrawn, and a round must end once.
  const settled = useRef(false);
  const hover = useRef<{ id: number; since: number } | null>(null);
  const table = useRef<HTMLDivElement>(null), linesKeys = useRef<LinesKeys | null>(null);
  const { unlock, play } = useSounds();
  const now = () => (performance.now() - t0.current) / 1000;
  const later = (ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)); };
  // Before a round, the settings it will have; during and after one, the settings it has.
  const before = stage === "intro" || stage === "practice" || stage === "check";
  const set = withPlan(kept, chosen && chosen.used !== before ? chosen.plan : null);
  const waiting = chosen && !chosen.used ? chosen.plan : null;
  const drawing = !live || set.view === "drawing", playing = stage === "practice" || stage === "task";
  const ob = OBJECTS[set.theme], lamps = set.theme === "lamps";

  const change = (patch: Partial<PlaySettings>) => setKept((s) => {
    // A new object means a new rule to learn: whole and broken look different on it.
    const n = { ...s, ...patch, ...(patch.theme && patch.theme !== s.theme ? { practice: true } : {}) };
    keepSettings(n);
    return n;
  });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => {
    const auth = getKey();
    if (auth) api<Me>("/me", { auth }).then((me) => { setPage(me); if (me.plan) setChosen({ plan: me.plan, used: false }); }, () => { /* offline, or the page is gone: the usual round */ });
  }, []);

  /** Rings the bell from a side. Large and clear rings louder; strong Feel neglect dulls the side it's about, as neglect can. */
  const ring = (from: Side | null) => play("bell", from === null ? 0 : from === "R" ? 1 : -1, BELL_GAIN[set.bellVolume] * (set.large ? 1.7 : 1) * (set.neglect === "strong" && from === set.side ? 0.4 : 1));
  const turnTo = (x: number) => { cxRef.current = Math.max(-REACH, Math.min(REACH, x)); setCx(cxRef.current); };
  const turn = (dx: number) => { touchedAt.current = now(); turnTo(cxRef.current + dx); };

  function clear(next: Item[], stage: Stage) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    settled.current = false;
    setItems(next);
    setLit(NONE);
    setSel(null);
    setHeld(null);
    setRocked(null);
    setCue("none");
    setPaused(false);
    setOver(false);
    setPlace(null);
    hover.current = null;
    turnTo(0);
    setStage(stage);
  }

  function begin() {
    void unlock();
    window.scrollTo(0, 0);
    setSheet(false);
    if (!set.practice) { startRound(); return; }
    t0.current = performance.now();
    engine.current = null;
    const first = Math.random() < 0.5 ? 1 : -1;
    clear([item(1, -7.5 * first, 3, null, 8), item(2, 7.5 * first, 3, set.side, 8)], "practice");
    setSays(t.ask);
  }

  function startRound() {
    change({ practice: false });
    const use = withPlan(kept, waiting);                         // the therapist's choice is for one round
    setChosen(waiting && { plan: waiting, used: true });
    const e = new PurnaEngine({
      seed: Math.floor(Math.random() * 1e6), ...(waiting ? { preset: waiting.preset, hintDelayS: waiting.hintDelayS } : nextRound(use.level, readPlayed(), page?.sessions)),
      drift: false, far: false, side: use.side, theme: use.theme, bisect: use.bisect, large: use.large, input: use.dwell ? "dwell" : "pinch", priorActiveS: readActive(),
      cueMode: use.cueMode, adaptiveDelay: use.adaptive, alertTone: use.alertTone, bellVolume: use.bellVolume, hand: use.hand, feedback: use.simple ? "simple" : "replay",
    });
    if (checked) e.setSoundCheck(checked);
    engine.current = e;
    t0.current = performance.now();
    started.current = new Date().toISOString();
    touchedAt.current = 0;
    setSession(null);
    setComfort(null);
    setLines(e.bisectLines());
    setPhase(pastDrift(e, 0, e.start(0).phase));
    clear(e.items("near"), "task");
    setSays(lamps ? t.first : t.firstOther);
    later(7000, () => setSays((s) => (s === t.first || s === t.firstOther ? "" : s)));
  }

  function endRound() {
    const e = engine.current;
    if (!e || settled.current) return;
    settled.current = true;
    const s = recordOf(e, started.current, makeSessionId(Date.now(), Math.random()));
    try { sessionStorage.setItem(ACTIVE_KEY, String(Math.round(readActive() + e.activeSeconds(now())))); } catch { /* fine */ }
    savePlayed(s, false);
    setSession(s);
    setPaused(false);
    setCue("none");
    setSays("");
    setOver(true);
    // Everything found: a moment to see the last lamp catch before the question.
    later(s.near.leftHits + s.near.rightHits === s.near.leftTotal + s.near.rightTotal ? 1400 : 200, () => setStage("feel"));
  }

  function pick(it: Item) {
    if (paused || settled.current) return;
    touchedAt.current = now();
    setSel(null);
    const pan = it.x / 35;
    if (stage === "practice") {
      if (it.kind === "chipped") { play("tick", pan); setRocked((r) => ({ id: it.id, n: (r?.n ?? 0) + 1 })); setSays(t.no); return; }
      settled.current = true;
      play("light", pan);
      setLit(new Set([it.id]));
      setSays(t.yes);
      later(1900, () => startRoundNow.current());
      return;
    }
    const e = engine.current;
    if (!e || stage !== "task") return;
    const kind = e.pinch(now(), it.id, yawFor(cxRef.current));
    setSays((s) => (s === t.first || s === t.firstOther ? "" : s));
    if (kind === "lit") { play("light", pan); setLit(new Set(e.litIds("near"))); }
    else if (kind === "chipped") { play("tick", pan); setRocked((r) => ({ id: it.id, n: (r?.n ?? 0) + 1 })); }
  }

  // The frame loop: tells the engine the time and where you're looking, and passes on its hints.
  const loop = useRef<(t: number, dt: number) => void>(() => {}), startRoundNow = useRef(startRound);
  startRoundNow.current = startRound;
  loop.current = (t1, dt) => {
    const h = hover.current;
    if (h && set.dwell && !paused && !settled.current) {                      // look to light: hold the view on a lamp
      const p = Math.min(1, (t1 - h.since) / DWELL_S), it = items.find((i) => i.id === h.id);
      setHeld(p > 0 && p < 1 ? { id: h.id, p } : null);
      if (p >= 1 && it) { hover.current = { id: h.id, since: Infinity }; pick(it); }
    }
    const e = engine.current;
    if (stage !== "task" || !e || settled.current) return;
    const f = e.tick(t1, yawFor(cxRef.current));
    setBeam(f.beamLevel);
    setPhase(pastDrift(e, t1, f.phase));
    // Feel neglect: attention slides back to the easy side whenever you stop actively turning.
    if (set.neglect !== "off" && !f.paused && f.phase === "near" && t1 - touchedAt.current > 1.2) turnTo(cxRef.current + (set.neglect === "strong" ? 3 : 1.5) * dt * (set.side === "R" ? -1 : 1));
    if (f.cue !== "none") {
      const from: Side = f.cueSide === "R" ? "R" : "L", centre = f.cue === "hint1" && !!f.cueCentre, bell = f.cue === "hint1" ? f.cueSound || centre : !f.cueLight;
      if (bell) ring(centre ? null : from);
      setCue(centre ? "centre" : f.cue);
      setSays(centre ? t.bellAhead : bell ? t.bell(from) : t.light(from));
      later(f.cue === "hint2" ? 3000 : 1400, () => setCue("none"));
      later(4200, () => setSays((s) => (s === t.bellAhead || s === t.bell(from) || s === t.light(from) ? "" : s)));
    }
    if (e.phase === "replay" || e.phase === "report") endRound();
  };
  useEffect(() => {
    if (!playing) return;
    let raf = 0, last = now();
    const step = () => {
      const t1 = now(), dt = Math.max(0, Math.min(0.1, t1 - last));
      last = t1;
      loop.current(t1, dt);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // The screen stays awake during a round: someone looking for the last lamp may not touch it for a while.
  useEffect(() => {
    if (!playing || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    navigator.wakeLock.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }, () => {});
    return () => { gone = true; void lock?.release(); };
  }, [playing]);

  useEffect(() => {
    if (playing) table.current?.focus({ preventScroll: true });
    else if (stage !== "intro") document.getElementById(`${stage}-h`)?.focus({ preventScroll: true });
  }, [stage, playing]);

  function togglePause() {
    const e = engine.current;
    if (!e || stage !== "task" || over) return;
    const f = paused ? e.resume(now()) : e.pause(now());
    setPaused(f.paused);
    setCue("none");
    if (!f.paused) table.current?.focus();
  }
  useEffect(() => { if (paused) document.getElementById("play-resume")?.focus(); }, [paused]);

  // Line halving, when the therapist asked for it.
  function mark(index: number, x: number) {
    const e = engine.current;
    if (!e || paused) return;
    if (e.mark(now(), index, x) === "marked") play("tick", x / 35);
    setUndone(null);
    setLines(e.bisectLines());
  }
  function undoMark() {
    const e = engine.current;
    if (!e || paused) return;
    setUndone(lines[e.undoMark(now())]?.mark ?? null);
    setLines(e.bisectLines());
  }

  function onKey(ev: KeyboardEvent<HTMLDivElement>) {
    if (!playing || ev.target !== ev.currentTarget) return;
    const k = ev.key, done = () => ev.preventDefault();
    if (k === "p" || k === "P" || k === "Escape") { togglePause(); done(); return; }
    if (paused || over) return;
    if (stage === "task" && phase === "bisect") {
      if (k === "Backspace" || k === "z" || k === "Z") { undoMark(); done(); } else if (linesKeys.current?.key(ev)) done();
      return;
    }
    if (k === "ArrowLeft" || k === "ArrowRight") { turn(k === "ArrowLeft" ? -4 : 4); done(); return; }
    if (!["ArrowUp", "ArrowDown", "Enter", " "].includes(k)) return;
    done();
    // Up and Down pick one of the lamps in view (a ring shows which); Enter lights it.
    const seen = items.filter((it) => Math.abs(it.x - cxRef.current) < VIEW_CM / 2 - 1).sort((a, b) => a.x - b.x || a.u - b.u);
    if (!seen.length) return;
    const i = seen.findIndex((it) => it.id === sel);
    if (k === "ArrowUp" || k === "ArrowDown") { setSel(seen[i < 0 ? 0 : (i + (k === "ArrowDown" ? 1 : -1) + seen.length) % seen.length].id); return; }
    const it = i >= 0 ? seen[i] : seen.slice().sort((a, b) => Math.abs(a.x - cxRef.current) - Math.abs(b.x - cxRef.current))[0];
    pick(it);
    setSel(it.id);
  }
  const onHover = (id: number | null) => {
    if (id === null) { hover.current = null; setHeld(null); } else if (hover.current?.id !== id) hover.current = { id, since: now() };
  };

  function felt(c: Comfort) {
    const e = engine.current;
    if (!e || !session) return;
    e.setComfort(c);
    const s = recordOf(e, started.current, session.sessionId);
    savePlayed(s, true);
    setSession(s);
    setComfort(c);
    if (c !== "dizzy") setStage("result");
  }

  // The sound check: six bells, three from each side in a random order. Say where each one came from.
  const ringCheck = (order: Side[], i: number) => { if (i < order.length) ring(order[i]); };
  function startCheck() {
    void unlock().then(() => {
      const order = soundCheckPlan(Math.floor(Math.random() * 1e6));
      setSheet(false);
      setChecked(null);
      setCheck({ order, answers: [], back: stage });
      setStage("check");
      later(700, () => ringCheck(order, 0));
    });
  }
  function heard(a: SoundAnswer) {
    if (!check) return;
    const answers = [...check.answers, a];
    if (answers.length < check.order.length) { setCheck({ ...check, answers }); later(700, () => ringCheck(check.order, answers.length)); return; }
    const r = scoreSoundCheck(check.order, answers, set.side);
    setChecked(r);
    change({ cueMode: r.suggested });
    leaveCheck();
  }
  function leaveCheck() {
    setStage(check?.back ?? "intro");
    setCheck(null);
    setSheet(true);
    later(60, () => document.getElementById("check-result")?.focus());
  }

  // The result: your search, played back lamp by lamp on the same table.
  const search = useSearch(session, stage === "result" && !!place, calm || comfort === "dizzy");
  const near = session?.near, found = near ? near.leftHits + near.rightHits : 0, whole = near ? near.leftTotal + near.rightTotal : 0;
  const simple = session?.settings.feedback === "simple";
  const step = stage === "result" && !waiting ? stepAfter(kept.level, readPlayed(), page?.sessions) : null;
  const restDue = !!session && readActive() >= 600;
  const seenCue = set.cueMode === "sound" || cue === "centre" ? "none" : cue;
  const lineAt = lines.findIndex((l) => l.mark === null), halving = stage === "task" && phase === "bisect";
  const words = halving ? (lineAt < 0 ? "All marked. Tap a line to move its mark." : `Line ${lineAt + 1} of ${lines.length}. Tap its middle.`) : says;
  const asking = stage === "feel" || stage === "check";
  const dim = asking || paused ? 0.55 : 1;
  const mirrored = set.side === "R";                             // Pause sits on the side that's easier to notice

  const picture = halving ? (
    <div className="absolute inset-0 flex p-3 pt-28 pb-28 sm:p-10 sm:pt-28 sm:pb-24"><Lines lines={lines} side={set.side} neglect={set.neglect} large={set.large} onMark={mark} undone={undone} keys={linesKeys} /></div>
  ) : drawing ? (
    stage === "result" && session ? (simple ? null : <div id="play-replay" className="absolute inset-0 flex bg-card p-3 sm:p-5"><Replay session={session} replayKey={search.again} className="m-auto max-h-full" /></div>)
      : playing || asking ? (
        <div className={cn("absolute inset-0 flex p-2 pt-28 pb-28 transition-opacity sm:p-10 sm:pt-28 sm:pb-24", (asking || paused) && "opacity-20")}>
          <Drawing t={t} items={items} lit={lit} theme={set.theme} side={set.side} large={set.large} neglect={set.neglect} cx={cx} cue={seenCue} beam={beam} held={held?.id ?? null} dwell={held?.p ?? 0} onPick={pick} onHover={set.dwell ? onHover : undefined} />
        </div>
      ) : <picture><source srcSet="/media/how/lamps.avif" type="image/avif" /><img src="/media/how/lamps.webp" alt="" className="absolute inset-0 size-full object-cover opacity-70" /></picture>
  ) : (
    <Suspense fallback={null}>
      <LiveTable
        items={items} lit={stage === "result" ? search.lit : lit} theme={set.theme} side={set.side} large={set.large && stage !== "intro"} neglect={playing ? set.neglect : "off"}
        cx={cx} cue={seenCue} beam={stage === "task" ? beam : 0} selected={playing && !paused && !over ? held?.id ?? sel : null} dwell={held?.p ?? 0} rocked={rocked} above={stage === "result"} dim={dim}
        onPick={playing ? pick : undefined} onTurn={playing ? turn : undefined} onHover={playing && set.dwell ? onHover : undefined}
        onOverhead={stage === "result" ? setPlace : undefined} onFail={() => setLive(false)}
      >
        {stage === "result" && place && session && !simple && (
          <div id="play-replay">
            <SearchPath place={place} order={search.order} shown={search.shown} items={items} label={searchLabel(session, lang)} />
          </div>
        )}
      </LiveTable>
    </Suspense>
  );

  return (
    <div lang={lang} data-stage={stage} className={cn("band-night relative flex min-h-dvh flex-col", stage !== "intro" && stage !== "result" && "h-dvh overflow-hidden")}>
      <a href="#main" className="sr-only z-[60] rounded-xl bg-card px-4 py-3 font-semibold text-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{site.nav.skip}</a>
      {(stage === "intro" || stage === "result") && (
        <header className="absolute inset-x-0 top-0 z-30">
          <div className="wrap flex h-[68px] items-center justify-between gap-4 md:h-[84px]">
            <a href="/" aria-label={site.nav.home} className="rounded-lg no-underline"><Logo tone="light" /></a>
            <Button id="play-settings" variant="night" onClick={() => setSheet(true)}><SlidersHorizontal />{t.settings}</Button>
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} className={cn("relative flex-1 outline-none", stage === "result" && "play-result wrap pt-[92px] pb-16 md:pt-[116px]")}>
        <div className={stage === "result" ? cn("play-pic", simple && "hidden") : "absolute inset-0"}>
          <div
            id="play-table" ref={table} onKeyDown={onKey}
            {...(playing ? { tabIndex: 0, role: "application", "aria-label": t.table } : { tabIndex: -1 })}
            data-view={drawing ? "drawing" : "table"} data-phase={phase} data-side={set.side} data-theme={set.theme} data-neglect={set.neglect} data-large={set.large ? "on" : "off"}
            data-paused={paused ? "true" : "false"} data-lit={lit.size} data-yaw={Math.round(yawFor(cx))} data-items={items.length}
            className={cn("overflow-hidden outline-none", stage === "result" ? "relative -mx-5 aspect-[41/29] sm:mx-0 sm:rounded-3xl" : "absolute inset-0 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring")}
          >
            {picture}
          </div>
          {stage === "result" && !drawing && (
            <div className="mt-3.5 flex items-center justify-between gap-x-6 gap-y-2 max-sm:flex-wrap">
              <p className="m-0 text-[16px] text-night-muted">{t.seeLine}{found < whole && <> {t.seeMissed}</>}</p>
              <Button id="play-back" variant="night" onClick={search.replay}><PlayIcon />{t.replay}</Button>
            </div>
          )}
        </div>

        {stage === "intro" && (
          <div className="relative landscape:min-h-dvh">
            <div className="play-shade absolute inset-0" aria-hidden="true" />
            <div id="play-intro" className="wrap relative flex flex-col justify-start pt-[92px] pb-[120px] landscape:min-h-dvh landscape:justify-center landscape:pt-24 landscape:pb-10">
              <div className="flex max-w-[33rem] flex-col items-start landscape:max-w-[min(33rem,54vw)] [&_p]:text-pretty">
                <h1 className="display m-0 text-[clamp(42px,6.2vw,78px)] leading-[1.02] landscape:text-[clamp(34px,min(5.4vw,12vh),78px)]">{lamps ? t.h : t.hOther}</h1>
                <p className="m-0 mt-4 text-[clamp(18px,1.6vw,21px)] leading-normal">{lamps ? t.lede : t.ledeOther}</p>
                <Button id="play-start" size="xl" variant="flame" className="mt-7 min-w-44" onClick={begin}>{t.start}</Button>
                {waiting && (
                  <p id="play-chosen" className="m-0 mt-5 text-[17px] leading-normal">
                    {t.chosen(presetName(waiting.preset, lang), waiting.hintDelayS)}{" "}
                    <button id="play-usual" type="button" className="cursor-pointer rounded-sm border-0 bg-transparent p-0 text-link underline underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => { setChosen(null); document.getElementById("play-start")?.focus(); }}>{t.usual}</button>
                  </p>
                )}
                {set.cueMode !== "light" && <p className="m-0 mt-7 flex gap-2.5 text-[16px] leading-normal text-night-muted"><Volume2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />{t.sound(set.side)}</p>}
                <p className="m-0 mt-2.5 text-[16px] leading-normal text-night-muted">{t.care} <a href="/docs#safety">{t.careLink}</a></p>
              </div>
            </div>
          </div>
        )}

        {playing && (
          <>
            <h1 className="sr-only">{lamps ? t.h : t.hOther}</h1>
            <p id="play-says" aria-live="assertive" className={cn("pointer-events-none absolute inset-x-4 top-[78px] z-10 m-0 flex justify-center text-center sm:top-5", !words && "opacity-0")}>
              {words && <span className="flex max-w-[34rem] items-center gap-2.5 rounded-2xl bg-[rgb(13_9_7/0.82)] px-5 py-3 text-[clamp(19px,2vw,24px)] leading-snug font-semibold text-balance sm:mx-36">{cue !== "none" && <Bell className="size-5 shrink-0 text-flame" aria-hidden="true" />}{words}</span>}
            </p>
            {!paused && !over && (
              <>
                <div className={cn("absolute top-4 z-20 flex gap-2 sm:top-5", mirrored ? "left-4 sm:left-5" : "right-4 sm:right-5")}>
                  {stage === "practice" ? !lit.size && <Button id="play-skip" variant="night" size="lg" className="bg-black/50" onClick={startRound}>{t.skip}</Button>
                    : <Button id="play-pause" variant="night" size="lg" className="bg-black/50" aria-keyshortcuts="P" onClick={togglePause}><Pause className="!size-5" />{t.pause}</Button>}
                </div>
                {halving ? (
                  <div lang="en" className="absolute inset-x-4 bottom-5 z-20 flex justify-center gap-2">
                    {lines.some((l) => l.mark !== null) && <Button id="bisect-undo" variant="night" size="lg" aria-keyshortcuts="Backspace" onClick={undoMark}><Undo2 />Undo last mark</Button>}
                    <Button id="bisect-skip" variant="night" size="lg" onClick={() => engine.current?.finish(now())}>Skip to the table</Button>
                  </div>
                ) : stage === "task" && (["L", "R"] as Side[]).map((s) => {
                  const end = s === "L" ? cx <= -REACH + 0.01 : cx >= REACH - 0.01;
                  return (
                    <button key={s} id={`look-${s === "L" ? "left" : "right"}`} type="button" aria-label={s === "L" ? t.lookL : t.lookR} aria-disabled={end} onClick={() => turn(s === "L" ? -7 : 7)}
                      className={cn("absolute bottom-5 z-20 grid h-[68px] w-[76px] place-items-center rounded-2xl border border-white/40 bg-black/50 text-night-foreground transition-opacity outline-none hover:bg-black/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring", s === "L" ? "left-4 sm:left-5" : "right-4 sm:right-5", end && "opacity-35")}>
                      {s === "L" ? <ChevronLeft className="size-9" aria-hidden="true" /> : <ChevronRight className="size-9" aria-hidden="true" />}
                    </button>
                  );
                })}
              </>
            )}
            {paused && (
              <Over id="paused" role="dialog" labelled="paused-h" onKeyDown={(e) => { if (["p", "P", "Escape"].includes(e.key)) { e.preventDefault(); togglePause(); } }}>
                <h2 id="paused-h" className="display m-0 text-[clamp(34px,5vw,52px)] leading-tight">{t.paused}</h2>
                <p className="m-0 text-[19px] text-night-muted">{t.pausedB}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-3">
                  <Button id="play-resume" size="xl" variant="flame" onClick={togglePause}><PlayIcon className="!size-5" />{t.on}</Button>
                  <Button id="play-finish" size="xl" variant="night" onClick={() => { engine.current?.finish(now()); endRound(); }}>{t.finish}</Button>
                </div>
              </Over>
            )}
          </>
        )}

        {stage === "feel" && (comfort === "dizzy" ? (
          <Over>
            <Alert id="dizzy-advice" variant="danger" className="max-w-[40rem] p-6 text-left text-[19px]">{t.dizzyB}</Alert>
            <Button id="play-see" size="lg" variant="night" onClick={() => setStage("result")}>{t.see}</Button>
          </Over>
        ) : (
          <Over id="comfort-card">
            <h2 id="feel-h" tabIndex={-1} className="display m-0 text-[clamp(32px,4.6vw,50px)] leading-tight text-balance outline-none">{t.feelH}</h2>
            <div role="group" aria-labelledby="feel-h" className="mt-3 flex w-full max-w-[44rem] flex-col gap-3 sm:flex-row">
              {(["fine", "tired", "dizzy"] as Comfort[]).map((c) => (
                <Button key={c} id={`comfort-${c}`} variant="night" className="h-auto min-h-[84px] flex-1 gap-4 rounded-2xl bg-black/45 px-5 text-[22px] whitespace-normal sm:min-h-[150px] sm:flex-col sm:gap-3 [&_svg]:size-11 sm:[&_svg]:size-14" onClick={() => felt(c)}>
                  <Face feel={c} />{t[c]}
                </Button>
              ))}
            </div>
          </Over>
        ))}

        {stage === "check" && check && (
          <Over id="sound-check" lang="en">
            <h2 id="check-h" tabIndex={-1} className="display m-0 text-[clamp(28px,4vw,42px)] leading-tight outline-none">Sound check: bell {check.answers.length + 1} of {check.order.length}</h2>
            <p className="m-0 max-w-[36rem] text-[18px] text-night-muted">Where did the bell come from? Say what you heard, not what you expect. This helps choose the hint; it isn't a hearing test.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3" role="group" aria-label="Where did the bell come from?">
              <Button id="check-left" size="xl" variant="night" className="bg-black/45" onClick={() => heard("L")}>Left</Button>
              <Button id="check-none" size="xl" variant="night" className="bg-black/45" onClick={() => heard(null)}>Didn't hear it</Button>
              <Button id="check-right" size="xl" variant="night" className="bg-black/45" onClick={() => heard("R")}>Right</Button>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="ghost" onClick={() => ringCheck(check.order, check.answers.length)}><Bell />Ring it again</Button>
              <Button variant="ghost" onClick={leaveCheck}>Cancel</Button>
            </div>
          </Over>
        )}

        {stage === "result" && session && near && (
          <>
            <div className="play-head flex flex-col gap-3">
              <h1 id="result-h" tabIndex={-1} className="display m-0 text-[clamp(31px,3.5vw,46px)] leading-[1.1] text-balance outline-none">
                {simple ? <span id="play-simple">{t.simple(found, found === whole)}</span> : found === whole ? t.all : found === 0 ? t.none : t.result(near.leftHits, near.leftTotal, near.rightHits, near.rightTotal)}
              </h1>
              {comfort === "tired" && <p className="m-0 text-[18px] text-night-muted">{t.tiredB}</p>}
              {comfort === "fine" && step && <p className="m-0 text-[18px] text-night-muted">{step === "more" ? t.more : t.fewer}</p>}
              {comfort === "dizzy" && <Alert variant="danger">{t.dizzyB}</Alert>}
            </div>
            <div className="play-rest flex flex-col gap-6">
              {set.neglect !== "off" && (
                <Alert variant="warn" id="neglect-explained" lang="en" className="text-[16px]"><Eye aria-hidden="true" /><NeglectNote session={session} strong={set.neglect === "strong"} one={ob.one} /></Alert>
              )}
              {restDue && comfort !== "dizzy" && <Alert id="break-due">{t.rest}</Alert>}
              <div className="flex flex-wrap gap-3">
                {comfort !== "dizzy" && <Button id="play-again" size="xl" variant="flame" onClick={begin}><RotateCcw className="!size-5" />{t.again}</Button>}
                <Button id="play-doctor" size="xl" variant="night" asChild><a href="/doctor#played" className="no-underline"><Stethoscope className="!size-5" />{t.therapist}</a></Button>
              </div>
              <SaveCard key={session.sessionId} session={session} t={t} known={page?.patient.name} />
              <details id="play-numbers" className="group rounded-2xl border border-border px-5 sm:px-6">
                <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 text-[18px] font-semibold">{t.numbers}<ChevronRight className="size-5 transition-transform group-open:rotate-90" aria-hidden="true" /></summary>
                <dl id="play-measures" className="m-0 grid gap-2.5 pb-5">
                  {(lang === "en" ? measures(session) : measuresIn(session, lang)).map((m) => (
                    <div key={m.label} className="flex justify-between gap-5 border-t border-border pt-2.5 text-[16px]"><dt className="text-night-muted">{m.label}</dt><dd className="m-0 text-right font-semibold tabular-nums">{m.value}</dd></div>
                  ))}
                </dl>
                {session.bisection && (
                  <p id="bisect-note" lang="en" className="m-0 pb-5 text-[15px] text-night-muted">
                    Line halving: the middles were marked {bisectWords(session.bisection.meanDevPct).toLowerCase()} on average. People with {sideWord(set.side)} neglect often mark toward the {set.side === "R" ? "left" : "right"}. It's a trend to watch, never a pass or fail.
                  </p>
                )}
              </details>
              <p className="m-0 text-[15px] text-night-muted">{STRINGS[lang].notDiagnosis}</p>
            </div>
          </>
        )}
      </main>
      <SettingsSheet open={sheet} onOpenChange={setSheet} value={kept} onChange={change} chosen={!!waiting} live={live} onCheck={startCheck} checked={checked} />
    </div>
  );
}

/** Words in front of the dimmed table. */
function Over({ id, role, labelled, lang, onKeyDown, children }: { id?: string; role?: string; labelled?: string; lang?: string; onKeyDown?: (e: KeyboardEvent) => void; children: ReactNode }) {
  return (
    <div id={id} role={role} aria-labelledby={labelled} lang={lang} onKeyDown={onKeyDown} className="absolute inset-0 z-20 animate-[fade-in_.3s_ease-out] overflow-y-auto bg-[rgb(13_9_7/0.78)]">
      <div className="flex min-h-full flex-col items-center justify-center gap-4 px-5 py-8 text-center">{children}</div>
    </div>
  );
}

function NeglectNote({ session, strong, one }: { session: SessionJson; strong: boolean; one: string }) {
  const right = session.settings.side === "R", sw = right ? "right" : "left", other = right ? "left" : "right";
  const missed = right ? session.near.rightTotal - session.near.rightHits : session.near.leftTotal - session.near.leftHits;
  return (
    <span>
      With Feel neglect on, the {sw} of what you looked at faded and your view kept sliding back to the {other}{strong ? `; the ${sw} half of each ${one} slipped away, and the bell from the ${sw} was faint` : ""}.{" "}
      {missed > 0 ? `You left ${missed} on the ${sw}, probably without feeling that anything was missing.` : `You still found everything on the ${sw}: that took deliberate turning.`} For many people after a stroke on the {other} side of the brain, that is every day.
    </span>
  );
}
