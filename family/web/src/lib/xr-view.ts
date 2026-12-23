// What a headset's view is like, read from the headset itself on its first frame: how much of the room it covers, how sharp
// it is, and whether it can only add light. Nothing here knows a headset by its name, so one nobody has tried is treated by
// what it can do, the same as one on the list. Pure sums, so the tests can put any headset in front of it.
import { cmFor } from "./xr-size";

const DEG = 180 / Math.PI;

/** One eye, as the headset describes it: its projection (column by column) and its picture's size in pixels. */
export interface Eye { projection: ArrayLike<number>; width: number; height: number }

export interface View {
  /** What both eyes see, in degrees across and up and down. */
  wide: number; tall: number;
  /** Pixels in a degree, straight ahead. */
  sharp: number;
  eyes: number;
}

/** What a view nobody has measured yet is taken for: wide enough for everything as it was designed. */
export const USUAL_VIEW: View = { wide: 90, tall: 90, sharp: 20, eyes: 2 };

/** How far a projection reaches to each side of straight ahead (degrees). */
export function reachOf(p: ArrayLike<number>): { left: number; right: number; up: number; down: number } {
  const to = (v: number) => Math.atan(v) * DEG;
  return { left: to((1 - p[8]) / p[0]), right: to((1 + p[8]) / p[0]), up: to((1 + p[9]) / p[5]), down: to((1 - p[9]) / p[5]) };
}

export function viewOf(eyes: Eye[]): View {
  const whole = eyes.filter((e) => e.projection[0] > 0 && e.projection[5] > 0), drawn = whole.filter((e) => e.width > 0), seen = drawn.length ? drawn : whole;   // a simulator may draw one eye only
  if (!seen.length) return USUAL_VIEW;
  const all = seen.map((e) => reachOf(e.projection)), least = (k: keyof (typeof all)[number]) => Math.min(...all.map((r) => r[k]));
  // Half a picture's width covers 1 / p[0] ahead of the eye, and a degree there is the sixtieth part of it.
  const sharp = Math.min(...seen.map((e) => (e.width * e.projection[0]) / 2 / DEG));
  const wide = least("left") + least("right"), tall = least("up") + least("down");
  return { wide: Math.max(10, wide), tall: Math.max(10, tall), sharp: sharp > 0 ? sharp : USUAL_VIEW.sharp, eyes: seen.length };
}

/** How words, buttons and the things to choose from are fitted into a view. */
export interface Fit {
  /** The widest the shelf may be, in centimetres a metre away. */
  wide: number;
  /** How much bigger everything on the shelf is drawn, where the picture is too coarse for small letters. */
  big: number;
  /** How far to each side of the table's middle both eyes see, looking down at it (cm). */
  near: number;
  /** How big the flower of a round may be, so that both eyes see the whole of it. */
  flower: number;
  /** How far out its two counts may reach where there's no room beside it and they lie in front, so that both eyes see all of
   *  them (cm). */
  counts: number;
}

/** The shelf never takes more than 46 degrees, however wide the view, and leaves an edge free in a narrow one. */
const MOST_WIDE = 46, SHARE = 0.88;
/** And no more than this when everything on it is drawn bigger. */
const MOST_BIG = 57;
/** How far the middle of the table is from someone who looks down at it, and the counts in front of a flower, which lie nearer,
 *  so that less of the table is in view there; and how much further out one eye sees than the other (cm). */
const TABLE_AWAY = 70, COUNTS_AWAY = 58, EYES_APART = 3.2;
/** Half of the flower as it was designed, and a little to spare, because nobody holds their head quite straight (cm). */
const FLOWER_HALF = 17, TO_SPARE = 3.6;
/** From the middle to the outer edge of the last of the five things to choose from (cm): side by side in a shallow arc, as they
 *  were designed, and like the five on a die, with the chosen one in the middle, where the arc would make them less than half
 *  as big. The front two of those lie nearer, where less is in view, so they count for a little more than they are. All five
 *  have to be in view at once, because nobody looks for what they don't know is there. */
export const ARC = 46.2, DIE = 24.8;

/** How big things on the table may be that reach `half` as far out as this (cm), for both eyes to see them all. */
export const sized = (f: Fit, half: number, most = 1): number => Math.min(most, (f.near * 0.95) / half);
export const onDie = (f: Fit): boolean => sized(f, ARC) < 0.5;

/** `large`: "Large and clear" in the settings, for eyes that need it: many do after a stroke, and few say so. */
export function fitOf(v: View, large = false): Fit {
  const room = Math.min(MOST_WIDE, v.wide * SHARE), slope = Math.tan(v.wide / 2 / DEG), apart = v.eyes > 1 ? EYES_APART : 0, near = slope * TABLE_AWAY - apart;
  // Under 13 pixels a degree a capital in a line would be 15 pixels tall or less. Only where there's room for it to grow.
  const want = Math.min(1.45, (v.sharp < 13 ? 1.25 : 1) * (large ? 1.3 : 1)), big = Math.min(want, Math.max(1, (v.wide * SHARE) / 34));
  return { wide: cmFor(Math.min(room, (v.wide * SHARE) / big, MOST_BIG / big), 100), big, near, flower: Math.min(1, Math.max(0.55, (near - TO_SPARE) / FLOWER_HALF)), counts: slope * COUNTS_AWAY - apart - 0.8 };
}

/** The fit on a view as wide as the design's own. */
export const USUAL_FIT: Fit = { wide: cmFor(MOST_WIDE, 100), big: 1, near: TABLE_AWAY, flower: 1, counts: COUNTS_AWAY };
