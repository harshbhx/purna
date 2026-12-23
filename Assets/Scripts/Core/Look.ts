// Look and hold: for anyone who can't pinch. The head points at something and stays there, a ring fills, and it counts as a pinch.
// Pure: where the head is and which way it faces come in, what is being looked at goes out.

import { clamp } from "./PurnaTypes";

/** Buttons and choices take a little longer than things on the table (DWELL_S), so a resting look doesn't press one. */
export const HOLD_S = 2;
/** A look may slip this far past something's edge before it lets go: heads are never quite still. */
export const SLACK = 1.35;

/** Something that can be looked at: where its middle is and half its size (cm), as seen from where the person sits. */
export interface Target {
  key: string;
  x: number;
  y: number;
  z: number;
  halfW: number;
  halfH: number;
}
interface V { x: number; y: number; z: number }

/** How far a look passes from a target's middle, in its half-sizes: under 1 is on it. Infinity when it's behind. */
export function offBy(eye: V, dir: V, t: Target): number {
  const vx = t.x - eye.x, vy = t.y - eye.y, vz = t.z - eye.z, along = vx * dir.x + vy * dir.y + vz * dir.z;
  if (along <= 1) return Infinity;
  // The miss, split into across and up as the person sees them.
  const mx = eye.x + dir.x * along - t.x, my = eye.y + dir.y * along - t.y, mz = eye.z + dir.z * along - t.z;
  const flat = Math.sqrt(dir.x * dir.x + dir.z * dir.z) || 1e-6, rx = -dir.z / flat, rz = dir.x / flat;
  const across = Math.abs(mx * rx + mz * rz), miss = Math.sqrt(mx * mx + my * my + mz * mz), up = Math.sqrt(Math.max(0, miss * miss - across * across));
  return Math.max(across / t.halfW, up / t.halfH);
}

/** Follows one look over time. */
export class Hold {
  /** What the look is on, if anything. */
  key: string | null = null;
  /** 0 to 1. */
  progress = 0;
  private spent = false; // it fired: look away before it can fire again

  /** Call every frame. True once, when the hold is long enough. */
  update(dt: number, eye: V, dir: V, targets: Target[], seconds: number): boolean {
    let best: string | null = null, off = 1;
    for (const t of targets) {
      const d = offBy(eye, dir, t) / (t.key === this.key ? SLACK : 1);
      if (d < off) { off = d; best = t.key; }
    }
    if (best !== this.key) {
      this.key = best;
      this.progress = 0;
      this.spent = false;
    }
    if (best === null || this.spent) return false;
    this.progress = clamp(this.progress + dt / Math.max(0.1, seconds), 0, 1);
    if (this.progress < 1) return false;
    this.spent = true;
    this.progress = 0;
    return true;
  }

  clear(): void {
    this.key = null;
    this.progress = 0;
    this.spent = false;
  }
}
