// When look and hold comes by itself, and when it goes. It's the way in for whoever has no other, and nobody else's.
import { describe, expect, it } from "vitest";
import { Looking, type Moment, type Why } from "@/lib/xr-looking";

const HANDS = { any: true, eyes: false, head: false }, NOTHING = { any: false, eyes: false, head: false }, EYES = { any: false, eyes: true, head: false }, CARDBOARD = { any: false, eyes: false, head: true };
const PLACE: Pick<Moment, "screen" | "since" | "own" | "buttons"> = { screen: "place", since: 0, own: true, buttons: false };
/** Lets time pass from one second to another, a frame at a time, and says when it changed and to what. */
function pass(l: Looking, from: number, to: number, m: Moment): [number, Why][] {
  const out: [number, Why][] = [];
  for (let i = Math.round(from * 20); i <= to * 20; i++) if (l.due(i / 20, m)) out.push([Math.floor(i / 20), l.why]);
  return out;
}

describe("look and hold", () => {
  it("comes after four seconds where the headset sees no hand, and says so until it sees one", () => {
    const l = new Looking(false);
    expect(pass(l, 0, 30, { ...PLACE, ...NOTHING })).toEqual([[4, "unseen"]]);
    expect([l.on, l.told]).toEqual([true, true]);
    expect(pass(l, 30, 32, { ...PLACE, ...HANDS })).toEqual([[30, "seen"]]);
    expect([l.on, l.told]).toEqual([true, false]);                                            // it still works, but the words are about the hand now
    expect(pass(l, 32, 60, { ...PLACE, ...HANDS })).toEqual([[40, "slow"]]);
  });

  it("comes after ten seconds to someone whose hands are there and who hasn't pressed, or whose eyes are followed", () => {
    for (const has of [HANDS, EYES]) expect(pass(new Looking(false), 0, 30, { ...PLACE, ...has })).toEqual([[10, "slow"]]);
  });

  it("is all there is from the start in a cardboard viewer, and stays whatever is pressed", () => {
    const l = new Looking(false), choose: Moment = { screen: "choose", since: 0, own: false, buttons: true, ...CARDBOARD };
    expect(pass(l, 0, 1, choose)).toEqual([[0, "only"]]);
    expect(l.touched(2)).toBe(false);
    expect(l.on).toBe(true);
  });

  it("also where the first thing in the evening room is the lesson, and there's nothing on the shelf to look at yet", () => {
    const lesson: Omit<Moment, "any" | "eyes" | "head"> = { screen: "learn", since: 0, own: false, buttons: false };
    expect(pass(new Looking(false), 0, 1, { ...lesson, ...CARDBOARD })).toEqual([[0, "only"]]);
    expect(pass(new Looking(false), 0, 5, { ...lesson, ...NOTHING })).toEqual([[4, "unseen"]]);
    expect(pass(new Looking(false), 0, 12, { ...lesson, ...HANDS })).toEqual([[10, "slow"]]);
  });

  it("stays for whoever chose it in the settings", () => {
    const l = new Looking(true);
    expect(l.touched(3)).toBe(false);
    expect(pass(l, 3, 60, { ...PLACE, ...HANDS })).toEqual([]);
    expect(l.why).toBe("chosen");
  });

  it("stops the moment a hand presses something, and never comes to someone who presses", () => {
    const l = new Looking(false);
    pass(l, 0, 5, { ...PLACE, ...NOTHING });
    l.used();                                                                                 // held still: the table set itself
    expect(l.touched(9)).toBe(true);                                                          // then a hand came up and pinched Start
    expect(l.on).toBe(false);
    // In the round they pinch a lamp now and then, and look at the broken ones for as long as they like.
    l.touched(14);
    expect(pass(l, 14, 90, { screen: "round", since: 10, own: true, buttons: false, ...HANDS })).toEqual([]);
    const never = new Looking(false);
    never.touched(2);
    for (const screen of ["choose", "round", "feel", "flower"] as const) expect(pass(never, 3, 60, { screen, since: 3, own: true, buttons: screen !== "round", ...HANDS }), screen).toEqual([]);
  });

  it("comes back to someone it has helped, when the press was only a slip", () => {
    const l = new Looking(false);
    pass(l, 0, 5, { ...PLACE, ...NOTHING });
    l.used();
    l.touched(8);
    expect(pass(l, 8, 30, { screen: "choose", since: 6, own: true, buttons: true, ...HANDS })).toEqual([[18, "slow"]]);
    l.used();
    l.touched(31);                                                                            // Start, with a hand that then can't do it again
    expect(pass(l, 32, 80, { screen: "round", since: 32, own: true, buttons: false, ...HANDS })).toEqual([[52, "slow"]]);
  });

  it("comes in the lesson to anyone the whole one stays dark for, sooner if it has helped before", () => {
    const learn: Moment = { screen: "learn", since: 0, own: true, buttons: false, ...HANDS };
    expect(pass(new Looking(false), 0, 40, learn)).toEqual([[20, "slow"]]);
    const l = new Looking(false);
    pass(l, 0, 5, { ...PLACE, ...NOTHING });
    l.used();
    l.touched(6);
    expect(pass(l, 7, 40, { ...learn, since: 7 })).toEqual([[17, "slow"]]);
    const can = new Looking(false);
    can.touched(3);                                                                           // the broken one, say: the pinch works
    expect(pass(can, 3, 60, learn)).toEqual([]);
  });

  it("isn't offered in the first round to someone who hasn't needed it", () => {
    expect(pass(new Looking(false), 0, 120, { screen: "round", since: 0, own: false, buttons: false, ...HANDS })).toEqual([]);
  });

  it("takes a hand's place in a round when the headset can't see one, and goes once a hand presses", () => {
    const l = new Looking(false), gone = { ...HANDS, any: false };
    l.unseen(20);
    expect([l.on, l.told, l.why]).toEqual([true, true, "unseen"]);
    expect(pass(l, 20, 60, { screen: "round", since: 0, own: true, buttons: false, ...gone })).toEqual([]);
    // The hand is there again: the words go back to pinching, and looking stays until that hand has pressed something.
    expect(pass(l, 61, 70, { screen: "round", since: 0, own: true, buttons: false, ...HANDS })).toEqual([[61, "seen"]]);
    expect([l.on, l.told]).toEqual([true, false]);
    expect(l.touched(72)).toBe(true);
    expect(l.on).toBe(false);
    const mine = new Looking(true);
    mine.unseen(20);
    expect(mine.why, "somebody who chose it keeps it").toBe("chosen");
  });

  it("comes to a hand that keeps pressing on nothing, and not to one that misses now and then", () => {
    const l = new Looking(false);
    for (const t of [5, 9, 13]) expect(l.missed(t)).toBe(false);
    expect(l.missed(17)).toBe(true);
    expect([l.why, l.told]).toEqual(["slow", true]);
    expect(l.missed(18), "it's there already").toBe(false);
    const now = new Looking(false);
    for (const t of [0, 10, 20, 30, 40, 50]) expect(now.missed(t)).toBe(false);
    for (const t of [60, 61, 62]) now.missed(t);
    now.touched(63);                                   // that one lit a lamp
    expect(now.missed(64)).toBe(false);
  });
});
