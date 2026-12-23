// The way through a sitting in the headset, from one screen to the next, with nothing drawn and nothing timed here:
//   place -> choose -> (the first time: learn) -> round -> feel -> flower -> another round, or done
// Opening the headset's menu during a round pauses it. Feeling dizzy ends the sitting.

export type Screen = "place" | "choose" | "learn" | "round" | "paused" | "feel" | "dizzy" | "flower" | "done";

/** What moves a sitting on: a press, or something that happened. `over`: the round ended by itself. `menu`: the headset's
 *  own menu came up. */
export type Step = "set" | "start" | "ok" | "finish" | "over" | "menu" | "on" | "fine" | "tired" | "dizzy" | "again" | "done";

export interface Sitting {
  /** The rule (whole or broken) hasn't been shown for what's on the table. */
  learn: boolean;
  /** The round just played was a check, or one their therapist chose, so nobody has picked what's on the table yet. */
  theirs: boolean;
}

/** The screen after `now`, or the same one when a step means nothing there. */
export function after(now: Screen, step: Step, is: Sitting): Screen {
  const begin: Screen = is.learn ? "learn" : "round";
  const ways: Record<Screen, Partial<Record<Step, Screen>>> = {
    place: { set: "choose" },
    choose: { start: begin },
    learn: { ok: "round" },
    round: { finish: "feel", over: "feel", menu: "paused" },
    paused: { on: "round", finish: "feel" },
    feel: { fine: "flower", tired: "flower", dizzy: "dizzy" },
    dizzy: { over: "done" },
    flower: { again: is.theirs ? "choose" : begin, done: "done" },
    done: {},
  };
  return ways[now][step] ?? now;
}
