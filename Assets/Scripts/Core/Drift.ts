// Drift warm-up (add-on, docs/01-PRD.md L13): a stream of things floats TOWARD THE NEGLECTED SIDE across
// the table; one at a time flickers for 2 s and should be pinched. Pursuit toward the neglected side can
// reduce neglect while pursuit away from it may worsen it (docs/10-RESEARCH.md E3), so the direction is
// fixed by the side and never chosen any other way. Left neglect (the default) drifts left.

import { NEAR_FIELD, Side, usableX } from "./PurnaTypes";
import { rng } from "./Rng";

export const DRIFT_SPEED_CMS = 10;
export const DRIFT_DIRECTION = -1; // leftward, for left neglect. Never change: a unit test fails the build if anything moves right.

/** Direction of travel along x for a neglected side: −1 (leftward) for left, +1 (rightward) for right. */
export function driftDirection(side: Side): -1 | 1 {
  return side === "R" ? 1 : DRIFT_DIRECTION;
}
export const DRIFT_SPAWN_EVERY_S = 1.0;
export const DRIFT_FLICKER_S = 2.0;
export const DRIFT_ID_BASE = 1000;

export interface DriftItem {
  id: number;
  spawnT: number; // seconds since the drift task started
  startX: number;
  u: number;
  /** −1 leftward (left neglect), +1 rightward (right neglect). Absent means leftward. */
  dir?: -1 | 1;
}

export interface FlickerWindow {
  id: number;
  t0: number;
  t1: number;
}

export interface DriftPlan {
  items: DriftItem[];
  flickers: FlickerWindow[];
  minX: number;
  maxX: number;
  dir: -1 | 1;
}

export function driftX(item: DriftItem, t: number): number {
  const dir = item.dir === 1 ? 1 : DRIFT_DIRECTION;
  return item.startX + dir * DRIFT_SPEED_CMS * (t - item.spawnT);
}

export function driftVisible(plan: DriftPlan, item: DriftItem, t: number): boolean {
  if (t < item.spawnT) return false;
  const x = driftX(item, t);
  return plan.dir === 1 ? x <= plan.maxX : x >= plan.minX;
}

export function planDrift(seed: number, durationS: number, side: Side = "L"): DriftPlan {
  const dir = driftDirection(side);
  const r = rng((seed >>> 0) ^ 0x5eed);
  const ux = usableX(NEAR_FIELD);
  const minX = ux.min;
  const maxX = ux.max;
  const items: DriftItem[] = [];
  for (let i = 0; i * DRIFT_SPAWN_EVERY_S < durationS; i++) {
    const item: DriftItem = { id: DRIFT_ID_BASE + i, spawnT: i * DRIFT_SPAWN_EVERY_S, startX: dir === 1 ? minX : maxX, u: Math.round((r() * 8 - 4) * 10) / 10 };
    if (dir === 1) item.dir = 1;
    items.push(item);
  }
  const flickers: FlickerWindow[] = [];
  let t = 2.5;
  while (t + DRIFT_FLICKER_S <= durationS) {
    // Pick an item that is on the table for the whole window and starts on the side away from the
    // neglect, so following it means following it toward the neglected side.
    const candidates = items.filter((it) => {
      const xa = driftX(it, t);
      const xb = driftX(it, t + DRIFT_FLICKER_S);
      if (t < it.spawnT) return false;
      return dir === 1 ? xa >= minX && xb <= maxX && xa < 0 : xa <= maxX && xb >= minX && xa > 0;
    });
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(r() * candidates.length)];
      flickers.push({ id: pick.id, t0: t, t1: t + DRIFT_FLICKER_S });
    }
    t += DRIFT_FLICKER_S + 1 + r() * 1; // a gap of 1-2 s between flickers: windows never overlap
  }
  return { items, flickers, minX, maxX, dir };
}

/** The flicker window an item is in at time t, or null. */
export function flickerAt(plan: DriftPlan, id: number, t: number): FlickerWindow | null {
  for (const w of plan.flickers) if (w.id === id && t >= w.t0 && t <= w.t1) return w;
  return null;
}
