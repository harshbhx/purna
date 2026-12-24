// What a lead doctor decides on: the hours, what it costs, what could go wrong and what comes of it, then who else is asked
// for what. The printed page (scripts/papers/pilot/one-pagers.tsx) says the same, from the same lists in plan.ts.
import type { ReactNode } from "react";
import { H2, Panel, Section } from "@/components/site/parts";
import { Name, Rows } from "./parts";
import { COSTS, GETS, hours, JOBS, MONTHS, N, said, total, WRONG } from "./plan";

const h3 = "display m-0 text-[27px] leading-[1.12] md:text-[31px]", THREE = "m-0 mt-5 grid gap-x-12 text-[19px] md:grid-cols-3";

export function Decide() {
  const [lead, ...team] = JOBS;
  return (
    <Panel on="petal" id="lead" labelledBy="lead-h">
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <H2 id="lead-h">If you lead it</H2>
          <p className="display m-0 mt-10 text-[clamp(76px,9vw,132px)] leading-[.86]">{total(lead.does)} hours</p>
          <p className="m-0 mt-4 max-w-[30ch] text-[20px]">of yours, over {MONTHS[0]} to {MONTHS[1]} months. You’d decide who joins, how many, what’s measured and when it stops.</p>
        </div>
        <table className="w-full self-start border-collapse text-[19px]">
          <caption className="sr-only">What the lead doctor would do, in hours</caption>
          <tbody>{lead.does.map((j) => <tr key={j.t}><th scope="row" className="border-t-2 border-petal-line py-3.5 pr-6 text-left font-normal">{j.t}</th><td className="border-t-2 border-petal-line py-3.5 text-right align-top text-[21px] font-semibold whitespace-nowrap">{said(hours(j))} h</td></tr>)}</tbody>
        </table>
      </div>
      <h3 className={`${h3} mt-16`}>And your team’s, for {N.start} people</h3>
      <dl className={THREE}>{team.map((x) => <div key={x.who} className="flex flex-col-reverse justify-end border-t-2 border-petal-line py-4"><dt className="mt-2 max-w-[44ch] text-muted-foreground"><b className="font-semibold text-foreground">{x.who}.</b> {x.does.map((j, i) => (i ? j.t.charAt(0).toLowerCase() + j.t.slice(1) : j.t)).join("; ")}</dt><dd className="display m-0 text-[48px] leading-none">{total(x.does)} h</dd></div>)}</dl>
      <p className="m-0 mt-2 max-w-[74ch] text-[19px] text-muted-foreground">All of these are our own estimates. Nobody has run it yet, so please correct them.</p>
      <h3 className={`${h3} mt-14`}>What it costs</h3>
      <dl className={THREE}>{COSTS.map(([t, b]) => <div key={t} className="border-t-2 border-petal-line py-4"><dt className="font-semibold">{t}</dt><dd className="m-0 mt-0.5 max-w-[44ch] text-muted-foreground">{b}</dd></div>)}</dl>
    </Panel>
  );
}

const ELSE: { key: string; cells: ReactNode[] }[] = [
  { key: "student", cells: [<Name t="A student, or the guide who signs" />, "Take it as a dissertation, in one of three sizes. The smallest needs twenty healthy people and no clinic.", <a href="/print/pilot-dissertation.pdf">The page for a dissertation</a>] },
  { key: "therapy", cells: [<Name t="A head of therapy" />, "Lend one therapist, for two sessions a person and one call a week, and one assessor who never sees Purna’s results.", <a href="/print/pilot-one-person.pdf">What the therapist does, step by step</a>] },
  { key: "committee", cells: [<Name t="On an ethics committee" />, "Read the protocol, change what’s wrong, and say yes or no. Nothing starts without your yes in writing, and anything serious comes back to you.", <><a href="/print/pilot-plan.pdf">The protocol</a><span className="mt-1.5 block"><a href="#open">What isn’t settled yet</a></span></>] },
  { key: "funder", cells: [<Name t="A funder" />, "Pay for the small things around it: tablets, the assessor’s fee, travel, translators and printing.", <a href="#bigger">What would make a bigger study worth it</a>] },
];

export const Reasons = () => (
  <Section labelledBy="wrong-h">
    <div className="grid gap-x-16 gap-y-16 lg:grid-cols-2">
      <div>
        <H2 id="wrong-h" className="text-[clamp(38px,4.4vw,60px)]">What could go wrong</H2>
        <p className="m-0 mt-4 text-[19px] text-muted-foreground">The likeliest first.</p>
        <ol className="m-0 mt-7 list-none p-0 text-[19px]">{WRONG.map(([t, b], i) => <li key={t} className="grid grid-cols-[2.4rem_1fr] border-t-2 border-border py-4 last:border-b-2"><span aria-hidden="true" className="display text-[26px] leading-[1.15]">{i + 1}</span><p className="m-0"><b className="font-semibold">{t}</b> <span className="text-muted-foreground">{b}</span></p></li>)}</ol>
      </div>
      <div>
        <h2 className="display m-0 text-[clamp(38px,4.4vw,60px)] text-balance">What you’d get</h2>
        <p className="m-0 mt-4 text-[19px] text-muted-foreground">And you can stop on any day.</p>
        <ul className="m-0 mt-7 list-none p-0 text-[19px]">{GETS.map(([t, b]) => <li key={t} className="border-t-2 border-border py-4 last:border-b-2"><b className="font-semibold">{t}</b> <span className="text-muted-foreground">{b}</span></li>)}</ul>
      </div>
    </div>
    <h3 id="you" className={`${h3} mt-20 scroll-mt-28`}>If you aren’t the one who leads</h3>
    <Rows className="mt-6" caption="What the pilot asks of everyone else" head={["If you’re", "It asks you to", "Start with"]} cols="lg:grid-cols-[0.8fr_1.6fr_1fr]" rows={ELSE} />
  </Section>
);
