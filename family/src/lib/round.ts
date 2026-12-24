// What the server and the pages both read off a round, so that neither can say it differently.

/**
 * Where a round was played. Glasses and headsets follow the head; on a screen the view is turned by hand, so its angles
 * say how far someone looked along the table, not how far they turned their head. The browser pages mark their rounds
 * with an ending on the version: `-web` on /play, `-web-head` there when the camera turned the view with their head (the
 * view goes a little further than the head did), and `-webxr` on /xr.
 */
export type PlayedOn = "glasses" | "headset" | "browser";
export const playedWith = (version: string): PlayedOn => (version.endsWith("-webxr") ? "headset" : /-web(-head)?$/.test(version) ? "browser" : "glasses");

/** What a page lists by itself, the newest of each: this many rounds and notes, and what was noticed in this many days. The
 *  download has all of it (GET /me/all). A page that's only on one device lists the same (web/src/lib/on-device.ts).
 *  `lines`: a sitting is five to ten rounds, so 200 are a month of them. The rounds before those come as well, each as a short line
 *  (lineOf): without them "than at the start" would mean a month ago. That's some three years of sittings. */
export const LISTED = { rounds: 200, notes: 100, days: 90, lines: 5000 } as const;

/** How many they found without a hint on the side they miss; null for a check, which gives none, and for older rounds. */
export const foundAlone = (r: { side?: string | null; check?: unknown; leftHits: number; rightHits: number; cuedLeft?: number | null; cuedRight?: number | null }): number | null => {
  const cued = r.side === "R" ? r.cuedRight : r.cuedLeft;
  return r.check || typeof cued !== "number" ? null : (r.side === "R" ? r.rightHits : r.leftHits) - cued;
};

/** A round as a list has it (web/src/lib/types.ts, SessionCard), in the order of a line. The two are kept together by test/many.test.ts. */
const LINE = ["id", "startedAt", "preset", "leftHits", "leftTotal", "rightHits", "rightTotal", "coc", "hints", "hintDelayS", "alone", "durationS", "maxLeftDeg", "maxRightDeg", "endedBy", "side", "on", "large", "adaptive", "cueMode", "comfort", "check", "petals"] as const;
type Listed = { [K in (typeof LINE)[number]]?: unknown };
/** The same without its names, a third as long: there may be a thousand of them. */
export const lineOf = (c: Listed): unknown[] => LINE.map((k) => (c[k] === undefined ? null : typeof c[k] === "boolean" ? Number(c[k]) : c[k]));
export function cardOf<C>(line: unknown[]): C {
  const c = Object.fromEntries(LINE.map((k, i) => [k, line[i]])) as Listed & Record<string, unknown>, share = (h: unknown, t: unknown) => (Number(t) > 0 ? Math.round((Number(h) / Number(t)) * 1000) / 1000 : null);
  return { ...c, durationS: c.durationS ?? undefined, large: c.large === 1, adaptive: c.adaptive === 1, summary: "", leftPct: share(c.leftHits, c.leftTotal), rightPct: share(c.rightHits, c.rightTotal) } as C;
}
