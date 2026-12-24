// Two pages of one side each, for the two people who can say yes: the page a lead doctor decides on, and the one a student can
// take to a guide as a dissertation topic. What they say in numbers comes from plan.ts.
import type { ReactNode } from "react";
import { CHOICES, COSTS, GETS, hours, JOBS, LOAD, MONTHS, N, QUESTION, said, total, WRONG } from "@/components/pilot/plan";
import { CONTACT, SITE } from "@/lib/facts";
import { Page, type Paper } from "./paper";

const here = `${SITE.replace("https://", "")}/pilot`;
const Part = ({ h, children, className = "" }: { h: string; children: ReactNode; className?: string }) => <section className={`part ${className}`}><h2>{h}</h2>{children}</section>;
const [lead, ...team] = JOBS, lot = CHOICES[0];
const LOOK = `
.page{padding-left:16mm;padding-right:16mm}h1{letter-spacing:-.03em}h2{font-size:15pt;margin-bottom:1.4mm}
.part{margin-top:3.6mm;padding-top:2.8mm;border-top:.7mm solid var(--night)}p+p{margin-top:1.6mm}
.dash li{padding-left:4mm;position:relative}.dash li+li{margin-top:1.1mm}.dash li:before{content:"";position:absolute;left:0;top:.62em;width:2.2mm;height:.5mm;background:var(--night)}
.end{margin-top:auto;padding-top:2.4mm}.next{display:flex;justify-content:space-between;align-items:center;gap:6mm;background:var(--petal);border-radius:4mm;padding:3mm 5mm}.next .d{font-size:13.4pt}`;

export const doctor: Paper = {
  file: "pilot-for-the-doctor", title: "The first pilot of Purna: one page for the lead doctor",
  css: `${LOOK}
body{font-size:10.2pt;line-height:1.38}h1{font-size:33pt;margin:4mm 0 2.4mm}
.facts{display:grid;grid-template-columns:1.1fr 1.1fr 1.1fr .8fr;margin-top:3.4mm;background:var(--marigold);border-radius:5mm;padding:3.4mm 1.5mm}.facts li{padding:0 4.4mm;line-height:1.24}.facts li+li{border-left:.4mm solid var(--night)}.facts b{display:block;font:800 21pt/1 Gabarito;letter-spacing:-.03em;margin-bottom:1.2mm}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 9mm}.cols .part:first-child{border-top:0}.cols .part{border-top-width:.35mm;border-color:var(--line)}
table{width:100%;border-collapse:collapse}td{padding:.95mm 0;border-top:.3mm solid var(--line);vertical-align:top}tr:first-child td{border-top:0;padding-top:0}td:last-child{text-align:right;white-space:nowrap;padding-left:4mm;font-weight:650}
.soft{color:var(--soft);font-size:9.2pt;line-height:1.34;margin-top:1.2mm}.plain li+li{margin-top:1.5mm}`,
  body: (
    <Page name="For the lead doctor">
      <h1>Would you lead the first pilot?</h1>
      <p><b>Purna</b> is free practice for people who stop noticing one side after a stroke. On a tablet at home, they look for the whole things among broken ones, and a bell rings from the missed side when they’re stuck. It’s a practice tool, not a medical device, tested so far only with simulated players. Nobody knows yet whether it helps.</p>
      <p><b>The pilot asks one thing:</b> {QUESTION.charAt(0).toLowerCase() + QUESTION.slice(1)} No clinic has agreed yet, no ethics committee has been asked, and you’d decide every part of it.</p>
      <ul className="facts">
        <li><b>{total(lead.does)} hours</b>of yours, over {MONTHS[0]} to {MONTHS[1]} months</li><li><b>{team.reduce((n, x) => n + total(x.does), 0)} hours</b>of your team’s, over about three</li><li><b>{N.start} people</b>at most, for four weeks each</li><li><b>No fee</b>for Purna</li>
      </ul>
      <div className="cols">
        <div>
          <Part h="What you’d do"><table className="hours"><tbody>{lead.does.map((j) => <tr key={j.t}><td>{j.t}</td><td>{said(hours(j))} h</td></tr>)}</tbody></table></Part>
          <Part h="What your team would do">
            <table className="hours"><tbody>{team.map((x) => <tr key={x.who}><td><b>{x.who}:</b> {x.does.map((j) => j.t.charAt(0).toLowerCase() + j.t.slice(1)).join("; ")}</td><td>{total(x.does)} h</td></tr>)}</tbody></table>
            <p className="soft">Our own estimates, for {N.start} people. Please correct them.</p>
          </Part>
          <Part h="What it costs"><ul className="plain">{COSTS.map(([h, b]) => <li key={h}><b>{h}:</b> {b.charAt(0).toLowerCase() + b.slice(1)}</li>)}</ul></Part>
        </div>
        <div>
          <Part h="What could go wrong, likeliest first"><ul className="plain">{WRONG.map(([h, b]) => <li key={h}><b>{h}</b> {b}</li>)}</ul></Part>
          <Part h="What you’d get"><ul className="plain">{GETS.map(([h, b]) => <li key={h}><b>{h}</b> {b}</li>)}</ul></Part>
          <Part h="One thing worth adding"><p><b>{lot.t}.</b> It’s the cheapest way to a first hint about daily life. {lot.costs} The protocol says how.</p></Part>
        </div>
      </div>
      <div className="end"><div className="next"><span className="d">The next step is twenty minutes, in person or by phone. You’d say yes to a talk, not to a pilot.</span><span>Harsh Bhanushali<br />{CONTACT}</span></div></div>
    </Page>
  ),
};

const SIZES: { h: string; q: string; who: string; you: string; tell: string; long: string; not: string }[] = [
  { h: "Small", q: "How much does Purna’s check move by itself?", who: `${N.healthy} healthy people of a similar age`, you: "The check, twice, a few days apart", tell: "How far the second is from the first", long: `About ${LOAD.checks * 0.25} hours`, not: "Anything about neglect" },
  { h: "Middle", q: "Does the check agree with the tests therapists use?", who: "People after a stroke, with and without neglect. Your guide says how many", you: "One visit each: the check, a cancellation test on paper, and the Catherine Bergego Scale", tell: "Where the three agree, and where they don’t", long: "About an hour a person", not: "Whether practice helps" },
  { h: "Large", q: "Can people with neglect practise with it at home, safely and comfortably?", who: `${N.finish} to ${N.start} people with neglect, and whoever sits with them`, you: "This pilot, as its therapist or its assessor, never both", tell: "Sessions done, side effects, ease of use, and how many joined and finished", long: `${total(team[0].does)} hours as the therapist, ${total(team[1].does)} as the assessor`, not: "Whether practice helps" },
];
const ROW: [string, keyof (typeof SIZES)[number]][] = [["Who takes part", "who"], ["What you’d do", "you"], ["What you’d report", "tell"], ["Your time with people", "long"], ["What it can’t show", "not"]];

export const dissertation: Paper = {
  file: "pilot-dissertation", title: "The first pilot of Purna: as a dissertation",
  css: `${LOOK}
body{font-size:10.2pt;line-height:1.37}h1{font-size:33pt;margin:4mm 0 2.4mm}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:4mm}th{text-align:left;vertical-align:top;font-weight:650}thead th{padding:0 5mm 2mm 0}thead .d{display:block;font-size:21pt;line-height:1.05;margin-bottom:1mm}thead th:first-child{width:29mm}td,tbody th{border-top:.3mm solid var(--line);padding:1.4mm 5mm 1.4mm 0;vertical-align:top}tbody tr:first-child>*{border-top:.7mm solid var(--night)}tr>*:last-child{padding-right:0}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 9mm}`,
  body: (
    <Page name="As a dissertation">
      <h1>Looking for a dissertation topic?</h1>
      <p><b>Purna</b> is free practice, on a tablet, for people who stop noticing one side after a stroke. It’s built, and tested so far only with simulated players. This page is for a student of physiotherapy or occupational therapy, and for the guide who signs.</p>
      <table className="sizes">
        <thead><tr><th />{SIZES.map((s) => <th key={s.h}><span className="d">{s.h}</span>{s.q}</th>)}</tr></thead>
        <tbody>{ROW.map(([t, k]) => <tr key={k}><th>{t}</th>{SIZES.map((s) => <td key={s.h}>{s[k]}</td>)}</tr>)}</tbody>
      </table>
      <div className="cols">
        <Part h="What Purna gives you">
          <ul className="dash">
            <li>The software, free, and the same from your first person to your last.</li>
            <li>Every search as a file: what was found and when, in which order, and which side they looked at.</li>
            <li>A practice file from simulated players, to get your sums ready: {SITE.replace("https://", "")}/results</li>
            <li>Drafts of the protocol, the consent papers and the forms: {here}</li>
          </ul>
        </Part>
        <Part h="What stays yours">
          <ul className="dash">
            <li>The question, the reading behind it, and the protocol your committee sees, in your own words.</li>
            <li>The people, the tests and the data. They belong to you and your college.</li>
            <li>The sums, and what you conclude. You needn’t show us first, and we can’t change a word.</li>
          </ul>
        </Part>
      </div>
      <Part h="Before anyone sits down">
        <ul className="dash">
          <li><b>Your ethics committee says yes in writing.</b> Only it can say what needs no review, also with healthy people.</li>
          <li><b>Then the study goes on the public registry.</b> Student and guide sign for that together.</li>
          <li><b>For the large one, the regulator’s answer is in the file:</b> does a pilot of Purna need its permission too?</li>
          <li><b>You say who made it.</b> Harsh Bhanushali did, and would like it to do well. So Harsh does none of the tests.</li>
        </ul>
      </Part>
      <div className="end"><div className="next"><span className="d">Tell us which size, and when your topic is due.</span><span>Harsh Bhanushali<br />{CONTACT}</span></div></div>
    </Page>
  ),
};
