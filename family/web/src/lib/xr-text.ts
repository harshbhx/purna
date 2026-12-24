// The words of a sitting in a headset (/xr): on the page before it, and on the shelf at the far edge of the table during it.
// Few and big, because they're read from a metre away, sometimes by someone who finds reading hard. Everything a round says
// that isn't about headsets comes from lib/play-text.
import { everywhere } from "./words/everywhere";

export interface XrText {
  /** Where the round will be: at their own table, or in the evening room of a headset that doesn't show theirs. */ onTable: string; inRoom: string;
  /** What to do there, lamps or anything else. How to press comes later, once the headset has said what there is to press with. */ light: string; lightOther: string;
  start: string; opening: string;
  /** For a visitor without a headset; and for somebody in one whose browser can't open it. */
  awayH: string; awayB: string; awayWorn: string; screen: string; devices: string; /** Opens this page in their Quest, from a laptop or a phone. */ send: string;
  testing: string; closed: string; /** Closed in the middle of a check: it isn't kept. */ cut: string; failed: string;
  /** The browser said that it can't, though it can: most often somebody pressed Block, and it won't ask again by itself. */ blocked: string;
  /** It asked for permission and was told no; and the way out when their own room won't open but a virtual one would. */ refused: string; tryRoom: string; /** On an Android phone without AR: its one other way in. */ viewer: string;
  /** Finding the table: a title and what to do, with a hand or with a controller. The outline is for a headset that can't tell where a table is. */
  set: string; setPinch: string; setPull: string; setOutline: string; setOutlinePull: string;
  /** The same for someone who looks and holds; and while the headset sees no hand at all, which people can't know. */ setHold: string; setRaise: string;
  /** Offered with Start, to anyone who hasn't pressed it for a while. */ startHold: string; startRaise: string;
  /** They pressed while they were still reading, or looking somewhere else; and the button that sets the table down again. */ setDown: string; move: string;
  /** They lean back so far, in bed or in a deep chair, that they can't see the table: the words have come to where they look. */ below: string;
  /** Choosing: what's on it, and the side they miss. `theirs`: when a therapist has chosen the round. */
  choose: string; theirs: string; go: string; miss: string;
  /** The rule, shown once: a whole one and a broken one, side by side. Then they try it: the whole one waits to be picked. */
  whole: string; broken: string; tryPinch: string; tryPull: string; tryHold: string; ok: string;
  /** Under "Find the whole lamps.": how to pick one, with a hand, with a controller's trigger, or by looking. */
  pinch: string; pinchOther: string; pull: string; pullOther: string; hold: string; holdOther: string; end: string;
  /** How it felt: the best of the three answers (the others are /play's), and what to do after "Dizzy". */
  good: string; stop: string; stopB: string;
  /** The last words of a sitting. People sway more for a minute or two after a headset (docs/17-IN-A-HEADSET.md). */ rise: string; riseB: string;
  /** Beside the flower: the last button, and a word for someone who's tired or has practised for a while. */
  enough: string; thanks: string; rest: string;
  /** In a round, when the headset hasn't seen a hand for a while. Never where to look. */
  raise: string;
  /** The ones that change when it's an Android phone in the hand, held up to the table: its camera opens, and people tap. */
  phone: {
    /** While the phone doesn't know yet where it is, or no longer: how to help it, and what's most often in its way. */ seek: string; seekB: string;
    /** In place of `awayB`: a phone that can't lay the lamps on a table, and a browser that can't on any phone (inside WhatsApp or Instagram, Firefox). */ away: string; other: string;
    start: string; opening: string; testing: string; setPinch: string; pinch: string; pinchOther: string; stop: string; closed: string; failed: string; blocked: string; refused: string; tryPinch: string;
  };
  /** The picture was gone for a moment, in the pause that comes of it; and on the page, when it never came back. */ dark: string; lost: string;
  /** On the page before it opens: who shouldn't wear one yet. A phone in the hand has the words of a round (`care`). */ notYet: string;
  /** On the page meanwhile, for whoever is watching; and by its Save button, when there was more than one round. */
  inside: string; count: (found: number, whole: number) => string; also: (before: number) => string;
}

const en: XrText = {
  onTable: "On your own table.", inRoom: "At a table in a quiet room.",
  light: "Light every whole lamp, and leave the broken ones.", lightOther: "Pick every whole one, and leave the broken ones.",
  start: "Start in the headset", opening: "Opening the headset…",
  awayH: "Purna for headsets", awayB: "Open this page in your headset’s own browser: purna.byharsh.cv/xr. There’s nothing to install.", awayWorn: "This headset’s browser can’t open it. Update the headset, or open this page in another browser on it. You can also play on this screen.", screen: "Play on this screen", devices: "Which headsets, and when?", send: "Send it to a Meta Quest",
  testing: "We’re still testing this version. It works in simulated headsets, and is waiting for its first test on a real one.",
  closed: "The headset closed before the round began. Press Start to try again.", cut: "That check wasn’t finished, so it isn’t counted. Press Start to try again.", failed: "The headset didn’t open. Check that this page is open in the headset’s own browser, then try again.", blocked: "The headset didn’t open. If somebody pressed Block, allow this page in the browser’s settings, then press Start again.", refused: "The headset asked for permission and didn’t get it. Press Start again, and choose Allow.", tryRoom: "Start in a virtual room instead", viewer: "Start in a cardboard viewer",
  set: "Where’s your table?", setPinch: "Look at it, then pinch.", setPull: "Look at it, then pull the trigger.", setOutline: "Pinch when the outline is on it.", setOutlinePull: "Pull the trigger when the outline is on it.",
  setHold: "Look at it and hold still.", setRaise: "Raise a hand and pinch. Or look at it and hold still.", startHold: "Look at Start and hold still.", startRaise: "Raise a hand and pinch Start. Or look at it and hold still.",
  setDown: "Look down at your table first.", move: "Move the table",
  below: "The table is lower down. Look down, or sit up a little.",
  choose: "What’s on the table today?", theirs: "Your therapist chose this round.", go: "Start", miss: "They miss",
  whole: "Find the whole ones.", broken: "Leave the broken ones.", ok: "Got it",
  tryPinch: "Try it. Pinch the whole one.", tryPull: "Try it. Point at the whole one and pull the trigger.", tryHold: "Try it. Look at the whole one and hold still.",
  pinch: "Pinch each one. Leave the broken ones.", pinchOther: "Pinch each one. Leave the broken ones.",
  pull: "Point at each one and pull the trigger.", pullOther: "Point at each one and pull the trigger.", hold: "Look at each one and hold still.", holdOther: "Look at each one and hold still.", end: "Finish",
  good: "Good", stop: "Take them off and sit back.", stopB: "Rest first.", rise: "Stay sitting for two minutes.", riseB: "Then get up slowly.",
  enough: "Done", thanks: "Thanks for saying. Rest now.", rest: "That’s ten minutes. Time for a rest.", raise: "Lift your hand, so the headset can see it.",
  phone: {
    seek: "Move the phone slowly from side to side.", seekB: "If the room is dark, turn on a light.",
    away: "This phone can’t put the lamps on your own table. The same round works on its screen.",
    other: "This browser can’t open the camera. Open this page in Chrome, or play on this screen.",
    tryPinch: "Try it. Tap the whole one.",
    start: "Start with the camera", opening: "Opening the camera…", testing: "We’re still testing this version. It works in a simulator, and is waiting for its first test on a real phone.",
    setPinch: "Point the phone at it, then tap.", pinch: "Tap each one. Leave the broken ones.", pinchOther: "Tap each one. Leave the broken ones.",
    stop: "Put the phone down and sit back.",
    closed: "The camera closed before the round began. Press Start to try again.", failed: "The camera didn’t open. Check that this page is allowed to use it, then try again.", blocked: "The camera didn’t open. If somebody pressed Block, allow it in the browser’s settings, then press Start again.", refused: "The camera wasn’t allowed. Press Start again, and choose Allow.",
  },
  dark: "The picture went away for a moment. The round waited.", lost: "The picture was lost in the middle of a round, so that one isn’t counted. You can start again.",
  notYet: "Nobody with neglect should wear a headset with Purna yet. If you’re trying it out, have someone sit with you.",
  inside: "In the headset now", count: (f, w) => `${f} of ${w} found`, also: (n) => (n === 1 ? "The round before it is saved too." : `The ${n} rounds before it are saved too.`),
};
export const XR = everywhere(en);
