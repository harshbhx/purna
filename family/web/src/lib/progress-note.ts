// A progress note written from the numbers, for a therapist to check, change and paste into their own records. It keeps to
// what the rounds show and says what they can't: no judgement in it that isn't theirs to make.
import { changeOf } from "./change";
import { checksOf, practiceOf } from "./checks";
import { ends, findings, headline } from "./findings";
import { fix, fmtDate, titleCase } from "./format";
import { SEEN, SEEN_KINDS, twoWeeks } from "./noticed-weeks";
import { amountWords, practiceLine, practised } from "./practice";
import { bisectWords, BELL_WORDS, CUE_WORDS, playedOn, sessionSide, toCard } from "./session";
import { amountFor } from "./ten-minutes";
import type { Amount, NoticedDay, Plan, SessionCard, SessionJson, Standing } from "./types";
import { briefOf, suggestNext } from "../../../../Assets/Scripts/Core/Next";
import { PRESETS } from "../../../../Assets/Scripts/Core/PurnaTypes";
import { foundBeforeHint } from "../../../../Assets/Scripts/Core/Report";

const long = (iso: string | number | Date) => fmtDate(new Date(iso).toISOString(), { day: "numeric", month: "long", year: "numeric" });
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0), days = (n: number) => `${n} day${n === 1 ? "" : "s"}`, rounds = (n: number) => `${n} round${n === 1 ? "" : "s"}`;
const low = (s: string) => s[0].toLowerCase() + s.slice(1);
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const PLAYED = { browser: "on a screen, in a browser", headset: "in a headset", glasses: "on glasses" };

/** A plan in one line, for a record. */
export function planLine(p: Plan): string {
  if (p.check) return `a check on the ${p.side === "R" ? "right" : "left"} side (a fixed table, no hints)`;
  const bell = p.cueMode !== "light" && p.bellVolume && p.bellVolume !== "normal" ? ` (${BELL_WORDS[p.bellVolume].toLowerCase()} bell)` : "";
  return `${titleCase(p.preset)} level, ${p.side === "R" ? "right" : "left"} side, ${CUE_WORDS[p.cueMode ?? "both"].toLowerCase()}${bell}, hint after ${p.hintDelayS} s${p.adaptiveDelay === false ? "" : ", following their pace"}${p.feedback === "simple" ? ", one plain line at the end" : ""}`;
}

/** What's set for the rounds to come and for how much, for a record. `suggested`: what Purna would give by itself. */
export function aheadLines({ plan, standing, amount }: { plan: Plan | null; standing?: Standing | null; amount?: Amount | null }, suggested: string): string[] {
  const once = plan && !plan.stands ? plan : null, own = `Purna suggests: ${suggested}`;
  return [
    ...(once ? [`Next round set on ${long(once.setAt)}: ${planLine(once)}.`] : []),
    ...(standing ? [`Every round set on ${long(standing.setAt)}: ${planLine(standing)}.${standing.aside ? ` Put aside since a round that felt dizzy, until it’s set again.${once ? "" : ` ${own}`}` : plan?.eased ? ` After a round that felt tired or dizzy, for a day no harder than ${titleCase(plan.preset)}, hint after ${plan.hintDelayS} s.` : ""}`] : []),
    ...(once || standing ? [] : [`No round set. ${own}`]),
    ...(amount ? [`Amount suggested to the family, set on ${long(amount.setAt)}: ${amountWords(amountFor({ amount }))}.`] : []),
  ];
}

/** The checks, for a record: what they are, then one line for each. */
function checkLines(checks: SessionJson[]): string[] {
  if (!checks.length) return [];
  const one = (s: SessionJson) => `${long(s.startedAt)}: left ${s.near.leftHits} of ${s.near.leftTotal}, right ${s.near.rightHits} of ${s.near.rightTotal}, Centre of Cancellation ${fix(s.near.coc)}${s.near.fpChipLeft + s.near.fpChipRight ? `, broken ones touched ${s.near.fpChipLeft} (gap left) and ${s.near.fpChipRight} (gap right)` : ""}`;
  return [`Checks (${PRESETS.dense.near} targets and ${PRESETS.dense.near} distractors on one of four fixed tables, no hints), oldest first. ${checks.slice().reverse().map(one).join(". ")}. How much a check moves by chance isn’t known yet.`];
}

/** The note. `headings`: under S, O, A and P, spelled out; without them, the same four paragraphs. */
export function progressNote({ name, sessions: every, before: older = [], plan, standing, amount, noticed = [], headings, copiedAt, now = new Date() }: {
  name: string; /** Newest first. */ sessions: SessionJson[]; /** Rounds before those, as lines. */ before?: SessionCard[]; /** What comes next. */ plan: Plan | null; standing?: Standing | null; amount?: Amount | null; noticed?: NoticedDay[]; headings: boolean; /** When the page was opened from a file, which anyone can change. */ copiedAt?: string; now?: Date;
}): string {
  const came = copiedAt ? ` Opened from a file on ${long(copiedAt)}.` : "";
  // Everything about how practice is going comes from the rounds of practice; the checks have a line of their own.
  const checks = checksOf(every), sessions = practiceOf(every), newest = sessions[0];
  if (!newest) return checks.length ? `Purna home practice, ${name}. No rounds of practice yet.${came}\n\n${checkLines(checks).join("\n")}` : `${name}: no rounds with Purna yet.`;
  const oldest = sessions[sessions.length - 1], right = sessionSide(newest) === "R", [side, other] = right ? ["right", "left"] : ["left", "right"], pair = ends(sessions, older), found = findings(every, older);
  const hits = (cs: SessionCard[], r: boolean) => { const h = sum(cs.map((c) => (r ? c.rightHits : c.leftHits))), t = sum(cs.map((c) => (r ? c.rightTotal : c.leftTotal))); return `${h} of ${t}${t ? ` (${Math.round((h / t) * 100)}%)` : ""}`; };
  const mean = <T,>(ss: T[], f: (s: T) => number | null) => { const v = ss.map(f).filter((x): x is number => x !== null); return v.length ? sum(v) / v.length : null; };
  const hints = (s: SessionJson) => s.cues.hint1 + s.cues.hint2, levels = [...new Set(sessions.map((s) => s.settings.preset))].reverse(), felt = { fine: 0, tired: 0, dizzy: 0 };
  every.forEach((s) => { if (s.comfort) felt[s.comfort]++; });

  // What they and the family say.
  const said = [`Felt fine after ${rounds(felt.fine)}, tired after ${felt.tired}, dizzy after ${felt.dizzy}.`], w = twoWeeks(noticed, now);
  if (w.notes[0] + w.notes[1] > 0) {
    const seen = SEEN_KINDS.map((k) => ({ words: low(SEEN[k]), n: w.of(k) })).filter((x) => x.n[0] + x.n[1] > 0).sort((a, b) => b.n[0] - a.n[0]);
    said.push(`The family made notes on ${w.notes[0]} of the last 14 days (${w.notes[1]} of the 14 before): ${seen.length ? list(seen.map((x) => `${x.words} on ${days(x.n[0])} (${x.n[1]} before)`)) : "nothing noticed"}. Their own observations, not a scale.`);
  }

  // What the rounds measured.
  const measured = [`Table search (cancellation) ${list([...new Set(sessions.map(playedOn))].map((d) => PLAYED[d]))}. Practising for the ${side} side. Level: ${list(levels.map((l) => `${titleCase(l)} (${PRESETS[l].near} targets, ${PRESETS[l].near} distractors)`))}.`];
  measured.push(practiceLine(practised(every, now.getTime())!));
  if (pair) {
    const { k, first, now: last, at, change } = pair, alone = [first, last].map((cs) => (cs.every((c) => typeof c.alone === "number") ? `${sum(cs.map((c) => c.alone!))} of ${sum(cs.map((c) => (right ? c.rightTotal : c.leftTotal)))}` : null));
    measured.push(`Found on the ${side}${at}: ${hits(first, right)} on the first ${k} days, ${hits(last, right)} on the last ${k} (${change.each === 1 ? "the first round" : `the first ${change.each} rounds`} of each day). On the ${other}: ${hits(first, !right)}, then ${hits(last, !right)}.`);
    if (alone[0] && alone[1]) measured.push(`Found on the ${side} without a hint: ${alone[0]}, then ${alone[1]}. Hints a round: ${mean(first, (c) => c.hints)!.toFixed(1)}, then ${mean(last, (c) => c.hints)!.toFixed(1)}.`);
    measured.push(`Centre of Cancellation, on average: ${fix(mean(first, (c) => c.coc))}, then ${fix(mean(last, (c) => c.coc))} (−1 left, 0 even, +1 right).`);
  }
  const n = newest.near;
  measured.push(`Latest round, ${long(newest.startedAt)}: left ${n.leftHits} of ${n.leftTotal}, right ${n.rightHits} of ${n.rightTotal}, ${hints(newest)} hint${hints(newest) === 1 ? "" : "s"}, Centre of Cancellation ${fix(n.coc)}${newest.bisection ? `, line middles ${bisectWords(newest.bisection.meanDevPct).toLowerCase()}` : ""}.`);
  const also = found.filter((f) => ["where", "start", "cued", "waiting", "slower", "objects", "broken", "halving", "back", "turns-little"].includes(f.id));
  measured.push(...checkLines(checks));
  if (also.length) measured.push(`Also seen: ${also.map((f) => `${low(f.title)} (${low(f.numbers.split(". ")[0].replace(/\.$/, ""))})`).join("; ")}.`);

  // What that adds up to, and what it can't say.
  const h = headline(sessions, older), care = found.filter((f) => ["few", "level", "tired", "dizzy", "hand", "bell", "screens"].includes(f.id)).map((f) => `${f.title}: ${f.numbers.replace(/\.$/, "")}.`);
  const reads = [...(changeOf([...sessions.map(toCard), ...older]) ? [`${h.line} ${h.why}`] : care.length ? [] : [h.why]), ...(found.some((f) => f.id === "objects" && f.read?.startsWith("Possible")) ? ["The broken ones touched raise the question of object-centred neglect."] : []), ...care,
    "Home practice results on a task that isn’t validated, with no norms and no cut-offs. They can’t tell neglect from a visual field cut and don’t replace standard assessment."];

  // What happens next.
  const ahead = aheadLines({ plan, standing, amount }, suggestNext(every.map(briefOf)).reason);

  const parts: [string, string[]][] = [["Subjective", said], ["Objective", measured], ["Assessment", reads], ["Plan", ahead]];
  const n1 = checks.length ? ` and ${checks.length} check${checks.length === 1 ? "" : "s"}` : "", from = every[every.length - 1], to = every[0];
  const span = every.length > 1 ? `${rounds(sessions.length)}${n1}, ${long(from.startedAt)} to ${long(to.startedAt)}` : `1 round, ${long(newest.startedAt)}`;
  return [`Purna home practice, ${name}. ${span}.${came}`, ...parts.map(([t, x]) => (headings ? `${t}\n${x.join("\n")}` : x.join(" ")))].join("\n\n");
}
