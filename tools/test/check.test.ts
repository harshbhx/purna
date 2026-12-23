// A check has to be the same thing every time, on any of its four tables: that's all it's for.
import { describe, expect, it } from "vitest";
import { CHECK_PER_SIDE, checkItems, checkReach, nextForm } from "../../Assets/Scripts/Core/Check";
import { briefOf, chooseNext, nextCheck, suggestNext, type SessionBrief } from "../../Assets/Scripts/Core/Next";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { CHECK_FORMS, CHECK_LIMIT_S, LARGE_GAP_SCALE, LARGE_SCALE, NEAR_FIELD, PRESETS, usableU, usableX, withDefaults, type Item, type Side } from "../../Assets/Scripts/Core/PurnaTypes";
import { findsAfterHint, foundBeforeHint } from "../../Assets/Scripts/Core/Report";
import { runPlayer, type Player } from "./bench";

const SIDES: Side[] = ["L", "R"];
const of = (items: Item[], side: Side, kind: Item["kind"]) => items.filter((i) => i.side === side && i.kind === kind);
const distances = (items: Item[]) => items.map((i) => Math.abs(i.x)).sort((a, b) => a - b);

describe("the four tables", () => {
  for (const form of CHECK_FORMS) {
    it(`${form}: ten whole and ten broken on each side, inside the table, with room for large ones`, () => {
      const items = checkItems(form, "L"), x = usableX(NEAR_FIELD), u = usableU(NEAR_FIELD), room = PRESETS.dense.nearGapCm * LARGE_GAP_SCALE;
      expect(items.map((i) => i.id)).toEqual(items.map((_, i) => i));
      for (const side of SIDES) {
        expect(of(items, side, "whole")).toHaveLength(CHECK_PER_SIDE);
        expect(of(items, side, "chipped")).toHaveLength(CHECK_PER_SIDE);
        // Each half of the table has as many with the gap on the left as on the right.
        expect(of(items, side, "chipped").filter((i) => i.chip === "L")).toHaveLength(CHECK_PER_SIDE / 2);
      }
      for (const i of items) {
        expect(i.side).toBe(i.x < 0 ? "L" : "R");
        expect(i.kind === "whole").toBe(i.chip === null);
        expect(Math.abs(i.x)).toBeGreaterThanOrEqual(NEAR_FIELD.bandCm);
        expect(Math.abs(i.x)).toBeLessThanOrEqual(x.max);
        expect(Math.abs(i.u)).toBeLessThanOrEqual(u.max);
      }
      items.forEach((a, i) => items.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.u - b.u)).toBeGreaterThanOrEqual(room)));
    });
  }

  it("ask the same of a person: everything stands as far from the middle on each side of every table, half of it near", () => {
    const home = distances(of(checkItems("A", "L"), "L", "whole")), homeB = distances(of(checkItems("A", "L"), "L", "chipped"));
    for (const form of CHECK_FORMS) for (const side of SIDES) {
      const items = checkItems(form, "L"), whole = of(items, side, "whole"), broken = of(items, side, "chipped");
      // Never more than one place apart, so wherever a search stops, two tables differ by one at most.
      distances(whole).forEach((d, i) => expect(Math.abs(d - home[i])).toBeLessThanOrEqual(1.3));
      distances(broken).forEach((d, i) => expect(Math.abs(d - homeB[i])).toBeLessThanOrEqual(1.3));
      expect(whole.filter((i) => i.u > 0)).toHaveLength(CHECK_PER_SIDE / 2);
      expect(broken.filter((i) => i.u > 0)).toHaveLength(CHECK_PER_SIDE / 2);
      for (const kind of [whole, broken]) {
        const inner = [...kind].sort((a, b) => Math.abs(a.x) - Math.abs(b.x)).slice(0, 5).filter((i) => i.u > 0).length;
        expect(inner === 2 || inner === 3).toBe(true);
      }
    }
  });

  it("wherever a search stops, the count is the same on any table, give or take one", () => {
    for (let edge = 0; edge <= 32; edge += 0.5) {
      const counts = CHECK_FORMS.flatMap((f) => SIDES.map((s) => of(checkItems(f, "L"), s, "whole").filter((i) => Math.abs(i.x) <= edge).length));
      expect(Math.max(...counts) - Math.min(...counts)).toBeLessThanOrEqual(1);
    }
  });

  it("are four different tables, and none looks like another in a mirror", () => {
    const sheets = CHECK_FORMS.flatMap((f) => SIDES.map((side) => checkItems(f, side).filter((i) => i.kind === "whole")));
    sheets.forEach((a, i) => sheets.slice(i + 1).forEach((b) => {
      const shared = a.filter((p) => b.some((q) => Math.hypot(p.x - q.x, p.u - q.u) < 2)).length;
      expect(shared).toBeLessThanOrEqual(8);                      // out of twenty: about what chance alone would give
    }));
  });

  it("are mirrored for someone who misses the right, gaps and all", () => {
    for (const form of CHECK_FORMS) {
      const l = checkItems(form, "L"), r = checkItems(form, "R");
      l.forEach((a, i) => {
        const b = r[i];
        expect([b.x, b.u, b.kind]).toEqual([-a.x, a.u, a.kind]);
        expect(b.side).not.toBe(a.side);
        if (a.chip) expect(b.chip).toBe(a.chip === "L" ? "R" : "L");
      });
    }
  });

  it("can be drawn larger without anything moving", () => {
    const usual = checkItems("C", "L"), large = checkItems("C", "L", LARGE_SCALE);
    large.forEach((i, k) => { expect([i.x, i.u]).toEqual([usual[k].x, usual[k].u]); expect(i.sizeCm).toBeCloseTo(usual[k].sizeCm * LARGE_SCALE); });
    expect(new PurnaEngine({ check: "C", large: true }).items("near")).toEqual(large);
  });

  it("are taken in turn", () => {
    expect([nextForm(), nextForm(null), nextForm("A"), nextForm("B"), nextForm("C"), nextForm("D")]).toEqual(["A", "A", "B", "C", "D", "A"]);
  });
});

describe("a check in the engine", () => {
  it("is the same whatever else was set, and keeps what a person needs", () => {
    const s = withDefaults({ check: "B", preset: "challenge", theme: "cups", drift: true, far: true, bisect: true, adaptiveDelay: true, alertTone: true, beamStart: 3, nearS: 20, seed: 99, side: "R", large: true, input: "dwell", feedback: "simple", hand: "L" });
    expect(s).toMatchObject({ check: "B", seed: 1, preset: "dense", theme: "lamps", drift: false, far: false, bisect: false, adaptiveDelay: false, alertTone: false, beamStart: 0, nearS: CHECK_LIMIT_S });
    expect(s).toMatchObject({ side: "R", large: true, input: "dwell", feedback: "simple", hand: "L" });
    expect(withDefaults().check).toBeNull();
    expect(withDefaults({ check: "E" as never }).check).toBeNull();
    expect(new PurnaEngine({ check: "B", side: "R", seed: 5 }).items("near")).toEqual(checkItems("B", "R"));
  });

  it("never gives a hint, however long someone is stuck, and ends by itself after five minutes", () => {
    const e = new PurnaEngine({ check: "A", hintDelayS: 4 });
    e.start(0);
    let t = 0, f = e.tick(0, 0);
    for (; e.phase === "near" && t < 400; t += 0.5) {
      f = e.tick(t, 0);
      expect(f.cue).toBe("none");
      expect(f.beamLevel).toBe(0);
    }
    expect(e.phase).toBe("replay");
    expect(t).toBeGreaterThan(CHECK_LIMIT_S - 1);
    const s = e.report("2026-12-23T09:00:00.000Z", "s_check");
    expect(s.near.endedBy).toBe("timeout");
    expect(s.cues).toMatchObject({ hint1: 0, hint2: 0, beamEnd: 0, waits: [] });
  });

  it("says in its record which table it was, and that nobody helped", () => {
    const e = new PurnaEngine({ check: "D" });
    e.start(0);
    e.items("near").filter((i) => i.kind === "whole" && i.x > -12).forEach((i, k) => e.pinch(k + 1, i.id, 0));
    e.finish(30);
    const s = e.report("2026-12-23T09:00:00.000Z", "s_check");
    expect(s.settings).toMatchObject({ check: "D", preset: "dense" });
    expect(s.summary).toBe("Check, table D. Found 3 of 10 on the left and 10 of 10 on the right. No hints are given in a check. Didn't turn left.");
    expect(foundBeforeHint(s)).toBeNull();
    expect(findsAfterHint(s)).toBeNull();
    expect(checkReach(s)).toEqual([...Array(7).fill(false), ...Array(13).fill(true)]);
    const round = new PurnaEngine().report("2026-12-23T09:00:00.000Z", "s_round");
    expect("check" in round.settings).toBe(false);
    expect(checkReach(round)).toBeNull();
  });
});

describe("simulated players on a check", () => {
  // Simulated players, not patients. The same player should come out the same on every table; different ones should not.
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const run = (p: Player) => CHECK_FORMS.map((check) => Array.from({ length: 12 }, (_, i) => runPlayer(p, i + 1, { check })));
  const left = (s: { near: { leftHits: number } }) => s.near.leftHits;

  it("give the same answer on every table", () => {
    for (const p of ["healthy", "leftNeglect", "objectNeglect", "leftHemianopia"] as Player[]) {
      const tables = run(p), found = tables.map((ss) => mean(ss.map(left))), coc = tables.map((ss) => mean(ss.map((s) => s.near.coc!)));
      expect(Math.max(...found) - Math.min(...found)).toBeLessThanOrEqual(1);
      expect(Math.max(...coc) - Math.min(...coc)).toBeLessThanOrEqual(0.06);
    }
  });

  it("tell a search that misses the left from one that doesn't, and one that doesn't see the left from one that ignores it", () => {
    const at = (p: Player) => mean(run(p).flat().map(left));
    expect(at("healthy")).toBe(10);
    expect(at("leftHemianopia")).toBe(10);
    expect(at("leftNeglect")).toBeLessThanOrEqual(4);
    const objects = run("objectNeglect").flat();
    expect(mean(objects.map((s) => s.near.fpChipLeft))).toBeGreaterThan(5);
    expect(mean(objects.map((s) => s.near.fpChipRight))).toBe(0);
  });
});

describe("a check and the next round", () => {
  const b = (over: Partial<SessionBrief> = {}): SessionBrief => ({ preset: "standard", hintDelayS: 6, leftHits: 6, leftTotal: 6, rightHits: 6, rightTotal: 6, hints: 0, ...over });
  const check = (over: Partial<SessionBrief> = {}) => b({ preset: "dense", leftHits: 3, leftTotal: 10, rightHits: 10, rightTotal: 10, check: "A", ...over });

  it("doesn't move the level", () => {
    expect(suggestNext([check(), b(), b()])).toEqual(suggestNext([b(), b()]));
    expect(suggestNext([b(), check(), b()])).toEqual(suggestNext([b(), b()]));
    expect(suggestNext([check()])).toMatchObject({ change: "start", side: "L" });
    expect(briefOf(runPlayer("healthy", 1, { check: "B" })).check).toBe("B");
    expect("check" in briefOf(runPlayer("healthy", 1))).toBe(false);
  });

  it("still listens when it left someone dizzy or tired", () => {
    expect(suggestNext([check({ comfort: "dizzy" }), b(), b()])).toMatchObject({ preset: "easy", change: "easier" });
    expect(suggestNext([check({ comfort: "dizzy" })])).toMatchObject({ preset: "easy" });
    expect(suggestNext([check({ comfort: "dizzy" }), b({ preset: "easy" })])).toMatchObject({ preset: "easy", change: "same" });
    expect(suggestNext([check({ comfort: "tired" }), b(), b()])).toMatchObject({ preset: "standard", change: "same" });
    expect(suggestNext([check({ comfort: "tired" })])).toMatchObject({ change: "start" });
  });

  it("can be what the therapist asks for, on the table after the last one", () => {
    const plan = { preset: "dense" as const, hintDelayS: 6, setAt: "2026-12-20T10:00:00Z", side: "R" as const, check: true };
    expect(chooseNext([b(), check({ check: "B" }), b(), check()], plan)).toMatchObject({ check: "C", change: "therapist", side: "R", reason: "Set by your therapist on 20 Dec: a check, right side." });
    expect(chooseNext([b({ comfort: "dizzy" })], { ...plan, side: "L" })).toMatchObject({ check: "A", side: "L", reason: "Set by your therapist on 20 Dec: a check. Felt dizzy last time: rest first." });
    expect("check" in chooseNext([check()], { ...plan, check: false })).toBe(false);
    expect([nextCheck([]), nextCheck([b(), check({ check: "D" })])]).toEqual(["A", "A"]);
  });
});
