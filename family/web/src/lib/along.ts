// Watching a round along, from the chair beside them or from another town: what's said between the page that plays, the room
// both are in (family/src/room.ts) and the pages that watch. The Worker and the site both read it from here, so both check the
// same things the same way. Everything is a whole number or a word from a list. Nobody's name is in it, and nothing anyone typed.
import { THEMES, type Item, type Side, type Theme } from "../../../../Assets/Scripts/Core/PurnaTypes";

/** A room's letters, without I, L and O: they're read aloud and typed on a phone. 23 to the power of 6 is 148 million, and an
 *  address gets ten tries a minute, so guessing for as long as a room can last finds one given room 1 time in 123,000. */
export const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";
export const LENGTH = 6;
/** At most this many watch one sitting. */
export const WATCHERS = 5;
/** A room lasts this long at most, and this long after the page that made it is gone without a word (ms). */
export const ROOM_MS = 2 * 3600_000, LOST_MS = 2 * 60_000;
/** A line can go silent without anybody being told, for minutes: wifi out of reach, a phone in a lift. So while somebody watches,
 *  the page that plays says something at least every `BEAT_MS`, and whoever has heard nothing for `SILENT_MS` asks the room. It
 *  answers by itself, without waking up for it (room.ts). No answer in `ANSWER_MS`, and it's one's own line that's gone (ms). */
export const BEAT_MS = 5000, SILENT_MS = 12_000, ANSWER_MS = 4000;
export const PING = "ping", PONG = "pong";
/** What a page closes a line with that went silent, before it opens a new one. Never a goodbye: that would end the room. */
export const SILENT = 4000;
/** How much one message may hold (characters), and how many a second: from the page that plays, and from one that watches. */
export const OWN = { size: 4096, often: 30 }, WATCH = { size: 64, often: 4 };
/** Why the room closed a line. Browsers give a page these numbers, and nothing else about it. It says them out loud first
 *  (`Bye`), because a browser only tells its page that a line is closed once the other end has hung up too: up to five seconds. */
export const CLOSED = { bad: 4400, unknown: 4404, full: 4409, over: 4410, big: 4413, often: 4429 } as const;

/** What the person is doing: getting ready, learning the rule, searching, waiting in a pause, saying how it felt, looking at the
 *  flower, or sitting for two minutes after feeling dizzy. */
export type Now = "ready" | "learn" | "round" | "paused" | "feel" | "flower" | "rest";
const NOWS: readonly Now[] = ["ready", "learn", "round", "paused", "feel", "flower", "rest"];

/** The strips of the table (left first) that were in front of them for a moment, one bit each. */
export const STRIPS = 14;
/** As far to either side as they can look, in millimetres from the middle of the table. */
const WIDEST = 900;

/** Everything on the table and how far they've got: said when a round begins, and again whenever somebody joins. */
export interface TableSays {
  k: "table";
  on: "screen" | "headset"; theme: Theme; side: Side;
  /** A measuring round: always the same, without hints and without a pause. */
  check: boolean;
  /** How wide one thing is (mm), and each one: its number, millimetres to the right and toward them, and 0 for a whole one, 1
   *  or 2 for one that's broken on its left or its right. */
  size: number; items: [number, number, number, number][];
  lit: number[]; seen: number; look: number;
  /** Seconds of searching so far. */
  s: number; now: Now;
}
export type Said =
  | TableSays
  /** Where along the table they look now: millimetres to the right of its middle. */
  | { k: "look"; x: number }
  /** One was pressed: a whole one (it's lit now), or a broken one. */
  | { k: "find"; i: number; ok: boolean }
  | { k: "hint"; by: "bell" | "light"; from: Side | "C" }
  | { k: "seen"; m: number }
  | { k: "now"; now: Now; s: number };
/** What the room says itself, to those who watch: the page that plays has dropped off the line, or is back on it. */
export type RoomSays = { k: "away" } | { k: "back" };
/** And to the page that plays: how many watch now, and whether one of them has only just come and needs the whole table. */
export type Here = { k: "here"; n: number; fresh: boolean };
/** The last thing the room says to anybody whose line it closes. */
export interface Bye { k: "bye"; why: number }
/** All that somebody who watches can do. */
export type Ask = "pause" | "go" | "finish";
export interface Asks { k: "ask"; ask: Ask }
/** Whether somebody who watches may end it. Only from its pause, because a phone in the hand is pressed by accident, and never
 *  in a check, which measures and is theirs alone to finish. The room, the pages that play and the page that watches all ask here. */
export const mayFinish = (now: Now, check: boolean): boolean => now === "paused" && !check;

const whole = (v: unknown, lo: number, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;
const wholes = (v: unknown, most: number, lo: number, hi: number): v is number[] => Array.isArray(v) && v.length <= most && v.every((n) => whole(n, lo, hi));
const oneOf = <T extends string>(v: unknown, list: readonly T[]): v is T => typeof v === "string" && (list as readonly string[]).includes(v);
const parse = (text: unknown): Record<string, unknown> | null => {
  if (typeof text !== "string") return null;
  try { const v: unknown = JSON.parse(text); return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null; } catch { return null; }
};

/** What the page that plays said, made anew from its parts, or null when any part isn't what it should be. */
export function said(text: unknown): Said | null {
  const m = parse(text);
  if (!m) return null;
  switch (m.k) {
    case "look": return whole(m.x, -WIDEST, WIDEST) ? { k: "look", x: m.x } : null;
    case "find": return whole(m.i, 0, 999) && typeof m.ok === "boolean" ? { k: "find", i: m.i, ok: m.ok } : null;
    case "hint": return oneOf(m.by, ["bell", "light"]) && oneOf(m.from, ["L", "R", "C"]) ? { k: "hint", by: m.by, from: m.from } : null;
    case "seen": return whole(m.m, 0, 2 ** STRIPS - 1) ? { k: "seen", m: m.m } : null;
    case "now": return oneOf(m.now, NOWS) && whole(m.s, 0, 7200) ? { k: "now", now: m.now, s: m.s } : null;
    case "table": {
      const items = m.items;
      if (!Array.isArray(items) || items.length > 60 || !items.every((i) => wholes(i, 4, -500, 999) && i.length === 4 && whole(i[0], 0, 999) && whole(i[3], 0, 2))) return null;
      if (!oneOf(m.on, ["screen", "headset"]) || !oneOf(m.theme, THEMES) || !oneOf(m.side, ["L", "R"]) || typeof m.check !== "boolean" || !oneOf(m.now, NOWS)) return null;
      if (!whole(m.size, 10, 200) || !wholes(m.lit, 60, 0, 999) || !whole(m.seen, 0, 2 ** STRIPS - 1) || !whole(m.look, -WIDEST, WIDEST) || !whole(m.s, 0, 7200)) return null;
      return { k: "table", on: m.on, theme: m.theme, side: m.side, check: m.check, size: m.size, items: items.map((i) => [...i] as [number, number, number, number]), lit: [...m.lit], seen: m.seen, look: m.look, s: m.s, now: m.now };
    }
    default: return null;
  }
}
/** What somebody watching asked for, or null. */
export function asked(text: unknown): Asks | null {
  const m = parse(text);
  return m?.k === "ask" && oneOf(m.ask, ["pause", "go", "finish"]) ? { k: "ask", ask: m.ask } : null;
}
/** The first thing the page that plays says: the key it got when it made the room. */
export function keyOf(text: unknown): string | null {
  const m = parse(text);
  return m?.k === "key" && typeof m.key === "string" && /^[A-Za-z0-9_-]{43}$/.test(m.key) ? m.key : null;
}
/** What the room says on its own to somebody who watches. */
export function roomSaid(text: unknown): RoomSays | null {
  const m = parse(text);
  return m?.k === "away" || m?.k === "back" ? { k: m.k } : null;
}
/** Why the room is about to close this line, if that's what it said. */
export function byeOf(text: unknown): number | null {
  const m = parse(text);
  return m?.k === "bye" && typeof m.why === "number" && (Object.values(CLOSED) as number[]).includes(m.why) ? m.why : null;
}
export function hereOf(text: unknown): Here | null {
  const m = parse(text);
  return m?.k === "here" && whole(m.n, 0, WATCHERS) && typeof m.fresh === "boolean" ? { k: "here", n: m.n, fresh: m.fresh } : null;
}

/** The letters somebody typed or followed, however they wrote them ("kmp rtw", "KMP-RTW"), or null when it can't be a room. */
export function roomOf(input: string): string | null {
  const s = input.toUpperCase().replace(/[\s.\-–—_]/g, "");
  return s.length === LENGTH && [...s].every((c) => LETTERS.includes(c)) ? s : null;
}
/** As they're shown and read out: two threes. */
export const spaced = (room: string) => `${room.slice(0, 3)} ${room.slice(3)}`;

const mm = (cm: number) => Math.round(cm * 10);
/** One thing on the table as it's sent, and back again as the table is drawn from it. */
export const sent = (it: Item): [number, number, number, number] => [it.id, mm(it.x), mm(it.u), it.kind === "whole" ? 0 : it.chip === "L" ? 1 : 2];
export const thingsOf = (t: Pick<TableSays, "items" | "size">): Item[] => t.items.map(([id, x, u, c]) => ({
  id, space: "near", x: x / 10, u: u / 10, kind: c ? "chipped" : "whole", chip: c === 1 ? "L" : c === 2 ? "R" : null, side: x < 0 ? "L" : "R", sizeCm: t.size / 10,
}));
