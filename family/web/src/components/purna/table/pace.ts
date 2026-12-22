// How sharply the live table is drawn on a device that can't keep up with it, worked out from how long frames take.

/** Points per CSS pixel it never goes below: any softer, and a broken edge is hard to tell from a whole one. */
export const SOFTEST = 0.5;
/** Slower than this (ms) and it looks jerky; much longer, and the page was hidden or still loading. */
const SLOW = 45, AWAY = 1500;

export class Pace {
  /** Points per CSS pixel, at most. */
  scale: number;
  /** Too slow to animate even at its softest: hold the flames still, and draw only when something changes. */
  still = false;
  private slow = 0;
  private before = 0;
  private first = true;

  constructor(sharpest: number) { this.scale = sharpest; }

  /** A frame drawn at `now` points per pixel took `gap` ms. True when the next ones have to be drawn another way. */
  took(gap: number, now: number): boolean {
    if (this.still || gap >= AWAY) return false;
    // The first frame also builds the shaders, and one long frame between short ones is a hiccup.
    if (this.first) { this.first = false; return false; }
    const usual = Math.min(gap, this.before || gap);
    this.before = gap;
    this.slow = usual > SLOW ? this.slow + Math.max(1, Math.min(4, usual / 100)) : Math.max(0, this.slow - 0.5);
    if (this.slow <= 7) return false;
    this.slow = 0;
    if (now <= SOFTEST) this.still = true;
    else this.scale = Math.max(SOFTEST, now * Math.max(0.4, Math.min(0.72, Math.sqrt(33 / usual))));   // a frame costs about as much as it has points
    return true;
  }
}
