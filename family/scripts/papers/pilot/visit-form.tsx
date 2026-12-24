// What the assessor writes down. One page, printed twice: once before and once after, so that nobody scoring the second visit
// has the first one in front of them.
import { Blank, Box, Page, type Paper } from "./paper";
import type { ReactNode } from "react";

export const Pick = ({ of }: { of: string[] }) => <span className="pick">{of.map((x) => <span key={x}><Box />{x}</span>)}</span>;
export const F = ({ t, w = "100%", children }: { t: string; w?: string; children?: ReactNode }) => <div className="f"><span>{t}</span>{children ?? <Blank w={w} />}</div>;

/** What the clinic's forms look alike in: fields on a line, boxes to pick from, and blocks under a strong line. */
export const FIELDS = `h1{font-size:32pt;letter-spacing:-.03em}.title{display:grid;grid-template-columns:1fr auto;gap:0 8mm;align-items:end;margin-top:5mm}.lead{margin-top:2.4mm;max-width:158mm}
.block{margin-top:3.4mm;border-top:.7mm solid var(--night);padding-top:2.2mm}h2{font-size:15pt}.h{display:flex;justify-content:space-between;align-items:baseline;gap:6mm}.h h2{white-space:nowrap}.h p{color:var(--soft);font-size:9.6pt}
.g{display:grid;gap:4mm 7mm;margin-top:3.2mm}.more{margin-top:4mm}.g3{grid-template-columns:repeat(3,1fr)}.g2{grid-template-columns:1fr 1fr}.f{display:flex;align-items:flex-end;gap:2.4mm}.f>span:first-child{white-space:nowrap}.f>.blank{flex:1;min-width:8mm}
.pick{display:inline-flex;flex-wrap:wrap;gap:1.4mm 5mm}.pick>span{display:inline-flex;gap:1.8mm;align-items:center}.pick .box,.check .box{width:4.9mm;height:4.9mm;border-width:.42mm}
.notes i{display:block;height:7.2mm;border-bottom:.3mm solid #a898bb}.check{display:grid;grid-template-columns:6mm 1fr;gap:1.6mm 2.4mm;align-items:start;margin-top:2.6mm}.check .box{margin-top:.3mm}
.sign{display:grid;grid-template-columns:1.2fr 1.2fr .7fr;gap:0 6mm;margin-top:8mm}.sign span{border-top:.35mm solid var(--night);padding-top:.6mm;color:var(--soft);font-size:9pt}`;

export const visit: Paper = {
  file: "pilot-visit-form", title: "The first pilot of Purna: visit form",
  css: `${FIELDS}
body{font-size:10.6pt;line-height:1.36}.page{padding-left:16mm;padding-right:16mm}.which{display:flex;gap:5mm;font:800 15pt/1 Gabarito}.which span{display:inline-flex;gap:2.4mm;align-items:center}.which .box{width:7mm;height:7mm}
.test{grid-template-columns:1fr 1.5fr}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin-top:3mm}th{text-align:left;font-weight:650;padding:0 3mm 1.2mm 0;vertical-align:bottom}td{border-top:.3mm solid var(--line);height:9.4mm;padding-right:5mm}th:first-child{width:77mm}td .blank{width:100%;height:5.6mm;border-bottom-color:#a898bb}`,
  body: (
    <Page name="Visit form">
      <div className="title"><h1>Visit form</h1><div className="which"><span><Box />Before</span><span><Box />After</span></div></div>
      <p className="lead">For the assessor. Use a new form for each visit, and don’t look at the first one before the second. <b>Write the code here, never the name.</b></p>
      <div className="g g3"><F t="Code" /><F t="Date" /><F t="Started at" /></div>
      <div className="block">
        <div className="h"><h2>Today</h2></div>
        <div className="g g2">
          <F t="Side they miss"><Pick of={["Left", "Right"]} /></F><F t="Hand they use"><Pick of={["Left", "Right"]} /></F>
          <F t="Glasses on"><Pick of={["Yes", "No", "Has none"]} /></F><F t="Hearing aid on"><Pick of={["Yes", "No", "Has none"]} /></F>
          <F t="How they feel"><Pick of={["Fine", "Tired", "Unwell"]} /></F><F t="Last slept or rested" />
        </div>
        <div className="g more"><F t="Field of vision, from an eye test"><Pick of={["Whole", "Left missing", "Right missing", "Not tested"]} /></F></div>
      </div>
      <div className="block">
        <div className="h"><h2>Neglect in daily life</h2><p>Scored from the test’s own manual, while they do everyday things.</p></div>
        <div className="g"><F t="Test"><Pick of={["KF-NAP", "KF-NAP Plus", "Catherine Bergego Scale"]} /></F></div>
        <div className="g g3 more"><F t="Items scored" /><F t="Total" /><F t="out of" /></div>
        <div className="g g2 test more"><F t="Minutes" /><F t="Items left out, and why" /></div>
      </div>
      <div className="block">
        <div className="h"><h2>Cancellation test on paper</h2><p>The same test, and the same sheet, both times.</p></div>
        <div className="g g2 test"><F t="Test"><Pick of={["Bells", "Apples"]} /></F><F t="Where they began"><Pick of={["Left", "Middle", "Right"]} /></F></div>
        <table>
          <thead><tr><th /><th>On the left</th><th>On the right</th><th>All</th></tr></thead>
          <tbody>{["Missed", "Marked, though broken on its left (Apples)", "Marked, though broken on its right (Apples)"].map((t) => <tr key={t}><td>{t}</td>{["left", "right", "all"].map((x) => <td key={x}><Blank w="100%" /></td>)}</tr>)}</tbody>
        </table>
        <div className="g g3"><F t="Minutes" /><F t="Stopped by"><Pick of={["Them", "Us"]} /></F><F t="Sheet kept in file"><Pick of={["Yes"]} /></F></div>
      </div>
      <div className="block notes">
        <div className="h"><h2>Anything that got in the way</h2><p>Noise, pain, a break, someone helping, a test left out.</p></div>
        <i /><i /><i />
      </div>
      <div className="block" style={{ marginTop: "auto" }}>
        <div className="check"><Box /><span>I haven’t seen this person’s Purna results, and nobody has told me how the practice went.</span><Box /><span>These tests came first today: before Purna’s own check, before any practice, and before the questions and the talk.</span></div>
        <div className="sign"><span>Assessor’s name</span><span>Signature</span><span>Finished at</span></div>
      </div>
    </Page>
  ),
};
