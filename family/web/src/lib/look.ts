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
}

/** A little more than the turn itself: the end of the table comes at 15 degrees, while the screen is still easy to see. */
const GAIN = 1.2;
/** Surely a face. How long one has to be there before the table follows it, and gone before it counts as lost (seconds). */
const SURE = 0.6, SETTLE_S = 0.7, LOST_S = 1.2;
/** Half of what a laptop's camera sees at arm's length, in cm, and how far the view goes along with a moving head. */
const HALF = { w: 35, h: 26 }, LEAN = { side: 9, down: 4, up: 6 };

/** Steadies a number that trembles: still while it rests, quick once it moves (the 1€ filter; Casiez and others, 2012). */
class Steady {
  speed = 0;
  private v = NaN;
  private at = 0;
  constructor(private slow: number, private quick: number) {}
  next(x: number, t: number): number {
    const dt = within(t - this.at, 1 / 240, 0.5), share = (hz: number) => 1 / (1 + 1 / (2 * Math.PI * hz * dt));
    this.at = t;
    if (Number.isNaN(this.v)) return (this.v = x);
    this.speed += ((x - this.v) / dt - this.speed) * share(1.2);
    this.v += (x - this.v) * share(this.slow + this.quick * Math.abs(this.speed));
    return this.v;
  }
}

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
  private turn = new Steady(0.8, 0.09);
  private side = new Steady(0.9, 0.05);
  private height = new Steady(0.9, 0.05);
  private byHead = 0;
  private byHand = 0;
  private since = -1;
  private last = -9;

  /** `calm`: for people who asked for less motion. The turn is still theirs to make; the view just doesn't lean with them. */
  constructor(private calm: boolean) {}

  see(f: Face, t: number): void {
    if (f.sure < SURE) { this.moving = false; if (!this.ready) this.since = -1; return; }
    const dt = within(t - this.last, 0, 0.5), s = this.straight;
    this.last = t;
    if (!this.ready) {
      // The way they face while it finds them is straight ahead, wherever the camera stands.
      const k = this.since < 0 ? 1 : 0.3;
      if (this.since < 0) this.since = t;
      s.yaw += (f.yaw - s.yaw) * k; s.left += (f.left - s.left) * k; s.up += (f.up - s.up) * k;
      if (t - this.since < SETTLE_S) return;
      this.ready = true;
    }
    const yaw = this.turn.next(f.yaw - s.yaw, t);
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
