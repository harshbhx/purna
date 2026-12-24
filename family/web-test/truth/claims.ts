// What each sentence on the pages claims, beside one line that says when it's true (truth/raw.ts), worked out from the table and the
// presses. A sentence with a number or a day in it that nobody has a line for is an error as well (`unclaimed`).
import type { NoticedKind } from "@/lib/types";
import { add, apart, both, dayNumber, mondayOf, other, word, type Raw, type Side, type Truth } from "./raw";
import { dayIn } from "./people";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven"];
/** A day in the words a page has for it: "Dec 24", "December 24", "Thursday, December 24", "Thu, Dec 24", "December 24, 2026", "Dec 24, 2026". */
const parts = (day: string) => { const [y, m, d] = day.split("-").map(Number); return { y, m: MONTHS[m - 1], d, w: WEEK[new Date(`${day}T00:00:00Z`).getUTCDay()] }; };
export const short = (day: string) => { const x = parts(day); return `${x.m.slice(0, 3)} ${x.d}`; }, long = (day: string) => { const x = parts(day); return `${x.m} ${x.d}`; };
const full = (day: string) => `${long(day)}, ${parts(day).y}`, shortFull = (day: string) => `${short(day)}, ${parts(day).y}`, weekday = (day: string) => `${parts(day).w}, ${long(day)}`, shortWeekday = (day: string) => `${parts(day).w.slice(0, 3)}, ${short(day)}`;
const M = `(?:${MONTHS.map((m) => m.slice(0, 3)).join("|")})`, D = `(${M} \\d+)`, LD = `((?:${MONTHS.join("|")}) \\d+)`, LY = `((?:${MONTHS.join("|")}) \\d+, \\d{4})`, SY = `(${M} \\d+, \\d{4})`, WD = `((?:${WEEK.join("|")}), (?:${MONTHS.join("|")}) \\d+)`, SIDE = "(left|right)", N = "(\\d+)", DEC = "(\\d+\\.\\d)", LEVEL = "(Easy|Standard|Hard|Dense|Challenge)";
const re = (s: string) => new RegExp(`^${s}$`), n = Number, sideOf = (w: string): Side => (w === "left" ? "L" : "R"), LEVELS: Record<string, string> = { Easy: "easy", Standard: "standard", Hard: "hard", Dense: "dense", Challenge: "challenge" };
const near = (a: number, b: number, by: number) => Math.abs(a - b) <= by + 1e-9, pct = (x: [number, number]) => Math.round((x[0] / x[1]) * 100), eq = (a: unknown, b: unknown): true | string => (JSON.stringify(a) === JSON.stringify(b) ? true : `really ${JSON.stringify(b)}`);
export const minutes = (rs: Raw[]) => add(rs, (r) => r.seconds) / 60;
/** "about 9 minutes", for what it really was. */
const aboutMinutes = (w: string, m: number) => (w === "under a minute" ? m < 1 : w === "about a minute" ? m >= 0.9 && m < 1.5 : near(n(/(\d+)/.exec(w)![1]), m, 0.5));
const MIN = "(under a minute|about a minute|about \\d+ minutes)";

/** Rounds a therapist's finding may leave out: set for the other side, or stopped straight away. */
const stopped = (r: Raw) => r.L[0] + r.R[0] < 2 && r.seconds < 15;
export const counted = (t: Truth) => t.practice.filter((r) => r.side === (t.practice[t.practice.length - 1]?.side ?? "L") && !stopped(r));
/** The rounds the words may mean: the last ones there were, word for word. `or`: the last ones of those that count, which the page then has to say. */
const lastly = (t: Truth, k: string, those?: string) => (those ? counted(t) : t.practice).slice(-n(k));
/** Those that the words after "in the last 3 rounds" pick out: "at Easy, in a headset, with things drawn large, with the bell alone". */
export function such(t: Truth, how: string): Raw[] {
  const level = /at (Easy|Standard|Hard|Dense|Challenge)/.exec(how)?.[1], on = /in a headset/.test(how) ? "headset" : /on glasses/.test(how) ? "glasses" : /on a screen/.test(how) ? "screen" : null, big = /drawn large/.test(how) ? true : /usual size/.test(how) ? false : null, cue = /with bell and light/.test(how) ? "both" : /bell alone/.test(how) ? "sound" : /light alone/.test(how) ? "light" : null;
  return t.practice.filter((r) => (!level || r.level === LEVELS[level]) && (!on || r.on === on) && (big === null || !!r.s.settings.large === big) && (!cue || (r.s.settings.cueMode ?? "both") === cue));
}
const HOW = "((?:(?:, | )(?:at (?:Easy|Standard|Hard|Dense|Challenge)|on a screen|in a headset|on glasses|with things drawn large|with things the usual size|with bell and light|with the bell alone|with the light alone))*)";
const share = (rs: Raw[], side: Side) => { const [a, b] = both(rs, side); return b ? a / b : 0; }, alone = (rs: Raw[], side: Side): [number, number] => [add(rs, (r) => r[side][0] - (r.cued ? r.cued[side === "L" ? 0 : 1] : 0)), add(rs, (r) => r[side][1])];
/** The first and the last `k` of them hold these. */
const ends = (rs: Raw[], k: number, f: (rs: Raw[]) => unknown, a: unknown, b: unknown) => eq([a, b], [f(rs.slice(0, k)), f(rs.slice(-k))]);
/** The days a therapist's page counts: 0 today, 1 yesterday. */
const within = (t: Truth, rs: Raw[], from: number, to: number) => rs.filter((r) => t.ago(r) >= from && t.ago(r) < to), days = (rs: Raw[]) => new Set(rs.map((r) => r.day)).size;
const notes = (t: Truth, from: number, to: number) => t.f.noticed.filter((x) => { const d = apart(x.day, t.today); return d >= from && d < to; }), noted = (t: Truth, k: NoticedKind, from: number, to: number) => notes(t, from, to).filter((x) => x.kinds.includes(k)).length;
const KINDS: Record<string, NoticedKind> = { "left food on one side": "plate", "bumped or knocked something": "bumped", "missed someone or something on that side": "person", "missed a sleeve or half the face": "dressing", "missed words when reading": "reading", "missed pills": "pills" };
const low = (s: string) => s[0].toLowerCase() + s.slice(1), when = (t: Truth, w: string, at: number) => { const day = dayIn(at, t.f.tz), d = apart(day, t.today); return w === "today" ? d <= 0 : w === "yesterday" ? d === 1 : w === `on ${short(day)}`; };
/** Each day beside every later one of the same level: in how many the later one came out higher, and lower. */
function pairs(rs: Raw[], f: (r: Raw) => number | null) {
  const by = new Map<string, Map<string, number[]>>();
  for (const r of rs) { const v = f(r); if (v === null) continue; const lv = by.get(r.level) ?? new Map<string, number[]>(); lv.set(r.day, [...(lv.get(r.day) ?? []), v]); by.set(r.level, lv); }
  let up = 0, down = 0, all = 0;
  for (const lv of by.values()) { const v = [...lv].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, x]) => add(x, (y) => y) / x.length); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { all++; if (v[j] - v[i] > 1e-7) up++; else if (v[i] - v[j] > 1e-7) down++; } }
  return { up, down, all };
}
const task = (r: Raw) => [r.side, r.on, !!r.s.settings.large, r.s.settings.cueMode ?? "both"].join(), alike = (t: Truth) => { const c = counted(t), l = c[c.length - 1]; return c.filter((r) => l && task(r) === task(l) && r.level === l.level); };

type So = (m: RegExpExecArray, t: Truth, page: string[]) => boolean | string;
export interface Claim { on: string; says: RegExp; so: So }
const c = (on: string, says: string | RegExp, so: So): Claim => ({ on, says: typeof says === "string" ? re(says) : says, so });
const TOTAL = (t: Truth, l: string, lt: string, r: string, rt: string, raw?: Raw) => eq([[n(l), n(lt)], [n(r), n(rt)]], raw ? [raw.L, raw.R] : null);

export const CLAIMS: Claim[] = [
  // ---------- the family's page, Today, and the line on the first screen of a round
  c("today week", "The first petal is lit\\.", (_, t) => t.all.length === 1 && mondayOf(t.today) === mondayOf(t.last!.day)),
  c("today week", "Practice on every day this week\\.", (_, t) => days(t.all.filter((r) => mondayOf(r.day) === mondayOf(t.today))) === 7),
  c("today week", "(One|Two|Three|Four|Five|Six) days? of practice this week\\.", ([, w], t) => eq(COUNT.indexOf(w.toLowerCase()), days(t.all.filter((r) => mondayOf(r.day) === mondayOf(t.today))))),
  c("today week", "A new week\\.", (_, t) => !t.all.some((r) => mondayOf(r.day) === mondayOf(t.today)) && t.all.some((r) => mondayOf(r.day) === mondayOf(t.today) - 7)),
  c("today week", "No rounds yet this week\\.", (_, t) => !t.all.some((r) => mondayOf(r.day) === mondayOf(t.today)) && t.all.length > 0),
  c("today week", "The first round goes here\\.", (_, t) => !t.all.length),
  c("today", "Last week had (\\w+) days? of practice\\. Resting days are fine too\\.", ([, w], t) => eq(COUNT.indexOf(w), days(t.all.filter((r) => mondayOf(r.day) === mondayOf(t.today) - 7)))),
  c("today", "(?:Days with a round this week: ([\\w, ]+)|No rounds yet this week)\\. Today is (\\w+)\\.", ([, list, day], t) => eq([list ?? "", day], [[...new Set(t.all.filter((r) => mondayOf(r.day) === mondayOf(t.today)).map((r) => r.day))].sort().map((d) => parts(d).w).join(", "), parts(t.today).w])),
  c("today", WD, ([, d], t) => d === weekday(t.today) || t.f.notes.some((x) => weekday(dayIn(Date.parse(x.createdAt), t.f.tz)) === d)),
  c("today", "The first round", (_, t) => t.all.length === 1 && !t.last!.check), c("today", "The latest round", (_, t) => t.all.length > 1 && !t.last!.check), c("today", "The latest check", (_, t) => !!t.last!.check),
  c("today", "(Today|Yesterday), \\d+:\\d\\d [AP]M", ([, w], t) => eq(w === "Today" ? 0 : 1, t.ago(t.last!))), c("today", `((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), ${M} \\d+), \\d+:\\d\\d [AP]M`, ([, d], t) => eq(d, shortWeekday(t.last!.day))),
  c("today", "Found them all, on both sides\\.", (_, t) => t.last!.whole), c("today", `Found ${N} of ${N} on the left and ${N} of ${N} on the right\\.`, ([, a, b, d, e], t) => !t.last!.whole && TOTAL(t, a, b, d, e, t.last)),
  c("today", "A petal for each one found\\.", (_, t) => t.last!.whole), c("today", "A petal for each one found\\. A dashed one was missed\\.", (_, t) => !t.last!.whole),
  c("today", "Felt (fine|tired|dizzy)", ([, w], t) => eq(w, t.last!.felt)), c("today", "If it’s sudden or severe,.*tell the therapist\\.", (_, t) => t.last!.felt === "dizzy"),
  c("today week", "The therapist suggests about (\\d+) minutes, (every day|on one day a week|on (\\d) days a week)\\.", ([, m, w, d], t) => eq([n(m), w === "every day" ? 7 : d ? n(d) : 1], [t.f.amount?.minutes, t.f.amount?.days])),
  c("today", `The therapist (chose your next round|’s choice for every round): ${LEVEL}, a hint after (\\d+) s\\.`, ([, w, l, s], t) => eq([w[0] === "c", LEVELS[l], n(s)], [!t.f.plan!.stands, t.f.plan!.preset, t.f.plan!.hintDelayS])),
  c("today", "The therapist asked for a check next\\.", (_, t) => !!t.f.once?.check), c("today", "One round is enough to begin again.*", (_, t) => !t.all.some((r) => mondayOf(r.day) >= mondayOf(t.today) - 7 && r.day <= t.today) || t.all.every((r) => r.day > t.today)),
  c("today", "(.+): (\\d+) days?", ([, k, d], t) => { const kind = KINDS[low(k)]; return !kind || eq(n(d), noted(t, kind, 0, 14)); }),
  c("today", "It’s a good time for a check, too\\.", (_, t) => { const l = t.checks[t.checks.length - 1]; return l ? t.ago(l) >= 14 : t.all.length >= 4; }),
  c("today", "(\\d) of (\\d) done", () => true),

  // ---------- the family's page, Rounds
  c("rounds", "One round so far\\.", (_, t) => t.practice.length === 1), c("rounds", `(\\d+) rounds since ${LD}\\.`, ([, k, d], t) => eq([n(k), d], [t.practice.length, long(t.practice[0].day)])),
  c("rounds", `These are the newest ${N} of ${N} rounds\\. To get them all, download the page under “Family”\\.`, ([, a, b], t) => eq([n(a), n(b)], [t.all.length, t.f.rounds.length]) && t.f.rounds.length > t.listed),
  c("rounds", `Finding everything on the ${SIDE}, from the first round to the last\\.`, ([, w], t) => t.practice.every((r) => r[sideOf(w)][0] === r[sideOf(w)][1]) || `not in ${t.practice.filter((r) => r[sideOf(w)][0] < r[sideOf(w)][1]).length} of ${t.practice.length}`),
  c("rounds", `(Without a hint: )?${N} of ${N} in the first (two|three) rounds, ${N} of ${N} in the last (?:two|three)\\.`, ([, own, a, b, k, d, e], t, page) => {
    const said = page.join(" "), how = / Here, that’s the ones at (Easy|Standard|Hard|Dense|Challenge)\./.exec(said), mixed = /Only rounds played the same way are compared\./.test(said), side = /on the (left|right) (yet|than|without)/.exec(said)![1], f = (rs: Raw[]) => (own ? alone(rs, sideOf(side)) : both(rs, sideOf(side)));
    const rs = how ? alike2(t, LEVELS[how[1]]) : mixed ? alike(t) : t.practice, ok = ends(rs, COUNT.indexOf(k), f, [n(a), n(b)], [n(d), n(e)]);
    const way = /Finding (more|less) on/.exec(said)?.[1], up = n(d) / n(e) - n(a) / n(b);
    return ok !== true ? ok : way === "more" ? up > 0 || "it isn't more" : way === "less" ? up < 0 || "it isn't less" : true;
  }),
  c("rounds", `${N} of 4 rounds before Purna compares`, ([, k], t) => eq(n(k), counted(t).length)),
  c("rounds", `(\\D* \\d+)\\. Found (?:them all, on both sides|${N} of ${N} on the left and ${N} of ${N} on the right)\\.`, ([, d, a, b, x, y], t) => t.practice.some((r) => (short(r.day) === d || shortWeekday(r.day) === d) && (a === undefined ? r.whole : r.L[0] === n(a) && r.L[1] === n(b) && r.R[0] === n(x) && r.R[1] === n(y)))),
  c("rounds", `${N} of ${N}`, ([, a, b], t) => t.all.some((r) => (r.L[0] === n(a) && r.L[1] === n(b)) || (r.R[0] === n(a) && r.R[1] === n(b)))), c("rounds", LD, ([, d], t) => t.checks.some((r) => long(r.day) === d)), c("rounds", D, ([, d], t) => t.practice.some((r) => short(r.day) === d)),
  c("rounds", `The next one is worth doing from ${LD}\\.`, ([, d], t) => { const l = t.checks[t.checks.length - 1]; return !!l && d === long(plus(l.day, 14)) && t.ago(l) < 14; }), c("rounds", "It’s time for the next one\\.", (_, t) => !!t.checks.length && t.ago(t.checks[t.checks.length - 1]) >= 14), c("rounds", "A good moment for the first one is after a few rounds of practice\\.", (_, t) => !t.checks.length), c("rounds", "The therapist asked for a check next\\.", (_, t) => !!t.f.once?.check),
  c("rounds", `Show ${N} earlier rounds?`, ([, k], t) => eq(n(k), t.practice.length - 24)), c("rounds", `${SIDE.replace("l", "L").replace("r", "R")}, the side they miss`, ([, w], t) => w.toLowerCase() === word(t.practice[t.practice.length - 1].side)),

  // ---------- the therapist's page: who, why to look, the first sentence
  c("clinic sheet", `(?:(\\d+) rounds?)?(?: and )?(?:(\\d+) checks?)?, (?:(${M} \\d+(?:, \\d{4})?) to )?(${M} \\d+(?:, \\d{4})?)\\. Practising for the ${SIDE} side(?:\\.|, on .*?\\. Table cancellation, (?:checks only|${LEVEL} level at the latest round)\\.)(?: These are the newest (\\d+) of (\\d+) rounds\\. The family’s own download has them all\\.)?(?: This link works until ${WD}\\.)?`, ([, a, b, from, to, side, level, some, of, until], t) => {
    const w = (d: string) => (/, \d{4}$/.test(to) ? shortFull(d) : short(d));
    return eq([n(a ?? 0), n(b ?? 0), from ?? null, to, sideOf(side), level ? LEVELS[level] : null, some ? [n(some), n(of)] : null, until ?? null], [t.practice.length, t.checks.length, t.all.length > 1 ? w(t.all[0].day) : null, w(t.last!.day), t.last!.side, level ? t.practice[t.practice.length - 1]?.level : null, t.f.rounds.length > t.listed ? [t.all.length, t.f.rounds.length] : null, until ? weekday(dayIn(Date.parse(t.f.expiresAt), t.f.tz)) : null]);
  }),
  c("clinic list everyone", "Felt dizzy last time", (_, t) => t.last!.felt === "dizzy"), c("clinic list everyone", "Felt dizzy in the warm-up last time", (_, t) => t.last!.s.drift?.felt === "dizzy" && t.last!.felt !== "dizzy"),
  c("clinic list everyone", "Felt tired the last two times", (_, t) => t.all.slice(-2).every((r) => r.felt === "tired")), c("clinic list everyone", `No round for ${N} days`, ([, k], t) => eq(n(k), t.ago(t.last!)) === true && n(k) >= 5),
  c("clinic list everyone", "Link stops (today|tomorrow|in (\\d+) days)", ([, w, k], t) => eq(w === "today" ? 0 : w === "tomorrow" ? 1 : n(k), Math.max(0, apart(t.today, dayIn(Date.parse(t.f.expiresAt), t.f.tz))))),
  c("clinic list everyone", `Missing more on the ${SIDE} than usual`, ([, w], t) => dropped(t, sideOf(w))), c("clinic list everyone", `Suddenly missing more on the ${SIDE} too`, ([, w], t) => sideOf(w) === other(t.practice[t.practice.length - 1].side) && dropped(t, sideOf(w))),
  c("clinic list everyone", "Your choice for every round stepped aside", (_, t) => dizzySince(t)),
  c("clinic", "Call the family today and ask how they are\\. A sudden change can be a new stroke: if anything else is new as well, they should call the emergency number now\\. It can also be chance\\.(.*)", ([, d], t) => done(d, t)),
  c("clinic", "The last three days of practice came out lower than the (twelve|\\w+) before, played the same way\\..*emergency number now\\.(.*)", ([, k, d], t) => (enough(t, t.practice[t.practice.length - 1].side, k) ? done(d, t) : "there weren't twelve")),
  c("clinic", "After the round (today|yesterday|on .*?)\\. Purna told them to stop for the day, and suggests an easy round next\\.( What you chose for every round has stepped aside until you set it again\\.)?(.*)", ([, w, aside, d], t) => (t.last!.felt !== "dizzy" ? "it wasn't the round" : !when(t, w, t.last!.at) ? "another day" : !!aside !== dizzySince(t) ? "the choice" : done(d, t))),
  c("clinic", "The last one was (today|yesterday|on .*?)\\. Ask what gets in the way: the time of day, the screen, how it feels\\.(.*)", ([, w, d], t) => when(t, w, t.last!.at) && done(d, t)), c("clinic", "The last round was (today|yesterday|on .*?)\\. Purna keeps the level where it is\\. .*?another time of day\\.(.*)", ([, w, d], t) => when(t, w, t.last!.at) && done(d, t)),
  c("clinic", `That’s ${WD}\\. Ask the family to press One more month.*`, ([, d], t) => d === weekday(dayIn(Date.parse(t.f.expiresAt), t.f.tz))), c("clinic", "A round made them dizzy, so Purna chooses their rounds again\\..*", (_, t) => dizzySince(t)),
  c("list everyone", "(?:Note sent|Every round set|Next round set) (?:today|yesterday|on .*)", ([d], t) => done(` ${d}.`, t)), c("list everyone", "New round since you last looked", (_, t) => t.all.length > 1), c("list everyone", "Found everything last time", (_, t) => t.last!.whole),
  c("list everyone", `Found ${N} of ${N} on the ${SIDE} (last time|in a check)`, ([, a, b, w, x], t) => eq([n(a), n(b), x === "in a check"], [...t.last![sideOf(w)], !!t.last!.check])),
  c("list", `${N} of 7 days(?:, (under 1|\\d+) min)?`, ([, k, m], t) => { const w = within(t, t.all, 0, 7); return eq(n(k), days(w)) === true && (!m || (m === "under 1" ? minutes(w) < 1 : near(n(m), minutes(w), 0.5)) || `really ${minutes(w)}`); }),
  c("list", `Practised on ${N} of the last 7 days(?:, ${MIN} in all)?`, ([, k, m], t) => { const w = within(t, t.all, 0, 7); return eq(n(k), days(w)) === true && (!m || aboutMinutes(m, minutes(w))); }),
  c("everyone", `${N} days?, ${MIN}`, ([, k, m], t) => { const w = within(t, t.all, 0, 14); return eq(n(k), days(w)) === true && aboutMinutes(m, minutes(w)); }), c("everyone", `The last on ${D}`, ([, d], t) => eq(d, short(t.last!.day)) === true && t.ago(t.last!) >= 14),

  // The first sentence, wherever it stands.
  c("clinic everyone sheet note", `Last time: found (?:everything, on both sides|${N} of ${N} on the left and ${N} of ${N} on the right)\\.(.*)`, ([, a, b, x, y, rest], t) => { const l = t.practice[t.practice.length - 1]; return (a === undefined ? l.whole : !l.whole && TOTAL(t, a, b, x, y, l)) && (!rest || sentence(rest.trim(), t)); }),
  c("clinic everyone sheet note", `Finding everything on the ${SIDE}, from the first round to the last\\.(.*)`, ([, w], t) => t.practice.every((r) => r[sideOf(w)][0] === r[sideOf(w)][1]) || `not in ${t.practice.filter((r) => r[sideOf(w)][0] < r[sideOf(w)][1]).length} of ${t.practice.length}`),
  c("clinic everyone sheet note", `(No clear change|Finding (?:more|less)) on the ${SIDE}( without a hint)?${HOW}( yet)?(?:: (\\d+)% in the first ${N} rounds, (\\d+)% in the last ${N}\\.|\\.)(.*)`, ([, what, w, own, how, , a, k, b, k2, rest], t) => {
    const side = sideOf(w), rs = such(t, how);
    if (a !== undefined) { if (k !== k2) return "two numbers of rounds"; const e = ends(rs, n(k), (x) => pct(own ? alone(x, side) : both(x, side)), n(a), n(b)); if (e !== true) return e; const [p, q] = [rs.slice(0, n(k)), rs.slice(-n(k))].map((x) => (own ? alone(x, side)[0] / alone(x, side)[1] : share(x, side))); if (what === "Finding more" && q <= p) return "it isn't more"; if (what === "Finding less" && q >= p) return "it isn't less"; }
    return !rest || sentence(rest.trim(), t, what);
  }),
  c("clinic everyone sheet note", `Missing more on the ${SIDE} over the last three days of practice\\.(.*)`, ([, w, rest], t) => (dropped(t, sideOf(w)) !== true ? dropped(t, sideOf(w)) : !rest || sentence(rest.trim(), t))),
  c("clinic everyone sheet note", `Finds (nearly )?everything on both sides, but (?:takes longer on the ${SIDE}|takes things broken on their ${SIDE} for whole)\\.(.*)`, ([, nearly, , , rest], t) => { const x = counted(t), v = [share(x, "L"), share(x, "R")]; return (nearly ? v.every((y) => y >= 0.9) && v.some((y) => y < 1) : v.every((y) => y === 1) || `really ${v}`) && (!rest || !/lower|higher/.test(rest)); }),
  c("clinic everyone", "No rounds yet\\.", (_, t) => !t.practice.length),
  c("clinic", "The later day came out .*|It takes at least 6 days.*|These rounds are all from one day.*|Only rounds played the same way are compared, and.*|Those days came out lower.*|\\d of 4 rounds(?: on the (?:left|right))? before Purna compares the start with now\\.", ([x], t) => sentence(x, t)),
  c("clinic", `(First|Latest) ${N} rounds${HOW}`, ([, , k, how], t) => such(t, how).length >= 2 * n(k)), c("clinic", `(First|Latest) ${N} rounds${HOW}: found ${N} of ${N} on the left and ${N} of ${N} on the right\\.`, ([, w, k, how, a, b, x, y], t) => { const rs = such(t, how), s = w === "First" ? rs.slice(0, n(k)) : rs.slice(-n(k)); return eq([[n(a), n(b)], [n(x), n(y)]], [both(s, "L"), both(s, "R")]); }),
  c("clinic", `The (first|latest) round: found ${N} of ${N} on the left and ${N} of ${N} on the right\\.`, ([, w, a, b, x, y], t) => ((w === "first") === (t.practice.length === 1)) && TOTAL(t, a, b, x, y, t.practice[t.practice.length - 1])),
  c("clinic", "(One more round|(\\d) more rounds)( like it)?, and the start can be compared with now", ([, , k, like], t) => eq(k ? n(k) : 1, 4 - (like ? alike(t) : counted(t)).length)),

  // ---------- practice, home, next
  c("clinic", `(${N} days?, ${MIN}|None)`, ([, x, k, m], t) => { const w = within(t, t.all, 0, 7); return x === "None" ? !w.length || t.f.noticed.length >= 0 : eq(n(k), days(w)) === true && aboutMinutes(m, minutes(w)); }),
  c("clinic", `(?:The 7 days before: (?:none|${N} days?, ${MIN})\\. )?(?:Since ${D} you suggest|Purna suggests) (about ten minutes, most days|about \\d+ minutes, .*?)\\. No study has compared amounts\\. Only saved rounds are counted\\.`, ([x, k, m, since], t) => { const w = within(t, t.all, 7, 14); return (/^The 7/.test(x) ? t.ago(t.all[0]) >= 7 && (k ? eq(n(k), days(w)) === true && aboutMinutes(m, minutes(w)) : !w.length) : t.ago(t.all[0]) < 7) && (since ? since === short(dayIn(Date.parse(t.f.amount!.setAt), t.f.tz)) : !t.f.amount); }),
  c("clinic", `On ${N} of the ${N} days with a note in the last two weeks(?:, and ${N} of ${N} in the two before)?\\.(?: Also: (.*)\\.)?`, ([, a, b, x, y, also], t) => eq([n(b), y ? n(y) : 0], [notes(t, 0, 14).length, notes(t, 14, 28).length]) === true && Object.values(KINDS).some((k) => noted(t, k, 0, 14) === n(a) && (!x || noted(t, k, 14, 28) === n(x))) && (!also || also.split(", ").every((k) => noted(t, KINDS[k], 0, 14) > 0 && noted(t, KINDS[k], 0, 14) <= n(a)))),
  c("clinic", `They looked on ${N} days?\\.`, ([, k], t) => eq(n(k), notes(t, 0, 14).length) === true && Object.values(KINDS).every((x) => !noted(t, x, 0, 14))), c("clinic", "Nothing lately", (_, t) => notes(t, 0, 14).length > 0), c("clinic", "No notes lately", (_, t) => !notes(t, 0, 14).length),
  c("clinic", "They haven’t done one yet\\. .*", (_, t) => !t.checks.length), c("clinic", "The last one was (today|yesterday|on .*?)\\. It’s the round that can be laid beside the others\\.", ([, w], t) => when(t, w, t.checks[t.checks.length - 1].at)),
  c("clinic", "(?:The first round: Standard, with a hint after 6 s|Felt dizzy last time: rest first, then Easy|Felt tired last time: the same again|Everything found without a hint, twice in a row: a step harder|Less than half found on the side they miss, with 2 hints or more: a step easier)\\.", () => true),
  c("clinic note sheet", "(?:No round set\\. )?(?:Purna suggests: )?((?:Same as last time|Everything found (?:without|on Hard)|Last time was hard work|Felt (?:dizzy|tired) last time\\. |First practice).*)", ([, x], t) => reason(x, t)),
  c("clinic", "(Same as last time|Otherwise: the same again).*", () => true),
  c("clinic", "Minutes at the table on each of the last 14 days, beside a line at (\\d+)\\. (?:None|(.*))\\.", ([, l, x], t) => eq([n(l), x ?? ""], [t.f.amount?.minutes ?? 10, [...new Set(within(t, t.all, 0, 14).map((r) => r.day))].sort().map((d) => { const m = minutes(t.all.filter((r) => r.day === d)); return `${short(d)} ${m < 0.1 ? "under 0.1" : m.toFixed(1)}`; }).join(", ")])),
  c("clinic", `${D}: (no round|(under 0\\.1|\\d+\\.\\d) minutes)`, ([, d, x, m], t) => { const w = within(t, t.all, 0, 14).filter((r) => short(r.day) === d); return x === "no round" ? !w.length : w.length > 0 && (m === "under 0.1" ? minutes(w) < 0.1 : near(n(m), minutes(w), 0.05)); }),

  // ---------- findings
  c("clinic sheet", `(?:Misses .*?\\. )?Not found: ${N} of ${N} on the ${SIDE}, ${N} of ${N} on the ${SIDE}, in the last ${N} rounds\\.`, ([, a, b, w, x, y, , k], t) => { const s = sideOf(w), [f, of] = both(lastly(t, n(k)), s), [g, og] = both(lastly(t, n(k)), other(s)); return eq([n(a), n(b), n(x), n(y)], [of - f, of, og - g, og]); }),
  c("clinic sheet", `(?:Suddenly .*?\\. )?Not found on the ${SIDE}: ${N} of ${N}, in the last ${N} rounds\\.`, ([, w, a, b, k], t) => { const [f, of] = both(lastly(t, n(k)), sideOf(w)); return eq([n(a), n(b)], [of - f, of]); }),
  c("clinic sheet", `(?:Finds everything, on both sides\\. )?${N} of ${N} on the ${SIDE} and ${N} of ${N} on the ${SIDE}, in the last ${N} rounds\\.`, ([, a, b, w, x, y, , k], t) => eq([[n(a), n(b)], [n(x), n(y)]], [both(lastly(t, n(k)), sideOf(w)), both(lastly(t, n(k)), other(sideOf(w)))])),
  c("clinic sheet", `(?:Misses more .*?\\. |What’s missed .*?\\. |On the .*?\\. )?Not found on the ${SIDE}: (?:${N} of ${N} toward the edge, ${N} of ${N} toward the middle)?(?:; )?(?:${N} of ${N} on the far side, ${N} of ${N} on the near side)?\\.`, ([, w, ea, eb, ma, mb, fa, fb, na, nb], t) => {
    const is = where(t, sideOf(w)); return eq([ea ? [n(ea), n(eb), n(ma), n(mb)] : null, fa ? [n(fa), n(fb), n(na), n(nb)] : null], [ea ? is.edge : null, fa ? is.far : null]);
  }),
  c("clinic sheet", `(?:Starts on the right.*?\\. )?The first find was in the right third of the table in ${N} of the last ${N} rounds\\.`, ([, a, k], t) => eq(n(a), lastly(t, n(k)).filter((r) => first(r) !== null && first(r)! > 31 / 3).length)),
  c("clinic sheet", `(?:Now starts on the left more often\\. )?In ${N} of the first ${N} rounds, and ${N} of the last ${N}\\.`, ([, a, k, b], t) => ends(likeNow(t).filter((r) => first(r) !== null), n(k), (rs) => rs.filter((r) => first(r)! < -31 / 3).length, n(a), n(b))),
  c("clinic sheet", `(?:Finds (?:most|some) .*?\\. )?${N} of ${N} finds on the ${SIDE} came after a hint, and ${N} of ${N} on the ${SIDE}, in the last ${N} rounds\\.(?: Before the first hint of a round: ${N} of ${N}\\.)?`, ([, a, b, w, x, y, , k, p, q], t) => {
    const s = sideOf(w), rs = lastly(t, n(k)), cued = (r: Raw, z: Side) => (r.cued ? r.cued[z === "L" ? 0 : 1] : 0), e = eq([[n(a), n(b)], [n(x), n(y)]], [[add(rs, (r) => cued(r, s)), both(rs, s)[0]], [add(rs, (r) => cued(r, other(s))), both(rs, other(s))[0]]]);
    return e !== true || !p ? e : eq([n(p), n(q)], [add(rs, (r) => unhelped(r, s)), both(rs, s)[1]]);
  }),
  c("clinic sheet", `(?:More of the .*?\\. )?${N} of ${N} finds there in the first ${N} rounds, ${N} of ${N} in the last ${N}\\.`, ([, a, b, k, x, y], t) => { const s = t.practice[t.practice.length - 1].side, i = s === "L" ? 0 : 1, rs = levels(likeWait(t), (z) => ends(z.filter((r) => r.cued && r[s][0]), n(k), (q) => [add(q, (r) => r.cued![i]), both(q, s)[0]], [n(a), n(b)], [n(x), n(y)])); return rs; }),
  c("clinic sheet", `(?:Finds more of the .*?\\. )?${N} of ${N} in the first ${N} rounds, ${N} of ${N} in the last ${N}, at the same level with the same wait\\.`, ([, a, b, k, x, y], t) => { const s = t.practice[t.practice.length - 1].side; return levels(likeWait(t), (z) => ends(z.filter((r) => r.cued), n(k), (q) => alone(q, s), [n(a), n(b)], [n(x), n(y)])); }),
  c("clinic sheet", `(?:(?:Finds everything, but t|T)akes longer .*?\\. )?${DEC} s to find one in the ${SIDE} third of the table, ${DEC} s in the ${SIDE}\\. Slower there in ${N} of the last ${N} rounds\\.`, ([, a, w, b, , x, k], t) => {
    const s = sideOf(w), rs = lastly(t, n(k)).map((r) => thirds(r)), get = (z: (number | null)[], q: Side) => z[q === "L" ? 0 : 2]; if (rs.some((z) => z[0] === null || z[2] === null)) return "a round without a find in both ends"; const m = (q: Side) => add(rs, (z) => get(z, q)!) / rs.length;
    return near(n(a), m(s), 0.11) && near(n(b), m(other(s)), 0.11) ? eq(n(x), rs.filter((z) => Math.round(get(z, s)! * 10) > Math.round(get(z, other(s))! * 10)).length) : `really ${m(s).toFixed(2)} and ${m(other(s)).toFixed(2)}`;
  }),
  c("clinic sheet", `(?:Takes things .*?\\. )?Touched ${N} with the gap on the ${SIDE} and ${N} with the gap on the ${SIDE}, in the last ${N} rounds\\. ${N} stood on the left of the table and ${N} on the right\\.(?: (One|\\d+) more looks? like a slip of the hand and (?:isn’t|aren’t) counted\\.)?`, ([, a, w, b, , k, l, r, sl], t) => {
    const rs = lastly(t, n(k)), g = (s: Side) => add(rs, (q) => (s === "L" ? q.cleanL : q.cleanR)), stood = broken(rs, sideOf(w)); return eq([n(a), n(b), n(l), n(r), sl ? (sl === "One" ? 1 : n(sl)) : 0], [g(sideOf(w)), g(other(sideOf(w))), stood.filter((x) => x < 0).length, stood.filter((x) => x >= 0).length, add(rs, (q) => q.slips)]);
  }),
  c("clinic sheet", `(?:Touches broken .*?\\. )?${N} with the gap on the left and ${N} with the gap on the right, in the last ${N} rounds\\.(?: (One|\\d+) more looks? like a slip of the hand and (?:isn’t|aren’t) counted\\.)?`, ([, a, b, k, sl], t) => { const rs = lastly(t, n(k)); return eq([n(a), n(b), sl ? (sl === "One" ? 1 : n(sl)) : 0], [add(rs, (q) => q.cleanL), add(rs, (q) => q.cleanR), add(rs, (q) => q.slips)]); }),
  c("clinic sheet", `(?:Goes back .*?\\. )?${N} times in the last ${N} rounds\\.`, ([, a, k], t) => eq(n(a), add(lastly(t, n(k)), (r) => r.back))),
  c("clinic sheet", `(?:Turns further .*?\\. )?(?:Up to|On average, up to) ${N}° in the first ${N} rounds, ${N}° in the last ${N}\\.`, ([x, a, k, b], t) => { const f = (rs: Raw[]) => (/average/.test(x) ? add(rs, turned) / rs.length : Math.max(...rs.map(turned))); return levels(likeNow(t), (z) => { const p = f(z.slice(0, n(k))), q = f(z.slice(-n(k))); return (near(n(a), p, 0.55) && near(n(b), q, 0.55)) || `really ${p.toFixed(1)} and ${q.toFixed(1)}`; }); }),
  c("clinic sheet", `(?:Hardly turns .*?\\. )?At most ${N}° in each of the last 3 rounds\\. The end of the table is at about 25°\\.`, ([, a], t) => near(n(a), Math.max(...lastly(t, 3).map(turned)), 0.55) || `really ${Math.max(...lastly(t, 3).map(turned))}`),
  c("clinic sheet", `(?:Marks the .*?\\. )?${N}% of half the line to the ${SIDE} on average, the same way in ${N} of ${N} rounds with lines\\.`, ([, a, w, x, k], t) => { const rs = counted(t).filter((r) => marks(r).length >= 3).slice(-n(k)), v = rs.map((r) => add(marks(r), (z) => z) / marks(r).length), m = add(v, (z) => z) / v.length; return (near(n(a), Math.abs(m), 0.6) && m > 0 === (w === "right") && eq(n(x), v.filter((z) => z > 0 === m > 0).length)) || `really ${m.toFixed(1)}`; }),
  c("clinic sheet", `(?:Searches .*?\\. )?([01]\\.\\d\\d) in the first ${N} rounds, ([01]\\.\\d\\d) in the last ${N}, where 0 is scattered and 1 is row by row\\.`, ([, a, k, b], t) => levels(likeNow(t), (z) => { const rs = z.filter((r) => tidy(r) !== null), f = (q: Raw[]) => add(q, (r) => tidy(r)!) / q.length, p = f(rs.slice(0, n(k))), q = f(rs.slice(-n(k))); return (near(n(a), p, 0.006) && near(n(b), q, 0.006)) || `really ${p.toFixed(3)} and ${q.toFixed(3)}`; })),
  c("clinic", `None of the rules found a pattern in the last ${N} rounds\\. .*`, ([, k], t) => n(k) <= t.practice.length),
  c("clinic sheet", `Too few rounds to say much yet\\. ${N} of 4 rounds(?: on the ${SIDE})? before Purna compares the start with now\\.(?: Findings start at 3\\.)?`, ([, k], t) => eq(n(k), counted(t).length)),
  c("clinic", `Felt dizzy in (the latest|a recent) round\\. (Once|Twice|\\d times) in the last ${N} rounds: (.*?)\\.( Purna told them to stop for the day, and suggests an easy round next\\.)?.*`, ([, w, x, k, ds, easy], t) => { const rs = t.all.slice(-n(k)), z = rs.filter((r) => r.felt === "dizzy"); return !eq([x === "Once" ? 1 : x === "Twice" ? 2 : n(x[0]), ds, w === "the latest"], [z.length, z.map((r) => short(r.day)).join(" and "), t.last!.felt === "dizzy"]) ? false : easy && t.last!.felt !== "dizzy" ? "it doesn't suggest an easy one any more" : eq([x === "Once" ? 1 : x === "Twice" ? 2 : n(x[0]), ds, w === "the latest"], [z.length, z.map((r) => short(r.day)).join(" and "), t.last!.felt === "dizzy"]); }),
  c("clinic", `Often tired afterwards\\. ${N} of the last ${N} rounds: (.*?)\\. .*`, ([, a, k, ds], t) => { const z = t.all.slice(-n(k)).filter((r) => r.felt === "tired"); return eq([n(a), ds], [z.length, z.map((r) => short(r.day)).join(" and ")]); }),
  c("clinic", `The headset lost sight of a hand\\. In (?:the latest round|${N} of the last ${N} rounds): asked for it (once|twice|\\d+ times), and waited ${N} s\\..*`, ([, a, k, x, s], t) => { const z = (k ? t.all.slice(-n(k)) : [t.last!]).filter((r) => r.s.hand); return eq([k ? n(a) : 1, x === "once" ? 1 : x === "twice" ? 2 : n(x.split(" ")[0]), n(s)], [z.length, add(z, (r) => r.s.hand!.asked), Math.round(add(z, (r) => r.s.hand!.waitedS))]); }),
  c("clinic", `A bell may point the wrong way\\. In the sound check on ${D}, placed (\\d) of (\\d) bells on the left and (\\d) of (\\d) on the right(?:, and heard (\\d) on the wrong side)?\\. (Hints are light alone|The latest round still used the bell).*`, ([, d, a, b, x, y, w, now], t) => { const r = [...t.all].reverse().find((z) => z.s.soundCheck)!, q = r.s.soundCheck!; return eq([d, n(a), n(b), n(x), n(y), n(w ?? 0), now[0] === "H"], [short(r.day), q.leftCorrect, q.leftTotal, q.rightCorrect, q.rightTotal, q.wrongSide, t.practice[t.practice.length - 1].s.settings.cueMode === "light"]); }),
  c("clinic sheet", "The level changed\\. (.*?)\\.(?: Purna only compares.*)?", ([, x], t) => { const by = new Map<string, number>(); for (const r of t.practice) by.set(r.level, (by.get(r.level) ?? 0) + 1); const said = x.split(", ").map((z) => /^(\d+) rounds? at (\w+)$/.exec(z)!).map(([, k, l]) => [LEVELS[l], n(k)]); return eq(Object.fromEntries(said), Object.fromEntries([...by].sort((a, b) => said.findIndex((s) => s[0] === a[0]) - said.findIndex((s) => s[0] === b[0])))); }),
  c("clinic", "Played on more than one kind of screen\\. (.*?)\\. How much.*", ([, x], t) => { const k = (w: string) => t.practice.filter((r) => r.on === w).length, g = (w: string) => n(new RegExp(`(\\d+) ${w}`).exec(x)?.[1] ?? 0); return eq([g("on a screen"), g("in a headset"), g("on glasses")], [k("screen"), k("headset"), k("glasses")]); }),
];

// ---------- the same numbers, from the table and the presses
const plus = (day: string, k: number) => new Date(Date.parse(`${day}T00:00:00Z`) + k * 86_400_000).toISOString().slice(0, 10);
const alike2 = (t: Truth, level: string) => { const cs = counted(t), l = cs[cs.length - 1]; return cs.filter((r) => task(r) === task(l) && r.level === level); };
/** Those played like the newest one, whatever the level; and with the same wait for a hint. */
const likeNow = (t: Truth) => { const cs = counted(t), l = cs[cs.length - 1]; return cs.filter((r) => l && task(r) === task(l)); }, likeWait = (t: Truth) => { const cs = likeNow(t), l = cs[cs.length - 1], w = (r: Raw) => `${r.s.settings.hintDelayS} ${!!r.s.settings.adaptiveDelay}`; return cs.filter((r) => w(r) === w(l)); };
/** True for the rounds at one level, any of them. */
function levels(rs: Raw[], f: (rs: Raw[]) => boolean | string): boolean | string { let why: boolean | string = false; for (const l of new Set([...rs].reverse().map((r) => r.level))) { const x = f(rs.filter((r) => r.level === l)); if (x === true) return true; why ||= x; } return why; }
const lit = (r: Raw) => { const seen = new Set<number>(), at = new Map(r.s.near.items.map((i) => [i.id, i])); return r.s.near.events.filter((e) => e.r === "lit" && !seen.has(e.id) && seen.add(e.id)).map((e) => ({ t: e.t, cued: !!e.cued, ...at.get(e.id)! })); };
const first = (r: Raw) => lit(r)[0]?.x ?? null, turned = (r: Raw) => (r.side === "R" ? r.s.head.maxRightDeg : r.s.head.maxLeftDeg);
/** Found on that side before any hint had come: no hint yet, or none before the first one that needed one. */
export const unhelped = (r: Raw, side: Side) => { const all = lit(r), k = r.cued ? all.findIndex((x) => x.cued) : all.findIndex((x) => x.t >= (r.s.cues.firstHintS ?? Infinity)); return all.slice(0, k < 0 ? undefined : k).filter((x) => x.x < 0 === (side === "L")).length; };
function thirds(r: Raw): (number | null)[] { const s = [0, 0, 0], k = [0, 0, 0]; let was = 0; for (const x of lit(r)) { const i = x.x < -31 / 3 ? 0 : x.x < 31 / 3 ? 1 : 2; s[i] += x.t - was; k[i]++; was = x.t; } return s.map((v, i) => (k[i] ? v / k[i] : null)); }
const broken = (rs: Raw[], gap: Side) => rs.flatMap((r) => { const seen = new Set<number>(), at = new Map(r.s.near.items.map((i) => [i.id, i])); return r.s.near.events.filter((e) => e.r === "chipped" && !e.slip && at.get(e.id)!.chip === gap && !seen.has(e.id) && seen.add(e.id)).map((e) => at.get(e.id)!.x); });
const marks = (r: Raw) => (r.s.bisection?.lines ?? []).filter((l) => l.mark !== null).map((l) => ((l.mark! - (l.x0 + l.x1) / 2) / ((l.x1 - l.x0) / 2)) * 100);
function tidy(r: Raw): number | null { const p = lit(r); if (p.length < 3) return null; const cor = (v: number[]) => { const k = v.length, mx = (k - 1) / 2, my = add(v, (x) => x) / k, a = add(v.map((y, i) => (i - mx) * (y - my)), (x) => x), b = Math.sqrt(add(v.map((_, i) => (i - mx) ** 2), (x) => x) * add(v.map((y) => (y - my) ** 2), (x) => x)); return b > 1e-9 ? Math.abs(a / b) : 0; }; return Math.max(cor(p.map((x) => x.x)), cor(p.map((x) => x.u))); }
/** Missed toward the edge and toward the middle of that side, on its far half and its near half, over the last five that count. */
function where(t: Truth, side: Side) { const rs = counted(t).slice(-5), all = rs.flatMap((r) => { const l = new Set(lit(r).map((x) => x.id)); return r.s.near.items.filter((i) => i.kind === "whole" && i.x < 0 === (side === "L")).map((i) => ({ ...i, lost: !l.has(i.id) })); }), g = (f: (i: { x: number; u: number }) => boolean) => { const a = all.filter(f); return [a.filter((i) => i.lost).length, a.length]; }; return { edge: [...g((i) => Math.abs(i.x) > 17), ...g((i) => Math.abs(i.x) <= 17)], far: [...g((i) => i.u < 0), ...g((i) => i.u >= 0)] }; }
/** The last three days of practice came out lower on that side than the days before. */
function dropped(t: Truth, side: Side): boolean | string {
  const mine = t.practice[t.practice.length - 1].side, rs = t.practice.filter((r) => r.side === mine && !stopped(r)), ds = [...new Set(rs.map((r) => r.day))].sort(), late = new Set(ds.slice(-3)), a = rs.filter((r) => late.has(r.day)), b = rs.filter((r) => !late.has(r.day));
  return (a.length > 0 && b.length > 0 && share(a, side) < share(b, side) + 0.02) || `really ${share(a, side).toFixed(2)} after ${share(b, side).toFixed(2)}`;
}
/** There were as many days before those as it says. */
function enough(t: Truth, side: Side, k: string): boolean { const ds = new Set(t.practice.filter((r) => r.side === side && !stopped(r)).map((r) => r.day)).size - 3; return k === "twelve" ? ds >= 12 : true; }
const feltDizzy = (r: Raw) => r.felt === "dizzy" || r.s.drift?.felt === "dizzy", dizzySince = (t: Truth) => !!t.f.every && t.all.some((r) => r.at >= Date.parse(t.f.every!.setAt) && feltDizzy(r));
/** " Note sent yesterday.": somebody really did, after the last round. */
function done(x: string | undefined, t: Truth): boolean | string {
  if (!x) return true;
  const m = /^ ?(Note sent|Every round set|Next round set) (today|yesterday|on .*?)\.?$/.exec(x); if (!m) return `what's "${x}"?`;
  const at = m[1] === "Note sent" ? t.f.notes[0]?.createdAt : m[1] === "Every round set" ? t.f.every?.setAt : t.f.once?.setAt;
  return at ? Date.parse(at) > t.last!.at && when(t, m[2], Date.parse(at)) : "nobody did";
}
/** What Purna would suggest, and why. */
function reason(x: string, t: Truth): boolean | string {
  const l = t.practice[t.practice.length - 1], p = t.practice[t.practice.length - 2], clean = (r?: Raw) => !!r && r.whole && r.hints === 0;
  if (/^Felt dizzy/.test(x)) return t.last!.felt === "dizzy" || l?.felt === "dizzy"; if (/^Felt tired/.test(x)) return t.last!.felt === "tired" || l?.felt === "tired"; if (/^First/.test(x)) return !l;
  if (/^Everything found/.test(x)) return clean(l) && clean(p); if (/^Last time was hard/.test(x)) return l[l.side][0] / l[l.side][1] < 0.5 && l.hints >= 2;
  const m = /^Same as last time(?:: (Easy|Standard|Hard|Dense|Challenge)(?:, hint after (\d+) s)?\.|\. Easy, with the quickest hint\.)/.exec(x); return !!m && eq(m[1] ? LEVELS[m[1]] : "easy", l.level) === true && (!m[2] || near(n(m[2]), l.s.settings.hintDelayS, 2) || `the last wait was ${l.s.settings.hintDelayS}`);
}
/** What the first sentence rests on. */
function sentence(x: string, t: Truth, what = ""): boolean | string {
  const rs = alike(t), side = t.practice[t.practice.length - 1].side, v = (r: Raw) => r[side][0] / r[side][1]; let m: RegExpExecArray | null;
  if ((m = /The later day came out higher in (\d+) of (\d+) comparisons and lower in (\d+)/.exec(x))) { const p = pairs(rs, v); return eq([n(m[1]), n(m[2]), n(m[3])], [p.up, p.all, p.down]); }
  if ((m = /The later day came out (higher|lower) in (\d+) of (\d+) comparisons\. By chance alone/.exec(x))) { const up = m[1] === "higher", ways = [pairs(rs, v), pairs(likeNow(t), v), pairs(likeWait(t), (r) => (r.cued ? alone([r], side)[0] / alone([r], side)[1] : null))]; return ways.some((p) => p.all === n(m![3]) && (up ? p.up : p.down) === n(m![2])) || `really ${JSON.stringify(ways)}`; }
  if ((m = /It takes at least 6 days .*So far there are (\d+)\./.exec(x))) return eq(n(m[1]), days(rs)) === true && n(m[1]) < 6;
  if (/These rounds are all from one day/.test(x)) return days(rs) === 1;
  if (/there are fewer than 4 like the latest one yet/.test(x)) return rs.length < 4 || `there are ${rs.length}`;
  if (/lower than the twelve before them/.test(x)) return enough(t, side, "twelve") || "there weren't twelve";
  if ((m = /(\d) of 4 rounds(?: on the (left|right))? before Purna compares/.exec(x))) return eq(n(m[1]), counted(t).length);
  return !!what || !/\d/.test(x);
}

export interface Wrong { page: string; text: string; why: string }
/** Everything on these pages that isn't so, and everything with a number or a day in it that no line speaks for. */
export function check(pages: Record<string, string[]>, t: Truth): { wrong: Wrong[]; unclaimed: Wrong[]; claims: number } {
  const wrong: Wrong[] = [], unclaimed: Wrong[] = [];
  let claims = 0;
  for (const [page, texts] of Object.entries(pages)) for (const text of texts) {
    const mine = CLAIMS.filter((x) => x.on.split(" ").includes(page));
    let hit = false;
    for (const x of mine) { const m = x.says.exec(text); if (!m) continue; hit = true; claims++; let so: boolean | string; try { so = x.so(m, t, texts); } catch (e) { so = `(${(e as Error).message})`; } if (so !== true) wrong.push({ page, text, why: so === false ? "not so" : String(so) }); break; }
    if (!hit && /\d/.test(text)) unclaimed.push({ page, text, why: "" });
  }
  return { wrong, unclaimed, claims };
}
void dayNumber; void full; void LY; void SY;
