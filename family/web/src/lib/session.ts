// Turns a purna.session.v1 into what the screens show.
import { getKey } from "./api";
import { fix, pct, titleCase } from "./format";
import { keepHere, readHere, someoneNew } from "./here";
import type { SessionCard, SessionJson } from "./types";
import { absoluteCoc, brokenAgain, searchStart, thirdOf, wentBack } from "../../../../Assets/Scripts/Core/Metrics";
import { petalsOf } from "../../../src/lib/petals";
import { foundAlone, playedWith, type PlayedOn } from "../../../src/lib/round";
import { NEAR_FIELD } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { findsAfterHint, foundBeforeHint } from "../../../../Assets/Scripts/Core/Report";

/** Rounds played on /play or /xr in this tab, newest first: 9 for /doctor#played, and any older one that isn't saved yet. */
export const PLAYED_KEY = "purna.played";
/** Which of them are on a page by now, or wait on this device to go there (lib/unsent). */
const SAVED_KEY = "purna.saved";

/** After "Dizzy" people stop, and close the page. When nobody has saved that round, this tab was the only one to know, and tomorrow the
 *  therapist's choice for every round would come as if nothing had happened (lib/use-family.ts). So with a family's page on this
 *  device, its time stays there: until it's saved and the page knows by itself, or it turns out that it wasn't so. */
const dizzyAt = (s: SessionJson) => { if (getKey() && !someoneNew()) keepHere({ dizzy: s.startedAt }); };
const notDizzy = (some: SessionJson[]) => { const at = readHere().dizzy; if (at && some.some((s) => s.startedAt === at)) keepHere({ dizzy: undefined }); };

/** Keeps a played round for the therapist view; `replaceFirst` swaps in an updated copy of the newest one. */
export function savePlayed(s: SessionJson, replaceFirst: boolean): void {
  if (s.comfort === "dizzy") dizzyAt(s); else notDizzy([s]);
  try {
    const prev = JSON.parse(sessionStorage.getItem(PLAYED_KEY) || "[]") as SessionJson[];
    const rest = replaceFirst && prev[0]?.sessionId === s.sessionId ? prev.slice(1) : prev, saved = readSaved();
    sessionStorage.setItem(PLAYED_KEY, JSON.stringify([s, ...rest].filter((r, i) => i < 9 || !saved.includes(r.sessionId))));
    window.dispatchEvent(new Event("purna:tab"));                 // written down at once where Android brings it back from (public/theme.js)
  } catch { /* private mode */ }
}

/** They go with a page that's signed out of, or deleted. */
export function forgetAllPlayed(): void {
  try { sessionStorage.removeItem(PLAYED_KEY); } catch { /* private mode */ }
}

export type { PlayedOn };
/** Where a round was played (src/lib/round.ts). */
export const playedOn = (s: SessionJson): PlayedOn => playedWith(s.lensVersion);
const PLAYED_ON: Record<PlayedOn, string> = { glasses: "Glasses", headset: "A headset, in its browser", browser: "A screen, in the browser (the view was turned by hand)" };
export const playedOnWords = (s: SessionJson): string =>
  s.lensVersion.endsWith("-web-head") ? "A screen, in the browser (the view followed their head, through the camera)" : PLAYED_ON[playedOn(s)];

/** The rounds played in this tab, newest first. */
export function readPlayed(): SessionJson[] {
  try { return JSON.parse(sessionStorage.getItem(PLAYED_KEY) || "[]") as SessionJson[]; } catch { return []; }
}

const readSaved = (): string[] => { try { return JSON.parse(sessionStorage.getItem(SAVED_KEY) || "[]") as string[]; } catch { return []; } };
/** Notes that these are saved, or that they aren't after all. */
export function markSaved(ids: string[], saved = true): void {
  if (saved) notDizzy(readPlayed().filter((s) => ids.includes(s.sessionId)));
  try { sessionStorage.setItem(SAVED_KEY, JSON.stringify([...readSaved().filter((id) => !ids.includes(id)), ...(saved ? ids : [])])); } catch { /* private mode */ }
}
export const isKept = (id: string): boolean => readSaved().includes(id);
/** The newest round again, without how it felt: that was a slip of the finger. */
export function unfelt({ comfort: _, ...s }: SessionJson): SessionJson {
  savePlayed(s, true);
  return s;
}
/** Takes these out of the tab: somebody else only tried it, so they aren't their rounds, and the level doesn't go by them either. */
export function forgetPlayed(ids: string[]): void {
  notDizzy(readPlayed().filter((s) => ids.includes(s.sessionId)));
  try { sessionStorage.setItem(PLAYED_KEY, JSON.stringify(readPlayed().filter((s) => !ids.includes(s.sessionId)))); } catch { /* private mode */ }
}
/** Whether there's anything to keep. With nothing found, and stopped by themselves, there isn't, except on a page they already
 *  have (`known`), where a therapist may want to know. */
export const worthKeeping = (s: SessionJson, known: boolean): boolean => known || s.near.leftHits + s.near.rightHits > 0 || s.near.endedBy !== "finish";
/** The rounds of this tab that nobody has saved yet, newest first. */
export function unsaved(known: boolean): SessionJson[] {
  const saved = readSaved();
  return readPlayed().filter((s) => !saved.includes(s.sessionId) && worthKeeping(s, known));
}

/**
 * Where the search started, in words: "Left third (−0.62)". In cancellation tests the starting point is among
 * the most sensitive signs of neglect (Azouvi et al., 2002). Null if nothing was lit.
 */
export function startWords(s: SessionJson): string | null {
  const x = searchStart(NEAR_FIELD, s.near.items, s.near.events);
  if (x === null) return null;
  const third = thirdOf(x);
  const away = (sessionSide(s) === "L" && third === "right") || (sessionSide(s) === "R" && third === "left");
  return `${third[0].toUpperCase()}${third.slice(1)} third (${x.toFixed(2)})${away ? ", away from the neglected side" : ""}`;
}

/** What kind of round it was, in a word or two: its level, or a check and its table. */
export const levelWords = (s: SessionJson): string => (s.settings.check ? `Check, table ${s.settings.check}` : titleCase(s.settings.preset));

/** The neglected side a session was set for; sessions from before the setting are left. */
export const sessionSide = (s: SessionJson): "L" | "R" => (s.settings?.side === "R" ? "R" : "L");
/** The patient's side: the newest session's. */
export const patientSide = (newestFirst: { side?: "L" | "R" }[] | SessionJson[]): "L" | "R" => {
  const first = newestFirst[0] as SessionJson | { side?: "L" | "R" } | undefined;
  if (!first) return "L";
  if ("settings" in first) return sessionSide(first as SessionJson);
  return (first as { side?: "L" | "R" }).side === "R" ? "R" : "L";
};

/** A round as the server lists it, from the round itself. */
export function toCard(s: SessionJson): SessionCard {
  const n = s.near;
  return {
    id: s.sessionId, startedAt: s.startedAt, preset: s.settings.preset, summary: s.summary,
    leftHits: n.leftHits, leftTotal: n.leftTotal, rightHits: n.rightHits, rightTotal: n.rightTotal,
    leftPct: n.leftTotal ? n.leftHits / n.leftTotal : null, rightPct: n.rightTotal ? n.rightHits / n.rightTotal : null,
    coc: n.coc, hints: s.cues.hint1 + s.cues.hint2, hintDelayS: s.settings.hintDelayS, maxLeftDeg: s.head.maxLeftDeg, endedBy: n.endedBy, durationS: s.durationS, side: sessionSide(s), maxRightDeg: s.head.maxRightDeg, comfort: s.comfort ?? null, check: s.settings.check ?? null, petals: petalsOf(n),
    alone: foundAlone({ side: s.settings.side, check: s.settings.check, leftHits: n.leftHits, rightHits: n.rightHits, cuedLeft: n.cuedFinds?.left, cuedRight: n.cuedFinds?.right }),
    on: playedOn(s), large: !!s.settings.large, adaptive: !!s.settings.adaptiveDelay, cueMode: s.settings.cueMode ?? "both",
  };
}

/** The four report tiles, in plain words (docs/01-PRD.md §8). */
export function measures(s: SessionJson): { label: string; value: string }[] {
  const n = s.near, again = brokenAgain(n), back = wentBack(n);
  const chipped = n.fpChipLeft + n.fpChipRight === 0 ? "None" : `Gap on the left: ${n.fpChipLeft}, gap on the right: ${n.fpChipRight}${again ? `, pressed again ${again === 1 ? "once" : again === 2 ? "twice" : `${again} times`}` : ""}`;
  const order = n.bestR === null ? "Too few to tell" : `Orderly ${fix(n.bestR)}, ${n.crossings} crossing${n.crossings === 1 ? "" : "s"}, ${back} revisit${back === 1 ? "" : "s"}`;
  return [
    { label: "Left vs right", value: `Left ${n.leftHits}/${n.leftTotal}, right ${n.rightHits}/${n.rightTotal}` },
    { label: "Broken ones touched", value: chipped },
    { label: "Search order", value: order },
    { label: "Turned to look", value: headWords(s) },
    ...extras(s),
  ];
}

/** "Up to 24° left", or "Didn't turn left" when they never turned that way. */
export function headWords(s: SessionJson): string {
  const right = sessionSide(s) === "R";
  const deg = Math.round(right ? s.head.maxRightDeg : s.head.maxLeftDeg);
  return deg > 0 ? `Up to ${deg}° ${right ? "right" : "left"}` : `Didn't turn ${right ? "right" : "left"}`;
}

/** "12% to the right" for a line-halving deviation. */
export function bisectWords(pct: number | null): string {
  if (pct === null) return "No lines marked";
  const d = Math.round(Math.abs(pct));
  return d === 0 ? "On centre" : `${d}% to the ${pct > 0 ? "right" : "left"}`;
}

export const COMFORT_WORDS: Record<string, string> = { fine: "Fine", tired: "Tired", dizzy: "Dizzy" };

export const CUE_WORDS: Record<string, string> = { both: "Bell and beam", sound: "Bell only", light: "Beam only" };
export const BELL_WORDS: Record<string, string> = { soft: "Soft", normal: "Normal", loud: "Loud" };

/** How the hint was given and how long it waited, in a few words: "Bell and beam, wait adapted 6 → 4.2 s". */
export function cueWords(s: SessionJson): string {
  if (s.settings.check) return "None in a check";
  const mode = CUE_WORDS[s.settings.cueMode ?? "both"];
  if (!s.settings.adaptiveDelay) return `${mode}, fixed ${s.settings.hintDelayS} s wait`;
  const end = s.cues.delayEndS ?? s.settings.hintDelayS;
  return `${mode}, wait adapted ${s.settings.hintDelayS} → ${end} s`;
}

/** The sound check in one line: "Bell placed L 3/3, R 3/3 → bell and beam". */
export function soundCheckLine(s: SessionJson): string | null {
  const c = s.soundCheck;
  if (!c) return null;
  const wrong = c.wrongSide > 0 ? `, ${c.wrongSide} heard on the wrong side` : "";
  return `Bell placed L ${c.leftCorrect}/${c.leftTotal}, R ${c.rightCorrect}/${c.rightTotal}${wrong} → ${CUE_WORDS[c.suggested].toLowerCase()}`;
}

/** "Twice. The round waited 14 s.": how often the headset couldn't see a hand, and how long the round waited for it. */
export const handWaits = (h: NonNullable<SessionJson["hand"]>) => `${h.asked === 1 ? "Once" : h.asked === 2 ? "Twice" : `${h.asked} times`}. The round waited ${Math.round(h.waitedS)} s.`;

/** Rows that appear only when the session has them: line halving, slips, pauses, a hand that couldn't be seen, how it felt. */
function extras(s: SessionJson): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (s.bisection) out.push({ label: "Line halving", value: `Middles marked ${bisectWords(s.bisection.meanDevPct)}` });
  const slips = s.near.possibleSlips ?? 0;
  if (slips > 0) out.push({ label: "Possible slips", value: `${slips} broken ${slips === 1 ? "one" : "ones"} touched right after a neighbour` });
  if (s.rest && s.rest.pauses > 0) out.push({ label: "Rests", value: `${s.rest.pauses} pause${s.rest.pauses === 1 ? "" : "s"}, ${Math.round(s.rest.pausedS)} s` });
  if (s.hand) out.push({ label: "Hand out of sight", value: handWaits(s.hand) });
  if (s.comfort) out.push({ label: "Felt", value: COMFORT_WORDS[s.comfort] });
  return out;
}

const cols = (a: (number | null)[]) => a.map((t) => (t === null ? "–" : t.toFixed(1) + " s")).join(" / ");

/** Which hand did the pinching: counted by the glasses when they could tell, else what was said at setup. */
export function handWords(s: SessionJson): string {
  const h = s.near.hands;
  if (h && h.left + h.right > 0) {
    if (h.left === 0) return `Right hand (all ${h.right} pinches, seen by the glasses)`;
    if (h.right === 0) return `Left hand (all ${h.left} pinches, seen by the glasses)`;
    return `Both: right ${h.right}, left ${h.left} pinches (seen by the glasses)`;
  }
  const said = s.settings.hand;
  if (said === "L") return "Left hand (as said at setup)";
  if (said === "R") return "Right hand (as said at setup)";
  if (said === "either") return "Either hand (not fixed at setup)";
  return "Not recorded";
}

/** How many whole items on the neglected side were found before the first hint, in words; null when unknown (older sessions). */
export function beforeHintWords(s: SessionJson): string | null {
  const b = foundBeforeHint(s);
  if (!b) return null;
  const side = b.side === "R" ? "right" : "left";
  return `${b.found} of ${b.total} on the ${side}` + (typeof s.cues.firstHintS === "number" ? ` (first hint at ${Math.round(s.cues.firstHintS)} s)` : " (no hint needed)");
}

/** Finds after a hint on each side, in words; null for older sessions, which didn't keep it. */
export function afterHintWords(s: SessionJson): string | null {
  const a = findsAfterHint(s);
  if (!a) return null;
  return `Left ${a.left} of ${a.leftHits} found · Right ${a.right} of ${a.rightHits} found`;
}

/** What came of the things to follow before a round (lib/follow), for the therapist: how many that glowed were touched and how many went
 *  by. It isn't a measure of anything yet, so it's never compared, and there's no more or less. */
export function followWords(d: NonNullable<SessionJson["drift"]>, startedAt: string): string {
  const time = d.s === undefined ? "" : d.s < 90 ? `${d.s} s` : `${Math.floor(d.s / 60)} min ${d.s % 60} s`, other = d.at && Math.abs(Date.parse(startedAt) - Date.parse(d.at)) > 3_600_000;
  return [`Touched ${d.hits} of ${d.flickers} that glowed, missed ${d.flickers - d.hits}`, d.misses ? `pressed ${d.misses} that didn't glow` : "", time, d.felt ? `felt ${COMFORT_WORDS[d.felt].toLowerCase()}` : "", other ? `on ${new Date(d.at!).toLocaleString()}, with no round after it` : ""].filter(Boolean).join("; ");
}

export function therapistRows(s: SessionJson): [string, string][] {
  const n = s.near;
  const hints: [string, string][] = s.settings.check ? [["Hints", "None in a check"]] : [
    ["Hint after", s.settings.hintDelayS + " s" + (s.settings.adaptiveDelay ? ` at the start, then adapted (ended at ${s.cues.delayEndS ?? s.settings.hintDelayS} s)` : "")],
    ["Hint given by", CUE_WORDS[s.settings.cueMode ?? "both"] + (s.settings.cueMode !== "light" && s.settings.bellVolume && s.settings.bellVolume !== "normal" ? `, ${s.settings.bellVolume} bell` : "")],
    ["Beam start / end", `${s.settings.beamStart} / ${s.cues.beamEnd}`],
    ["Hints (first / second)", `${s.cues.hint1} / ${s.cues.hint2}`],
    ...(beforeHintWords(s) ? [["Found before the first hint", beforeHintWords(s)!] as [string, string]] : []),
    ...(afterHintWords(s) ? [["Found after a hint", afterHintWords(s)!] as [string, string]] : []),
    ...(s.settings.alertTone ? [["Bell from the middle", `${s.cues.centreTones ?? 0} of ${s.cues.hint1} first hints`] as [string, string]] : []),
  ];
  const rows: [string, string][] = [
    ["Started", new Date(s.startedAt).toLocaleString()],
    ["Played on", playedOnWords(s)],
    ["Duration", s.durationS.toFixed(0) + " s"],
    ["Difficulty", levelWords(s)],
    ["Neglected side", sessionSide(s) === "R" ? "Right" : "Left"],
    ...hints,
    ...(s.settings.feedback === "simple" ? [["At the end", "One plain line (no replay)"] as [string, string]] : []),
    ["Table ended by", n.endedBy],
    ["Left found", `${n.leftHits}/${n.leftTotal} (${pct(n.leftTotal ? n.leftHits / n.leftTotal : null)})`],
    ["Right found", `${n.rightHits}/${n.rightTotal} (${pct(n.rightTotal ? n.rightHits / n.rightTotal : null)})`],
    ["Centre of Cancellation", fix(n.coc)],
    ["Absolute CoC (either way)", fix(absoluteCoc(n.coc))],
    ...(startWords(s) ? [["Search started", startWords(s)!] as [string, string]] : []),
    ["Egocentric asymmetry", fix(n.egoAsym)],
    ["Allocentric asymmetry", String(n.alloAsym)],
    ["Best r (search order)", fix(n.bestR)],
    ["Path crossings", String(n.crossings)],
    ["Revisits", String(wentBack(n))],
    ...(brokenAgain(n) ? [["Broken ones pressed again", String(brokenAgain(n))] as [string, string]] : []),
    ["Mean step", n.meanStepCm === null ? "–" : n.meanStepCm.toFixed(1) + " cm"],
    ["Time per find, L / C / R", cols(n.timeByColumnS)],
    [`${playedOn(s) === "browser" ? "View" : "Head"}: max left / right`, `${s.head.maxLeftDeg.toFixed(0)}° / ${s.head.maxRightDeg.toFixed(0)}°`],
    ["Time turned left", pct(s.head.pctTimeLeft)],
  ];
  if (s.cues.waits && s.cues.waits.length) rows.push(["Wait before each hint", s.cues.waits.map((w) => w + " s").join(", ")]);
  const sc = soundCheckLine(s);
  if (sc) rows.push(["Sound check", sc]);
  if (s.far) rows.push(["Far board found", `L ${s.far.leftHits}/${s.far.leftTotal}, R ${s.far.rightHits}/${s.far.rightTotal}, CoC ${fix(s.far.coc)}`]);
  if (s.drift) rows.push(["Following, before the search", followWords(s.drift, s.startedAt)]);
  if (s.bisection) rows.push(["Line halving, mean deviation", `${s.bisection.meanDevPct === null ? "–" : (s.bisection.meanDevPct > 0 ? "+" : "") + s.bisection.meanDevPct.toFixed(1) + "%"} (${s.bisection.lines.filter((l) => l.mark !== null).length} of ${s.bisection.lines.length} lines; + is right${s.bisection.corrections ? `; ${s.bisection.corrections} mark${s.bisection.corrections === 1 ? "" : "s"} corrected` : ""})`]);
  rows.push(["Hand used", handWords(s)]);
  rows.push(["Possible slips", String(s.near.possibleSlips ?? 0)]);
  if (s.rest) rows.push(["Pauses", `${s.rest.pauses} (${s.rest.pausedS.toFixed(0)} s)`]);
  if (s.hand) rows.push(["Hand out of sight", handWaits(s.hand)]);
  rows.push(["Felt afterwards", s.comfort ? COMFORT_WORDS[s.comfort] : "Not asked"]);
  if (s.settings.large) rows.push(["Large and clear", "On"]);
  if (s.settings.input === "dwell") rows.push(["Input", "Look to light (hold 1.5 s)"]);
  rows.push(["Version", s.lensVersion], ["Session id", s.sessionId]);
  return rows;
}

/**
 * How much the left share usually moves from one session to the next: the median absolute change between
 * consecutive sessions, drawn as a band around a 3-session rolling mean. A change inside the band may be chance.
 * Input oldest first; null for sessions with nothing on the left. Needs 4 sessions.
 */
export function dayToDay(leftsOldestFirst: (number | null)[]): { spread: number; centre: (number | null)[] } | null {
  const vals = leftsOldestFirst.filter((v): v is number => v !== null);
  if (vals.length < 4) return null;
  const diffs = vals.slice(1).map((v, i) => Math.abs(v - vals[i])).sort((a, b) => a - b);
  const mid = diffs.length >> 1;
  const spread = diffs.length % 2 ? diffs[mid] : (diffs[mid - 1] + diffs[mid]) / 2;
  const centre = leftsOldestFirst.map((v, i) => {
    if (v === null) return null;
    const win = leftsOldestFirst.slice(Math.max(0, i - 2), i + 1).filter((w): w is number => w !== null);
    return win.reduce((a, b) => a + b, 0) / win.length;
  });
  return { spread, centre };
}

/**
 * Where the searching time went: mean seconds to find one in the left, centre and right thirds, for the earliest
 * and the most recent sessions (up to 3 each), plus the share of time they were turned left.
 */
export function lookStats(sessionsNewestFirst: SessionJson[]) {
  if (!sessionsNewestFirst.length) return null;
  const k = sessionsNewestFirst.length >= 2 ? Math.max(1, Math.min(3, Math.floor(sessionsNewestFirst.length / 2))) : 1;
  const recent = sessionsNewestFirst.slice(0, k);
  const earlier = sessionsNewestFirst.length >= 2 ? sessionsNewestFirst.slice(-k) : null;
  const cols = (ss: SessionJson[]) =>
    [0, 1, 2].map((c) => {
      const v = ss.map((s) => s.near.timeByColumnS[c]).filter((x): x is number => typeof x === "number");
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    }) as [number | null, number | null, number | null];
  const left = (ss: SessionJson[]) => ss.reduce((a, s) => a + s.head.pctTimeLeft, 0) / ss.length;
  return { k, recent: { cols: cols(recent), timeLeft: left(recent) }, earlier: earlier && { cols: cols(earlier), timeLeft: left(earlier) } };
}

/** Published references for the measures, shown as context only (docs/10-RESEARCH.md M7–M9). */
export const COC_REFERENCE = 0.081;
