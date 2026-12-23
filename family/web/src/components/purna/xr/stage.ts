// What every part of a sitting works with: the table and what lies on it, the shelf, the sheet of words, the sounds, and
// where the person's eyes are. The parts (placing, choosing, the lesson, a round, the flower) each own what they put there.
import type { Vector3 } from "three";
import type { BellVolume, Side, Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import type { SessionJson } from "@/lib/types";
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
  /** The rule hasn't been shown yet for what's on the table. */
  learn: boolean;
  /** Their therapist chose this round. */
  theirs: boolean;
  /** It's a check (Core/Check.ts): always lamps, the rule shown again, no hints, and it ends when they say so. */
  check: boolean;
  /** Read the words aloud. */
  aloud: boolean;
}

export interface XrWords {
  place: string; placeHow: string; placeOutline: string;
  choose: string; theirs: string; /** Before a check: what it is, in place of "What's on the table today?", and its own word for Finish. */ check: { title: string; line: string; aloud: string[]; done: string }; start: string; miss: string; left: string; right: string; names: Record<Theme, string>;
  whole: string; broken: string; ok: string;
  find: Record<Theme, string>; how: (theme: Theme) => string;
  bell: (from: Side) => string; bellAhead: string; light: (from: Side) => string;
  paused: string; on: string; end: string;
  feel: string; good: string; tired: string; dizzy: string; stop: string; stopB: string;
  /** The one plain sentence a round comes to, and a count: "2 of 6". */
  result: (s: SessionJson) => string; resultAloud: (s: SessionJson) => string[]; count: (found: number, of: number) => string;
  again: string; done: string; thanks: string; rest: string;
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
  /** A phone held up to the table: a narrow view, with the page's own words and buttons over it. */
  phone: boolean;
  /** Where the eyes are, in room centimetres. */
  eye: Vector3;
}

/** Something on the table that can be pointed at: a ball round it, in the table's centimetres. */
export type Touch = (id: string, x: number, y: number, z: number, r: number) => void;

/** 1 when the side they notice is the right, -1 when it's the left: what they need stands in the middle or over there. */
export const noticed = (side: Side): 1 | -1 => (side === "R" ? -1 : 1);

/** The light for what's on the table: lamps are for the evening, the rest are easier to see by day. */
export function moodFor(theme: Theme, own: boolean, large: boolean): Mood {
  if (theme === "lamps") return own ? { day: 0.24, moon: 0.075, clear: large ? 0.85 : 0.42, pool: [35, 22.5, 17, 0.36] } : { day: 0, moon: 0.16, clear: large ? 0.85 : 0.42, pool: [35, 22.5, 17, 0] };
  return own ? { day: 0.42, moon: 0.02, clear: 0, pool: [35, 22.5, 17, 0.16] } : { day: 0, moon: 0.3, clear: large ? 1.1 : 0.72, pool: [35, 22.5, 17, 0] };
}
