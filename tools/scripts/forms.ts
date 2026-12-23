// Makes the four tables of a check (Assets/Scripts/Core/Check.ts), and prints them the way that file keeps them.
//
// They have to ask the same of a person, or finding more could just mean an easier table. Someone who misses a side finds
// things up to some point toward it and nothing past it. So on every table, on both sides, the whole ones stand at the same
// ten distances from the middle, evenly from the innermost to the outermost, and so do the broken ones; half of each are
// near and half are far. What changes from one table to the next is only which is near and which is far, and how near.
// tools/test/check.test.ts holds the tables to all of it.
// Run: cd tools && npm run forms
import { NEAR_FIELD, usableU, usableX, type Side } from "../../Assets/Scripts/Core/PurnaTypes";
import { rng, shuffled } from "../../Assets/Scripts/Core/Rng";

const N = 10, EDGE = usableX(NEAR_FIELD).max, FAR = usableU(NEAR_FIELD).max, WOBBLE = 0.6;
/** `k`: 0 whole, 1 the gap on the left, 2 the gap on the right. `home`: its distance from the middle before it wobbles. */
interface Spot { x: number; u: number; k: 0 | 1 | 2; side: Side; home: number }
const spread = (from: number, to: number) => Array.from({ length: N }, (_, i) => from + ((to - from) * i) / (N - 1));
const WHOLE = spread(NEAR_FIELD.bandCm + 0.7, EDGE - 0.7), BROKEN = spread(NEAR_FIELD.bandCm + 1.8, EDGE - 1.8);
/** A yes or no for each of the ten, innermost first: five of each, and never more than one apart in the inner and the outer half. */
const halves = (r: () => number) => { const a = r() < 0.5 ? 3 : 2, pick = (n: number) => shuffled([0, 1, 2, 3, 4].map((i) => i < n), r); return [...pick(a), ...pick(5 - a)]; };

function table(seed: number): { spots: Spot[]; gap: number } {
  const r = rng(seed), spots: Spot[] = [];
  for (const side of ["L", "R"] as Side[]) {
    const s = side === "L" ? -1 : 1, near = halves(r), nearB = halves(r);
    WHOLE.forEach((home, i) => spots.push({ side, k: 0, home, x: s * home, u: (near[i] ? 1 : -1) * (1 + r() * (FAR - 1)) }));
    // Gaps left and right share the near half, the far half, the inner half and the outer half between them.
    let left = r() < 0.5;
    const gaps = BROKEN.map(() => 0 as 1 | 2 | 0);
    for (const n of [true, false]) BROKEN.forEach((_, i) => { if (nearB[i] === n) { gaps[i] = left ? 1 : 2; left = !left; } });
    BROKEN.forEach((home, i) => spots.push({ side, k: gaps[i], home, x: s * home, u: (nearB[i] ? 1 : -1) * (1 + r() * (FAR - 1)) }));
  }
  // Push them apart: small moves that keep each one in its half and within a wobble of its distance.
  const close = (a: Spot, x: number, u: number, gap: number) => { let e = 0; for (const b of spots) if (b !== a) { const d = Math.hypot(b.x - x, b.u - u); if (d < gap) e += (gap - d) ** 2; } return e; };
  let gap = 6, kept = spots.map((p) => ({ ...p })), keptGap = 0;
  for (let round = 0; round < 60; round++, gap += 0.05) {
    let done = false;
    for (let step = 0, heat = 1.2; step < 60_000 && !done; step++, heat *= 0.99988) {
      const p = spots[Math.floor(r() * spots.length)], s = p.side === "L" ? -1 : 1, jump = r() < 0.15;
      const x = s * Math.max(NEAR_FIELD.bandCm + 0.1, Math.min(EDGE, p.home + (r() * 2 - 1) * WOBBLE)), sign = Math.sign(p.u);
      const u = sign * Math.max(1, Math.min(FAR, jump ? 1 + r() * (FAR - 1) : Math.abs(p.u) + (r() * 2 - 1) * 2));
      const change = close(p, x, u, gap) - close(p, p.x, p.u, gap);
      if (change <= 0 || r() < Math.exp(-change / heat)) { p.x = x; p.u = u; }
      if (step % 200 === 0) done = spots.every((q) => close(q, q.x, q.u, gap) === 0);
    }
    if (!done) break;
    kept = spots.map((p) => ({ ...p })); keptGap = gap;
  }
  return { spots: shuffled(kept, r), gap: keptGap };
}

const tables = Array.from({ length: 24 }, (_, i) => table(2026 + i)).sort((a, b) => b.gap - a.gap).slice(0, 4);
tables.forEach((t, i) => {
  const rows = t.spots.map((p) => `[${p.x.toFixed(1)}, ${p.u.toFixed(1)}, ${p.k}]`), lines: string[] = [];
  for (let j = 0; j < rows.length; j += 8) lines.push("    " + rows.slice(j, j + 8).join(", ") + ",");
  console.log(`  // ${t.gap.toFixed(2)} cm apart or more\n  ${"ABCD"[i]}: [\n${lines.join("\n")}\n  ],`);
});
