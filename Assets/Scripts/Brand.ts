// Purna's colours, sizes and pace on the glasses.
//
// The display adds light to the room. Black is clear, a dark panel can't be seen, and the brand's dark violet disappears, so
// here the brand is made of light: white words, a marigold slab for the main button, lilac lines for the rest.

export type Rgb = [number, number, number];
export const MARIGOLD: Rgb = [1, 0.694, 0.102]; // #ffb11a: what's found, and the left
export const WHITE: Rgb = [1, 1, 1]; // words, and the right
export const LILAC: Rgb = [0.784, 0.663, 0.941]; // #c8a9f0: edges, and what's still waiting
export const VIOLET: Rgb = [0.42, 0.24, 0.66]; // a faint fill behind a button's words
export const NIGHT: Rgb = [0.165, 0.067, 0.251]; // #2a1140: words on marigold, where they show as dark letters
export const THREAD: Rgb = [1, 0.824, 0.478]; // the line of a search

/** Sizes are angles, so they look the same from any chair. Capitals are never smaller than SMALL. */
export const BIG_DEG = 3, TITLE_DEG = 1.8, LINE_DEG = 1.15, PILL_DEG = 1.3, SMALL = 1.1;
/** Buttons and words stand on "the shelf": this far from the eyes, and this high over the table, but never lower than this below level.
 *  Over most tables that's about 10 degrees down. */
export const SHELF_CM = 98, SHELF_UP_CM = 20, SHELF_DOWN_DEG = 14;
/** Everything that matters stays inside this, side to side. Older Spectacles show about 27 degrees across, SPECS about 32. */
export const WIDE_DEG = 27;

/** Seconds. Nothing on the glasses changes brightness more than three times a second. */
export const QUICK = 0.22, CALM = 0.42;

/** How many cm an angle covers at a distance. */
export function cm(degrees: number, distance: number): number {
  return 2 * distance * Math.tan((degrees * Math.PI) / 360);
}
/** Fast, then settling: everything here comes to rest gently. */
export function ease(k: number): number {
  const t = 1 - Math.max(0, Math.min(1, k));
  return 1 - t * t * t;
}
/** Gentle at both ends, for light that swells or fades. */
export function smooth(k: number): number {
  const t = Math.max(0, Math.min(1, k));
  return t * t * (3 - 2 * t);
}
