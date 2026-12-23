// How big things look in a headset. A size only means something at a distance, so the design gives every size in degrees
// (docs/02-DESIGN.md §9) and this turns them into centimetres for where a thing stands, and into canvas pixels for the
// words, so they're as sharp as the eye gets to see them and no sharper.
const RAD = Math.PI / 180;

/** How wide something is (cm) that looks `deg` degrees wide from `away` cm. */
export const cmFor = (deg: number, away: number): number => 2 * away * Math.tan((deg * RAD) / 2);
/** How many degrees wide something `cm` across looks from `away` cm. */
export const degFor = (cm: number, away: number): number => (2 * Math.atan(cm / (2 * away))) / RAD;

/** The height of a capital, as a share of the type size: read from the two typefaces themselves. */
export const CAPITAL = { display: 0.681, text: 0.668 };
export type Face = keyof typeof CAPITAL;
/** The type size (cm) whose capitals look `deg` tall from `away` cm. */
export const typeFor = (deg: number, away: number, face: Face): number => cmFor(deg, away) / CAPITAL[face];

/** Points drawn for each degree of a word. A Quest 3 shows about 25 at its sharpest, and its browser fewer. */
export const SHARP = 30;
/** Canvas pixels for each centimetre of something seen from `away` cm. */
export const pxPerCm = (away: number, sharp = SHARP): number => sharp * degFor(1, away);

/** How much taller to draw letters that lie on a table, so they look their usual shape from a seat: `down` is how far
 *  below the eyes the table is, `along` how far away the words lie on it (cm). Half of it is left to the eye, which knows
 *  what lying down looks like. */
export function stretch(down: number, along: number): number {
  const flat = Math.sin(Math.atan2(Math.max(1, down), Math.max(1, along)));
  return Math.min(2, 1 + (1 / flat - 1) * 0.5);
}
