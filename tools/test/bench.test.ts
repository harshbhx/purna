// Patient bench (simulated players, each a script): Purna's measures must separate the search styles on
// the same layouts, including a field cut without neglect. See docs/06-TESTING.md §2.

import { describe, expect, it } from "vitest";
import { runPerson, runPlayer } from "./bench";

const SEEDS = 200;

describe("patient bench (simulated)", () => {
  const healthy = [] as ReturnType<typeof runPlayer>[];
  const neglect = [] as ReturnType<typeof runPlayer>[];
  const object = [] as ReturnType<typeof runPlayer>[];
  const rightN = [] as ReturnType<typeof runPlayer>[];
  for (let s = 1; s <= SEEDS; s++) {
    healthy.push(runPlayer("healthy", s));
    neglect.push(runPlayer("leftNeglect", s));
    object.push(runPlayer("objectNeglect", s));
    rightN.push(runPlayer("rightNeglect", s));
  }

  it("healthy: finds everything, no chipped mistakes, no hints, orderly", () => {
    for (const r of healthy) {
      expect(r.near.leftHits).toBe(r.near.leftTotal);
      expect(r.near.rightHits).toBe(r.near.rightTotal);
      expect(r.near.fpChipLeft + r.near.fpChipRight).toBe(0);
      expect(r.cues.hint1).toBe(0);
      expect(Math.abs(r.near.coc!)).toBeLessThan(0.2);
      expect(r.near.bestR!).toBeGreaterThan(0.6);
    }
  });

  it("left neglect vs healthy on the same layout: further right, less turning left, needs hints", () => {
    let missedLeft = 0;
    let dCoc = 0;
    let ego = 0;
    for (let i = 0; i < SEEDS; i++) {
      const h = healthy[i];
      const n = neglect[i];
      expect(n.near.coc!).toBeGreaterThanOrEqual(h.near.coc! - 1e-9);
      expect(n.head.pctTimeLeft).toBeLessThan(h.head.pctTimeLeft);
      expect(n.cues.hint1).toBeGreaterThanOrEqual(1);
      if (n.near.leftHits < n.near.leftTotal) missedLeft++;
      dCoc += n.near.coc! - h.near.coc!;
      ego += n.near.egoAsym;
    }
    expect(missedLeft / SEEDS).toBeGreaterThanOrEqual(0.95);
    expect(dCoc / SEEDS).toBeGreaterThan(0.15);
    expect(ego / SEEDS).toBeGreaterThan(0.15);
  });

  it("a field cut without neglect (left hemianopia) is not read as neglect: everything found, more turning left, lines halved toward the blind side", () => {
    // Simulated, from the textbook pattern: cancellation mostly unaffected, compensatory head turns toward the
    // blind side, and the hemianopic line bisection error (toward the blind side, opposite to neglect).
    let fullLeft = 0, timeLeft = 0, hints = 0, bis = 0, coc = 0;
    let neglectTimeLeft = 0, healthyTimeLeft = 0;
    for (let s = 1; s <= 50; s++) {
      const h = runPlayer("leftHemianopia", s, { bisect: true });
      if (h.near.leftHits === h.near.leftTotal) fullLeft++;
      timeLeft += h.head.pctTimeLeft;
      hints += h.cues.hint1;
      bis += h.bisection!.meanDevPct!;
      coc += Math.abs(h.near.coc!);
      neglectTimeLeft += runPlayer("leftNeglect", s).head.pctTimeLeft;
      healthyTimeLeft += runPlayer("healthy", s).head.pctTimeLeft;
    }
    expect(fullLeft).toBe(50); // no left omissions, unlike neglect
    expect(hints).toBe(0); // never stalls, so never needs a hint
    expect(coc / 50).toBeLessThan(0.1); // centred search (neglect averages about 0.19 to the right)
    expect(timeLeft / 50).toBeGreaterThan(healthyTimeLeft / 50); // compensates: turns left more than a typical searcher
    expect(timeLeft / 50).toBeGreaterThan(5 * (neglectTimeLeft / 50)); // and far more than a neglect searcher
    expect(bis / 50).toBeLessThan(-5); // halves lines toward the blind side; neglect halves away from it
  });

  it("line halving: neglect searchers mark away from the neglected side; a typical one near the middle", () => {
    let h = 0, l = 0, rn = 0;
    for (let s = 1; s <= 50; s++) {
      h += runPlayer("healthy", s, { bisect: true }).bisection!.meanDevPct!;
      l += runPlayer("leftNeglect", s, { bisect: true }).bisection!.meanDevPct!;
      rn += runPlayer("rightNeglect", s, { bisect: true }).bisection!.meanDevPct!;
    }
    expect(Math.abs(h / 50)).toBeLessThan(3);
    expect(l / 50).toBeGreaterThan(12);
    expect(rn / 50).toBeLessThan(-12);
    // The table that follows still runs normally.
    expect(runPlayer("leftNeglect", 3, { bisect: true }).near.leftTotal).toBeGreaterThan(0);
  });

  it("right neglect (session set to the right side): the mirror image, and hints point right", () => {
    let missedRight = 0;
    let turnRight = 0;
    let dCoc = 0;
    let ego = 0;
    for (let i = 0; i < SEEDS; i++) {
      const h = healthy[i];
      const n = rightN[i];
      expect(n.settings.side).toBe("R");
      expect(n.near.coc!).toBeLessThanOrEqual(h.near.coc! + 1e-9);
      turnRight += h.head.maxRightDeg - n.head.maxRightDeg;
      expect(n.cues.hint1).toBeGreaterThanOrEqual(1);
      expect(n.near.leftHits).toBe(n.near.leftTotal);
      if (n.near.rightHits < n.near.rightTotal) missedRight++;
      dCoc += n.near.coc! - h.near.coc!;
      ego += n.near.egoAsym;
    }
    expect(missedRight / SEEDS).toBeGreaterThanOrEqual(0.95);
    expect(turnRight / SEEDS).toBeGreaterThan(2); // turns right less far, on average, than a typical search
    expect(dCoc / SEEDS).toBeLessThan(-0.15);
    expect(ego / SEEDS).toBeLessThan(-0.15);
    expect(rightN[0].summary).toMatch(/° right\.$/);
  });

  it("object neglect: finds every whole diya but lights chipped-on-left ones, never chipped-on-right", () => {
    for (const r of object) {
      expect(r.near.leftHits).toBe(r.near.leftTotal);
      expect(r.near.fpChipLeft).toBeGreaterThanOrEqual(2);
      expect(r.near.fpChipRight).toBe(0);
      expect(r.near.alloAsym).toBeGreaterThanOrEqual(2);
      expect(Math.abs(r.near.coc!)).toBeLessThan(0.2);
    }
  });

  it("somebody with habits of their own plays every level, Challenge too, and never hands in an empty round", () => {
    for (const preset of ["easy", "standard", "hard", "dense", "challenge"] as const) {
      const { near, durationS } = runPerson("healthy", 3, { edge: 40, cued: 40, pace: [1.4, 3.1] }, { preset });
      expect([near.leftHits, near.rightHits], preset).toEqual([near.leftTotal, near.rightTotal]);
      expect(durationS, preset).toBeGreaterThan(10);
    }
  });

  it("with the warm-up and far board on, a healthy player still clears every phase", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = runPlayer("healthy", seed, { drift: true, far: true });
      expect(r.drift!.hits).toBe(r.drift!.flickers);
      expect(r.drift!.misses).toBe(0);
      expect(r.near.leftHits).toBe(r.near.leftTotal);
      expect(r.far!.leftHits + r.far!.rightHits).toBe(r.far!.leftTotal + r.far!.rightTotal);
      expect(r.far!.endedBy).toBe("complete");
    }
  });
});
