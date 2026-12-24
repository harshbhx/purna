import { describe, expect, it } from "vitest";
import { brokenAgain } from "../../Assets/Scripts/Core/Metrics";
import { PurnaEngine, makeSessionId } from "../../Assets/Scripts/Core/PurnaEngine";
import { Item } from "../../Assets/Scripts/Core/PurnaTypes";
import { LOG_PREFIX, SESSION_SCHEMA, findsAfterHint, foundBeforeHint, logLine, parseLogLine } from "../../Assets/Scripts/Core/Report";

const ISO = "2026-12-03T09:30:12.000Z";
const whole = (items: Item[], side?: "L" | "R") => items.filter((i) => i.kind === "whole" && (!side || i.side === side));

describe("PurnaEngine phases", () => {
  it("setup -> near -> replay when every whole diya is lit", () => {
    const e = new PurnaEngine({ seed: 4127 });
    expect(e.phase).toBe("setup");
    const f0 = e.start(10);
    expect(f0.phaseChanged).toBe(true);
    expect(e.phase).toBe("near");
    expect(e.items("near").length).toBe(24);
    expect(e.items("far").length).toBe(0);
    let t = 10;
    for (const it of whole(e.items("near"))) {
      t += 1;
      e.tick(t, 0);
      expect(e.pinch(t, it.id, 0)).toBe("lit");
    }
    const f = e.tick(t + 0.02, 0);
    expect(f.phaseChanged).toBe(true);
    expect(e.phase).toBe("replay");
    const r = e.report(ISO, "s_a");
    expect(r.near.endedBy).toBe("complete");
    expect(r.near.leftHits).toBe(6);
    expect(r.near.rightHits).toBe(6);
    expect(r.durationS).toBeCloseTo(12, 1);
    expect(e.replay().missed).toEqual([]);
  });

  it("times out at nearS and keeps going to the far board when it's on", () => {
    const e = new PurnaEngine({ far: true, nearS: 90, farS: 60 });
    e.start(0);
    e.tick(89.9, 0);
    expect(e.phase).toBe("near");
    expect(e.tick(90, 0).phaseChanged).toBe(true);
    expect(e.phase).toBe("far");
    expect(e.items("far").length).toBe(16);
    const fw = whole(e.items("far"))[0];
    expect(e.pinch(91, fw.id, 0)).toBe("lit");
    e.tick(150, 0);
    expect(e.phase).toBe("replay");
    const r = e.report(ISO, "s_b");
    expect(r.near.endedBy).toBe("timeout");
    expect(r.far!.endedBy).toBe("timeout");
    expect(r.far!.leftHits + r.far!.rightHits).toBe(1);
    expect(r.summary).toContain("far board");
  });

  it("finish() ends the task early; pinches outside tasks are ignored", () => {
    const e = new PurnaEngine();
    expect(e.pinch(0, 0, 0)).toBe("ignored");
    expect(e.finish(0).phaseChanged).toBe(false);
    e.start(0);
    expect(e.pinch(1, 9999, 0)).toBe("ignored");
    e.finish(5);
    expect(e.phase).toBe("replay");
    expect(e.report(ISO, "s_c").near.endedBy).toBe("finish");
    expect(e.pinch(6, 0, 0)).toBe("ignored");
    expect(e.tick(7, 0).phaseChanged).toBe(false);
    expect(e.start(8).phaseChanged).toBe(false);
  });

  it("pinch results: lit, chipped, revisit", () => {
    const e = new PurnaEngine();
    e.start(0);
    const w = whole(e.items("near"))[0];
    const c = e.items("near").find((i) => i.kind === "chipped")!;
    expect(e.pinch(1, w.id, 0)).toBe("lit");
    expect(e.pinch(2, w.id, 0)).toBe("revisit");
    expect(e.pinch(3, c.id, 0)).toBe("chipped");
    expect(e.pinch(4, c.id, 0)).toBe("revisit");
    expect(e.litIds("near")).toEqual([w.id]);
    const r = e.report(ISO, "s_d");
    expect(r.near.events.map((x) => x.r)).toEqual(["lit", "revisit", "chipped", "revisit"]);
    expect(r.near.revisits).toBe(1);                                 // only the found one: a broken one that's pressed again never lit
  });

  it("takes the same one pressed again at once for one press: a hand that shakes, a double click on everything", () => {
    const e = new PurnaEngine();
    e.start(0);
    const [w, w2] = whole(e.items("near")), c = e.items("near").find((i) => i.kind === "chipped")!;
    for (const [t, id] of [[1, w.id], [1.3, w.id], [2, w2.id], [2.5, w2.id], [3, c.id], [3.2, c.id], [3.7, c.id], [4.2, c.id]]) e.pinch(t, id, 0);
    const n = e.report(ISO, "s_d").near;
    expect(n.events.map((x) => x.r)).toEqual(["lit", "lit", "chipped"]);
    expect([n.revisits, brokenAgain(n)]).toEqual([0, 0]);
    expect(e.pinch(9, w.id, 0)).toBe("revisit");                     // and now they've gone back to it
  });

  it("hints fire through tick and reach the report", () => {
    const e = new PurnaEngine({ hintDelayS: 1 });
    e.start(0);
    const cues: string[] = [];
    for (let t = 0; t <= 3; t += 0.05) {
      const f = e.tick(t, 0);
      if (f.cue !== "none") cues.push(f.cue);
    }
    expect(cues).toEqual(["hint1", "hint2"]);
    // light every left whole diya: no more hints even though the right is dark
    for (const it of whole(e.items("near"), "L")) e.pinch(3.1, it.id, 20);
    for (let t = 3.1; t <= 10; t += 0.05) expect(e.tick(t, 0).cue).toBe("none");
    e.finish(10);
    const r = e.report(ISO, "s_e");
    expect(r.cues.hint1).toBe(1);
    expect(r.cues.hint2).toBe(1);
    expect(r.summary).toContain("2 hints.");
  });

  it("records yaw at most 10 times a second and reports head turns", () => {
    const e = new PurnaEngine();
    e.start(0);
    for (let t = 0; t < 2; t += 1 / 60) e.tick(t, t < 1 ? 25 * t : -10);
    e.finish(2);
    const r = e.report(ISO, "s_f");
    expect(r.head.maxLeftDeg).toBeGreaterThan(20);
    expect(r.head.maxRightDeg).toBe(10);
    expect(r.head.pctTimeLeft).toBeGreaterThan(0.3);
    expect(r.head.pctTimeLeft).toBeLessThan(0.5);
  });

  it("the replay lists lit order and missed whole diyas", () => {
    const e = new PurnaEngine();
    e.start(0);
    const ws = whole(e.items("near"));
    e.pinch(1, ws[3].id, 0);
    e.pinch(2, ws[1].id, 0);
    e.finish(3);
    const rp = e.replay();
    expect(rp.order).toEqual([ws[3].id, ws[1].id]);
    expect(rp.missed.length).toBe(ws.length - 2);
  });
});

describe("a round nobody came back to", () => {
  const twoHours = 7300;
  it("never lasts longer than its own limit, however late the next frame is", () => {
    const e = new PurnaEngine({ preset: "easy" }), w = whole(e.items("near"));
    e.start(10);
    e.tick(11, 0);
    e.pinch(11, w[0].id, 0);
    e.tick(15, 0);
    // A press before the next frame has come is too late as well: the time was up long ago.
    expect(e.pinch(15 + twoHours, w[1].id, 0)).toBe("ignored");
    e.tick(15 + twoHours, 0);
    expect(e.phase).toBe("replay");
    const r = e.report(ISO, "s_late");
    expect([r.near.endedBy, r.durationS, r.near.leftHits + r.near.rightHits]).toEqual(["timeout", 90, 1]);
  });
  it("counts the same when the last one was found just before, or when they press Finish on coming back", () => {
    const all = new PurnaEngine({ preset: "easy" }), w = whole(all.items("near"));
    all.start(0);
    w.forEach((it, i) => all.pinch(i + 1, it.id, 0));
    all.tick(twoHours, 0);
    const some = new PurnaEngine({ check: "A" });
    some.start(0);
    some.finish(twoHours);
    expect([all.report(ISO, "s_all").near.endedBy, all.report(ISO, "s_all").durationS]).toEqual(["complete", 90]);
    expect([some.report(ISO, "s_some").near.endedBy, some.report(ISO, "s_some").durationS]).toEqual(["finish", 300]);
  });
  it("gives the table its whole time when it was a warm-up that was left", () => {
    const e = new PurnaEngine({ bisect: true, preset: "easy" });
    e.start(0);
    e.tick(1, 0);
    e.tick(twoHours, 0);
    expect(e.phase).toBe("near");
    e.tick(twoHours + 89, 0);
    expect(e.phase).toBe("near");
    e.tick(twoHours + 90, 0);
    expect(e.phase).toBe("replay");
    expect(e.report(ISO, "s_warm").durationS).toBe(40 + 90);
  });
});

describe("session JSON", () => {
  it("matches the purna.session.v1 shape and stays small", () => {
    const e = new PurnaEngine({ preset: "hard", far: true, drift: true, seed: 9 });
    e.start(0);
    let t = 0;
    while (e.phase !== "replay") {
      t += 0.5;
      const f = e.tick(t, Math.sin(t) * 30);
      if (e.phase === "near" || e.phase === "far") {
        for (const it of e.items(e.phase)) if (Math.floor(t * 2) % 7 === it.id % 7) e.pinch(t, it.id, 0);
      }
      if (f.phase === "drift" && f.drift && f.drift.length > 0) e.pinch(t, f.drift[0].id, 0);
    }
    const r = e.report(ISO, makeSessionId(Date.UTC(2026, 11, 3), 0.5));
    expect(r.schema).toBe(SESSION_SCHEMA);
    expect(r.sessionId).toMatch(/^s_[0-9a-z]+_[0-9a-z]+$/);
    expect(Object.keys(r).sort()).toEqual(
      ["schema", "sessionId", "lensVersion", "startedAt", "durationS", "settings", "near", "far", "drift", "head", "cues", "summary"].sort(),
    );
    expect(Object.keys(r.near).sort()).toEqual(
      [
        "endedBy", "items", "events", "leftHits", "leftTotal", "rightHits", "rightTotal", "fpChipLeft", "fpChipRight",
        "revisits", "egoAsym", "alloAsym", "coc", "bestR", "crossings", "meanStepCm", "timeByColumnS", "possibleSlips", "cuedFinds",
      ].sort(),
    );
    expect(r.settings).toEqual({ preset: "hard", hintDelayS: 6, beamStart: 3, drift: true, far: true, seed: 9, side: "L", theme: "lamps", bisect: false, large: false, input: "pinch", cueMode: "both", adaptiveDelay: false, bellVolume: "normal", alertTone: false, hand: "either", feedback: "replay" });
    const line = logLine(r);
    expect(line.startsWith(LOG_PREFIX)).toBe(true);
    expect(line.length).toBeLessThan(64 * 1024);
    expect(parseLogLine(line)).toEqual(r);
    expect(parseLogLine(JSON.stringify(r))).toEqual(r);
    expect(parseLogLine("garbage")).toBeNull();
    expect(parseLogLine('{"schema":"other"}')).toBeNull();
  });

  it("settings are validated and clamped", () => {
    const e = new PurnaEngine({ hintDelayS: 0, beamStart: 9, preset: "nope" as never, nearS: NaN });
    expect(e.settings.hintDelayS).toBe(0.5);
    expect(e.settings.beamStart).toBe(3);
    expect(e.settings.preset).toBe("standard");
    expect(e.settings.nearS).toBe(90);
  });
});

describe("found before the first hint (a clinician's suggestion: does the person start exploring the neglected side on their own?)", () => {
  it("records when the first hint came on the table, and counts the left finds before it", () => {
    const e = new PurnaEngine({ seed: 4127, hintDelayS: 6 });
    e.start(0);
    const left = whole(e.items("near"), "L"), right = whole(e.items("near"), "R");
    let t = 0;
    // two left lamps and every right lamp found quickly, then stuck with left lamps waiting
    for (const it of [left[0], left[1], ...right]) { t += 1; e.tick(t, 0); e.pinch(t, it.id, 0); }
    let hintAt = -1;
    for (let x = t; x < t + 10; x = Math.round((x + 0.1) * 10) / 10) if (e.tick(x, 0).cue === "hint1") { hintAt = x; break; }
    expect(hintAt).toBeGreaterThan(t);
    e.pinch(hintAt + 1, left[2].id, 20);   // found only after the hint
    e.finish(hintAt + 2);
    const r = e.report(ISO, "s_hint");
    expect(r.cues.firstHintS).toBeCloseTo(hintAt, 1);
    expect(foundBeforeHint(r)).toEqual({ found: 2, total: 6, side: "L" });
  });

  it("a lamp lit just as the bell rings is found after it, whatever the hint's time is rounded to", () => {
    for (const late of [0.001, 0.02, 0.04]) for (const at of [6.06, 6.04, 6.099]) {
      const e = new PurnaEngine({ seed: 4127, hintDelayS: 6 });
      e.start(0);
      const left = whole(e.items("near"), "L");
      expect(e.tick(at, 0).cue).toBe("hint1");
      e.pinch(at + late, left[0].id, 20);
      e.finish(at + 1);
      const r = e.report(ISO, "s_same_moment"), b = foundBeforeHint(r)!, a = findsAfterHint(r)!;
      expect([b.found, a.left]).toEqual([0, 1]);
    }
    // And one lit just before it isn't.
    const e = new PurnaEngine({ seed: 4127, hintDelayS: 6 });
    e.start(0);
    const left = whole(e.items("near"), "L");
    e.pinch(5.99, left[0].id, 20);
    expect(e.tick(12.01, 0).cue).toBe("hint1");
    e.finish(13);
    expect(foundBeforeHint(e.report(ISO, "s_just_before"))!.found).toBe(1);
  });

  it("with no hint at all, every find on that side counts, and the field is null", () => {
    const e = new PurnaEngine({ seed: 4127 });
    e.start(0);
    let t = 0;
    for (const it of whole(e.items("near"))) { t += 1; e.tick(t, 0); e.pinch(t, it.id, 0); }
    e.tick(t + 0.02, 0);
    const r = e.report(ISO, "s_nohint");
    expect(r.cues.firstHintS).toBeNull();
    expect(foundBeforeHint(r)).toEqual({ found: 6, total: 6, side: "L" });
  });

  it("follows the chosen side, and is unknown for older sessions that had a hint but didn't record when", () => {
    const e = new PurnaEngine({ seed: 4127, side: "R" });
    e.start(0);
    const r = e.report(ISO, "s_right");
    expect(foundBeforeHint(r)).toEqual({ found: 0, total: 6, side: "R" });
    const old = { ...r, cues: { hint1: 2, hint2: 0, beamEnd: 1 } };
    expect(foundBeforeHint(old)).toBeNull();
    const oldNoHint = { ...r, cues: { hint1: 0, hint2: 0, beamEnd: 1 } };
    expect(foundBeforeHint(oldNoHint)?.total).toBe(6);
  });
});

describe("finds after a hint, kept apart from finds on the person's own (a researcher's suggestion)", () => {
  it("marks a find that came after a hint, counts them by side, and keeps unhinted finds unmarked", () => {
    const e = new PurnaEngine({ seed: 4127, hintDelayS: 6 });
    e.start(0);
    const left = whole(e.items("near"), "L"), right = whole(e.items("near"), "R");
    let t = 0;
    for (const it of [left[0], ...right]) { t += 1; e.tick(t, 0); e.pinch(t, it.id, 0); }
    let hintAt = -1;
    for (let x = t; x < t + 10; x = Math.round((x + 0.1) * 10) / 10) if (e.tick(x, 0).cue === "hint1") { hintAt = x; break; }
    expect(hintAt).toBeGreaterThan(t);
    e.pinch(hintAt + 1, left[1].id, 20);   // after the hint
    e.tick(hintAt + 1.5, 0);
    e.pinch(hintAt + 2, left[2].id, 20);   // a new spell began at the last find: on their own again
    e.finish(hintAt + 3);
    const r = e.report(ISO, "s_cued");
    const lit = r.near.events.filter((ev) => ev.r === "lit");
    expect(lit.filter((ev) => ev.cued === true).map((ev) => ev.id)).toEqual([left[1].id]);
    expect(r.near.cuedFinds).toEqual({ left: 1, right: 0 });
    expect(findsAfterHint(r)).toEqual({ left: 1, leftHits: 3, right: 0, rightHits: right.length });
  });

  it("is unknown for older sessions", () => {
    const e = new PurnaEngine({ seed: 4127 });
    e.start(0);
    e.finish(1);
    const r = e.report(ISO, "s_old");
    delete r.near.cuedFinds;
    expect(findsAfterHint(r)).toBeNull();
  });
});

describe("centre tone (alerting with no direction)", () => {
  it("is off by default, and when on makes every second Hint 1 a centre tone with no beam", () => {
    const off = new PurnaEngine({ seed: 4127, hintDelayS: 2 });
    expect(off.settings.alertTone).toBe(false);
    const e = new PurnaEngine({ seed: 4127, hintDelayS: 2, alertTone: true });
    e.start(0);
    const left = whole(e.items("near"), "L");
    const centre: boolean[] = [];
    let t = 0;
    for (let k = 0; k < 4; k++) {
      for (let x = t; x < t + 5; x = Math.round((x + 0.1) * 10) / 10) {
        const f = e.tick(x, 0);
        if (f.cue === "hint1") { centre.push(f.cueCentre === true); if (f.cueCentre) expect(f.cueLight).toBe(false); t = x; break; }
      }
      t += 0.5;
      e.pinch(t, left[k].id, 0);   // ends the spell
    }
    expect(centre).toEqual([false, true, false, true]);
    e.finish(t + 1);
    const r = e.report(ISO, "s_tone");
    expect(r.settings.alertTone).toBe(true);
    expect(r.cues.centreTones).toBe(2);
  });

  it("stays off when hints are the beam alone", () => {
    const e = new PurnaEngine({ seed: 4127, hintDelayS: 2, alertTone: true, cueMode: "light" });
    e.start(0);
    let sawCentre = false;
    for (let x = 0; x < 10; x = Math.round((x + 0.1) * 10) / 10) if (e.tick(x, 0).cueCentre) sawCentre = true;
    expect(sawCentre).toBe(false);
  });
});
