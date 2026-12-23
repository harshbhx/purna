// The film at the top of the home page, as numbers: what's on screen at each point of the scroll, and where the camera is.
// It looks straight down, so pulling back is only a change of scale. Lengths are centimetres round the middle of his plate.
export interface Moment {
  /** How far the plate has turned, clockwise, in degrees. */ angle: number;
  /** How much of the rest he has eaten: 0 none, 8 all of it. */ eaten: number;
  /** The camera: 0 on the plate, 1 above the whole home. */ pull: number;
  /** Evening over the side he misses. */ veil: number;
  /** The end: the tablecloth grows until it is all there is, and the flower opens on it. */ bloom: number;
  /** How much of each of the four lines is showing. */ lines: readonly [number, number, number, number];
}
export interface Shot { /** Where the middle of the plate is, in pixels. */ x: number; y: number; /** Pixels to a centimetre. */ s: number }
/** Where the words of each of the four lines end, in pixels from the top. On a tall screen the pictures stand under them, and
 *  how much room there is depends on the phone, the language and the size of the letters, so it's measured and not guessed. */
export type Ends = readonly [number, number, number, number];
const NO_WORDS: Ends = [0, 0, 0, 0];
/** What's left free between the words and the picture under them, in pixels. */
const AIR = 14;
/** On a phone held sideways (hardly any height) the page's top bar takes a good part of it, and the pictures stand under that. */
const short = (h: number) => h <= 500, bar = (w: number) => (w < 768 ? 73 : 85);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** From 0 to 1 between a and b. */
const from = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** When things happen, as parts of the scroll. The lines: when each comes and goes. */
const TURN = [0.035, 0.215] as const, EAT = [0.23, 0.355] as const, PULL = [0.36, 0.635] as const, NIGHTFALL = [0.655, 0.735] as const;
const LINES = [[-1, 0.09], [0.185, 0.335], [0.7, 0.85], [0.925, 2]] as const;

export function momentAt(p: number): Moment {
  return {
    angle: 180 * smooth(from(p, ...TURN)), eaten: 8 * from(p, ...EAT), pull: smooth(from(p, ...PULL)),
    veil: smooth(from(p, ...NIGHTFALL)) * (1 - from(p, 0.915, 0.93)), bloom: from(p, 0.87, 0.965),
    lines: LINES.map(([a, b]) => smooth(from(p, a, a + 0.035)) * (1 - smooth(from(p, b, b + 0.03)))) as unknown as Moment["lines"],
  };
}
/** The place in the scroll where the plate has turned this far: turning it by hand moves the page there. */
export function scrollForAngle(deg: number): number {
  const y = clamp(deg / 180), x = 0.5 - Math.sin(Math.asin(1 - 2 * y) / 3);
  return mix(TURN[0], TURN[1], x);
}
/** The plate pictures are squares of the table this wide, round the middle of the plate. */
export const SQUARE = 46;
/** Where the button takes you: he has turned it and eaten the rest. */
export const AFTER_DINNER = 0.32;

/** The pictures he and his home are drawn in, in centimetres round the middle of his plate: how far each reaches to the left,
 *  how far beyond him, and its size. The hands are the sharper inset of the table, and the table of the home. The home comes
 *  in two shapes, because it has to fill a laptop and a phone: the same house with more of its garden to the sides, or before
 *  and behind. */
export const HANDS = { left: 76, up: 74, w: 128, h: 120 } as const;
export const TABLE = { left: 150, up: 190, w: 300, h: 300 } as const;
export const HOME = { wide: { left: 1060, up: 545, w: 1960, h: 1000 }, tall: { left: 500, up: 1295, w: 1000, h: 2200 } } as const;
export const homeFor = (w: number, h: number): keyof typeof HOME => (h > w ? "tall" : "wide");

/** How wide the plate is on a tall screen, in pixels: whole where there's room under the words. On a short one it goes off the
 *  bottom, and gets smaller before more than a third of it is gone. (.story-plate in styles.css is the same sum.) */
const plateOn = (w: number, h: number, end: number) => Math.min(w * 0.96, h * 0.5, Math.max(w * 0.5, (h - end - AIR) / 0.65));
/** The house, in centimetres from the middle of his plate: how far it reaches beyond him, and behind. */
const HOUSE = { up: 490, down: 372 } as const;

/** The first shot leaves room for the words: beside the plate on a wide screen, above it on a tall one. The last one shows
 *  the whole home. `all`: how tall the picture is, where that's more than what's always in view (a phone's address bar comes
 *  and goes). */
export function shotAt(w: number, h: number, pull: number, all = h, ends = NO_WORDS): Shot {
  const tall = h > w, home = HOME[homeFor(w, h)], d = plateOn(w, h, ends[0]);
  const near: Shot = tall ? { x: w / 2, y: Math.max(h * 0.7, ends[0] + AIR + d / 2), s: d / 27 }
    : { x: w * 0.715, y: short(h) ? (h + bar(w)) / 2 : h * 0.535, s: Math.min(short(h) ? h - bar(w) - 16 : h * 0.86, w * 0.5) / 27 };
  // As far back as the picture reaches. The house stands clear of the words: a little to the right, or on a phone under them,
  // as long as his front door is still in view.
  const s1 = Math.max(w / home.w, all / home.h), within = (v: number, before: number, size: number, all: number) => Math.min(before * s1, Math.max(all - (size - before) * s1, v));
  const under = Math.max(h * 0.585 + 46 * s1, Math.min(ends[2] + AIR + HOUSE.up * s1, h - HOUSE.down * s1));
  const far: Shot = { x: within(w * (tall ? 0.5 : 0.575), home.left, home.w, w), y: within(tall ? under : h * 0.5 + 46 * s1, home.up, home.h, all), s: s1 };
  return { x: mix(near.x, far.x, pull), y: mix(near.y, far.y, pull), s: near.s * (far.s / near.s) ** pull };
}
/** The tablecloth at the end: a circle round the middle of the table (46 cm beyond his plate, 78 cm to its edge) that grows
 *  until it covers the screen. */
export function clothAt(w: number, h: number, far: Shot, bloom: number): { x: number; y: number; r: number; full: boolean } {
  const x = far.x, y = far.y - 46 * far.s, k = smooth(clamp(bloom / 0.45)), r0 = 77 * far.s, r1 = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 2;
  return { x, y, r: r0 * (r1 / r0) ** k, full: k >= 1 };
}
/** Where the flower opens, and how big: from the middle of the table to the plate's side of the words. On a short phone it
 *  comes up from the bottom of the screen, because nothing may lie over the words. */
export function flowerAt(w: number, h: number, k: number, start = { x: w / 2, y: h / 2 }, ends = NO_WORDS): { x: number; y: number; r: number } {
  const tall = h > w, r = Math.min(w * 0.43, h * 0.235), end = tall ? { x: w / 2, y: Math.max(h * 0.72, ends[3] + AIR + r), r }
    : short(h) ? { x: w * 0.77, y: (h + bar(w)) / 2, r: Math.min((h - bar(w)) / 2 - 10, w * 0.2) } : { x: w * 0.735, y: h * 0.53, r: Math.min(h * 0.4, w * 0.215) };
  return { x: mix(start.x, end.x, k), y: mix(start.y, end.y, k), r: end.r };
}
