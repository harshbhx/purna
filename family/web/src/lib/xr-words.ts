// Every word a sitting in a headset can say, gathered from the pages' own: the same ones on /play, on /xr, and on /look, where
// people look through a pretend one.
import type { By, XrWords } from "@/components/purna/xr/stage";
import { ALONG } from "./along-text";
import { STRINGS } from "./i18n";
import type { Lang } from "./lang";
import { PLAY, sentenceOf, sentences } from "./play-text";
import { resultAloud } from "./spoken";
import { XR_TEST } from "./xr-test-text";
import { XR, type XrText } from "./xr-text";

/** Under "Find the whole lamps.": how, for lamps and for anything else. */
const HOW: Record<By, [(x: XrText) => string, (x: XrText) => string]> = { pinch: [(x) => x.pinch, (x) => x.pinchOther], trigger: [(x) => x.pull, (x) => x.pullOther], look: [(x) => x.hold, (x) => x.holdOther] };

/** What stands on the shelf after "Dizzy", one after the other: take it off, then the whole advice a sentence at a time, because all of
 *  it at once doesn't fit into the smaller views. */
export const afterDizzy = (w: Pick<XrWords, "stop" | "stopB" | "dizzyB">): { title?: string; line: string }[] => [{ title: w.stop, line: w.stopB }, ...sentences(w.dizzyB).map((line) => ({ line }))];
/** How long words stay up until they can have been read, by somebody who reads slowly too (seconds). */
export const readIn = (...words: (string | undefined)[]): number => 1.5 + 0.6 * words.filter(Boolean).join(" ").trim().split(/\s+/).length;

/** `names`: what lies on the table is called, in the site's own words. `held`: it's a phone or a tablet, where people tap. */
export function xrWords(lang: Lang, names: XrWords["names"], held = false): XrWords {
  const t = PLAY[lang], x = held ? { ...XR[lang], ...XR[lang].phone } : XR[lang];
  return {
    place: x.set, placeHow: x.setPinch, placePull: x.setPull, placeOutline: x.setOutline, placeOutlinePull: x.setOutlinePull, placeHold: x.setHold, placeRaise: x.setRaise, startHold: x.startHold, startRaise: x.startRaise, placeDown: held ? x.setPinch : x.setDown, move: x.move, below: x.below, seek: XR[lang].phone.seek, seekB: XR[lang].phone.seekB, flat: x.screen,
    choose: x.choose, theirs: x.theirs, start: x.go,
    check: { title: t.check.h, line: sentences(t.check.lede).slice(1).join(" "), aloud: [t.check.h, t.check.lede], done: t.check.done }, miss: x.miss, left: t.left, right: t.right, names,
    whole: x.whole, broken: x.broken, tryIt: (by) => ({ pinch: x.tryPinch, trigger: x.tryPull, look: x.tryHold })[by], ok: x.ok,
    find: t.h, how: (theme, by) => HOW[by][theme === "lamps" ? 0 : 1](x),
    bell: t.bell, bellAhead: t.bellAhead, light: t.light, paused: t.paused, on: t.on, end: x.end, dark: x.dark,
    ended: t.ended, feel: t.feelH, good: x.good, tired: t.tired, dizzy: t.dizzy, stop: x.stop, stopB: x.stopB, dizzyB: t.dizzyB, rise: x.rise, riseB: x.riseB,
    result: (s) => sentenceOf(t, s), resultAloud: (s) => resultAloud(t, s), count: STRINGS[lang].ofN, again: t.again, done: x.enough, thanks: x.thanks, rest: x.rest, raise: x.raise,
    along: ALONG[lang], test: XR_TEST[lang].words,
  };
}
