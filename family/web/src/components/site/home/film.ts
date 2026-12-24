// The film at the top of the home page: which pictures it needs, in what order they're fetched, and what a frame of it looks
// like. A painter puts it on the screen (painters.ts); the timeline and the camera are plain maths (lib/story.ts).
//
// Every picture is a photograph-like render from straight above (scripts/brand). Between two of them the plate is really
// turned, and only the light is cross-faded, so it moves like a thing and not like a slideshow. Whatever hasn't arrived is
// stood in for by its nearest neighbour, and the home by a few soft dots of itself, so there's never a hole in it.
import { MARK_ANGLES } from "@/lib/flower";
import { clothAt, flowerAt, HANDS, HOME, homeFor, smooth, SQUARE, TABLE, type Ends, type Moment, type Shot } from "@/lib/story";
import { NIGHT, WHITE, type Painter, type Pic } from "./painters";
import { TINY } from "./tiny";

/** A picture for every 30 degrees of the turn, and for every second bite of eight. */
const STEP = 30, BITE = 2, DIR = "/media/story/";
export const PLATES = ["turned", "clean", "turn030", "turn060", "turn090", "turn120", "turn150", "eat2", "eat4", "eat6"];
/** How many are fetched and unpacked at once: more would only make them wait for each other, and the page for all of them. */
const AT_ONCE = 4;
/** Dots, the small one, the sharp one. */
type Level = 0 | 1 | 2;

export class Film {
  private got = new Map<string, { level: Level; pic: Pic }>();
  private asked = new Map<string, Level>();
  private line: { name: string; level: Level; done: () => void }[] = [];
  private busy = 0;
  private over = false;

  constructor(private painter: Painter, private type: "avif" | "webp", private changed: () => void) {}

  /** Fetches these, in this order, a few at a time. Settled once they've all arrived, or can't. */
  want(names: string[], level: Level): Promise<void> {
    const jobs = names.filter((n) => (this.asked.get(n) ?? -1) < level).map((name) => new Promise<void>((done) => { this.asked.set(name, level); this.line.push({ name, level, done }); }));
    this.next();
    return Promise.all(jobs).then(() => {});
  }
  private next() {
    while (this.busy < AT_ONCE && this.line.length && !this.over) {
      const job = this.line.shift()!;
      this.busy++;
      void this.fetch(job.name, job.level).catch(() => null)                  // offline, or too old for this: whatever stands in for it stays
        .then((b) => { this.busy--; this.next(); return b && this.take(job.name, job.level, b); }).finally(job.done);
    }
  }
  private async fetch(name: string, level: Level): Promise<ImageBitmap | null> {
    const blob = level ? await (async () => { const r = await fetch(`${DIR}${name}${level === 1 ? "-s" : ""}.${this.type}`); return r.ok ? r.blob() : null; })() : new Blob([Uint8Array.from(atob(TINY[name]), (c) => c.charCodeAt(0))], { type: "image/webp" });
    return blob && !this.over ? createImageBitmap(blob, { premultiplyAlpha: "premultiply" }) : null;
  }
  private take(name: string, level: Level, b: ImageBitmap): Promise<void> {
    if (this.over) { b.close(); return Promise.resolve(); }
    return new Promise<void>((done) => this.painter.take(b, (pic) => {
      const had = this.got.get(name);
      if (had && had.level > level) this.painter.drop(pic);                  // the sharp one was quicker
      else { this.got.set(name, { level, pic }); if (had) this.painter.drop(had.pic); this.changed(); }
      done();
    }));
  }

  private pic = (n: string): Pic | null => this.got.get(n)?.pic ?? null;
  get ready() { return !!this.pic("rest"); }

  /** The two pictures either side of this moment, how far each still has to be turned, and how much of the second shows. */
  private pair(m: Moment, nudge: number): { a: Pic; ra: number; b: Pic | null; rb: number; k: number } | null {
    const angle = m.angle + nudge, near = (want: number) => {
      for (let d = 0; d <= 180; d += STEP) for (const x of [want - d, want + d]) {
        const p = x === 0 ? this.pic("rest") : x === 180 ? this.pic("turned") : x > 0 && x < 180 ? this.pic(`turn${String(x).padStart(3, "0")}`) : null;
        if (p) return { p, at: x };
      }
      return null;
    };
    if (m.eaten > 0) {
      const n = m.eaten / BITE, i = Math.floor(n), k = smooth(Math.min(1, (n - i) / 0.35));      // a bite, then a rest
      const of = (j: number) => (j <= 0 ? near(180)?.p : j * BITE >= 8 ? this.pic("clean") : this.pic(`eat${j * BITE}`)) ?? null;
      const a = of(i) ?? near(180)?.p ?? null;
      return a ? { a, ra: 0, b: of(i + 1), rb: 0, k } : null;
    }
    const lo = Math.min(180, Math.floor(angle / STEP) * STEP), A = near(lo), B = lo < 180 ? near(lo + STEP) : null;
    if (!A) return null;
    return { a: A.p, ra: angle - A.at, b: B && B.p !== A.p ? B.p : null, rb: B ? angle - B.at : 0, k: (angle - lo) / STEP };
  }

  /** One frame, `all` tall, of which `h` is always in view. `nudge`: turned this much further than the page says (degrees). */
  draw(m: Moment, shot: Shot, w: number, h: number, all: number, ratio: number, nudge = 0, ends?: Ends) {
    const { painter } = this, { x, y, s } = shot;
    painter.begin(w, all, ratio);
    const cloth = m.bloom > 0 ? clothAt(w, all, shot, m.bloom) : null, inside = !cloth?.full;
    if (m.pull > 0 && inside) {
      // The tablecloth is the page's own marigold, so the table comes in without a seam. It's the sharper inset of the home,
      // and no longer needed once it's small; the hands are the sharper inset of the table.
      const come = Math.min(1, m.pull / 0.16), shape = homeFor(w, h), sharp = smooth(Math.min(1, Math.max(0, (s - 1.2) / 1.2)));
      const lay = (n: string, b: { left: number; up: number; w: number; h: number }, a: number) => { const p = a > 0 ? this.pic(n) : null; if (p) painter.picture(p, x - b.left * s, y - b.up * s, b.w * s, b.h * s, a); };
      lay(`home-${shape}`, HOME[shape], come);
      lay("table", TABLE, come * sharp);
      lay("hands", HANDS, s > 3 ? come * smooth(Math.min(1, (s - 3) / 2)) : 0);
    }
    const pair = inside ? this.pair(m, nudge) : null;
    if (pair) painter.plate(pair.a, pair.ra, pair.b, pair.rb, pair.k, x, y, SQUARE * s);
    if (m.veil > 0 && inside) {
      painter.veil(x + w * 0.05, all, false, m.veil);
      if (h > w) painter.veil(w, Math.max(h * 0.42, (ends?.[2] ?? 0) * 1.2), true, m.veil);      // on a phone the words need the whole width
    }
    if (!cloth) return;
    painter.disc(cloth.x, cloth.y, cloth.r, Math.min(1, m.bloom / 0.07));      // what stood on the table goes first
    const f = flowerAt(w, h, smooth(Math.min(1, m.bloom / 0.8)), cloth, ends);
    MARK_ANGLES.forEach((a, i) => {
      const right = i < 4, turn = right ? i : 11 - i, k = smooth(Math.min(1, Math.max(0, (m.bloom - 0.27 - turn * 0.06) / 0.3)));      // down the right, then down the left
      if (k > 0) painter.petal(f.x, f.y, f.r, a, k, right ? NIGHT : WHITE);
    });
  }

  dispose() { this.over = true; this.line = []; this.painter.dispose(); }
}
