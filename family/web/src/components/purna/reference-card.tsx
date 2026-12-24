// Context from published cancellation tests. Deliberately not a cut-off: those numbers come from paper tests with more
// targets and a fixed page, and fixed cut-offs give many false positives when few targets are found.
import { Term } from "@/components/purna/term";
import { fix, fmtDate } from "@/lib/format";
import { COC_REFERENCE } from "@/lib/session";
import type { SessionJson } from "@/lib/types";

export function ReferenceCard({ sessions }: { /** Newest first. */ sessions: SessionJson[] }) {
  const all = sessions.filter((s) => s.near.coc !== null).map((s) => ({ v: s.near.coc!, on: s.startedAt })), at = (v: number) => `${50 + Math.max(-1, Math.min(1, v)) * 50}%`, [latest, ...rest] = all, first = rest[rest.length - 1];
  return (
    <section id="reference" aria-labelledby="reference-h" className="grid gap-x-12 gap-y-6 rounded-[24px] bg-surface p-5 sm:p-7 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h3 id="reference-h" className="m-0 font-sans text-[19px] font-semibold tracking-normal">Published tests, for context only</h3>
        <p className="m-0 mt-1 text-[16px] text-muted-foreground">Purna is a practice tool. Use a standard assessment to diagnose.</p>
        {latest && (
          <div role="img" className="relative mt-7 mb-1 h-[74px]"
            aria-label={`Centre of Cancellation from −1, left, to +1, right. Latest ${fix(latest.v)}${first ? `, first ${fix(first.v)}` : ""}. The dashed line at ${COC_REFERENCE} is the Bells Test reference.`}>
            <span className="absolute inset-x-0 top-[21px] h-[3px] rounded-full bg-border" /><span className="absolute top-[13px] left-1/2 h-[19px] w-[2px] -translate-x-1/2 bg-input" />
            <span className="absolute top-0 h-[42px] w-0 border-l-2 border-dashed border-foreground" style={{ left: at(COC_REFERENCE) }} /><span className="absolute -top-[21px] -translate-x-1/2 text-[14.5px] whitespace-nowrap" style={{ left: at(COC_REFERENCE) }}>{COC_REFERENCE}, on the Bells Test</span>
            {rest.map((x) => <span key={x.on} className="absolute top-[22.5px] size-3 -translate-1/2 rounded-full border-2 border-foreground bg-surface" style={{ left: at(x.v) }} />)}
            <span className="absolute top-[22.5px] size-[18px] -translate-1/2 rounded-full border-[3px] border-surface bg-foreground" style={{ left: at(latest.v) }} />
            {[["left-0", "−1, left"], ["left-1/2 -translate-x-1/2", "0"], ["right-0", "+1, right"]].map(([c, w]) => <span key={w} className={`absolute top-[46px] text-[14.5px] text-muted-foreground tabular-nums ${c}`}>{w}</span>)}
          </div>
        )}
        <p className="m-0 text-[15.5px] text-muted-foreground">Filled: the latest round{latest ? `, ${fmtDate(latest.on)}` : ""}.{rest.length > 0 && " Open: the ones before."}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-3 text-[16px] leading-normal">
        <p className="m-0">On paper, an acute <Term slug="centre-of-cancellation">Centre of Cancellation</Term> above {COC_REFERENCE} on the Bells Test, or 0.083 on Letter Cancellation, indicated neglect after a right-hemisphere stroke (Rorden &amp; Karnath, 2010). Here every table is different, so it isn’t always zero when everything is found, and it can lie past that line.</p>
        <p className="m-0">Egocentric and allocentric asymmetry are scored the way the Apples Test scores them (Bickerton et al., 2011).</p>
        <p className="m-0">None of those limits carry over. Purna’s table has far fewer targets, and with fixed cut-offs false positives rise when fewer are found (J Int Neuropsychol Soc, 2020). Read the change over time instead.</p>
      </div>
    </section>
  );
}
