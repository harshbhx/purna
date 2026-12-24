// The top of the home page: his plate, and what happens when you turn it. The visitor turns it, by scrolling, by dragging it
// round, or with the button; he eats the rest; then the camera pulls straight back over the table and the whole home.
//
// What a frame looks like is in film.ts, who draws it in painters.ts, and the timeline and the camera are plain maths in
// lib/story.ts. This follows the scroll. The stage is as tall as the screen ever gets, and the words stand in the part that's
// always in view, so nothing is measured again when a phone's address bar slides away.
//
// Without scripts, or for people who ask for less motion, the same four lines stand under each other with a still picture
// each (.story in styles.css). Nothing is only in the moving version.
import { RotateCw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Mark } from "@/components/brand/flower";
import { useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { dear, picturesAhead, quick, whenQuiet } from "@/lib/ahead";
import { inHeadset, startHref } from "@/lib/start";
import { AFTER_DINNER, homeFor, momentAt, scrollForAngle, shotAt, type Ends, type Moment } from "@/lib/story";
import { cn } from "@/lib/utils";
import { Film, PLATES } from "./film";
import { MOVES } from "./moves";
import { painterFor } from "./painters";

const DIR = "/media/story/";
/** How closely the film follows (milliseconds to two thirds of the way): a finger is followed at once, a mouse wheel's steps
 *  are taken out. */
const FOLLOW = { finger: 28, wheel: 70 };
/** A frame that takes longer than this, again and again, gets fewer dots to fill while it moves (milliseconds). */
const SLOW = 26;

export function Story() {
  const { t } = useSite(), h = t.hero;
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [start, setStart] = useState({ href: "/play", words: h.start });
  const [on, setOn] = useState(false);                                    // the film has its first picture and has taken over from the still
  const run = useRef<((to: number) => void) | null>(null);
  useEffect(() => setStart({ href: startHref(), words: inHeadset() ? h.startXr : h.start }), [h]);

  useEffect(() => {
    const el = root.current, stage = pin.current, cv = canvas.current;
    if (!el || !stage || !cv || !window.matchMedia?.(MOVES).matches) return;
    const still = () => { el.dataset.still = ""; };
    if (typeof createImageBitmap !== "function" || dear()) { still(); return; }
    const lines = [...stage.querySelectorAll<HTMLElement>("[data-line]")].map((el) => ({ el, words: el.querySelector<HTMLElement>(".story-words")!, press: [...el.querySelectorAll(".story-links, .story-turn")], shown: -1, off: null as boolean | null })), first = stage.querySelector("img")!;
    // `H`: as tall as the screen ever gets, which is what's painted. `h`: what's always in view of it.
    const wordsEnd = () => lines.map(({ words }) => words.offsetTop + words.offsetHeight) as unknown as Ends;
    let w = stage.clientWidth, H = stage.clientHeight, h = lines[0].el.clientHeight, ends = wordsEnd(), raf = 0, shown = -1, last = 0, seen = false, dead = false, glide = 0, rock = 0, rocked = false, covered: boolean | null = null;
    const full = Math.min(2, window.devicePixelRatio || 1);
    let ratio = full, pace = 0, counted = 0;
    const follow = window.matchMedia("(pointer: coarse)").matches ? FOLLOW.finger : FOLLOW.wheel;
    // The first picture at once, and the same one the page already has.
    const plates = /-s\.\w+$/.test(first.currentSrc) ? 1 : 2;
    const open = (): Film | null => {
      const painter = painterFor(cv);
      if (!painter) return null;
      const f = new Film(painter, first.currentSrc.endsWith(".webp") ? "webp" : "avif", () => { if (f.ready) setOn(true); wake(); });
      void f.want(["rest"], plates);
      return f;
    };
    const opened = open();
    if (!opened) { still(); return; }
    let film = opened;

    const target = () => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - H))); };
    const toScroll = (p: number) => el.offsetTop + p * (el.offsetHeight - H);
    function words(m: Moment) {
      lines.forEach((l, i) => {
        const v = Math.round(m.lines[i] * 250) / 250;
        if (v === l.shown) return;
        l.shown = v;
        if (l.off !== v < 0.05) { l.off = v < 0.05; for (const a of l.press) a.toggleAttribute("inert", l.off); }                                    // what can't be seen can't be pressed
        l.el.style.opacity = String(v);
        l.words.style.translate = `0 ${(1 - v) * 28}px`;
      });
      const cover = shown > 0.03 && shown < 0.985;                            // the header steps aside (styles.css)
      if (cover !== covered) { covered = cover; document.documentElement.toggleAttribute("data-film", cover); }
    }
    /** Keeps an eye on how long frames take while it moves, and gives a slow screen less to fill. What stands still has every dot. */
    function keepUp(gap: number) {
      if (gap <= 0 || gap > 250) return;
      pace = pace ? pace * 0.92 + gap * 0.08 : gap;
      if (++counted > 40 && pace > SLOW && ratio > 1) { ratio = Math.max(1, ratio * 0.72); counted = 0; pace = 0; }
    }
    function frame(now: number) {
      raf = 0;
      if (dead) return;
      const to = target(), gap = last ? now - last : 0, dt = Math.min(60, gap);
      last = now;
      keepUp(gap);
      shown = shown < 0 || Math.abs(to - shown) < 0.0004 ? to : shown + (to - shown) * (1 - Math.exp(-dt / follow));
      const m = momentAt(shown);
      let nudge = 0;
      if (rock) { const k = (now - rock) / 1500; if (k >= 1 || shown > 0.03) rock = 0; else nudge = 15 * Math.sin(Math.PI * k) ** 2; }
      words(m);
      const moves = shown !== to || rock > 0;
      if (film.ready) film.draw(m, shotAt(w, h, m.pull, H, ends), w, h, H, moves ? ratio : full, nudge, ends);
      if (moves) wake(); else last = 0;
    }
    function wake() { if (!raf && seen && !dead) raf = requestAnimationFrame(frame); }

    // Then the turn, then the home: a few dots of it straight away, the small pictures, and the sharp ones for a wide screen.
    // After that, whatever is further down the page.
    const rooms = () => [`home-${homeFor(w, H)}`, "table", "hands"];
    const home = async () => {
      const wide = w >= 760;
      void film.want(rooms(), 0);
      if (!wide || !quick()) await film.want(rooms(), 1);
      if (wide) await film.want(rooms(), 2);
    };
    let asked = false, stopAhead = () => {};
    const fetchAll = () => {
      if (asked) return;
      asked = true;
      void film.want(rooms(), 0);
      void film.want(PLATES, plates).then(home).then(() => { if (!dead) stopAhead = picturesAhead(); });
    };
    const callOff = whenQuiet(fetchAll);
    // Once, a small rock of the plate, to show it can be turned.
    const hint = window.setInterval(() => { if (!rocked && asked && target() < 0.01 && document.visibilityState === "visible") { rocked = true; rock = performance.now(); clearInterval(hint); wake(); } }, 2600);

    const onScroll = () => { fetchAll(); wake(); };
    const stopGlide = () => { cancelAnimationFrame(glide); glide = 0; };
    run.current = (to) => {
      stopGlide();
      fetchAll();
      const a = window.scrollY, b = toScroll(to), t0 = performance.now(), ms = 3600 * Math.max(0.35, Math.abs(to - target()) / AFTER_DINNER);
      let left = a;                                                          // where the last step left the page: if it isn't there any more, somebody else is moving it
      const go = (now: number) => {
        if (Math.abs(window.scrollY - left) > 2) { glide = 0; return; }
        const k = Math.min(1, (now - t0) / ms);
        window.scrollTo({ top: a + (b - a) * k, behavior: "instant" });
        left = window.scrollY;
        glide = k < 1 ? requestAnimationFrame(go) : 0;
      };
      glide = requestAnimationFrame(go);
    };
    // Turning it by hand: the plate follows the finger round its middle, and the page follows the plate.
    let held: { a: number; angle: number } | null = null;
    const round = (e: PointerEvent) => { const r = stage.getBoundingClientRect(), s = shotAt(w, h, 0, H, ends); return { a: (Math.atan2(e.clientY - r.top - s.y, e.clientX - r.left - s.x) * 180) / Math.PI, d: Math.hypot(e.clientX - r.left - s.x, e.clientY - r.top - s.y) / s.s }; };
    const down = (e: PointerEvent) => {
      const m = momentAt(target()), at = round(e);
      if (m.eaten > 0 || at.d > 15 || (e.target as Element).closest("a, button")) return;
      stopGlide();
      fetchAll();
      held = { a: at.a, angle: m.angle };
      stage.setPointerCapture(e.pointerId);
      stage.dataset.held = "";
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const a = round(e).a, d = ((a - held.a + 540) % 360) - 180;
      held = { a, angle: Math.min(180, Math.max(0, held.angle + d)) };
      window.scrollTo({ top: toScroll(scrollForAngle(held.angle)), behavior: "instant" });
    };
    const up = () => { held = null; delete stage.dataset.held; };

    // A turned phone needs the other shape of the home, and words in another language or in larger letters more room.
    const size = new ResizeObserver(() => { w = stage.clientWidth; H = stage.clientHeight; h = lines[0].el.clientHeight; ends = wordsEnd(); if (asked) void home(); wake(); });
    for (const one of [stage, ...lines.map((l) => l.words)]) size.observe(one);
    const near = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else { covered = null; document.documentElement.removeAttribute("data-film"); } }, { rootMargin: "20% 0px" });
    near.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    ["wheel", "touchstart", "keydown"].forEach((k) => window.addEventListener(k, stopGlide, { passive: true }));
    stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    // A phone may take the chip away from a page that's out of sight, and give it back with nothing on it. Everything's fetched
    // again then, from the browser's own store.
    const lost = (e: Event) => { e.preventDefault(); setOn(false); };
    const back = () => { film.dispose(); const f = open(); if (!f) { still(); return; } film = f; asked = false; fetchAll(); };
    cv.addEventListener("webglcontextlost", lost);
    cv.addEventListener("webglcontextrestored", back);
    return () => {
      dead = true;
      cancelAnimationFrame(raf); stopGlide(); callOff(); stopAhead(); clearInterval(hint); size.disconnect(); near.disconnect();
      window.removeEventListener("scroll", onScroll);
      ["wheel", "touchstart", "keydown"].forEach((k) => window.removeEventListener(k, stopGlide));
      stage.removeEventListener("pointerdown", down); stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerup", up); stage.removeEventListener("pointercancel", up);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", back);
      film.dispose();
      document.documentElement.removeAttribute("data-film");
    };
  }, []);

  const cta = <Button asChild size="xl" className="max-[389px]:px-[30px] sideways:min-h-[54px] sideways:px-[30px]"><a id="start" href={start.href}>{start.words}</a></Button>;      // on a narrow phone, both links fit side by side
  return (
    <section ref={root} id="story" data-on={on || undefined} aria-labelledby="hero-h" className="story on-marigold">
      <div ref={pin} className="story-pin">
        <canvas ref={canvas} aria-hidden="true" className="story-film" />
        <Line i={0} still={<Pic name="rest" alt={h.picture} eager />} over={<button type="button" className="story-turn" onClick={() => run.current?.(AFTER_DINNER)}><RotateCw aria-hidden="true" className="size-[22px]" />{h.turn}</button>}>
          <h1 id="hero-h" className="display m-0 text-[clamp(52px,min(7.7vw,14vh),108px)] leading-[0.93] sideways:text-[42px]">{h.lines[0]}</h1>
          <p className="m-0 mt-5 max-w-[24ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] md:mt-7 sideways:mt-3 sideways:text-[18px]">{h.sub}</p>
          <p className="m-0 mt-1.5 max-w-[34ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] font-semibold text-balance sideways:mt-1 sideways:text-[18px]">{h.is}</p>
          <div className="story-links mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 sm:gap-x-6 md:mt-9 sideways:mt-4 sideways:gap-x-4 sideways:gap-y-1">{cta}<a href="/for-therapists" className="text-[18px] font-semibold text-inherit decoration-2 underline-offset-[6px]">{h.therapist}</a></div>
        </Line>
        <Line i={1} still={<Pic name="clean" alt="" />}><p className="sr-only">{h.eaten}</p><p className="display m-0 text-[clamp(44px,5.5vw,84px)] leading-[0.96]">{h.lines[1]}</p></Line>
        <Line i={2} night still={<Pic name="home" alt="" wide />}>
          <p className="sr-only">{h.home}</p>
          <p className="display m-0 text-[clamp(44px,6.1vw,88px)] leading-[0.95]">{h.lines[2]}</p>
          <p className="m-0 mt-5 max-w-[26ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] md:mt-7">{h.homeSub}</p>
        </Line>
        <Line i={3} still={<Mark tone="marigold" className="mx-auto h-auto w-full max-w-[420px]" />}>
          <p className="display m-0 text-[clamp(46px,6.5vw,106px)] leading-[0.95] sideways:text-[34px]">{h.lines[3]}</p>
          <p className="m-0 mt-5 max-w-[30ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] md:mt-7 sideways:mt-2.5 sideways:max-w-none sideways:text-[17px]">{h.ready}</p>
          <div className="story-links mt-6 md:mt-9 sideways:mt-3.5"><Button asChild size="xl" className="sideways:min-h-[50px] sideways:px-[30px]"><a href={start.href}>{start.words}</a></Button></div>
          <p id="honest-label" className="m-0 mt-5 max-w-[44ch] text-[17px] sideways:mt-2.5 sideways:text-[16px] sideways:leading-snug">{h.honest}</p>
        </Line>
      </div>
    </section>
  );
}

/** One of the four lines. In the film they share the screen and take turns; without it each stands on its own. */
function Line({ i, night = false, still, over, children }: { i: number; night?: boolean; still: ReactNode; over?: ReactNode; children: ReactNode }) {
  return (
    <div data-line={i} className={cn("story-line", night && "story-night on-night")}>
      <div className="wrap story-row"><div className="story-words">{children}</div><div className="story-still">{still}</div></div>
      {over}
    </div>
  );
}

function Pic({ name, alt, eager = false, wide = false }: { name: string; alt: string; eager?: boolean; wide?: boolean }) {
  const [s, l] = wide ? [1200, 2000] : [900, 1700], set = (t: string) => `${DIR}${name}-s.${t} ${s}w, ${DIR}${name}.${t} ${l}w`, sizes = wide ? "(min-width: 900px) 60vw, 100vw" : "(min-width: 900px) 80vw, 150vw";
  return (
    <picture>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img src={`${DIR}${name}-s.webp`} srcSet={set("webp")} sizes={sizes} alt={alt} width={l} height={l} draggable={false} loading={eager ? "eager" : "lazy"} {...(eager ? { fetchpriority: "high" } : {})} decoding="async" className={wide ? "story-home" : "story-plate"} />
    </picture>
  );
}
