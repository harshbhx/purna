// The example clinic a therapist can open without a link (/doctor#demo): four people whose searches differ in ways a
// therapist will recognise. Every round is played by a simulated player (tools/test/bench.ts) on the real Purna engine;
// the family's daily notes and the therapist's notes are written by hand. Nobody here is a real person.
//
// Times are wall-clock times on days counted back from `asOf`. The page moves the whole clinic so that `asOf` is today
// (web/src/lib/clinic.ts), so "no round for 6 days" stays true whenever someone looks.
import { runPerson, type Habits, type Player } from "../../tools/test/bench";
import { makeSessionId } from "../../Assets/Scripts/Core/PurnaEngine";
import type { CheckForm, Comfort, Settings, Side } from "../../Assets/Scripts/Core/PurnaTypes";
import { summarySentence, type SessionJson } from "../../Assets/Scripts/Core/Report";
import { scoreSoundCheck, soundCheckPlan, type SoundAnswer } from "../../Assets/Scripts/Core/SoundCheck";
import type { ExampleClinic } from "../web/src/lib/clinic";
import type { NoticedDay } from "../web/src/lib/types";

const AS_OF = "2026-12-23", DAY = 86_400_000, zero = Date.parse(AS_OF + "T00:00:00.000Z");
const at = (daysAgo: number, clock: string) => new Date(zero - daysAgo * DAY + Date.parse(`1970-01-01T${clock}:00.000Z`)).toISOString();
const day = (daysAgo: number) => new Date(zero - daysAgo * DAY).toISOString().slice(0, 10);

/** One round: how many days ago, at what time, with which seed, and how they felt. `h` and `set` change that day's habits and settings. */
interface Round { ago: number; at: string; seed: number; felt: Comfort; h?: Partial<Habits>; set?: Partial<Settings>; /** The sound check before this round: what they answered, given what was played. */ check?: (played: Side[]) => SoundAnswer[] }

function rounds(player: Player, tag: number, habits: Habits, settings: Partial<Settings>, list: Round[]): SessionJson[] {
  return list.map((x, i) => {
    const s = runPerson(player, x.seed, { ...habits, ...x.h }, { ...settings, ...x.set }), started = at(x.ago, x.at);
    s.comfort = x.felt;
    if (x.check) { const played = soundCheckPlan(x.seed); s.soundCheck = scoreSoundCheck(played, x.check(played), s.settings.side === "R" ? "R" : "L"); }
    s.startedAt = started;
    s.lensVersion += "-web";                                     // as if played on a screen, where most families start
    s.sessionId = makeSessionId(Date.parse(started), (tag * 100 + i + 1) / 1000);
    s.summary = summarySentence(s);
    return s;
  }).reverse(); // newest first, as the API sends them
}

/** A check (Core/Check.ts), with the same habits as the practice around it: the table is always the same, so what changes is the person. */
const check = (ago: number, clock: string, seed: number, form: CheckForm, h: Partial<Habits> = {}): Round => ({ ago, at: clock, seed, felt: "fine", h, set: { check: form } });

/** Left neglect, easing over three weeks: starts on the right, needs the bell, and reaches further left as the days go by. */
const papa = rounds("leftNeglect", 1, { edge: 5, cued: 15, pace: [1.4, 3.3], repeats: 0.16, patience: 20, strays: 0.03 }, {}, [
  { ago: 21, at: "10:12", seed: 11, felt: "fine", h: { edge: 2, cued: 13, lean: 0.23 }, set: { bisect: true }, check: (p) => p },
  check(20, "16:35", 21, "A", { edge: 6 }),
  { ago: 19, at: "10:05", seed: 32, felt: "fine", h: { edge: 5, cued: 15 } },
  { ago: 17, at: "10:31", seed: 48, felt: "tired", h: { edge: 4, cued: 17 } },
  { ago: 15, at: "10:08", seed: 65, felt: "fine", h: { edge: 8, cued: 20, lean: 0.19 }, set: { bisect: true } },
  { ago: 13, at: "17:46", seed: 86, felt: "tired", h: { edge: 7, cued: 18 } },
  { ago: 11, at: "10:14", seed: 104, felt: "fine", h: { edge: 9, cued: 20 } },
  check(10, "16:20", 115, "B", { edge: 13 }),
  { ago: 9, at: "10:02", seed: 124, felt: "fine", h: { edge: 13, cued: 25, lean: 0.16 }, set: { bisect: true } },
  { ago: 7, at: "10:20", seed: 146, felt: "fine", h: { edge: 14, cued: 23 } },
  { ago: 5, at: "10:11", seed: 161, felt: "fine", h: { edge: 16, cued: 26 } },
  { ago: 3, at: "10:26", seed: 194, felt: "fine", h: { edge: 18, cued: 29, lean: 0.12 }, set: { bisect: true } },
  check(2, "16:42", 210, "C", { edge: 21 }),
  { ago: 1, at: "10:09", seed: 232, felt: "fine", h: { edge: 20, cued: 28 } },
]);

/** Right neglect: the bell from the right is heard on the left, so hints are light alone. A harder level half-way. */
const rosa = rounds("rightNeglect", 2, { edge: 14, cued: 24, pace: [1.6, 3.4], repeats: 0.1, patience: 20 }, { theme: "apples", cueMode: "light" }, [
  { ago: 18, at: "15:04", seed: 400, felt: "fine", h: { edge: 15 }, set: { preset: "easy" }, check: (p) => p.map((side, i) => (side === "R" && i % 3 !== 0 ? "L" : side)) },
  { ago: 16, at: "15:20", seed: 403, felt: "fine", h: { edge: 15 }, set: { preset: "easy" } },
  { ago: 14, at: "15:02", seed: 421, felt: "fine", h: { edge: 20, cued: 31 }, set: { preset: "easy" } },
  check(13, "11:10", 430, "A", { edge: 14 }),
  { ago: 11, at: "15:41", seed: 442, felt: "tired" },
  { ago: 9, at: "15:13", seed: 486, felt: "fine", h: { edge: 18, cued: 27 } },
  { ago: 6, at: "15:08", seed: 453, felt: "tired" },
  { ago: 4, at: "15:33", seed: 454, felt: "fine" },
  { ago: 2, at: "18:27", seed: 473, felt: "dizzy", h: { edge: 11, cued: 22 } },
]);

/** Mostly object-centred: finds the whole ones on both sides, and takes the ones broken on their left for whole. */
const tom = rounds("objectNeglect", 3, { edge: 40, cued: 40, pace: [1.3, 2.8], fooled: 0.75, patience: 18, lean: 0.02, strays: 0.02 }, { theme: "cups" }, [
  { ago: 19, at: "11:35", seed: 552, felt: "fine", h: { passed: 0.07 }, set: { bisect: true }, check: (p) => p },
  { ago: 17, at: "11:40", seed: 501, felt: "fine" },
  { ago: 15, at: "11:28", seed: 521, felt: "fine", h: { passed: 0.07 } },
  check(13, "16:05", 510, "A"),
  { ago: 12, at: "12:02", seed: 502, felt: "fine", set: { bisect: true } },
  { ago: 10, at: "11:51", seed: 517, felt: "tired" },
  { ago: 8, at: "11:37", seed: 505, felt: "fine" },
  { ago: 6, at: "11:44", seed: 506, felt: "fine", set: { bisect: true } },
]);

/** A left visual field cut without neglect: turns well to the left and finds everything, only more slowly there. */
const jean = rounds("leftHemianopia", 4, { edge: 40, cued: 40, pace: [1.3, 2.4], lean: -0.1 }, { theme: "biscuits" }, [
  { ago: 12, at: "09:48", seed: 600, felt: "fine", set: { bisect: true }, check: (p) => p },
  { ago: 10, at: "09:55", seed: 601, felt: "fine" },
  { ago: 8, at: "09:41", seed: 602, felt: "fine", set: { bisect: true } },
  { ago: 5, at: "10:03", seed: 604, felt: "fine" },
  { ago: 3, at: "09:52", seed: 606, felt: "fine", set: { bisect: true } },
  { ago: 1, at: "09:44", seed: 603, felt: "fine" },
]);

/** "3: plate dressing, 2: none": days ago, and what the family ticked. Newest first, the way the API sends it. */
const noticed = (list: string): NoticedDay[] => list.split(",").map((x) => { const [ago, kinds] = x.split(":"); return { day: day(Number(ago)), kinds: kinds.trim().split(" ") as NoticedDay["kinds"] }; }).sort((a, b) => b.day.localeCompare(a.day));

export const exampleClinic: ExampleClinic = {
  asOf: AS_OF,
  people: [
    {
      id: "papa", name: "Papa", expiresAt: at(-5, "18:00"), sessions: papa, plan: null,
      notes: [
        { id: "papa-2", text: "Thank you for writing down what happens at dinner, it helps. Same level again this week, so we can compare like with like.", createdAt: at(6, "16:20") },
        { id: "papa-1", text: "A round a day is plenty. Mornings seem better than evenings for him.", createdAt: at(12, "17:05") },
      ],
      noticed: noticed("23: bumped, 22: plate bumped, 21: plate dressing, 20: plate, 19: plate person, 18: bumped plate, 17: plate, 16: dressing plate, 15: bumped, 14: plate bumped, 13: plate person, 12: plate, 11: bumped, 10: plate dressing, 9: none, 8: bumped, 6: plate, 5: none, 4: none, 3: plate, 2: none, 1: none"),
    },
    {
      id: "rosa", name: "Aunt Rosa", expiresAt: at(-6, "12:00"), sessions: rosa,
      plan: { preset: "easy", hintDelayS: 6, side: "R", cueMode: "light", adaptiveDelay: true, bellVolume: "normal", feedback: "simple", setAt: at(1, "13:10") },
      notes: [{ id: "rosa-1", text: "No round tomorrow. If the dizziness comes back, stop for the day and ring me before the next one. I’ve set an easy round for when she’s ready.", createdAt: at(1, "13:12") }],
      noticed: noticed("17: reading, 16: bumped reading, 14: reading, 13: none, 11: reading person, 10: reading, 9: bumped, 7: reading, 6: reading pills, 4: none, 3: reading, 2: bumped"),
    },
    {
      id: "tom", name: "Grandad Tom", expiresAt: at(-4, "09:30"), sessions: tom, plan: null,
      notes: [{ id: "tom-1", text: "He picks up cups that are broken on their left. I’ll look at this with a paper test on Tuesday, so please bring his reading glasses.", createdAt: at(7, "15:45") }],
      noticed: noticed("18: plate, 17: plate reading, 15: plate, 14: reading, 12: plate, 11: none, 9: plate reading, 8: plate, 7: none, 5: plate"),
    },
    {
      id: "jean", name: "Nana Jean", expiresAt: at(-2, "20:00"), sessions: jean, plan: null,
      notes: [{ id: "jean-1", text: "I’m still waiting for the results of her eye test. Carry on with one round a day until then.", createdAt: at(4, "11:30") }],
      noticed: noticed("12: bumped person, 11: bumped, 9: person, 8: none, 7: bumped, 6: none, 4: bumped, 3: none, 2: none, 1: person"),
    },
  ],
};
