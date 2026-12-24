// What the simulated players on /results are made of. Each one gets habits of its own, drawn at random between these
// limits. The script that plays the rounds (scripts/results.ts) and the words on the page both read them here, so the page
// can't describe players other than the ones that played.
import type { Player } from "../../../../../tools/test/bench";

export type Range = readonly [least: number, most: number];

/** The five, in the order they're always shown. */
export const PLAYERS = ["healthy", "leftNeglect", "rightNeglect", "objectNeglect", "leftHemianopia"] as const satisfies readonly Player[];

export const LIMITS = {
  /** Someone who misses a side: how far past the middle they look by themselves (cm; the last lamps stand at 31)... */
  reach: [0, 25],
  /** ...and how much further just after a hint. */
  helped: [4, 14],
  /** Seconds from one find to the next: the quickest, and how much longer the slowest takes. */
  quick: [1, 1.7], slowest: [0.8, 1.8],
  /** The share of whole ones anybody passes over by chance, wherever they stand. */
  passed: [0, 0.08],
  /** The share of the ones broken on their left that someone who misses the left of each thing takes for whole. */
  fooled: [0.4, 1],
  /** Seconds with nothing found before they say they're done. */
  patience: [14, 24],
  /** How often the hand brushes a broken neighbour after a find, and goes back to one already found while stuck. */
  strays: [0, 0.04], repeats: [0, 0.2],
} as const satisfies Record<string, Range>;

/** Rounds in the first part: this many tables, each searched by all five. */
export const TABLES = 1000;
/** Families in the parts that look at one round a day over time. Each is asked about after each of MARKS. */
export const FAMILIES = 500, ROUNDS = 24, MARKS = [12, ROUNDS] as const;
/** The day the rule for "more" and "less" changed (lib/change.ts), because of what the first one did on this page. */
export const CHANGED_ON = "23 December 2026";
/** An ordinary day moves the reach by about this much, up or down (cm, one standard deviation). The middle one makes two
 *  checks by the same person differ about as much as two Star Cancellation tests did for 85 people with neglect, tested twice
 *  within an hour: up to 15 stars more or 11 fewer, of 54 (Bailey, Riddoch and Crome, 2004, doi:10.1080/09602010343000282).
 *  The other two show how much rests on it. */
export const WOBBLES = [3, 5, 8] as const, WOBBLE = WOBBLES[1];
/** That test: its stars, and the most that two tests of the same person can be expected to differ, fewer and more. */
export const STARS = { of: 54, fewer: 11, more: 15 } as const;
/** Days may hang together: a good one tends to follow a good one. This much of each day is then left over from the one before. */
export const TIED = 0.5;
/** How much further they really come to look (cm): a little more with each of the first GROWS_OVER rounds, and then no more. */
export const GROWTHS = [5, 10, 20] as const, GROWS_OVER = 12;
/** Or how much less far, all at once and for good (cm), from the round after this one on. The lamps span 62 cm, so 10 cm is half of
 *  the third furthest to the left. */
export const DROPS = [10, 20] as const, DROPS_AFTER = 12;
/** Since 24 December 2026 rounds follow each other, so a day is a sitting. This many families of each kind practise so, for this many
 *  days; a sitting has from this many rounds to this many, or on a small day from one to two; this share of the days has none. */
export const SITTERS = 200, DAYS = 40, SITTING = [5, 10], ONCE = [1, 2], DAYS_OFF = 0.25;
/** How much less far each looks in the tenth round of a sitting than in the first (cm). What changes, changes over the first half. */
export const TIRES = [0, 12] as const;
/** Rounds before the therapist's findings are read for each of the five. */
export const SAID_AFTER = 5;
