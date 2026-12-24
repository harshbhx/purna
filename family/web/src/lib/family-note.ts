// A note to the family, begun from what the rounds show, for a therapist to change and send. It keeps to what was counted and to
// the words of the family's own page (lib/words/en.ts), and never says that somebody is getting better: that isn't known.
import { changeOf } from "./change";
import { practiceOf } from "./checks";
import { missingMore, missingOther, QUIET_DAYS, daysBetween, ENDING_DAYS, type Signal } from "./clinic";
import { fmtDate } from "./format";
import { amountWords, practised } from "./practice";
import { sessionSide, toCard } from "./session";
import { dizzyBy } from "./standing";
import { amountFor } from "./ten-minutes";
import type { DoctorData } from "./types";

export interface Starter { id: "going" | "missing" | "dizzy" | "quiet" | "link" | "check"; label: string; text: string }
const day = (iso: string) => fmtDate(iso, { weekday: "long", day: "numeric", month: "long" }), NOW = "call your local emergency number now";

/** What there is to write about today, the most pressing first. */
export function starters(name: string, d: DoctorData, now = Date.now()): Starter[] {
  const s = d.sessions[0], out: Starter[] = [];
  if (!s) return out;
  const side = sessionSide(s) === "R" ? "right" : "left", both = missingOther(d.sessions), rounds = practiceOf(d.sessions), c = changeOf(rounds.map(toCard)), p = practised(d.sessions, now)!.fortnight, latest = rounds[0], quiet = daysBetween(s.startedAt, now), dizzy = dizzyBy([s])?.was;
  if (both || missingMore(d.sessions)) out.push({ id: "missing", label: "Missing more lately", text: `Over the last three days of practice ${name} missed more than usual on the ${both ? (side === "left" ? "right" : "left") : side}. How are they? If it came on suddenly, or anything else is new, ${NOW}: it can be a stroke. If not, please ring me today.` });
  if (dizzy) out.push({ id: "dizzy", label: `After a dizzy ${dizzy}`, text: `${name} felt dizzy ${dizzy === "round" ? "after" : "in the warm-up before"} the round on ${day(s.startedAt)}. ${dizzy === "round" ? "Please rest tomorrow, and ring me before the next one." : "Please leave the warm-up out, and ring me before you switch it on again."} If it’s sudden or severe, or comes with weakness, numbness, trouble speaking or a drooping face, ${NOW}.` });
  if (quiet >= QUIET_DAYS) out.push({ id: "quiet", label: "No rounds lately", text: `I haven’t had a round from you since ${day(s.startedAt)}. If you did practise, press Keep this flower at the end, and I can see it too. If it was a hard week, that’s fine. Is something getting in the way, like the time of day, the screen, or how it feels? Tell me, and we’ll change it. One short round is enough to begin again.` });
  if (d.plan?.check) out.push({ id: "check", label: "A check comes next", text: `The next time you press Start, Purna asks for a check: the same kind of table every time, with no bell and no light. Please let ${name} do it alone, and don’t point. It helps me see where we are.` });
  if (daysBetween(now, d.expiresAt) <= ENDING_DAYS) out.push({ id: "link", label: "My link is ending", text: `My link to this page stops on ${day(d.expiresAt)}. Please open Therapist on your page and press One more month, so I can go on seeing the rounds.` });
  if (latest) {
    const n = latest.near, [h, t] = side === "right" ? [n.rightHits, n.rightTotal] : [n.leftHits, n.leftTotal], hard = !!dizzy || quiet >= QUIET_DAYS;
    const found = c?.is === "more" && c.by === "found" ? `${name} finds more on the ${side} than ${c.turned ? "in the first rounds for that side" : "at the start"}: ${c.last[0]} of ${c.last[1]} in the last ${c.k} rounds, and ${c.first[0]} of ${c.first[1]} in the first ${c.k}.` : `In the last round ${name} found ${h} of ${t} on the ${side}. That goes up and down from day to day.`;
    out.push({ id: "going", label: "How it’s going", text: [p.days ? `Thank you for practising: ${p.days} day${p.days === 1 ? "" : "s"} in the last two weeks.` : "", found, hard ? "" : `Please go on with ${amountWords(amountFor(d))}. Resting days are fine.`].filter(Boolean).join(" ") });
  }
  return out;
}

/** The note that goes with a reason to look (lib/clinic.ts). */
export const starterFor = (kind: Signal["kind"]): Starter["id"] => (kind === "other" || kind === "less" ? "missing" : kind === "dizzy" ? "dizzy" : kind === "quiet" ? "quiet" : kind === "ending" ? "link" : "going");
