// A round as a run of moments: every find, every broken one touched, every hint, and when it ended.
//
// A round's file keeps when each thing was touched and how many hints came, but not when each hint came. The hint engine
// (Core/CueEngine) is a plain rule, though, so running it again over the same finds gives the same hints. The result is
// checked against the counts the round kept; if they don't agree, only the first hint is shown.
import { followedIn } from "./follow";
import { sessionSide } from "./session";
import type { SessionJson } from "./types";
import { CueTracker } from "../../../../Assets/Scripts/Core/CueEngine";
import { CHECK_LIMIT_S } from "../../../../Assets/Scripts/Core/PurnaTypes";

export interface Moment {
  /** Seconds into the round. */
  t: number;
  kind: "found" | "broken" | "again" | "hint" | "sweep";
  id?: number; side?: "L" | "R";
  /** Found: its place in the order, from 1. */
  n?: number;
  /** Found only after a hint. */
  cued?: boolean;
  /** Broken, touched right after and right next to a find: maybe the hand, not attention. */
  slip?: boolean;
  /** A hint that was the bell from straight ahead, with no light and no side (Settings.alertTone). */
  centre?: boolean;
}
export interface SearchTime {
  moments: Moment[];
  /** Seconds the search took. `ended` is null when a warm-up came first and the end wasn't kept: `length` is then the last moment. */
  length: number; ended: number | null;
  /** False when only the first hint's time is known. */
  allHints: boolean;
}

/** The table's time limit (s): Core's nearS, which no setting changes. A check has its own. */
export const ROUND_S = 90;
/** How far the engine's clock and the one here can differ (s). */
const SLACK = 0.15;

function hintsOf(s: SessionJson): { moments: Moment[]; all: boolean } {
  const c = s.cues, set = s.settings, side = sessionSide(s);
  const first: Moment[] = typeof c.firstHintS === "number" ? [{ t: c.firstHintS, kind: "hint" }] : [];
  if (c.hint1 + c.hint2 === 0) return { moments: [], all: true };
  if (s.far || !s.near.cuedFinds) return { moments: first, all: false };       // hints on the far board are in the same count
  const where = new Map(s.near.items.map((i) => [i.id, i]));
  const run = new CueTracker(set.hintDelayS, set.beamStart, side, { adaptive: !!set.adaptiveDelay, light: set.cueMode !== "sound", alertEvery: set.alertTone && set.cueMode !== "light" ? 2 : 0 });
  let dark = s.near.items.filter((i) => i.kind === "whole" && i.side === side).length, last = 0;
  const out: Moment[] = [];
  run.startTask(0);
  const spell = (until: number, hinted: boolean | null) => {
    const wait = run.currentDelayS, one = last + wait, two = last + 2 * wait;
    const came = hinted ?? (c.hint1 > run.hint1Count && dark > 0 && one <= until + SLACK);
    if (!came || run.update(one + 0.001, dark) !== "hint1") return;
    out.push({ t: Math.min(one, until), kind: "hint", ...(run.lastHintCentre ? { centre: true } : {}) });
    if (two <= until && c.hint2 > run.hint2Count && run.update(two + 0.001, dark) === "hint2") out.push({ t: two, kind: "sweep" });
  };
  for (const e of s.near.events) {
    if (e.r !== "lit") continue;
    const at = where.get(e.id)?.side ?? "L";
    spell(e.t, !!e.cued);
    run.onLit(e.t, at);
    if (at === side) dark--;
    last = e.t;
  }
  spell(Infinity, null);
  const same = run.hint1Count === c.hint1 && run.hint2Count === c.hint2;
  return same ? { moments: out, all: true } : { moments: first, all: false };
}

export function searchTime(s: SessionJson): SearchTime {
  const where = new Map(s.near.items.map((i) => [i.id, i])), hints = hintsOf(s);
  let n = 0;
  const touched = s.near.events.filter((e) => where.has(e.id)).map((e): Moment => {
    const base = { t: e.t, id: e.id, side: where.get(e.id)!.side };
    if (e.r === "lit") return { ...base, kind: "found", n: ++n, ...(e.cued ? { cued: true } : {}) };
    return e.r === "chipped" ? { ...base, kind: "broken", ...(e.slip ? { slip: true } : {}) } : { ...base, kind: "again" };
  });
  const moments = [...touched, ...hints.moments].sort((a, b) => a.t - b.t), last = moments[moments.length - 1]?.t ?? 0;
  // With a warm-up or a far board in the same round, the table's own length isn't kept, except when time ran out or everything was found.
  // The things to follow in a browser say how long they took (lib/follow), so what's left of the round is the table's.
  const alone = !s.settings.bisect && (!s.settings.drift || s.drift?.s !== undefined) && !s.far;
  const ended = s.near.endedBy === "timeout" ? Math.max(s.settings.check ? CHECK_LIMIT_S : ROUND_S, last) : s.near.endedBy === "complete" ? touched.filter((m) => m.kind === "found").pop()?.t ?? last : alone ? Math.max(s.durationS - followedIn(s), last) : null;
  return { moments, length: ended ?? last, ended, allHints: hints.all };
}

/** What a moment was, in a few words, for the step list and for screen readers. */
export function momentWords(m: Moment, s: SessionJson): string {
  const side = sessionSide(s) === "R" ? "right" : "left", mode = s.settings.cueMode ?? "both";
  if (m.centre) return "The bell, from straight ahead";
  if (m.kind === "hint") return mode === "sound" ? `The bell, from the ${side}` : mode === "light" ? `The light, from the ${side}` : `The bell and the light, from the ${side}`;
  if (m.kind === "sweep") return mode === "sound" ? "The bell again" : `The light sweeps from the ${side}`;
  const it = s.near.items.find((i) => i.id === m.id), at = it ? `${it.x < 0 ? "left" : "right"}, ${it.u < 0 ? "far side" : "near side"}` : "";
  if (m.kind === "found") return `Found number ${m.n} (${at})${m.cued ? ", after a hint" : ""}`;
  if (m.kind === "again") return `${it?.kind === "chipped" ? "Pressed the same broken one again" : "Went back to one already found"} (${at})`;
  return `Touched one broken on its ${it?.chip === "R" ? "right" : "left"} (${at})${m.slip ? ", maybe a slip of the hand" : ""}`;
}
