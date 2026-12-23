// The checks (Core/Check.ts): the one place on this page where a round can be laid beside another and compared as it stands,
// because the table, the level and the (missing) hints are the same every time. It says what was found, and says plainly
// that nobody knows yet how much a check moves by chance.
import { CheckStrips, stripOf } from "@/components/purna/check-strips";
import { Term } from "@/components/purna/term";
import { Button } from "@/components/ui/button";
import { fmtDate, signed } from "@/lib/format";
import { sessionSide } from "@/lib/session";
import type { SessionJson } from "@/lib/types";

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** What the checks came to on the side being practised, in one sentence. Newest first in. */
export function checkSentence(checks: SessionJson[]): string {
  const latest = checks[0];
  if (!latest) return "No checks yet.";
  const right = sessionSide(latest) === "R", side = right ? "right" : "left", hits = (s: SessionJson, r: boolean) => (r ? [s.near.rightHits, s.near.rightTotal] : [s.near.leftHits, s.near.leftTotal]);
  const same = checks.filter((s) => sessionSide(s) === sessionSide(latest));
  if (same.length === 1) return `One check so far: ${hits(latest, right).join(" of ")} on the ${side} and ${hits(latest, !right).join(" of ")} on the ${right ? "left" : "right"}.`;
  const some = same.length > 3 ? [same[same.length - 1], same[1], same[0]] : same.slice().reverse();
  return `Found on the ${side}: ${list(some.map((s, i) => `${hits(s, right)[0]}${i ? "" : `\u00a0of\u00a0${hits(s, right)[1]}`} on ${fmtDate(s.startedAt).replace(" ", "\u00a0")}`))}.`;
}

export function CheckPart({ checks, onSee, onAsk }: { /** Newest first. */ checks: SessionJson[]; onSee: (round: string, beside?: string | null) => void; /** Opens the next round's form on a check. */ onAsk?: () => void }) {
  const rows = checks.slice(0, 8).reverse(), first = checks[checks.length - 1], latest = checks[0];
  return (
    <div className="on-night panel !rounded-[28px] p-5 sm:p-8 xl:p-9">
      <div className="grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.42fr)]">
        <p id="check-said" className="display m-0 text-[clamp(23px,2vw,30px)] leading-[1.14] text-balance">{checkSentence(checks)}</p>
        <div className="flex min-w-0 flex-col items-start gap-4">
          <p className="m-0 max-w-[62ch] text-[16.5px] leading-normal text-night-muted">{checks.length
            ? "Every check has 20 whole ones among 20 broken ones, on one of four fixed tables that ask the same of a person. No hints, and no level to go up or down."
            : "A check is the same kind of table every time, with no hints: 20 whole ones among 20 broken ones, on one of four fixed tables. So one can be laid beside the next, which rounds of practice can’t be."} Nobody knows yet how much a check moves by chance, so one or two either way says little.</p>
          <div className="mt-1 flex flex-wrap gap-2.5">
            {checks.length > 1 && <Button size="lg" variant="night" onClick={() => onSee(latest.sessionId, first.sessionId)}>First and latest, side by side</Button>}
            {onAsk && <Button id="ask-check" size="lg" variant={checks.length ? "night" : "default"} onClick={onAsk}>Ask for a check next</Button>}
          </div>
        </div>
        {rows.length > 0 && (
          <div className="min-w-0 lg:col-span-2 lg:mt-3">
            <CheckStrips
              rows={rows.map((s) => ({
                ...stripOf(s, fmtDate(s.startedAt, { day: "numeric", month: "long" })), more: `Table ${s.settings.check}`,
                note: `CoC ${signed(s.near.coc)}. Broken ones touched: ${s.near.fpChipLeft} with the gap on the left, ${s.near.fpChipRight} on the right. ${s.durationS.toFixed(0)} s${s.near.endedBy === "timeout" ? ", stopped by the clock" : ""}.`,
              }))}
              words={{ day: "Check", left: "Left", right: "Right", of: (a, b) => `${a} of ${b}` }} caption="Every check, oldest first. A date opens its search." open={(id) => ({ onClick: () => onSee(id) })}
            />
            <p className="m-0 mt-4 max-w-[72ch] text-[15.5px] leading-normal text-night-muted">Each dot is a whole one, in the order they stood from the far left of the table to the far right. The bright ones were found. <Term slug="centre-of-cancellation">CoC</Term> is the Centre of Cancellation.</p>
          </div>
        )}
      </div>
    </div>
  );
}
