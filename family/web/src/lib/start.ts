// Where "Start" goes: into the headset, for somebody who has one on, and to the table on the screen everywhere else. Somebody in a
// headset types an address with a pinch for every letter, so the first button they see has to be the one that takes them in.
// A browser's name isn't enough for that (Android XR's Chrome calls itself a desktop), so it's asked what it can open. This only
// picks the better door: /xr looks again at what there really is (lib/xr-support.ts), and links back to /play.
import { useSyncExternalStore } from "react";
import { forms, inHeadset, onPhone, xrSupport } from "./xr-support";

export { inHeadset };
/** `headset`: this page is seen in one, or can only be opened in one. `either`: a computer with a headset plugged into it, where they
 *  may be looking at its screen. */
export type Door = "screen" | "headset" | "either";

const name = () => (typeof navigator === "undefined" ? "" : navigator.userAgent);
async function find(): Promise<Door> {
  if (inHeadset()) return "headset";
  const { ar, vr } = await xrSupport();
  if (!ar && !vr) return "screen";
  const of = await forms();
  if (of.includes("XR")) return "headset";
  if (onPhone() || of.includes("Mobile") || of.includes("Tablet")) return "screen";
  // A phone or a tablet that can show the room through its camera has a room for a cardboard viewer as well. Glasses that show
  // nothing but the room don't.
  if (ar) return vr && /Android/.test(name()) ? "screen" : "headset";
  return /Windows/.test(name()) ? "either" : /Android/.test(name()) ? "screen" : "headset";      // Steam Frame's browser is a Linux computer's
}

/** What came of asking, for every button there is. Until then the name has to do. */
let found: Door | null = null, asked = false;
const buttons = new Set<() => void>();
const ask = () => void find().then((d) => { if (d !== found) { found = d; for (const say of buttons) say(); } });
function hear(say: () => void) {
  buttons.add(say);
  if (!asked) {
    asked = true;
    ask();
    (navigator.xr as Partial<EventTarget> | undefined)?.addEventListener?.("devicechange", ask);        // one was plugged in, or pulled out
  }
  return () => { buttons.delete(say); };
}
/** The door, and where it leads: "/play" in a page that's drawn ahead of time, and the right one a moment after it's open. */
export function useStart(): { door: Door; href: string; /** The same for a check. */ check: string } {
  const door = useSyncExternalStore<Door>(hear, () => found ?? (inHeadset() ? "headset" : "screen"), () => "screen");
  const href = door === "headset" ? "/xr" : "/play";
  return { door, href, check: `${href}?check` };
}

/** By the name alone: right at once on Quest, PICO, Vive and Vision Pro, and never for the others. */
export const startHref = (ua?: string): string => (inHeadset(ua) ? "/xr" : "/play");
/** The same two doors for a check (Core/Check.ts), and whether the address asked for one. */
export const checkHref = (ua?: string): string => `${startHref(ua)}?check`;
export const asksForCheck = (): boolean => typeof location !== "undefined" && new URLSearchParams(location.search).has("check");
