// The numbers on /results, as scripts/results.ts wrote them down. Everything the page says with a number in it reads the
// number here, so a new run of the script changes the words too.
import raw from "../../../public/data/results.json";

export type MeasureId = "left" | "right" | "coc" | "gapLeft" | "gapRight" | "start" | "turn" | "extra" | "hints";
export type PairId = "left" | "right" | "object" | "field" | "kinds" | "fieldOnly";
type Five<T> = T[];

/** One search on the table that's drawn. */
export interface Seen {
  /** When (s), which one, and what it was: 0 one already touched, 1 found, 2 found after a hint, 3 a broken one. */
  touched: [t: number, id: number, what: 0 | 1 | 2 | 3][];
  /** When each hint came (s). */
  hints: number[];
  /** Where the head pointed, twice a second: degrees, positive to the left. */
  yaw: number[];
  /** The share of the time it pointed at each strip of the table, from the left edge. */
  faced: number[];
  seconds: number; left: [found: number, of: number]; right: [found: number, of: number];
  /** Broken ones touched, by the side of their gap; the furthest turn each way (degrees); seconds for each find by thirds of the table. */
  gaps: [left: number, right: number]; turned: [left: number, right: number]; each: [number | null, number | null, number | null];
  /** Where the first find was, from -1 (left edge) to 1; and the Centre of Cancellation. */
  start: number; coc: number;
}
export interface Spread {
  id: MeasureId; from: number; step: number;
  /** For each of the five: rounds that couldn't say, rounds in each bar, and the 5th, 25th, 50th, 75th and 95th in a hundred. */
  blank: Five<number>; counts: Five<number[]>; usual: Five<[number, number, number, number, number]>;
  /** How often this measure alone puts one of its rounds and one of the typical player's in the right order, from 0.5 to 1. */
  typical: Five<number>;
}
type Marks<T> = [after12: T, after24: T];
export interface Change {
  grow: number; wobble: number; /** How much of each day is left over from the one before: 0 or TIED. */ tie: number; level: "home" | "standard";
  /** What each family was told after 12 rounds and after 24, by the first rule and by the one Purna has now: m more found, h more
   *  of it found without a hint, l less, s no clear change, a everything found. A capital: by then it had been "more" or "less" at
   *  least once. */
  before: Marks<string>; now: Marks<string>;
  /** Families for whose therapist each finding about change was shown (`CHANGES` in the script), and any of them. */
  findings: Marks<number[]>; anyFinding: Marks<number>;
  list: Lists;
}
/** "Missing more than usual" in the therapist's list, by its first rule and by the one it has now: the looks at which it was up, of
 *  one after every round from the fifth on; families that had it at least once in 24 rounds; and at least once in the first 1, 2,
 *  3 ... of the rounds after the twelfth. */
export interface Listed { looks: number; ever: number; since: number[] }
export interface Lists { before: Listed; now: Listed }
export interface Results {
  source: string; /** Rounds in all; rows in the CSV, and its size. */ played: number; rows: number; bytes: number;
  /** Things on the table: across, along (cm, minus is left and far), and 0 whole, 1 broken on its left, 2 on its right. */
  five: { table: number; items: [number, number, 0 | 1 | 2][]; players: Five<Seen> };
  spread: Spread[];
  /** For each pair, how often each measure (in the order of `spread`) puts the two in the right order, from 0.5 to 1. */
  apart: { id: PairId; right: number[] }[];
  /** The same for people who miss the left, five centimetres of reach at a time, against the typical search; and for what one
   *  check found on the left. `left` is what they found there on average in a round, of six. */
  mild: { from: number; to: number; people: number; left: number; right: number[]; check: number }[];
  check: {
    /** For each of the five, the average found on each side on tables A to D, and broken ones touched with the gap on the left. */
    forms: Five<{ left: number; right: number; gaps: number }[]>;
    /** For those who miss the left, on each of the four tables: the share who found each whole one, from the far left to the far right. */
    places: number[][];
    /** Two checks by the same person with nothing changed: pairs that differ by 0, 1, 2 ... on the side they miss, the change
     *  fewer than 1 in 20 reach, and the 95% limits of agreement for all twenty lamps (plus or minus). */
    again: { wobble: number; counts: number[]; needs: number; limits: number }[];
    /** One, two or three checks before, and as many after: how much the average has to change (lamps) before fewer than 1 in 20
     *  reach it by chance, and how often it does when the reach really grew by each of GROWTHS. */
    several: { each: number; needs: number; noticed: number[] }[];
  };
  /** What the findings say about each of the five after a few rounds: the share of people shown each, and shown none of them. */
  said: { ids: string[]; players: Five<{ share: number[]; none: number }> };
  change: Change[];
  /** Families who practise in sittings, and what they'd have been told after the last day by the rule of 23 December 2026 and by the one Purna
   *  has now: letters as in Change. `few`: for the first half one or two rounds a day, and sittings only then. `rounds`: how many each
   *  played, on average. `list`: "missing more than usual", by the rule it has now: days it was up, of all days with a round, and families that
   *  had it at least once. */
  sittings: { grow: number; few: boolean; rounds: number; second: string; now: string; list: { up: number; days: number; ever: number } }[];
  /** Families whose reach was suddenly shorter by so much (cm) after twelve rounds, and stayed so. */
  drops: { drop: number; level: "home" | "standard"; list: Lists }[];
}

export const DATA = raw as unknown as Results;
