// The committee's form, answered: ICMR's application for a first review, question by question, with a draft of each answer.
// Filling it in is an evening of work that would otherwise wait for the lead doctor. What only the clinic knows stays blank.
import type { ReactNode } from "react";
import { ICMR_ASKS } from "@/components/pilot/words";
import { JOIN, MONTHS, N, QUESTION, wouldShow } from "@/components/pilot/plan";
import { Blank, Page, type Paper } from "./paper";

const B = ({ w = "44mm" }: { w?: string }) => <Blank w={w} />;
type Row = [no: string, asks: string, answer: ReactNode];
const P = ({ n }: { n: string }) => <i>Protocol, {n}</i>;

const A: Row[] = [
  ["1 g", "Title, and a short one", <>{QUESTION.replace(/\?$/, "")}: a small study of feasibility. Short: The first pilot of Purna</>],
  ["1 f", "Type of review", "Full committee. Some of the people may be vulnerable, and there’s a minor increase over minimal risk"],
  ["1 h, i", "Protocol number and version; investigators", <>Purna’s draft 1, changed by us on <B w="26mm" />. Investigators, with their CVs: <B /></>],
  ["1 k", "How long it lasts", `${MONTHS[0]} to ${MONTHS[1]} months in all, about three of them with people. Four weeks for each person`],
  ["2", "Budget, and where it comes from", <>Total <B w="26mm" />. A small grant for tablets, the assessor’s time, travel, translators and printing, from <B />. The clinic gives its staff’s time</>],
];
const D: Row[] = [
  ["3 a", "Summary for people outside the field, 300 words at most", <>
    <p>After a stroke, some people stop noticing one side. They leave food on that side of the plate, bump into door frames, or miss half a page. It’s called spatial neglect, and many who have it don’t know. Looking for things on the missed side is an old exercise for it. Whether it helps in daily life, nobody has shown.</p>
    <p>Purna is a free tool for that exercise, on a tablet. People look for the whole things among broken ones, and when they’re stuck a bell rings from the side they miss. It has been tested so far only with simulated players.</p>
    <p>We want to know one thing: can people with neglect use it safely and comfortably at home, with their family beside them? {N.finish} to {N.start} people come to the clinic twice, practise at home ten times in two weeks, about ten minutes each time, and come back once. The family ticks a card after every session, and the therapist phones once a week. We count the sessions, everything that feels bad, and how easy they find it. Before that, {N.healthy} healthy people of a similar age do a five-minute check on the tablet twice. Nobody’s usual care changes. We publish what we find, good or bad. We don’t ask whether Purna treats anything, and {N.start} people couldn’t show it.</p></>],
  ["3 b", "Type of study", "Clinical, prospective, quantitative. One group, and nobody to compare it with"],
  ["4 a", "How many people, and why", <>{N.start} people with neglect and {N.healthy} healthy ones, all here. Something that one in five would run into turns up at least once {Math.round(wouldShow(0.2) * 100)} times in 100. It’s too few to show that practice helps, and the study doesn’t ask that. <P n="5" /></>],
  ["4 b", "Laboratories or work done elsewhere", "None"],
  ["4 c", "Who has judged the science", <>Our scientific committee, on <B w="26mm" />: <B /></>],
];
const C: Row[] = [
  ["5 a", "Who takes part, who asks them, and how", <>Healthy volunteers, and people in this clinic’s care. The therapist asks at a usual visit, and keeps a list of everyone who’s asked. No adverts, no posters</>],
  ["5 b", "Vulnerable people", <>Yes: older people, people with a disability, some who may not see what they miss, and staff among the healthy volunteers. Only people with neglect can answer the question. What protects them: the family from the first day, the sheet read aloud, saying it back before signing, a no that always counts, being asked again at each visit and call, and nobody asked by their own boss. <P n="3 and 9" /></>],
  ["5 b", "Who can and can’t join", <>They can if they {JOIN.can.join("; ")}. They can’t if they {JOIN.cannot.join("; ")}</>],
  ["5 c to e", "Money back, rewards, fees for finding people", "Travel is paid back. No rewards, and no fees for anybody"],
  ["6 a", "What could go wrong, and how it’s handled", <>A minor increase over minimal risk. Tiredness, dizziness, a headache, sore eyes or neck, being upset, and a fall. They sit, somebody is beside them, sessions are short, and there are rules for stopping a session, a person and the whole study. <P n="8" /></>],
  ["6 b", "What good may come of it", "For the person: none that we can promise. For others and for science: whether home practice like this can be done at all, before anyone runs a larger trial. The risk is small and watched, and no other group can answer it"],
  ["6 c", "Harm that’s expected, and how it’s reported", <>Yes, small ones. Anything serious reaches you within 24 hours, and our view of the cause within 14 days. <P n="8" /></>],
];
const E: Row[] = [
  ["7 a, d", "The sheet and the form: versions and languages", <>Version <B w="16mm" /> of <B w="26mm" />, in English, Hindi and Gujarati. Translated by <B />, turned back into English by <B /></>],
  ["7 b", "Kind of consent", "Signed. A thumbprint and a witness, for someone who can’t read or sign. Someone the law lets decide for them, if you allow that at all"],
  ["7 c", "Who asks for it, and with what", <>A clinician who isn’t the doctor who treats them, if there’s anyone else. The sheet is read aloud, and they tell us in their own words what they’ll do, what nobody knows, and how to stop. <P n="9" /></>],
  ["7 e, f", "A waiver; samples kept from before", "No waiver. No samples"],
  ["7 g", "What the sheet says", <>All ten things in ICMR’s box 5.1: {ICMR_ASKS.map((t) => t.charAt(0).toLowerCase() + t.slice(1)).join("; ")}. No photographs, no samples</>],
];
const M: Row[] = [
  ["8 a", "Who pays for taking part", "Nobody who takes part pays anything"],
  ["8 b to d", "If someone is harmed by it", <>Free treatment at <B />. Compensation from <B />. Treatment goes on until it’s clear what caused the harm</>],
];
const F: Row[] = [
  ["9 a", "Can results be traced to a person?", "They carry a code. One sheet, locked away in the clinic, says which code is whose"],
  ["9 b, c", "Who looks after them, and who analyses them", <>The lead doctor looks after them. <B /> analyses them here, and not Harsh Bhanushali, who made Purna</>],
  ["9 d, e", "For how long, and for anything else?", <><B w="16mm" /> years after the end. Any other use would need a new yes from each person, and from you</>],
  ["10 a, b", "Are results published, and are people told?", "Yes, whatever they say, and everyone who took part hears them in plain words"],
  ["10 c", "Can they go on with it afterwards?", "Yes. Purna is free on any phone, tablet or computer, if their therapist agrees"],
  ["10 d, e", "Sharing profits; commercial value; patents", "Families never pay for Purna. Its maker plans that clinics pay by the month one day, and that isn’t settled. There’s no patent"],
  ["11", "Conflicts of interest", "Harsh Bhanushali made Purna and would like it to do well, so Harsh doesn’t choose who joins, ask for consent, do the tests or the sums, or see a name. Any of ours:"],
];
const HAND: [string, string][] = [
  ["Cover letter", "You"], ["CVs of everyone who runs it, and their training in good clinical practice", "You, and Harsh"], ["Scientific committee’s yes", "You"], ["Detailed protocol", "Here"],
  ["Information sheet and consent form, in English, Hindi and Gujarati", "Here"], ["The translators’ signed word", "Open"], ["Forms and questions for every visit", "Here"], ["What Purna is, how it was tested, and its risks", "On the site, under Results and Trust"],
  ["Adverts", "None"], ["Permission for each test under copyright", "You, for the ones you choose"], ["Insurance, or who else pays for harm", "Open"], ["Agreement with whoever gives the money", "Once there’s a grant"],
  ["The regulator’s answer", "Open. Protocol, 14"], ["Registry number", "After your yes"],
];
const Table = ({ h, rows }: { h: string; rows: Row[] }) => <section className="part"><h2>{h}</h2><table className="a"><tbody>{rows.map(([n, q, a]) => <tr key={n + q}><td>{n}</td><td><b>{q}</b></td><td>{a}</td></tr>)}</tbody></table></section>;

export const committee: Paper = {
  file: "pilot-committee-form", title: "The first pilot of Purna: the committee’s form, answered",
  css: `
body{font-size:9.7pt;line-height:1.39}.page{padding-left:15mm;padding-right:15mm}h1{font-size:28pt;letter-spacing:-.03em;margin:3.4mm 0 1.6mm}
.part{margin-top:3mm}.part h2{font-size:14pt;padding-bottom:1.2mm;border-bottom:.7mm solid var(--night)}i{font-style:normal;color:var(--violet);font-weight:650;white-space:nowrap}
table{width:100%;border-collapse:collapse}td{padding:1.25mm 4mm 1.25mm 0;border-top:.25mm solid var(--line);vertical-align:top}tr:first-child td{border-top:0}td p+p{margin-top:1.2mm}
.a td:nth-child(1){width:15mm;color:var(--violet);font-weight:650;white-space:nowrap}.a td:nth-child(2){width:47mm}.a td:last-child{padding-right:0}
.hand{display:grid;grid-template-columns:1fr 1fr;gap:0 9mm;margin-top:1.2mm}.hand div{display:grid;grid-template-columns:1fr 32mm;gap:0 4mm;padding:1.1mm 0;border-top:.25mm solid var(--line)}.hand dd{font-weight:650}.soft{color:var(--soft);margin-top:1.6mm}`,
  body: <>
    <Page name="The committee’s form, answered" at={1} of={3}>
      <h1>The committee’s form, answered</h1>
      <p>A draft of every answer on ICMR’s common application form, in the form’s own order, for the lead doctor to change and copy across. Where only you know, there’s a line to write on.</p>
      <Table h="About the application" rows={A} />
      <Table h="About the research" rows={D} />
    </Page>
    <Page name="The committee’s form, answered" at={2} of={3}>
      <Table h="About the people" rows={C} />
      <Table h="Consent" rows={E} />
    </Page>
    <Page name="The committee’s form, answered" at={3} of={3}>
      <Table h="Money, and harm" rows={M} />
      <Table h="Results, and what happens to them" rows={F} />
      <section className="part"><h2>What to hand in with it</h2><dl className="hand">{HAND.map(([t, who]) => <div key={t}><dt>{t}</dt><dd>{who}</dd></div>)}</dl></section>
      <p className="soft">From the common forms of the Indian Council of Medical Research, and box 4.4 of its National Ethical Guidelines, 2017. Your committee may have a form of its own, ask for more copies, for slides, or for a meeting of your department first. Ask its office before you start.</p>
    </Page>
  </>,
};
