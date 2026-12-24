// Whether the page can be heard just now. A browser silences one for a call or another app, and an iPhone wakes it only when a touch
// asks. What was started meanwhile isn't lost: all of it sounds at once when the page wakes, long after its moment. A bell that rings
// from the left while they press a lamp on the right says something untrue. So nothing is started on a page that sleeps. It's woken, and
// what can't be heard by then stays on the screen only.
const SOON_MS = 400;

/** Wakes the sound, if need be. False: not soon enough for what was about to be heard. */
export function heard(c: AudioContext): true | Promise<boolean> {
  if (c.state === "running") return true;
  const woken = Promise.resolve(c.resume?.()).then(() => c.state === "running", () => false);
  return Promise.race([woken, new Promise<boolean>((late) => setTimeout(late, SOON_MS, false))]);
}
