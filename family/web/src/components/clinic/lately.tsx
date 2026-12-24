// The top of someone's page, for ten minutes between two people: why to look at them today and what can be done about it from
// here, and under the first sentence the three things a visit starts with. Did they practise, what happened at home, what's next.
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { checkDue, checksOf } from "@/lib/checks";
import { dayWords, reasonsOf, type Person, type Signal } from "@/lib/clinic";
import { fmtDate } from "@/lib/format";
import { SEEN, SEEN_KINDS, twoWeeks } from "@/lib/noticed-weeks";
import { practised, spellWords, suggestion } from "@/lib/practice";
import { toCard } from "@/lib/session";
import { dizzyBy } from "@/lib/standing";
import { amountFor } from "@/lib/ten-minutes";
import type { DoctorData, Plan, SessionJson } from "@/lib/types";
import { briefOf, suggestNext } from "../../../../../Assets/Scripts/Core/Next";
import { Minutes } from "./minutes";
import { formOf, LEVEL, planWords } from "./next-round";
import { SIGNAL_ICON } from "./people";

const NOW = "they should call the emergency number now";
/** What was chosen, as a sentence. */
const said = (p: Plan) => `${planWords(formOf(p)).replace(/^a check, /, "").replace(/^./, (c) => c.toUpperCase())}.`, low = (s: string) => s.replace(/^./, (c) => c.toLowerCase());

/** What was seen, what it may mean, and what to ask. */
function about(s: Signal, latest: SessionJson | undefined, p: Person, d: DoctorData): string {
  const last = latest ? dayWords(latest.startedAt) : "";
  switch (s.kind) {
    case "other": return `Call the family today and ask how they are. A sudden change can be a new stroke: if anything else is new as well, ${NOW}. It can also be chance.`;
    case "less": return `The last three days of practice came out lower than the days before them, played the same way. Ask the family how they are. If it came on suddenly, or anything else is new, it can be a stroke, and ${NOW}.`;
    case "dizzy": return `${latest?.comfort === "dizzy" ? `After the round ${last}. Purna told them to stop for the day, and suggests an easy round next.` : `In the warm-up before the round ${last}, the one where things float. Purna switched the warm-up off.`}${d.standing?.aside ? " What was set for every round has stepped aside until it’s set again." : ""}`;
    case "aside": return `A ${dizzyBy(d.sessions)?.was ?? "round"} made them dizzy, so Purna chooses their rounds again. Set them again when you think it’s right, or clear what was set.`;
    case "quiet": return `The last one was ${last}. They may have practised without saving it, so ask that first. Then what gets in the way: the time of day, the screen, how it feels.`;
    case "tired": return `The last round was ${last}. Purna keeps the level where it is. You can make it easier, or ask for another time of day.`;
    case "ending": return `That’s ${fmtDate(p.expiresAt!, { weekday: "long", day: "numeric", month: "long" })}. Ask the family to press One more month on their page, under Therapist. You keep the link you have.`;
    default: return "";
  }
}

/** Every reason there is to look, with what to do about it beside it. Nothing at all when there's none. */
export function Reasons({ person, data, onWrite, onNext }: { person: Person; data: DoctorData; onWrite: (kind: Signal["kind"]) => void; onNext: () => void }) {
  const reasons = reasonsOf(data.sessions, person, Date.now(), data).filter((r) => r.kind !== "theirs" && r.kind !== "stopped");
  if (!reasons.length) return null;
  return (
    <ul id="reasons" aria-label="Why to look today" className="m-0 flex list-none flex-col rounded-[24px] bg-warn-bg p-0 px-5 sm:px-7">
      {reasons.map((r) => {
        const Icon = SIGNAL_ICON[r.kind];
        return (
          <li key={r.kind} data-kind={r.kind} className="grid grid-cols-[22px_minmax(0,1fr)] gap-x-3.5 gap-y-3 border-t border-petal-line py-4.5 first:border-t-0 lg:grid-cols-[22px_minmax(0,1fr)_auto] lg:items-center">
            <Icon aria-hidden="true" className="mt-0.5 size-[22px] self-start text-warn" />
            <div className="min-w-0"><b className="block text-[19px] leading-snug font-semibold">{r.text}</b><span className="mt-0.5 block max-w-[78ch] text-[16.5px] leading-normal">{about(r, data.sessions[0], person, data)}{r.done && <> <b className="font-semibold">{r.done}.</b></>}</span></div>
            <div className="no-print col-start-2 flex flex-wrap gap-2.5 lg:col-start-3">
              {!r.done && (r.kind === "dizzy" || r.kind === "tired" || r.kind === "aside") && <Button variant="outline" onClick={onNext}>{r.kind === "aside" ? "Look at it" : "Set the next round"}</Button>}
              {!r.done && r.kind !== "aside" && <Button variant="outline" onClick={() => onWrite(r.kind)}>Write to them</Button>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Practice, home and next, one beside the other. */
export function Lately({ data, onGo }: { data: DoctorData; onGo: (part: string) => void }) {
  const ss = data.sessions, now = Date.now(), p = practised(ss, now)!, w = twoWeeks(data.noticed ?? [], new Date(now)), plan = data.plan ?? null, standing = data.standing ?? null, once = plan && !plan.stands ? plan : null;
  const seen = SEEN_KINDS.map((k) => ({ k, n: w.of(k) })).filter((x) => x.n[0] > 0).sort((a, b) => b.n[0] - a.n[0]), due = checkDue(ss.map(toCard)), waits = !once && !!due && +due <= now && ss[0].comfort !== "dizzy", never = !checksOf(ss).length;
  const rest = !standing ? "" : standing.aside ? `What was set for every round has stepped aside after a ${dizzyBy(ss)?.was ?? "round"} that felt dizzy, until it’s set again.` : plan?.eased && !waits ? `A round felt tired or dizzy. Then it’s ${LEVEL[standing.preset]} again, as it was set.` : once || waits ? `Every round after it: ${low(said(standing))}` : "";
  return (
    <dl id="lately" className="m-0 grid gap-x-10 gap-y-7 px-1 lg:grid-cols-3">
      <Fact title="Practice, the last 7 days" big={p.week.rounds ? spellWords(p.week).replace(/^./, (c) => c.toUpperCase()) : "None"}>
        <Minutes practice={p} line={amountFor(data).minutes} now={now} className="my-3" />
        {p.since >= 7 && `The 7 days before: ${spellWords(p.weekBefore)}. `}{suggestion(data.amount)} Only saved rounds are counted.{" "}
        <More onClick={() => onGo("amount")}>{data.amount ? "Change the amount" : "Set the amount"}</More>
      </Fact>
      <Fact title="Noticed at home" big={seen.length ? SEEN[seen[0].k] : w.notes[0] ? "Nothing lately" : "No notes lately"}>
        {seen.length ? <>On {seen[0].n[0]} of the {w.notes[0]} days with a note in the last two weeks{w.notes[1] ? `, and ${seen[0].n[1]} of ${w.notes[1]} in the two before` : ""}.{seen.length > 1 && ` Also: ${seen.slice(1).map((x) => SEEN[x.k].toLowerCase()).join(", ")}.`}</> : w.notes[0] ? `They looked on ${w.notes[0]} day${w.notes[0] === 1 ? "" : "s"}.` : "The family can tick what they see each day, on their page."}{" "}
        {(data.noticed ?? []).length > 0 && <More onClick={() => onGo("home")}>Day by day</More>}
      </Fact>
      <Fact title="Next" big={once ? (once.check ? "A check, asked for" : "Set by a therapist") : waits ? "A check is due" : plan?.eased ? (standing?.aside ? "Put aside for now" : "Easier for a day") : plan ? "Set for every round" : "Purna’s choice"}>
        {once ? said(once) : waits ? (never ? "They haven’t done one yet. It’s the round that can be laid beside a later one." : `The last one was ${dayWords(checksOf(ss)[0].startedAt)}. It’s the round that can be laid beside the others.`) : plan ? said(plan) : suggestNext(ss.map(briefOf)).reason}{" "}
        <More onClick={() => onGo("next")}>{once ? "Change it" : waits ? "Ask for it" : standing ? "Change it" : "Set it yourself"}</More>
        {rest && <span className="mt-2 block">{rest}</span>}
      </Fact>
    </dl>
  );
}

function Fact({ title, big, children }: { title: string; big: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-[16px] text-muted-foreground">{title}</dt><dd className="m-0 mt-0.5"><b className="display block text-[25px] leading-[1.15]">{big}</b><span className="mt-2 block text-[16px] leading-normal text-muted-foreground">{children}</span></dd></div>;
}
const More = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <Button variant="link" className="no-print h-auto min-h-6 px-0 align-baseline text-[16px]" onClick={onClick}>{children}</Button>;
