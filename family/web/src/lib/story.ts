// The film at the top of the home page, as numbers: what's on screen at each point of the scroll, and where the camera is.
// It looks straight down, so pulling back is only a change of scale. Lengths are centimetres round the middle of his plate.
export interface Moment {
  /** How far the plate has turned, clockwise, in degrees. */ angle: number;
  /** How much of the rest he has eaten: 0 none, 8 all of it. */ eaten: number;
  /** The camera: 0 on the plate, 1 above the whole home. */ pull: number;
  /** Evening over the side he misses. */ veil: number;
  /** The flower opening at the end. */ bloom: number;
  /** How much of each of the four lines is showing. */ lines: readonly [number, number, number, number];
}
export interface Shot { /** Where the middle of the plate is, in pixels. */ x: number; y: number; /** Pixels to a centimetre. */ s: number }

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** From 0 to 1 between a and b. */
const from = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** When things happen, as parts of the scroll. The lines: when each comes and goes. */
const TURN = [0.035, 0.235] as const, EAT = [0.25, 0.385] as const, PULL = [0.39, 0.7] as const;
const LINES = [[-1, 0.1], [0.2, 0.365], [0.575, 0.785], [0.885, 2]] as const;

export function momentAt(p: number): Moment {
  return {
    angle: 180 * smooth(from(p, ...TURN)), eaten: 8 * from(p, ...EAT), pull: smooth(from(p, ...PULL)),
    veil: smooth(from(p, 0.52, 0.64)) * (1 - smooth(from(p, 0.8, 0.86))), bloom: from(p, 0.805, 0.93),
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
export const AFTER_DINNER = 0.35;

/** The first shot leaves room for the words: beside the plate on a wide screen, above it on a tall one. The last one shows
 *  the whole home round the middle of the table, 46 cm beyond his plate. */
export function shotAt(w: number, h: number, pull: number): Shot {
  const tall = h > w;
  const near: Shot = tall ? { x: w / 2, y: h * 0.7, s: Math.min(w * 0.96, h * 0.5) / 27 } : { x: w * 0.715, y: h * 0.535, s: Math.min(h * 0.86, w * 0.5) / 27 };
  const s1 = Math.max(w / 960, h / (tall ? 930 : 600)), far: Shot = { x: w / 2, y: h / 2 + 46 * s1, s: s1 };
  return { x: mix(near.x, far.x, pull), y: mix(near.y, far.y, pull), s: near.s * (far.s / near.s) ** pull };
}
/** Where the flower opens, and how big: on the plate's side of the words. */
export function flowerAt(w: number, h: number, k: number): { x: number; y: number; r: number } {
  const tall = h > w, end = tall ? { x: w / 2, y: h * 0.72, r: Math.min(w * 0.43, h * 0.235) } : { x: w * 0.735, y: h * 0.53, r: Math.min(h * 0.4, w * 0.215) };
  return { x: mix(w / 2, end.x, k), y: mix(h / 2, end.y, k), r: end.r };
}
