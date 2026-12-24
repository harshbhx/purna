// A hand the headset can't see: when they're asked to lift it, when there has to be another way, and that the round waits, so
// a lamp nobody could press never reads as one they didn't notice.
import { describe, expect, it } from "vitest";
import { PurnaEngine } from "../../Assets/Scripts/Core/PurnaEngine";
import { ASKS, HandWatch, LIFT_S, UNSEEN_S } from "../../Assets/Scripts/Core/Unseen";

/** Runs a watch at ten frames a second and notes what it says, and when. */
function run(seen: (t: number) => boolean, to: number, busy: (t: number) => boolean = () => false): string[] {
  const w = new HandWatch(), out: string[] = [];
  for (let i = 0; i <= to * 10; i++) { const t = i / 10, news = w.update(t, seen(t), busy(t)); if (news) out.push(`${t} ${news}`); }
  return out;
}

describe("a hand out of sight", () => {
  it("is nothing for a while: a hand rests in the lap while its owner looks", () => {
    expect(run((t) => t < 5 || t > 5 + UNSEEN_S - 0.2, 60)).toEqual([]);
  });

  it("is asked for once the headset hasn't seen one for ten seconds, and there it is", () => {
    expect(run((t) => t > 13, 40)).toEqual(["10 ask", "13.1 back"]);
  });

  it("gives them another way when it still isn't seen, and doesn't ask again", () => {
    expect(run(() => false, 120)).toEqual([`${UNSEEN_S} ask`, `${UNSEEN_S + LIFT_S} other`]);
  });

  it("asks no more than twice in a round, for somebody who likes to look for a long time first", () => {
    const seen = (t: number) => t % 20 > 15, said = run(seen, 200);
    expect(said.filter((x) => x.endsWith("ask"))).toHaveLength(ASKS);
    expect(said.filter((x) => x.endsWith("back"))).toHaveLength(ASKS);
  });

  it("waits with asking while something else is said, and starts afresh after a pause", () => {
    expect(run(() => false, 13, (t) => t < 12)).toEqual(["12 ask"]);
    const w = new HandWatch();
    w.update(0, false);
    w.again();
    expect(w.update(12, false)).toBe("");
    expect(w.update(12 + UNSEEN_S, false)).toBe("ask");
  });
});

describe("the round waits for a hand", () => {
  const start = () => { const e = new PurnaEngine({ preset: "easy", hintDelayS: 6, nearS: 90, seed: 5 }); e.start(0); return e; };
  const go = (e: PurnaEngine, from: number, to: number, yaw = 0) => { const cues: number[] = []; for (let i = Math.round(from * 10); i < Math.round(to * 10); i++) if (e.tick(i / 10, yaw).cue !== "none") cues.push(i / 10); return cues; };

  it("holds back the hint and the end, and carries on where it was", () => {
    const e = start(), first = start();
    const usual = go(first, 0, 30)[0];
    expect(usual).toBeGreaterThan(5);
    go(e, 0, 4);
    e.hand(4, false);
    expect(go(e, 4, 400)).toEqual([]);                      // far past the end of the round
    expect(e.phase).toBe("near");
    expect(e.taskTime(400)).toBe(4);
    e.hand(400, true);
    expect(go(e, 400, 430)[0]).toBeCloseTo(usual + 396, 0);
    go(e, 430, 400 + 90 - 4 + 1);
    expect(e.phase).toBe("replay");
  });

  it("keeps where they looked meanwhile, and times a find without the wait", () => {
    const e = start(), lamp = e.items("near").find((i) => i.kind === "whole")!;
    go(e, 0, 3);
    e.hand(3, false);
    go(e, 3, 13, 32);
    expect(e.pinch(13, lamp.id, 0)).toBe("lit");             // a press says there's a way again
    const r = e.report("2026-12-24T00:00:00Z", "s_x");
    expect(r.near.events[0].t).toBeCloseTo(3, 1);
    expect(r.head.maxLeftDeg).toBeGreaterThan(30);
    expect(r.hand).toEqual({ asked: 1, waitedS: 10 });
    expect(r.durationS).toBeCloseTo(3, 0);
  });

  it("is written down only when it happened, and adds up over a pause and the end", () => {
    const quiet = start();
    go(quiet, 0, 5);
    quiet.hand(5, true);
    expect(quiet.report("x", "s").hand).toBeUndefined();
    const e = start();
    go(e, 0, 5);
    e.hand(5, false);
    e.hand(6, false);                                       // asked once, however often it's told
    e.pause(8);
    e.hand(9, false);                                       // nobody is asked for a hand in a pause
    e.resume(20);
    e.hand(21, false);
    e.finish(25);
    const r = e.report("x", "s");
    expect(r.hand).toEqual({ asked: 2, waitedS: 7 });
    expect(r.rest).toEqual({ pauses: 1, pausedS: 12 });
    expect(r.durationS).toBe(6);
  });
});
