// Looking through a headset on /look: the room, that headset's picture on top of it, and a head and a hand that go where the
// mouse, a finger or the arrow keys say. The sitting inside is the one a real headset runs (components/purna/xr), on a pretend
// one (pretend.ts). Nothing of it is kept: no round, no settings.
import type { XrHandle, XrStatus, XrWords } from "@/components/purna/xr";
import type { Lang } from "@/lib/lang";
import { DOWN, drag, follow, frameOf, gazeAt, pointedAt, TABLE, tableIn, toward, wayTo, type Head, type V3 } from "@/lib/look-around";
import { seenOf, type LookDevice } from "@/lib/look-devices";
import { USUAL } from "@/lib/play-settings";
import { recordOf, seedFromUrl, setTable } from "@/lib/round";
import type { SessionJson } from "@/lib/types";
import { makeSessionId, type PurnaEngine } from "../../../../../Assets/Scripts/Core/PurnaEngine";
import type { Side, Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import bell from "../../../../../Assets/Audio/bell.wav?url";
import light from "../../../../../Assets/Audio/light.wav?url";
import tick from "../../../../../Assets/Audio/tick.wav?url";
import { pretend, type Pretend } from "./pretend";
import type { LivingRoom } from "./room";

export type Runner = typeof import("@/components/purna/xr");
/** `box`: all of it. `room`: the canvas behind. `holder`: the headset's picture goes in here. `edge`: what's round its view. */
export interface Parts { box: HTMLElement; room: HTMLCanvasElement; holder: HTMLElement; edge: HTMLElement; ring: HTMLElement }
export type Moment = "opening" | "in" | "over" | "failed";
export interface Hooks { status: (s: XrStatus | null) => void; now: (m: Moment) => void }

/** A press that isn't somebody's finger on a button lasts this long (ms). */
const HOLD = 120;
/** And every one of them this many pictures at least, with as many before it for the hand to get there: on a slow machine a quick
 *  click would fall between two pictures, and nobody in there would see it. */
const SEEN = 2;
/** How long the outline lies on the table before it's set down by itself (ms). */
const SETTLE = 1100;
/** Where the hand points while there's nothing to point at: down, at the near edge of the table. */
const LAP: V3 = [0.12, TABLE - 0.1, -0.34], MIDDLE: V3 = [0, TABLE, -0.65];
/** A canvas never gets more points than this, and gives some up while the machine can't keep pace. */
const MOST = 2_200_000, SLOW_MS = 30;
/** The head goes on turning for so long after the mouse last moved: enough to get all the way, and then it rests (seconds). */
const TURNS = 1.4;
/** The view moves a little with the mouse even while the head rests, so it never looks like a photo (radians). */
const SWAY = 0.045;

const wait = (ms: number) => new Promise<void>((ok) => { setTimeout(ok, ms); });

export class View {
  private device: LookDevice | null = null; private on: Pretend | null = null; private handle: XrHandle | null = null; private room: LivingRoom | null = null;
  private w = 1; private h = 1; private ratio = 1; private soft = 1;
  private want: Head = { yaw: 0, pitch: DOWN }; private head: Head = { yaw: 0, pitch: DOWN };
  /** The mouse, from the middle of the picture: -1 to 1. `hand`: there's something to point with just now. */
  private x = 0; private y = 0; private hand = false; private keys = false;
  /** For how much longer the head follows it. */
  private follows = 0;
  /** It presses by itself for a moment, to set the table down. */
  private busy = false;
  private last = 0; private slow = 0; private loop = 0; private asleep = false;
  private turn = 0;                                               // counts the headsets, so one that's late knows it isn't wanted
  private ended: Promise<void> = Promise.resolve();
  private gone = false;
  /** The first one has been on: until then the still picture hides how its table is set down. */
  private shown = false;
  /** What they've chosen in there, kept as long as the page is open. */
  private set = { theme: "lamps" as Theme, side: "L" as Side, learn: true };
  private played = false;
  /** Whether the words are read aloud. */
  aloud = true;

  constructor(private p: Parts, private runner: Runner, private words: XrWords, private lang: Lang, private hooks: Hooks) {
    this.size();
    const step = () => { this.loop = requestAnimationFrame(step); if (!this.on && !this.asleep) this.step(); };
    step();
  }

  furnish(room: LivingRoom) { this.room = room; this.size(); }

  /** Puts on another one; the one they had comes off first. They go on where they were. */
  async wear(d: LookDevice): Promise<void> {
    const mine = ++this.turn;
    this.hooks.now("opening");
    this.p.box.removeAttribute("data-live");
    this.todo.length = 0;
    this.handle?.end();
    await this.ended;
    if (mine !== this.turn || this.gone) return;
    this.device = d;
    this.p.box.dataset.room = d.room;
    this.p.box.toggleAttribute("data-grey", !!d.grey);
    this.want = { yaw: 0, pitch: gazeAt(d.room === "evening" ? "choose" : "place", this.w, this.h, seenOf(d)) };
    this.size();
    const on = (this.on = pretend(d, this.p.holder, () => this.step()));
    this.size();
    if (this.asleep) on.rest(true);
    let over = () => {};
    this.ended = new Promise<void>((ok) => { over = ok; });
    let table = { e: null as PurnaEngine | null, startedAt: "", session: null as SessionJson | null }, set = false, screen = "", straight = false;
    const use = () => ({ ...USUAL, level: "easy" as const, theme: this.set.theme, side: this.set.side });
    try {
      const handle = await this.runner.startXr({
        mode: on.mode, sounds: { bell, light, tick }, words: () => this.words, lang: this.lang,
        set: () => ({ ...this.set, large: false, bellVolume: USUAL.bellVolume, dwell: false, hand: "either", theirs: false, check: false, aloud: this.aloud && !!navigator.userActivation?.hasBeenActive }),
        change: ({ learned, ...patch }) => { this.set = { ...this.set, ...patch, learn: learned ? false : patch.theme && patch.theme !== this.set.theme ? true : this.set.learn }; },
        deal: (hold) => { this.played = true; return setTable(use(), null, undefined, { bisect: false, hand: "either", input: hold ? "dwell" : "pinch", ...seedFromUrl() }); },
        keep: (e, startedAt) => { const session = recordOf(e, startedAt, makeSessionId(Date.now(), Math.random()), "webxr"); table = { e, startedAt, session }; return session; },
        felt: (c) => { table.e!.setComfort(c); return (table.session = recordOf(table.e!, table.startedAt, table.session!.sessionId, "webxr")); },
        restDue: () => false, presses: true,
        onStatus: (s) => {
          if (s.caption || s.pills.length) { on.told(); if (this.shown || s.screen !== "place") { this.shown = true; this.p.box.setAttribute("data-live", ""); } }
          if (s.screen !== screen) { screen = s.screen; this.want = { yaw: 0, pitch: gazeAt(screen, this.w, this.h, seenOf(d)) }; this.follows = 0; }
          if (s.screen === "place" && s.caption && !set) { set = true; void this.setDown(mine); }
          // On from the last headset: they were in the middle of something, so there's no choosing again. (A press too soon after
          // the one that set the table down doesn't count in there.)
          if (screen === "choose" && this.played && s.caption && !straight) { straight = true; void (async () => { while (mine === this.turn && screen === "choose") { await wait(400); this.handle?.press("start"); } })(); }
          if (mine === this.turn) this.hooks.status(s);
        },
        onEnd: () => {
          if (this.on === on) { this.on = null; this.handle = null; }
          on.remove();
          over();
          if (mine === this.turn && !this.gone) { this.played = false; this.hooks.status(null); this.hooks.now("over"); }
        },
      });
      if (this.gone || mine !== this.turn) { handle.end(); return; }
      this.handle = handle;
      this.hooks.now("in");
    } catch (err) {
      if (this.on === on) { this.on = null; on.remove(); }
      over();
      // They left the page, or picked another one, while this one was still opening: nothing went wrong.
      if (mine !== this.turn || this.gone) return;
      console.error(err);
      this.hooks.now("failed");
    }
  }
  /** Sets the table where it is, as people do with their first pinch. */
  private async setDown(mine: number) {
    const mineStill = () => mine === this.turn && !!this.on;
    this.busy = true;
    await wait(SETTLE);
    if (mineStill()) await this.tap(MIDDLE);
    if (mine === this.turn) this.busy = false;
  }

  /** The size of everything: the page's picture, and where on it the headset's view lies. */
  size() {
    const { box, holder, edge } = this.p, w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    this.w = w;
    this.h = h;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.ratio = Math.min(ratio, Math.sqrt(MOST / (w * h))) * this.soft;
    this.room?.size(w, h, this.ratio);
    const d = this.device;
    if (!d) return;
    const f = frameOf(w, h, d.view), s = frameOf(w, h, seenOf(d)), put = (e: HTMLElement, r: { left: number; top: number; width: number; height: number }) => Object.assign(e.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    put(holder, f.at);
    put(edge, s);
    this.on?.draw(f.drawn, f.at.width * this.ratio, f.at.height * this.ratio);
  }

  /** Before each picture: the head goes on turning, the hand goes on pointing, and the room is drawn from the same eyes. */
  private step() {
    const now = performance.now(), took = now - this.last, dt = Math.min(0.1, took / 1000);
    this.last = now;
    // It can't keep up: a softer picture, a step at a time.
    this.slow = took > SLOW_MS && took < 1000 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 40 && this.soft > 0.5) { this.slow = 0; this.soft *= 0.8; this.size(); }
    const reach = this.device ? seenOf(this.device) : { left: 45, right: 45, up: 45, down: 45 };
    if (this.hand && !this.busy && this.follows > 0) { this.follows -= dt; this.want = follow(this.want, this.x, this.y, this.w, this.h, reach, dt); }
    const sway = this.hand && !this.keys ? SWAY : 0;
    this.head = { yaw: toward(this.head.yaw, this.want.yaw - this.x * sway, dt), pitch: toward(this.head.pitch, this.want.pitch - this.y * sway * 0.6, dt) };
    this.on?.head(this.head.yaw, this.head.pitch);
    this.on?.point(this.todo[0]?.to ?? (this.busy ? MIDDLE : this.hand ? this.under() : LAP));
    this.room?.draw(this.head.yaw, this.head.pitch);
    this.since++;
    const next = this.todo[0];
    if (next && this.since > SEEN && now >= next.at) { this.todo.shift(); this.since = 0; this.on?.press(next.down); this.p.ring.toggleAttribute("data-down", next.down); next.done?.(); }
  }

  // ---- what people do ------------------------------------------------------------------------------------------------
  private at(ev: PointerEvent) { const r = this.p.box.getBoundingClientRect(); return { x: ((ev.clientX - r.left) / r.width) * 2 - 1, y: ((ev.clientY - r.top) / r.height) * 2 - 1 }; }
  /** What's under the mouse, in the room. */
  private under(): V3 { return pointedAt(wayTo(this.x, this.y, this.w, this.h, this.head.yaw, this.head.pitch), tableIn(this.device?.room ?? "cameras")); }
  private put(x: number, y: number, hand = true) {
    this.follows = TURNS;
    this.x = Math.max(-1, Math.min(1, x));
    this.y = Math.max(-1, Math.min(1, y));
    this.hand = hand;
    this.p.ring.style.translate = `${((this.x + 1) / 2) * this.w}px ${((this.y + 1) / 2) * this.h}px`;
    this.p.ring.toggleAttribute("data-there", hand);
  }
  /** Presses and lets go, in this order, each before a picture that will show it, and with the hand on what was meant.
   *  `since`: pictures since the last of them. */
  private todo: { down: boolean; at: number; to: V3; done?: () => void }[] = []; private since = 0; private pressing: V3 | null = null;
  private hold(down: boolean, to: V3, ms = 0, done?: () => void) { if (!this.todo.length) this.since = 0; this.todo.push({ down, to, at: performance.now() + ms, done }); }
  /** A press all of its own: at the end of a tap, or from a key. Over once it has been let go. */
  private tap(to: V3): Promise<void> { this.hold(true, to); return new Promise((ok) => this.hold(false, to, HOLD, ok)); }

  private finger: { id: number; x: number; y: number; x0: number; y0: number; moved: boolean } | null = null;
  readonly down = (ev: PointerEvent) => {
    if (ev.button !== 0 || (ev.target as Element).closest("button, a")) return;
    this.keys = false;
    const { x, y } = this.at(ev);
    if (ev.pointerType === "mouse") { this.put(x, y); if (!this.busy && this.todo.length < 5) { this.pressing = this.under(); this.hold(true, this.pressing); } return; }
    this.finger = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, moved: false };
  };
  readonly move = (ev: PointerEvent) => {
    const { x, y } = this.at(ev), f = this.finger;
    if (ev.pointerType === "mouse") { this.keys = false; this.put(x, y); return; }
    if (!f || f.id !== ev.pointerId) return;
    if (!f.moved && Math.hypot(ev.clientX - f.x0, ev.clientY - f.y0) < 8) return;
    // The picture comes along from where the finger went down: a quick flick can be one single move.
    if (!f.moved) { f.moved = true; this.p.box.setPointerCapture?.(f.id); }
    if (this.device) this.want = drag(this.want, ev.clientX - f.x, ev.clientY - f.y, this.w, this.h, seenOf(this.device));
    f.x = ev.clientX;
    f.y = ev.clientY;
  };
  readonly up = (ev: PointerEvent) => {
    if (ev.pointerType === "mouse") { this.letGo(); return; }
    const f = this.finger, { x, y } = this.at(ev);
    this.finger = null;
    if (!f || f.moved || f.id !== ev.pointerId || this.busy) return;
    this.put(x, y);
    void this.tap(this.under()).then(() => wait(200)).then(() => { if (!this.finger && !this.keys) this.put(this.x, this.y, false); });
  };
  private letGo() { if (this.pressing) { this.hold(false, this.pressing); this.pressing = null; } }
  readonly leave = (ev: PointerEvent) => { if (ev.pointerType === "mouse") { this.letGo(); if (!this.keys) this.put(this.x, this.y, false); } else this.finger = null; };
  /** The arrow keys move the hand, and the head follows; Enter or the space bar presses. True when the key was one of these. */
  key(name: string, shift: boolean): boolean {
    const step = (shift ? 0.24 : 0.09) * (this.h / this.w), by = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step * (this.w / this.h)], ArrowDown: [0, step * (this.w / this.h)] }[name];
    if (by) {
      if (!this.keys) { this.keys = true; if (!this.hand) this.put(0, 0); }
      // The hand stays inside the view, so holding a key down turns the head and doesn't lose the ring.
      const f = this.device ? frameOf(this.w, this.h, seenOf(this.device)).at : { width: this.w, height: this.h }, a = (f.width / this.w) * 0.86, b = (f.height / this.h) * 0.86;
      this.put(Math.max(-a, Math.min(a, this.x + by[0])), Math.max(-b, Math.min(b, this.y + by[1])));
      return true;
    }
    if (name !== "Enter" && name !== " ") return false;
    this.keys = true;
    this.put(this.x, this.y);
    if (!this.busy && !this.todo.length) void this.tap(this.under());
    return true;
  }
  press(id: string) { this.handle?.press(id); }
  /** The words from the next headset on. False when they're the ones it has. */
  speak(words: XrWords, lang: Lang): boolean { if (lang === this.lang) return false; this.words = words; this.lang = lang; return true; }
  use(what: "hands" | "controllers") { this.on?.use(what); }
  /** Nobody is looking: it has been scrolled away, or another tab is in front. */
  sleep(on: boolean) { if (this.asleep === on) return; this.asleep = on; this.last = performance.now(); this.on?.rest(on); }
  close() { this.gone = true; this.turn++; cancelAnimationFrame(this.loop); this.handle?.end(); this.room?.close(); }
}
