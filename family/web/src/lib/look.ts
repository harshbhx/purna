// Where you look along the table, and how turning your head in front of the camera moves it. Only numbers here: the camera
// and the face tracker are in lib/follow-head.ts.

/** From the eyes to the middle of the table, cm (docs/02-DESIGN.md §2), and how far along it you can look. */
export const DIST = 65, REACH = 20;
/** The turn of the head for a view centred at x cm on the table, in degrees (left is positive). */
export const yawFor = (cx: number) => (Math.atan2(-cx, DIST) * 180) / Math.PI + 0; // + 0 turns -0 into 0
/** And back: where along the table a head turned this far points (degrees, left positive; cm to the right of the middle). */
export const alongOf = (yaw: number) => -DIST * Math.tan((Math.max(-60, Math.min(60, yaw)) * Math.PI) / 180) + 0;

const within = (x: number, from: number, to: number) => Math.min(to, Math.max(from, x));

/** What the tracker makes of one picture from the camera. */
export interface Face {
  /** How sure it is that there's a face, 0 to 1. */
  sure: number;
  /** Degrees turned, positive to the person's own left. */
  yaw: number;
  /** Where the face is in the picture, from its middle: to the person's own left, and up, as shares of half the picture. */
  left: number; up: number;
  /** How wide it is, as a share of the whole picture. */
  size: number;
}

/** A little more than the turn itself: the end of the table comes at 15 degrees, while the screen is still easy to see. */
const GAIN = 1.2;
/** Surely a face. How long one has to be there before the table follows it, and gone before it counts as lost (seconds). */
const SURE = 0.6, SETTLE_S = 0.7, LOST_S = 1.2;
/** A head that turns more than this meanwhile (degrees, from the first third of that time to the last) is still on its way somewhere,
 *  and that isn't straight ahead. After this long (seconds) it's taken as it is. */
const STILL = 4.5, WAIT_S = 3;
/** A face that's all at once this far from where theirs was (in faces), or this much bigger or smaller, is somebody else's. A face
 *  that has been away for a moment (seconds) may have moved further. */
const NEAR = 0.8, AWAY = { s: 0.3, near: 1.3 }, GROWN = 1.6;
/** Half of what a laptop's camera sees at arm's length, in cm, and how far the view goes along with a moving head. */
const HALF = { w: 35, h: 26 }, LEAN = { side: 9, down: 4, up: 6 };

/** How far a face moves in the picture between two looks (in faces) before the angle of the second is worth less, and next to nothing.
 *  The tracker looks where the face just was, and one that's a little off to the side looks turned. A shaking hand does that. */
const SHIFTED = { from: 0.07, to: 0.24, least: 0.15 };

/** Steadies a number that trembles: still while it rests, quick once it moves (the 1€ filter; Casiez and others, 2012). */
class Steady {
  speed = 0;
  private v = NaN;
  private at = 0;
  constructor(private slow: number, private quick: number) {}
  /** `trust`: how much this reading counts, up to 1. */
  next(x: number, t: number, trust = 1): number {
    const dt = within(t - this.at, 1 / 240, 0.5), share = (hz: number) => trust / (1 + 1 / (2 * Math.PI * hz * dt));
    this.at = t;
    if (Number.isNaN(this.v)) return (this.v = x);
    this.speed += ((x - this.v) / dt - this.speed) * share(1.2);
    this.v += (x - this.v) * share(this.slow + this.quick * Math.abs(this.speed));
    return this.v;
  }
}

/** How far from each other two readings are, in faces. */
const apart = (a: Face, b: Face) => Math.hypot(a.left - b.left, a.up - b.up) / (2 * Math.max(0.05, b.size));

/** Follows one head. Give it every reading, and take `cx` and `lean` from it whenever you draw. */
export class HeadTurn {
  /** Where they look: cm along the table, left negative. */
  cx = 0;
  /** How far the eyes have moved along with the head, in cm: to the right, and up. */
  lean: [number, number] = [0, 0];
  /** A face has been found, and the table follows it. */
  ready = false;
  /** They're turning at this moment. */
  moving = false;
  private straight = { yaw: 0, left: 0, up: 0 };
  private turn = new Steady(0.6, 0.05);
  private side = new Steady(0.9, 0.05);
  private height = new Steady(0.9, 0.05);
  private byHead = 0;
  private byHand = 0;
  /** While it settles: since when there's a face, and the readings of the last moment. */
  private there = -1;
  private first: [number, Face][] = [];
  private last = -9;
  private was: Face | null = null;

  /** `calm`: for people who asked for less motion. The turn is still theirs to make; the view just doesn't lean with them. */
  constructor(private calm: boolean) {}

  see(f: Face, t: number): void {
    if (f.sure < SURE) { this.moving = false; if (!this.ready) this.there = -1; return; }
    const dt = within(t - this.last, 0, 0.5), s = this.straight;
    const moved = this.was ? apart(f, this.was) : 0;
    if (this.ready && this.was && this.other(f, this.was, moved, t - this.last)) this.again();
    this.last = t;
    this.was = f;
    if (!this.ready) {
      // The way they face while it finds them is straight ahead, wherever the camera stands and however the head rests.
      const r = this.first;
      if (this.there < 0) { this.there = t; r.length = 0; }
      r.push([t, f]);
      while (r.length > 1 && t - r[1][0] >= SETTLE_S) r.shift();
      if (t - r[0][0] < SETTLE_S) return;
      const mean = (of: "yaw" | "left" | "up", some: [number, Face][]) => some.reduce((n, [, x]) => n + x[of], 0) / Math.max(1, some.length), third = SETTLE_S / 3;
      if (t - this.there < WAIT_S && Math.abs(mean("yaw", r.filter((x) => x[0] < t - 2 * third)) - mean("yaw", r.filter((x) => x[0] > t - third))) > STILL) return;
      const now = r.filter((x) => x[0] > t - 2 * third);
      Object.assign(s, { yaw: mean("yaw", now), left: mean("left", now), up: mean("up", now) });
      this.ready = true;
    }
    const trust = 1 - (1 - SHIFTED.least) * within((moved - SHIFTED.from) / (SHIFTED.to - SHIFTED.from), 0, 1), yaw = this.turn.next(f.yaw - s.yaw, t, trust);
    this.moving = Math.abs(this.turn.speed) > 8;
    this.byHead = within(-DIST * Math.tan((within(yaw * GAIN, -60, 60) * Math.PI) / 180), -REACH, REACH);
    // Holding the head turned to one end always gets there in the end, also after the view was moved by hand.
    if (Math.abs(this.byHead) === REACH && this.byHand * this.byHead < 0) this.byHand -= Math.sign(this.byHand) * Math.min(Math.abs(this.byHand), 25 * dt);
    this.cx = within(this.byHead + this.byHand, -REACH, REACH);
    if (this.calm) return;
    this.lean = [
      within(this.side.next(-(f.left - s.left) * HALF.w, t), -LEAN.side, LEAN.side),
      within(this.height.next((f.up - s.up) * HALF.h, t), -LEAN.down, LEAN.up),
    ];
  }

  /** Whether this can't be the face it followed. A helper who leans in mustn't turn the table. */
  private other(f: Face, was: Face, far: number, away: number): boolean {
    const long = away > AWAY.s;
    return far > (long ? AWAY.near : NEAR) || (long && Math.max(f.size / was.size, was.size / f.size) > GROWN);
  }
  /** Starts over with the face that's there now. The view stays where it is meanwhile. */
  private again(): void {
    this.ready = this.moving = false;
    this.there = -1;
    this.turn = new Steady(0.6, 0.05);
    this.side = new Steady(0.9, 0.05);
    this.height = new Steady(0.9, 0.05);
  }

  /** Whether there's a face in view (or was, a moment ago). */
  seen(t: number): boolean { return this.ready && t - this.last < LOST_S; }

  /** Moves the view by hand (a drag, an arrow). The head goes on from there. */
  shift(dx: number): void {
    this.cx = within(this.cx + dx, -REACH, REACH);
    this.byHand = this.cx - this.byHead;
  }
  /** Back to where the head points, for a new table. */
  straighten(): void {
    this.byHand = 0;
    this.cx = this.byHead;
  }
}

/** How often the tracker may look, so that the table keeps moving smoothly: they share one graphics chip, and the table comes
 *  first. Eight looks a second still follow a head; a table that stutters makes people dizzy. */
export class Share {
  /** How long the tracker rests between two looks (ms). */
  rest = 16;
  private slow = 0;
  private quick = 0;

  /** A camera that has just been opened: as at first. */
  again(): void { this.rest = 16; this.slow = this.quick = 0; }

  /** The page drew a frame, `gap` ms after the one before. True when `rest` has changed. */
  took(gap: number): boolean {
    if (gap > 1000) return false;                                      // nobody was here
    this.slow = gap > 30 ? this.slow + Math.min(gap, 200) : Math.max(0, this.slow - gap / 2);
    this.quick = gap < 22 ? this.quick + gap : 0;
    const to = this.slow > 400 ? Math.min(110, this.rest * 1.6) : this.quick > 4000 ? Math.max(16, this.rest / 1.25) : this.rest;
    if (this.slow > 400) this.slow = 0;
    if (this.quick > 4000) this.quick = 0;
    if (to === this.rest) return false;
    this.rest = to;
    return true;
  }
}
