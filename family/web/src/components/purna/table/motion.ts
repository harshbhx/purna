// How the table moves, for the screen and the headset alike: a lamp catching, a broken one rocking, a hint coming in.

/** A lamp catching: a quick flare that settles at 1 (x = seconds since it was lit). */
export const catching = (x: number) => (x <= 0 ? 0 : 1 + 0.5 * Math.exp(-5 * x) - 1.5 * Math.exp(-11 * x));

export type Cue = "none" | "hint1" | "hint2";
/** The steady light at the end of the table, by the engine's beam level. */
const STEADY = [0, 0.04, 0.07, 0.1];

/** How far a broken lamp leans, `since` seconds after it was touched (radians): a small rock that dies away. */
export const rocking = (since: number): number => (since >= 0 && since < 0.9 ? 0.16 * Math.exp(-4 * since) * Math.sin(17 * since) : 0);

/** The light from the end of the table: how strong, and how far along it has reached (cm from the middle). A hint comes in
 *  and goes back in one slow swell, and the second reaches further. `since`: seconds since the hint began. */
export function hintLight(cue: Cue, since: number, level: number, calm: boolean): { beam: number; reach: number } {
  const steady = STEADY[level] ?? 0;
  if (cue === "none") return { beam: steady, reach: -20 };
  const far = cue === "hint2", swell = calm ? 1 : Math.sin(Math.PI * Math.min(1, Math.max(0.04, since / (far ? 3 : 1.4))));
  return { beam: steady + (far ? 0.46 : 0.36) * swell, reach: (far ? 8 : -5) - 14 * (1 - swell) };
}
