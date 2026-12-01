// How the table is lit at a given moment: small pure helpers that build a `Look` for the stage.
import type { Flame, Look, PlateMeta } from "./gl";

const h = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise between -1 and 1: the same for the same (seed, t) on every render. */
export const wobble = (seed: number, t: number) => {
  const i = Math.floor(t), f = t - i, a = h(seed * 57 + i) * 2 - 1, b = h(seed * 57 + i + 1) * 2 - 1;
  return a + (b - a) * f * f * (3 - 2 * f);
};
/** How a small oil flame breathes: a slow sway in brightness, a faster tremor, each lamp on its own clock. */
export const flicker = (i: number, t: number) => 0.6 * wobble(i * 3 + 1, t * 1.4 + i) + 0.27 * wobble(i * 3 + 2, t * 4.3) + 0.13 * wobble(i * 3 + 3, t * 9.1);
/** Catching light: a quick flare, then it settles at 1 (x = seconds since it was lit). */
export const catchLight = (x: number) => (x <= 0 ? 0 : 1 + 0.9 * Math.exp(-6 * x) - 1.9 * Math.exp(-14 * x));
/** Going out: a short sink to nothing. */
export const snuff = (x: number, dur = 0.35) => (x <= 0 ? 1 : Math.max(0, 1 - x / dur) ** 2);

/** Light some lamps on a plate. `amount(i)` is each lamp's level (0 off, 1 lit, a little over while it catches). */
export const lightUp = (meta: PlateMeta, t: number, amount: (i: number) => number, base: Omit<Look, "time" | "w"> & { w?: Record<string, number> } = {}): Look => {
  const w: Record<string, number> = { ...(base.w ?? {}) };
  const share: Record<string, number> = {};
  for (const l of meta.lamps) share[l.pass] = (share[l.pass] ?? 0) + 1;
  const flames: Flame[] = [];
  meta.lamps.forEach((l, i) => {
    const a = amount(i);
    if (a <= 0.001) return;
    const f = flicker(i, t);
    w[l.pass] = (w[l.pass] ?? 0) + (a * (1 + 0.085 * f)) / share[l.pass];
    flames.push({ i, a: Math.min(1.25, a), f });
  });
  return { ...base, w, flames, time: t };
};
