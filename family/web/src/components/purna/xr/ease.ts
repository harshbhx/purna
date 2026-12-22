// How things move in the headset: they set off at once and settle softly, in 220 to 420 milliseconds. Someone who asked
// their device for less motion gets fades and nothing else.
/** Fast at first, then settling. */
export const settle = (x: number): number => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;
/** Slow, fast, slow. */
export const smooth = (x: number): number => { const v = Math.min(1, Math.max(0, x)); return v * v * (3 - 2 * v); };
/** A step from `v` toward `to`, at most `by`. */
export const toward = (v: number, to: number, by: number): number => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
export const between = (a: number, b: number, k: number): number => a + (b - a) * k;
