// What's on the table before a round, on /play and /xr: a few lamps, some lit, clear of the words and of the choice at the
// bottom. To the right of the words on a wide screen, below them on a tall one. Change it, and run `npm run posters`.
import type { Item, Side } from "../../../../Assets/Scripts/Core/PurnaTypes";

export const item = (id: number, x: number, u: number, chip: Side | null = null, sizeCm = 6): Item => ({ id, space: "near", x, u, kind: chip ? "chipped" : "whole", chip, side: x < 0 ? "L" : "R", sizeCm });
export const SHOW = {
  wide: [item(1, 8, -11), item(2, 17.5, -8), item(3, 12.5, 0), item(4, 5.5, 6, "L"), item(5, 15.5, 11), item(6, 1, -4)],
  /** A tablet held upright. */
  mid: [item(1, 9.5, 2), item(2, -10, 5), item(3, 0.5, 10), item(4, -9, 16, "L"), item(5, 11, 16.5), item(6, 2, 20.5)],
  /** A phone: there's only room for three. */
  tall: [item(1, 9.5, 21), item(2, -9.5, 23), item(3, 1, 27.5)],
};
/** Which of them this screen gets: the same limits as the pictures in components/purna/table/first-picture.tsx. */
export function shapeNow(): keyof typeof SHOW {
  const wide = window.innerWidth / Math.max(1, window.innerHeight);
  return wide > 1 ? "wide" : wide > 5 / 8 ? "mid" : "tall";
}
/** The ones found already. One whole one is still waiting on every screen, on the left where there is one, so the picture says what
 *  "find the whole ones" means: a found daisy is yellow, and the ones to look for are white. */
export const SHOW_LIT: ReadonlySet<number> = new Set([1, 3, 5]);

/** The first lesson: one whole, and one broken on each side, so the rule is "whole" and not "the one that isn't broken on
 *  the left". The whole one stands in the middle or toward the side they notice, so nobody is stuck before they know it. */
export function lesson(side: Side): Item[] {
  const easy = side === "R" ? -11 : 11, whole = Math.random() < 0.5 ? 0 : easy, [a, b] = [-11, 0, 11].filter((x) => x !== whole), left = Math.random() < 0.5 ? a : b;
  return [item(1, whole, 3, null, 8), item(2, left, 3, "L", 8), item(3, left === a ? b : a, 3, "R", 8)];
}
