// What every part of a sitting works with: the table and what lies on it, the shelf, the sheet of words, the sounds, and
// where the person's eyes are. The parts (placing, choosing, the lesson, a round, the flower) each own what they put there.
import type { Ask } from "@/lib/along";
import type { Vector3 } from "three";
import type { BellVolume, HandChoice, Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import type { SessionJson } from "@/lib/types";
import { sized, type Fit } from "@/lib/xr-view";
import type { Marks } from "./marks";
import type { Sheet } from "./sheet";
import type { Slabs } from "./slabs";
import type { Sound } from "./sound";
import type { Mood, Table } from "./table";

/** The settings the next round is played with. */
export interface XrSet {
  theme: Theme; side: Side; large: boolean; bellVolume: BellVolume;
  /** Look and hold, for anyone who can't pinch. */
  dwell: boolean;
  /** The hand they use: the other one does nothing in there, however much it moves. */
  hand: HandChoice;
  /** The rule hasn't been shown yet for what's on the table. */
  learn: boolean;
  /** Nobody has played here yet: after the table comes the lesson, and what's on the table is asked after the first round. */
  first?: boolean;
  /** Their therapist chose this round. */
  theirs: boolean;
  /** It's a check (Core/Check.ts): always lamps, the rule shown again, no hints, and it ends when they say so. */
  check: boolean;
  /** Read the words aloud. */
  aloud: boolean;
}

export interface XrWords {
  /** "Where's your table?", and how to say it's there: with a hand, a trigger, or by looking. `Raise`: while the headset sees no hand. */
  place: string; placeHow: string; placePull: string; placeOutline: string; placeOutlinePull: string; placeHold: string; placeRaise: string;
  /** They pressed before they looked at it; and the button that lets them set it down again. */ placeDown: string; move: string;
  /** On a phone that doesn't know where it is: how to help it, and the round on its screen instead. */ seek: string; seekB: string; flat: string;
  /** For somebody who leans back so far that they can't see it. */ below: string;
  /** The words that offer looking where the first thing to press is Start. */ startHold: string; startRaise: string;
  choose: string; theirs: string; /** Before a check: what it is, in place of "What's on the table today?", and its own word for Finish. */ check: { title: string; line: string; aloud: string[]; done: string }; start: string; miss: string; left: string; right: string; names: Record<Theme, string>;
  whole: string; broken: string; /** Under the two, until the whole one has been picked. */ tryIt: (by: By) => string; ok: string;
  find: Record<Theme, string>; how: (theme: Theme, by: By) => string;
  bell: (from: Side) => string; bellAhead: string; light: (from: Side) => string;
  paused: string; on: string; end: string; /** In the pause after there was nothing to see for a moment. */ dark: string;
  /** Said when a round's time is up, before anything is asked. */ ended: string;
  feel: string; good: string; tired: string; dizzy: string; stop: string; stopB: string; /** The whole advice, as on a screen: when to call for help. */ dizzyB: string; rise: string; riseB: string;
  /** The one plain sentence a round comes to, and a count: "2 of 6". */
  result: (s: SessionJson) => string; resultAloud: (s: SessionJson) => string[]; count: (found: number, of: number) => string;
  again: string; done: string; thanks: string; rest: string;
  /** In a round, when the headset hasn't seen a hand for a while. */ raise: string;
  /** While somebody watches along (lib/along-own.ts): how many, as a line and as a small sign, what one of them pressed, and the button that ends it. */
  along: { watching: (n: number) => string; sign: (n: number) => string; did: Record<Ask, string>; stop: string };
  /** A test of the headset itself (trial.ts). */
  test: XrTestWords;
}
/** What someone presses with, as far as the words go: a pinch (or a tap), a controller's trigger, or a look. */
export type By = "pinch" | "trigger" | "look";
export interface XrTestWords {
  see: string; seeB: string; yes: string; notWell: string; no: string; reach: string; reachB: string; skip: string;
  stand: string; hear: string; none: string; well: string; over: string;
}

export interface Stage {
  sheet: Sheet; table: Table; sound: Sound; slabs: Slabs;
  /** What lies on the table, in its own centimetres, drawn in the order it's taken: shadows and light first, words last. */
  flat: Marks;
  /** Words anywhere else in the room. */
  over: Marks;
  words: XrWords;
  /** Someone asked their device for less motion: things fade and nothing travels. */
  calm: boolean;
  /** Their own room, seen through the headset, and not the evening one. */
  own: boolean;
  /** Clear lenses that can only add light (Spectacles, Magic Leap, HoloLens): dark is see-through there, so nothing may
   *  need a shadow or a dark panel to be seen. */
  adds: boolean;
  /** A phone held up to the table: a narrow view, with the page's own words and buttons over it. */
  phone: boolean;
  /** How words and things are fitted into this headset's view: known from its first frame. */
  fit: Fit;
  /** Where the eyes are, in room centimetres. */
  eye: Vector3;
}

/** Something on the table that can be pointed at: a ball round it, in the table's centimetres. */
export type Touch = (id: string, x: number, y: number, z: number, r: number) => void;

/** 1 when the side they notice is the right, -1 when it's the left: what they need stands in the middle or over there. */
export const noticed = (side: Side): 1 | -1 => (side === "R" ? -1 : 1);

/** How much smaller and closer together things on the table stand that would reach so far out (cm), so that all of them are in
 *  view at once. A phone is held nearer than eyes would be, and its own words lie over the picture, so it never gets the full size. */
const PHONE = 0.6;
export const closeness = (s: Stage, half: number): number => sized(s.fit, half, s.phone ? PHONE : 1);

/** On clear lenses everything stands in plain daylight: what isn't light there isn't there at all. */
export const CLEAR: Omit<Mood, "pool"> = { day: 0.5, moon: 0, clear: 0.34 };

/** The light for what's on the table: lamps are for the evening, the rest are easier to see by day. */
export function moodFor(theme: Theme, { own, adds }: Pick<Stage, "own" | "adds">, large: boolean): Mood {
  if (adds) return { ...CLEAR, pool: [35, 22.5, 17, 0] };
  if (theme === "lamps") return own ? { day: 0.24, moon: 0.075, clear: large ? 0.85 : 0.42, pool: [35, 22.5, 17, 0.36] } : { day: 0, moon: 0.16, clear: large ? 0.85 : 0.42, pool: [35, 22.5, 17, 0] };
  return own ? { day: 0.42, moon: 0.02, clear: 0, pool: [35, 22.5, 17, 0.16] } : { day: 0, moon: 0.3, clear: large ? 1.1 : 0.72, pool: [35, 22.5, 17, 0] };
}
