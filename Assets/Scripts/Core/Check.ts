// A check: a table that stays the same, so two results can be laid side by side. A round of practice can't be compared that
// way, on purpose: the layout, the level and the hints all follow the person. A check has none of that. It's always twenty
// whole ones among twenty broken ones, on clay lamps, with no hints and no hurry, on one of four tables taken in turn so
// that nobody learns one by heart. For someone practising the right side, each table is its own mirror image.
//
// The four ask the same of a person. Someone who misses a side finds things up to some point toward it, and nothing past
// it; so on every table, on both sides, the whole ones stand at the same ten distances from the middle, and so do the
// broken ones, with half of each near and half far. tools/scripts/forms.ts made them, and tools/test/check.test.ts holds
// them to it. They're written out here, instead of being made from a seed, so that no later change to Layout.ts can move
// anything: a check done today has to mean the same in two years.
//
// What a check can't say yet is how much it moves by chance from one time to the next. Only people can tell.
// Pure: no Lens globals, ES2019.
import { CHECK_FORMS, CheckForm, Item, NEAR_FIELD, PRESETS, Side, otherSide } from "./PurnaTypes";

/** Whole ones on each side of a check, and as many broken ones. */
export const CHECK_PER_SIDE = 10;

/** [x, u, what it is], in cm on the near table: 0 whole, 1 broken on the left, 2 broken on the right. The left is missed. */
type Row = [number, number, 0 | 1 | 2];
const TABLES: { [k in CheckForm]: Row[] } = {
  A: [
    [15.9, -1.0, 0], [4.4, -18.5, 2], [-10.6, 18.5, 1], [-24.4, -17.8, 0], [13.0, -18.2, 0], [28.8, 2.8, 1], [-20.9, 16.6, 2], [22.0, 11.8, 0],
    [9.7, -4.1, 1], [-23.8, 6.1, 1], [-18.0, 9.9, 0], [12.6, 13.0, 2], [-3.9, 6.2, 0], [24.6, -18.5, 0], [-15.2, -11.2, 1], [3.3, 7.0, 0],
    [18.4, 5.8, 0], [-12.7, -4.5, 2], [21.0, -12.4, 1], [-18.9, -1.0, 2], [-26.6, -2.3, 1], [-15.9, -18.5, 0], [18.6, 18.5, 1], [26.0, 18.1, 2],
    [23.7, -4.6, 2], [7.1, 18.4, 1], [15.2, -8.4, 2], [30.8, 10.4, 0], [-27.9, -11.3, 0], [27.9, -10.4, 0], [-7.2, -10.3, 1], [9.9, 3.8, 0],
    [-6.3, -17.7, 0], [-12.2, 3.5, 0], [-4.3, 15.3, 2], [-9.7, 10.4, 0], [-30.8, 5.7, 0], [7.0, -11.8, 0], [-29.7, 18.5, 2], [-21.7, -7.3, 0],
  ],
  B: [
    [-4.2, -17.9, 1], [30.0, -18.5, 0], [-3.4, -4.3, 0], [6.4, 12.2, 0], [24.6, -4.8, 0], [4.4, -11.1, 1], [-23.9, 3.0, 0], [-23.7, 12.0, 2],
    [18.5, 16.2, 0], [-15.1, 17.0, 1], [-30.9, 1.0, 0], [15.7, -1.0, 1], [-15.4, -18.5, 0], [12.1, -10.9, 0], [-12.5, 3.8, 0], [13.3, 11.3, 1],
    [-29.6, 8.3, 2], [-18.5, 7.2, 0], [3.1, 5.1, 0], [-21.2, -14.0, 1], [26.4, 18.5, 1], [-10.6, -3.2, 2], [-13.2, -10.2, 1], [-9.6, 11.0, 0],
    [27.7, 4.6, 0], [24.2, -11.7, 1], [9.5, 18.5, 0], [18.4, -8.0, 2], [20.9, 7.6, 2], [28.9, 12.0, 2], [-7.2, 18.5, 2], [10.2, 3.8, 2],
    [-18.1, -1.0, 2], [21.9, -18.4, 0], [7.9, -3.3, 2], [15.1, -17.2, 0], [-21.4, -7.0, 0], [-27.3, -10.9, 0], [-26.2, 18.5, 1], [-6.3, -10.6, 0],
  ],
  C: [
    [-13.0, 1.0, 0], [-24.1, -11.9, 1], [3.1, 12.1, 0], [-9.8, 10.0, 1], [4.4, 1.0, 2], [-17.9, -7.0, 2], [26.8, 5.2, 0], [15.9, -18.5, 0],
    [21.2, -7.3, 0], [23.2, 18.5, 2], [17.9, 12.6, 0], [-30.0, 18.5, 0], [-7.0, -16.1, 1], [7.9, 7.1, 1], [13.0, -9.5, 0], [-3.1, -4.1, 0],
    [-5.4, 15.2, 2], [16.2, -2.4, 2], [-21.1, 18.5, 2], [29.1, -17.2, 1], [26.1, -2.8, 2], [-27.8, -6.0, 0], [-9.7, -5.4, 0], [21.5, -14.7, 1],
    [-21.6, -1.0, 0], [-26.4, 12.4, 1], [-29.2, 1.8, 2], [-16.2, -18.5, 1], [18.9, 5.7, 1], [30.6, -8.0, 0], [13.5, 18.5, 2], [9.8, -15.9, 1],
    [-24.9, -18.5, 0], [-15.2, 14.8, 0], [-6.1, 2.5, 0], [6.7, 17.9, 0], [-18.3, 6.0, 0], [-12.7, -12.8, 2], [24.7, 11.9, 0], [9.6, -3.7, 0],
  ],
  D: [
    [9.7, 9.6, 0], [10.4, -17.5, 1], [-10.7, -11.5, 1], [-23.2, 18.3, 2], [24.1, -18.5, 1], [13.1, 18.5, 2], [-21.6, -5.5, 1], [27.0, 18.5, 1],
    [-3.7, 17.8, 0], [-26.3, -11.0, 2], [13.0, -7.8, 0], [18.0, 13.7, 2], [-30.1, -5.2, 0], [-18.2, -12.8, 2], [4.7, 15.9, 1], [-13.0, -18.5, 0],
    [21.6, -7.9, 2], [-12.7, 18.0, 2], [-18.8, 12.9, 0], [30.7, 12.6, 0], [-7.6, -5.5, 2], [18.1, -13.7, 0], [7.5, -4.0, 2], [24.1, 10.1, 0],
    [15.0, -1.0, 0], [27.9, 2.9, 0], [-23.8, 3.5, 0], [3.7, 3.5, 0], [-4.8, 4.8, 1], [-6.3, -18.4, 0], [21.7, -1.0, 0], [-15.9, -1.4, 0],
    [29.5, -4.7, 2], [-27.5, 9.6, 0], [-9.1, 12.3, 0], [16.1, 7.1, 1], [6.1, -10.6, 0], [-21.6, -18.5, 0], [-29.7, 16.2, 1], [-15.6, 6.8, 1],
  ],
};

/** The table of a check, for someone who misses `side`. `scale`: how much bigger everything is drawn, in the same places. */
export function checkItems(form: CheckForm, side: Side, scale: number = 1): Item[] {
  const flip = side === "R";
  return TABLES[form].map((row, id) => {
    const at: Side = row[0] < 0 ? "L" : "R", gap: Side | null = row[2] === 0 ? null : row[2] === 1 ? "L" : "R";
    return {
      id,
      space: NEAR_FIELD.space,
      x: flip ? -row[0] : row[0],
      u: row[1],
      kind: gap === null ? "whole" : "chipped",
      chip: gap !== null && flip ? otherSide(gap) : gap,
      side: flip ? otherSide(at) : at,
      sizeCm: PRESETS.dense.nearSizeCm * scale,
    };
  });
}

/** The table to use after `last`: the next one round. */
export function nextForm(last?: CheckForm | null): CheckForm {
  return CHECK_FORMS[last ? (CHECK_FORMS.indexOf(last) + 1) % CHECK_FORMS.length : 0];
}

/**
 * Which whole ones were found, from the far left of the table to the far right: ten for the left, then ten for the right.
 * Every check's tables hold them at the same distances, so two of these can be read one under the other. Null for a round
 * that wasn't a check.
 */
export function checkReach(s: {
  settings: { check?: CheckForm };
  near: { items: { id: number; x: number; kind: string }[]; events: { id: number; r: string }[] };
}): boolean[] | null {
  if (!s.settings.check) return null;
  const found: { [id: number]: boolean } = {};
  for (const e of s.near.events) if (e.r === "lit") found[e.id] = true;
  return s.near.items.filter((i) => i.kind === "whole").sort((a, b) => a.x - b.x).map((i) => found[i.id] === true);
}
