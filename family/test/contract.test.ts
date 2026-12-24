// Contract: every session the real Purna engine can produce is accepted by Purna Family.
// Runs the simulated players from tools/test/bench.ts through every preset and add-on combination.

import { describe, expect, it } from "vitest";
import { runPlayer, type Player } from "../../tools/test/bench";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { CHECK_FORMS, type Settings } from "../../Assets/Scripts/Core/PurnaTypes";
import { validateSession } from "../src/lib/validate";

const players: Player[] = ["healthy", "leftNeglect", "objectNeglect"];
const presets = ["easy", "standard", "hard"] as const;

describe("engine → Purna Family contract", () => {
  for (const preset of presets) {
    for (const far of [false, true]) {
      for (const drift of [false, true]) {
        it(`${preset}${far ? " + far board" : ""}${drift ? " + warm-up" : ""}: every player's session validates and fits in 64 KB`, () => {
          for (const player of players) {
            for (const seed of [1, 7, 42]) {
              const s = runPlayer(player, seed, { preset, far, drift });
              expect(() => validateSession(JSON.parse(JSON.stringify(s)))).not.toThrow();
              // Not trivially empty: the player really played every phase.
              expect(s.near.leftHits + s.near.rightHits).toBeGreaterThan(0);
              if (far) expect(s.far!.leftHits + s.far!.rightHits).toBeGreaterThan(0);
              else expect(s.far).toBeNull();
              if (drift) expect(s.drift!.hits).toBeGreaterThan(0);
              else expect(s.drift).toBeNull();
              const bytes = new TextEncoder().encode(JSON.stringify({ deviceId: "0".repeat(32), session: s })).length;
              expect(bytes).toBeLessThan(64 * 1024);
            }
          }
        });
      }
    }
  }

  it("however it was left, paused or pressed, the record is one the server takes", () => {
    const DAY = 86_400, bytes = (s: unknown) => new TextEncoder().encode(JSON.stringify({ deviceId: "0".repeat(32), session: s })).length;
    const sets: Partial<Settings>[] = [{ preset: "easy" }, { check: "B" }, { bisect: true, side: "R" }, { drift: true, far: true, preset: "dense", alertTone: true }, { preset: "challenge", adaptiveDelay: true }];
    // What happens at the end of each stretch of ten seconds: nothing for hours, a pause of days, a hand that's gone for days, or a key held down.
    const ways: Record<string, (e: PurnaEngine, t: number) => number> = {
      left: (_, t) => t + 7300, "left for a month": (_, t) => t + 30 * DAY,
      paused: (e, t) => { e.pause(t); e.resume(t + 2 * DAY); return t + 2 * DAY; },
      "paused and paused": (e, t) => { for (let i = 0; i < 1500; i++) { e.pause(t); e.resume(t + 0.001); } return t; },
      "no hand": (e, t) => { for (let i = 0; i < 150; i++) { e.hand(t, false); e.hand(t + DAY, true); t += DAY; } return t; },
      "a key held down": (e, t) => {
        for (let i = 0; i < 1500; i++) {
          if (e.phase === "bisect") e.mark(t, i % 5, i % 9); else for (const it of e.items(e.phase === "far" ? "far" : "near").slice(0, 3)) e.pinch(t, it.id, i % 2 ? 1e9 : -400, "L");
          t += 0.005;
        }
        return t;
      },
    };
    for (const set of sets) for (const [name, way] of Object.entries(ways)) {
      const e = new PurnaEngine({ seed: 7, ...set });
      let t = 0;
      e.start(t);
      for (let i = 0; i < 80 && ["bisect", "drift", "near", "far"].includes(e.phase); i++) {
        for (let k = 0; k < 20; k++) e.tick((t += 0.5), k % 3 ? 30 : 400);
        t = way(e, t);
      }
      e.finish(t + 5 * DAY);
      e.setComfort("tired");
      const s = JSON.parse(JSON.stringify(e.report("2026-12-24T09:00:00.000Z", "s_left"))), says = `${name}, ${JSON.stringify(set)}`;
      expect(() => validateSession(s), says).not.toThrow();
      expect(bytes(s), says).toBeLessThan(64 * 1024);
      expect(s.durationS, says).toBeLessThanOrEqual(445);
    }
  });

  it("every table of a check, on either side: each player's record validates", () => {
    for (const player of [...players, "rightNeglect", "leftHemianopia"] as Player[]) {
      for (const check of CHECK_FORMS) expect(() => validateSession(JSON.parse(JSON.stringify(runPlayer(player, 7, { check }))))).not.toThrow();
    }
  });
});
