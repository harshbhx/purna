// The light on the watcher's table: bright where the one who plays looks now, dimmer where they looked before, and dark where
// they haven't looked yet. It's worked out from the chair, because that's where they look from: every strip of the table is a
// wedge that starts there. Degrees, clockwise from straight ahead, as a CSS conic gradient counts them.
import { STRIPS } from "./along";
import { DIST } from "./look";

/** The picture is this much of the table (cm either way from its middle), as the camera above it sees it. */
export const ACROSS = 41, DOWN = 29;
/** Half of what's in front of them, and how soft its edge is. */
const HALF = (Math.atan(18.5 / DIST) * 180) / Math.PI, SOFT = 5;
/** How dark it is where they haven't looked, and where they have. */
const UNSEEN = 0.74, SEEN = 0.3;
const WIDE = 70, EDGE = 58, STEP = 2;

export const angleOf = (x: number) => (Math.atan(x / DIST) * 180) / Math.PI;
/** Which way something on the table lies from the chair (`u`: cm toward the person from the table's middle). */
export const fromChair = (x: number, u: number) => (Math.atan2(x, DIST - u) * 180) / Math.PI;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

/** How dark it is this far to the side (degrees), with the light pointing at `to`. */
export function darkAt(angle: number, to: number, strips: number): number {
  // Between the middles of two strips the dark goes over from one to the other, so no edge shows that isn't theirs.
  const x = DIST * Math.tan((Math.max(-EDGE, Math.min(EDGE, angle)) * Math.PI) / 180), at = ((x + WIDE / 2) / WIDE) * STRIPS - 0.5;
  const i = Math.floor(at), of = (n: number) => (strips & (1 << Math.min(STRIPS - 1, Math.max(0, n))) ? SEEN : UNSEEN);
  return mix(of(i), of(i + 1), soft(at - i)) * soft((Math.abs(angle - to) - HALF + SOFT / 2) / SOFT);
}
const CHAIR = `at 50% ${(((DIST + DOWN) / (2 * DOWN)) * 100).toFixed(1)}%`;
/** The dark, for the element that lies over the table. The chair is below its lower edge. */
export function darkness(look: number, strips: number): string {
  const to = angleOf(look), stops: string[] = [];
  for (let a = -EDGE; a <= EDGE; a += STEP) stops.push(`rgb(23 10 38/${darkAt(a, to, strips).toFixed(3)}) ${a + EDGE}deg`);
  return `conic-gradient(from ${-EDGE}deg ${CHAIR}, ${stops.join(", ")}, transparent 0)`;
}
/** And a little warm light where they look, for the element over that one, which adds it to what's there. */
export function glow(look: number): string {
  const lamp = (d: number) => `${(EDGE + d).toFixed(1)}deg`, warm = "rgb(116 66 30)";
  return `conic-gradient(from ${(angleOf(look) - EDGE).toFixed(2)}deg ${CHAIR}, #000 ${lamp(-HALF - SOFT / 2)}, ${warm} ${lamp(-HALF + SOFT)}, ${warm} ${lamp(HALF - SOFT)}, #000 ${lamp(HALF + SOFT / 2)})`;
}
