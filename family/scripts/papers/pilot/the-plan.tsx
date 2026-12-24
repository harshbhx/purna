// The plan on two pages of A4, for a file or a meeting. "You decide" marks what waits for the lead doctor.
import { Fragment, type ReactNode } from "react";
import { flowerLine } from "@/components/pilot/line";
import { ANSWERS, BESIDE, BIGGER, CLINIC_BRINGS, couldStillBe, EMERGENCY, EXTRAS, GRANT_BRINGS, JOIN, LATER, LOAD, N, PURNA_BRINGS, QUESTION, STEPS, STOPS, TRIED, WEEKS, type Measure } from "@/components/pilot/plan";
import { Before, Four, One, Phone } from "@/components/pilot/things";
import { CONTACT, SITE } from "@/lib/facts";
import { Page, type Paper } from "./paper";

const You = () => <span className="you">You decide</span>;
const here = SITE.replace("https://", "");
/** Notes at the foot of the second page, numbered in the order they're used. */
const NOTES = ["rossit", "kfnap", "kfnapPlus", "icmr", "aware", "ctri", "consort", "sus", "zero"] as const;
/** How to find each one from paper: the page has the links. */
const FIND: Record<(typeof NOTES)[number], string> = {
  rossit: "Rossit and others, University of East Anglia: home-based visuomotor feedback training.", kfnap: "KF-NAP, kesslerfoundation.org.", kfnapPlus: "Chen, Boukrina and Rusco, 2026, doi 10.1080/23279095.2026.2729519.",
  icmr: "Indian Council of Medical Research, National Ethical Guidelines, 2017, sections 2.6, 4 and 5.", aware: "Kortte and Hillis, PMC3039433.", ctri: "Clinical Trials Registry of India, ctri.nic.in, questions and answers.",
  consort: "CONSORT extension for pilot and feasibility trials, 2016, PMC5076380.", sus: "System Usability Scale, about 500 studies, measuringu.com/sus.", zero: "Eypasch and others, BMJ, 1995, PMC2550668.",
};
const Note = ({ id }: { id: (typeof NOTES)[number] }) => <sup>{NOTES.indexOf(id) + 1}</sup>;

/** The four weeks as one line, on white paper: week 2 marigold, week 3 night, like the mark itself. */
const W = 1240, GROUND = 300, CX = 752, CY = 122, R = 117, THICK = 5;
const X = [0, 240, 558, 972];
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

const Part = ({ h, children, className = "" }: { h: string; children: ReactNode; className?: string }) => <section className={`part ${className}`}><h2>{h}</h2><div>{children}</div></section>;
const Table = ({ rows }: { rows: [string, Measure[]][] }) => (
  <table>
    <tbody>{rows.map(([h, list]) => <Fragment key={h}><tr className="group"><th colSpan={3}>{h}</th></tr>{list.map((m) => <tr key={m.what}><td><b>{m.what}</b>{m.more ? <>. {m.more}{m.what.startsWith("Neglect") && <><Note id="kfnap" /><sup>,</sup><Note id="kfnapPlus" /></>}</> : null}</td><td>{m.when}</td><td>{m.who}</td></tr>)}</Fragment>)}</tbody>
  </table>
);
const list = (x: readonly string[]) => <ul>{x.map((t) => <li key={t}>{t}</li>)}</ul>;

const first = (
  <Page name="The plan" at={1} of={2}>
    <div className="head">
      <h1>The first pilot of Purna</h1>
      <p className="q d">{QUESTION}</p>
      <p>That’s the only question. It doesn’t ask whether Purna treats anything. The pilot is in preparation and planned for 2027: no clinic has agreed yet, and no ethics committee has been asked. This is our draft for a lead doctor, and <You /> marks what waits for you.</p>
      <p><b>Purna</b> is free practice for people who stop noticing one side after a stroke: find the whole things among broken ones, with a bell from the side they miss when they’re stuck. It’s a practice tool, not a medical device, tested so far only with simulated players.</p>
    </div>
    <section className="weeks">
      <div className="over"><div><h2>One person’s four weeks</h2><p>Their usual care goes on, unchanged. They can leave at any point, without giving a reason.</p></div><dl><dt>{N.clinicVisits}</dt><dd>visits to the clinic</dd><dt>{N.sessions}</dt><dd>sessions at home</dd><dt>{N.calls}</dt><dd>phone calls</dd></dl></div>
      <Line />
      <ol>{WEEKS.map((w) => <li key={w.id}><h3>{w.when}</h3><p><b>{w.where}.</b> {w.what}{w.id === "home" && <> Ten after two with a therapist is the pattern of an earlier study.<Note id="rossit" /> <You /></>}</p></li>)}</ol>
    </section>
    <Part h="Who can join">
      <div className="two">
        <div><b>They can if they</b><ul className="marks">{JOIN.can.map((t) => <li key={t}><i className="whole" />{t}</li>)}</ul></div>
        <div><b>They can’t if they</b><ul className="marks">{JOIN.cannot.map((t) => <li key={t}><i className="broken" />{t}</li>)}</ul></div>
      </div>
      <p><b>{N.finish} to {N.start} people.</b> We suggest starting with {N.start}, so that at least {N.finish} finish. <You /> Before them, <b>{N.healthy} healthy people</b> of a similar age do Purna’s check twice. That, and the two in week 1, would show how much a check moves by chance. Nobody has measured it yet.</p>
      <p><b>{LATER.who}, aren’t in it.</b> {LATER.why} {LATER.then} <You /></p>
    </Part>
    <Part h="What’s measured" className="last">
      <Table rows={[["These answer the question", ANSWERS], ["These are tried out, because a bigger study would need them", TRIED]]} />
      <p><b>Purna’s own numbers are never the result:</b> people can get better at a task without getting better. In week 4 the tests come first. Experts suggested two extras: {EXTRAS.join("; ")}. <You /></p>
    </Part>
  </Page>
);

const second = (
  <Page name="The plan" at={2} of={2}>
    <div className="cols">
      <div>
        <Part h="What stops it" className="stops">
          <dl>
            <div className="now"><dt>{EMERGENCY.h}</dt><dd>{EMERGENCY.b}</dd></div>
            {STOPS.map((s) => <div key={s.what}><dt>{s.what}</dt><dd><b>{s.when}</b> {s.then}</dd></div>)}
          </dl>
          <p>Anything serious goes to the ethics committee within 24 hours, and a report on Purna’s part in it within 14 days.<Note id="icmr" /></p>
        </Part>
        <Part h="Consent and data">
          <p>Many people with neglect don’t know they have it.<Note id="aware" /> So the information sheet, in Gujarati, Hindi or English, is read aloud with the family there. Before anyone signs, they say in their own words what they’d do, what isn’t known and how to stop. {BESIDE} The healthy people sign a paper of their own.</p>
          <p>People are known by a code, and the list of names stays in the clinic. Purna gets no names, faces, photos or places. Its server runs on Cloudflare, so coded results may be handled outside India. If the committee wants, they stay on the tablet and leave it only as a file. Whoever leaves can have their results deleted.</p>
        </Part>
      </div>
      <div>
        <Part h="Who brings what">
          <div className="two">
            <div><b>The clinic</b>{list(CLINIC_BRINGS)}</div>
            <div><b>Purna</b>{list(PURNA_BRINGS)}<p><b>Once a small grant is in:</b> {GRANT_BRINGS.map((x) => x.toLowerCase()).join(", ")}.</p></div>
          </div>
          <p>For {N.start} people: {LOAD.sessions} sessions with the therapist, {LOAD.calls} calls and {LOAD.tests} rounds of tests. The healthy people add {LOAD.checks} short checks.</p>
          <p>Harsh Bhanushali made Purna and would like it to do well. So Harsh doesn’t choose who joins, ask for consent, do the tests or see a name.</p>
        </Part>
        <Part h="The steps, and how long each takes">
          <ol className="steps">{STEPS.map((s, i) => <li key={s.t}><span className="d">{i + 1}</span><span>{s.t}. <i>{s.long || "This is where it stands"}{s.t.includes("registry") && <>, no fee<Note id="ctri" /></>}</i></span></li>)}</ol>
        </Part>
      </div>
    </div>
    <Part h="What would make a bigger study worth it" className="big">
      <p>All four, agreed before anyone joins.<Note id="consort" /> <You /></p>
      <ol className="four">{BIGGER.map((b) => <li key={b.id}><h3>{b.t}</h3><p>{b.b}{b.id === "ease" && <Note id="sus" />}</p></li>)}</ol>
      <p>If not, we change it or stop, and publish that too. Better scores wouldn’t count: with {N.start} people and no comparison, they could be chance or natural healing. No harm in {N.start} people doesn’t prove it’s safe: the true chance of it could still be as high as {Math.round(couldStillBe(N.start) * 100)} in 100.<Note id="zero" /></p>
    </Part>
    <Part h="Not settled yet">
      <ul className="open">
        <li>Who signs as sponsor, and who covers harm. In a study that a doctor starts, that’s the doctor or the hospital.<Note id="icmr" /></li><li>The committee’s fee, and its next meeting.</li><li>Whether results have to stay on the tablet.</li>
        <li>Whether the regulator has to be asked.</li><li>Who checks the Hindi and Gujarati papers. They’re our own drafts: a translator has to, and someone else turns them back into English.<Note id="icmr" /></li>
      </ul>
    </Part>
    <div className="end">
      <p className="next"><span className="d">The next step is twenty minutes, in person or by phone.</span> Harsh Bhanushali, {CONTACT}</p>
      <p className="notes">{NOTES.map((id, i) => <span key={id}><b>{i + 1}</b> {FIND[id]} </span>)}Links to all of them: {here}/pilot</p>
    </div>
  </Page>
);

export const plan: Paper = {
  file: "pilot-plan", title: "The first pilot of Purna: the plan",
  css: `
body{font-size:8.9pt;line-height:1.36}.page{padding-left:14mm;padding-right:14mm}
.part>div>p+p,ul+p,.two+p,table+p,ol+p,dl+p{margin-top:1.2mm}
sup{font-size:.7em;line-height:0;font-weight:650;color:var(--violet);margin-left:.2mm}
.you{display:inline-block;padding:0 1.7mm;border-radius:2mm;background:var(--marigold);font-weight:650;font-size:.84em;line-height:3.6mm;white-space:nowrap}
.head h1{font-size:29pt;margin-top:3.6mm;letter-spacing:-.03em}.head .q{font-size:14.6pt;line-height:1.14;margin:2mm 0 2.2mm;max-width:160mm;font-weight:650;letter-spacing:-.015em}.head p+p:last-child{margin-top:1.2mm}
.weeks{position:relative;margin-top:2.8mm;padding-top:2.6mm;border-top:.35mm solid var(--line)}.weeks h2{font-size:14.4pt;margin-bottom:1.2mm}.over{position:absolute;left:0;right:0;display:flex;justify-content:space-between}.over>div{width:62mm}.over dl{display:grid;grid-template-columns:7mm 1fr;gap:.9mm 0;width:39mm;align-items:baseline}.over dt{font:800 13pt/1 Gabarito}
.weeks ol{display:grid;grid-template-columns:240fr 318fr 414fr 268fr;margin-top:1.2mm}.weeks li{padding-right:3.4mm}.weeks li:last-child{padding-right:0}.weeks h3{font-size:11.2pt}.weeks li p{margin-top:.5mm}
.part{margin-top:2.6mm;padding-top:2.4mm;border-top:.35mm solid var(--line)}.part h2{font-size:14.4pt;margin-bottom:1.3mm}
.two{display:grid;grid-template-columns:1.12fr 1fr;gap:0 5mm}
.marks li{display:flex;gap:1.8mm;align-items:baseline}.marks i{flex:none;width:2.6mm;height:2.6mm;border-radius:50%;translate:0 .25mm}.whole{background:var(--marigold);border:.35mm solid var(--night)}.broken{border:.55mm solid var(--night);border-left-color:transparent}
.two ul:not(.marks) li,.open li{padding-left:3mm;position:relative}.two ul:not(.marks) li:before,.open li:before{content:"";position:absolute;left:0;top:.62em;width:1.6mm;height:.4mm;background:var(--night)}
table{width:100%;border-collapse:collapse}th{text-align:left}td,th{padding:.52mm 4mm .52mm 0;vertical-align:top}td{border-top:.25mm solid var(--line)}td:last-child{padding-right:0}
.group th{padding-top:1.3mm;font-weight:650;color:var(--violet)}.group:first-child th{padding-top:0}td:nth-child(1){width:48%}td:nth-child(2){width:20.5%}
.page:last-child .part{margin-top:2.1mm;padding-top:2mm}.cols{display:grid;grid-template-columns:1.06fr 1fr;gap:0 8mm}.cols .part:first-child{border-top:0;margin-top:1.4mm}
.stops dl>div{padding:1.1mm 0;border-top:.25mm solid var(--line)}.stops dt{font:800 11.2pt/1.15 Gabarito;letter-spacing:-.015em;margin-bottom:.2mm}
.stops .now{border:0;margin:0 0 1mm;padding:2.2mm 3.4mm;background:var(--marigold);border-radius:2.6mm}.stops .now dt{font-size:14pt}
.steps li{display:grid;grid-template-columns:5mm 1fr;gap:0 1.4mm;padding:.55mm 0;border-top:.25mm solid var(--line)}.steps li:first-child{border:0;padding-top:0}.steps .d{color:var(--violet)}.steps i{font-style:normal;color:var(--soft);white-space:nowrap}
.four{display:grid;grid-template-columns:.9fr 1fr 1.12fr 1fr;gap:0 6mm;margin-top:1.2mm}.four h3{font-size:12pt;line-height:1.08}.four p{margin-top:.5mm}
.open{columns:2;column-gap:8mm}.open li{break-inside:avoid}
.end{margin-top:auto;padding-top:2.6mm}.next{display:flex;justify-content:space-between;align-items:center;background:var(--petal);border-radius:3mm;padding:2.4mm 4mm;margin-bottom:1.8mm}.next .d{font-size:12.4pt}
.notes{font-size:7.3pt;line-height:1.36;color:var(--soft)}.notes b{color:var(--violet)}
`,
  body: <>{first}{second}</>,
};
