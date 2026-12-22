// What the table on the home page does by itself, worked out from the clock alone so it can be tested without a screen.
// It behaves like the game: the right half is lit, the left is dark. Leave it alone and, after a few quiet seconds, a
// light comes from the left; then the lamps there catch, nearest the middle first. Tap a lamp and it lights at once.
import type { Frame, PlateLamp } from "./stage";

/** Quiet seconds before the hint, how long the hint lasts, and the gap between one lamp catching and the next. */
export const WAIT_S = 4, HINT_S = 2.6, STEP_S = 0.5;
export type Mood = "waiting" | "hint" | "lighting" | "whole";

/** A lamp catching: a quick flare that settles at 1 (x = seconds since it was lit). */
export const catching = (x: number) => (x <= 0 ? 0 : 1 + 0.5 * Math.exp(-5 * x) - 1.5 * Math.exp(-11 * x));
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export class TableClock {
  /** When each lamp was lit (seconds); null while it's dark. */
  readonly litAt: (number | null)[];
  private quietSince = 0;
  private hintAt: number | null = null;
  constructor(private lamps: PlateLamp[], private calm = false) {
    this.litAt = lamps.map((l) => (l.side === "R" ? -10 : null));
  }
  get lit(): number { return this.litAt.filter((t) => t !== null).length; }

  /** Lights lamp i. False when it was lit already. */
  tap(i: number, t: number): boolean {
    if (i < 0 || i >= this.litAt.length || this.litAt[i] !== null) return false;
    this.litAt[i] = t;
    this.quietSince = t;
    this.hintAt = null;
    return true;
  }

  mood(t: number): Mood {
    if (this.litAt.every((x) => x !== null && x <= t)) return "whole";
    if (this.hintAt === null) return "waiting";
    return t - this.hintAt < HINT_S ? "hint" : "lighting";
  }

  /** Moves the story on to time t. */
  tick(t: number): void {
    if (this.calm) return;                       // reduced motion: nothing moves unless it's tapped
    if (this.lit === this.lamps.length) return;
    if (this.hintAt === null) { if (t - this.quietSince >= WAIT_S) this.hintAt = t; return; }
    const since = t - this.hintAt - HINT_S;
    if (since < 0) return;
    const dark = this.lamps.map((l, i) => ({ i, x: l.x })).filter(({ i }) => this.litAt[i] === null).sort((a, b) => b.x - a.x);
    const last = Math.max(...this.litAt.map((x) => (x === null ? -Infinity : x)));
    if (dark.length && t - Math.max(last, this.hintAt + HINT_S - STEP_S) >= STEP_S) this.litAt[dark[0].i] = t;
  }

  frame(t: number): Frame {
    const lamps = this.litAt.map((at, i) => {
      if (at === null || at > t) return 0;
      const a = this.calm ? 1 : catching(t - at);
      // A slow, shallow breath. Nothing here gets near three changes a second (WCAG 2.3.1).
      return a * (this.calm ? 1 : 1 + 0.035 * Math.sin(t * 1.3 + i * 2.4) + 0.02 * Math.sin(t * 2.1 + i));
    });
    let beam = 0, reach = -0.3;
    if (this.hintAt !== null && !this.calm) {
      const x = t - this.hintAt, left = this.lamps.filter((l) => l.side === "L").length;
      const out = 1 - smooth((x - HINT_S) / (left * STEP_S));
      beam = 0.42 * smooth(x / 0.9) * out;
      reach = -0.25 + 0.8 * smooth(x / (HINT_S * 0.9));
    }
    return { lamps, moon: 1, beam, reach, t };
  }
}

/** Where a point on screen falls in a picture shown "cover", anchored to the bottom centre (both as 0..1). */
export function toPicture(px: number, py: number, w: number, h: number, aspect: number): { x: number; y: number } {
  const scale = Math.max(w / aspect, h);        // the picture's shown height
  const shownW = scale * aspect, shownH = scale;
  return { x: (px + (shownW - w) / 2) / shownW, y: (py + (shownH - h)) / shownH };
}

/** The lamp under a point in the picture, or -1. Generous: a fingertip is wider than a lamp. */
export function lampAt(lamps: PlateLamp[], p: { x: number; y: number }, aspect: number, reach = 1.9): number {
  let best = -1, d = Infinity;
  lamps.forEach((l, i) => {
    const e = Math.hypot(p.x - l.cx, (p.y - (l.cy - l.h * 0.35)) / aspect) / l.r;
    if (e < reach && e < d) { d = e; best = i; }
  });
  return best;
}
