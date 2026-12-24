// /play: a round in the browser, on the same engine the Lens runs (Assets/Scripts/Core). One thing on the screen at a
// time: a real table, a Start button and what to put on the table; the first time, three to learn the rule; the round; how
// it felt; then the round's flower, one petal for each one found, and your search on the same table from above. From "Another
// round" on they follow each other: the flower and the question stand on one screen, and "Fine" sets the next table, until today's
// ten minutes are done or somebody has had enough (lib/in-a-row).
//
// Everything a therapist may want to change is in Settings, and nothing leaves the browser unless you press Save or let someone
// watch along. With a family page on this device, the round a therapist chose there comes first, and the level goes on from the
// rounds saved there.
//
// /play?check, or a therapist who asked for one, makes it a check (Core/Check.ts): one of four fixed tables, no bell, and a
// Done button, because nobody but the person says when it's finished.
//
// Someone who misses the left misses it on this screen too. So while they play, Pause sits on the side they notice, words
// are in the middle, and nothing they need is only on the side they miss.
import { Bell, ChevronLeft, ChevronRight, Eye, EyeOff, Pause, Play as PlayIcon, SlidersHorizontal, Undo2 } from "lucide-react";
import { Fragment, Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ShareAlong, WatchedSign } from "@/components/along/share";
import { useOwn } from "@/components/along/use-own";
import { useFollowing } from "@/components/purna/follow";
import { Flower } from "@/components/brand/flower";
import { Feel } from "@/components/purna/play/feel";
import { HeadsetDoor } from "@/components/purna/headset-door";
import { AloudSwitch, HearIt } from "@/components/purna/play/hear-it";
import { HeadSwitch } from "@/components/purna/play/head-switch";
import { Over } from "@/components/purna/play/over";
import { Result } from "@/components/purna/play/result";
import { SettingsSheet } from "@/components/purna/play/settings-sheet";
import { TableDock } from "@/components/purna/play/table-dock";
import { Tongue } from "@/components/purna/play/tongue";
import { WeekLine } from "@/components/purna/play/week-line";
import { Logo } from "@/components/purna/logo";
import { Replay } from "@/components/purna/replay";
import { VIEW_CM } from "@/components/purna/table/camera";
import { Drawing } from "@/components/purna/table/drawing";
import { FirstPicture } from "@/components/purna/table/first-picture";
import { Lines, type LinesKeys } from "@/components/purna/table/lines";
import { canDraw, itemsOf, LiveTable, searchLabel, useSearch } from "@/components/purna/table/search-on-table";
import { SearchPath } from "@/components/purna/table/search-path";
import type { Overhead } from "@/components/purna/table/table-view";
import { useSite } from "@/components/site/site";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAwake } from "@/hooks/use-awake";
import { useHeldPage } from "@/hooks/use-held-page";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { mayFinish } from "@/lib/along";
import { ALONG } from "@/lib/along-text";
import { useBack } from "@/lib/back";
import { flowerOf } from "@/lib/flower";
import { missedOther } from "@/lib/change";
import { LangContext, presetName, STRINGS } from "@/lib/i18n";
import { REACH, yawFor } from "@/lib/look";
import { newcomer } from "@/lib/new-person";
import { keepWorking } from "@/lib/offline";
import { OBJECTS } from "@/lib/objects";
import { forCheck, keepSettings, readSettings, sideOfTheirs, stepAfter, withPlan, type PlaySettings } from "@/lib/play-settings";
import { nameOfItem, PLAY, sentenceOf, sentences } from "@/lib/play-text";
import { checkBefore, tableNext } from "@/lib/checks";
import { addActive, pastDrift, readActive, recordOf, setTable } from "@/lib/round";
import { lesson, shapeNow, SHOW, SHOW_LIT } from "@/lib/show-table";
import { isKept, readPlayed, savePlayed, toCard, unfelt, unsaved } from "@/lib/session";
import { SITTING_MS } from "@/lib/follow";
import { goAlong, slipBack, stillToGo, type Goes } from "@/lib/in-a-row";
import { feelAloud, resultAloud } from "@/lib/spoken";
import { TWICE_MS } from "@/lib/twice";
import { amountFor } from "@/lib/ten-minutes";
import { asksForCheck } from "@/lib/start";
import type { Plan, SessionJson } from "@/lib/types";
import { useUnsent } from "@/lib/unsent";
import { dizzyToday, useFamily } from "@/lib/use-family";
import { useHead } from "@/lib/use-head";
import { useSounds } from "@/lib/use-sounds";
import { useVoice } from "@/lib/voice";
import { cn } from "@/lib/utils";
import type { BisectLine } from "../../../../Assets/Scripts/Core/Bisect";
import { makeSessionId, type PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, BREAK_AFTER_S, DWELL_S, type Comfort, type Item, type Side } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { scoreSoundCheck, soundCheckPlan, type SoundAnswer, type SoundCheckResult } from "../../../../Assets/Scripts/Core/SoundCheck";

type Stage = "intro" | "check" | "practice" | "task" | "feel" | "result";
type Cue = "none" | "hint1" | "hint2" | "centre";

const NONE: ReadonlySet<number> = new Set();
/** How long "That’s the end of this round" stands before the question (ms): time to read it, and to look up from the table. */
const ENDED_MS = 2600;
/** A frame that comes this much later than the last one (s): nobody was here. As in a headset; a slow device isn't that slow. */
const AWAY_S = 4;
/** Only in a round's first moment can it be that slow: it's still setting the table. A frame that comes this late then (s) isn't
 *  time to look, and the round's clock goes on from where it was. The same when the lid was closed right after Start. */
const SETTING_S = 1;
/** How long after the last hint there is, with nothing touched since, the round says something of its own (s). */
const QUIET_S = 8;
/** How long the screen stays on at the question between two rounds (ms): a rest, but not a phone somebody has put down. */
const RESTS_MS = 180_000;
/** Looked at from here on either side (cm), the table has been in view to that end. */
const END_CM = 12;

export function Play() {
  const { t: site, lang } = useSite();
  const t = PLAY[lang];
  const calm = useReducedMotion();
  const [kept, setKept] = useState(readSettings);               // this device's own settings
  const family = useFamily();                                   // the family page on this device, and the round their therapist chose
  const [picked, setPicked] = useState<"check" | "practice" | null>(() => (asksForCheck() ? "check" : null));
  const [sheet, setSheet] = useState(false);
  const [live, setLive] = useState(canDraw);                     // this device can draw the live table
  const [stage, setStage] = useState<Stage>("intro");
  const [shape] = useState(shapeNow);
  const [items, setItems] = useState<Item[]>(SHOW[shape]);
  const [lit, setLit] = useState<ReadonlySet<number>>(SHOW_LIT);
  const [cx, setCx] = useState(0);
  const [phase, setPhase] = useState("setup");
  const [beam, setBeam] = useState(0);
  const [cue, setCue] = useState<Cue>("none");
  const [says, setSays] = useState("");                          // the one line of words over the table
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);                       // the round has ended; the last flame is still catching
  const [enough, setEnough] = useState(false);                   // there's no more help to come, so Done stands between the arrows
  const [turned, setTurned] = useState(false);                   // they've looked along the table in this round
  const [steady, setSteady] = useState(true), early = useRef(false);   // the finger that set this table is off it (TWICE_MS); this press began before that
  const [sel, setSel] = useState<number | null>(null);
  const [byKeys, setByKeys] = useState(false), [told, setTold] = useState("");   // somebody plays with the keyboard; what a screen reader says of the one that's picked
  const [held, setHeld] = useState<{ id: number; p: number } | null>(null);
  const [rocked, setRocked] = useState<{ id: number; n: number } | null>(null);
  const [lines, setLines] = useState<BisectLine[]>([]);
  const [undone, setUndone] = useState<number | null>(null);
  const [check, setCheck] = useState<{ order: Side[]; answers: SoundAnswer[]; back: Stage } | null>(null);
  const [checked, setChecked] = useState<SoundCheckResult | null>(null);
  const [session, setSession] = useState<SessionJson | null>(null);
  const [comfort, setComfort] = useState<Comfort | null>(null);
  const [older, setOlder] = useState(false), [due, setDue] = useState(false);     // the round that's shown is from before; a check was somebody else's try, so it's still to be done
  // Somebody pressed Another round, so they follow each other now; where they go by themselves, once it's been said whose they are; and
  // "That's enough for today", pressed between two of them.
  const [sitting, setSitting] = useState(false), goes = useRef<Goes | null>(null), [enoughToday, setEnoughToday] = useState(false);
  const rested = useRef(0);                                      // how long they'd practised when they went on after a rest (s)
  /** The round a therapist chose, once it's been played, and what they had asked for. */
  const asked = useRef<{ id: string; plan: Plan } | null>(null);
  const [place, setPlace] = useState<Overhead | null>(null);
  const [card, setCard] = useState(false), [theirs, setTheirs] = useState(false), w = ALONG[lang];   // the letters to watch along with, and a pause that a watcher pressed
  const engine = useRef<PurnaEngine | null>(null);
  const t0 = useRef(0), cxRef = useRef(0), started = useRef(""), touchedAt = useRef(0), timers = useRef<number[]>([]);
  // True from the moment a round ends (or the rule is learnt) until the next table is set. A ref, because the next frame can
  // come before the page has redrawn, and a round must end once.
  const settled = useRef(false);
  const hover = useRef<{ id: number; since: number } | null>(null);
  const seen = useRef(0), away = useRef(false);                  // when somebody could last search, and whether the page is hidden in the middle of a round
  const foundAt = useRef(0), helpedAt = useRef<number | null>(null), reminded = useRef(false);   // the last one found, and since then: the second hint, and the opening line once more
  const looked = useRef({ l: 0, r: 0 });                         // how far along the table they've been in this round
  const table = useRef<HTMLDivElement>(null), linesKeys = useRef<LinesKeys | null>(null), lampAt = useRef<((x: number, y: number) => Item | undefined) | null>(null);
  const { unlock, play, context } = useSounds(), { voice, talking } = useVoice(context, lang);
  const now = () => (performance.now() - t0.current) / 1000;
  const later = (ms: number, f: () => void) => { timers.current.push(window.setTimeout(f, ms)); };
  // Before a round, the settings it will have; during and after one, the settings it has.
  const before = stage === "intro" || stage === "practice" || stage === "check";
  // A check when the address or their therapist asks for one, until they pick a usual round. A plan for the other kind waits.
  const checking = picked ? picked === "check" : !!family.once?.check;
  /** Feel neglect is for a daughter or a nurse, to see what it's like. That round is nobody's practice: it isn't kept or counted, no level
   *  goes by it, and a therapist's choice goes on waiting for the person it's for. */
  const feeling = kept.neglect !== "off" && !checking;
  const waiting = useMemo(() => (feeling ? null : family.next(checking)), [family.turn, checking, feeling, stage, comfort]); // eslint-disable-line react-hooks/exhaustive-deps
  const own = withPlan(kept, before ? waiting : family.playing), set = checking ? forCheck(own) : own;
  const drawing = !live || set.view === "drawing", playing = stage === "practice" || stage === "task";
  // What was played stays on the result's table, whatever is picked there for the next round.
  const played = stage === "result" ? session?.settings : undefined, shown = { theme: played?.theme ?? set.theme, side: played?.side ?? set.side }, ob = OBJECTS[shown.theme], lamps = set.theme === "lamps";
  // Rounds that this tab still has and no page: after a reload, or Back from the flower, they can be seen and saved from here.
  const waits = useMemo(() => (stage === "intro" ? unsaved(!!family.page) : []), [stage, family.page]);
  /** Rounds follow each other: one question between two of them. Not after a check, or with Feel neglect on: those are for looking at. */
  // Nor in a browser that keeps nothing: there each one is gone unless it's asked about right away.
  const flows = sitting && !checking && !feeling && (!session || readPlayed().some((s) => s.sessionId === session.sessionId));
  // There's room for another one today. After ten minutes the page suggests a rest first, also where a therapist has set more than that.
  const goesOn = stage === "feel" && flows && stillToGo(family.page?.sessions, amountFor(family.page).minutes) && readActive() - rested.current < BREAK_AFTER_S;
  /** Somebody a therapist is just starting with: named on their first screen, so both of them see that this is theirs. */
  const fresh = useMemo(() => (stage === "intro" ? newcomer() : null), [stage]);
  // The side is asked every time, next to Start, because a wrong one does harm. What to do if nobody knows is only for a device where
  // nobody has practised yet.
  const unsure = set.side === "L" && !family.page?.sessions.length && !fresh;
  // Their rounds are for one side, and more is missed on the other: then it's asked again, for as long as the first one is chosen.
  const more = useMemo(() => missedOther(family.page?.sessions ?? []), [family.page]), otherSide = !fresh && more !== set.side ? more : null;
  const isFirst = (s: string) => [t.first, t.firstOther, t.head.first, t.head.firstOther, t.check.first].includes(s);

  const change = (patch: Partial<PlaySettings>) => setKept((s) => {
    // A new object means a new rule to learn: whole and broken look different on it.
    const n = { ...s, ...patch, ...(patch.theme && patch.theme !== s.theme ? { practice: true } : {}) };
    keepSettings(n);
    return n;
  });
  useEffect(() => { const side = stage === "intro" ? sideOfTheirs(family.page?.sessions) : null; if (side) change({ side }); }, [family.page, stage]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => keepWorking(lang), [lang]);
  useUnsent();                                                   // rounds saved without the internet go out from here too

  /** Somebody who watches along pressed something. It happens, and it's said that it was them. */
  const along = useOwn((a) => {
    if (stage !== "task" || over) return;
    if (a === "pause" && !paused) { togglePause(); setTheirs(true); aloud(w.did.pause, t.pausedB); }
    else if (a === "go" && paused) { togglePause(); setSays(w.did.go); later(3000, () => setSays((s) => (s === w.did.go ? "" : s))); }
    else if (a === "finish" && mayFinish(paused ? "paused" : "round", checking)) { engine.current?.finish(now()); endRound(w.did.finish); }
  });

  /** Reads these out instead of what's being read, or `after` it, if this device reads aloud. */
  const aloud = (...lines: string[]) => { if (set.aloud) voice().say(...lines); };
  const after = (...lines: string[]) => { if (set.aloud) voice().then(...lines); };
  /** The warm-up, where somebody has switched it on: things that float toward the side they miss, before the first round of a sitting. */
  const follow = useFollowing({ set, own: kept, change, lang, calm, checking, dizzy: () => dizzyToday(family.page), drawn: drawing, begin, play, say: aloud, hush: () => voice().hush() });
  /** The button on the first screen: reads it out, whatever the setting. */
  const hear = () => { if (talking) { voice().hush(); return; } void unlock(); voice().say(...(checking ? [t.check.h, t.check.lede] : [t.h[set.theme], lamps ? t.lede : t.ledeOther])); };

  /** Rings the bell from a side. Large and clear rings louder; strong Feel neglect dulls the side it's about, as neglect can. */
  const ring = (from: Side | null) => play("bell", from === null ? 0 : from === "R" ? 1 : -1, BELL_GAIN[set.bellVolume] * (set.large ? 1.7 : 1) * (set.neglect === "strong" && from === set.side ? 0.4 : 1));
  const turnTo = (x: number) => { cxRef.current = Math.max(-REACH, Math.min(REACH, x)); looked.current = { l: Math.min(looked.current.l, cxRef.current), r: Math.max(looked.current.r, cxRef.current) }; setCx(cxRef.current); };
  // The camera can turn the view with their head: before the round, to try it, and all through it. By hand still works meanwhile.
  const byHead = useRef(false);                                  // the head has turned the view in this round
  const head = useHead(!drawing && (playing || (stage === "intro" && !sheet)), calm, cxRef, (x, moving) => {
    if (paused || (stage === "task" && settled.current)) return;
    if (moving) touchedAt.current = now();
    if (stage === "task") { byHead.current = true; if (moving) setTurned(true); }
    if (Math.abs(x - cxRef.current) > 0.02) turnTo(x);
  });
  const slide = (dx: number) => turnTo(head.shift(dx) ?? cxRef.current + dx);
  const turn = (dx: number) => { touchedAt.current = now(); setTurned(true); slide(dx); };

  const firstWords = checking ? t.check.first : head.on && head.state !== "lost" ? (lamps ? t.head.first : t.head.firstOther) : lamps ? t.first : t.firstOther;
  // If the camera loses them during a round, or doesn't start for it, the words say so and what to do. Not for long, because they'd cover
  // what stands at the far edge, and not once they're back. What the first screen has said already (it's blocked, there is none) isn't said
  // once more in place of what there is to do.
  const said = useRef<typeof head.state>("off");
  useEffect(() => {
    const { state } = head;
    if (!playing) { said.current = head.on ? "off" : state; return; }
    if (state !== said.current) said.current = "off";
    const bad = state === "off" || state === "starting" || state === "finding" || state === "on" || state === said.current ? "" : t.head[state], ours = (s: string) => [t.head.lost, t.head.dark].includes(s) || (!!bad && s === bad);
    if (!bad) { setSays((s) => (ours(s) ? "" : s)); return; }
    setSays((s) => (!s || isFirst(s) || ours(s) ? bad : s));
    aloud(bad);
    later(8000, () => setSays((s) => (s === bad ? "" : s)));
  }, [head.state, playing]); // eslint-disable-line react-hooks/exhaustive-deps

  function clear(next: Item[], stage: Stage) {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    settled.current = false;
    setItems(next);
    setLit(NONE);
    setSel(null);
    setTold("");
    setHeld(null);
    setRocked(null);
    setCue("none");
    setPaused(false);
    setOver(false);
    setEnough(false);
    setTurned(false);
    setSteady(true);
    setPlace(null);
    hover.current = null;
    foundAt.current = 0;
    helpedAt.current = null;
    reminded.current = false;
    byHead.current = false;
    looked.current = { l: 0, r: 0 };
    turnTo(head.straighten() ?? 0);
    setStage(stage);
  }

  /** A table comes up under the finger that called for it: what that finger does next isn't a press yet (TWICE_MS). */
  const unsteady = () => { setSteady(false); later(TWICE_MS, () => setSteady(true)); };

  function begin() {
    void unlock();
    window.scrollTo(0, 0);
    setSheet(false);
    voice().hush();
    if (follow.first()) return;
    if (!set.practice) { startRound(); return; }
    if (set.aloud) voice().ready(t.no, t.yes, firstWords);
    t0.current = performance.now();
    engine.current = null;
    clear(lesson(set.side), "practice");
    setSays(t.ask);
    aloud(t.ask);
  }

  function startRound() {
    if (!checking) change({ practice: false });
    setPicked(checking ? "check" : "practice");
    const plan = family.take(checking, feeling);
    const e = checking ? setTable(set, null, undefined, { check: tableNext(readPlayed(), family.page?.sessions) }) : setTable(withPlan(kept, plan), plan, family.page?.sessions);
    if (checked) e.setSoundCheck(checked);
    follow.begins();
    engine.current = e;
    t0.current = performance.now();
    seen.current = 0;
    started.current = new Date().toISOString();
    touchedAt.current = 0;
    setSession(null);
    setComfort(null);
    setOlder(false);
    setDue(false);
    setLines(e.bisectLines());
    setPhase(pastDrift(e, 0, e.start(0).phase));
    along.round(e, "screen");
    clear(e.items("near"), "task");
    unsteady();
    setSays(firstWords);
    later(7000, () => setSays((s) => (isFirst(s) ? "" : s)));
    // They learnt the rule and left before the table came: a call, another app. It's there now, and the round waits for them.
    if (document.visibilityState === "hidden") { e.pause(0); away.current = true; setPaused(true); } else after(firstWords);
  }

  /** `told`: why it's over, when it wasn't them who ended it. */
  function endRound(told = "") {
    const e = engine.current;
    if (!e || settled.current) return;
    settled.current = true;
    const it = recordOf(e, started.current, makeSessionId(Date.now(), Math.random()), byHead.current ? "web-head" : "web"), s = feeling ? it : follow.into(it);
    if (!feeling) { addActive(e.activeSeconds(now())); savePlayed(s, false); }
    if (flows) goAlong(s, goes.current, true);                     // closed at the question, it isn't lost
    if (family.playing) asked.current = { id: s.sessionId, plan: family.playing };
    setSession(s);
    setPaused(false);
    setCue("none");
    // The time was up while they may still have been looking: say that it's over before anything is asked, and never why.
    const last = told || (s.near.endedBy === "timeout" ? t.ended : ""), all = s.near.leftHits + s.near.rightHits === s.near.leftTotal + s.near.rightTotal;
    setSays(last);
    voice().hush();
    if (last) aloud(last);
    setOver(true);
    // Everything found: a moment to see the last lamp catch before the question.
    later(last ? ENDED_MS : all ? 1400 : 200, () => { setStage("feel"); after(...(flows ? resultAloud(t, s) : []), ...feelAloud(t)); });
  }

  /** They say they're done, or leave from the pause. */
  const finish = () => { engine.current?.finish(now()); endRound(); };
  /** The first screen again. A round left from its pause isn't kept, and one the therapist chose goes on waiting. */
  function home() {
    setSitting(false);
    setEnoughToday(false);
    goes.current = null;
    if (stage === "result") { if (!due) setPicked("practice"); } else if (stage === "task") { family.giveBack(); follow.dropped(); }
    voice().hush();
    clear(SHOW[shape], "intro");
    setLit(SHOW_LIT);
    window.scrollTo(0, 0);
    later(0, () => document.getElementById("play-start")?.focus({ preventScroll: true }));
  }
  /** The flower of a round that nobody has saved yet, once more, with its Save. */
  function seeAgain(s: SessionJson) {
    clear(itemsOf(s), "result");
    window.scrollTo(0, 0);
    setOlder(true);
    setSession(s);
    setComfort(s.comfort ?? null);
    aloud(...resultAloud(t, s));
  }
  /** It was somebody else's try: what the therapist asked for goes on waiting, and a check is still to be done. */
  function tried(s: SessionJson) {
    if (asked.current?.id === s.sessionId) family.giveBack(asked.current.plan);
    if (s.settings.check) { setPicked("check"); setDue(true); }
  }
  /** A usual round instead of a check: the address stops asking for one, here and on the first screen that Back returns to. */
  const usualAddress = () => history.replaceState(history.state, "", location.pathname);
  function practise() {
    usualAddress();
    setPicked("practice");
    if (stage === "intro") document.getElementById("play-start")?.focus(); else home();
  }

  function pick(it: Item) {
    if (paused || settled.current) return;
    touchedAt.current = now();
    setSel(null);
    const pan = it.x / 35;
    if (stage === "practice") {
      if (it.kind === "chipped") { play("tick", pan); setRocked((r) => ({ id: it.id, n: (r?.n ?? 0) + 1 })); setSays(t.no); aloud(t.no); return; }
      settled.current = true;
      play("light", pan);
      setLit(new Set([it.id]));
      setSays(t.yes);
      aloud(t.yes);
      later(1900, () => startRoundNow.current());
      return;
    }
    const e = engine.current;
    if (!e || stage !== "task") return;
    const kind = e.pinch(now(), it.id, yawFor(cxRef.current));
    if (kind === "lit" || kind === "chipped") along.find(it.id, kind === "lit");
    setSays((s) => (isFirst(s) ? "" : s));
    if (kind === "lit") { play("light", pan); setLit(new Set(e.litIds("near"))); foundAt.current = now(); helpedAt.current = null; reminded.current = false; setEnough(false); }
    else if (kind === "chipped") { play("tick", pan); setRocked((r) => ({ id: it.id, n: (r?.n ?? 0) + 1 })); }
  }

  /** Only a press waits for the finger that set this table (TWICE_MS). Turning the table doesn't, and neither does a pointer that rests
   *  on a lamp: whoever can't press lights them that way, and it may be there already. */
  const press = (it: Item) => { if (early.current) early.current = false; else pick(it); };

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
    along.look(t1, cxRef.current);
    setBeam(f.beamLevel);
    setPhase(pastDrift(e, t1, f.phase));
    // Feel neglect: attention slides back to the easy side whenever you stop actively turning.
    if (set.neglect !== "off" && !f.paused && f.phase === "near" && t1 - touchedAt.current > 1.2) slide((set.neglect === "strong" ? 3 : 1.5) * dt * (set.side === "R" ? -1 : 1));
    if (f.cue !== "none") {
      const from: Side = f.cueSide === "R" ? "R" : "L", centre = f.cue === "hint1" && !!f.cueCentre, bell = f.cue === "hint1" ? f.cueSound || centre : !f.cueLight;
      voice().hush();                                              // the bell is heard on its own, and its words are only shown
      if (bell) ring(centre ? null : from);
      along.hint(bell ? "bell" : "light", centre ? "C" : from);
      setCue(centre ? "centre" : f.cue);
      if (f.cue === "hint2") helpedAt.current = t1;
      setSays(centre ? t.bellAhead : bell ? t.bell(from) : t.light(from));
      later(f.cue === "hint2" ? 3000 : 1400, () => setCue("none"));
      later(4200, () => setSays((s) => (s === t.bellAhead || s === t.bell(from) || s === t.light(from) ? "" : s)));
    }
    // The bell and the light have come and gone, or never come, because the side they miss is done. The round would now be silent until its
    // time is up, for a minute and more when a whole side is missed. If one end of the table hasn't been in view yet, the opening line is
    // said once more: how to look along the table, not where. Then it says how a round ends, and has the button for it. Not sooner:
    // whoever stops before the bell misses the practice.
    if (!checking && !enough && f.phase === "near" && !f.paused) {
      const more = items.some((it) => it.kind === "whole" && it.side === set.side && !lit.has(it.id)), from = more ? helpedAt.current : foundAt.current;
      const quiet = from === null ? 0 : t1 - Math.max(from, touchedAt.current), tell = (line: string) => { setSays(line); aloud(line); later(7000, () => setSays((s) => (s === line ? "" : s))); };   // the words would cover what stands at the far edge
      const wait = more ? QUIET_S : f.cueDelayS, all = looked.current.l <= -END_CM && looked.current.r >= END_CM;
      if (!all && !reminded.current) { if (quiet > wait) { reminded.current = true; tell(firstWords); } }
      else if (quiet > wait + (reminded.current ? QUIET_S : 0)) {
        foundAt.current = helpedAt.current = Infinity;               // once, until they find another
        setEnough(true);
        tell(lamps ? t.check.first : t.firstOther);
      }
    }
    if (e.phase === "replay" || e.phase === "report") endRound();
  };
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    seen.current = now();
    const step = () => {
      const last = seen.current;
      if (last <= 1 && now() - last > SETTING_S) t0.current += (now() - last) * 1000;
      const t1 = (seen.current = now());
      if (t1 - last > AWAY_S) gone.current(last); else loop.current(t1, Math.max(0, Math.min(0.1, t1 - last)));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const hides = () => {
      if (document.visibilityState === "hidden") { away.current = true; gone.current(now()); away.current = !!engine.current?.paused; }
      else if (away.current) { away.current = false; if (engine.current?.paused) back.current(); }      // whoever watches along may have pressed Go on
    };
    document.addEventListener("visibilitychange", hides);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", hides); };
  }, [playing]);

  useAwake(playing || goesOn, playing ? undefined : RESTS_MS);
  useHeldPage(follow.on || (stage !== "intro" && stage !== "result"));

  useEffect(() => {
    if (playing) table.current?.focus({ preventScroll: true });
    else if (stage !== "intro") document.getElementById(`${stage}-h`)?.focus({ preventScroll: true });
  }, [stage, playing, older && session?.sessionId]);

  const sayPaused = () => aloud(t.pausedB, t.h[set.theme], lamps ? t.leave : t.leaveOther);
  function togglePause() {
    const e = engine.current;
    if (!e || stage !== "task" || over) return;
    const f = paused ? e.resume(now()) : e.pause(now());
    seen.current = now();
    setPaused(f.paused);
    setTheirs(false);
    setCue("none");
    if (f.paused) sayPaused();
    else { voice().hush(); unsteady(); table.current?.focus(); }
  }
  /** The page was left in the middle of a round: a call, another tab, the lid closed. Nobody was searching from `at` on, so the
   *  round waits from then, and nothing counts as missed. If the last one was found just before, it's over. */
  function leave(at: number) {
    const e = engine.current;
    if (!e || stage !== "task" || settled.current || e.paused) return;
    if (!e.replay().missed.length) { e.tick(at, yawFor(cxRef.current)); endRound(); return; }
    e.pause(at);
    hover.current = null;
    setHeld(null);
    setPaused(true);
    setTheirs(false);
    setCue("none");
    if (away.current) voice().hush(); else sayPaused();
  }
  const gone = useRef(leave), back = useRef(sayPaused);
  gone.current = leave;
  back.current = sayPaused;
  useEffect(() => { if (paused) document.getElementById("play-resume")?.focus(); }, [paused]);

  // The Back button never loses a round: it closes Settings, pauses, goes from the pause to the first screen, and only from
  // there does it leave. At the question it goes on without an answer, because the round is kept by then.
  const under = stage === "check" ? check?.back ?? "intro" : stage;
  const steps = follow.on ? 1 : (under === "intro" ? 0 : under === "result" || paused ? 1 : 2) + (stage === "check" ? 2 : sheet || card ? 1 : 0);
  useBack(steps, () => {
    if (follow.on) { voice().hush(); follow.leave(); }
    else if (stage === "check") leaveCheck();
    else if (sheet) setSheet(false);
    else if (card) setCard(false);
    else if (stage === "task" && !paused && !over) togglePause();
    else if (session && (stage === "feel" || stage === "task" && over)) { timers.current.forEach(clearTimeout); if (comfort === "dizzy") { see(); return; } if (flows) slipBack(session); aloud(...resultAloud(t, session)); setStage("result"); }
    else home();
  }, () => { if (picked === "practice" && asksForCheck()) usualAddress(); });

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

  /** A button that goes away when it's pressed gives the focus to the table, or the keys that play it would do nothing. */
  const toTable = () => table.current?.focus({ preventScroll: true });
  function onKey(ev: KeyboardEvent<HTMLDivElement>) {
    if (!playing || ev.target !== ev.currentTarget || ev.altKey || ev.ctrlKey || ev.metaKey) return;   // Alt and the left arrow is the browser's Back
    const k = ev.key, done = () => ev.preventDefault();
    if (k === "p" || k === "P" || k === "Escape") { togglePause(); done(); return; }
    if (paused || over) return;
    if (/^Arrow/.test(k)) setSteady(true);                                                             // whoever looks round first means what they press next
    if ((ev.repeat || !steady) && (k === "Enter" || k === " ")) { done(); return; }                    // held down since the button before, or pressed twice by a hand that shakes
    if (/^(Arrow|Enter$| $)/.test(k)) setByKeys(true);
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
    // The same words twice in a row aren't said twice, unless something about them is different.
    const tell = (it: Item, on: boolean) => { setSel(it.id); setTold((was) => nameOfItem(t, it, on) + (was.endsWith("\u00a0") ? "" : "\u00a0")); };
    if (k === "ArrowUp" || k === "ArrowDown") { const to = seen[i < 0 ? 0 : (i + (k === "ArrowDown" ? 1 : -1) + seen.length) % seen.length]; tell(to, lit.has(to.id)); return; }
    const it = i >= 0 ? seen[i] : seen.slice().sort((a, b) => Math.abs(a.x - cxRef.current) - Math.abs(b.x - cxRef.current))[0];
    pick(it);
    if (stage === "practice") setSel(it.id); else tell(it, true);    // the lesson has words of its own for it
  }
  const onHover = (id: number | null) => {
    if (id === null) { hover.current = null; setHeld(null); } else if (hover.current?.id !== id) hover.current = { id, since: now() };
  };

  function felt(c: Comfort) {
    const e = engine.current;
    if (!e || !session) return;
    e.setComfort(c);
    const it = recordOf(e, started.current, session.sessionId, byHead.current ? "web-head" : "web"), s = feeling ? it : follow.into(it);
    if (!feeling) savePlayed(s, true);
    setSession(s);
    setComfort(c);
    if (flows) goAlong(s, goes.current, c === "dizzy");
    if (c === "dizzy") { aloud(t.dizzyB); return; }
    if (c === "fine" && goesOn) { begin(); return; }
    aloud(...(flows ? [] : resultAloud(t, s)), ...(c === "tired" ? [t.tiredB] : readActive() >= BREAK_AFTER_S ? [t.rest] : []));
    setStage("result");
  }
  /** Another round, from the page after one: from here on they follow each other. */
  function again(over = false) {
    // The sitting was over, or it's a while ago: whoever goes on may be somebody else now, so it's asked about again.
    if (over || !session || Date.now() - Date.parse(session.startedAt) > SITTING_MS) goes.current = null;
    if (readActive() < rested.current) rested.current = 0;         // that rest was yesterday
    if (readActive() - rested.current >= BREAK_AFTER_S) rested.current = readActive();
    setSitting(true);
    setEnoughToday(false);
    begin();
  }
  /** Enough for today, between two rounds. It needs no reason, so how this one felt stays open. */
  function stopHere() {
    if (!session) return;
    voice().hush();
    goAlong(session, goes.current);
    setEnoughToday(true);
    setStage("result");
  }
  /** From the advice after "Dizzy": that was the answer, so the round goes where the others went. */
  function see() {
    if (session && flows) goAlong(session, goes.current);
    setStage("result");
  }

  /** Dizzy was a slip of the finger: the question once more. */
  function slipped() {
    if (!session) return;
    if (flows) slipBack(session);
    if (feeling) { const { comfort: _, ...it } = session; setSession(it); } else setSession(unfelt(session));
    setComfort(null);
    aloud(...feelAloud(t));
  }

  // The sound check: six bells, three from each side in a random order. Say where each one came from.
  const ringCheck = (order: Side[], i: number) => { if (i < order.length) ring(order[i]); };
  function startCheck() {
    voice().hush();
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
  const step = (stage === "result" || goesOn) && !feeling && !family.once && !waiting ? stepAfter(kept.level, readPlayed(), family.page?.sessions) : null;
  // The check before this one, played in this tab or saved on the family's page.
  const lastCheck = checkBefore(session, [...readPlayed().map(toCard), ...(family.page?.sessions ?? [])]);
  const seenCue = set.cueMode === "sound" || cue === "centre" ? "none" : cue;
  const lineAt = lines.findIndex((l) => l.mark === null), halving = stage === "task" && phase === "bisect";
  const words = halving ? (lineAt < 0 ? "All marked. Tap a line to move its mark." : `Line ${lineAt + 1} of ${lines.length}. Tap its middle.`) : says;
  const asking = stage === "feel" || stage === "check", ended = over && (says === t.ended || says === w.did.finish);
  useEffect(() => { along.turn(stage === "practice" ? "learn" : stage === "task" ? (halving ? "ready" : paused ? "paused" : "round") : stage === "feel" ? "feel" : stage === "result" ? "flower" : "ready"); }, [stage, paused, halving, along]);
  const dim = asking || paused || ended ? 0.55 : 1;
  // Whoever is called to a side may not know how to get there. So until they've turned the table once, the arrow on the hint's side is lit
  // for as long as the hint's words stand. Never both: a bright one on the side they notice would draw them away from the hint.
  const lead: Side | null = turned || set.cueMode === "sound" ? null : says === t.bell("L") || says === t.light("L") ? "L" : says === t.bell("R") || says === t.light("R") ? "R" : null;
  const mirrored = set.side === "R";                             // Pause sits on the side that's easier to notice

  const picture = halving ? (
    <div className="absolute inset-0 flex p-3 pt-28 pb-28 sm:p-10 sm:pt-28 sm:pb-24"><Lines lines={lines} side={set.side} neglect={set.neglect} large={set.large} onMark={mark} undone={undone} keys={linesKeys} /></div>
  ) : drawing ? (
    stage === "result" && session ? (simple ? null : <div id="play-replay" className="absolute inset-0 flex bg-card p-3 sm:p-5"><Replay session={session} replayKey={search.again} className="m-auto max-h-full" /></div>)
      : playing || asking ? (
        <div className={cn("absolute inset-0 flex p-2 pt-28 pb-28 transition-opacity sm:p-10 sm:pt-28 sm:pb-24", (asking || paused || ended) && "opacity-20")}>
          <Drawing t={t} items={items} lit={lit} theme={set.theme} side={set.side} large={set.large} neglect={set.neglect} cx={cx} cue={seenCue} beam={beam} held={held?.id ?? null} dwell={held?.p ?? 0} onPick={press} onHover={set.dwell ? onHover : undefined} />
        </div>
      ) : <picture><source srcSet={`/media/table/${set.theme}.avif`} type="image/avif" /><img src={`/media/table/${set.theme}.webp`} alt="" className="absolute inset-0 size-full object-cover" /></picture>
  ) : (
    <>
    {stage === "intro" && <FirstPicture theme={set.theme} />}
    <Suspense fallback={null}>
      <LiveTable over={stage === "intro"}
        items={items} lit={stage === "result" ? search.lit : lit} theme={shown.theme} side={shown.side} large={set.large && stage !== "intro"} neglect={playing ? set.neglect : "off"}
        cx={cx} lean={head.lean} cue={seenCue} beam={stage === "task" ? beam : 0} selected={playing && !paused && !over ? held?.id ?? sel : null} dwell={held?.p ?? 0} rocked={rocked} above={stage === "result"} dim={dim}
        onPick={playing ? press : undefined} onTurn={playing ? turn : undefined} onHover={playing && set.dwell ? onHover : undefined}
        onOverhead={stage === "result" ? setPlace : undefined} find={lampAt} onFail={() => setLive(false)}
      >
        {stage === "result" && place && session && !simple && (
          <div id="play-replay">
            <SearchPath place={place} order={search.order} shown={search.shown} items={items} label={searchLabel(session, lang)} />
          </div>
        )}
      </LiveTable>
    </Suspense>
    </>
  );

  const tablePicture = (
    <div
      id="play-table" ref={table} onKeyDown={onKey}
      {...(playing ? { tabIndex: 0, role: "application", "aria-label": t.table } : { tabIndex: -1 })}
      data-view={drawing ? "drawing" : "table"} data-phase={phase} data-side={shown.side} data-theme={shown.theme} data-neglect={set.neglect} data-large={set.large ? "on" : "off"}
      data-paused={paused ? "true" : "false"} data-lit={lit.size} data-yaw={Math.round(yawFor(cx))} data-items={items.length}
      onPointerDownCapture={() => { early.current = !steady; }} onKeyDownCapture={() => { early.current = false; }}
      className={cn("overflow-hidden outline-none", stage === "result" ? "relative aspect-[41/29] rounded-3xl md:rounded-[40px]" : stage === "intro" ? "portrait:relative portrait:[grid-area:1/1] landscape:absolute landscape:inset-0" : "absolute inset-0 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring")}
    >
      {picture}
    </div>
  );

  if (follow.screen) return follow.screen;
  return (
    <LangContext.Provider value={lang}>
    <div lang={lang} onPointerDownCapture={() => { setSel(null); setByKeys(false); }} data-stage={stage} className={cn("on-night relative flex min-h-dvh flex-col", stage !== "intro" && stage !== "result" && "h-dvh overflow-hidden")}>
      <a href="#main" className="sr-only z-[60] rounded-full bg-marigold px-5 py-3 font-semibold text-[#2a1140] no-underline focus:not-sr-only focus:fixed focus:top-3 focus:left-3">{site.nav.skip}</a>
      {(stage === "intro" || stage === "result") && (
        <header className="absolute inset-x-0 top-0 z-30">
          <div className="wrap flex h-[72px] items-center justify-between gap-4 md:h-[84px]">
            <a href="/" aria-label={site.nav.home} className="rounded-xl no-underline"><Logo tone="night" className="h-[34px] md:h-[38px] tiny:h-[26px]" /></a>
            <div className="flex items-center gap-1.5 sm:gap-3">
              <Tongue />
              <Button id="play-settings" variant="night" className="h-12 max-sm:w-12 max-sm:px-0" onClick={() => setSheet(true)}><SlidersHorizontal /><span className="max-sm:sr-only">{t.settings}</span></Button>
              {/* The Start by the words is on the left of a wide screen, where someone who misses the left may never see it. Only for the eye: everyone else has that one. */}
              {stage === "intro" && set.side === "L" && <Button id="play-start-too" variant="flame" className="h-12 px-7 max-sm:hidden" aria-hidden="true" tabIndex={-1} onClick={begin}>{checking ? t.check.start : t.start}</Button>}
            </div>
          </div>
        </header>
      )}
      <main id="main" tabIndex={-1} className={cn("relative flex-1 outline-none", stage === "result" && "wrap pt-[88px] pb-16 md:pt-[112px]", stage === "intro" && "grid grid-cols-[minmax(0,1fr)] content-start landscape:min-h-dvh landscape:content-center")}
        onClick={stage === "intro" ? (e) => { if (e.currentTarget.contains(e.target as Node) && !(e.target as Element).closest("a, button, label, input") && lampAt.current?.(e.clientX, e.clientY)) begin(); } : undefined}>
        {stage !== "result" && tablePicture}

        {/* On a wide screen the words stand beside the lamps, one under the other. On a phone the first screen is what has to be read
            before a round, over the lamps themselves, and whose practice it is, where this device knows; what's on the table shows its
            edge under that, and the bell and watching along come after it. Which ones to leave is for the lesson to teach. Start is as wide as a phone, so that
            its word is in the middle, and pressing a lamp starts too. */}
        {stage === "intro" && (
          <>
            <div className="portrait:[grid-area:1/1] portrait:flex portrait:min-h-[calc(100dvh-14px)] portrait:flex-col landscape:contents">
              <div className="relative landscape:contents">
                <div className="play-shade absolute inset-x-0 top-0 -bottom-16 landscape:bottom-0" aria-hidden="true" />
                <div id="play-intro" className="wrap relative pt-20 pb-1 sm:pt-28 sm:pb-6 landscape:pt-24 landscape:pb-0 sideways:pt-[72px]">
                  <div className="flex max-w-[33rem] flex-col items-start landscape:max-w-[min(33rem,46vw)] sideways:max-w-[54vw] [&_p]:text-pretty">
                    <h1 className="display m-0 text-[clamp(38px,11.4vw,44px)] sm:text-[clamp(44px,6vw,80px)] landscape:text-[clamp(36px,min(5.6vw,12vh),80px)] sideways:text-[32px]">{checking ? t.check.h : t.h[set.theme]}</h1>
                    <p className={cn("m-0 mt-3 leading-normal sm:mt-4 sideways:mt-2", set.large ? "text-[clamp(22px,2vw,26px)]" : "text-[clamp(18px,1.6vw,21px)]")}>{checking ? t.check.lede : sentences(lamps ? t.lede : t.ledeOther).slice(1).join(" ")}</p>
                    <div className="mt-6 flex flex-wrap items-center gap-2.5 max-sm:w-full sm:mt-7 sm:gap-3 sideways:mt-4">
                      <Button id="play-start" size="xl" variant="flame" className="max-sm:w-full sm:min-w-44" onClick={begin}>{checking ? t.check.start : t.start}</Button>
                      <HearIt t={t} talking={talking} onHear={hear} className="max-sm:h-12 max-sm:w-full" />
                      <HeadsetDoor lang={lang} check={checking} className="max-sm:w-full" />
                    </div>
                    {family.page && <WeekLine page={family.page} lang={lang} />}
                    {fresh && <p id="play-whose" className="m-0 mt-5 max-w-full text-[21px] leading-snug font-semibold break-words">{STRINGS[lang].practiceOf(fresh.name)}</p>}
                    {!waiting && (
                      <fieldset id="play-side" aria-describedby={unsure ? "side-b" : otherSide ? "side-other" : undefined} className="m-0 mt-5 border-0 p-0 sm:mt-6">
                        <legend className="mb-1.5 p-0 text-[17px]">{t.sideH}</legend>
                        <div className="flex items-center gap-3 sm:gap-4">
                          <div className="seg shrink-0">
                            {(["L", "R"] as Side[]).map((v) => <label key={v}><input type="radio" name="missed-side" value={v} checked={set.side === v} onChange={() => change({ side: v })} /><span>{v === "L" ? t.left : t.right}</span></label>)}
                          </div>
                          {unsure && <span id="side-b" className="min-w-0 text-[16px] leading-snug text-balance text-night-muted">{t.sideB}</span>}
                        </div>
                        {otherSide && <p id="side-other" className="m-0 mt-3 rounded-2xl bg-night-raised px-4 py-3 text-[17px] leading-snug">{t.sideOther(otherSide)}</p>}
                      </fieldset>
                    )}
                    {(waiting || checking) && (
                      <p id="play-chosen" className="m-0 mt-5 text-[17px] leading-normal">
                        {waiting && <>{checking ? t.check.asked : waiting.eased ? t.eased : t.chosen(presetName(waiting.preset, lang), waiting.hintDelayS)}{" "}</>}
                        <button id="play-usual" type="button" className="cursor-pointer rounded-sm border-0 bg-transparent p-0 text-link underline underline-offset-4 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => { if (checking) { practise(); return; } family.drop(); document.getElementById("play-start")?.focus(); }}>{checking ? t.check.usual : t.usual}</button>
                      </p>
                    )}
                    {checking && <p id="play-beside" className="m-0 mt-5 text-[16px] leading-normal text-night-muted">{t.check.beside}</p>}
                    {waits.length > 0 && <p id="play-unsaved" className="m-0 mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[17px] leading-normal"><span>{t.unsaved(waits.length)}</span><Button id="play-last" variant="night" className="h-12" onClick={() => seeAgain(waits[0])}>{t.see}</Button></p>}
                    <p id="play-care" className="m-0 mt-4 text-[16px] leading-normal text-night-muted sm:mt-5">{t.care} <a href="/docs/safety">{t.careLink}</a></p>
                  </div>
                </div>
              </div>
              {/* On a phone it stands at the foot of the first screen, under the lamps, so that they're seen to follow. */}
              {head.can && !drawing && (
                <div className="play-foot relative portrait:mt-auto portrait:pt-14 portrait:pb-5">
                  <div className="wrap"><HeadSwitch t={t.head} state={head.state} on={head.on} onSet={head.set} turn={cx / REACH} className="landscape:mt-4" /></div>
                </div>
              )}
            </div>
            {!checking && <TableDock title={t.onTable} value={set.theme} onChange={(theme) => change({ theme })} className="z-10 mx-auto mb-5 w-max landscape:absolute landscape:right-[4vw] landscape:bottom-7 landscape:mb-0 sideways:static sideways:ml-2 md:sideways:ml-8 portrait:relative portrait:[grid-area:2/1] portrait:max-w-[calc(100vw-24px)]" />}
            <div className="wrap relative portrait:[grid-area:3/1] portrait:pt-2 portrait:pb-10 landscape:pb-10">
              {!checking && set.cueMode !== "light" && <p className="m-0 mt-2 flex gap-2.5 text-[16px] leading-normal text-night-muted landscape:max-w-[min(33rem,46vw)]"><Bell className="mt-0.5 size-5 shrink-0" aria-hidden="true" />{t.sound(set.side)}</p>}
              <ShareAlong own={along} lang={lang} open={card} onOpen={setCard} className="mt-6" />
            </div>
          </>
        )}

        {playing && (
          <>
            <h1 className="sr-only">{t.h[set.theme]}</h1>
            <p id="play-says" aria-live="assertive" className={cn("pointer-events-none absolute z-10 m-0 flex text-center", ended ? "inset-0 animate-[fade-in_.3s_ease-out] flex-col items-center justify-center gap-2 bg-[rgb(23_10_38/0.84)] px-6 tiny:px-3" : "inset-x-4 top-[78px] justify-center lg:top-5 sideways:top-5 zoomed:top-[72px] tiny:inset-x-1.5 tiny:top-[60px]", (!words || paused) && "opacity-0")}>
              {ended ? sentences(words).map((s) => <Fragment key={s}><span className="display text-[clamp(34px,5vw,56px)] leading-tight text-balance tiny:text-[26px]">{s}</span> </Fragment>) : words && <span className={cn("flex max-w-[34rem] items-center gap-2.5 rounded-3xl bg-[rgb(23_10_38/0.86)] px-6 py-3.5 leading-snug font-semibold text-balance lg:mx-76 sideways:mx-38 zoomed:mx-0 zoomed:px-4 zoomed:py-1.5 zoomed:leading-tight tiny:rounded-2xl tiny:px-2.5 tiny:py-1.5 tiny:leading-tight", set.large ? "text-[clamp(23px,2.6vw,31px)] zoomed:text-[19px] tiny:text-[18px]" : "text-[clamp(19px,2vw,24px)] zoomed:text-[17px] tiny:text-[16px]")}>{cue !== "none" && <Bell className="size-5 shrink-0 text-flame" aria-hidden="true" />}<span>{sentences(words).map((s, i) => <Fragment key={s}>{i > 0 && " "}<span className="inline-block">{s}</span></Fragment>)}</span></span>}
            </p>
            <p id="play-picked" aria-live="assertive" className="sr-only">{told}</p>
            {!paused && !over && (
              <>
                {/* Between the two arrows; where there's no room for it there, in the words' own place while nothing else is said. */}
                {byKeys && !halving && !enough && <p id="play-keys" aria-hidden="true" className={cn("pointer-events-none absolute inset-x-4 top-[78px] z-10 m-0 flex justify-center sm:inset-x-26 sm:top-auto sm:bottom-5 sm:min-h-[72px] sm:items-center sideways:inset-x-38 sideways:top-5 sideways:bottom-auto sideways:min-h-0 zoomed:inset-x-4 zoomed:top-[72px]", words && "max-sm:hidden sideways:hidden")}><span className="rounded-3xl bg-[rgb(23_10_38/0.86)] px-5 py-2.5 text-center text-[17px] leading-snug text-balance">{sentences(t.table).slice(1).join(" ")}</span></p>}
                {/* Pause stands alone, on the side they notice. Finishing is in there: beside it, a hand that shakes ended rounds by
                    mistake, and a round ends by itself too. A check doesn't, so there Done is the outer one, and bright. */}
                <div className={cn("absolute top-4 z-20 flex flex-wrap gap-2 sm:top-5 tiny:top-1.5 tiny:*:min-h-12 tiny:*:px-3.5", mirrored ? "left-4 sm:left-5 tiny:left-1.5" : "right-4 flex-row-reverse sm:right-5 tiny:right-1.5", "sideways:flex-col")}>
                  {stage === "practice" ? !lit.size && <Button id="play-skip" variant="night" size="lg" className="bg-[rgb(23_10_38/0.72)]" onClick={startRound}>{t.skip}</Button>
                    : <Button id="play-pause" variant="night" size="lg" className="bg-[rgb(23_10_38/0.72)]" aria-keyshortcuts="P" onClick={togglePause}><Pause className="!size-5" />{t.pause}</Button>}
                  {stage === "task" && checking && <Button id="play-done" variant="flame" size="lg" className="-order-1" onClick={finish}>{t.check.done}</Button>}
                </div>
                <WatchedSign own={along} lang={lang} className={cn("absolute bottom-[104px] z-20", mirrored ? "left-4 sm:left-5" : "right-4 sm:right-5")} />
                {halving ? (
                  <div lang="en" className="absolute inset-x-4 bottom-5 z-20 flex justify-center gap-2">
                    {lines.some((l) => l.mark !== null) && <Button id="bisect-undo" variant="night" size="lg" aria-keyshortcuts="Backspace" onClick={() => { undoMark(); if (lines.filter((l) => l.mark !== null).length < 2) toTable(); }}><Undo2 />Undo last mark</Button>}
                    <Button id="bisect-skip" variant="night" size="lg" onClick={() => { engine.current?.finish(now()); toTable(); }}>Skip to the table</Button>
                  </div>
                ) : stage === "task" && enough && <div className="pointer-events-none absolute inset-x-[92px] bottom-5 z-20 flex h-[72px] items-center justify-center tiny:inset-x-1.5 tiny:bottom-[68px] tiny:h-12"><Button id="play-enough" size="xl" variant="flame" className="pointer-events-auto max-w-full px-7" onClick={finish}>{t.check.done}</Button></div>}
                {stage === "task" && !halving && (["L", "R"] as Side[]).map((s) => {
                  const end = s === "L" ? cx <= -REACH + 0.01 : cx >= REACH - 0.01, bright = lead === s;
                  return (
                    <button key={s} id={`look-${s === "L" ? "left" : "right"}`} type="button" aria-label={s === "L" ? t.lookL : t.lookR} aria-disabled={end} data-bright={bright || undefined} onClick={() => turn(s === "L" ? -7 : 7)}
                      className={cn("absolute bottom-5 z-20 grid size-[72px] cursor-pointer place-items-center rounded-full border-2 transition-[opacity,background-color,color,border-color] duration-300 outline-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring tiny:bottom-1.5 tiny:size-14", bright ? "border-marigold bg-marigold text-[#2a1140]" : "border-white/38 bg-[rgb(23_10_38/0.72)] text-white hover:border-white hover:bg-[rgb(23_10_38/0.9)]", s === "L" ? "left-4 sm:left-5 tiny:left-1.5" : "right-4 sm:right-5 tiny:right-1.5", end && "opacity-35")}>
                      {s === "L" ? <ChevronLeft className="size-9" aria-hidden="true" /> : <ChevronRight className="size-9" aria-hidden="true" />}
                    </button>
                  );
                })}
              </>
            )}
            {paused && (
              <Over id="paused" role="dialog" labelled="paused-h" described="paused-rule" onKeyDown={(e) => { if (["p", "P", "Escape"].includes(e.key)) { e.preventDefault(); togglePause(); } }}>
                <h2 id="paused-h" className="display m-0 text-[clamp(34px,5vw,52px)] leading-tight">{t.paused}</h2>
                <p id="paused-rule" className={cn("m-0 max-w-[34rem] leading-snug font-semibold text-balance", set.large ? "text-[clamp(26px,3vw,34px)]" : "text-[clamp(21px,2.3vw,26px)]")}>{t.h[set.theme]} {lamps ? t.leave : t.leaveOther}</p>
                <p className="m-0 text-[19px] text-night-muted">{theirs ? w.did.pause : t.pausedB}</p>
                <div className="mt-3 flex flex-wrap justify-center gap-3">
                  <Button id="play-resume" size="xl" variant="flame" onClick={togglePause}><PlayIcon className="!size-5" />{t.on}</Button>
                  <Button id="play-finish" size="xl" variant="night" onClick={finish}>{t.finish}</Button>
                </div>
                <AloudSwitch t={t} on={set.aloud} onSet={(on) => { change({ aloud: on }); if (on) voice().say(t.pausedB); else voice().hush(); }} />
                {head.can && !drawing && <HeadSwitch t={t.head} state={head.state} on={head.on} onSet={head.set} turn={cx / REACH} className="mt-6 text-left" />}
                {along.watching > 0 && <p id="along-paused" className="m-0 flex flex-wrap items-center justify-center gap-x-4 text-[18px]" role="status">{w.watching(along.watching)}<Button variant="ghost" size="lg" onClick={() => along.close()}><EyeOff />{w.stop}</Button></p>}
              </Over>
            )}
          </>
        )}

        {stage === "feel" && <Feel t={t} comfort={comfort} onFelt={felt} onSee={see} onSlip={slipped} next={goesOn ? t.again : undefined} onEnough={goesOn ? stopHere : undefined}
          over={flows && session && (
            <>
              <div className="w-[clamp(88px,21svh,230px)] sideways:w-[40svh]"><Flower petals={flowerOf(session)} blooms={!calm} className="aspect-square" /></div>
              <p id="feel-found" className="m-0 max-w-[30ch] text-[clamp(20px,2.2vw,26px)] leading-snug font-semibold text-balance">{sentenceOf(t, session)}</p>
              {step && <p id="feel-step" className="m-0 -mt-2 text-[17px] text-night-muted">{step === "more" ? t.more : t.fewer}</p>}
            </>
          )} />}

        {stage === "check" && check && (
          <Over id="sound-check" lang="en">
            <h2 id="check-h" tabIndex={-1} className="display m-0 text-[clamp(28px,4vw,42px)] leading-tight outline-none">Sound check: bell {check.answers.length + 1} of {check.order.length}</h2>
            <p className="m-0 max-w-[36rem] text-[18px] text-night-muted">Where did the bell come from? Say what you heard, not what you expect. This helps choose the hint; it isn't a hearing test.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-3" role="group" aria-label="Where did the bell come from?">
              <Button id="check-left" size="xl" variant="night" className="bg-[rgb(23_10_38/0.55)]" onClick={() => heard("L")}>Left</Button>
              <Button id="check-none" size="xl" variant="night" className="bg-[rgb(23_10_38/0.55)]" onClick={() => heard(null)}>Didn't hear it</Button>
              <Button id="check-right" size="xl" variant="night" className="bg-[rgb(23_10_38/0.55)]" onClick={() => heard("R")}>Right</Button>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="ghost" onClick={() => ringCheck(check.order, check.answers.length)}><Bell />Ring it again</Button>
              <Button variant="ghost" onClick={leaveCheck}>Cancel</Button>
            </div>
          </Over>
        )}

        {stage === "result" && session && (
          <Result key={session.sessionId} session={session} comfort={comfort} step={step} lang={lang} known={family.page?.patient.name} saved={family.page?.sessions} amount={amountFor(family.page)} calm={calm} onAgain={due ? home : checking ? practise : again} went={flows && !older && session && goes.current && isKept(session.sessionId) ? goes.current.name : undefined} done={enoughToday}
            trial={feeling && !older} onKept={older || checking || feeling ? undefined : (to) => { goes.current = to; }} checkBefore={lastCheck} older={older} due={due} onTried={tried} onSee={seeAgain}
            things={!checking && <TableDock title={t.onTable} value={kept.theme} onChange={(theme) => change({ theme })} className="items-start bg-transparent p-0 shadow-none" />}
            table={simple ? null : tablePicture} replay={drawing ? undefined : search.replay} missed={found < whole}
            note={feeling && !older && (
              <Alert variant="warn" id="neglect-explained" lang="en"><Eye aria-hidden="true" /><NeglectNote session={session} strong={set.neglect === "strong"} one={ob.one} /></Alert>
            )} />
        )}
      </main>
      <SettingsSheet open={sheet} onOpenChange={setSheet} value={kept} onChange={change} chosen={waiting?.stands ? "every" : !!waiting} live={live} onCheck={startCheck} checked={checked} onFixed={checking ? undefined : () => { setSheet(false); setPicked("check"); }} />
    </div>
    </LangContext.Provider>
  );
}

function NeglectNote({ session, strong, one }: { session: SessionJson; strong: boolean; one: string }) {
  const right = session.settings.side === "R", sw = right ? "right" : "left", other = right ? "left" : "right";
  const missed = right ? session.near.rightTotal - session.near.rightHits : session.near.leftTotal - session.near.leftHits;
  return (
    <span>
      With Feel neglect on, the {sw} of what you looked at faded and your view kept sliding back to the {other}{strong ? `; the ${sw} half of each ${one} slipped away, and the bell from the ${sw} was faint` : ""}.{" "}
      {missed > 0 ? `You left ${missed} on the ${sw}, probably without feeling that anything was missing.` : `You still found everything on the ${sw}: that took deliberate turning.`} For many people after a stroke on the {other} side of the brain, that is every day. This round isn’t kept: it was yours, not theirs.
    </span>
  );
}
