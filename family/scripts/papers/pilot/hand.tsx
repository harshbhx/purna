// The three papers the person and the family hold: the information sheet, the consent form and the card for the fridge. The
// first two have a bright line down both sides, so that someone who misses one side can find where each line of words begins.
import { flowerLine } from "@/components/pilot/line";
import { EMERGENCY, N } from "@/components/pilot/plan";
import { Tablet } from "@/components/pilot/things";
import { Blank, Box, Page, Say, type Paper } from "./paper";
import { CONSENT, SHEET, Words as Number, type Part } from "@/components/pilot/words";

const Edges = () => <><i className="edge l" /><i className="edge r" /></>;

/** The ten-petalled flower. `empty`: outlines to colour in, one after each session. */
export function Flower({ empty = false }: { empty?: boolean }) {
  const f = flowerLine({ cx: 130, cy: 126, r: 118, ground: 286, from: 34, to: 226, width: 4 });
  return (
    <svg viewBox="0 0 260 292" aria-hidden="true">
      {f.petals.map((p) => <g key={p.n}><path d={f.inner} transform={`translate(130 126) rotate(${p.angle})`} fill={empty ? "#fff" : p.week === 2 ? "var(--marigold)" : "var(--night)"} /><text x={p.x} y={p.y} dy=".35em" textAnchor="middle" fill={empty || p.week === 2 ? "#2a1140" : "#fff"} style={{ font: "800 18px Gabarito" }}>{p.n}</text></g>)}
      <path d={f.d} fill="none" stroke="var(--night)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const ART = {
  tablet: <svg viewBox="-2 -88 126 90" aria-hidden="true"><Tablet /></svg>, flower: <Flower />,
};
const Words = ({ s }: { s: Part }) => (
  <section>
    {s.art && ART[s.art]}
    <div>
      <h2>{s.h}</h2>
      {s.p.map((t) => <p key={t}><Say t={t} blank="46mm" /></p>)}
      {s.list && <ul className="when">{s.list.map(([w, t]) => <li key={w}><b className="w">{w}.</b> <Say t={t} /></li>)}</ul>}
      {s.blanks && <dl className="ask">{s.blanks.map((t) => <div key={t}><dt>{t}</dt><dd><Blank w="100%" /></dd><dd>phone <Blank w="100%" /></dd></div>)}{s.where && <div className="where"><dt>{s.where}</dt><dd><Blank w="100%" /></dd></div>}</dl>}
    </div>
  </section>
);
const EDGE = `.edge{position:absolute;top:22mm;bottom:18.5mm;width:4.6mm;border-radius:2.3mm;background:var(--marigold)}.edge.l{left:11mm}.edge.r{right:11mm}.page{padding-left:11mm;padding-right:11mm}.lined .body{padding:0 10.5mm}`;

const half = 4;
export const sheet: Paper = {
  file: "pilot-information-sheet", title: "The first pilot of Purna: information sheet",
  css: `${EDGE}
body{font-size:14pt;line-height:1.335}h1{font-size:38pt;letter-spacing:-.03em;margin-top:3mm}.under{font-weight:650;margin-top:1.2mm}.open{margin-top:1.4mm}
section section{margin-top:4.3mm}.edge+.edge+section{margin-top:3mm}h2{font-size:18pt;margin-bottom:.9mm}section p+p{margin-top:1.3mm}
section>svg{float:right;width:30mm;height:auto;margin:1.5mm 0 1mm 6mm}.page:last-child section{margin-top:4.8mm}.page:last-child .edge+.edge+section{margin-top:3mm}
.when li{margin-top:1.3mm}.w{font-weight:650}
.ask>div{display:grid;grid-template-columns:56mm 1fr 1fr;gap:0 5mm;align-items:end;margin-top:7.4mm;line-height:1.2}.ask dt{font-weight:650}.ask dd{display:flex;gap:2mm;align-items:flex-end}.ask .blank{flex:1}.ask .where{grid-template-columns:56mm 1fr}`,
  body: [SHEET.parts.slice(0, half), SHEET.parts.slice(half)].map((parts, i) => (
    <Page key={i} name="Information sheet" at={i + 1} of={2} className="lined">
      <Edges />
      {i === 0 && <><h1>{SHEET.title}</h1><p className="under">{SHEET.under}</p><p className="open">{SHEET.open}</p></>}
      {parts.map((s) => <Words key={s.h} s={s} />)}
    </Page>
  )),
};

export const consent: Paper = {
  file: "pilot-consent-form", title: "The first pilot of Purna: consent form",
  css: `${EDGE}
body{font-size:12.6pt;line-height:1.36}h1{font-size:33pt;letter-spacing:-.03em;margin-top:4mm}.under{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;font-weight:650;margin-top:1.4mm}.under span{font-weight:400}
.how{margin-top:2.4mm}.lines{margin-top:2.6mm}.lines li{display:grid;grid-template-columns:7.4mm 1fr;gap:0 4mm;align-items:start;padding:1.65mm 0;border-top:.3mm solid var(--line)}.lines .box{width:7mm;height:7mm}
.lines .yes{align-items:center;font:800 17pt/1.1 Gabarito;letter-spacing:-.02em;border-top:.7mm solid var(--night);padding:2.8mm 0}.lines .yes .box{width:7.4mm;height:7.4mm;border-width:.8mm}
.later{display:flex;gap:4mm;align-items:center;border-top:.3mm solid var(--line);padding-top:2mm}.later .box{margin-left:3mm}.later span{display:inline-flex;gap:2mm;align-items:center}
.back{margin:3.4mm 0 0;background:var(--dusk);border-radius:3mm;padding:2.6mm 4mm;font-size:10.4pt;line-height:1.36}.back h2{font:650 10.4pt/1.36 Digits,Atkinson;letter-spacing:0}.back .done{display:flex;gap:2mm;align-items:center;margin-top:.8mm;font-weight:650}.back .box{width:4.8mm;height:4.8mm}
.signs{margin-top:auto;padding-top:2.6mm;font-size:10.4pt;line-height:1.3}.sign{display:grid;grid-template-columns:1fr 26mm;gap:0 5mm;border-top:.7mm solid var(--night);padding:2mm 0 2.6mm}.sign h2{font-size:13.4pt}.sign .full{grid-column:1/-1}
.sign p{color:var(--soft)}.fields{display:grid;grid-template-columns:1.15fr 1.2fr 27mm;gap:0 5mm;margin-top:7.4mm}.fields span{border-top:.35mm solid var(--night);padding-top:.6mm;color:var(--soft);font-size:9pt}
.thumb{border:.35mm dashed var(--night);border-radius:2.4mm;height:23mm;display:flex;align-items:flex-end;justify-content:center;padding-bottom:1mm;color:var(--soft);font-size:8.6pt}
.as{display:flex;flex-direction:column;gap:.6mm;margin-top:1mm}.as li{display:grid;grid-template-columns:4.6mm 1fr;gap:0 2.4mm;align-items:start}.as .box{width:4.2mm;height:4.2mm;border-width:.4mm;margin-top:.2mm}.copies{font-size:10.4pt;font-weight:650;border-top:.3mm solid var(--line);padding-top:1.6mm}`,
  body: (
    <Page name="Consent form" className="lined">
      <Edges />
      <h1>{CONSENT.title}</h1>
      <p className="under">{CONSENT.under}<span>Code <Blank w="30mm" /></span></p>
      <p className="how">{CONSENT.how}</p>
      <ul className="lines">{CONSENT.lines.map((t) => <li key={t}><Box /><span><Say t={t} /></span></li>)}<li className="yes"><Box /><span>{CONSENT.yes}</span></li></ul>
      <p className="later">{CONSENT.later}<span><Box /> Yes</span><span><Box /> No</span></p>
      <div className="back"><h2>{CONSENT.back.h}</h2><p>{CONSENT.back.p} {CONSENT.back.list.join("; ")}.</p><p className="done"><Box />{CONSENT.back.done}</p></div>
      <div className="signs">
        {CONSENT.signs.map((s) => (
          <div key={s.who} className="sign">
            <div className={"thumb" in s ? undefined : "full"}><h2>{s.who}</h2>{s.note && <p>{s.note}</p>}{"as" in s && <ul className="as">{s.as.map((t) => <li key={t}><Box />{t}</li>)}</ul>}<div className="fields"><span>{s.ask[0]}</span><span>Signature</span><span>Date</span></div></div>
            {"thumb" in s && <span className="thumb">Thumbprint</span>}
          </div>
        ))}
        <p className="copies">{CONSENT.copies}</p>
      </div>
    </Page>
  ),
};

const FELT = ["Fine", "Tired", "Dizzy"];
const row = (n: number) => <tr key={n}><td className="n d">{n}</td><td className="day"><Blank w="100%" /></td>{FELT.map((f) => <td key={f} className="tick"><Box /></td>)}<td className="other"><Blank w="100%" /></td></tr>;
export const card: Paper = {
  file: "pilot-home-card", title: "The first pilot of Purna: home card",
  css: `
body{font-size:12pt;line-height:1.36}.page{padding-left:14mm;padding-right:14mm}
.hero{display:grid;grid-template-columns:1fr 45mm;gap:0 8mm;align-items:end;margin-top:4mm;background:var(--marigold);border-radius:7mm;padding:5mm 8mm 4mm}.hero h1{font-size:38pt;letter-spacing:-.03em;line-height:.98;text-wrap:balance}.hero p{margin:3mm 0 1.6mm;font-size:13pt}.hero svg{width:100%;height:auto;display:block}
.before{display:grid;grid-template-columns:repeat(3,1fr);gap:0 6mm;margin-top:4mm;font-size:11.4pt;line-height:1.32}.before b{display:block;font:800 13.4pt/1.1 Gabarito;letter-spacing:-.02em;margin-bottom:.6mm}
table{width:100%;border-collapse:collapse;margin-top:3.6mm}th{text-align:left;font-weight:650;font-size:10.8pt;padding:0 0 1.2mm;vertical-align:bottom;line-height:1.15}td{border-top:.3mm solid var(--line);height:8.7mm;vertical-align:middle;padding:0}
.n{width:12mm;font-size:16pt}.day{width:35mm;padding-right:6mm!important}.tick{width:17mm}.tick .box{display:block;width:6.4mm;height:6.4mm}.other .blank,.day .blank{border-bottom-color:#a898bb;height:5mm}
.half td{background:var(--petal);border:0;height:8.4mm;padding:0 3mm;font-size:11.4pt}.half div{display:flex;align-items:center;gap:3mm}.half .box{width:5.6mm;height:5.6mm}
.stop{display:grid;grid-template-columns:1fr 1.16fr;gap:0 5mm;margin-top:auto;padding-top:3.4mm}.stop h2{font-size:17pt;margin-bottom:1mm}.stop>div{border-radius:5mm;padding:4mm 5mm;font-size:11.4pt;line-height:1.34}.today{border:.7mm solid var(--night)}.now{background:var(--night);color:#e6dbf3}.now h2,.now b{color:#fff}
.call{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 8mm;margin-top:4mm}.call p{display:flex;align-items:flex-end;gap:2mm;white-space:nowrap;font-size:11.4pt}.call .blank{flex:1;width:auto!important;min-width:0}`,
  body: (
    <Page name="Home card">
      <div className="hero"><div><h1>Ten sessions at home</h1><p>Put this on the fridge. After each session, colour in a petal and tick how it felt.</p></div><Flower empty /></div>
      <div className="before">
        <p><b>Sit down first</b>A steady chair with a back. Sound on, nothing hot or sharp on the table.</p>
        <p><b>Sit beside them</b>For the whole session. Don’t point. Finding it is the practice.</p>
        <p><b>Take rests</b>{N.minutes[0]} to {N.minutes[1]} minutes in all, rests included. That’s it for the day.</p>
      </div>
      <table>
        <thead><tr><th /><th>Day</th>{FELT.map((f) => <th key={f}>{f}</th>)}<th>Anything else</th></tr></thead>
        <tbody>{[1, 2, 3, 4, 5].map(row)}<tr className="half"><td colSpan={6}><div><Box /><span><b>Halfway, a check.</b> {Number(N.checkMinutes)} minutes at most, no bell. Sit with them, but don’t help with this one.</span></div></td></tr>{[6, 7, 8, 9, 10].map(row)}</tbody>
      </table>
      <div className="stop">
        <div className="today"><h2>Stop for today</h2><p>If they’re dizzy or very tired, or their head, eyes or neck hurt. <b>If it happens twice, phone the clinic</b> before the next one. They can stop for good at any time, and needn’t say why.</p></div>
        <div className="now"><h2>{EMERGENCY.h}</h2><p>For a fit or fainting, or any sign of a new stroke: <b>the face drops on one side, an arm goes weak, words come out wrong,</b> sudden trouble with balance or sight. After that, no more Purna.</p></div>
      </div>
      <div className="call"><p>The therapist phones on <Blank /> and <Blank /></p><p>Your therapist <Blank /></p></div>
      <div className="call"><p>The clinic <Blank /></p><p>Back to the clinic on <Blank /></p></div>
    </Page>
  ),
};
