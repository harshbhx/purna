// The words of watching along, in the language of whoever reads them: the card with the letters on the page that plays, what a
// headset says about it, and the page that watches (/along). The buttons there are the round's own (PlayText): Pause, Carry on, Finish.
import type { Side } from "../../../../Assets/Scripts/Core/PurnaTypes";
import type { Ask, Now } from "./along";
import type { LineIs } from "./along-watch";
import { along as en } from "./words/en";
import { everywhere } from "./words/everywhere";

export interface AlongText {
  /** On the page that plays: the button, and the card with the letters. `host`: the address without https://. */
  open: string; h: string; lede: (host: string) => string; making: string; failed: string; retry: string; over: string;
  /** The letters one by one, for a screen reader. */
  letters: (spelled: string) => string;
  scan: string; copy: string; copied: string; stop: string;
  /** What whoever has the letters can see and do. */
  plain: string;
  watching: (n: number) => string;
  /** The same as a sign that stays in view for as long as somebody does. */
  sign: (n: number) => string;
  /** Said to whoever plays when a watcher pressed something. */
  did: Record<Ask, string>;

  /** On the page that watches: before there are letters. */
  enterH: string; enterB: string; field: string; watch: string;
  /** Too few of them: whoever read them out may have missed the ones on one side. */
  short: string;
  /** Watching isn't being there: nobody can be caught from another town. */
  beside: string;
  /** Where the line stands, when it isn't simply open. */
  is: Record<Exclude<LineIs, "live">, string>; another: string;
  now: Record<Now, string>; readyB: string;
  found: (n: number, of: number) => string;
  /** Which end of the table hasn't been in front of them yet. */
  unlooked: { left: string; right: string; both: string; none: string };
  bell: (s: Side | "C") => string; light: (s: Side) => string; broken: string;
  /** What bright and dark mean on the picture, and a dashed ring. */
  bright: string; dark: string; ring: string;
  /** In a check: there's no bell, and nobody should help. */
  check: string;
  /** Once the search is over: to look at them, because people don't always say when they feel unwell. */
  well: string;
}

export const ALONG = everywhere(en);
