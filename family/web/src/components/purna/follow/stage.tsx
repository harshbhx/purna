// The warm-up on the screen (lib/follow): an empty table, and what floats across it toward the side they miss. One of them glows, they
// follow it and touch it. Nothing can go wrong here, nobody is hurried, and Pause and Stop are always there. Then the question every
// round ends with, and the search.
//
// Everything moves the whole time, so it's made of pictures that only have to be slid along, which stays smooth on a cheap phone. The
// live table of a round (table/scene.ts) would have to draw itself anew for every step.
import { Pause, Play as PlayIcon } from "lucide-react";
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Feel } from "@/components/purna/play/feel";
import { Over } from "@/components/purna/play/over";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useAwake } from "@/hooks/use-awake";
import { getKey } from "@/lib/api";
import { Following, glowAt, whereAt, type Floating, type Followed } from "@/lib/follow";
import type { Lang } from "@/lib/lang";
import { PLAY, sentences } from "@/lib/play-text";
import { feelAloud } from "@/lib/spoken";
import type { SoundName } from "@/lib/use-sounds";
import { cn } from "@/lib/utils";
import { XR } from "@/lib/xr-text";
import { DWELL_S, type Comfort, type Side, type Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import "./follow.css";
import { FRAME, lanes, type Lane } from "./lanes";
import { picture, Thing } from "./thing";

export interface FollowStageProps {
  /** The side they miss: everything floats toward it. */
  side: Side; theme: Theme; large: boolean; dwell: boolean; lang: Lang;
  /** The simple drawing instead of the pictures. */
  drawn: boolean;
  /** The round's own sounds and voice: the press on Start has switched them on. */
  play: (name: SoundName, pan: number) => void; say: (...lines: string[]) => void; hush: () => void;
  /** It's over, and what came of it: once at the end, and again with how it felt. */
  onEnd: (r: Followed) => void;
  /** On to the search, or not today. */
  onGo: () => void; onLeave: () => void;
  seed?: number;
}

/** How near a press has to be to the one that glows, in its own radius: a finger is wide, a hand may shake, and it moves. */
const NEAR = 1.9, LEAST_PX = 48;
/** How long "Good. Now watch where it goes." stays (s), and how long the pictures may take to come (ms). */
const GO_S = 6, LATE_MS = 5000;

export default function FollowStage({ side, theme, large, dwell, lang, drawn, play, say, hush, onEnd, onGo, onLeave, seed }: FollowStageProps) {
  const t = PLAY[lang], f = t.follow, rule = `${f.first} ${f.rule}`;
  const [run] = useState(() => new Following(seed ?? Math.floor(Math.random() * 1e6), side));
  const [phase, setPhase] = useState<"wait" | "on" | "paused" | "feel" | "next">("wait");
  const here = useRef(phase);
  here.current = phase;
  const [flat, setFlat] = useState(drawn), [there, setThere] = useState<Floating[]>([]), [touched, setTouched] = useState<ReadonlySet<number>>(new Set()), [rocked, setRocked] = useState<{ id: number; n: number } | null>(null);
  const [says, setSays] = useState(rule), [comfort, setComfort] = useState<Comfort | null>(null), [size, setSize] = useState({ w: 1000, h: 600 });
  const clock = useRef(0), box = useRef<HTMLDivElement>(null), els = useRef(new Map<number, HTMLDivElement>()), result = useRef<Followed | null>(null);
  const saidGo = useRef<number | null>(null), toldAgain = useRef(0), wrong = useRef(0), pointer = useRef<{ x: number; y: number } | null>(null), hold = useRef({ id: 0, s: 0 });
  const at = useMemo<Lane[]>(() => lanes(size.w, size.h, large), [size, large]);
  const spot = (x: Floating, t1: number) => { const lane = at[x.lane]; return { x: (whereAt(x, t1, side, (lane.size * FRAME * 0.5) / size.w) ?? 2) * size.w, y: lane.y, r: lane.size / 2 }; };

  /** Puts each one where it is at this moment. */
  const place = (t1: number) => {
    for (const x of there) {
      const el = els.current.get(x.id), p = spot(x, t1);
      if (!el) continue;
      el.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      if (x.glows && !run.has(x.id)) el.style.setProperty("--glow", glowAt(x, t1).toFixed(3));
    }
  };
  useLayoutEffect(() => { place(clock.current); });

  useEffect(() => {
    const el = box.current!, measure = () => { if (el.clientWidth) setSize({ w: el.clientWidth, h: el.clientHeight }); }, ro = new ResizeObserver(measure);
    measure();
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // It begins when its pictures are there. If they don't come, it's drawn. If they've pressed Pause or Stop meanwhile, that stands.
  useEffect(() => {
    let gone = false;
    const begin = () => { if (gone) return; gone = true; if (here.current !== "wait") return; setPhase("on"); say(f.first, f.rule); };
    if (drawn) { begin(); return; }
    const late = window.setTimeout(() => { if (!gone) { setFlat(true); begin(); } }, LATE_MS);
    void Promise.all([false, true].map((lit) => { const i = new Image(); i.src = picture(theme, lit); return i.decode(); })).then(begin, () => { if (!gone) { setFlat(true); begin(); } });
    return () => { gone = true; window.clearTimeout(late); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function end() {
    if (result.current) return;
    result.current = run.result(clock.current);
    onEnd(result.current);
    setPhase("feel");
    say(...feelAloud(t));
  }
  function touch(id: number | null) {
    if (phase !== "on") return;
    const t1 = clock.current, now = run.glowing(t1), what = run.touch(t1, id), x = there.find((o) => o.id === (id ?? now?.id)), pan = x ? (spot(x, t1).x / size.w) * 2 - 1 : 0;
    if (what === "caught") {
      play("light", pan);
      setTouched((s) => new Set(s).add(now!.id));
      if (run.found === 1) { saidGo.current = t1; setSays(f.go); say(f.go); } else if (saidGo.current === null || t1 - saidGo.current > GO_S) setSays("");
      toldAgain.current = wrong.current = 0;
    } else if (what === "wrong") {
      play("tick", pan);
      if (x) setRocked((r) => ({ id: x.id, n: (r?.n ?? 0) + 1 }));
      if (++wrong.current % 3 === 0) { setSays(f.rule); say(f.rule); }
    }
  }
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (phase !== "on" || e.button !== 0) return;
    const b = e.currentTarget.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top, t1 = clock.current, glows = run.glowing(t1);
    const by = (x: Floating, reach: number) => { const p = spot(x, t1); return Math.hypot(px - p.x, py - p.y) <= Math.max(LEAST_PX, p.r * reach); };
    const hit = glows && by(glows, NEAR) ? glows : there.find((x) => by(x, 1.1));
    if (hit) touch(hit.id);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (!dwell) return; const b = e.currentTarget.getBoundingClientRect(); pointer.current = { x: e.clientX - b.left, y: e.clientY - b.top }; };

  const tick = useRef<(dt: number) => void>(() => {});
  tick.current = (dt) => {
    const t1 = (clock.current += dt), now = run.on(t1);
    if (now.length !== there.length || now.some((x, i) => x !== there[i])) setThere(now);
    place(t1);
    const glows = run.glowing(t1);
    if (dwell) {                                                   // the pointer rests on it, and goes along with it
      const p = glows && spot(glows, t1), on = !!p && !!pointer.current && Math.hypot(pointer.current.x - p.x, pointer.current.y - p.y) <= Math.max(LEAST_PX, p.r * NEAR), h = hold.current;
      h.s = on && h.id === glows!.id ? h.s + dt : 0;
      h.id = glows?.id ?? 0;
      const el = glows && els.current.get(glows.id);
      if (el) { el.toggleAttribute("data-held", h.s > 0); el.style.setProperty("--hold", String(Math.min(1, h.s / DWELL_S))); }
      if (glows && h.s >= DWELL_S) { h.s = 0; el?.removeAttribute("data-held"); touch(glows.id); }
    }
    if (saidGo.current !== null && t1 - saidGo.current > GO_S) { saidGo.current = null; setSays((s) => (s === f.go ? "" : s)); }
    // Two went by untouched: the rule once more, and again after two more.
    const missed = run.missedLately(t1);
    if (missed >= toldAgain.current + 2) { toldAgain.current = missed; setSays(f.rule); say(f.rule); }
    if (run.over(t1)) end();
  };
  useEffect(() => {
    if (phase !== "on") return;
    let raf = 0, last = 0;
    const step = (ms: number) => {
      raf = requestAnimationFrame(step);
      const dt = last ? Math.min(0.1, Math.max(0, (ms - last) / 1000)) : 0;       // after a hitch it goes on from where it was: nothing jumps
      last = ms;
      tick.current(dt);
    };
    raf = requestAnimationFrame(step);
    const hides = () => { if (document.visibilityState === "hidden") { hush(); setPhase("paused"); } };
    document.addEventListener("visibilitychange", hides);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", hides); };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useAwake(phase === "on");
  useEffect(() => { document.getElementById(phase === "paused" ? "follow-on" : phase === "feel" ? "feel-h" : phase === "next" ? "follow-next" : "follow-table")?.focus({ preventScroll: true }); }, [phase]);

  const pause = () => { if (phase === "on" || phase === "wait") { setPhase("paused"); say(t.pausedB); } else if (phase === "paused") { hush(); setPhase("on"); } };
  const onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (["p", "P", "Escape"].includes(e.key) && playing) { e.preventDefault(); pause(); }
    else if ((e.key === "Enter" || e.key === " ") && phase === "on" && e.target === e.currentTarget) { e.preventDefault(); if (!e.repeat) touch(null); }
  };
  function felt(c: Comfort) {
    setComfort(c);
    onEnd({ ...result.current!, felt: c });
    setPhase("next");
    say(...(c === "fine" ? [f.done, t.h[theme]] : c === "tired" ? [XR[lang].thanks] : [t.dizzyB]));
  }
  function slipped() { setComfort(null); onEnd(result.current!); setPhase("feel"); say(...feelAloud(t)); }

  const mirrored = side === "R", playing = phase === "wait" || phase === "on" || phase === "paused", night = theme === "lamps" ? "night" : "day";
  const words = phase === "wait" ? "" : says, big = "text-[clamp(34px,5vw,56px)] leading-tight text-balance";
  return (
    <div lang={lang} data-stage="follow" className="on-night relative flex h-dvh min-h-dvh flex-col overflow-hidden">
      <main id="main" tabIndex={-1} className="relative flex-1 outline-none">
        <h1 className="sr-only">{f.first}</h1>
        <div
          id="follow-table" ref={box} onPointerDown={press} onPointerMove={move} onPointerLeave={() => { pointer.current = null; }} onKeyDown={onKey}
          {...(playing ? { tabIndex: 0, role: "application", "aria-label": f.table } : { tabIndex: -1, "aria-hidden": true })}
          data-side={side} data-phase={phase} data-view={flat ? "drawing" : "pictures"} data-touched-count={touched.size}
          className={cn("absolute inset-0 touch-none overflow-hidden outline-none select-none focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-ring", flat ? "bg-[#3b1f58]" : "bg-[#17091f]")}
        >
          {!flat && (
            <picture>
              <source media="(orientation: portrait)" srcSet={`/media/table/float-${night}-tall.webp`} />
              <img src={`/media/table/float-${night}-wide.webp`} alt="" draggable={false} className="absolute inset-0 size-full object-cover" />
            </picture>
          )}
          {/* By day the table is as bright as a glow. A little dusk over it, and the one that glows is the brightest thing there is. */}
          {!flat && night === "day" && <div className="absolute inset-0 bg-[rgb(23_10_38/0.52)]" />}
          {there.map((x) => (
            <div key={x.id} ref={(el) => { if (el) els.current.set(x.id, el); else els.current.delete(x.id); }} aria-hidden="true" className={cn("fl-thing transition-opacity duration-300", phase === "paused" ? "opacity-30" : phase !== "on" && "opacity-0")} data-id={x.id} data-glows={x.glows || undefined} data-touched={touched.has(x.id) || undefined}
              style={{ width: at[x.lane].size * FRAME, height: at[x.lane].size * FRAME, zIndex: x.lane }}>
              <Thing theme={theme} drawn={flat} touched={touched.has(x.id)} rocks={rocked?.id === x.id ? rocked.n : 0} />
            </div>
          ))}
        </div>
        {(phase === "wait" || phase === "on") && (
          <>
            <p id="follow-says" aria-live="assertive" className={cn("pointer-events-none absolute inset-x-4 top-[78px] z-10 m-0 flex justify-center text-center lg:top-5 sideways:top-5 zoomed:top-[72px] tiny:inset-x-1.5 tiny:top-[60px]", !words && "opacity-0")}>
              {words && <span className={cn("max-w-[34rem] rounded-3xl bg-[rgb(23_10_38/0.86)] px-6 py-3.5 leading-snug font-semibold text-balance lg:mx-76 sideways:mx-38 zoomed:mx-0 zoomed:px-4 zoomed:py-1.5 zoomed:leading-tight tiny:rounded-2xl tiny:px-2.5 tiny:py-1.5", large ? "text-[clamp(23px,2.6vw,31px)] tiny:text-[18px]" : "text-[clamp(19px,2vw,24px)] tiny:text-[16px]")}>{sentences(words).map((s, i) => <Fragment key={s}>{i > 0 && " "}<span className="inline-block">{s}</span></Fragment>)}</span>}
            </p>
            {/* On the side they notice, as in a round. */}
            <div className={cn("absolute top-4 z-20 flex gap-2 sm:top-5 tiny:top-1.5 sideways:flex-col", mirrored ? "left-4 sm:left-5 tiny:left-1.5" : "right-4 flex-row-reverse sm:right-5 tiny:right-1.5")}>
              <Button id="follow-pause" variant="night" size="lg" className="bg-[rgb(23_10_38/0.72)]" aria-keyshortcuts="P" onClick={pause}><Pause className="!size-5" />{t.pause}</Button>
              <Button id="follow-stop" variant="night" size="lg" className="bg-[rgb(23_10_38/0.72)]" onClick={end}>{f.stop}</Button>
            </div>
          </>
        )}
        {phase === "paused" && (
          <Over id="follow-paused" role="dialog" labelled="follow-paused-h" onKeyDown={onKey}>
            <h2 id="follow-paused-h" className="display m-0 text-[clamp(34px,5vw,52px)] leading-tight">{t.paused}</h2>
            <p className={cn("m-0 max-w-[34rem] leading-snug font-semibold text-balance", large ? "text-[clamp(26px,3vw,34px)]" : "text-[clamp(21px,2.3vw,26px)]")}>{f.rule}</p>
            <p className="m-0 text-[19px] text-night-muted">{t.pausedB}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <Button id="follow-on" size="xl" variant="flame" onClick={pause}><PlayIcon className="!size-5" />{t.on}</Button>
              <Button id="follow-end" size="xl" variant="night" onClick={end}>{f.stop}</Button>
            </div>
          </Over>
        )}
        {phase === "feel" && <Feel t={t} comfort={null} onFelt={felt} onSee={onLeave} onSlip={slipped} />}
        {phase === "next" && comfort === "dizzy" && (
          <Over>
            <Alert id="dizzy-advice" variant="danger" className="max-w-[40rem] p-6 text-left text-[19px]">{t.dizzyB}</Alert>
            <p id="follow-off" className="m-0 max-w-[40rem] text-[18px] text-balance">{f.off}</p>
            <Button id="follow-next" asChild size="lg" variant="night"><a href={getKey() ? "/family" : "/"}>{t.check.done}</a></Button>
            <Button id="feel-slip" size="lg" variant="ghost" className="mt-2 text-night-muted" onClick={slipped}>{t.slip}</Button>
          </Over>
        )}
        {phase === "next" && comfort !== "dizzy" && (
          <Over>
            {comfort === "fine" && <p className="m-0 text-[20px] text-night-muted">{f.done}</p>}
            <h2 className={cn("display m-0 max-w-[16ch]", big)}>{comfort === "fine" ? t.h[theme] : XR[lang].thanks}</h2>
            <div className="mt-4 flex flex-col items-center gap-3">
              {comfort === "fine"
                ? <><Button id="follow-next" size="xl" variant="flame" className="min-w-52" onClick={onGo}>{t.start}</Button><Button id="follow-enough" size="lg" variant="ghost" onClick={onLeave}>{t.enough}</Button></>
                : <><Button id="follow-next" size="xl" variant="flame" onClick={onLeave}>{t.enough}</Button><Button id="follow-more" size="lg" variant="ghost" onClick={onGo}>{t.on}</Button></>}
            </div>
          </Over>
        )}
      </main>
    </div>
  );
}
