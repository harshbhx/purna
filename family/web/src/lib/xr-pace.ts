// How steadily a headset shows its frames. A headset that falls behind makes people feel sick long before anyone notices a
// stutter, so while it does, there's less to draw: a step at a time, and never back up, because a picture that keeps changing
// is worse than one that's a little softer. Pure sums; components/purna/xr draws the conclusions.

/** What's done about it, in this order: the edges of the view are drawn more coarsely, then the whole of it a little, then
 *  the headset is asked for fewer frames a second, evenly. */
export const STEPS = ["edges", "softer", "slower"] as const;
export type Eased = 0 | 1 | 2 | 3;

const WINDOW = 90, LATE = 1.3, WAIT = 45;

export class Pace {
  /** How many frames took how many milliseconds: 0 to 199, and longer ones in the last. */
  readonly took = new Uint32Array(201);
  frames = 0;
  longest = 0;
  eased: Eased = 0;
  private last = -1; private skip = WAIT; private n = 0; private late = 0; private bad = 0;

  /** `rate`: frames a second the headset means to show, if it says. */
  constructor(private rate: number | null = null) {}
  /** The least time between two frames that's been usual, when the headset doesn't say (ms). */
  get due(): number { return 1000 / (this.rate && this.rate > 20 ? this.rate : this.usual()); }
  private usual() { const m = this.at(0.1); return m > 5 && m < 34 ? Math.min(120, 1000 / m) : 72; }

  /** A frame at `ms`. True when it's time to take the next step: ask `eased` which. */
  frame(ms: number): boolean {
    const took = this.last < 0 ? 0 : ms - this.last;
    this.last = ms;
    if (took <= 0) return false;
    // The first moments fetch and build things: they say nothing about the rest.
    if (this.skip > 0) { this.skip--; return false; }
    this.frames++;
    this.took[Math.min(200, Math.round(took))]++;
    this.longest = Math.max(this.longest, took);
    this.n++;
    if (took > this.due * LATE) this.late++;
    if (this.n < WINDOW) return false;
    // More than a third of a second's frames late, twice in a row: it isn't keeping up, and it wasn't a hiccup.
    this.bad = this.late > WINDOW * 0.34 ? this.bad + 1 : 0;
    this.n = this.late = 0;
    if (this.bad < 2 || this.eased >= STEPS.length) return false;
    this.bad = 0;
    this.skip = WAIT;
    this.eased = (this.eased + 1) as Eased;
    return true;
  }
  /** The headset's menu was open, or it was off the head: that wait isn't a frame. */
  rest() { this.last = -1; this.skip = Math.max(this.skip, 10); }

  /** The time that this share of the frames kept to (ms): 0.5 is the middle one, 0.95 the slow end. */
  at(share: number): number {
    const want = this.frames * share;
    let n = 0;
    for (let i = 0; i < this.took.length; i++) { n += this.took[i]; if (n >= want && n > 0) return i; }
    return 0;
  }
  /** The share of frames that came late. */
  get lateShare(): number {
    if (!this.frames) return 0;
    const line = this.due * LATE;
    let n = 0;
    for (let i = Math.ceil(line); i < this.took.length; i++) n += this.took[i];
    return n / this.frames;
  }
}
