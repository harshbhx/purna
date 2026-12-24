// The live table on /play: draws it (scene.ts), turns it when you drag, and tells the page which lamp you touched.
// Nothing here moves by itself: the page says where you're looking, what's lit and when a hint comes. For people who
// asked for less motion, and on a device too slow to animate (pace.ts), it's drawn only when something changes.
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { seenFraction, shadeGradient, type FeelLevel } from "@/lib/feel-neglect";
import type { Item, Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { camera } from "./camera";
import { catching, hintLight, rocking, type Cue } from "./motion";
import { Pace } from "./pace";
import type { TableFrame, TableScene } from "./scene";

/** Where each item is on the screen (pixels) once the table is seen from above. */
export interface Overhead { w: number; h: number; at: Map<number, { x: number; y: number; r: number }> }
export interface TableViewProps {
  items: Item[];
  /** Ids of the items that are lit. */
  lit: ReadonlySet<number>;
  theme: Theme; side: Side; large: boolean; neglect: FeelLevel;
  /** Where the person looks along the table (cm, left negative). */
  cx: number;
  /** While the camera follows their head: how far it has moved (cm to the right, and up), read each time it draws. */
  lean?: RefObject<[number, number]>;
  cue: Cue; beam: number;
  /** The item picked with the keyboard, or held by look to light, and how far the hold has got (0: just a ring). */
  selected: number | null; dwell: number;
  /** The broken one just touched: it rocks. `n` changes on every touch. */
  rocked: { id: number; n: number } | null;
  /** Seen from above, for the replay. */
  above: boolean;
  /** Brightness: 1, or less while a question is in front of it. */
  dim: number;
  /** A picture of this same table lies under it (first-picture.tsx): the live one fades in over it, already lit. */
  over?: boolean;
  onPick?: (it: Item) => void; onTurn?: (dx: number) => void; onHover?: (id: number | null) => void;
  /** Which one stands at a place on the screen (clientX, clientY), for a page that has words over the table. There once it's drawn. */
  find?: MutableRefObject<((x: number, y: number) => Item | undefined) | null>;
  onOverhead?: (o: Overhead) => void;
  /** This browser or device can't draw it. */
  onFail: () => void;
  children?: ReactNode;
}

/** Never draw more points than this, however big the screen. */
const MAX_POINTS = 2_300_000;
/** How far a finger may slide and still have pressed (px): a hair on the bare table; as far as a hand shakes, on the lamp it came down on. */
const STILL = 9, SHAKES = 32;
/** A finger that hasn't gone anywhere for this long only rests there (ms). */
const RESTS_MS = 600;
/** What a picture shows, to the nearest hair: two that match look the same. */
const looks = (f: TableFrame, ...more: unknown[]) => JSON.stringify([f, ...more], (_, v: unknown) => (typeof v === "number" ? Math.round(v * 200) / 200 : v));

export default function TableView(props: TableViewProps) {
  const host = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(props);
  latest.current = props;
  const calm = useReducedMotion();
  const [box, setBox] = useState({ w: 0, hfov: 60 });

  useEffect(() => {
    const el = host.current!, cv = canvas.current!;
    let dead = false, scene: TableScene | null = null, stop = () => {};
    void import("./scene").then(({ TableScene }) => {
      if (dead) return;
      try { scene = new TableScene(cv); } catch { latest.current.onFail(); return; }
      stop = run(scene);
    }, () => { if (!dead) latest.current.onFail(); });

    function run(s: TableScene) {
      const sharpest = Math.min(2, window.devicePixelRatio || 1), pace = new Pace(sharpest);
      let raf = 0, last = 0, sent = "", scale = sharpest;             // points per CSS pixel, as drawn now
      let drew = false, drawn = "", rested = false, restAt = 0;        // for a table that's drawn only when something changes
      let first = true;                                              // nothing has been drawn yet
      let cx = latest.current.cx, above = latest.current.above ? 1 : 0, dim = 0, over = -1, shown: Item[] = [];
      const lean: [number, number] = [0, 0];
      const litAt = new Map<number, number>();
      let rockAt = -9, rockId = -1, rockN = -1, cueAt = -9, cue: Cue = "none";

      function size() {
        const r = el.getBoundingClientRect(), want = rested ? Math.max(pace.scale, Math.min(1, sharpest)) : pace.scale;
        scale = Math.min(want, Math.sqrt(MAX_POINTS / Math.max(1, r.width * r.height)));
        const w = Math.max(2, Math.round(r.width * scale)), h = Math.max(2, Math.round(r.height * scale));
        setBox((b) => (b.w === r.width ? b : { w: r.width, hfov: camera(r.width / Math.max(1, r.height), 0).hfov }));
        sent = "";
        if (w === cv.width && h === cv.height) return;
        cv.width = w;
        cv.height = h;
        s.resize();
        drawn = "";
      }
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;
      ro?.observe(el);
      size();

      function frame(ms: number) {
        raf = requestAnimationFrame(frame);
        if (document.hidden) { last = 0; return; }
        const p = latest.current, t = ms / 1000, gap = last ? ms - last : 16;
        last = ms;
        // A device that can't keep up draws fewer points, so the picture still moves.
        const back = !drew && gap > 1000;
        if (drew && pace.took(gap, scale)) size();
        drew = false;
        const still = calm || pace.still;
        /** Moves a value toward another, quickly at first; at once for people who asked for less motion. */
        const toward = (from: number, to: number, perSecond: number, close: number) => {
          const v = calm ? to : from + (to - from) * (1 - Math.exp((-perSecond * Math.min(gap, 100)) / 1000));
          return Math.abs(v - to) < close ? to : v;
        };
        if (p.items !== shown) { shown = p.items; drawn = sent = ""; dim = first && p.over ? p.dim : 0; litAt.clear(); over = -1; p.items.forEach((it) => { if (p.lit.has(it.id)) litAt.set(it.id, t - 9); }); }
        cx = toward(cx, p.cx, 11, 0.01);
        const at0 = p.lean?.current ?? [0, 0];
        lean[0] = toward(lean[0], at0[0], 9, 0.01);
        lean[1] = toward(lean[1], at0[1], 9, 0.01);
        above = toward(above, p.above ? 1 : 0, 3.4, 0.002);
        dim = toward(dim, p.dim, 6, 0.004);
        s.place(p.items, p.theme);
        s.opts = { large: p.large, side: p.side, cut: p.neglect === "strong" };
        for (const it of p.items) { if (!p.lit.has(it.id)) litAt.delete(it.id); else if (!litAt.has(it.id)) litAt.set(it.id, t); }
        const lit = p.items.map((it) => { const at = litAt.get(it.id); return at === undefined ? 0 : calm ? 1 : catching(t - at + 0.02); });
        const toSide = p.side === "R" ? -1 : 1;
        const seen = p.neglect === "off" ? undefined : p.items.map((it) => seenFraction((Math.atan2((cx - it.x) * toSide, 65) * 180) / Math.PI, p.neglect));
        if (p.rocked && p.rocked.n !== rockN) { rockN = p.rocked.n; rockId = p.rocked.id; rockAt = t; }
        const since = t - rockAt;
        const rock = !calm && since < 0.9 ? p.items.map((it) => (it.id === rockId ? rocking(since) : 0)) : undefined;
        if (p.cue !== cue) { cue = p.cue; cueAt = t; }
        const { beam, reach } = hintLight(cue, t - cueAt, p.above ? 0 : p.beam, calm);
        const at = p.selected === null ? -1 : p.items.findIndex((it) => it.id === p.selected);
        const f: TableFrame = { cx, above, lean, lit, seen, rock, beam, reach: reach + cx * toSide, ring: at < 0 ? null : { at, strength: 1, turn: p.dwell > 0 ? p.dwell : -1 }, over: p.onPick ? over : -1, dim, t: still ? 1.7 : t };
        if (still) {
          // Soft while it's changing, if this device is slow, then once more, sharp, when it comes to rest.
          const now = looks(f, p.theme, s.opts);
          if (now !== drawn || back) {
            if (rested) { rested = false; size(); }
            drawn = now;
            restAt = ms + 200;
          } else if (rested || ms < restAt) return;
          else {
            const before = scale;
            rested = true;
            size();
            drawn = now;
            if (scale === before) return;
          }
        }
        s.draw(f);
        drew = true;
        if (first) { first = false; cv.dataset.drawn = ""; }
        if (above !== 1 || !p.onOverhead) { sent = ""; return; }
        const w = el.clientWidth, h = el.clientHeight, key = `${w}x${h}:${p.items.length}`;
        if (key === sent) return;
        sent = key;
        const m = new Map<number, { x: number; y: number; r: number }>();
        p.items.forEach((it, i) => { const q = s.where(i), e = s.edge(i); m.set(it.id, { x: ((q.x + 1) / 2) * w, y: ((1 - q.y) / 2) * h, r: (Math.abs(e.x - q.x) / 2) * w }); });
        p.onOverhead({ w, h, at: m });
      }
      raf = requestAnimationFrame(frame);

      // Drag to look along the table; a press lights what's under it. A hand may shake: until the finger leaves the lamp it came
      // down on, it's a press on that lamp, and the view keeps still.
      let down: { id: number; x: number; y: number; last: number; on?: Item; moved: boolean; at: number } | null = null, edge = 0, edgeRaf = 0, edgeT = 0;
      const at = (x: number, y: number) => { const r = cv.getBoundingClientRect(); return s.at(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); }, under = (e: PointerEvent) => at(e.clientX, e.clientY);
      const { find } = latest.current;
      if (find) find.current = (x, y) => latest.current.items[at(x, y)];
      const hover = (i: number) => {
        if (i === over) return;
        const p = latest.current;
        over = i;
        cv.style.cursor = !p.onPick ? "" : i >= 0 ? "pointer" : "grab";
        p.onHover?.(i >= 0 ? p.items[i].id : null);
      };
      const creep = (ms: number) => {
        edgeRaf = edge ? requestAnimationFrame(creep) : 0;
        const dt = edgeT ? Math.min(0.05, (ms - edgeT) / 1000) : 0;
        edgeT = ms;
        if (edge) latest.current.onTurn?.(edge * 22 * dt);
      };
      const onDown = (e: PointerEvent) => {
        const p = latest.current, now = performance.now();
        // A thumb may rest on the glass, or the palm: the finger that comes after it counts, unless the first is dragging just now.
        if (e.button !== 0 || !p.onPick || (down?.moved && now - down.at < RESTS_MS)) return;
        down = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, on: p.items[under(e)], moved: false, at: now };
        cv.setPointerCapture?.(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        const p = latest.current;
        if (!down) {
          if (e.pointerType === "touch") return;                       // it was resting there, and still is
          hover(under(e));
          // Look to light uses no buttons at all, so resting near an edge turns the view.
          const f = (e.clientX - cv.getBoundingClientRect().left) / cv.clientWidth;
          edge = p.onHover && e.pointerType === "mouse" ? (f < 0.1 ? -1 : f > 0.9 ? 1 : 0) : 0;
          if (edge && !edgeRaf) { edgeT = 0; edgeRaf = requestAnimationFrame(creep); }
          return;
        }
        if (e.pointerId !== down.id) return;
        const far = Math.hypot(e.clientX - down.x, e.clientY - down.y);
        if (far > STILL && (down.moved || far > SHAKES || !down.on || p.items[under(e)] !== down.on)) { Object.assign(down, { moved: true, x: e.clientX, y: e.clientY, at: performance.now() }); cv.style.cursor = "grabbing"; }
        if (down.moved) p.onTurn?.((-(e.clientX - down.last) / cv.clientWidth) * s.width());
        down.last = e.clientX;
      };
      const onUp = (e: PointerEvent) => {
        if (!down || e.pointerId !== down.id) return;
        const pressed = !down.moved && e.type === "pointerup", p = latest.current, it = down.on ?? p.items[under(e)];
        down = null;
        cv.style.cursor = "grab";
        if (pressed && it && p.items.includes(it)) p.onPick?.(it);       // unless another table has come meanwhile
      };
      const onLeave = () => { edge = 0; if (!down) hover(-1); };
      const lost = (e: Event) => { e.preventDefault(); if (!dead) latest.current.onFail(); };
      const on: [string, (e: never) => void][] = [["pointerdown", onDown], ["pointermove", onMove], ["pointerup", onUp], ["pointercancel", onUp], ["pointerleave", onLeave], ["webglcontextlost", lost]];
      for (const [name, f] of on) cv.addEventListener(name, f as EventListener);
      return () => {
        cancelAnimationFrame(raf);
        cancelAnimationFrame(edgeRaf);
        ro?.disconnect();
        if (find) find.current = null;
        for (const [name, f] of on) cv.removeEventListener(name, f as EventListener);
      };
    }
    return () => { dead = true; stop(); scene?.dispose(); };
  }, [calm]);

  return (
    <div ref={host} className="absolute inset-0 overflow-hidden">
      <canvas key={String(calm)} ref={canvas} aria-hidden="true" className="block size-full touch-none opacity-0 transition-opacity duration-500 ease-out select-none motion-reduce:transition-none data-drawn:opacity-100" />
      {props.neglect !== "off" && !props.above && (
        <div className="feel-shade pointer-events-none" data-level={props.neglect} aria-hidden="true" style={{ backgroundImage: shadeGradient(props.neglect, props.side, box.w, box.hfov) }} />
      )}
      {props.children}
    </div>
  );
}
