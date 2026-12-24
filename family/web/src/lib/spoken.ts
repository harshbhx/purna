// Everything Purna says aloud. Each line has a recording in public/voice, made from this list by scripts/voice: when a word
// changes here or in lib/words, record it again (web-test/voice.test.ts says which ones are missing).
//
// What isn't here is as much a choice as what is. The words that come with a hint ("A bell rings from the left.") stay on
// the screen, because said out loud they'd be a stronger hint than the bell, and the record counts bells.
import { PRESETS, THEMES } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { ALONG } from "./along-text";
import type { Lang } from "./lang";
import { PLAY, type PlayText } from "./play-text";
import type { SessionJson } from "./types";
import { XR } from "./xr-text";

/** How many whole ones can stand on one side of the table, at any level. */
const SIDES = [...new Set(Object.values(PRESETS).map((p) => p.near / 2))].sort((a, b) => a - b);

/** What a round came to, as it's said aloud: one side, then the other. Where nothing was found comes last. */
export function resultAloud(t: PlayText, s: SessionJson): string[] {
  const n = s.near, found = n.leftHits + n.rightHits;
  if (found === n.leftTotal + n.rightTotal) return [t.all];
  if (!found) return [t.none];
  if (s.settings.feedback === "simple") return [t.well];
  const left = t.heard("L", n.leftHits, n.leftTotal), right = t.heard("R", n.rightHits, n.rightTotal);
  return n.leftHits ? [left, right] : [right, left];
}
/** How it felt: the question, then the three answers. */
export const feelAloud = (t: PlayText, good = t.fine): string[] => [t.feelH, good, t.tired, t.dizzy];

/** Every line that can be said in one language. */
export function spokenLines(lang: Lang): string[] {
  const t = PLAY[lang], x = XR[lang], { did } = ALONG[lang];
  const round = [
    ...THEMES.map((k) => t.h[k]), t.lede, t.ledeOther, t.ask, t.no, t.yes, t.first, t.firstOther, t.pausedB, t.leave, t.leaveOther, t.ended, t.rest,
    t.follow.first, t.follow.rule, t.follow.go, t.follow.done,
    t.head.finding, t.head.on, t.head.lost, t.head.first, t.head.firstOther, t.check.h, t.check.lede, t.check.first,
    ...feelAloud(t), t.tiredB, t.dizzyB, t.all, t.none, t.well, did.pause, did.finish,
    ...SIDES.flatMap((of) => Array.from({ length: of + 1 }, (_, n) => [t.heard("L", n, of), t.heard("R", n, of)]).flat()),
  ];
  const headset = [
    x.onTable, x.inRoom, x.light, x.lightOther, x.set, x.setPinch, x.setPull, x.setOutline, x.setOutlinePull, x.setHold, x.setRaise, x.startHold, x.startRaise, x.choose, x.theirs, x.whole, x.broken, x.tryPinch, x.tryPull, x.tryHold, x.phone.tryPinch,
    x.pinch, x.pinchOther, x.pull, x.pullOther, x.hold, x.holdOther,
    x.good, x.stop, x.stopB, x.rise, x.riseB, x.thanks, x.rest, x.raise, x.phone.setPinch, x.phone.pinch, x.phone.pinchOther, x.phone.stop,
  ];
  return [...new Set([...round, ...headset])];
}
