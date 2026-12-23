// What the five simulated players and the nine measures are called on the page, and what each measure turned out to be good
// for. The numbers in these sentences come from the data; web-test/results.test.tsx holds the rest of the words to it.
import type { MeasureId, PairId } from "./data";

/** The five, in the order of PLAYERS (limits.ts): over a picture, and beside a row of a chart. */
export const NAMES = [
  { id: "typical", title: "A typical search", short: "Typical" },
  { id: "left", title: "Misses the left", short: "Misses the left" },
  { id: "right", title: "Misses the right", short: "Misses the right" },
  { id: "object", title: "Misses the left of each thing", short: "Left of each thing" },
  { id: "field", title: "Can’t see the left, and knows it", short: "Can’t see the left" },
] as const;

export interface Measure { id: MeasureId; name: string; /** For the head of a narrow column. */ short: string; /** Marks under the chart: a value, and what to call it. */ ticks: [at: number, words: string][]; unit?: string }
/** The nine, in the order the script writes them. */
export const MEASURES: Measure[] = [
  { id: "left", name: "Found on the left", short: "Found on the left", ticks: [[0, "0"], [3, "3"], [6, "6 of 6"]] },
  { id: "right", name: "Found on the right", short: "Found on the right", ticks: [[0, "0"], [3, "3"], [6, "6 of 6"]] },
  { id: "coc", name: "Centre of Cancellation", short: "Centre of Cancel\u00adlation", ticks: [[-0.7, "left"], [0, "0"], [0.7, "right"]] },
  { id: "gapLeft", name: "Broken ones touched, gap on their left", short: "Broken, gap left", ticks: [[0, "0"], [3, "3"], [6, "6 of 6"]] },
  { id: "gapRight", name: "Broken ones touched, gap on their right", short: "Broken, gap right", ticks: [[0, "0"], [3, "3"], [6, "6 of 6"]] },
  { id: "start", name: "Where the search began", short: "Where it began", ticks: [[-1, "left"], [1, "right"]] },
  { id: "turn", name: "Furthest turn to the left", short: "Furthest turn", ticks: [[8, "8°"], [28, "28°"], [48, "48°"]], unit: "°" },
  { id: "extra", name: "Extra time for each find on the left", short: "Extra time", ticks: [[-5, "−5 s"], [0, "0"], [8, "+8 s"]], unit: "\u00a0s" },
  { id: "hints", name: "Hints needed", short: "Hints needed", ticks: [[0, "0"], [4, "4"], [8, "8"]] },
];

const SMALL = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
/** Small numbers in words, as people say them. */
export const inWords = (n: number) => SMALL[n] ?? (n > 20 && n < 30 ? `twenty-${SMALL[n - 20]}` : String(n));

/** The pairs a clinician asks about, as questions. */
export const QUESTIONS: Record<PairId, string> = {
  left: "Misses the left, or typical?",
  right: "Misses the right, or typical?",
  object: "Misses the left of each thing, or typical?",
  field: "Misses the left, or can’t see it?",
  kinds: "Misses the left of the table, or of each thing?",
  fieldOnly: "Can’t see the left, or typical?",
};
