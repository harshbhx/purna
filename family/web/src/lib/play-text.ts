// The words of a round (/play), in the visitor's language. Short on purpose: people who play may tire quickly, or find
// reading hard after a stroke. The settings are for therapists and stay in English, like the therapist's page.
import { PLAY_EN } from "./words/en";
import { everywhere } from "./words/everywhere";
import type { Item, Side, Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { SessionJson } from "./types";

export interface PlayText {
  /** The table, for a screen reader. */
  table: string; whole: string; done: string; broken: (s: Side) => string;
  /** What to look for, for each thing that can stand on the table. */
  h: Record<Theme, string>; lede: string; ledeOther: string;
  /** The dock that changes what's on the table, and the side the round is about: a question for anyone who's there, the
   *  person, whoever helps, or someone only trying it out. `sideB`: for whoever doesn't know. */
  onTable: string; sideH: string; sideB: string; left: string; right: string;
  /** Beside that question, when their rounds are for one side and more is missed on the other (missedOther in lib/change.ts): `s`, the one
   *  that's missed more. A side that's new can be a new stroke, so that's said every time. */
  sideOther: (s: "L" | "R") => string;
  start: string; starting: string; sound: (s: Side) => string; care: string; careLink: string; settings: string;
  /** Before a round the therapist chose, and the way back to the usual one. `eased`: they chose every round, and this one has been made
   *  easier because of how the last day felt. */
  chosen: (level: string, seconds: number) => string; eased: string; usual: string;
  ask: string; no: string; yes: string; skip: string;
  first: string; firstOther: string; lookL: string; lookR: string; pause: string; paused: string; pausedB: string; on: string;
  /** The rule again, on the pause: `h`, and then this, for lamps and for anything else. Never where to look: that's a hint. */
  leave: string; leaveOther: string; rest: string;
  /** Ending a round, from its pause: the word a headset has (lib/xr-text), for whoever watches along, and the one on this page. */
  end: string; finish: string;
  /** Said once when the time for a round is up, before anything is asked: it stops while they may still be looking. */
  ended: string;
  bell: (s: Side) => string; bellAhead: string; light: (s: Side) => string;
  /** Turning the view with the head, through the camera: the switch, what it does, and what's happening. `first`: the round's
   *  opening line when the head turns the view. */
  head: { turn: string; about: string; starting: string; finding: string; on: string; lost: string; dark: string; denied: string; asked: string; missing: string; busy: string; inside: string; failed: string; first: string; firstOther: string };
  /** The warm-up (lib/follow), where somebody has switched it on. `rule`: all there is to know. `go`: once, after the first one they
   *  touched, so that they follow it to the end. `off`: after it made them dizzy. Nothing here says which way things float. */
  follow: { table: string; first: string; rule: string; go: string; done: string; stop: string; off: string };
  feelH: string; fine: string; tired: string; dizzy: string; fineB: string; tiredB: string; dizzyB: string;
  see: string;
  result: (l: number, lt: number, r: number, rt: number) => string; all: string; none: string; simple: (n: number, all: boolean) => string;
  /** Something on one side and nothing at all on the other: what was found comes first. `s`: the side where `n` were. */
  oneSide: (s: Side, n: number) => string;
  /** Under the round's flower: what a petal is, and a dashed one. */
  petals: string; dashed: string;
  /** Reading aloud: the button that reads the page out, the same button while it's reading, and the switch for the whole round.
   *  Then two lines that are only ever heard: what one side came to, and a word of praise. */
  hear: string; hush: string; aloud: string; heard: (s: Side, n: number, of: number) => string; well: string;
  more: string; fewer: string;
  /** The search drawn on the table: its heading, and what the marks on it mean. */
  seeH: string; seeLine: string; seeMissed: string; replay: string; again: string; therapist: string; numbers: string; private: string;
  /** Sending the flower as a picture: the button, the line that goes with it, and what happened. */
  share: string; shareLine: (name: string | null) => string; shared: string;
  /** A check (Core/Check.ts): the same kind of table every time and no bell, to lay one beside the last. `beside`: for whoever
   *  is sitting with them. `before`: what the last one came to; `alone`: when there wasn't one. */
  check: { h: string; lede: string; beside: string; start: string; asked: string; usual: string; first: string; done: string; before: (day: string, l: number, lt: number, r: number, rt: number) => string; chance: string; alone: string };
  /** Keeping it. `saveRound`: when nothing was found, and there's no flower to speak of. `keep`: the button under the name. `save`: the
   *  same, beside another button, when a new page takes the place of one that doesn't open. */
  saveH: string; saveRound: string; saveB: string; saveName: string; keep: string; saveNameEx: string; save: string; saving: string; saveTo: (name: string) => string; saved: (name: string) => string; kept: (name: string) => string; open: string; saveFail: string;
  /** The page on this device didn't open: the server doesn't know its key. Then the same again, on the button. */
  shut: string; retry: string;
  /** The switch that keeps the page on this device, what that means (and in Safari, how long it keeps it), and what to say when this browser
   *  keeps nothing. */
  only: string; onlyB: string; onlySafari: string; onlyNo: string;
  /** What Save does, and on what condition, for as long as pressing it would send anything. `goesMore`: the link to the privacy page. */
  goes: string; goesMore: string;
  /** Rounds of this visit that nobody has saved: on the first screen, and over the card that saves them when the newest one has
   *  nothing to keep. */
  unsaved: (n: number) => string;
  /** After a round: how much there's been today beside what Purna suggests, or beside what their therapist does (`minutesSet`), what's said
   *  instead on a first day, and the way to stop, which asks when the next one is. `at`: before a choice of hours. */
  minutes: (n: number) => string; minutesSet: (n: number, minutes: number, days: number) => string; firstDay: string; enough: string; next: { h: string; at: string; other: string; /** On Android, where the times lead to Google Calendar's own form. */ google: string };
  /** Once a round is on somebody's page: the next ones of this sitting go there by themselves. */
  goAlong: string;
  /** Whose round it was, before it goes on somebody's page: the question, the answer that keeps it off, and what that comes to. */
  whose: (name: string) => string; trying: string; leftOut: (name: string) => string;
  /** Under what to do about feeling dizzy: takes that answer back. */
  slip: string;
}

/** Words, one sentence at a time. */
export const sentences = (words: string): string[] => (words.match(/[^.!?।]+[.!?।]*/g) ?? [words]).map((s) => s.trim());

/** When dizziness is a reason to call for help. The round says it with "stop for today" in front; whoever reads the page is told this alone. */
export const dizzyHelp = (t: PlayText): string => sentences(t.dizzyB).slice(1).join(" ");

/** One of the things on the table, for somebody who can't see it: whole, found, or broken on this side. */
export const nameOfItem = (t: PlayText, it: Item, lit: boolean): string => (it.kind === "whole" ? (lit ? t.done : t.whole) : t.broken(it.chip === "R" ? "R" : "L"));

/** The one plain sentence a round comes to. */
export function sentenceOf(t: PlayText, s: SessionJson): string {
  const n = s.near, found = n.leftHits + n.rightHits, whole = n.leftTotal + n.rightTotal;
  if (s.settings.feedback === "simple") return t.simple(found, found === whole);
  if (found === whole || !found) return found ? t.all : t.none;
  return n.leftHits && n.rightHits ? t.result(n.leftHits, n.leftTotal, n.rightHits, n.rightTotal) : t.oneSide(n.leftHits ? "L" : "R", found);
}

export const PLAY = everywhere(PLAY_EN);
