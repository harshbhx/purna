// The picture behind "Look left.": a table of clay lamps the visitor can light. A still picture shows first and is the
// whole story for anyone without WebGL, on a slow phone or saving data; the live table fades in over it once the page
// has settled. Tapping is a treat, not a control: the lamps also light by themselves, and Start is a real button.
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";
import { lampAt, TableClock, toPicture, type Mood } from "./motion";
import type { Plate, Stage } from "./stage";
import tall from "./tall.json";
import wide from "./wide.json";

const PLATES = { wide: wide as unknown as Plate, tall: tall as unknown as Plate };
type Shape = keyof typeof PLATES;
/** How far the picture reaches below its box, to hide the table's front edge at the very bottom of it. */
const BLEED = 8;
/** Upright screens get the upright picture. The same test picks the still in the markup below. */
export const TALL = "(max-aspect-ratio: 1/1)";

const load = (src: string) => new Promise<HTMLImageElement>((ok, bad) => {
  const im = new Image();
  im.decoding = "async";
  im.onload = () => ok(im);
  im.onerror = () => bad(new Error("missing picture " + src));
  im.src = src;
});
/** Waits until the page has finished loading and the browser has a quiet moment. */
const settled = () => new Promise<void>((ok) => {
  const idle = () => { if ("requestIdleCallback" in window) requestIdleCallback(() => ok(), { timeout: 1500 }); else setTimeout(ok, 400); };
  if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
});
const saver = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

export function LampTable({ alt, onMood, className }: { alt: string; onMood?: (m: Mood) => void; className?: string }) {
  const calm = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ clock: TableClock; plate: Plate; now: () => number; redraw: () => void } | null>(null);
  const [shape, setShape] = useState<Shape>(() => (typeof matchMedia !== "undefined" && matchMedia(TALL).matches ? "tall" : "wide"));
  const [ready, setReady] = useState(false);
  const [over, setOver] = useState(false);
  const mood = useRef(onMood);
  mood.current = onMood;

  useEffect(() => {
    if (typeof matchMedia === "undefined") return;
    const mq = matchMedia(TALL);
    const on = () => setShape(mq.matches ? "tall" : "wide");
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  useEffect(() => {
    let dead = false, raf = 0, stage: Stage | null = null;
    let stopWatching = () => {};
    setReady(false);
    live.current = null;
    if (saver()) return;
    void (async () => {
      await settled();
      if (dead || !canvas.current) return;
      const plate = PLATES[shape], dir = `/media/table/${shape}/`;
      const [{ Stage }, chroma, ...light] = await Promise.all([import("./stage"), load(dir + "chroma.avif"), ...plate.layers.map((l) => load(`${dir}${l.name}.avif`))]);
      const el = canvas.current;
      if (dead || !el) return;
      el.width = light[0].naturalWidth;
      el.height = light[0].naturalHeight;
      stage = new Stage(el, plate, light, chroma);
      const clock = new TableClock(plate.lamps, calm);
      const t0 = performance.now();
      const now = () => (performance.now() - t0) / 1000;
      let said: Mood | null = null, visible = true, last = -1, slow = 0;
      const draw = () => {
        const t = now();
        clock.tick(t);
        stage!.draw(clock.frame(t));
        const m = clock.mood(t);
        if (m !== said) { said = m; mood.current?.(m); }
      };
      const loop = (ms: number) => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden || ms - last < 30) return;      // about 30 frames a second is plenty for a flame
        const gap = ms - last;
        last = ms;
        const a = performance.now();
        draw();
        // A device that can't keep up gets the still table: every lamp lit, no more drawing.
        slow = performance.now() - a > 45 || (gap > 160 && gap < 2000) ? slow + 1 : 0;
        if (slow > 12) { cancelAnimationFrame(raf); clock.litAt.forEach((x, i) => { if (x === null) clock.litAt[i] = now() - 5; }); draw(); }
      };
      live.current = { clock, plate, now, redraw: draw };
      draw();
      if (dead) return;
      setReady(true);
      if (calm) return;
      if (typeof IntersectionObserver !== "undefined") {
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
        io.observe(el);
        stopWatching = () => io.disconnect();
      }
      raf = requestAnimationFrame(loop);
    })().catch(() => { /* no WebGL, or a picture didn't load: the still picture says it all */ });
    return () => { dead = true; cancelAnimationFrame(raf); stopWatching(); stage?.dispose(); };
  }, [shape, calm]);

  const under = (ev: PointerEvent) => {
    const l = live.current, el = box.current;
    if (!l || !el) return -1;
    const r = el.getBoundingClientRect();
    return lampAt(l.plate.lamps, toPicture(ev.clientX - r.left, ev.clientY - r.top, r.width, r.height + BLEED, l.plate.aspect), l.plate.aspect);
  };

  return (
    <div
      ref={box}
      role="img"
      aria-label={alt}
      data-live={ready ? "on" : "off"}
      data-shape={shape}
      className={cn("lamp-table absolute inset-0 overflow-hidden", over && "cursor-pointer", className)}
      onPointerMove={(ev) => { const i = under(ev); setOver(i >= 0 && live.current?.clock.litAt[i] === null); }}
      onPointerLeave={() => setOver(false)}
      onClick={(ev) => {
        const l = live.current, i = under(ev as unknown as PointerEvent);
        if (l && l.clock.tap(i, l.now())) { l.redraw(); setOver(false); }
      }}
    >
      <picture>
        <source media={TALL} type="image/avif" srcSet="/media/table/tall/half.avif" />
        <source media={TALL} srcSet="/media/table/tall/half.webp" />
        <source type="image/avif" srcSet="/media/table/wide/half.avif" />
        <img src="/media/table/wide/half.webp" alt="" fetchPriority="high" decoding="async" style={{ height: `calc(100% + ${BLEED}px)` }} className="absolute top-0 left-0 w-full max-w-none object-cover object-bottom" />
      </picture>
      <canvas ref={canvas} aria-hidden="true" style={{ height: `calc(100% + ${BLEED}px)` }} className={cn("absolute top-0 left-0 w-full object-cover object-bottom transition-opacity duration-700 motion-reduce:transition-none", ready ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
