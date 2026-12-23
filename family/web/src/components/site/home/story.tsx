// The top of the home page: his plate, and what happens when you turn it. The visitor turns it, by scrolling, by dragging it
// round, or with the button; he eats the rest; then the camera pulls straight back over the table and the whole home.
//
// Every picture is a photograph-like render from straight above (scripts/brand). Between two of them the plate is really
// turned, and only the light is cross-faded, so it moves like a thing and not like a slideshow. The timeline and the camera
// are plain maths in lib/story.ts.
//
// Without scripts, or for people who ask for less motion, the same four lines stand under each other with a still picture
// each (.story in styles.css). Nothing is only in the moving version.
import { RotateCw } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Mark } from "@/components/brand/flower";
import { useSite } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { MARK, MARK_ANGLES } from "@/lib/flower";
import { inHeadset, startHref } from "@/lib/start";
import { AFTER_DINNER, clothAt, flowerAt, HANDS, HOME, homeFor, momentAt, scrollForAngle, shotAt, smooth, SQUARE, TABLE, type Moment, type Shot } from "@/lib/story";
import { cn } from "@/lib/utils";
import { MOVES } from "./moves";

/** A picture for every 30 degrees of the turn, and for every second bite of eight. */
const STEP = 30, BITE = 2;
const MARIGOLD = "#ffb11a", NIGHT = "#2a1140", DIR = "/media/story/";

/** Loads and draws the pictures. Anything that hasn't arrived is stood in for by its nearest neighbour. */
class Film {
  private pics = new Map<string, ImageBitmap | null>();
  private plate = document.createElement("canvas");
  private g: CanvasRenderingContext2D;
  private petal = new Path2D(MARK);
  constructor(private canvas: HTMLCanvasElement, readonly small: boolean, private type: "avif" | "webp", private onLoad: () => void) { this.g = canvas.getContext("2d")!; }

  async load(names: string[]) {
    for (const n of names) {
      if (this.pics.has(n)) continue;
      this.pics.set(n, null);
      try {
        const r = await fetch(`${DIR}${n}${this.small ? "-s" : ""}.${this.type}`);
        if (r.ok) { this.pics.set(n, await createImageBitmap(await r.blob())); this.onLoad(); }
      } catch { /* offline, or too old for this: the still picture stays */ }
    }
  }
  private pic = (n: string) => this.pics.get(n) ?? null;
  get ready() { return !!this.pic("rest"); }

  /** The two pictures either side of this moment, how far each still has to be turned, and how much of the second shows. */
  private pair(m: Moment, nudge: number): { a: ImageBitmap; ra: number; b: ImageBitmap | null; rb: number; k: number } | null {
    const step = STEP, angle = m.angle + nudge, near = (want: number) => {
      for (let d = 0; d <= 180; d += step) for (const x of [want - d, want + d]) {
        const p = x === 0 ? this.pic("rest") ?? this.pic("t000") : x === 180 ? this.pic("turned") ?? this.pic("t180") : x > 0 && x < 180 ? this.pic(`t${String(x).padStart(3, "0")}`) : null;
        if (p) return { p, at: x };
      }
      return null;
    };
    if (m.eaten > 0) {
      const each = BITE, n = m.eaten / each, i = Math.floor(n), k = smooth(Math.min(1, (n - i) / 0.35));      // a bite, then a rest
      const of = (j: number) => (j <= 0 ? near(180)?.p : j * each >= 8 ? this.pic("clean") ?? this.pic("e8") : this.pic(`e${j * each}`)) ?? null;
      const a = of(i) ?? near(180)?.p ?? null;
      return a ? { a, ra: 0, b: of(i + 1), rb: 0, k } : null;
    }
    const lo = Math.min(180, Math.floor(angle / step) * step), A = near(lo), B = lo < 180 ? near(lo + step) : null;
    if (!A) return null;
    return { a: A.p, ra: angle - A.at, b: B && B.p !== A.p ? B.p : null, rb: B ? angle - B.at : 0, k: (angle - lo) / step };
  }

  draw(m: Moment, shot: Shot, w: number, h: number, ratio: number, nudge = 0) {
    const g = this.g, { x, y, s } = shot;
    if (this.canvas.width !== Math.round(w * ratio) || this.canvas.height !== Math.round(h * ratio)) { this.canvas.width = Math.round(w * ratio); this.canvas.height = Math.round(h * ratio); }
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.imageSmoothingQuality = "high";
    g.fillStyle = MARIGOLD;
    g.fillRect(0, 0, w, h);
    const cloth = m.bloom > 0 ? clothAt(w, h, shot, m.bloom) : null, inside = !cloth?.full;
    if (m.pull > 0 && inside) {
      // The tablecloth is the page's own marigold, so the table comes in without a seam. It's the sharper inset of the home.
      const come = Math.min(1, m.pull / 0.16), shape = homeFor(w, h), home = this.pic(`home-${shape}`), table = this.pic("table"), hands = this.pic("hands");
      const lay = (p: ImageBitmap, b: { left: number; up: number; w: number; h: number }, a: number) => { g.globalAlpha = a; g.drawImage(p, x - b.left * s, y - b.up * s, b.w * s, b.h * s); };
      if (home) lay(home, HOME[shape], come);
      const sharp = smooth(Math.min(1, Math.max(0, (s - 1.2) / 1.2)));      // no longer needed once it's small
      if (table && sharp > 0) lay(table, TABLE, come * sharp);
      if (hands && s > 3) lay(hands, HANDS, come * smooth(Math.min(1, (s - 3) / 2)));
      g.globalAlpha = 1;
    }
    const pair = inside ? this.pair(m, nudge) : null;
    if (pair) {
      const side = Math.min(2000, Math.max(2, Math.round(SQUARE * s * ratio))), c = this.plate, q = c.getContext("2d")!;
      if (c.width !== side) c.width = c.height = side; else q.clearRect(0, 0, side, side);
      q.imageSmoothingQuality = "high";
      const put = (p: ImageBitmap, turn: number, alpha: number, how: GlobalCompositeOperation) => {
        q.setTransform(1, 0, 0, 1, side / 2, side / 2);
        q.rotate((turn * Math.PI) / 180);
        q.globalAlpha = alpha;
        q.globalCompositeOperation = how;
        q.drawImage(p, -side / 2, -side / 2, side, side);
      };
      // Added together in their shares, so a soft shadow in both pictures stays one shadow.
      const k = pair.b ? pair.k : 0;
      if (k < 1) put(pair.a, pair.ra, 1 - k, "source-over");
      if (pair.b && k > 0) put(pair.b, pair.rb, k, "lighter");
      q.setTransform(1, 0, 0, 1, 0, 0);
      q.globalAlpha = 1;
      q.globalCompositeOperation = "source-over";
      g.drawImage(c, x - (SQUARE / 2) * s, y - (SQUARE / 2) * s, SQUARE * s, SQUARE * s);
    }
    if (m.veil > 0 && inside) {
      const v = g.createLinearGradient(0, 0, x + w * 0.05, 0);
      v.addColorStop(0, `rgb(31 14 50 / ${0.94 * m.veil})`); v.addColorStop(0.62, `rgb(31 14 50 / ${0.86 * m.veil})`); v.addColorStop(1, "rgb(31 14 50 / 0)");
      g.fillStyle = v;
      g.fillRect(0, 0, x + w * 0.05, h);
      if (h > w) {                                                        // on a phone the words need the whole width
        const t = g.createLinearGradient(0, 0, 0, h * 0.42);
        t.addColorStop(0, `rgb(31 14 50 / ${0.94 * m.veil})`); t.addColorStop(0.7, `rgb(31 14 50 / ${0.86 * m.veil})`); t.addColorStop(1, "rgb(31 14 50 / 0)");
        g.fillStyle = t;
        g.fillRect(0, 0, w, h * 0.42);
      }
    }
    if (cloth) {
      g.globalAlpha = Math.min(1, m.bloom / 0.07);                         // what stood on the table goes first
      g.fillStyle = MARIGOLD;
      g.beginPath();
      g.arc(cloth.x, cloth.y, cloth.r, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      const f = flowerAt(w, h, smooth(Math.min(1, m.bloom / 0.8)), cloth);
      MARK_ANGLES.forEach((a, i) => {
        const right = i < 4, turn = right ? i : 11 - i, k = smooth(Math.min(1, Math.max(0, (m.bloom - 0.27 - turn * 0.06) / 0.3)));      // down the right, then down the left
        if (k <= 0) return;
        g.save();
        g.translate(f.x, f.y);
        g.rotate((a * Math.PI) / 180);
        g.scale((f.r / 50) * k, (f.r / 50) * k);
        g.translate(-50, -50);
        g.fillStyle = right ? NIGHT : "#ffffff";
        g.fill(this.petal);
        g.restore();
      });
    }
  }
}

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
    if (typeof createImageBitmap !== "function" || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) { el.dataset.still = ""; return; }
    const lines = [...stage.querySelectorAll<HTMLElement>("[data-line]")], first = stage.querySelector("img");
    let w = stage.clientWidth, H = stage.clientHeight, raf = 0, shown = -1, last = 0, seen = false, dead = false, glide = 0, rock = 0, rocked = false;
    const small = w < 760, ratio = Math.min(2, window.devicePixelRatio || 1);
    const film = new Film(cv, small, first?.currentSrc.endsWith(".webp") ? "webp" : "avif", () => { if (film.ready) setOn(true); wake(); });

    const target = () => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - H))); };
    const toScroll = (p: number) => el.offsetTop + p * (el.offsetHeight - H);
    function words(m: Moment) {
      lines.forEach((l, i) => {
        const v = m.lines[i];
        l.style.opacity = String(v);
        l.style.setProperty("--rise", `${(1 - v) * 28}px`);
        for (const a of l.querySelectorAll(".story-links, .story-turn")) a.toggleAttribute("inert", v < 0.05);        // what can't be seen can't be pressed
      });
      document.documentElement.toggleAttribute("data-film", shown > 0.03 && shown < 0.985);      // the header steps aside (styles.css)
    }
    function frame(now: number) {
      raf = 0;
      if (dead) return;
      const to = target(), dt = Math.min(60, now - (last || now));
      last = now;
      shown = shown < 0 || Math.abs(to - shown) < 0.0004 ? to : shown + (to - shown) * (1 - Math.exp(-dt / 85));                // takes the steps out of a mouse wheel
      const m = momentAt(shown);
      let nudge = 0;
      if (rock) { const k = (now - rock) / 1500; if (k >= 1 || shown > 0.03) rock = 0; else nudge = 15 * Math.sin(Math.PI * k) ** 2; }
      words(m);
      if (film.ready) film.draw(m, shotAt(w, H, m.pull), w, H, ratio, nudge);
      if (shown !== to || rock) wake(); else last = 0;
    }
    function wake() { if (!raf && seen && !dead) raf = requestAnimationFrame(frame); }

    // The first picture at once, the turn as soon as the page is quiet, the home when they start to move.
    const turn = ["t030", "t060", "t090", "t120", "t150", "turned", "e2", "e4", "e6", "clean"];
    let asked = false;
    const home = () => film.load(["table", `home-${homeFor(w, H)}`, "hands"]);
    const fetchAll = () => { if (asked) return; asked = true; void film.load(["rest", ...turn]).then(home); };
    const idle = window.setTimeout(fetchAll, 700);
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
    const round = (e: PointerEvent) => { const r = stage.getBoundingClientRect(), s = shotAt(w, H, 0); return { a: (Math.atan2(e.clientY - r.top - s.y, e.clientX - r.left - s.x) * 180) / Math.PI, d: Math.hypot(e.clientX - r.left - s.x, e.clientY - r.top - s.y) / s.s }; };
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

    const size = new ResizeObserver(() => { w = stage.clientWidth; H = stage.clientHeight; if (asked) void home(); wake(); });      // a turned phone needs the other shape
    size.observe(stage);
    const near = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else document.documentElement.removeAttribute("data-film"); }, { rootMargin: "20% 0px" });
    near.observe(el);
    window.addEventListener("scroll", onScroll, { passive: true });
    ["wheel", "touchstart", "keydown"].forEach((k) => window.addEventListener(k, stopGlide, { passive: true }));
    stage.addEventListener("pointerdown", down); stage.addEventListener("pointermove", move); stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    void film.load(["rest"]);
    return () => {
      dead = true;
      cancelAnimationFrame(raf); stopGlide(); clearTimeout(idle); clearInterval(hint); size.disconnect(); near.disconnect();
      window.removeEventListener("scroll", onScroll);
      ["wheel", "touchstart", "keydown"].forEach((k) => window.removeEventListener(k, stopGlide));
      stage.removeEventListener("pointerdown", down); stage.removeEventListener("pointermove", move); stage.removeEventListener("pointerup", up); stage.removeEventListener("pointercancel", up);
      document.documentElement.removeAttribute("data-film");
    };
  }, []);

  const cta = <Button asChild size="xl"><a id="start" href={start.href}>{start.words}</a></Button>;
  return (
    <section ref={root} id="story" data-on={on || undefined} aria-labelledby="hero-h" className="story on-marigold">
      <div ref={pin} className="story-pin">
        <canvas ref={canvas} aria-hidden="true" className="story-film" />
        <Line i={0} still={<Pic name="rest" alt={h.picture} eager />} over={<button type="button" className="story-turn" onClick={() => run.current?.(AFTER_DINNER)}><RotateCw aria-hidden="true" className="size-[22px]" />{h.turn}</button>}>
          <h1 id="hero-h" className="display m-0 text-[clamp(52px,7.7vw,108px)] leading-[0.93]">{h.lines[0]}</h1>
          <p className="m-0 mt-5 max-w-[24ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] md:mt-7">{h.sub}</p>
          <div className="story-links mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 md:mt-9">{cta}<a href="/for-therapists" className="text-[18px] font-semibold text-inherit decoration-2 underline-offset-[6px]">{h.therapist}</a></div>
        </Line>
        <Line i={1} still={<Pic name="clean" alt="" />}><p className="sr-only">{h.eaten}</p><p className="display m-0 text-[clamp(44px,5.5vw,84px)] leading-[0.96]">{h.lines[1]}</p></Line>
        <Line i={2} night still={<Pic name="home" alt="" wide />}>
          <p className="sr-only">{h.home}</p>
          <p className="display m-0 text-[clamp(44px,6.1vw,88px)] leading-[0.95]">{h.lines[2]}</p>
          <p className="m-0 mt-5 max-w-[26ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] md:mt-7">{h.homeSub}</p>
        </Line>
        <Line i={3} still={<Mark tone="marigold" className="mx-auto h-auto w-full max-w-[420px]" />}>
          <p className="display m-0 text-[clamp(46px,6.5vw,106px)] leading-[0.95]">{h.lines[3]}</p>
          <p className="m-0 mt-5 max-w-[30ch] text-[clamp(20px,1.75vw,27px)] leading-[1.32] md:mt-7">{h.ready}</p>
          <div className="story-links mt-6 md:mt-9"><Button asChild size="xl"><a href={start.href}>{start.words}</a></Button></div>
          <p id="honest-label" className="m-0 mt-5 max-w-[44ch] text-[17px]">{h.honest}</p>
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
