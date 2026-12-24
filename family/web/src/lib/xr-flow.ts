// The way through a sitting in the headset, from one screen to the next, with nothing drawn and nothing timed here:
//   place -> choose -> (the first time with a thing: learn) -> round -> feel -> flower -> another round, or done
// Somebody who has never played goes from the table straight to trying it, and is asked what's on the table after their first round.
// Opening the headset's menu during a round pauses it. Feeling dizzy ends the sitting. Their own table can be set down again
// before a round and from its pause, and then it goes on from there. Whoever changes their mind before the first round can stop
// there as well: Finish leads out from the moment the table is set.
// And through a test of the headset itself, which tries one part of Purna after another:
//   place -> see -> reach -> stand -> hear -> well -> done

export type Screen = "place" | "choose" | "learn" | "round" | "paused" | "feel" | "dizzy" | "flower" | "done" | Trying;
/** The screens of a test of the headset: can you read this, light three lamps, do they stand on the table, which side was
 *  the bell, and how do you feel. */
export type Trying = "see" | "reach" | "stand" | "hear" | "well";

/** What moves a sitting on: a press, or something that happened. `over`: the round ended by itself. `menu`: the headset's
 *  own menu came up. */
export type Step = "set" | "start" | "ok" | "finish" | "over" | "menu" | "on" | "fine" | "tired" | "dizzy" | "again" | "done" | "yes" | "no" | "skip" | "move";

export interface Sitting {
  /** The rule (whole or broken) hasn't been shown for what's on the table. */
  learn: boolean;
  /** The round just played was a check, or one their therapist chose, so nobody has picked what's on the table yet. */
  theirs: boolean;
  /** Nobody has played here yet, or chosen anything in this sitting: every question before the first lamp is one too many. */
  first?: boolean;
  /** It's the headset that's being tested, and nobody is practising. */
  trying?: boolean;
  /** A round is waiting, paused, while its table is set down again. */
  mid?: boolean;
}

/** The screen after `now`, or the same one when a step means nothing there. */
export function after(now: Screen, step: Step, is: Sitting): Screen {
  const begin: Screen = is.learn ? "learn" : "round";
  const ways: Record<Screen, Partial<Record<Step, Screen>>> = {
    place: { set: is.trying ? "see" : is.mid ? "paused" : is.first ? "learn" : "choose", finish: is.mid ? "feel" : undefined },
    choose: { start: begin, move: "place", finish: "done" },
    learn: { ok: "round", finish: "done", move: "place" },
    round: { finish: "feel", over: "feel", menu: "paused" },
    paused: { on: "round", finish: "feel", move: "place" },
    feel: { fine: "flower", tired: "flower", dizzy: "dizzy" },
    dizzy: { over: "done" },
    flower: { again: is.theirs || is.first ? "choose" : begin, done: "done" },
    done: {},
    see: { yes: "reach", no: "reach" },
    reach: { over: "stand", skip: "stand" },
    stand: { yes: "hear", no: "hear" },
    hear: { over: "well" },
    well: { fine: "done", tired: "done", dizzy: "dizzy" },
  };
  return ways[now][step] ?? now;
}
