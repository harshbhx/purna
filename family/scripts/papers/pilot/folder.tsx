// The clinic's own forms, besides the assessor's: one person's record for the therapist, the form for harm, and the list of
// everyone who was asked. Codes only: the sheet that says which code is whose is never one of these.
import { Fragment } from "react";
import { JOIN, N, WAITS } from "@/components/pilot/plan";
import { Blank, Box, Page, Say, type Paper } from "./paper";
import { F, FIELDS, Pick } from "./visit-form";

/** Things to do, in this order, each with a box. */
const Steps = ({ of }: { of: string[] }) => <div className="check">{of.map((t) => <Fragment key={t}><Box /><span><Say t={t} /></span></Fragment>)}</div>;
const Lines = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <i key={i} />)}</>;

/** The therapist's calls: two as planned, and one more for each week of waiting when a lot decides the start. */
const CALLS = N.calls + Math.max(...WAITS);
const ASKED = ["Day", "Sessions done so far", "Dizzy, ill or very tired?", "A fall?", "Anything else that worries them?", "Do both still want to go on?", "Days with the one thing they count, of 7"];

export const person: Paper = {
  file: "pilot-one-person", title: "The first pilot of Purna: one person’s record",
  css: `${FIELDS}
body{font-size:10pt;line-height:1.33}.page{padding-left:16mm;padding-right:16mm}.title{margin-top:3.4mm}h1{font-size:29pt}h2{font-size:14pt}.lead{max-width:none;margin-top:1.8mm}.block{margin-top:3.3mm;padding-top:2.2mm}.check{margin-top:2mm;gap:1.3mm 2.4mm}.g{margin-top:2.8mm}.more{margin-top:3.4mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}.two>div>b{display:block;margin-top:2mm}.two .check{margin-top:1.4mm}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:2mm}th{text-align:left;font-weight:650;padding:0 2mm 1mm 0;vertical-align:bottom}td{border-top:.3mm solid var(--line);height:8.2mm;padding-right:4mm;vertical-align:middle}th:first-child{width:58mm}td .blank{width:100%;height:5.6mm;border-bottom-color:#a898bb}
.then{margin-top:2.4mm;background:var(--petal);border-radius:3mm;padding:2mm 4mm}.then li{padding:.4mm 0}.then h3{font-size:12pt;margin-bottom:.6mm}`,
  body: <>
    <Page name="One person’s record" at={1} of={2}>
      <div className="title"><h1>One person’s record</h1></div>
      <p className="lead">For the therapist, one for each person. <b>Write the code here, never the name.</b> Keep it away from the assessor, who mustn’t know how the practice goes.</p>
      <div className="g g3"><F t="Code" /><F t="Weeks since the stroke" /><F t="Beside them (wife, son)" /></div>
      <div className="g g2 more"><F t="Side they miss"><Pick of={["Left", "Right"]} /></F><F t="Hand they use"><Pick of={["Left", "Right"]} /></F></div>
      <div className="block">
        <div className="h"><h2>Can they join?</h2><p>Only if every box can be ticked.</p></div>
        <div className="two"><Steps of={JOIN.can.map((t) => `They ${t}`)} /><Steps of={["They have never had a seizure", "Their stroke was at least __ weeks ago", "They see and hear well enough for it"]} /></div>
        <div className="g g2 more"><F t="The lead doctor says yes (signature)" /><F t="Date" /></div>
      </div>
      <div className="block">
        <h2>Before anyone signs</h2>
        <Steps of={["The sheet went home, and they had time to read it with their family.", "They said in their own words what they’ll do, what nobody knows yet, and how to stop.", "Both signed, on two copies. If the law lets somebody else decide for them, the clinic has seen the paper that says so."]} />
      </div>
      <div className="block">
        <div className="h"><h2>First visit</h2><p>In this order.</p></div>
        <Steps of={["The assessor’s tests, before anything on the tablet.", "Purna’s check. Nobody helps.", "The bell: do they hear it, and do they point to the right side? If not, switch to the light.", `About ${N.searching} minutes of practice, in rounds with rests, from the easiest level. **If a lot decides the start, not today:** both practices come at the second visit.`]} />
        <div className="g g2"><F t="Date" /><F t="Level at the end" /></div>
        <div className="g more"><F t="They felt"><Pick of={["Fine", "Tired", "Dizzy", "Something else"]} /></F></div>
      </div>
      <div className="block">
        <h2>Second visit</h2>
        <Steps of={["The check again. Purna shows the next table by itself.", `About ${N.searching} minutes of practice. This time the family runs it, and you watch.`, "Show them how to stop, how to charge it, the home card, and who to phone.", "The tablet goes home, under the code and offline, with its charger."]} />
        <div className="g"><F t="They felt"><Pick of={["Fine", "Tired", "Dizzy", "Something else"]} /></F></div>
        <div className="g g3 more"><F t="Date" /><F t="Level for home" /><F t="Tablet number" /></div>
        <div className="g g2 more"><F t="I’ll phone on" /><F t="and on" /></div>
      </div>
    </Page>
    <Page name="One person’s record" at={2} of={2}>
      <div className="g g2"><F t="Code" /><F t="Home practice starts on" /></div>
      <div className="block">
        <div className="h"><h2>The calls</h2><p>Once a week, about ten minutes. Calls 3 to {CALLS} and the last line are only for a start drawn by lot.</p></div>
        <table className="calls">
          <thead><tr><th>Ask</th>{Array.from({ length: CALLS }, (_, i) => <th key={i}>{i + 1}</th>)}</tr></thead>
          <tbody>{ASKED.map((t) => <tr key={t}><td>{t}</td>{Array.from({ length: CALLS }, (_, i) => <td key={i}><Blank w="100%" /></td>)}</tr>)}</tbody>
        </table>
        <div className="then">
          <h3>And then</h3>
          <ul>
            <li><b>They fell, or felt unwell twice.</b> Phone the lead doctor the same day. No session until the doctor has decided.</li>
            <li><b>Anything on the card’s 112 list.</b> 112 first, then the lead doctor, then the form for harm.</li>
            <li><b>One of them wants to stop.</b> Thank them, and stop. They needn’t say why.</li>
            <li><b>Nobody answers.</b> Try the next day. After two days, tell the lead doctor.</li>
          </ul>
        </div>
      </div>
      <div className="block">
        <div className="h"><h2>The last visit</h2><p>In this order.</p></div>
        <Steps of={["The assessor’s tests, before anything else.", "The last check, then the last questions.", "The talk: how it went, and what they’d change.", "The results copied off the tablet to the clinic’s computer. Then everything on the tablet deleted.", "The tablet and its charger are back.", "They know that they’ll be told what was found, and that Purna stays free if they’d like to go on."]} />
        <div className="g g3"><F t="Date" /><F t="Sessions done, by the card" /><F t="by the tablet" /></div>
      </div>
      <div className="block">
        <h2>If they stopped early</h2>
        <div className="g g2"><F t="Date" /><F t="Their results"><Pick of={["Keep", "Delete"]} /></F></div>
        <div className="g more"><F t="Why, only if they want to say" /></div>
      </div>
      <div className="block notes">
        <div className="h"><h2>And you?</h2><p>For the four things that decide whether a bigger study is worth it.</p></div>
        <div className="g"><F t="Would you use Purna again with someone like them?"><Pick of={["Yes", "Not sure", "No"]} /></F></div>
        <Lines n={1} />
      </div>
      <div style={{ marginTop: "auto" }}><div className="sign"><span>Therapist’s name</span><span>Signature</span><span>Date</span></div></div>
    </Page>
  </>,
};

/** What makes harm serious: ICMR's own list (common forms, annexure 6), in plain words. */
export const SERIOUS = ["Someone died", "Their life was in danger", "They had to stay in hospital, or stay longer", "It leaves lasting or serious disability", "It had to be treated, or it would have become one of these", "Something else that the lead doctor calls serious"];

export const harm: Paper = {
  file: "pilot-harm-form", title: "The first pilot of Purna: if someone is harmed",
  css: `${FIELDS}
body{font-size:10.2pt;line-height:1.34}.page{padding-left:16mm;padding-right:16mm}.title{margin-top:3.4mm}h1{font-size:29pt}h2{font-size:14pt}.lead{max-width:none}.block{margin-top:2.8mm;padding-top:1.9mm}.check{margin-top:1.4mm;gap:.9mm 2.4mm}.g{margin-top:2.4mm;row-gap:2.4mm}.more{margin-top:2.8mm}
.clock{display:grid;grid-template-columns:repeat(4,1fr);margin-top:3mm;background:var(--marigold);border-radius:5mm;padding:3mm 2mm}.clock li{padding:0 4mm}.clock li+li{border-left:.4mm solid var(--night)}.clock b{display:block;font:800 15pt/1.05 Gabarito;letter-spacing:-.02em;margin-bottom:.8mm}
.two{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}`,
  body: (
    <Page name="If someone is harmed">
      <div className="title"><h1>If someone is harmed</h1></div>
      <ol className="clock"><li><b>Now</b>112, if they’re in danger. Then stop the sessions</li><li><b>The same day</b>Phone the lead doctor</li><li><b>Within 24 hours</b>This form to the ethics committee, if it’s serious</li><li><b>Within 14 days</b>Whether Purna had a part in it</li></ol>
      <p className="lead">For anything serious, whether or not it looks as if Purna had a part. Tiredness and dizziness that pass go on the home card and the record. <b>Write the code here, never the name.</b></p>
      <div className="g g2"><F t="Code" /><F t="Age" /></div>
      <div className="g more"><F t="This report is the"><Pick of={["First", "Next", "Last"]} /></F></div>
      <div className="block notes">
        <h2>What happened</h2>
        <div className="g g3"><F t="When" /><F t="Where" /><F t="We heard on" /></div>
        <Lines n={3} />
        <div className="g more"><F t="During a session, or within an hour after one?"><Pick of={["Yes", "No"]} /></F><F t="Has anything like it happened before in this study?"><Pick of={["Yes", "No"]} /></F></div>
      </div>
      <div className="block">
        <h2>Why it’s serious</h2>
        <div className="two"><Steps of={SERIOUS.slice(0, 3)} /><Steps of={SERIOUS.slice(3)} /></div>
      </div>
      <div className="block notes">
        <h2>What was done, and who paid</h2>
        <Lines n={2} />
        <div className="g"><F t="How they are now"><Pick of={["Well again", "Not yet", "Left with something", "Died"]} /></F></div>
      </div>
      <div className="block">
        <div className="h"><h2>Did Purna have a part in it?</h2><p>For the lead doctor. The committee has the last word.</p></div>
        <div className="g"><F t="We think"><Pick of={["No", "Unlikely", "Maybe", "Probably", "Yes"]} /></F></div>
        <div className="g more"><F t="Because" /></div>
        <div className="g more"><F t="From today"><Pick of={["This person stops", "Everyone pauses", "It goes on, and we change this:"]} /></F></div>
      </div>
      <div className="block" style={{ marginTop: "auto" }}>
        <div className="g g3"><F t="Lead doctor told" /><F t="Committee told" /><F t="Head of the clinic told" /></div>
        <div className="sign"><span>Lead doctor’s name</span><span>Signature</span><span>Date and time</span></div>
      </div>
    </Page>
  ),
};

const COLS = ["Code", "Asked on", "Can join? If not, why", "Said yes", "First visit", "Home from", "Tablet", "Done, of 10", "Finished, or stopped and why", "Told"];
const ROWS = 20, WRONG = 5;
export const list: Paper = {
  file: "pilot-list", title: "The first pilot of Purna: the list",
  css: `${FIELDS}
body{font-size:10.4pt;line-height:1.35}.page{padding-left:12mm;padding-right:12mm}.lead{max-width:none}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:3mm}th{text-align:left;font-weight:650;font-size:9pt;line-height:1.15;padding:0 1mm 1mm;vertical-align:bottom}td{border:.3mm solid var(--line);height:7.3mm;padding:0 1mm}.block table td{height:8mm}`,
  body: (
    <Page name="The list">
      <div className="title"><h1>The list</h1></div>
      <p className="lead">For the therapist. One line for everybody who’s asked, also when the answer is no. It shows how many could join, said yes and finished, which is what a bigger study has to know. <b>No names:</b> the sheet that says which code is whose is locked away somewhere else.</p>
      <table className="list">
        <colgroup>{[14, 17, 33, 13, 17, 17, 13, 13, 37, 12].map((w, i) => <col key={i} style={{ width: `${w}mm` }} />)}</colgroup>
        <thead><tr>{COLS.map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{Array.from({ length: ROWS }, (_, i) => <tr key={i}>{COLS.map((c) => <td key={c} />)}</tr>)}</tbody>
      </table>
      <div className="block" style={{ marginTop: "auto" }}>
        <div className="h"><h2>Not as planned</h2><p>A test left out, a visit in the wrong week. The committee gets this too.</p></div>
        <table className="wrong">
          <colgroup>{[17, 14, 78, 77].map((w, i) => <col key={i} style={{ width: `${w}mm` }} />)}</colgroup>
          <thead><tr><th>Date</th><th>Code</th><th>What happened</th><th>What we did about it</th></tr></thead>
          <tbody>{Array.from({ length: WRONG }, (_, i) => <tr key={i}>{[0, 1, 2, 3].map((c) => <td key={c} />)}</tr>)}</tbody>
        </table>
      </div>
    </Page>
  ),
};
