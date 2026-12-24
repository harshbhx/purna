// The words of a test of the headset itself (/xr?test): five small steps in there, and what they came to on the page.
import type { XrTestWords } from "@/components/purna/xr/stage";
import { everywhere } from "./words/everywhere";
import type { Finding, Verdict } from "./xr-report";

export interface XrTestText {
  words: XrTestWords;
  /** The way to it, from the page that starts a round. */
  link: string; linkB: string;
  h: string; lede: string; start: string; usual: string;
  /** What it came to: ready, ready with something to know, or not. */
  readyH: string; soH: string; notH: string;
  lines: Record<Finding, Partial<Record<Verdict, string>>>; /** Someone stopped before the end. */ skip: string;
  /** One press sends it (POST /headsets); the two after it are for a headset without the internet, or someone who'd rather. */
  send: string; sent: string; unsent: string; copy: string; copied: string; mail: string; play: string; again: string; details: string; foot: string;
}

const en: XrTestText = {
  words: {
    see: "Can you read this?", seeB: "And this smaller line too?", yes: "Yes", notWell: "Not well", no: "No", reach: "Light these three lamps.", reachB: "One is far to the left, one far to the right.", skip: "Go on without",
    stand: "Do they stand on the table?", hear: "Which side was the bell?", none: "Neither", well: "How do you feel?", over: "Take it off. The rest is on the page.",
  },
  link: "Test this headset first", linkB: "It takes two minutes, and nothing is sent.",
  h: "Test this headset.", lede: "Two minutes, five small steps. It checks what a round needs: words you can read, pressing, both ends of the table, sound from the correct side, and a steady picture.", start: "Start the test", usual: "Play a round instead",
  readyH: "Purna works on this headset.", soH: "Purna works here, with a few things to know.", notH: "Not ready on this headset yet.",
  lines: {
    opened: { yes: "It opens.", so: "It opens, once some extras are left out." },
    read: { yes: "The words can be read.", no: "The words can’t be read well. Clean the lenses, move the headset up or down a little, and test again." },
    press: { yes: "Pressing works.", so: "Pressing works by looking and holding still.", no: "Nothing could be pressed." },
    reach: { yes: "Every lamp can be reached, from one end of the table to the other.", so: "Every lamp can be reached, though the head hardly turned.", no: "Not every lamp could be reached." },
    stand: { yes: "The lamps stand on the table.", no: "The lamps don’t stand on the table. Start again, and look at the middle of it as you press." },
    surface: { yes: "It finds the table by itself.", so: "It doesn’t find the table by itself: the outline goes where you look." },
    sound: { yes: "The bell can be heard, from the correct side.", no: "The bell wasn’t heard from the correct side. Check the volume, and that both speakers sit over the ears." },
    pace: { yes: "The picture is steady.", so: "The picture is nearly always steady.", no: "The picture stutters, and that can make someone feel sick. Close everything else on the headset and test again." },
    track: { yes: "It never lost track of the head.", so: "It lost track of the head for a moment.", no: "It keeps losing track of the head. Turn on more light, and keep hands and hair away from its cameras." },
    well: { yes: "It felt good.", no: "It didn’t feel good. Don’t practise with it yet." },
  }, skip: "The test ended early, so some parts weren’t looked at.",
  send: "Send us the report", sent: "Sent. Thank you.", unsent: "It didn’t go. Copy it or email it instead.", copy: "Copy it", copied: "Copied", mail: "Email it", play: "Play a round", again: "Test again", details: "Everything it measured", foot: "There are no names and no rounds in it, and it only goes anywhere if you send it.",
};
export const XR_TEST = everywhere(en);
