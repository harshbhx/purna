// Right-side neglect and themes: the same task, mirrored. Hints, the beam and the warm-up point to the
// neglected side; every measure stays the same so left and right sessions compare directly.
import { describe, expect, it } from "vitest";
import { CueTracker, cueLevel } from "../../Assets/Scripts/Core/CueEngine";
import { DRIFT_DIRECTION, driftDirection, driftVisible, driftX, planDrift } from "../../Assets/Scripts/Core/Drift";
import { briefOf, suggestNext } from "../../Assets/Scripts/Core/Next";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { otherSide, withDefaults } from "../../Assets/Scripts/Core/PurnaTypes";
import { runPlayer } from "./bench";

describe("neglected side and theme settings", () => {
  it("default to the left and lamps, accept R and other themes, ignore junk", () => {
    expect(withDefaults().side).toBe("L");
    expect(withDefaults().theme).toBe("lamps");
    expect(withDefaults({ side: "R", theme: "apples" })).toMatchObject({ side: "R", theme: "apples" });
    expect(withDefaults({ side: "X" as never, theme: "pizza" as never })).toMatchObject({ side: "L", theme: "lamps" });
    expect(otherSide("L")).toBe("R");
    expect(otherSide("R")).toBe("L");
  });

  it("every frame says which edge the hints come from", () => {
    const e = new PurnaEngine({ side: "R" });
    expect(e.start(0).cueSide).toBe("R");
    expect(e.tick(1, 0).cueSide).toBe("R");
    expect(new PurnaEngine().start(0).cueSide).toBe("L");
  });

  it("the session records the side and theme", () => {
    const e = new PurnaEngine({ side: "R", theme: "cups" });
    e.start(0);
    const r = e.report("2026-12-03T00:00:00.000Z", "s_side");
    expect(r.settings.side).toBe("R");
    expect(r.settings.theme).toBe("cups");
  });
});

describe("hints on the right", () => {
  it("fire while whole diyas on the right are dark, and stop once they're all lit", () => {
    const e = new PurnaEngine({ side: "R", hintDelayS: 2 });
    e.start(0);
    // Light every left whole diya: a right-neglect session should still hint.
    for (const it of e.items("near")) if (it.kind === "whole" && it.side === "L") e.pinch(0.1, it.id, 0);
    let cues = 0;
    for (let t = 0.2; t < 6; t += 0.1) if (e.tick(t, 0).cue !== "none") cues++;
    expect(cues).toBe(2);
    // Now light the right: the table completes, no more hints.
    for (const it of e.items("near")) if (it.kind === "whole" && it.side === "R") e.pinch(6, it.id, 0);
    expect(e.tick(6.1, 0).phase).toBe("replay");
  });

  it("a left-neglect session never hints once the left is done, even if the right is dark", () => {
    const e = new PurnaEngine({ hintDelayS: 2 });
    e.start(0);
    for (const it of e.items("near")) if (it.kind === "whole" && it.side === "L") e.pinch(0.1, it.id, 0);
    let cues = 0;
    for (let t = 0.2; t < 6; t += 0.1) if (e.tick(t, 0).cue !== "none") cues++;
    expect(cues).toBe(0);
  });

  it("the beam dims after unhinted finds on the neglected side only", () => {
    const c = new CueTracker(6, 3, "R");
    for (let i = 0; i < 4; i++) c.onLit(i, "L");
    expect(c.beamLevel).toBe(3);
    for (let i = 0; i < 4; i++) c.onLit(10 + i, "R");
    expect(c.beamLevel).toBe(2);
    expect(cueLevel(13, 1, 6)).toBe(2);
  });
});

describe("warm-up on the right", () => {
  it("only ever moves rightward when the right is neglected, and stays leftward by default", () => {
    expect(DRIFT_DIRECTION).toBe(-1);
    expect(driftDirection("L")).toBe(-1);
    expect(driftDirection("R")).toBe(1);
    for (let seed = 1; seed <= 50; seed++) {
      const plan = planDrift(seed, 45, "R");
      expect(plan.dir).toBe(1);
      expect(plan.flickers.length).toBeGreaterThan(5);
      for (const it of plan.items) {
        let prev = -Infinity;
        for (let t = it.spawnT; t < it.spawnT + 8; t += 0.05) {
          const x = driftX(it, t);
          expect(x).toBeGreaterThan(prev);
          prev = x;
        }
      }
      for (const w of plan.flickers) {
        const it = plan.items.find((i) => i.id === w.id)!;
        expect(driftVisible(plan, it, w.t0)).toBe(true);
        expect(driftVisible(plan, it, w.t1)).toBe(true);
        expect(driftX(it, w.t0)).toBeLessThan(0); // starts on the left, followed rightward
      }
    }
  });

  it("the engine's warm-up frames move right on a right-neglect session", () => {
    const e = new PurnaEngine({ side: "R", drift: true, seed: 5 });
    e.start(0);
    const a = e.tick(3, 0).drift!;
    const b = e.tick(3.5, 0).drift!;
    const shared = a.filter((d) => b.some((x) => x.id === d.id));
    expect(shared.length).toBeGreaterThan(0);
    for (const d of shared) expect(b.find((x) => x.id === d.id)!.x).toBeGreaterThan(d.x);
  });
});

describe("next step on the right", () => {
  it("a hard right-side session suggests easier; the same counts on the left don't", () => {
    const r = runPlayer("rightNeglect", 7);
    const brief = briefOf(r);
    expect(brief.side).toBe("R");
    const hardRight = { ...brief, rightHits: 1, rightTotal: 12, leftHits: 12, leftTotal: 12, hints: 4 };
    expect(suggestNext([hardRight]).change).toBe("easier");
    expect(suggestNext([{ ...hardRight, side: "L" as const }]).change).toBe("same");
  });
});
