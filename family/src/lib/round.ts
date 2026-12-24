// What the server and the pages both read off a round, so that neither can say it differently.

/**
 * Where a round was played. Glasses and headsets follow the head; on a screen the view is turned by hand, so its angles
 * say how far someone looked along the table, not how far they turned their head. The browser pages mark their rounds
 * with an ending on the version: `-web` on /play, `-web-head` there when the camera turned the view with their head (the
 * view goes a little further than the head did), and `-webxr` on /xr.
 */
export type PlayedOn = "glasses" | "headset" | "browser";
export const playedWith = (version: string): PlayedOn => (version.endsWith("-webxr") ? "headset" : /-web(-head)?$/.test(version) ? "browser" : "glasses");

/** Nobody played before this (ms): the first round there ever was is from November 2026. One that says it's older comes from a tablet whose
 *  clock had begun again, at 1970 or at the year it was made, because its battery had run empty. */
export const FIRST_ROUNDS = Date.UTC(2026, 10, 1);

/** What a page lists by itself, the newest of each: this many rounds and notes, and what was noticed in this many days. The
 *  download has all of it (GET /me/all). A page that's only on one device lists the same (web/src/lib/on-device.ts). */
export const LISTED = { rounds: 200, notes: 100, days: 90 } as const;

/** How many they found without a hint on the side they miss; null for a check, which gives none, and for older rounds. */
export const foundAlone = (r: { side?: string | null; check?: unknown; leftHits: number; rightHits: number; cuedLeft?: number | null; cuedRight?: number | null }): number | null => {
  const cued = r.side === "R" ? r.cuedRight : r.cuedLeft;
  return r.check || typeof cued !== "number" ? null : (r.side === "R" ? r.rightHits : r.leftHits) - cued;
};
