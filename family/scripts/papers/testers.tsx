// Try Purna with someone over sixty: two sheets of A4 to print (web/public/print/try-purna-with-someone.pdf). The first is for
// whoever sits beside them: who to ask, what to say, what to hand over. The second is for a pen, one for each person. The
// words are the page's own (components/testers/kit.ts), and testers.print.ts makes the PDF. Nothing depends on a colour.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Logo } from "@/components/brand/flower";
import { qrPath } from "@/components/family/qr";
import { ASK, FELT, INSTEAD, MINUTES, NUDGES, PEOPLE, QUESTIONS, READY, SAY, TASKS, TRIPPED, WAIT, WENT } from "@/components/testers/kit";
import { cupPlace } from "@/components/testers/cup";
import { Ring } from "@/components/testers/ring";
import { SITE } from "@/lib/facts";

const ADDRESS = SITE.replace("https://", ""), COUNT = ["no", "one", "two", "three", "four", "five"];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Code({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  const { d, size } = qrPath(to);
  return <div className="code"><svg viewBox={`3 3 ${size - 6} ${size - 6}`} role="img" aria-label={label} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${size}v${size}h-${size}z`} /><path fill="#2a1140" d={d} /></svg><p>{children}</p></div>;
}
const Tick = ({ children }: { children?: ReactNode }) => <span className="tick"><i aria-hidden="true" />{children}</span>;
const Foot = ({ at }: { at: number }) => <footer><span>Purna is a practice tool, not a medical device. {ADDRESS}/testers</span><span>December 2026. Page {at} of 2</span></footer>;

/** For whoever sits beside them. */
function First() {
  return (
    <section className="page one">
      <header>
        <Logo tone="marigold" className="logo" />
        <h1>Twenty minutes with<br />someone over sixty</h1>
        <p>Sit beside them, hand them a phone, and say almost nothing. What they trip over is Purna’s fault, and you get to see it.</p>
        <div className="tea"><img src="web/public/media/kit/mug-half.webp" alt="" style={cupPlace} /><Ring /></div>
      </header>
      <div className="three">
        <div>
          <h2>Who to ask</h2>
          <ul className="dots">{ASK.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div>
          <h2>Who not to ask</h2>
          <p><b>Anyone who’s had a stroke.</b> Purna is made for them, but to try it out with them there’s the first pilot, in preparation, with a doctor in charge.</p>
          <p className="more">Nor anyone who’s ever had a seizure, or isn’t well that day.</p>
        </div>
        <div>
          <h2>Have ready</h2>
          <ul className="ticks">{READY.map((x) => <li key={x}><Tick>{x}</Tick></li>)}</ul>
        </div>
      </div>
      <div className="say">
        <h2>Say this first, word for word</h2>
        <div>{SAY.map((x) => <p key={x}>{x}</p>)}</div>
      </div>
      <div className="hand">
        <div><h2>Then ask for these</h2><p>One at a time, in these words. Then lean back, and don’t say how it’s done.</p></div>
        <ol>{TASKS.map((x, i) => <li key={x.id}><b>{i + 1}</b><span>{x.say}</span></li>)}</ol>
      </div>
      <div className="three">
        <div>
          <h2>When they’re stuck</h2>
          <p><b>Count to {WAIT}:</b> once round the cup, or along the dots on the next page. Then ask: {NUDGES.map((x) => `“${x}”`).join(" And then: ")} Only then show them, and write down what you showed.</p>
        </div>
        <div>
          <h2>What to say instead</h2>
          <dl>{INSTEAD.map((x) => <div key={x.dont}><dt>Not {x.dont}</dt><dd>{x.say}</dd></div>)}</dl>
        </div>
        <div>
          <h2>At the end, ask</h2>
          <ul className="dots">{QUESTIONS.map((x) => <li key={x}>{x}</li>)}</ul>
          <p className="more">Then delete together what was saved: <b>Family</b>, and at the very bottom <b>Delete everything</b>.</p>
        </div>
      </div>
      <p className="stop"><b>Stop if they feel dizzy, sick or very tired, or if their eyes hurt.</b> If a face droops, an arm goes weak or words come out wrong, call 112 or 999 at once.</p>
      <Foot at={1} />
    </section>
  );
}

/** For the pen: one for each person. */
function Second() {
  return (
    <section className="page pen">
      <div className="top">
        <div><h1>What you saw</h1><p>One of these for each person. No names, please. <span className="line">Date</span></p></div>
        <Logo className="logo" />
      </div>
      <div className="who"><span>On a</span><Tick>phone</Tick><Tick>tablet</Tick><Tick>laptop</Tick><span className="gap">In their</span><Tick>sixties</Tick><Tick>seventies</Tick><Tick>eighties or beyond</Tick></div>
      <div className="wait"><p><b>Stuck? One dot a second.</b> Then: “{NUDGES[0]}”</p><div aria-hidden="true">{Array.from({ length: WAIT }, (_, i) => <i key={i} />)}</div></div>
      <table>
        <thead><tr><th scope="col">What you asked for</th>{WENT.map((w) => <th key={w.id} scope="col" className="c">{w.word}</th>)}<th scope="col" className="w">Their words, and where they stopped</th></tr></thead>
        <tbody>{TASKS.map((x, i) => <tr key={x.id}><th scope="row"><b>{i + 1}</b><span>{x.did}<small>{x.watch}</small></span></th>{WENT.map((w) => <td key={w.id} className="c"><i aria-label={`Tick: ${w.word}`} /></td>)}<td className="w"><div /></td></tr>)}</tbody>
      </table>
      <div className="who felt"><b>Anything that felt bad?</b>{FELT.map((x) => <Tick key={x}>{x}</Tick>)}<span className="line long">When</span></div>
      <div className="three asked">{QUESTIONS.map((x) => <div key={x}><p>{x}</p></div>)}</div>
      <div className="last">
        <div className="first"><h2>The one thing you’d change first</h2></div>
        <Code to={`${SITE}/testers#tell`} label={`A square code that opens ${ADDRESS}/testers, where you can tell us`}><b>Tell us what you saw</b><br />{ADDRESS}/testers</Code>
      </div>
      <p className="rule"><b>{Up(COUNT[TRIPPED])} of {COUNT[PEOPLE]}.</b> Whatever {COUNT[TRIPPED]} of {COUNT[PEOPLE]} people trip over gets fixed before the next {COUNT[PEOPLE]} sit down.</p>
      <Foot at={2} />
    </section>
  );
}

/** The letters testers.print.ts cuts from the site's variable ones, so the PDF carries real outlines. */
export const FONTS = { gabarito: [400, 650, 800], atkinson: [400, 650] } as const;
const face = (name: string, file: string, w: number, more = "") => `@font-face{font-family:"${name}";font-weight:${w};${more}src:url(".tmp/papers/fonts/${file}-${w}.ttf")}`;
const CSS = `
${face("Gabarito", "gabarito", 800)}${face("Atkinson", "atkinson", 400)}${face("Atkinson", "atkinson", 650)}${[400, 650].map((w) => face("Digits", "gabarito", w, "size-adjust:98%;unicode-range:U+0030-0039;")).join("")}
@page{size:A4;margin:0}
:root{--marigold:#ffb11a;--night:#2a1140;--foreground:#2a1140;--line:#b9a9cc;--soft:#4a3560}
*,*:before{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 10.4pt/1.34 Digits,Atkinson,sans-serif;color:var(--night);background:#fff}
b{font-weight:650}ul,ol{list-style:none}p,li,dd,dt{text-wrap:pretty}svg{display:block}
h1,h2,.tasks b{font-family:Gabarito;font-weight:800;letter-spacing:-.024em;line-height:1.04}h1,h2{text-wrap:balance}
.page{position:relative;display:flex;flex-direction:column;justify-content:space-between;width:210mm;height:297mm;padding:0 14mm 7.5mm;overflow:hidden;break-after:page}.page:last-child{break-after:auto}.page>*{flex:none}
h2{font-size:14.5pt;margin-bottom:1.9mm}
.one header{position:relative;margin:0 -14mm;height:54mm;padding:7.5mm 72mm 0 14mm;background:var(--marigold);border-radius:0 0 9mm 9mm;overflow:hidden}
.logo{display:block;width:31mm;height:auto}
.one h1{margin-top:4.2mm;font-size:26pt}.one header p{margin-top:2.2mm;font-size:10.8pt}
.tea{position:absolute;right:12mm;top:3.5mm;width:47mm;height:47mm}.tea img{position:absolute;max-width:none;display:block}.tea svg{position:absolute;inset:0;width:100%;height:100%}
.tr-dot{fill:none;stroke:var(--night);stroke-width:.035}
.dots li{position:relative;padding-left:4.4mm}.dots li+li{margin-top:1.1mm}.dots li:before{content:"";position:absolute;left:0;top:1.75mm;width:1.8mm;height:1.8mm;border-radius:50%;background:var(--night)}
.more{margin-top:1.8mm}.ticks li+li{margin-top:1.4mm}
.tick{display:inline-flex;align-items:center;gap:2mm;white-space:nowrap}.tick i{flex:none;width:4.4mm;height:4.4mm;border:.42mm solid var(--night);border-radius:1.1mm;background:#fff}
.say{background:#fff3da;border-radius:6mm;padding:4mm 5.6mm 4.6mm}.say>div{display:grid;grid-template:repeat(3,auto)/1fr 1fr;grid-auto-flow:column;gap:1.5mm 7mm;font-size:11.4pt;line-height:1.34}
.hand>div{display:flex;align-items:baseline;gap:5mm}.hand h2{margin:0;white-space:nowrap}.hand>div p{color:var(--soft)}
.hand ol{display:grid;grid-template-columns:1fr 1fr;gap:0 7mm;margin-top:2.2mm}
.hand li{display:flex;gap:3.2mm;padding:2mm 0;border-top:.4mm solid var(--night);font-size:12pt;line-height:1.28}.hand li b{font:800 17pt/1 Gabarito;width:5mm;flex:none}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm}
dl div+div{margin-top:1.2mm}dt{color:var(--soft)}dd{font-weight:650}
.stop{border:.5mm solid var(--night);border-radius:4mm;padding:2.3mm 4mm}
footer{display:flex;justify-content:space-between;font-size:8.6pt;color:var(--soft)}
.pen{padding-top:9mm}
.top{display:flex;justify-content:space-between;align-items:flex-start}.top h1{font-size:25pt}.top p{margin-top:1.4mm;font-size:11pt}
.who{display:flex;align-items:center;gap:4mm;white-space:nowrap}.who .gap{margin-left:4mm}
.line{display:inline-flex;align-items:flex-end;gap:2mm;width:44mm;margin-left:5mm}.line:after{content:"";flex:1;border-bottom:.35mm solid var(--night)}.line.long{flex:1;margin-left:0}
.wait{background:#fff3da;border-radius:4mm;padding:2.2mm 5mm 3.2mm}.wait p{margin-bottom:1.8mm}.wait div{display:flex;justify-content:space-between}.wait i{width:2.8mm;height:2.8mm;border:.35mm solid var(--night);border-radius:50%;background:#fff}
table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:400}thead th{padding-bottom:1.6mm;font-weight:650;font-size:9.8pt;line-height:1.15;vertical-align:bottom}
.c{width:15.5mm;text-align:center}.w{width:88mm;padding-left:3mm}
tbody tr{border-top:.4mm solid var(--night)}tbody th{padding:2mm 2mm 0 0;vertical-align:top}tbody th{display:flex;gap:3mm;height:22.6mm}tbody th b{font:800 17pt/1 Gabarito;width:5mm;flex:none}tbody th span{font-weight:650;line-height:1.22}tbody small{display:block;margin-top:1mm;font-size:9pt;font-weight:400;line-height:1.28;color:var(--soft);text-wrap:pretty}
tbody .c{vertical-align:top;padding-top:2.2mm}tbody .c i{display:inline-block;width:6.4mm;height:6.4mm;border:.45mm solid var(--night);border-radius:50%}
tbody .w{padding-top:1.7mm;padding-bottom:1.7mm;vertical-align:top}tbody .w div{height:19.2mm;border:.3mm solid var(--line);border-radius:2.4mm}
.asked{gap:4mm}.asked div{height:23mm;border:.3mm solid var(--line);border-radius:2.4mm;padding:1.7mm 2.6mm}.asked p{font-size:9.6pt;font-weight:650;line-height:1.2}
.last{display:grid;grid-template-columns:1fr auto;gap:5mm;align-items:stretch}.first{border:.6mm solid var(--night);border-radius:3.4mm;padding:2.8mm 3.6mm}.first h2{margin:0;font-size:13pt}
.code{display:flex;flex-direction:column;align-items:center;gap:1.2mm;font-size:8.8pt;line-height:1.25;text-align:center}.code svg{width:22mm;height:22mm}
.rule{font-size:11pt}`;

/** Both sheets as one page of HTML. `base`: where family/ is, as an address, so the letters and the cup are found. */
export const testersKit = (base = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Try Purna with someone over sixty: ${MINUTES} minutes, two pages</title>${base ? `<base href="${base}">` : ""}<style>${CSS}</style></head><body>${renderToStaticMarkup(<><First /><Second /></>)}</body></html>`;
