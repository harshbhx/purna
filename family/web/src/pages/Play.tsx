// /play: the practice table in a browser, on the same engine the Lens runs (Assets/Scripts/Core).
// The glasses only show about 37 cm of a 70 cm table at once, so here too only a window of the table
// shows its items; move the mouse (or drag, or press the arrow keys) to turn your head. Stall with
// whole items still dark on the neglected side and the bell rings from that side. Optional: a line
// halving warm-up first, look-to-light instead of a pinch, large and clear items, a stronger "Feel
// neglect", and a pause at any time. Before starting, a 20-second sound check can suggest how the hint
// should reach you (bell and beam, or the beam alone), and the wait before a hint can follow your own pace. Afterwards the replay, the attention map, the report and a
// one-tap "how did that feel?", as the family and the therapist would see them.
import { Bell, ChevronDown, Ear, Eye, Pause, Play as PlayIcon, RotateCcw, SkipForward, Stethoscope, Undo2, Volume2 } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { AppHeader } from "@/components/purna/app-header";
import { TableItem } from "@/components/purna/night-table";
import { Replay } from "@/components/purna/replay";
import { SkipLink } from "@/components/purna/skip-link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { HowItWorks } from "@/components/purna/how-it-works";
import { OBJECTS, sideWord } from "@/lib/objects";
import { SpotTheWhole } from "@/components/purna/spot-the-whole";
import { BELL_WORDS, bisectWords, CUE_WORDS, measures } from "@/lib/session";
import type { SessionJson } from "@/lib/types";
import type { BisectLine } from "../../../../Assets/Scripts/Core/Bisect";
import { makeSessionId, PurnaEngine } from "../../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_GAIN, DWELL_S, type BellVolume, type HandChoice, type Comfort, type CueMode, type Item, type Preset, type Side, type Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { simpleLine } from "../../../../Assets/Scripts/Core/Report";
import { scoreSoundCheck, soundCheckPlan, soundCheckWords, type SoundAnswer, type SoundCheckResult } from "../../../../Assets/Scripts/Core/SoundCheck";
import bellUrl from "../../../../Assets/Audio/bell.wav?url";
import lightUrl from "../../../../Assets/Audio/light.wav?url";
import tickUrl from "../../../../Assets/Audio/tick.wav?url";

const W = 70, D = 45;
/** Distance from the eyes to the table's centre line, cm (docs/02-DESIGN.md §2). */
const DIST = 65;
/** How much of the table the glasses show at once: 2 · 65 · tan(16°) ≈ 37 cm for SPECS' ~32° width. */
const VIEW = 37;
/** How far the head can turn here, as the centre of the view in cm. */
const REACH = 20;
const BEAM_OPACITY = [0, 0.35, 0.6, 0.9];
export const PLAYED_KEY = "purna.played";
/** Practice in this browser tab so far (seconds), for the "time for a break" suggestion. */
export const ACTIVE_KEY = "purna.activeS";

type Stage = "setup" | "check" | "task" | "done";
type View = "glasses" | "top";
export type NeglectLevel = "off" | "mild" | "strong";

// three.js only downloads when the glasses view opens.
const GlassesView = lazy(() => import("@/components/purna/glasses-view"));

/** True when the browser can draw the 3D glasses view. */
function canDraw3d(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

/** Head yaw for a view centred at x cm on the table (positive = turned left). */
export const yawFor = (cx: number) => (Math.atan2(-cx, DIST) * 180) / Math.PI + 0; // + 0 turns -0 into 0

function useSounds() {
  const ctx = useRef<AudioContext | null>(null);
  const buffers = useRef<Record<string, AudioBuffer>>({});
  const unlock = useCallback(async () => {
    if (ctx.current || typeof AudioContext === "undefined") return;
    const c = new AudioContext();
    ctx.current = c;
    await Promise.all(
      Object.entries({ bell: bellUrl, light: lightUrl, tick: tickUrl }).map(async ([k, url]) => {
        try { buffers.current[k] = await c.decodeAudioData(await (await fetch(url)).arrayBuffer()); } catch { /* no sound is fine */ }
      }),
    );
  }, []);
  /** pan: -1 = fully left speaker, +1 = fully right. gain: 1 = as recorded. */
  const play = useCallback((name: "bell" | "light" | "tick", pan: number, gain = 1) => {
    const c = ctx.current, b = buffers.current[name];
    if (!c || !b) return;
    const src = c.createBufferSource();
    src.buffer = b;
    const p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(g).connect(p).connect(c.destination);
    src.start();
  }, []);
  useEffect(() => () => { void ctx.current?.close(); }, []);
  return { unlock, play };
}

const readActive = () => { try { return Number(sessionStorage.getItem(ACTIVE_KEY)) || 0; } catch { return 0; } };

/** Pointer position on an SVG in its own (table, cm) coordinates. */
function svgPoint(ev: MouseEvent<SVGSVGElement>): { x: number; y: number } | null {
  const svg = ev.currentTarget;
  const m = svg.getScreenCTM();
  if (!m) return null;
  const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
  return { x: pt.x, y: pt.y };
}

export function Play() {
  const [stage, setStage] = useState<Stage>("setup");
  const [preset, setPreset] = useState<Preset>("easy");
  const [neglect, setNeglect] = useState<NeglectLevel>("off");
  const [side, setSide] = useState<Side>("L");
  const [theme, setTheme] = useState<Theme>("lamps");
  const [bisect, setBisect] = useState(false);
  const [dwell, setDwell] = useState(false);
  const [large, setLarge] = useState(false);
  const [cueMode, setCueMode] = useState<CueMode>("both");
  const [adaptive, setAdaptive] = useState(true);
  const [alertTone, setAlertTone] = useState(false);
  const [bellVolume, setBellVolume] = useState<BellVolume>("normal");
  const [hand, setHand] = useState<HandChoice>("either");
  const [simple, setSimple] = useState(false);
  const [check, setCheck] = useState<{ order: Side[]; answers: SoundAnswer[] } | null>(null);
  const [checkResult, setCheckResult] = useState<SoundCheckResult | null>(null);
  const ob = OBJECTS[theme];
  const sw = sideWord(side);
  const other = side === "R" ? "left" : "right";
  const [has3d] = useState(canDraw3d);
  const [settingsOpen, setSettingsOpen] = useState(false);   // stays open across the sound check
  const [view, setView] = useState<View>(() => (canDraw3d() ? "glasses" : "top"));
  const [cx, setCx] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [, setFrame] = useState(0);
  const [phase, setPhase] = useState<string>("setup");
  const [beam, setBeam] = useState(3);
  const [cue, setCue] = useState<"none" | "hint1" | "hint2" | "centre">("none");
  const [caption, setCaption] = useState("");
  const [paused, setPaused] = useState(false);
  const [breakDue, setBreakDue] = useState(false);
  const [marker, setMarker] = useState<number | null>(null);
  const [dwellP, setDwellP] = useState(0);
  const [session, setSession] = useState<SessionJson | null>(null);
  const [comfort, setComfortState] = useState<Comfort | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const engine = useRef<PurnaEngine | null>(null);
  const t0 = useRef(0);
  const cxRef = useRef(0);
  const started = useRef("");
  const lastInput = useRef(0);
  const hover = useRef<{ id: number; since: number } | null>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const { unlock, play } = useSounds();
  const now = () => (performance.now() - t0.current) / 1000;

  const saveSession = useCallback((s: SessionJson, replaceFirst: boolean) => {
    try {
      const prev = JSON.parse(sessionStorage.getItem(PLAYED_KEY) || "[]") as SessionJson[];
      const rest = replaceFirst && prev[0]?.sessionId === s.sessionId ? prev.slice(1) : prev;
      sessionStorage.setItem(PLAYED_KEY, JSON.stringify([s, ...rest].slice(0, 9)));
    } catch { /* private mode */ }
  }, []);

  const finishTask = useCallback(() => {
    const e = engine.current;
    if (!e) return;
    const s = e.report(started.current, makeSessionId(Date.now(), Math.random())) as SessionJson;
    try { sessionStorage.setItem(ACTIVE_KEY, String(Math.round(readActive() + e.activeSeconds(now())))); } catch { /* fine */ }
    setSession(s);
    setComfortState(null);
    setStage("done");
    setPaused(false);
    saveSession(s, false);
  }, [saveSession]);

  function start() {
    void unlock(); // sounds load in the background; the table never waits for them
    const e = new PurnaEngine({
      seed: Math.floor(Math.random() * 1e6), preset, hintDelayS: 6, drift: false, far: false, side, theme,
      bisect, large, input: dwell ? "dwell" : "pinch", priorActiveS: readActive(), cueMode, adaptiveDelay: adaptive, alertTone, bellVolume, hand,
      feedback: simple ? "simple" : "replay",
    });
    if (checkResult) e.setSoundCheck(checkResult);
    engine.current = e;
    t0.current = performance.now();
    started.current = new Date().toISOString();
    cxRef.current = 0;
    lastInput.current = 0;
    hover.current = null;
    setCx(0);
    const f = e.start(0);
    setPhase(f.phase);
    setMarker(null);
    setSession(null);
    setBreakDue(false);
    setPaused(false);
    setStage("task");
    setCaption("");
    setSel(null);
  }

  // The sound check: six bells, three from each side in a random order; say where each came from.
  // Strong Feel neglect dulls the neglected side here too, as it does during the task.
  const bellGain = (from: Side) => BELL_GAIN[bellVolume] * (large ? 1.7 : 1) * (neglect === "strong" && from === side ? 0.4 : 1);
  const ringCheck = (order: Side[], i: number) => { if (i < order.length) play("bell", order[i] === "R" ? 1 : -1, bellGain(order[i])); };
  function startCheck() {
    void unlock().then(() => {
      const order = soundCheckPlan(Math.floor(Math.random() * 1e6));
      setCheck({ order, answers: [] });
      setCheckResult(null);
      setStage("check");
      window.setTimeout(() => ringCheck(order, 0), 700);
    });
  }
  function answerCheck(a: SoundAnswer) {
    if (!check) return;
    const answers = [...check.answers, a];
    if (answers.length >= check.order.length) {
      const r = scoreSoundCheck(check.order, answers, side);
      setCheck(null);
      setCheckResult(r);
      setCueMode(r.suggested);
      setStage("setup");
      return;
    }
    setCheck({ ...check, answers });
    window.setTimeout(() => ringCheck(check.order, answers.length), 700);
  }

  // Put keyboard focus on the table once it's on screen, so the arrow keys turn the head straight away.
  useEffect(() => {
    if (stage === "task") tableRef.current?.focus();
    if (stage === "done") document.getElementById("result-h")?.focus();
    if (stage === "check") document.getElementById("check-h")?.focus();
    if (stage === "setup" && checkResult) document.getElementById("check-result")?.focus();
  }, [stage]);

  const turnTo = (x: number) => {
    const v = Math.max(-REACH, Math.min(REACH, x));
    cxRef.current = v;
    setCx(v);
  };

  // The frame loop: feed the engine the time and head yaw, react to hints, end when the engine says so.
  useEffect(() => {
    if (stage !== "task") return;
    let raf = 0;
    let hintTimer = 0;
    let last = now();
    const loop = () => {
      const e = engine.current!;
      const t = now();
      const dt = Math.min(0.1, t - last);
      last = t;
      const f = e.tick(t, yawFor(cxRef.current));
      setBeam(f.beamLevel);
      setPhase(f.phase);
      if (f.breakDue) setBreakDue(true);
      if (!f.paused && f.phase === "near") {
        // Feel neglect: attention drifts back toward the easy side whenever you stop actively turning.
        if (neglect !== "off" && t - lastInput.current > 1.2) {
          const pull = (neglect === "strong" ? 3 : 1.5) * dt * (side === "R" ? -1 : 1);
          turnTo(cxRef.current + pull);
        }
        // Look to light: holding the pointer (your gaze, here) on an item for DWELL_S lights it.
        const h = hover.current;
        if (h && e.settings.input === "dwell") {
          const p = (t - h.since) / DWELL_S;
          setDwellP(Math.min(1, p));
          if (p >= 1) {
            const it = e.items("near").find((i) => i.id === h.id);
            hover.current = { id: h.id, since: Infinity };
            if (it) pinch(it);
          }
        } else setDwellP(0);
      }
      const hs = f.cueSide === "R" ? "right" : "left";
      // Strong Feel neglect also dulls sound from the neglected side, as auditory neglect can.
      const ring = () => play("bell", f.cueSide === "R" ? 1 : -1, BELL_GAIN[e.settings.bellVolume] * (large ? 1.7 : 1) * (neglect === "strong" ? 0.4 : 1));
      if (f.cue === "hint1" && f.cueCentre) {
        // A centre tone: the same bell from the middle, with no direction and no beam (alerting, not orienting).
        play("bell", 0, BELL_GAIN[e.settings.bellVolume] * (large ? 1.7 : 1));
        setCue("centre");
        setCaption("A bell rings from the middle.");
        window.clearTimeout(hintTimer);
        hintTimer = window.setTimeout(() => setCue("none"), 1400);
      } else if (f.cue === "hint1") {
        if (f.cueSound) ring();
        setCue("hint1");
        setCaption(f.cueSound ? `A bell rings from your ${hs}.` : `The beam pulses on your ${hs}.`);
        window.clearTimeout(hintTimer);
        hintTimer = window.setTimeout(() => setCue("none"), 1400);
      } else if (f.cue === "hint2") {
        if (!f.cueLight) ring();
        setCue("hint2");
        setCaption(f.cueLight ? `The beam sweeps from the ${hs}.` : `The bell rings again from your ${hs}.`);
        window.clearTimeout(hintTimer);
        hintTimer = window.setTimeout(() => setCue("none"), 3000);
      }
      if (e.phase === "replay" || e.phase === "report") return finishTask();
      setFrame((n) => n + 1);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(hintTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, play, finishTask, neglect, side, large]);

  const touched = () => { lastInput.current = now(); };

  function togglePause() {
    const e = engine.current;
    if (!e || stage !== "task") return;
    const f = paused ? e.resume(now()) : e.pause(now());
    setPaused(f.paused);
    setCue("none");
    if (!f.paused) tableRef.current?.focus();
  }

  function onPointer(ev: PointerEvent<HTMLDivElement>) {
    if (stage !== "task" || paused) return;
    // The glasses view handles its own pointer: drag or point at an edge to look around, click to pinch.
    if (view === "glasses" || phase === "bisect") return;
    if (ev.pointerType !== "mouse" && ev.buttons === 0) return;
    touched();
    const r = ev.currentTarget.getBoundingClientRect();
    turnTo(((ev.clientX - r.left) / r.width - 0.5) * 2 * REACH * 1.15);
  }

  const lines: BisectLine[] = engine.current && stage === "task" ? engine.current.bisectLines() : [];
  const lineIdx = phase === "bisect" ? lines.findIndex((l) => l.mark === null) : -1;
  const line = lineIdx >= 0 ? lines[lineIdx] : null;

  // Each new line starts its marker at alternating ends, so the starting point can't pull the answer.
  const restoreMarker = useRef<number | null>(null);
  useEffect(() => {
    if (line && restoreMarker.current !== null) setMarker(restoreMarker.current);
    else if (line) setMarker(lineIdx % 2 === 0 ? line.x0 : line.x1);
    restoreMarker.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lineIdx]);

  // Marks can be corrected: clicking a line that is already marked moves its mark, and Undo (or
  // Backspace) takes back the latest one. People new to a mouse or a pinch misplace marks.
  function markLine(x: number, index = lineIdx) {
    const e = engine.current;
    const l = lines[index];
    if (!e || !l || paused) return;
    const clamped = Math.max(l.x0 - 4, Math.min(l.x1 + 4, x));
    if (e.mark(now(), index, clamped) === "marked") play("tick", clamped / 35);
    setFrame((n) => n + 1);
  }

  function undoMark() {
    const e = engine.current;
    if (!e || paused) return;
    const old = lines.length ? lines[e.undoMark(now())]?.mark ?? null : null;
    restoreMarker.current = old; // the marker starts where the mark was, ready to nudge
    setFrame((n) => n + 1);
  }

  /** The line a click at depth y is meant for: an already-marked line it lands on, else the current one. */
  function lineAt(y: number): number {
    let best = lineIdx;
    let bestD = 2.5;
    lines.forEach((l, i) => {
      const d = Math.abs(l.u - y);
      if (l.mark !== null && d < bestD) {
        best = i;
        bestD = d;
      }
    });
    if (lineIdx >= 0 && Math.abs(lines[lineIdx].u - y) <= bestD) return lineIdx;
    return best;
  }

  function onKey(ev: KeyboardEvent<HTMLDivElement>) {
    if (stage !== "task") return;
    if (ev.key === "p" || ev.key === "P") { togglePause(); ev.preventDefault(); return; }
    if (paused) return;
    touched();
    if (phase === "bisect" && (ev.key === "Backspace" || ev.key === "z" || ev.key === "Z")) {
      undoMark();
      ev.preventDefault();
      return;
    }
    if (phase === "bisect" && line) {
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
        const step = ev.shiftKey ? 0.2 : 1;
        setMarker((m) => Math.max(line.x0 - 4, Math.min(line.x1 + 4, (m ?? line.x0) + (ev.key === "ArrowLeft" ? -step : step))));
        ev.preventDefault();
      } else if (ev.key === "Enter" || ev.key === " ") {
        if (marker !== null) markLine(marker);
        ev.preventDefault();
      }
      return;
    }
    if (view === "glasses" && ev.target === ev.currentTarget && ["Enter", " ", "ArrowUp", "ArrowDown"].includes(ev.key)) {
      // In the glasses view, Up and Down pick an item in view (a ring shows which); Enter pinches it.
      const e = engine.current!;
      const seen = e.items("near").filter((it) => Math.abs(it.x - cxRef.current) < VIEW / 2 - 1).sort((a, b) => a.x - b.x || a.u - b.u);
      ev.preventDefault();
      if (!seen.length) return;
      const i = seen.findIndex((it) => it.id === sel);
      if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
        const next = i < 0 ? 0 : (i + (ev.key === "ArrowDown" ? 1 : -1) + seen.length) % seen.length;
        setSel(seen[next].id);
        return;
      }
      const pick = i >= 0 ? seen[i] : seen.slice().sort((a, b) => Math.abs(a.x - cxRef.current) - Math.abs(b.x - cxRef.current))[0];
      setSel(pick.id);
      pinch(pick);
      return;
    }
    if (ev.key === "ArrowLeft" || ev.key === "a") { turnTo(cxRef.current - 4); ev.preventDefault(); }
    if (ev.key === "ArrowRight" || ev.key === "d") { turnTo(cxRef.current + 4); ev.preventDefault(); }
  }

  function pinch(it: Item) {
    const e = engine.current;
    if (!e || stage !== "task") return;
    touched();
    const kind = e.pinch(now(), it.id, yawFor(cxRef.current));
    if (kind === "lit") play("light", it.x / 35);
    else if (kind === "chipped") play("tick", it.x / 35);
    setFrame((n) => n + 1);
  }

  const onHover = (id: number | null) => {
    if (id === null) { hover.current = null; return; }
    if (hover.current?.id !== id) hover.current = { id, since: now() };
  };

  function chooseComfort(c: Comfort) {
    const e = engine.current;
    if (!e || !session) return;
    e.setComfort(c);
    const s = e.report(started.current, session.sessionId) as SessionJson;
    setComfortState(c);
    setSession(s);
    saveSession(s, true);
  }

  const e = engine.current;
  const items = e && stage === "task" ? e.items("near") : [];
  const lit = new Set(e && stage === "task" ? e.litIds("near") : []);
  const sizeCm = e ? e.nearSizeCm : 6;
  const r = sizeCm / 2;
  const viewL = cx - VIEW / 2, viewR = cx + VIEW / 2;
  const inView = (x: number) => x > viewL + 1 && x < viewR - 1;
  const yaw = Math.round(yawFor(cx));
  const ms = useMemo(() => (session ? measures(session) : []), [session]);
  const leftAttention = session?.head.attention ? Math.round(session.head.attention.slice(0, 7).reduce((a, b) => a + b, 0) * 100) : null;
  const missedOnSide = session ? (side === "R" ? session.near.rightTotal - session.near.rightHits : session.near.leftTotal - session.near.leftHits) : 0;
  const fadeTo = neglect === "strong" ? 0.62 : 0.5;
  // Bell only: the caption still says what happened, but the table shows no beam pulse or sweep.
  const seenCue: "none" | "hint1" | "hint2" = (e && e.settings.cueMode === "sound") || cue === "centre" ? "none" : cue;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <SkipLink />
      <AppHeader>
        <Button variant="ghost" size="sm" asChild><a href="/docs#safety" className="no-underline">Safety</a></Button>
      </AppHeader>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden">
        <div className="absolute -top-40 left-[-12%] h-[520px] w-[60%] rounded-full bg-[radial-gradient(closest-side,var(--glow),transparent)] blur-3xl" />
        <div className="absolute -top-48 right-[-10%] h-[460px] w-[50%] rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--right)_22%,transparent),transparent)] blur-3xl" />
      </div>
      <main id="main" tabIndex={-1} className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col gap-7 px-4 py-10 outline-none sm:px-5 md:py-14">
        <div>
          <h1 className="display m-0 text-[40px] leading-[1.02] font-semibold md:text-[56px]">Try the table yourself</h1>
          <p className="m-0 mt-3 max-w-[62ch] text-[18px] leading-relaxed text-muted-foreground">
            A round in your browser, on the same engine as the glasses. No glasses needed: watch the clip, then press Start.
          </p>
        </div>

        {stage === "setup" && (
          <Card id="play-setup" className="lamp-edge border-transparent shadow-[var(--raise)]">
            <CardContent className="flex flex-col gap-6 pt-6">
              <HowItWorks ob={ob} side={side} cueMode={cueMode} view={view} />
              <SpotTheWhole theme={theme} gap={side} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button id="play-start" size="lg" onClick={start}><PlayIcon />Start</Button>
                <span className="text-[14px] text-muted-foreground">About four minutes.{cueMode !== "light" ? ` Headphones help: the bell comes from your ${sw}.` : ""} Pause any time.</span>
              </div>
              <Collapsible id="play-settings" open={settingsOpen} onOpenChange={setSettingsOpen}>
                <CollapsibleTrigger className="group flex h-11 w-full items-center justify-between rounded-xl border border-border px-3.5 text-[15px] font-medium hover:bg-muted">
                  Settings for the therapist<ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                </CollapsibleTrigger>
                <CollapsibleContent className="flex flex-col gap-5 pt-5">
                  <p className="m-0 max-w-[64ch] text-[13.5px] text-muted-foreground">The defaults suit a first round. A therapist can change the level, the side, the hint and the timing here; on the glasses, they set these from their own page.</p>
                  <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                    <legend className="mb-2 text-[14px] font-medium">Level</legend>
                    <div className="seg">
                      {(["easy", "standard", "hard", "dense"] as Preset[]).map((p) => (
                        <label key={p}><input type="radio" name="play-preset" value={p} checked={preset === p} onChange={() => setPreset(p)} /><span>{p[0].toUpperCase() + p.slice(1)}</span></label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                    <legend className="mb-1 text-[14px] font-medium">Which side is harder to notice?</legend>
                    <p className="m-0 mb-1.5 max-w-[62ch] text-[13px] text-muted-foreground">Left after a stroke on the right side of the brain (more common); right after a stroke on the left side. Hints, the beam and Feel neglect follow your choice.</p>
                    <div className="seg">
                      <label><input type="radio" name="play-side" value="L" checked={side === "L"} onChange={() => setSide("L")} /><span>Left</span></label>
                      <label><input type="radio" name="play-side" value="R" checked={side === "R"} onChange={() => setSide("R")} /><span>Right</span></label>
                    </div>
                  </fieldset>
                  <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                    <legend className="mb-2 text-[14px] font-medium">On the table</legend>
                    <div className="seg">
                      {(["lamps", "cups", "apples"] as Theme[]).map((t) => (
                        <label key={t}><input type="radio" name="play-theme" value={t} checked={theme === t} onChange={() => setTheme(t)} /><span>{OBJECTS[t].label}</span></label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                    <legend className="mb-2 text-[14px] font-medium">Hand you'll use</legend>
                    <p className="m-0 text-[12.5px] text-muted-foreground">Each hand can do differently, so the therapist sees which one was used. The glasses record it for every pinch.</p>
                    <div className="seg">
                      {([["L", "Left hand"], ["R", "Right hand"], ["either", "Either hand"]] as [HandChoice, string][]).map(([h, word]) => (
                        <label key={h}><input type="radio" name="play-hand" value={h} checked={hand === h} onChange={() => setHand(h)} /><span>{word}</span></label>
                      ))}
                    </div>
                  </fieldset>
                  {has3d && (
                    <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                      <legend className="mb-2 text-[14px] font-medium">View</legend>
                      <div className="seg">
                        <label><input type="radio" name="play-view" value="glasses" checked={view === "glasses"} onChange={() => setView("glasses")} /><span>Through the glasses (3D)</span></label>
                        <label><input type="radio" name="play-view" value="top" checked={view === "top"} onChange={() => setView("top")} /><span>Top-down</span></label>
                      </div>
                    </fieldset>
                  )}
                  <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                    <legend className="mb-1 text-[14px] font-medium">Feel neglect</legend>
                    <p className="m-0 mb-1.5 max-w-[64ch] text-[13px] text-muted-foreground">
                      A rough simulation for families and judges, not how every person experiences it. <b className="font-medium text-foreground">Mild</b>: the {sw} of whatever you look at fades, and your view keeps drifting back to the {other} whenever you stop turning. <b className="font-medium text-foreground">Strong</b>: also the {sw} half of each {ob.one} slips away, and the bell from the {sw} sounds faint. Nothing seems missing; you just don't notice it.
                    </p>
                    <div className="seg">
                      {(["off", "mild", "strong"] as NeglectLevel[]).map((n) => (
                        <label key={n}><input type="radio" name="play-neglect" value={n} checked={neglect === n} onChange={() => setNeglect(n)} /><span>{n[0].toUpperCase() + n.slice(1)}</span></label>
                      ))}
                    </div>
                  </fieldset>
                  <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
                    <legend className="mb-1 text-[14px] font-medium">How the hint reaches you</legend>
                    <p className="m-0 mb-1.5 max-w-[64ch] text-[13px] text-muted-foreground">
                      Neglect can affect hearing as well as sight, and then a bell from the {sw} may be missed or heard on the wrong side, pulling attention the wrong way. The sound check plays six bells and suggests one; on the glasses, the therapist chooses.
                    </p>
                    <div className="seg">
                      {(["both", "sound", "light"] as CueMode[]).map((m) => (
                        <label key={m}><input type="radio" name="play-cue" value={m} checked={cueMode === m} onChange={() => setCueMode(m)} /><span>{CUE_WORDS[m]}</span></label>
                      ))}
                    </div>
                    {cueMode !== "light" && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span id="play-bell-label" className="text-[13.5px]">Bell loudness</span>
                        <div className="seg" role="radiogroup" aria-labelledby="play-bell-label">
                          {(["soft", "normal", "loud"] as BellVolume[]).map((v) => (
                            <label key={v}><input type="radio" name="play-bell" value={v} checked={bellVolume === v} onChange={() => setBellVolume(v)} /><span>{BELL_WORDS[v]}</span></label>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Button id="check-start" type="button" variant="outline" size="sm" onClick={startCheck}><Ear />Sound check (20 s)</Button>
                      {checkResult && (
                        <p id="check-result" tabIndex={-1} className="m-0 max-w-[60ch] text-[13.5px] outline-none" data-suggested={checkResult.suggested}>{soundCheckWords(checkResult)}</p>
                      )}
                    </div>
                  </fieldset>
                  <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
                    <legend className="mb-1 text-[14px] font-medium">Options</legend>
                    <label className="flex max-w-[64ch] items-start gap-3 text-[14.5px] leading-relaxed">
                      <input id="opt-adaptive" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={adaptive} onChange={(ev) => setAdaptive(ev.target.checked)} />
                      <span><span className="font-medium">Wait at your pace.</span> The hint starts after 6 seconds, then the wait follows how quickly you find things on your own, between 3 and 12 seconds. Off: always 6 seconds.</span>
                    </label>
                    {cueMode !== "light" && (
                      <label className="flex max-w-[64ch] items-start gap-3 text-[14.5px] leading-relaxed">
                        <input id="opt-alert" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={alertTone} onChange={(ev) => setAlertTone(ev.target.checked)} />
                        <span><span className="font-medium">Sometimes a bell from the middle.</span> Every second first hint rings from straight ahead instead of your {side === "R" ? "right" : "left"}, with no beam. It only says "keep looking", not where. Some people find it calming; the report counts these hints apart.</span>
                      </label>
                    )}
                    <label className="flex max-w-[64ch] items-start gap-3 text-[14.5px] leading-relaxed">
                      <input id="opt-bisect" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={bisect} onChange={(ev) => setBisect(ev.target.checked)} />
                      <span><span className="font-medium">Start with line halving.</span> About 30 seconds: mark the middle of five lines. Where you mark shows how far your sense of "centre" has shifted.</span>
                    </label>
                    <label className="flex max-w-[64ch] items-start gap-3 text-[14.5px] leading-relaxed">
                      <input id="opt-dwell" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={dwell} onChange={(ev) => setDwell(ev.target.checked)} />
                      <span><span className="font-medium">Look to light.</span> Hold your view (here, the pointer) on a {ob.one} for {DWELL_S} seconds instead of pinching. For a weak or shaky hand.</span>
                    </label>
                    <label className="flex max-w-[64ch] items-start gap-3 text-[14.5px] leading-relaxed">
                      <input id="opt-large" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={large} onChange={(ev) => setLarge(ev.target.checked)} />
                      <span><span className="font-medium">Large and clear.</span> Bigger {ob.many}, stronger contrast and a louder bell, for people who also see less well.</span>
                    </label>
                    <label className="flex max-w-[64ch] items-start gap-3 text-[14.5px] leading-relaxed">
                      <input id="opt-simple" type="checkbox" className="mt-1 size-4 accent-[var(--flame)]" checked={simple} onChange={(ev) => setSimple(ev.target.checked)} />
                      <span><span className="font-medium">Simple feedback at the end.</span> One plain line about what you found, instead of the replay. With severe neglect the replay's {sw} side may be missed too; the therapist still gets every number.</span>
                    </label>
                  </fieldset>
                  <ul className="m-0 flex flex-col gap-1 pl-5 text-[14px] text-muted-foreground">
                    <li>Through the glasses: drag, or rest the pointer near the left or right edge, to turn your head; the arrow keys work too. Top-down: move the mouse over the table.</li>
                    <li>Click or tap a {ob.one} to pinch it. In the top-down view, Tab moves between the {ob.many} in view; in the glasses view, the up and down arrows pick one and Enter pinches it.</li>
                    <li>Stuck for {adaptive ? "a while (6 seconds at first, then your own pace)" : "6 seconds"} with whole {ob.many} still waiting on the {sw}? {cueMode === "light" ? "Watch the edge." : cueMode === "sound" ? "Listen." : "Listen, and watch the edge."}</li>
                    <li>Need a break? Press Pause, or P. On the glasses, show an open palm.</li>
                  </ul>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>
        )}

        {stage === "check" && check && (
          <Card id="sound-check">
            <CardHeader>
              <CardTitle id="check-h" tabIndex={-1} className="outline-none">Sound check: bell {check.answers.length + 1} of {check.order.length}</CardTitle>
              <CardDescription>Where did the bell come from? Answer what you heard, not what you expect; "Didn't hear it" is a fine answer. This is a quick check to choose the hint, not a hearing test.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-3">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Where did the bell come from?">
                <Button id="check-left" size="lg" variant="outline" onClick={() => answerCheck("L")}>Left</Button>
                <Button id="check-none" size="lg" variant="outline" onClick={() => answerCheck(null)}>Didn't hear it</Button>
                <Button id="check-right" size="lg" variant="outline" onClick={() => answerCheck("R")}>Right</Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm" onClick={() => ringCheck(check.order, check.answers.length)}><Bell />Ring it again</Button>
                <Button variant="ghost" size="sm" onClick={() => { setCheck(null); setStage("setup"); }}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {stage === "task" && (
          <section aria-labelledby="task-h" className="flex flex-col gap-3">
            <h2 id="task-h" className="sr-only">{phase === "bisect" ? "Line halving" : "The table"}</h2>
            {breakDue && (
              <Alert id="break-due">You've practised for about 10 minutes in this sitting. A short rest helps; pause any time, or finish here.</Alert>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[14px] text-muted-foreground">
              <span id="head-yaw" className="tabular-nums">Head turned {yaw === 0 ? "straight ahead" : `${Math.abs(yaw)}° ${yaw > 0 ? "left" : "right"}`}</span>
              <span className="flex items-center gap-2"><Volume2 className="size-4" aria-hidden="true" />{cueMode === "light" ? "Hints: the beam only" : "Sound on for the bell"}</span>
              <span className="flex gap-2">
                <Button id="play-pause" variant="outline" size="sm" aria-pressed={paused} aria-keyshortcuts="P" onClick={togglePause}>{paused ? <><PlayIcon />Resume</> : <><Pause />Pause</>}</Button>
                {phase === "bisect" && lines.some((l) => l.mark !== null) && <Button id="bisect-undo" variant="outline" size="sm" aria-keyshortcuts="Backspace" onClick={undoMark}><Undo2 />Undo last mark</Button>}
                {phase === "bisect" && <Button id="bisect-skip" variant="outline" size="sm" onClick={() => { engine.current?.finish(now()); setFrame((n) => n + 1); }}><SkipForward />Skip to the table</Button>}
                <Button id="play-finish" variant="outline" size="sm" onClick={() => { engine.current?.finish(now()); finishTask(); }}>Finish</Button>
              </span>
            </div>
            <div
              id="play-table"
              ref={tableRef}
              tabIndex={0}
              role="application"
              aria-roledescription="practice table"
              aria-label={phase === "bisect"
                ? lineIdx < 0
                  ? "Line halving: every line is marked. Click a line to move its mark, or press Backspace to take back the last one; the table follows in a moment."
                  : `Line halving, line ${lineIdx + 1} of ${lines.length}. Left and right arrows move the marker (hold Shift for small steps); Enter marks the middle; Backspace takes back the last mark. Or click on the line, and click a marked line again to move its mark.`
                : view === "glasses"
                  ? `Practice table, seen through the glasses. Left and right arrows turn your head; up and down pick a ${ob.one} in view; Enter pinches it. P pauses. Head turned ${Math.abs(yaw)} degrees ${yaw >= 0 ? "left" : "right"}.`
                  : `Practice table. Arrow keys turn your head; Tab moves between the ${ob.many} in view; Enter pinches one. P pauses. Head turned ${Math.abs(yaw)} degrees ${yaw >= 0 ? "left" : "right"}.`}
              data-view={view}
              data-phase={phase}
              data-side={side}
              data-theme={theme}
              data-neglect={neglect}
              data-large={large ? "on" : "off"}
              data-paused={paused ? "true" : "false"}
              data-lit={lit.size}
              onPointerMove={onPointer}
              onPointerDown={onPointer}
              onKeyDown={onKey}
              className={`relative touch-none overflow-hidden rounded-2xl bg-night outline-none focus-visible:ring-2 focus-visible:ring-flame ${view === "glasses" && phase !== "bisect" ? "aspect-[4/5] max-h-[78vh] w-full sm:aspect-[16/10] sm:max-h-[70vh]" : ""}`}
            >
              {phase === "bisect" ? (
                <svg
                  viewBox={`${-W / 2 - 5} ${-D / 2 - 3} ${W + 10} ${D + 9}`}
                  className="mx-auto block h-auto max-h-[62vh] w-full cursor-crosshair select-none"
                  onClick={(ev) => { const p = svgPoint(ev); if (p) markLine(p.x, lineAt(p.y)); }}
                  onMouseMove={(ev) => { const p = svgPoint(ev); if (p && line) setMarker(Math.max(line.x0 - 4, Math.min(line.x1 + 4, p.x))); }}
                >
                  <rect x={-W / 2} y={-D / 2} width={W} height={D} rx="2" fill="oklch(0.3 0.045 300)" opacity=".7" />
                  {lines.map((l, i) => (
                    <g key={i} opacity={i === lineIdx ? 1 : l.mark !== null ? 0.6 : 0.12}>
                      <line x1={l.x0} x2={l.x1} y1={l.u} y2={l.u} stroke="#f6ede1" strokeWidth={large ? 0.9 : 0.6} strokeLinecap="round" />
                      {l.mark !== null && <line x1={l.mark} x2={l.mark} y1={l.u - 1.6} y2={l.u + 1.6} stroke="#ffb347" strokeWidth=".5" />}
                    </g>
                  ))}
                  {line && marker !== null && (
                    <g pointerEvents="none">
                      <line x1={marker} x2={marker} y1={line.u - 2.4} y2={line.u + 2.4} stroke="#ffb347" strokeWidth=".45" />
                      <circle cx={marker} cy={line.u - 3} r=".7" fill="#ffb347" />
                    </g>
                  )}
                  {neglect !== "off" && (
                    <>
                      <defs>
                        <linearGradient id="bisect-fade" x1={side === "R" ? "1" : "0"} x2={side === "R" ? "0" : "1"} y1="0" y2="0">
                          <stop offset="0" stopColor="#0c0d24" stopOpacity={neglect === "strong" ? 0.95 : 0.75} />
                          <stop offset={fadeTo - 0.25} stopColor="#0c0d24" stopOpacity={neglect === "strong" ? 0.8 : 0.4} />
                          <stop offset={fadeTo} stopColor="#0c0d24" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <rect x={-W / 2} y={-D / 2} width={W} height={D} fill="url(#bisect-fade)" pointerEvents="none" />
                    </>
                  )}
                  <text x="0" y={D / 2 + 4.5} textAnchor="middle" fill="var(--night-muted)" fontSize="1.9">{lineIdx < 0 ? "All marked. Click a line to move its mark" : `Line ${lineIdx + 1} of ${lines.length}: mark its middle`}</text>
                </svg>
              ) : view === "glasses" ? (
                <Suspense fallback={<p className="m-0 p-6 text-night-muted">Putting the glasses on…</p>}>
                  <GlassesView
                    items={items} lit={lit} selected={dwell ? hover.current?.id ?? null : sel}
                    onTurn={(dx) => { touched(); turnTo(cxRef.current + dx); }}
                    theme={theme} side={side} yawDeg={yawFor(cx)} beam={beam} cue={seenCue}
                    neglect={neglect !== "off"} neglectLevel={neglect} large={large}
                    sizeCm={sizeCm} onPinch={pinch} onHover={dwell ? onHover : undefined} dwell={dwell ? dwellP : 0}
                  />
                </Suspense>
              ) : (
              <svg viewBox={`${-W / 2 - 5} ${-D / 2 - 3} ${W + 10} ${D + 9}`} className={`mx-auto block h-auto max-h-[62vh] w-full select-none ${large ? "hc" : ""}`}>
                <defs>
                  <radialGradient id="nt-glow"><stop offset="0" stopColor="#ffb23f" stopOpacity=".55" /><stop offset="1" stopColor="#ffb23f" stopOpacity="0" /></radialGradient>
                  <linearGradient id="neglect-fade" x1={side === "R" ? "1" : "0"} x2={side === "R" ? "0" : "1"} y1="0" y2="0">
                    <stop offset="0" stopColor="#0c0d24" stopOpacity="1" />
                    <stop offset={fadeTo - 0.2} stopColor="#0c0d24" stopOpacity={neglect === "strong" ? 0.97 : 0.85} />
                    <stop offset={fadeTo} stopColor="#0c0d24" stopOpacity="0" />
                  </linearGradient>
                  {/* Strong: the neglected half of every object slips away (object-centred neglect). */}
                  <linearGradient id="obj-fade-grad" x1={side === "R" ? "1" : "0"} x2={side === "R" ? "0" : "1"} y1="0" y2="0">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.06" />
                    <stop offset="0.4" stopColor="#fff" stopOpacity="0.15" />
                    <stop offset="0.56" stopColor="#fff" stopOpacity="1" />
                  </linearGradient>
                  <mask id="obj-fade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#obj-fade-grad)" /></mask>
                  <clipPath id="view-clip"><rect x={viewL} y={-D / 2 - 3} width={VIEW} height={D + 6} /></clipPath>
                </defs>
                <rect x={-W / 2} y={-D / 2} width={W} height={D} rx="2" fill="oklch(0.3 0.045 300)" opacity=".7" />
                <rect x={viewL} y={-D / 2} width={VIEW} height={D} fill="#f6ede1" opacity=".05" />
                <g clipPath="url(#view-clip)">
                  <rect x={side === "R" ? W / 2 - 2.2 : -W / 2} y={-D / 2} width="2.2" height={D} fill="#ffb347" opacity={seenCue === "hint1" ? 1 : BEAM_OPACITY[beam] ?? 0} className={seenCue === "hint1" ? "beam-pulse" : undefined} />
                  {seenCue === "hint2" && <rect x={side === "R" ? W / 2 - 8 : -W / 2} y={-D / 2} width="8" height={D} fill="#ffb347" opacity=".35" className={side === "R" ? "beam-sweep beam-sweep-right" : "beam-sweep"} />}
                  {items.map((it) => {
                    const on = lit.has(it.id);
                    const visible = inView(it.x);
                    const label = it.kind === "whole" ? (on ? ob.done : `Whole ${ob.one}`) : ob.flawedLabel(it.chip);
                    const hovered = dwell && hover.current?.id === it.id && dwellP > 0 && dwellP < 1;
                    const drawn = <TableItem it={{ ...it, scale: sizeCm / 6 }} lit={on} theme={theme} />;
                    return (
                      <g
                        key={it.id}
                        role="button"
                        tabIndex={visible ? 0 : -1}
                        aria-label={label}
                        aria-pressed={it.kind === "whole" ? on : undefined}
                        className="diya-btn"
                        onClick={() => pinch(it)}
                        onPointerEnter={dwell ? () => onHover(it.id) : undefined}
                        onPointerLeave={dwell ? () => onHover(null) : undefined}
                        onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pinch(it); } }}
                      >
                        <circle className="hit" cx={it.x} cy={it.u - 0.8} r={r + 1.4} fill="transparent" />
                        {neglect === "strong" ? <g mask="url(#obj-fade)">{drawn}</g> : drawn}
                        {hovered && (
                          <circle cx={it.x} cy={it.u - 0.8} r={r + 1.2} fill="none" stroke="#fff" strokeWidth=".35"
                            strokeDasharray={`${dwellP * 2 * Math.PI * (r + 1.2)} 999`} transform={`rotate(-90 ${it.x} ${it.u - 0.8})`} />
                        )}
                      </g>
                    );
                  })}
                  {neglect !== "off" && <rect x={viewL} y={-D / 2 - 3} width={VIEW} height={D + 6} fill="url(#neglect-fade)" pointerEvents="none" />}
                </g>
                <rect x={viewL} y={-D / 2} width={VIEW} height={D} fill="none" stroke="#f6ede1" strokeOpacity=".25" strokeWidth=".3" strokeDasharray="1 1" pointerEvents="none" />
                <text x="0" y={D / 2 + 4.5} textAnchor="middle" fill="var(--night-muted)" fontSize="1.9">you sit here</text>
              </svg>
              )}
              {caption && cue !== "none" && (
                <p className="pointer-events-none absolute top-3 left-3 m-0 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-[13px] text-[#f6ede1]">
                  <Bell className="size-3.5" aria-hidden="true" />{caption}
                </p>
              )}
              {paused && (
                <div id="paused" className="absolute inset-0 grid place-items-center bg-black/70 text-center text-[#f6ede1]">
                  <div className="flex flex-col items-center gap-3 p-6">
                    <p className="m-0 text-[22px] font-semibold">Paused</p>
                    <p className="m-0 max-w-[36ch] text-[14.5px] text-[#d9c9b6]">Take your time. Nothing counts down and no hint plays until you carry on.</p>
                    <Button className="bg-[#f6ede1] text-[#0c0d24] hover:bg-white" onClick={togglePause}><PlayIcon />Resume</Button>
                  </div>
                </div>
              )}
            </div>
            <p className="sr-only" aria-live="assertive">{paused ? "Paused." : cue !== "none" ? caption : ""}</p>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 text-[13px] text-muted-foreground">
                {phase === "bisect"
                  ? "Shown from above here; on the glasses the lines lie on your table. Click where you think the middle is, or use the arrow keys and Enter. Changed your mind? Click that line again to move the mark, or Undo."
                  : `${view === "glasses" ? "The bright frame is where the glasses can draw; the room is always there." : "The dashed box is what the glasses show right now."} The table runs for up to 90 seconds.`}
              </p>
              {has3d && phase !== "bisect" && (
                <div className="seg" role="radiogroup" aria-label="View">
                  <label><input type="radio" name="play-view-live" checked={view === "glasses"} onChange={() => setView("glasses")} /><span>Glasses (3D)</span></label>
                  <label><input type="radio" name="play-view-live" checked={view === "top"} onChange={() => setView("top")} /><span>Top-down</span></label>
                </div>
              )}
            </div>
          </section>
        )}

        {stage === "done" && session && (
          <section aria-labelledby="result-h" className="flex flex-col gap-6">
            <h2 id="result-h" tabIndex={-1} className="m-0 text-[24px] font-semibold tracking-[-0.02em] outline-none">Your search</h2>
            <Card id="comfort-card">
              <CardHeader>
                <CardTitle>How did that feel?</CardTitle>
                <CardDescription>One tap. It's saved with the session, so the therapist sees it next to the numbers, and it shapes the next suggestion.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 pt-3">
                <div className="flex flex-wrap gap-2" role="group" aria-label="How did that feel?">
                  {(["fine", "tired", "dizzy"] as Comfort[]).map((c) => (
                    <Button key={c} id={`comfort-${c}`} variant={comfort === c ? "default" : "outline"} aria-pressed={comfort === c} onClick={() => chooseComfort(c)}>
                      {c === "fine" ? "Fine" : c === "tired" ? "Tired" : "Dizzy"}
                    </Button>
                  ))}
                </div>
                {comfort === "fine" && <p className="m-0 text-[14px] text-muted-foreground">Good. Same time tomorrow?</p>}
                {comfort === "tired" && <p className="m-0 text-[14px] text-muted-foreground">Thanks for saying. Next time Purna keeps the same level, and you can stop whenever you like.</p>}
                {comfort === "dizzy" && (
                  <Alert id="dizzy-advice" variant="danger">
                    Stop for today and sit or lie down until it passes. Next time Purna suggests Easy, after a rest. If the dizziness is sudden or severe, or comes with weakness, numbness, trouble speaking or a drooping face, call your local emergency number now. These can be signs of a stroke.
                  </Alert>
                )}
              </CardContent>
            </Card>
            <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
              {session.settings.feedback === "simple" ? (
              <Card id="play-simple">
                <CardHeader><CardTitle>What the person sees</CardTitle><CardDescription>Simple feedback: one plain line, no replay. The report card beside it is what the therapist gets.</CardDescription></CardHeader>
                <CardContent className="pt-3">
                  <p className="m-0 text-[clamp(24px,3.4vw,32px)] font-semibold leading-tight tracking-[-0.02em]">{simpleLine(session)}</p>
                </CardContent>
              </Card>
              ) : (
              <Card>
                <CardHeader>
                  <CardTitle>Replay and attention map</CardTitle>
                  <CardDescription>Numbers are the order you found the {ob.many}; dashed circles were missed{(session.near.possibleSlips ?? 0) > 0 ? "; a question mark is a possible slip" : ""}. The warm light is where your head pointed{leftAttention !== null ? `: ${leftAttention}% of the time on the left half` : ""}.</CardDescription>
                </CardHeader>
                <CardContent className="pt-3">
                  <div id="play-replay"><Replay session={session} replayKey={replayKey} /></div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => setReplayKey((k) => k + 1)}><RotateCcw />Replay</Button>
                  </div>
                </CardContent>
              </Card>
              )}
              <Card>
                <CardHeader><CardTitle>Report card</CardTitle><CardDescription>{session.summary}</CardDescription></CardHeader>
                <CardContent className="flex flex-col gap-3 pt-3">
                  <dl id="play-measures" className="m-0 grid gap-2">
                    {ms.map((m) => (
                      <div key={m.label} className="flex justify-between gap-4 border-b border-border pb-2 text-[14.5px] last:border-0">
                        <dt className="text-muted-foreground">{m.label}</dt><dd className="m-0 text-right font-medium tabular-nums">{m.value}</dd>
                      </div>
                    ))}
                  </dl>
                  {session.bisection && (
                    <p id="bisect-note" className="m-0 text-[13px] text-muted-foreground">
                      Line halving: you marked the middles {bisectWords(session.bisection.meanDevPct).toLowerCase()} on average. People with {sw} neglect often mark toward the {other}. Purna shows it as a trend to watch, never as a pass or fail.
                    </p>
                  )}
                  <p className="m-0 text-[13px] text-muted-foreground">Practice result, not a diagnosis. Nothing you played here leaves this browser.</p>
                </CardContent>
              </Card>
            </div>
            {neglect !== "off" && (
              <Alert variant="warn" id="neglect-explained">
                <Eye className="size-4" aria-hidden="true" />
                <span>
                  With Feel neglect on, the {sw} of what you looked at faded and your view kept sliding back to the {other}{neglect === "strong" ? `; the ${sw} half of each ${ob.one} slipped away and the bell from the ${sw} was faint` : ""}. {missedOnSide > 0 ? `You left ${missedOnSide} on the ${sw}, probably without feeling that anything was missing.` : `You still found everything on the ${sw}: that took deliberate turning.`} For many people after a stroke on the {side === "R" ? "left" : "right"} side of the brain, that is every day. The replay is how Purna shows them.
                </span>
              </Alert>
            )}
            <div className="flex flex-wrap gap-2">
              <Button id="play-again" onClick={() => setStage("setup")}><RotateCcw />Play again</Button>
              <Button id="play-doctor" variant="outline" asChild><a href="/doctor#played" className="no-underline"><Stethoscope />See it as a therapist would</a></Button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
