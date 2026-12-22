// What can stand on the table, in words. The task and every measure are the same for each; only the look and the words change.
// Clay lamps come first and are there until somebody chooses something else.

import { Side, Theme } from "./Core/PurnaTypes";

export interface ThingWords {
  /** Its name, under the title while choosing. */
  name: string;
  /** The first-time lesson, under the whole one and under the broken one. */
  whole: string;
  broken: string;
  /** For the captions in the demo. */
  many: string;
}
export const THINGS: { [t in Theme]: ThingWords } = {
  lamps: { name: "Clay lamps", whole: "Find the\nwhole ones.", broken: "Leave the\nbroken ones.", many: "Clay lamps" },
  flowers: { name: "Daisies", whole: "Find the\nwhole ones.", broken: "Leave the ones with\npetals missing.", many: "Daisies" },
  cups: { name: "Teacups", whole: "Find the\nwhole ones.", broken: "Leave the\nbroken ones.", many: "Teacups" },
  apples: { name: "Apples", whole: "Find the\nwhole ones.", broken: "Leave the\nbitten ones.", many: "Apples" },
  biscuits: { name: "Biscuits", whole: "Find the\nwhole ones.", broken: "Leave the\nbitten ones.", many: "Biscuits" },
};

const way = (s: Side) => (s === "R" ? "right" : "left");
/** Everything the glasses say. Few words, big: one title, one line and three buttons at most. */
export const SAY = {
  purna: "Purna",
  tagline: "Practice for the side they miss.",
  place: "Where’s your table?",
  placeHow: "Look at it, then pinch.",
  placeHold: "Or look at it and hold still.",
  placeLook: "Look at it and hold still.",
  choose: "What’s on the table today?",
  start: "Start",
  side: (s: Side) => (s === "R" ? "Right side" : "Left side"),
  sideHow: "The side they miss",
  move: "Move the table",
  therapist: "Your therapist chose this round.",
  gotIt: "Got it",
  bell: (s: Side) => "A bell rings from the " + way(s) + ".",
  bellAhead: "A bell rings from straight ahead.",
  light: (s: Side) => "Light comes from the " + way(s) + ".",
  finish: "Finish",
  paused: "Paused",
  pausedLine: "Take your time.",
  on: "Carry on",
  replay: "Where you looked",
  feel: "How did that feel?",
  good: "Good",
  tired: "Tired",
  dizzy: "Dizzy",
  rest: "Take them off and sit back. Rest first.",
  restLine: "If it’s sudden, or comes with a stroke sign, call your emergency number.",
  left: "Left",
  right: "Right",
  of: (a: number, b: number) => a + " of " + b,
  again: "Another round",
  send: "Send to family",
  done: "Done",
  sending: "Sending…",
  sent: "Sent to your family.",
  code: (host: string) => "Your family enters this code at\n" + host,
  failed: "That didn’t send. It’s kept in the Logger.",
  bye: "Take them off when you’re ready.",
  back: "Start again",
  break: "You’ve practised for ten minutes. A short rest helps.",
};
