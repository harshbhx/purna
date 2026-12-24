// The protocol: the whole plan, with the eighteen things ICMR asks a protocol to say (National Ethical Guidelines, 2017, box
// 4.4 b). "You decide" marks what waits for the lead doctor. Numbers and lists come from plan.ts, like the page's.
import { Fragment, type ReactNode } from "react";
import { flowerLine } from "@/components/pilot/line";
import { ANSWERS, BESIDE, BIGGER, CHOICES, couldStillBe, EMERGENCY, JOIN, lasts, LATER, LOT_SHOWS, MONTHS, N, QUESTION, STEPS, STOPS, TRIED, WAITS, WEEKS, wouldShow, type Measure } from "@/components/pilot/plan";
import { Before, Four, One, Phone } from "@/components/pilot/things";
import { Words } from "@/components/pilot/words";
import { CONTACT, SITE } from "@/lib/facts";
import { SERIOUS } from "./folder";
import { Blank, Page, type Paper } from "./paper";

const You = () => <span className="you">You decide</span>;
const here = SITE.replace("https://", "");
/** The sources at the end, numbered in the order they're used, and how to find each one from paper. */
const NOTES = [
  ["esposito", "Esposito and others, 2021, 41 studies, doi 10.1016/j.rehab.2020.10.010."], ["overman", "Overman and others, 2024, 27 studies, PMC11346719."], ["cochrane", "Cochrane review, 2021, 65 trials, PMC8247630."],
  ["rossit", "Rossit and others, University of East Anglia: home-based visuomotor feedback training."], ["home", "Health Research Authority, UK: Can we use c-SIGHT for spatial neglect in stroke survivor’s homes? REC 20/EE/0107."],
  ["roy", "Roy and Chippala, 2024, Journal of Clinical and Diagnostic Research 18(10), YC28."], ["dose", "Purna’s research log, github.com/harshbhx/purna, docs/10-RESEARCH.md, line E11."], ["aware", "Kortte and Hillis, PMC3039433."],
  ["icmr", "Indian Council of Medical Research, National Ethical Guidelines, 2017: 2.1, 2.6, 4.8, 5, 6 and box 4.4."], ["kfnap", "KF-NAP, Kessler Foundation, manual of 2023: for trained people only. KF-NAP Plus: doi 10.1080/23279095.2026.2729519."],
  ["bergego", "Catherine Bergego Scale, sralab.org: free, no course needed."], ["sus", "System Usability Scale, about 500 studies, measuringu.com/sus."], ["consort", "CONSORT extension for pilot and feasibility trials, 2016, PMC5076380."],
  ["lot", "The method: Bouwmeester and Jongerling, 2020, PMC7004358."], ["sim", "Our own simulation: github.com/harshbhx/purna, family/scripts/papers/pilot/lot.py."], ["falls", "Chen and others, 2015, PMC4519421."], ["zero", "Eypasch and others, BMJ, 1995, PMC2550668."],
  ["data", "Digital Personal Data Protection Rules, 2025, G.S.R. 846(E): rules 3, 7, 11, 14 and 16."], ["cdsco", "CDSCO, guidance on medical device software, CDSCO/MD/GD/MDSW/01/2026, 5.2 and 12.2, and its answers on medical devices, questions 113, 121 and 122."],
  ["ctri", "Clinical Trials Registry of India, ctri.nic.in, questions and answers."],
] as const;
const Note = ({ id }: { id: (typeof NOTES)[number][0] }) => <sup>{NOTES.findIndex((n) => n[0] === id) + 1}</sup>;

/** The four weeks as one line, on white paper: week 2 marigold, week 3 night, like the mark itself. */
const W = 1240, GROUND = 300, CX = 752, CY = 122, R = 117, THICK = 5, X = [0, 240, 558, 972];
function Line() {
  const f = flowerLine({ cx: CX, cy: CY, r: R, ground: GROUND, from: X[0] + 11, to: W - 8, width: THICK });
  return (
    <svg viewBox={`0 0 ${W} ${GROUND + 16}`} role="img" aria-label="One line for four weeks: from the clinic, ten petals for the ten sessions at home, and back to the clinic." style={{ width: "100%", height: "auto" }}>
      {f.petals.map((p) => <g key={p.n}><path d={f.inner} transform={`translate(${CX} ${CY}) rotate(${p.angle})`} fill={p.week === 2 ? "var(--marigold)" : "var(--night)"} /><text x={p.x} y={p.y} dy=".35em" textAnchor="middle" fill={p.week === 2 ? "#2a1140" : "#fff"} style={{ font: "800 20px Gabarito" }}>{p.n}</text></g>)}
      <path d={f.d} fill="none" stroke="var(--night)" strokeWidth={THICK} strokeLinecap="round" strokeLinejoin="round" />
      <g transform={`translate(0 ${GROUND})`}><Before thick={THICK} /><g transform={`translate(${X[1]} 0)`}><One thick={THICK} /></g><g transform={`translate(${X[3]} 0)`}><Four thick={THICK} /></g>{[-104, 104].map((d) => <g key={d} transform={`translate(${CX + d} ${-THICK / 2}) scale(.86)`}><Phone /></g>)}</g>
      {["Week 2", "Week 3"].map((t, i) => <text key={t} x={CX + (i ? 142 : -142)} y={GROUND - 16} textAnchor={i ? "start" : "end"} fill="var(--soft)" style={{ font: "650 17px Digits, Atkinson" }}>{t}</text>)}
    </svg>
  );
}

const Part = ({ n, h, children }: { n: number; h: string; children: ReactNode }) => <section className="part"><h2><span>{n}</span> {h}</h2><div>{children}</div></section>;
const Measures = ({ rows }: { rows: [string, Measure[]][] }) => (
  <table className="m">
    <tbody>{rows.map(([h, list]) => <Fragment key={h}><tr className="group"><th colSpan={3}>{h}</th></tr>{list.map((m) => <tr key={m.what}><td><b>{m.what}</b>{m.more ? <>. {m.more}{m.what.startsWith("Neglect") && <><Note id="kfnap" /><sup>,</sup><Note id="bergego" /></>}</> : null}</td><td>{m.when}</td><td>{m.who}</td></tr>)}</Fragment>)}</tbody>
  </table>
);
const Rows = ({ head, rows, wide }: { head: string[]; rows: ReactNode[][]; wide: string }) => <table className={wide}><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{j ? c : <b>{c}</b>}</td>)}</tr>)}</tbody></table>;
const inHundred = (x: number) => Math.round(x * 100);
/** Named by the lead doctor, so a line to write on. */
const Who = ({ t }: { t: string }) => <div><dt>{t}</dt><dd><Blank w="100%" /></dd></div>;

const DOES: ReactNode[][] = [
  ["The lead doctor", "Who joins, what stops, what’s reported", "Everything, by code", "The tests"],
  ["The therapist", "The list, the practice, the calls, the tablets", "All but the test sheets", "The tests"],
  ["The assessor", "The tests, before and after", "Their own sheets, one visit at a time", "Anything of Purna’s"],
  [<>Whoever explains it <You /></>, "The sheet, the questions, the signatures", "The consent papers", "Being the doctor who treats them, if there’s anyone else"],
  [<>Whoever does the sums <You /></>, "Section 12, from the files", "The files, by code", "Being Harsh, or the therapist"],
  ["Harsh Bhanushali, who made Purna", "Sets up the tablets, shows how, mends", "The files, by code, at the end", "Who joins, consent, the tests, the sums"],
];
const KEPT: ReactNode[][] = [
  ["Names, ages, phone numbers", "To reach them", "On one sheet, locked away in the clinic. It’s the only place where a name meets a code"],
  ["The signed forms", "To show that they said yes", "Locked away in the clinic, apart from everything with a code on it"],
  ["Tests, records, cards, last questions", "To answer the question", "On paper in the clinic, by code"],
  ["What the tablet keeps: what was found and when, how far they looked, the hints, how it felt", "To answer the question", "On the tablet, which stays offline. At the last visit it goes to the clinic’s computer by cable, with one copy elsewhere, and the tablet is wiped"],
];
const PAYS: ReactNode[][] = [
  [`${Words(N.tablets)} tablets, for people in turn`, "The grant"], ["The assessor’s time", "The grant"], ["Travel to the clinic", "The grant"], ["Translators, both ways", "The grant"], ["Printing", "The grant"], ["The committee’s fee", <You key="y" />], ["Treatment and other losses, if someone is harmed", "The sponsor"],
];

const first = (
  <Page name="The protocol" at={1} of={6}>
    <div className="head">
      <h1>The first pilot of Purna</h1>
      <p className="q d">{QUESTION}</p>
      <p>That’s the only question. It doesn’t ask whether Purna treats anything. The pilot is in preparation and planned for 2027: no clinic has agreed yet, and no ethics committee has been asked. This is our draft for a lead doctor, and <You /> marks what waits for you.</p>
      <dl className="who"><Who t="Lead investigator" /><Who t="Clinic, and who signs as sponsor" /><Who t="Therapist" /><Who t="Assessor" /><Who t="Ethics committee, and its number" /><Who t="Registry number" /></dl>
    </div>
    <Part n={1} h="In short">
      <p>After a stroke, some people stop noticing one side. It’s called spatial neglect. Purna is free practice for it, on a tablet: they look for the whole things among broken ones on a table, and when they’re stuck a bell rings from the side they miss. It’s a practice tool, not a medical device, tested so far only with simulated players. In this pilot, {N.finish} to {N.start} people practise at home for two weeks, ten sessions in all, with someone from the family beside them. We count the sessions they do, everything that feels bad, and how easy they find it. Before them, {N.healthy} healthy people do Purna’s own check twice.</p>
    </Part>
    <section className="weeks">
      <div className="over"><div><h2>One person’s four weeks</h2><p>Their usual care goes on, unchanged. They can leave at any point, without giving a reason.</p></div><dl><dt>{N.clinicVisits}</dt><dd>visits to the clinic</dd><dt>{N.sessions}</dt><dd>sessions at home</dd><dt>{N.calls}</dt><dd>phone calls</dd></dl></div>
      <Line />
      <ol>{WEEKS.map((w) => <li key={w.id}><h3>{w.when}</h3><p><b>{w.where}.</b> {w.what}</p></li>)}</ol>
    </section>
    <Part n={2} h="Why this study">
      <p>After a stroke on the right side of the brain about 4 in 10 people have neglect, after one on the left about 2 in 10.<Note id="esposito" /> Six months later, more than 4 in 10 of them still do.<Note id="overman" /> A review of 65 trials couldn’t say whether any treatment helps in daily life.<Note id="cochrane" /></p>
      <p>Practice at home has been tried: twenty people did ten sessions at home after two with a researcher,<Note id="rossit" /> and a British committee gave a favourable opinion to a study in which people practise alone, thirty minutes twice a day for ten days.<Note id="home" /> In India, 32 people in a hospital in Mangaluru took part in a trial of teaching about neglect.<Note id="roy" /> Purna itself has never been studied with people. Whether they manage it, and how it feels, no simulation can show.</p>
      <p><b>The amount.</b> Ten sessions of about ten minutes make 100 minutes in all. The trials that found something used 250 or more,<Note id="dose" /> and none has compared amounts. So this is enough to see whether practice is safe and comfortable, and too little to expect that it helps.</p>
    </Part>
  </Page>
);

const second = (
  <Page name="The protocol" at={2} of={6}>
    <Part n={3} h="Why people who may be vulnerable">
      <p>Only people with neglect can answer the question. Many of them don’t know they have it,<Note id="aware" /> and many depend on others. So the family is there from the first day; nobody signs before they’ve said it back in their own words; a no from the person counts, whoever else says yes; and both are asked again at every visit and in every call. Studies with vulnerable people go to the full committee, however small the risk.<Note id="icmr" /></p>
    </Part>
    <Part n={4} h="What’s measured">
      <Measures rows={[["These answer the question", ANSWERS], ["These are tried out, because a bigger study would need them", TRIED]]} />
      <p><b>Purna’s own numbers are never the result:</b> people can get better at a task without getting better. On the last day the tests come first. Before the start, the clinic gets permission for each test it uses, where one is needed.</p>
      <p className="lead"><b>A bigger study would be worth it if all four of these are met,</b> agreed before anyone joins:<Note id="consort" /> <You /></p>
      <ol className="four">{BIGGER.map((b) => <li key={b.id}><h3>{b.t}</h3><p>{b.b}{b.id === "ease" && <Note id="sus" />}</p></li>)}</ol>
      <p>If not, we change Purna or stop, and publish that too. Better test scores wouldn’t count: with {N.start} people and no comparison, they could be chance or natural healing.</p>
    </Part>
    <Part n={5} h="Who takes part">
      <div className="two">
        <div><b>They can if they</b><ul className="marks">{JOIN.can.map((t) => <li key={t}><i className="whole" />{t}</li>)}</ul></div>
        <div><b>They can’t if they</b><ul className="marks">{JOIN.cannot.map((t) => <li key={t}><i className="broken" />{t}</li>)}</ul></div>
      </div>
      <p><b>How they’re asked.</b> At a usual visit, by the clinic. There are no posters and no adverts, and nobody is paid for finding people. Everyone who’s asked goes on the list, also when the answer is no.</p>
      <p><b>How many, and why.</b> {N.finish} to {N.start} people. We suggest starting with {N.start}, so that at least {N.finish} finish. <You /> A pilot this small is there to find trouble: something that one person in five would run into turns up at least once {inHundred(wouldShow(0.2))} times in 100, and something that one in ten would, {inHundred(wouldShow(0.1))} times. It’s far too small to show that practice helps.</p>
      <p><b>How long.</b> If two people join a week, the last one finishes after {lasts(2)} weeks; if one does, after {lasts(1)}. If fewer than five have joined after two months, we stop and ask why. <You /></p>
    </Part>
  </Page>
);

const third = (
  <Page name="The protocol" at={3} of={6}>
    <section className="part"><div>
      <p><b>Before them, {N.healthy} healthy people</b> of a similar age do Purna’s check twice, a few days apart. That, and the two in week 1, would show how much a check moves by chance. Nobody has measured it yet. Staff and relatives may find it hard to say no, so nobody’s boss asks them, and their paper says that nothing changes if they refuse.</p>
      <p><b>{LATER.who}, aren’t in it.</b> {LATER.why} {LATER.then} <You /></p>
    </div></section>
    <Part n={6} h="What happens at each visit">
      <Rows wide="v" head={["When", "In this order"]} rows={[
        ["First visit", "They sign. The assessor’s tests. Purna’s check, alone. A test of the bell: do they hear it on the right side? About ten minutes of practice with the therapist, from the easiest level."],
        ["Second visit, a few days later", "The check again, on another table. Practice, run by the family this time. The therapist sets the level. The tablet, its charger and the card go home."],
        ["At home, two weeks", "Ten sessions, on most days. A session is several rounds: about ten minutes of searching, 15 to 20 with the rests. Halfway, the check. Whoever sits with them ticks the card. The therapist phones once a week and asks about every session, falls, and whether both want to go on."],
        ["Last visit", "The same tests by the same assessor, before anything else. The last check. The last questions. A talk. The results come off the tablet, and it’s wiped for the next person."],
      ]} />
      <p><b>Purna stays the same from the first person to the last.</b> All tablets are set up on one day and never go online, so nothing on them can change. The code of that day is marked, for anyone to read. The warm-up, things to follow before a round, stays switched off: it would be a second thing tried at once. If a fault has to be mended for safety, that’s a change to this protocol, and it goes to the committee first.</p>
      <p><b>Leaving.</b> Anyone can leave at any time. Their therapy and medicines stay as they are, before, during and after. What they did until then counts, unless they want it deleted.</p>
    </Part>
    <Part n={7} h="What you could add, and what it costs">
      <Rows wide="c" head={["", "What it gives", "Its price"]} rows={CHOICES.map((c) => [<>{c.t} {c.id === "lot" && <You />}</>, c.gives, c.costs])} />
      <p><b>How the lot works.</b> At the first visit there are the tests and the first check, and no practice. The family picks one everyday thing that goes wrong most days, and ticks it each day: yes or no. A third of the people wait {WAITS[0]} week, a third {WAITS[1]} and a third {WAITS[2]}, in an order drawn before the first of them joins and kept in closed envelopes. Then comes the second visit, with both practices and a rest between them, and the two weeks at home. The calls are made by someone who doesn’t know whose practice has begun. The sums use the first three weeks, which everybody has: on each day, those who practise beside those who still wait.<Note id="lot" /></p>
      <p><b>What it could show.</b> Say the thing goes wrong on six days in ten. If practice brings that to three at once, {LOT_SHOWS.atOnce} of 100 such pilots would show it; if it takes the two weeks, {LOT_SHOWS.slowly} would. Healing by itself doesn’t fool it, because it goes on in those who wait too.<Note id="sim" /></p>
    </Part>
  </Page>
);

const fourth = (
  <Page name="The protocol" at={4} of={6}>
    <Part n={8} h="What could go wrong, and what stops it">
      <p><b>What we expect:</b> tiredness, dizziness, a headache, sore eyes, a stiff neck, and being upset at missing things. A fall would be worse: in one hospital 14 of 74 people with neglect fell during their stay, and 1 of 34 without it.<Note id="falls" /> So nobody stands up to practise, and somebody sits beside them every time. Nothing on the screen flashes.</p>
      <p><b>How risky.</b> We’d call it what ICMR calls a minor increase over minimal risk: they could fall or be upset, and not everyone can judge that for themselves. The committee decides.<Note id="icmr" /></p>
      <dl className="stops">
        <div className="now"><dt>{EMERGENCY.h}</dt><dd>{EMERGENCY.b}</dd></div>
        {STOPS.map((s) => <div key={s.what}><dt>{s.what}</dt><dd><b>{s.when}</b> {s.then}</dd></div>)}
      </dl>
      <p><b>Serious means:</b> {SERIOUS.map((t) => t.charAt(0).toLowerCase() + t.slice(1)).join("; ")}. The lead doctor tells the ethics committee within 24 hours of hearing of it, nights and holidays included, and reports within 14 days whether Purna had a part in it.<Note id="icmr" /> There’s a form for it. Smaller things go on the card and the record, and reach the committee with the results.</p>
      <p><b>If someone is harmed by the pilot,</b> their treatment is free, and other losses are made good. The sponsor pays, and the committee decides how much. <b>If they fall ill for another reason,</b> the clinic treats them as it would anyone.</p>
    </Part>
    <Part n={9} h="Consent">
      <p>The information sheet goes home before the first visit, in Gujarati, Hindi or English. At the visit it’s read aloud, with the family there. Before anyone signs, they say in their own words what they’d do, what nobody knows yet, and how to stop. If they can’t, they don’t join that day. {BESIDE} The healthy people sign a paper of their own.</p>
      <p><b>If they can’t read or sign,</b> a thumbprint is enough, and a witness who can read signs too: not family, and not part of the study. <b>If they can’t decide for themselves,</b> the committee says whether they can join at all. Then the person the law lets decide for them signs. Someone who says a court or an authority made them the guardian shows the paper that says so.<Note id="data" /> The Hindi and Gujarati papers are our own drafts. A translator checks them, somebody else turns them back into English, and both sign for it.</p>
    </Part>
    <Part n={10} h="Who does what, and who may see what">
      <Rows wide="does" head={["Who", "Does", "May see", "Never"]} rows={DOES} />
    </Part>
  </Page>
);

const fifth = (
  <Page name="The protocol" at={5} of={6}>
    <Part n={11} h="What’s kept, and how">
      <Rows wide="k" head={["What", "Why", "Where"]} rows={KEPT} />
      <p>Nobody records faces, voices, addresses or medical records for this study. The clinic keeps everything for <Blank w="13mm" /> years after the end, then destroys it. A tablet that gets lost holds a code and rounds, and no name; it’s locked with a number.</p>
      <p><b>India’s rules for personal data</b> start to apply in 2027, and these papers already follow them.<Note id="data" /> What’s kept is on a page of its own, on the back of the consent form. Taking a yes back is as easy as giving it. If something leaks, the people are told at once, and the Data Protection Board gets the whole story within 72 hours. A complaint is answered within 90 days. Who answers for it, in the clinic: <Blank w="46mm" /></p>
    </Part>
    <Part n={12} h="The plan for the numbers">
      <ul className="dash">
        <li><b>Sessions:</b> for each person, how many of the ten, from the card, with the tablet’s own count beside it. For all of them, the middle, the lowest and the highest, and how many did at least {N.done}.</li>
        <li><b>Side effects:</b> every one of them, with the code, the session, how bad it was and what was done. How many people had any, and in how many sessions.</li>
        <li><b>Ease of use:</b> each family’s number out of 100, the middle, the lowest and the highest. We found no checked Hindi or Gujarati version of the scale, so answers in those languages are shown apart.</li>
        <li><b>The list:</b> asked, could join, said yes, finished, and why not.</li>
        <li><b>Purna’s check:</b> how far the second is from the first, for the {N.healthy} healthy people and for the {N.start}. Then beside the paper test: do the two agree about the side, and about how much?</li>
        <li><b>The tests before and after</b> are shown for each person. Nobody calculates whether they changed “significantly”.</li>
        <li><b>If a lot decides the start:</b> how much the daily count changes at the start of practice, on average, beside every other way the lot could have fallen.</li>
      </ul>
      <p>Everyone who started is counted, also those who stopped. What’s missing is shown as missing, and never filled in. Few people make wide margins: if 12 of 15 finish, the true share could be anywhere from 52 to 96 in 100. And no harm in {N.start} people doesn’t prove it’s safe: the true chance of it could still be as high as {inHundred(couldStillBe(N.start))} in 100.<Note id="zero" /> This section is settled before the first person joins.</p>
    </Part>
    <section className="part"><h2>From a clinic’s yes to the results: {MONTHS[0]} to {MONTHS[1]} months</h2><div><ul className="dash">{STEPS.slice(1).map((s) => <li key={s.t}>{s.t}. <b>{s.long}.</b></li>)}</ul></div></section>
  </Page>
);

const sixth = (
  <Page name="The protocol" at={6} of={6}>
    <Part n={13} h="Who’s behind it, and who pays">
      <p>Harsh Bhanushali, an engineering student, made Purna and would like it to do well. That’s a conflict of interest, and the last row of section 10 is the answer to it. Whoever starts the study, the doctor or the clinic, is its sponsor.<Note id="icmr" /> Nobody who takes part pays anything or is paid; travel is paid back.</p>
      <Rows wide="p" head={["What it needs", "Who pays", "How much"]} rows={PAYS.map(([a, b]) => [a, b, <Blank key="b" w="30mm" />])} />
      <p>The grant isn’t there yet. Nobody joins before it is, and before it’s written down who covers harm.</p>
    </Part>
    <Part n={14} h="The regulator and the registry">
      <p>Purna makes no medical claim. But India’s regulator doesn’t count software as wellness if its purpose names a disease or a disorder, and Purna’s names neglect after a stroke. A study of a device that has no licence yet needs its permission, also at a university.<Note id="cdsco" /> So we ask in writing, before the committee meets: is Purna, used as in this protocol, a medical device, and does this pilot need permission (form MD-22)?</p>
      <dl className="who"><Who t="Asked on" /><Who t="The answer, and its date" /></dl>
      <p>After the committee’s yes, and before anyone joins, the pilot goes on the public registry.<Note id="ctri" /></p>
    </Part>
    <Part n={15} h="Afterwards">
      <p>Everyone who took part is told what was found, in plain words. The results are published whatever they say, with no names. Purna stays free on any phone, tablet or computer, so nobody loses it when the tablet goes back.</p>
    </Part>
    <Part n={16} h="Signed">
      <p>We’ve read this protocol. We’ll start only after the committee’s yes in writing, do the study as it’s written here and by ICMR’s guidelines, and report every harm and every change.</p>
      <div className="sign"><span>Lead investigator</span><span>Signature</span><span>Date</span></div><div className="sign"><span>With them</span><span>Signature</span><span>Date</span></div><div className="sign"><span>Harsh Bhanushali, who made Purna</span><span>Signature</span><span>Date</span></div>
    </Part>
    <div className="end">
      <p className="notes">{NOTES.map(([id, t], i) => <span key={id}><b>{i + 1}</b> {t} </span>)}Links to all of them: {here}/pilot. Written by Harsh Bhanushali, {CONTACT}</p>
    </div>
  </Page>
);

export const plan: Paper = {
  file: "pilot-plan", title: "The first pilot of Purna: the protocol",
  css: `
body{font-size:9.6pt;line-height:1.39}.page{padding-left:15mm;padding-right:15mm}
.part>div>p+p,ul+p,.two+p,table+p,ol+p,dl+p,p+.dash,p+table{margin-top:1.5mm}
sup{font-size:.7em;line-height:0;font-weight:650;color:var(--violet);margin-left:.2mm}
.you{display:inline-block;padding:0 1.7mm;border-radius:2mm;background:var(--marigold);font-weight:650;font-size:.84em;line-height:3.8mm;white-space:nowrap}
.head h1{font-size:29pt;margin-top:3.4mm;letter-spacing:-.03em}.head .q{font-size:14.6pt;line-height:1.14;margin:1.6mm 0 1.8mm;max-width:160mm;font-weight:650;letter-spacing:-.015em}
.who{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm;margin-top:.8mm}.who div{display:flex;align-items:flex-end;gap:2mm;margin-top:2.6mm}.who dt{white-space:nowrap;font-weight:650}.who dd{flex:1}
.weeks{position:relative;margin-top:2.8mm;padding-top:2.4mm;border-top:.35mm solid var(--line)}.weeks h2{font-size:14.4pt;margin-bottom:1.2mm}.over{position:absolute;left:0;right:0;display:flex;justify-content:space-between}.over>div{width:62mm}.over dl{display:grid;grid-template-columns:7mm 1fr;gap:.9mm 0;width:39mm;align-items:baseline}.over dt{font:800 13pt/1 Gabarito}
.weeks>svg{width:94%!important;margin:0 auto}.weeks ol{display:grid;grid-template-columns:240fr 318fr 414fr 268fr;margin-top:1.2mm}.weeks li{padding-right:3.4mm}.weeks li:last-child{padding-right:0}.weeks h3{font-size:11.2pt}.weeks li p{margin-top:.5mm;font-size:9pt}
.part{margin-top:2.8mm;padding-top:2.3mm;border-top:.35mm solid var(--line)}.part h2{font-size:14pt;margin-bottom:1.1mm}.part h2 span{color:var(--violet);margin-right:.6mm}.body>.part:first-child{border-top:0;margin-top:1.4mm}
.two{display:grid;grid-template-columns:1.12fr 1fr;gap:0 5mm}
.marks li{display:flex;gap:1.8mm;align-items:baseline}.marks i{flex:none;width:2.6mm;height:2.6mm;border-radius:50%;translate:0 .25mm}.whole{background:var(--marigold);border:.35mm solid var(--night)}.broken{border:.55mm solid var(--night);border-left-color:transparent}
.dash li{padding-left:3.4mm;position:relative}.dash li+li{margin-top:.7mm}.dash li:before{content:"";position:absolute;left:0;top:.62em;width:1.8mm;height:.4mm;background:var(--night)}
table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:650}td,th{padding:.75mm 4mm .75mm 0;vertical-align:top}td{border-top:.25mm solid var(--line)}thead th{color:var(--violet);padding-top:0}tr>:last-child{padding-right:0}
.m .group th{padding-top:1.5mm;color:var(--violet)}.m .group:first-child th{padding-top:0}.m td:nth-child(1){width:50%}.m td:nth-child(2){width:18%}
.v td:first-child{width:34mm}.c td:first-child{width:45mm}.c td:nth-child(3){width:66mm}.k td:first-child{width:52mm}.k td:nth-child(2){width:34mm}.does td{padding-top:.5mm;padding-bottom:.5mm}.does td:first-child{width:44mm}.does td:nth-child(2){width:48mm}.does td:nth-child(3){width:38mm}.p td:nth-child(2){width:40mm}.p td:nth-child(3){width:34mm}
.lead{margin-top:2.4mm!important}.four{display:grid;grid-template-columns:.9fr 1fr 1.12fr 1fr;gap:0 6mm;margin-top:1.2mm}.four h3{font-size:11.6pt;line-height:1.08}.four p{margin-top:.5mm}
.stops{margin-top:1.8mm}.stops div{display:grid;grid-template-columns:34mm 1fr;padding:1.1mm 0;border-top:.25mm solid var(--line)}.stops dt{font:800 11pt/1.15 Gabarito;letter-spacing:-.015em}
.stops .now{border:0;padding:2mm 3.4mm;margin-bottom:.6mm;background:var(--marigold);border-radius:2.6mm}.stops .now dt{font-size:13pt}.stops .now{grid-template-columns:38mm 1fr}
.sign{display:grid;grid-template-columns:1.2fr 1.2fr .7fr;gap:0 6mm;margin-top:8.4mm}.sign span{border-top:.35mm solid var(--night);padding-top:.5mm;color:var(--soft);font-size:8.4pt}
.end{margin-top:auto;padding-top:2.6mm}.notes{font-size:8pt;line-height:1.4;color:var(--soft)}.notes b{color:var(--violet)}
`,
  body: <>{first}{second}{third}{fourth}{fifth}{sixth}</>,
};
