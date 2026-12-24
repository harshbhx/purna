// People made up by a machine, for web-test/truth.test.tsx: families whose rounds are really played, on the engine everybody uses, by
// players who find much or little, slip, pause, stop at once, press only broken ones, get dizzy; on calendars people have (three rounds
// in a morning, two weeks away, midnight, the night the clocks change, a tablet that's a year behind); on two devices; with a side that
// was put right half way and a therapist who chose something. One number makes one family, and always the same one.
import { Following, withFollowed } from "@/lib/follow";
import { nextRound } from "@/lib/play-settings";
import { recordOf } from "@/lib/round";
import { nextOf } from "@/lib/standing";
import type { Amount, Note, NoticedDay, NoticedKind, Plan, SessionJson, Standing } from "@/lib/types";
import { nextForm } from "../../../Assets/Scripts/Core/Check";
import { makeSessionId, PurnaEngine } from "../../../Assets/Scripts/Core/PurnaEngine";
import { BELL_VOLUMES, NEAR_FIELD, THEMES, yawFromForward, type CheckForm, type Comfort, type Item, type Preset, type Settings, type Side } from "../../../Assets/Scripts/Core/PurnaTypes";
import { summarySentence } from "../../../Assets/Scripts/Core/Report";
import { rng, type Rand } from "../../../Assets/Scripts/Core/Rng";
import { scoreSoundCheck, soundCheckPlan } from "../../../Assets/Scripts/Core/SoundCheck";

/** What the player knows of a round: every press as it was meant, and every hint as it came. The record is held against it. */
export interface Log { found: { id: number; t: number; cued: boolean }[]; broken: number[]; back: number; again: number; hints: { t: number; second: boolean; centre: boolean }[]; pauses: number; pausedS: number; asked: number; far: number }
/** How somebody searches on one day. `reach`: how far past the middle they look toward the side they miss (cm), by themselves and after a hint. */
interface Way { reach: number; helped: number; pace: [number, number]; patience: number; passed: number; gapL: number; gapR: number; again: number; slip: number; tidy: boolean; does: "search" | "stops" | "nothing" | "broken" | "one" }
export interface Family {
  seed: number; /** Where it's looked at, and when. */ tz: string; now: number; name: string;
  /** Newest first, as the server gives them. */ rounds: SessionJson[]; logs: Map<string, Log>;
  noticed: NoticedDay[]; notes: Note[]; /** What a therapist set for the next round, and for every round. */ once: Plan | null; every: Plan | null; plan: Plan | null; standing: Standing | null; amount: Amount | null; expiresAt: string; createdAt: string;
}

const DAY = 86_400_000, pick = <T,>(r: Rand, list: readonly T[]): T => list[Math.floor(r() * list.length)], between = (r: Rand, a: number, b: number) => a + (b - a) * r();

/** Plays one round to its end. */
export function play(seed: number, set: Partial<Settings>, w: Way, on: "web" | "web-head" | "webxr" | "glasses", startedAt: string, felt?: Comfort, sound = false): { s: SessionJson; log: Log } {
  const r = rng(seed * 7 + 3), e = new PurnaEngine({ seed, ...set }), m = e.settings.side === "R" ? -1 : 1, log: Log = { found: [], broken: [], back: 0, again: 0, hints: [], pauses: 0, pausedS: 0, asked: 0, far: 0 };
  if (sound) { const played = soundCheckPlan(seed); e.setSoundCheck(scoreSoundCheck(played, played.map((x) => (r() < 0.7 ? x : r() < 0.5 ? null : x === "L" ? "R" : "L")), e.settings.side)); }
  let t = 0, from = 0, waited = 0;
  e.start(0);
  if (e.phase === "bisect") {
    const marks = r() < 0.15 ? 0 : r() < 0.2 ? 2 : 5, lean = between(r, -0.2, 0.3) * m;
    e.bisectLines().slice(0, marks).forEach((l, i) => { t += between(r, 1, 4); e.tick(t, 0); e.mark(t, i, (l.x0 + l.x1) / 2 + ((l.x1 - l.x0) / 2) * (lean + between(r, -0.05, 0.05))); });
    if (marks < 5) e.finish((t += 1)); else while (e.phase === "bisect") e.tick((t += 0.2), 0);
  }
  if (e.phase === "drift") {
    if (on !== "glasses") e.finish(t);
    else for (; e.phase === "drift"; t += 0.25) { const f = e.tick(t, 0); for (const d of f.drift ?? []) if (d.flicker && r() < 0.12) e.pinch(t, d.id, 0); if (r() < 0.004) e.pinch(t, 1000, 0); }
  }
  for (const space of ["near", "far"] as const) {
    if (e.phase !== space) continue;
    from = t; waited = 0;
    const items = e.items(space), whole = items.filter((i) => i.kind === "whole"), done = new Set<number>(), skip = new Set(whole.filter(() => r() < w.passed).map((i) => i.id)), near = space === "near";
    const fooled = items.filter((i) => i.kind === "chipped" && r() < (i.chip === "L" ? w.gapL : w.gapR)), luck = new Map(items.map((i) => [i.id, between(r, -4, 4)]));
    const wide = near ? 1 : 3, past = (i: Item) => (-m * i.x) / wide + luck.get(i.id)!;
    let yaw = 0, aim = 0, hinted = false, lastHint = -99, last = t, next = t + between(r, 0.3, 2.5), here = { x: m * 25, u: 0 }, brush: { at: number; id: number } | null = null, ended = false;
    const press = (at: number, it: Item) => {
      const known = near && (log.found.some((f) => f.id === it.id) ? "back" : log.broken.includes(it.id) ? "again" : null), got = e.pinch(at, it.id, yaw, on === "glasses" || on === "webxr" ? (r() < 0.9 ? "R" : "L") : undefined);
      if (got === "ignored") return;
      done.add(it.id);
      if (!near) { if (got === "lit") log.far++; return; }
      if (known === "back") log.back++; else if (known === "again") log.again++;
      else if (it.kind === "whole") { log.found.push({ id: it.id, t: at - from - waited, cued: hinted }); hinted = false; last = at; } else log.broken.push(it.id);
    };
    while (e.phase === space && !ended) {
      t += between(r, 0.03, 0.22);
      const f = e.tick(t, yaw);
      if (e.phase !== space) break;
      if (f.cue !== "none") { hinted = true; lastHint = t; if (near) log.hints.push({ t: t - from - waited, second: f.cue === "hint2", centre: !!f.cueCentre }); next = Math.min(next, t + between(r, 0.02, 1.8)); aim = m * between(r, 8, 24); }
      yaw += (aim - yaw) * 0.3 + between(r, -0.6, 0.6);
      if (brush && t >= brush.at) { const it = items.find((i) => i.id === brush!.id)!; if (!done.has(it.id)) press(t, it); brush = null; }
      if (near && r() < 0.0006) { const gone = between(r, 1, 400); e.pause(t); t += gone; e.resume(t); log.pauses++; log.pausedS += gone; waited += gone; next += gone; last += gone; lastHint += gone; continue; }
      if (near && on === "webxr" && r() < 0.0008) { const gone = between(r, 1, 15); e.hand(t, false); for (let k = 0; k < gone; k += 0.5) e.tick(t + k, yaw); t += gone; e.hand(t, true); log.asked++; waited += gone; next += gone; last += gone; lastHint += gone; continue; }
      if (t < next) continue;
      if (w.does === "stops" && t - from > 3) { e.finish(t); ended = true; break; }
      if (w.does === "nothing" || (w.does === "one" && log.found.length)) { if (t - from - waited > w.patience) { e.finish(t); ended = true; } next = t + 1; continue; }
      const helped = t - lastHint < 3.5, reach = helped ? w.helped : w.reach, open = (w.does === "broken" ? items.filter((i) => i.kind === "chipped") : [...whole, ...fooled]).filter((i) => !done.has(i.id) && !skip.has(i.id) && past(i) < reach);
      if (open.length) {
        const cost = (i: Item) => (w.tidy ? Math.floor((i.u + 30) / 10) * 100 + i.x : Math.hypot(i.x - here.x, i.u - here.u) + (helped ? -past(i) * 0.5 : 0)), it = open.reduce((a, b) => (cost(b) < cost(a) ? b : a));
        aim = yawFromForward(it.x, NEAR_FIELD.centerZ + it.u) / wide; yaw += (aim - yaw) * 0.7; here = it;
        press(t, it);
        const beside = r() < w.slip ? items.find((i) => i.kind === "chipped" && !done.has(i.id) && Math.hypot(i.x - it.x, i.u - it.u) < 11.5 * wide) : undefined;
        if (beside) brush = { at: t + between(r, 0.2, 1.4), id: beside.id };
        next = t + between(r, w.pace[0], w.pace[1]);
        continue;
      }
      if (t - last > w.patience && r() < 0.4) { e.finish(t); ended = true; break; }
      if (done.size && r() < w.again) { const id = pick(r, [...done]); press(t, items.find((i) => i.id === id)!); }
      aim = m * between(r, -20, Math.max(-5, w.reach));
      next = t + between(r, 0.8, 2.4);
    }
  }
  if (felt) e.setComfort(felt);
  const id = makeSessionId(Date.parse(startedAt), r()), s = on === "glasses" ? (e.report(startedAt, id) as SessionJson) : recordOf(e, startedAt, id, on);
  return { s, log };
}

/** A round as an app of last year kept it: without what was added since. */
function old(s: SessionJson, r: Rand): SessionJson {
  const n: SessionJson = JSON.parse(JSON.stringify(s)), broken = new Set(n.near.items.filter((i) => i.kind === "chipped").map((i) => i.id));
  n.near.revisits += n.near.events.filter((e) => e.r === "revisit" && broken.has(e.id)).length;
  delete n.near.cuedFinds; delete n.near.hands; delete n.cues.waits; delete n.cues.delayEndS; delete n.cues.centreTones; delete n.settings.cueMode; delete n.settings.adaptiveDelay; delete n.settings.bellVolume; delete n.settings.hand; delete n.settings.feedback; delete n.settings.alertTone; delete n.settings.large; delete n.settings.input;
  for (const e of n.near.events) delete e.cued;
  if (r() < 0.7) delete n.cues.firstHintS;
  if (r() < 0.5) { delete n.near.possibleSlips; delete n.head.attention; delete n.comfort; delete n.rest; for (const e of n.near.events) delete e.slip; }
  if (n.settings.side === "L" && r() < 0.5) delete n.settings.side;
  return n;
}

const ZONES = ["Asia/Kolkata", "Asia/Kolkata", "Asia/Kolkata", "Europe/London", "America/New_York", "Pacific/Auckland", "America/St_Johns", "Asia/Dubai", "UTC", "Pacific/Kiritimati"], NAMES = ["Papa", "Mummy", "Nani", "José", "Aunt Rosa", "Bhanushaliprasadbhai Jitendrabhai Mehta", "ba"];
/** The clocks changed in these nights of 2026: New York, London, Auckland. */
const NIGHTS = ["2026-03-08T06:30:00Z", "2026-11-01T05:30:00Z", "2026-03-29T00:30:00Z", "2026-10-25T00:30:00Z", "2026-04-04T14:00:00Z", "2026-09-26T13:30:00Z"];
type Calendar = "none" | "few" | "daily" | "sittings" | "away" | "midnight" | "clocks" | "day" | "newyear" | "long";

/** When the rounds were, oldest first (ms), and which days they belong to. */
function calendar(r: Rand, kind: Calendar, end: number): number[] {
  const out: number[] = [], hour = () => between(r, 0, 24) * 3_600_000, sitting = (at: number, n: number) => { let t = at; for (let i = 0; i < n; i++) { out.push(t); t += between(r, 60, 260) * 1000; } };
  if (kind === "few") for (let i = Math.ceil(r() * 3); i--; ) out.push(end - i * between(r, 0, 3) * DAY);
  if (kind === "day") sitting(end - 40 * 60_000, 1 + Math.ceil(r() * 9));
  if (kind === "daily" || kind === "away" || kind === "newyear") { const days = 3 + Math.floor(r() * 40), back = kind === "away" ? 14 + Math.floor(r() * 10) : 0, split = Math.floor(r() * days); for (let d = days; d--; ) if (r() < 0.75) sitting(end - (d + (d >= split ? back : 0)) * DAY - hour() / 8, r() < 0.8 ? 1 : 2 + Math.floor(r() * 2)); }
  if (kind === "sittings") { const days = 1 + Math.floor(r() * 14); for (let d = days; d--; ) if (r() < 0.8) sitting(end - d * DAY - hour() / 6, 1 + Math.floor(r() * 9)); }
  if (kind === "midnight") for (let d = 2 + Math.floor(r() * 12); d--; ) sitting(end - d * DAY + between(r, -12, 12) * 60_000, 1 + Math.floor(r() * 3));
  if (kind === "clocks") for (let d = 3 + Math.floor(r() * 12); d--; ) sitting(end - d * DAY + between(r, -3, 3) * 3_600_000, 1 + Math.floor(r() * 2));
  if (kind === "long") for (let d = 60 + Math.floor(r() * 60); d--; ) sitting(end - d * DAY - hour() / 8, 1 + Math.floor(r() * 4));
  return out.filter((t) => t <= end + 60_000).sort((a, b) => a - b);
}

export function family(seed: number, most = 400): Family {
  const r = rng(seed * 2654435 + 17), tz = pick(r, ZONES), kind: Calendar = r() < 0.03 ? "none" : pick(r, ["few", "daily", "daily", "daily", "sittings", "sittings", "away", "midnight", "clocks", "day", "newyear", "long"] as const);
  // The last round. Midnight is midnight where the page is read.
  const base = kind === "clocks" ? Date.parse(pick(r, NIGHTS)) + pick(r, [0, 1, 2, 5]) * DAY : kind === "newyear" ? Date.parse("2027-01-04T10:00:00Z") + between(r, -3, 6) * DAY : Date.parse("2026-12-24T10:00:00Z") + between(r, -200, 200) * DAY;
  const end = kind === "midnight" ? midnight(base, tz) : base, late = r() < 0.5 ? between(r, 0, 20) * 3_600_000 : r() < 0.7 ? between(r, 1, 9) * DAY : r() < 0.8 ? between(r, 9, 40) * DAY : -between(r, 0, 0.9) * DAY, now = end + late;
  const times = calendar(r, kind, end).slice(-most), n = times.length, first = times[0] ?? end, long = Math.max(DAY, end - first);
  // How they search: the same all the time, or changing from the first day to the last, with good days and bad ones, or suddenly worse.
  const side: Side = r() < 0.3 ? "R" : "L", turns = r() < 0.1 ? r() : 2, bad = r() < 0.15, reach = between(r, -20, 38), grows = r() < 0.4 ? between(r, -25, 25) : 0, both = r() < 0.2 ? between(r, 0, 0.35) : between(r, 0, 0.06), drops = r() < 0.12 ? 3 : 0, dropsAll = r() < 0.5, quick = between(r, 0.4, 1.8), object = r() < 0.15 ? between(r, 0.3, 0.9) : between(r, 0, 0.1), two = r() < 0.06;
  const device = pick(r, ["web", "web", "web", "web-head", "webxr", "glasses"] as const), other = r() < 0.2 ? pick(r, ["web", "webxr", "glasses"] as const) : device, setsLevel = pick(r, ["auto", "auto", "auto", "auto", "easy", "standard", "hard", "dense", "challenge", "any"] as const), checks = r() < 0.3 ? 0.12 : r() < 0.05 ? 1 : 0, feels = r() < 0.06 ? 1 : between(r, 0, 0.25), theme = pick(r, THEMES), large = r() < 0.15, cue = pick(r, ["both", "both", "both", "light", "sound"] as const), adaptive = r() < 0.75, simple = r() < 0.12, bisects = r() < 0.15, sounds = r() < 0.2 ? 0.2 : 0, tones = r() < 0.08, warm = r() < 0.15, wrongClock = r() < 0.04 ? (r() < 0.5 ? 365 : between(r, 60, 900)) * DAY : 0, dated = r() < 0.08;
  const rounds: SessionJson[] = [], logs = new Map<string, Log>(), dayLuck = new Map<string, number>(), lastDays = [...new Set(times.map((t) => dayIn(t, tz)))].slice(-drops);
  let form: CheckForm | null = null;
  times.forEach((at, i) => {
    const day = dayIn(at, tz), luck = dayLuck.get(day) ?? between(r, -7, 7), part = (at - first) / long, mine: Side = part > turns ? (side === "L" ? "R" : "L") : side, sick = drops && lastDays.includes(day), on = r() < 0.35 ? other : device, check = r() < checks;
    dayLuck.set(day, luck);
    const someone = two && r() < 0.5, far = someone ? 40 : reach + grows * part + luck + between(r, -3, 3) - (sick ? 16 : 0), odd = r() < 0.12;
    const w: Way = { reach: far, helped: far + between(r, 0, 25), pace: [quick, quick + between(r, 0.4, 2.5)], patience: r() < 0.4 ? 200 : between(r, 6, 45), passed: Math.min(0.9, both + (sick && dropsAll ? 0.4 : 0) + (bad ? between(r, 0, 0.2) : 0)), gapL: object, gapR: bad ? 0.3 : 0.02, again: between(r, 0, 0.3), slip: between(r, 0, 0.1), tidy: r() < 0.4, does: odd ? pick(r, ["stops", "nothing", "broken", "one"] as const) : "search" };
    const auto = nextRound("auto", rounds.slice(0, 5)), level: { preset: Preset; hintDelayS: number } = setsLevel === "auto" ? auto : { preset: setsLevel === "any" ? pick(r, ["easy", "standard", "hard", "dense"] as const) : setsLevel, hintDelayS: pick(r, [4, 6, 6, 10]) };
    if (check) form = nextForm(form);
    const felt: Comfort | undefined = r() < 0.12 ? undefined : r() < feels ? (r() < 0.6 ? "tired" : "dizzy") : "fine", clock = wrongClock && on !== device ? at - wrongClock : at;
    const set: Partial<Settings> = { ...level, side: mine, theme, large, cueMode: cue, adaptiveDelay: adaptive, alertTone: tones, bellVolume: pick(r, BELL_VOLUMES), feedback: simple ? "simple" : "replay", input: r() < 0.05 ? "dwell" : "pinch", hand: pick(r, ["L", "R", "either"] as const), bisect: bisects && r() < 0.5, ...(on === "glasses" ? { drift: r() < 0.3, far: r() < 0.3 } : {}), ...(check && form ? { check: form } : {}) };
    const played = play(Math.floor(r() * 1e6), set, w, on, new Date(clock).toISOString(), felt, r() < sounds);
    let s = played.s;
    if (warm && !check && on !== "glasses" && r() < 0.6) {
      // The things to follow before it, minutes ago; or on another day, when they'd stopped there.
      const f = new Following(i + 1, mine), stops = r() < 0.3 ? between(r, 2, 60) : 200, caught = between(r, 0, 1);
      for (let t = 0; t < stops && t < 165; t += 1) { const g = f.glowing(t); if (g && r() < caught * 0.4) f.touch(t, g.id); else if (r() < 0.01) f.touch(t, 999); }
      const ago = r() < 0.8 ? between(r, 5, 90) * 1000 : between(r, 0.2, 60) * 3_600_000, how: Comfort | undefined = r() < 0.75 ? "fine" : r() < 0.6 ? "dizzy" : r() < 0.5 ? "tired" : undefined;
      s = withFollowed(s, { ...f.result(stops, how), at: new Date(clock - ago).toISOString() });
    }
    if (dated && part < 0.6) s = old(s, r);
    s.summary = summarySentence(s);
    logs.set(s.sessionId, played.log);
    rounds.unshift(s);
  });
  rounds.sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt));

  const some = (p: number, from: number) => (r() < p ? new Date(Math.min(now, from + r() * Math.max(DAY, now - from))).toISOString() : null), choice = (at: string | null, stands: boolean): Plan | null => at && { preset: pick(r, ["easy", "standard", "hard", "dense", "challenge"] as const), hintDelayS: pick(r, [4, 6, 10]), side: r() < 0.9 ? side : side === "L" ? "R" : "L", cueMode: pick(r, ["both", "light", "sound"] as const), adaptiveDelay: r() < 0.8, bellVolume: "normal", feedback: "replay", check: !stands && r() < 0.3, follow: r() < 0.2, setAt: at };
  // A choice for the next round is used up by a round of its kind that came after it.
  const given = choice(some(0.25, end - 2 * DAY), false), once = given && rounds.some((s) => s.startedAt >= given.setAt && !!s.settings.check === !!given.check) ? null : given, every = choice(some(0.25, first), true), next = nextOf(once, every, rounds, now);
  const KINDS: NoticedKind[] = ["plate", "bumped", "person", "dressing", "reading", "pills"], often = r() < 0.4 ? 0 : between(r, 0.05, 0.9), noticed: NoticedDay[] = [];
  for (let d = 0; d < 60; d++) if (r() < often) { const kinds = KINDS.filter(() => r() < 0.2); noticed.push({ day: dayIn(now - d * DAY, tz), kinds: kinds.length ? kinds : ["none"] }); }
  const notes: Note[] = [some(0.4, end - 5 * DAY), some(0.3, first)].filter((x): x is string => !!x).sort().reverse().map((at, i) => ({ id: `n_${i}`, text: "A round a day is plenty.", createdAt: at, mine: i === 0 }));
  return {
    seed, tz, now, name: pick(r, NAMES), rounds, logs, noticed: noticed.filter((x, i, all) => i === 0 || all[i - 1].day !== x.day), notes, once, every, plan: next.plan, standing: next.standing, expiresAt: new Date(now + (r() < 0.2 ? between(r, 0, 3) : between(r, 3, 90)) * DAY).toISOString(), createdAt: new Date(first - DAY).toISOString(),
    amount: ((at) => at && { minutes: pick(r, [5, 10, 15, 20, 30]), days: 1 + Math.floor(r() * 7), setAt: at })(some(0.25, first)),
  };
}

const formats = new Map<string, Intl.DateTimeFormat>();
/** The calendar day in a place, "2026-12-24": asked of the calendar itself, not worked out from hours. */
export function dayIn(at: number, tz: string): string {
  let f = formats.get(tz);
  if (!f) formats.set(tz, (f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" })));
  return f.format(at);
}
/** The midnight there that's nearest. */
function midnight(at: number, tz: string): number { let t = at; const day = dayIn(at, tz); while (dayIn(t, tz) === day) t += 3_600_000; for (let step = 1_800_000; step >= 1000; step /= 2) if (dayIn(t - step, tz) !== day) t -= step; return t; }
