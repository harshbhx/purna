// Purna's flower, in numbers. It's the mark (eight petals, the left four lit) and it's the picture of a round: one petal
// for each whole one on the table, in the direction it stood from the middle, lit if it was found.
//
// Why a flower: asked to copy a daisy, people with left neglect often draw petals only on its right. Purna's has both sides.
import type { Side } from "../../../../Assets/Scripts/Core/PurnaTypes";

export interface Petal { /** Clockwise from the top, in degrees. */ angle: number; side: Side; found: boolean; /** Its place in the search, from 0; -1 when it wasn't found. */ at: number }

const two = (v: number) => Math.round(v * 100) / 100;
/** One petal pointing up from the middle of a box 100 wide: a drop, narrow at the heart and round at the end. */
export function petalPath(r0: number, r1: number, w: number): string {
  const top = 50 - r1 + w, base = 50 - r0, h = base - top;
  return `M50 ${two(base)}C${two(50 - w * 0.5)} ${two(base - h * 0.34)} ${two(50 - w)} ${two(top + h * 0.3)} ${two(50 - w)} ${two(top)}A${two(w)} ${two(w)} 0 0 1 ${two(50 + w)} ${two(top)}C${two(50 + w)} ${two(top + h * 0.3)} ${two(50 + w * 0.5)} ${two(base - h * 0.34)} 50 ${two(base)}Z`;
}
/** The petal for a flower of `n`, in numbers: where it leaves the heart, where it ends, and half its width. It's as wide as
 *  it can be with an even gap to the next one. */
export function petalSize(n: number, r1 = 49.5): { r0: number; r1: number; w: number } {
  const s = Math.sin(Math.PI / Math.max(4, n)), gap = 0.8 + 16 / Math.max(8, n);
  return { r0: Math.min(21, 7.5 + Math.max(0, n - 8) * 0.42), r1, w: (r1 * s - gap / 2) / (1 + s) };
}
/** The same petal, drawn. */
export function petalFor(n: number, r1 = 49.5): string {
  const p = petalSize(n, r1);
  return petalPath(p.r0, p.r1, p.w);
}
/** The mark's own petal, and a wider one for 24 pixels and less, where a thin gap would only blur. */
export const MARK = petalPath(7.5, 49.5, 12.5), MARK_SMALL = petalPath(6, 50, 13.4);
export const MARK_ANGLES = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5];

/** Petal angles on one side, from the top down. None sits on the middle line. */
export function sideAngles(n: number, side: Side): number[] {
  return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) * 180) / n; return side === "R" ? a : 360 - a; });
}

/** What a round needs to have for its flower: every whole one's place, and the order they were found in. */
interface Round { near: { items: { id: number; x: number; u: number; kind: string }[]; events: { id: number; r: string }[] } }

/** A round's flower: each whole one is a petal, in the direction it stood from the middle of the table. */
export function flowerOf(s: Round): Petal[] {
  const order = s.near.events.filter((e) => e.r === "lit").map((e) => e.id);
  return (["R", "L"] as const).flatMap((side) => {
    const mine = s.near.items.filter((i) => i.kind === "whole" && (side === "L" ? i.x < 0 : i.x >= 0))
      .map((i) => ({ id: i.id, a: Math.atan2(Math.abs(i.x), -i.u) })).sort((p, q) => p.a - q.a);
    return sideAngles(mine.length, side).map((angle, k) => { const at = order.indexOf(mine[k].id); return { angle, side, found: at >= 0, at }; });
  });
}

/** The same flower from a round's line in a list: the real one where the server kept it, else one drawn from the counts. */
export function flowerOfCard(c: { leftHits: number; leftTotal: number; rightHits: number; rightTotal: number; petals?: string | null }): Petal[] {
  const [l, r] = (c.petals ?? "").split("/");
  if (!/^[01]+$/.test(l) || !/^[01]+$/.test(r ?? "") || l.length !== c.leftTotal || r.length !== c.rightTotal) return flowerFrom(c.leftHits, c.leftTotal, c.rightHits, c.rightTotal);
  let at = 0;
  return ([["R", r], ["L", l]] as [Side, string][]).flatMap(([side, bits]) => sideAngles(bits.length, side).map((angle, i) => ({ angle, side, found: bits[i] === "1", at: bits[i] === "1" ? at++ : -1 })));
}

/** The same flower from the counts alone, for a list that doesn't load every search: the ones missed are shown furthest
 *  from the middle line, where they usually are. */
export function flowerFrom(left: number, leftOf: number, right: number, rightOf: number): Petal[] {
  let at = 0;
  return ([["R", right, rightOf], ["L", left, leftOf]] as [Side, number, number][]).flatMap(([side, hits, of]) => {
    const angles = sideAngles(of, side), nearFirst = angles.map((a, i) => ({ i, far: Math.abs(Math.sin((a * Math.PI) / 180)) })).sort((p, q) => p.far - q.far || p.i - q.i);
    const lit = new Set(nearFirst.slice(0, hits).map((p) => p.i));
    return angles.map((angle, i) => ({ angle, side, found: lit.has(i), at: lit.has(i) ? at++ : -1 }));
  });
}
