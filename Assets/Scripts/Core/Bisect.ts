// Line halving (line bisection), an optional 30-second warm-up before the table: a few horizontal lines
// appear across the table and the person pinches where they think each one's middle is. People with
// left neglect tend to mark to the right of the true middle; with right neglect, to the left. The
// deviation is reported as a share of half the line's length, positive = to the right, as in
// published line-bisection scoring. Purna shows it as context, never as a pass or fail.
// Five lines are too few to estimate endpoint weightings, so only the mean deviation is reported. The lines
// are long (30-40 cm) and, as a set, centred on the table exactly, so a lean in the set can't pass for a bias.
// Marks can be corrected: marking a line again moves its mark, and the last mark can be taken back,
// because people (and patients new to a pointer or a pinch) misplace a mark and want to fix it.

import { Rand, rng, shuffled } from "./Rng";
import { NEAR_FIELD } from "./PurnaTypes";

export interface BisectLine {
  /** Left and right ends (cm, table coordinates; x < 0 is left). */
  x0: number;
  x1: number;
  /** Depth on the table (cm). */
  u: number;
  /** Where the person marked the middle, or null if they didn't. */
  mark: number | null;
}

export interface BisectResult {
  lines: BisectLine[];
  /** Mean deviation of the marks from the true middles, % of half-length; positive = right. Null if none marked. */
  meanDevPct: number | null;
  /** How many marks were moved or taken back before the warm-up ended (older builds leave it out). */
  corrections?: number;
}

export const BISECT_LINES = 5;
export const BISECT_S = 40;
/** A line's length range (cm). */
export const BISECT_MIN_CM = 30;
export const BISECT_MAX_CM = 40;
/** Where the five lines' middles sit before a small jitter (cm); symmetric, so the set is centred. */
export const BISECT_OFFSETS = [-8, -4, 0, 4, 8];
/** Once every line is marked, the warm-up waits this long (s) so the last mark can still be corrected. */
export const BISECT_GRACE_S = 3;

/** Deviation of one mark: % of half the line, positive = right of the true middle. */
export function deviationPct(line: { x0: number; x1: number }, mark: number): number {
  const mid = (line.x0 + line.x1) / 2;
  const half = (line.x1 - line.x0) / 2;
  return half > 0 ? ((mark - mid) / half) * 100 : 0;
}

/**
 * Five long lines: one centred, two shifted left and two shifted right (in a shuffled order), so a person
 * can't simply mark the table's centre. The set is then shifted so the middles average exactly 0 (the
 * table's centre). Each line fits inside the table's usable width.
 */
export function planBisection(seed: number): BisectLine[] {
  const r: Rand = rng((seed >>> 0) ^ 0x5bd1e995);
  const offsets = shuffled(BISECT_OFFSETS, r);
  const halfTable = NEAR_FIELD.width / 2 - NEAR_FIELD.marginCm;
  const depth = NEAR_FIELD.depth;
  const lens: number[] = [];
  const mids: number[] = [];
  for (let i = 0; i < BISECT_LINES; i++) {
    lens.push(BISECT_MIN_CM + Math.round(r() * (BISECT_MAX_CM - BISECT_MIN_CM)));
    mids.push(offsets[i] + Math.round((r() * 3 - 1.5) * 10) / 10);
  }
  let mean = 0;
  for (const m of mids) mean += m / BISECT_LINES;
  const out: BisectLine[] = [];
  for (let i = 0; i < BISECT_LINES; i++) {
    const mid = mids[i] - mean;
    // Never past the table's edge: with these offsets and lengths it never binds, but shorten rather than move.
    const half = Math.min(lens[i] / 2, halfTable - Math.abs(mid));
    // Spread the lines over the table's depth, nearest first.
    const u = Math.round(((i + 1) / (BISECT_LINES + 1) - 0.5) * depth * 0.8 * 10) / 10;
    out.push({ x0: Math.round((mid - half) * 10) / 10, x1: Math.round((mid + half) * 10) / 10, u, mark: null });
  }
  return out;
}

export function bisectResult(lines: BisectLine[], corrections = 0): BisectResult {
  let sum = 0;
  let n = 0;
  for (const l of lines) {
    if (l.mark === null) continue;
    sum += deviationPct(l, l.mark);
    n++;
  }
  return {
    lines: lines.map((l) => ({ x0: l.x0, x1: l.x1, u: l.u, mark: l.mark })),
    meanDevPct: n ? Math.round((sum / n) * 10) / 10 : null,
    corrections,
  };
}
