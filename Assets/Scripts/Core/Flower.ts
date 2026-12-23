// A round as a flower: one petal for each whole thing that stood on the table, in the direction it stood from the middle, lit if
// it was found. It's Purna's mark (eight petals, the left four lit) made from somebody's own round.
//
// Why a flower: asked to copy a daisy, people who miss their left often draw petals only on its right. Purna's has both sides.
// Pure: the Lens draws it. The website has the same numbers in family/web/src/lib/flower.ts.

import { Item, Side } from "./PurnaTypes";

export interface Petal {
  /** The thing it stands for. */
  id: number;
  /** Degrees clockwise from the far end of the table (straight up, in a picture). */
  angle: number;
  side: Side;
  found: boolean;
  /** Its place in the search, from 0; -1 when it wasn't found. */
  at: number;
}

/** Petal angles on one side, from the far end round to the near one. None sits on the middle line. */
export function sideAngles(n: number, side: Side): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) * 180) / n;
    out.push(side === "R" ? a : 360 - a);
  }
  return out;
}

/** A round's flower. `lit` is the ids in the order they were found. */
export function roundFlower(items: Pick<Item, "id" | "x" | "u" | "kind">[], lit: number[]): Petal[] {
  const out: Petal[] = [];
  for (const side of ["R", "L"] as Side[]) {
    const mine = items
      .filter((i) => i.kind === "whole" && (side === "L" ? i.x < 0 : i.x >= 0))
      .map((i) => ({ id: i.id, a: Math.atan2(Math.abs(i.x), -i.u) }))
      .sort((p, q) => p.a - q.a || p.id - q.id);
    const angles = sideAngles(mine.length, side);
    mine.forEach((m, k) => {
      const at = lit.indexOf(m.id);
      out.push({ id: m.id, angle: angles[k], side, found: at >= 0, at });
    });
  }
  return out;
}
