// Try Purna with someone over sixty: one sheet of A4 (web/public/print/try-purna-with-someone.pdf), to hold while you sit beside
// them. It goes from top to bottom the way the twenty minutes do: who, what to say, what to ask for with room for a tick and a
// few words, what to do when they're stuck, the end. The words are the page's own (components/testers/kit.ts), and
// testers.print.ts makes the PDF. Nothing depends on a colour.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Logo } from "@/components/brand/flower";
import { qrPath } from "@/components/family/qr";
import { ALONE, ASK, FELT, INSTEAD, MINUTES, NOR, NOT, NUDGES, PEOPLE, QUESTIONS, READY, SAY, TASKS, TRIPPED, WAIT, WENT } from "@/components/testers/kit";
import { SITE } from "@/lib/facts";

const ADDRESS = SITE.replace("https://", ""), COUNT = ["no", "one", "two", "three", "four", "five"];
const Up = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function Code({ to, label }: { to: string; label: string }) {
  const { d, size } = qrPath(to);
  return <svg viewBox={`3 3 ${size - 6} ${size - 6}`} role="img" aria-label={label} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${size}v${size}h-${size}z`} /><path fill="#2a1140" d={d} /></svg>;
}
const Tick = ({ children }: { children?: ReactNode }) => <span className="tick"><i aria-hidden="true" />{children}</span>;

const Sheet = () => (
  <section className="page">
    <header>
      <div><Logo tone="marigold" className="logo" /><h1>Twenty minutes with someone over sixty</h1><p>Sit beside them and say almost nothing. What they trip over is Purna’s fault.</p></div>
      <div className="code"><Code to={`${SITE}/testers#tell`} label={`A square code that opens ${ADDRESS}/testers, where you can tell us`} /><p>{ADDRESS}/testers</p></div>
    </header>
    <div className="three">
      <div><h2>Ask</h2><ul className="dots">{ASK.map((x) => <li key={x}>{x}</li>)}</ul></div>
      <div><h2>Don’t ask</h2><p>{NOT}</p><p className="more">{NOR}</p></div>
      <div><h2>Have ready</h2><ul className="ticks">{READY.map((x) => <li key={x}><Tick>{x}</Tick></li>)}</ul></div>
    </div>
    <div className="say"><h2>Say this first, word for word</h2><div>{SAY.map((x) => <p key={x}>{x}</p>)}</div></div>
    <div className="ask">
      <table>
        <thead><tr><th scope="col"><h2>Then ask, one at a time</h2></th>{WENT.map((w) => <th key={w.id} scope="col" className="c">{w.word}</th>)}<th scope="col" className="w">Their words, and where they stopped</th></tr></thead>
        <tbody>{TASKS.map((x, i) => <tr key={x.id}><th scope="row"><b>{i + 1}</b><span>{x.say}<small>{x.watch}</small></span></th>{WENT.map((w) => <td key={w.id} className="c"><i aria-label={`Tick: ${w.word}`} /></td>)}<td className="w"><div /></td></tr>)}</tbody>
      </table>
      <p className="alone">{ALONE}</p>
    </div>
    <div className="stuck">
      <div><p><b>Stuck? One dot a second, {WAIT} of them.</b> Then: “{NUDGES[0]}” Then: “{NUDGES[1]}” Only then show them, and write down what you showed.</p><div aria-hidden="true" className="wait">{Array.from({ length: WAIT }, (_, i) => <i key={i} />)}</div></div>
      <dl>{INSTEAD.map((x) => <div key={x.dont}><dt>Not {x.dont}</dt><dd>{x.say}</dd></div>)}</dl>
    </div>
    <div className="asked">{QUESTIONS.map((x) => <div key={x}><p>{x}</p></div>)}<div className="first"><p>And you: the one thing to change first</p></div></div>
    <div className="who"><b>Did anything feel bad?</b>{FELT.map((x) => <Tick key={x}>{x}</Tick>)}<span className="line">They’re in their</span></div>
    <p className="stop"><b>Stop if they feel dizzy, sick or very tired, or if their eyes hurt.</b> A drooping face, a weak arm, wrong words: 112 or 999 at once. <b>At the end,</b> delete together what was saved: <b>Family</b>, and at the very bottom <b>Delete everything</b>.</p>
    <footer><span>No names, no photos, nothing about their health. Whatever {COUNT[TRIPPED]} of {COUNT[PEOPLE]} people trip over gets fixed before the next {COUNT[PEOPLE]} sit down.</span><span>Purna is a practice tool, not a medical device. December 2026</span></footer>
  </section>
);

/** The letters testers.print.ts cuts from the site's variable ones, so the PDF carries real outlines. */
export const FONTS = { gabarito: [400, 650, 800], atkinson: [400, 650] } as const;
const face = (name: string, file: string, w: number, more = "") => `@font-face{font-family:"${name}";font-weight:${w};${more}src:url(".tmp/papers/fonts/${file}-${w}.ttf")}`;
const CSS = `
${face("Gabarito", "gabarito", 800)}${face("Atkinson", "atkinson", 400)}${face("Atkinson", "atkinson", 650)}${[400, 650].map((w) => face("Digits", "gabarito", w, "size-adjust:98%;unicode-range:U+0030-0039;")).join("")}
@page{size:A4;margin:0}
:root{--marigold:#ffb11a;--night:#2a1140;--foreground:#2a1140;--line:#b9a9cc;--soft:#4a3560}
*,*:before{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 10pt/1.3 Digits,Atkinson,sans-serif;color:var(--night);background:#fff}
b{font-weight:650}ul,ol{list-style:none}p,li,dd,dt{text-wrap:pretty}svg{display:block}
h1,h2{font-family:Gabarito;font-weight:800;letter-spacing:-.024em;line-height:1.04;text-wrap:balance}h2{font-size:13pt;margin-bottom:1.3mm}
.page{position:relative;display:flex;flex-direction:column;justify-content:space-between;width:210mm;height:297mm;padding:0 12mm 6mm;overflow:hidden}.page>*{flex:none}
header{display:flex;justify-content:space-between;align-items:center;gap:8mm;margin:0 -12mm;padding:4.6mm 12mm 4.4mm;background:var(--marigold);border-radius:0 0 8mm 8mm}
.logo{display:block;width:23mm;height:auto}h1{margin-top:2mm;font-size:23pt}header p{margin-top:1mm;font-size:10.8pt}
.code{display:flex;flex-direction:column;align-items:center;gap:1mm;text-align:center}.code svg{width:19.5mm;height:19.5mm;border-radius:1.4mm}.code p{margin:0;font-size:8.4pt;line-height:1.2;white-space:nowrap}
.dots li{position:relative;padding-left:3.8mm}.dots li+li{margin-top:.7mm}.dots li:before{content:"";position:absolute;left:0;top:1.6mm;width:1.7mm;height:1.7mm;border-radius:50%;background:var(--night)}
.more{margin-top:1mm}.ticks li+li{margin-top:.8mm}.tick{display:inline-flex;align-items:center;gap:1.8mm}.tick i{flex:none;width:4mm;height:4mm;border:.42mm solid var(--night);border-radius:1mm;background:#fff}
.three{display:grid;grid-template-columns:1.06fr 1fr 1fr;gap:6mm;font-size:9.6pt;line-height:1.27}
.say{background:#fff3da;border-radius:5mm;padding:2.6mm 5mm 3mm}.say>div{display:grid;grid-template:repeat(3,auto)/1fr 1fr;grid-auto-flow:column;gap:.8mm 7mm;font-size:10.8pt;line-height:1.27}
table{width:100%;border-collapse:collapse}th{text-align:left;font-weight:400}thead th{padding-bottom:1mm;font-weight:650;font-size:9.4pt;line-height:1.1;vertical-align:bottom}thead h2{margin:0}
.c{width:12.5mm;text-align:center}.w{width:58mm;padding-left:2.4mm}
tbody tr{border-top:.4mm solid var(--night)}tbody th{display:flex;gap:2.4mm;min-height:13mm;padding:1.2mm 2mm .9mm 0}tbody th b{font:800 15pt/1 Gabarito;width:4.4mm;flex:none}tbody th span{font-size:10.7pt;font-weight:650;line-height:1.2}tbody small{display:block;margin-top:.3mm;font-size:8.6pt;font-weight:400;line-height:1.2;color:var(--soft)}
tbody .c{vertical-align:top;padding-top:1.8mm}tbody .c i{display:inline-block;width:6mm;height:6mm;border:.45mm solid var(--night);border-radius:50%}
tbody .w{padding-top:1.2mm;padding-bottom:1.2mm;vertical-align:top}tbody .w div{height:10.6mm;border:.3mm solid var(--line);border-radius:2mm}.alone{border-top:.4mm solid var(--night);padding-top:1.1mm;color:var(--soft)}
.stuck{display:grid;grid-template-columns:1fr 1.06fr;gap:5mm;align-items:center;background:#fff3da;border-radius:5mm;padding:2.4mm 5mm;font-size:9.6pt;line-height:1.27}.wait{display:flex;justify-content:space-between;margin-top:1.5mm}.wait i{width:2.4mm;height:2.4mm;border:.35mm solid var(--night);border-radius:50%;background:#fff}
dl div+div{margin-top:.8mm}dl div{line-height:1.2}dt{display:inline;color:var(--soft)}dd{display:inline;font-weight:650;margin-left:1mm}
.asked{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm}.asked div{height:17.5mm;border:.3mm solid var(--line);border-radius:2mm;padding:1.4mm 2.2mm}.asked p{font-size:9.4pt;font-weight:650;line-height:1.16}.asked .first{border:.6mm solid var(--night)}
.who{display:flex;align-items:center;gap:3.4mm;white-space:nowrap}.line{display:inline-flex;align-items:flex-end;gap:1.6mm;flex:1}.line:after{content:"";flex:1;border-bottom:.35mm solid var(--night)}
.stop{border:.5mm solid var(--night);border-radius:3.4mm;padding:1.5mm 3.4mm;font-size:9.6pt;line-height:1.28}
footer{display:flex;justify-content:space-between;gap:6mm;font-size:8.2pt;line-height:1.25;color:var(--soft)}footer span:last-child{text-align:right;flex:none;width:58mm}`;

/** The sheet as one page of HTML. `base`: where family/ is, as an address, so the letters are found. */
export const testersKit = (base = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Try Purna with someone over sixty: ${MINUTES} minutes, one page</title>${base ? `<base href="${base}">` : ""}<style>${CSS}</style></head><body>${renderToStaticMarkup(<Sheet />)}</body></html>`;
