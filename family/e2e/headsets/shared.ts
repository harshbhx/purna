// What the browser tests of /xr share: xr.spec.ts, on one headset with real time, and headsets.spec.ts, on all of them.
import type { Page } from "@playwright/test";

export type Saved = { sessionId: string; schema: string; lensVersion: string; comfort?: string; settings: { seed: number; theme: string; preset: string; side: string; check?: string; input?: string }; durationS?: number; rest?: { pauses: number }; cues?: { hint1: number }; near: { items: { id: number; x: number; u: number; kind: string; chip: "L" | "R" | null }[]; events: { r: string; hand?: string; t?: number }[] } };
/** The rounds this tab has kept, newest first. */
export const savedRounds = (page: Page) => page.evaluate(() => JSON.parse(sessionStorage.getItem("purna.played") || "[]") as Saved[]);

/** Well inside what Meta advises for its headsets: 200 draws, and 750,000 triangles on a Quest 2 or 1.3 million on a Quest 3
 *  (developers.meta.com, "Performance and optimization"). A browser has less to spare than an app, and a phone less again. */
export const COST = { draws: 40, triangles: 450_000 };
