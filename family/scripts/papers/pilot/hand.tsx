// The papers people hold: the information sheet, the consent form with what's kept about them on its back, the card for the
// fridge, the last questions, and the paper for healthy volunteers. Each is drawn once and takes its words from a language
// (words.ts, words-hi.ts, words-gu.ts). The first two have a bright line down both sides, so that someone who misses one side
// can find where each line of words begins.
import { Fragment } from "react";
import { Lamp } from "@/components/purna/table-items";
import { flowerLine } from "@/components/pilot/line";
import { Tablet } from "@/components/pilot/things";
import type { Form, Papers, Part, Sign } from "@/components/pilot/words";
import { Blank, Box, IN, Page, Say, type Paper } from "./paper";

const Edges = () => <><i className="edge l" /><i className="edge r" /></>;
const named = (w: Papers, file: string, title: string) => ({ lang: w.lang, file: w.lang === "en" ? file : `${file}-${w.lang}`, title: `The first pilot of Purna: ${title}${IN[w.lang]}` });
/** Sizes that differ by language, in points: [English, Hindi, Gujarati]. */
const by = (w: Papers, ...n: [number, number, number]) => n[["en", "hi", "gu"].indexOf(w.lang)];
const size = (w: Papers, ...pt: [number, number, number]) => `${by(w, ...pt)}pt`;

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
const lamp = (id: number, x: number, chip: "L" | "R" | null) => ({ id, x, u: 0, kind: chip ? "chipped" as const : "whole" as const, chip });
const ART = {
  tablet: <svg viewBox="-2 -88 126 90" aria-hidden="true"><Tablet /></svg>, flower: <Flower />,
  lamps: <svg viewBox="-11.6 -2.6 23.2 5.8" aria-hidden="true" className="lamps">{[lamp(1, -7.9, "L"), lamp(2, 0, null), lamp(3, 7.9, "R")].map((it) => <Lamp key={it.id} it={it} lit={false} />)}</svg>,
};
/** Who to ask: a name, a phone number, and an address. */
const Ask = ({ of, where, w }: { of: string[]; where?: string; w: Papers }) => <dl className="ask">{of.map((t) => <div key={t}><dt>{t}</dt><dd><Blank w="100%" /></dd><dd>{w.small.phone} <Blank w="100%" /></dd></div>)}{where && <div className="where"><dt>{where}</dt><dd><Blank w="100%" /></dd></div>}</dl>;
const Words = ({ s, w }: { s: Part; w: Papers }) => (
  <section>
    {s.art && ART[s.art]}
    <div>
      <h2>{s.h}</h2>
      {s.p.map((t) => <p key={t}><Say t={t} blank="46mm" /></p>)}
      {s.list && <ul className="when">{s.list.map(([k, t]) => <li key={k}><b className="w">{k}{w.lang === "hi" ? ":" : "."}</b> <Say t={t} /></li>)}</ul>}
      {s.blanks && <Ask of={s.blanks} where={s.where} w={w} />}
    </div>
  </section>
);
const EDGE = `.edge{position:absolute;top:22mm;bottom:18.5mm;width:4.6mm;border-radius:2.3mm;background:var(--marigold)}.edge.l{left:11mm}.edge.r{right:11mm}.page{padding-left:11mm;padding-right:11mm}.lined .body{padding:0 9.6mm}`;
const ASK = `.ask>div{display:grid;grid-template-columns:56mm 1fr 1fr;gap:0 5mm;align-items:end;margin-top:6.2mm;line-height:1.2}.ask dt{font-weight:650}.ask dd{display:flex;gap:2mm;align-items:flex-end}.ask .blank{flex:1}.ask .where{grid-template-columns:56mm 1fr}`;

const half = 4;
export const sheet = (w: Papers): Paper => ({
  ...named(w, "pilot-information-sheet", "information sheet"),
  css: `${EDGE}${ASK}
body{font-size:${size(w, 14, 14, 14)};line-height:${by(w, 1.33, 1.32, 1.31)}}h1{display:flex;justify-content:space-between;align-items:center;font-size:${size(w, 34, 30, 30)};letter-spacing:-.03em;margin-top:2mm}h1 svg{width:17mm;height:auto}.under{font-weight:650;margin-top:.4mm}.open{margin-top:.6mm}
section section{margin-top:${by(w, 2.3, 1.6, 2)}mm}.edge+.edge+section{margin-top:3mm}h2{font-size:18pt;margin-bottom:.5mm}section p+p{margin-top:.9mm}
section>svg{float:right;width:27mm;height:auto;margin:1.5mm 0 1mm 6mm}.page:last-child section{margin-top:${by(w, 4, 3, 2.6)}mm}.page:last-child .edge+.edge+section{margin-top:3mm}
.when li{margin-top:1.1mm}.w{font-weight:650}`,
  body: [w.sheet.parts.slice(0, half), w.sheet.parts.slice(half)].map((parts, i) => (
    <Page key={i} w={w} name="Information sheet" own={w.names.sheet} at={i + 1} of={2} className="lined">
      <Edges />
      {i === 0 && <><h1>{w.sheet.title}{ART.tablet}</h1><p className="under">{w.sheet.under}</p><p className="open">{w.sheet.open}</p></>}
      {parts.map((s) => <Words key={s.h} s={s} w={w} />)}
    </Page>
  )),
});

/** Where people sign: a line for the name, the signature and the date, and a box for a thumb. */
const Signs = ({ of, w }: { of: Sign[]; w: Papers }) => of.map((s) => (
  <div key={s.who} className="sign">
    <div className={s.thumb ? undefined : "full"}><h2>{s.who}</h2>{s.note && <p>{s.note}</p>}{s.as && <ul className="as">{s.as.map((t) => <li key={t}><Box />{t}</li>)}</ul>}<div className="fields"><span>{s.ask}</span><span>{w.small.signature}</span><span>{w.small.date}</span></div></div>
    {s.thumb && <span className="thumb">{w.small.thumb}</span>}
  </div>
));
const Ticks = ({ of }: { of: Form }) => <ul className="lines">{of.lines.map((t) => <li key={t}><Box /><span><Say t={t} /></span></li>)}<li className="yes"><Box /><span>{of.yes}</span></li></ul>;
const FORM = `.how{margin-top:2.4mm}.lines{margin-top:2.6mm}.lines li{display:grid;grid-template-columns:7.4mm 1fr;gap:0 4mm;align-items:start;padding:1.4mm 0;border-top:.3mm solid var(--line)}.lines .box{width:7mm;height:7mm}
.lines .yes{align-items:center;font:800 17pt/1.1 Gabarito;letter-spacing:-.02em;border-top:.7mm solid var(--night);padding:2.8mm 0}.lines .yes .box{width:7.4mm;height:7.4mm;border-width:.8mm}
.signs{margin-top:auto;padding-top:1.8mm;font-size:10.4pt;line-height:1.3}.sign{display:grid;grid-template-columns:1fr 26mm;gap:0 5mm;border-top:.7mm solid var(--night);padding:2mm 0 2.6mm}.sign h2{font-size:13.4pt}.sign .full{grid-column:1/-1}
.sign p{color:var(--soft)}.fields{display:grid;grid-template-columns:1.15fr 1.2fr 27mm;gap:0 5mm;margin-top:7.4mm}.fields span{border-top:.35mm solid var(--night);padding-top:.6mm;color:var(--soft);font-size:9pt}
.thumb{border:.35mm dashed var(--night);border-radius:2.4mm;height:23mm;display:flex;align-items:flex-end;justify-content:center;text-align:center;padding-bottom:1mm;color:var(--soft);font-size:8.6pt;line-height:1.2}
.as{display:flex;flex-direction:column;gap:.6mm;margin-top:1mm}.as li{display:grid;grid-template-columns:4.6mm 1fr;gap:0 2.4mm;align-items:start}.as .box{width:4.2mm;height:4.2mm;border-width:.4mm;margin-top:.2mm}.copies{font-size:10.4pt;font-weight:650;border-top:.3mm solid var(--line);padding-top:1.6mm}`;

export const consent = (w: Papers): Paper => ({
  ...named(w, "pilot-consent-form", "consent form"),
  css: `${EDGE}${FORM}
body{font-size:${size(w, 12.6, 12.6, 12.6)};line-height:1.36}h1{font-size:33pt;letter-spacing:-.03em;margin-top:4mm}.under{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;font-weight:650;margin-top:1.4mm}.under span{font-weight:400;white-space:nowrap}
.later{display:flex;gap:4mm;align-items:center;border-top:.3mm solid var(--line);padding-top:2mm}.later .box{margin-left:3mm}.later span{display:inline-flex;gap:2mm;align-items:center}
.back{margin:3.4mm 0 0;background:var(--dusk);border-radius:3mm;padding:2.6mm 4mm;font-size:10.4pt;line-height:1.36}.back h2{font:650 10.4pt/1.36 Digits,Atkinson;letter-spacing:0}.back .done{display:flex;gap:2mm;align-items:center;margin-top:.8mm;font-weight:650}.back .box{width:4.8mm;height:4.8mm}
.notice{font-size:${size(w, 13.4, 13.2, 13.2)}}.notice h1{margin-top:3mm;font-size:${size(w, 33, 28, 28)}}.notice .under{display:block}.notice h2{font-size:16.5pt;margin-bottom:.6mm}.kept{margin-top:3mm}.kept div{border-top:.3mm solid var(--line);padding:1.9mm 0}.kept div:first-child{border-top:.7mm solid var(--night)}.kept dt{font-weight:650}
.notice .body>section{border-top:.7mm solid var(--night);padding-top:2mm;margin-top:1.6mm}.notice .ask{margin-top:auto;border-top:.7mm solid var(--night);padding-top:1mm}.notice .ask>div{margin-top:7mm}${ASK}`,
  body: <>
    <Page w={w} name="Consent form" own={w.names.consent} at={1} of={2} className="lined">
      <Edges />
      <h1>{w.consent.title}</h1>
      <p className="under">{w.consent.under}<span>{w.small.code} <Blank w="30mm" /></span></p>
      <p className="how">{w.consent.how}</p>
      <Ticks of={w.consent} />
      <p className="later">{w.consent.later}<span><Box /> {w.small.yes}</span><span><Box /> {w.small.no}</span></p>
      <div className="back"><h2>{w.consent.back.h}</h2><p>{w.consent.back.p} {w.consent.back.list.join("; ")}{w.lang === "hi" ? "।" : "."}</p><p className="done"><Box />{w.consent.back.done}</p></div>
      <div className="signs"><Signs of={w.consent.signs} w={w} /><p className="copies">{w.consent.copies}</p></div>
    </Page>
    <Page w={w} name="Consent form" own={w.names.consent} at={2} of={2} className="lined notice">
      <Edges />
      <h1>{w.notice.title}</h1>
      <p className="under">{w.notice.under}</p>
      <dl className="kept">{w.notice.kept.map(([k, t]) => <div key={k}><dt>{k}</dt><dd><Say t={t} /></dd></div>)}</dl>
      {w.notice.parts.map((x) => <section key={x.h}><h2>{x.h}</h2><p><Say t={x.p} /></p></section>)}
      <Ask of={[w.notice.who]} w={w} />
    </Page>
  </>,
});

const row = (n: number, felt: readonly string[]) => <tr key={n}><td className="n d">{n}</td><td className="day"><Blank w="100%" /></td>{felt.map((f) => <td key={f} className="tick"><Box /></td>)}<td className="other"><Blank w="100%" /></td></tr>;
export const card = (w: Papers): Paper => {
  const c = w.card, call = (t: string) => <p key={t}><Say t={t} /></p>;
  return {
    ...named(w, "pilot-home-card", "home card"),
    css: `
body{font-size:12pt;line-height:1.36}.page{padding-left:14mm;padding-right:14mm}
.hero{display:grid;grid-template-columns:1fr 45mm;gap:0 8mm;align-items:end;margin-top:4mm;background:var(--marigold);border-radius:7mm;padding:5mm 8mm 4mm}.hero h1{font-size:38pt;letter-spacing:-.03em;line-height:.98;text-wrap:balance}.hero p{margin:3mm 0 1.6mm;font-size:13pt}.hero svg{width:100%;height:auto;display:block}
.before{display:grid;grid-template-columns:repeat(4,1fr);gap:0 5mm;margin-top:3.4mm;font-size:${size(w, 11, 10.8, 10.8)};line-height:1.3}.before b{display:block;font:800 13.4pt/1.1 Gabarito;letter-spacing:-.02em;margin-bottom:.6mm}
table{width:100%;border-collapse:collapse;margin-top:3mm}th{text-align:left;font-weight:650;font-size:10.8pt;padding:0 0 1mm;vertical-align:bottom;line-height:1.15}td{border-top:.3mm solid var(--line);height:7.5mm;vertical-align:middle;padding:0}
.n{width:12mm;font-size:16pt}.day{width:35mm;padding-right:6mm!important}.tick{width:17mm}.tick .box{display:block;width:6.4mm;height:6.4mm}.other .blank,.day .blank{border-bottom-color:#a898bb;height:5mm}
.half td{background:var(--petal);border:0;height:8mm;padding:0 3mm;font-size:11.4pt}.half div{display:flex;align-items:center;gap:3mm}.half .box{width:5.6mm;height:5.6mm}
.stop{display:grid;grid-template-columns:1fr 1.16fr;gap:0 5mm;margin-top:auto;padding-top:3.4mm}.stop h2{font-size:17pt;margin-bottom:1mm}.stop>div{border-radius:5mm;padding:4mm 5mm;font-size:11.4pt;line-height:1.34}.today{border:.7mm solid var(--night)}.now{background:var(--night);color:#e6dbf3}.now h2,.now b{color:#fff}
.call{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 8mm;margin-top:3.4mm}.call p{display:flex;align-items:flex-end;gap:2mm;white-space:nowrap;font-size:11.4pt}.call .blank{flex:1;width:auto!important;min-width:0}`,
    body: (
      <Page w={w} name="Home card" own={w.names.card}>
        <div className="hero"><div><h1>{c.title}</h1><p>{c.under}</p></div><Flower empty /></div>
        <div className="before">{c.before.map(([h, t]) => <p key={h}><b>{h}</b>{t}</p>)}</div>
        <table>
          <thead><tr><th /><th>{c.day}</th>{c.felt.map((f) => <th key={f}>{f}</th>)}<th>{c.other}</th></tr></thead>
          <tbody>{[1, 2, 3, 4, 5].map((n) => row(n, c.felt))}<tr className="half"><td colSpan={6}><div><Box /><span><Say t={c.half} /></span></div></td></tr>{[6, 7, 8, 9, 10].map((n) => row(n, c.felt))}</tbody>
        </table>
        <div className="stop">{([["today", c.today], ["now", c.now]] as const).map(([k, [h, t]]) => <div key={k} className={k}><h2>{h}</h2><p><Say t={t} /></p></div>)}</div>
        <div className="call">{c.calls.slice(0, 2).map(call)}</div>
        <div className="call">{c.calls.slice(2).map(call)}</div>
      </Page>
    ),
  };
};

/** How it was: the person first, with boxes big enough to find, then the ten lines for whoever sat with them. */
export const last = (w: Papers): Paper => {
  const l = w.last;
  return {
    ...named(w, "pilot-last-questions", "last questions"),
    css: `
body{font-size:${size(w, 11.6, 11.4, 11.4)};line-height:1.34}.page{padding-left:16mm;padding-right:16mm}
h1{font-size:32pt;letter-spacing:-.03em;margin-top:3mm}.under{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;font-weight:650;margin-top:1mm}.under span{font-weight:400;white-space:nowrap}
section section{margin-top:3.2mm;border-top:.7mm solid var(--night);padding-top:2.2mm}h2{font-size:15.5pt}
.asks{margin-top:1mm}.asks li{display:grid;grid-template-columns:1fr repeat(3,30mm);gap:0 3mm;align-items:center;padding:1.9mm 0;border-top:.3mm solid var(--line);font-size:14pt}.asks li:first-child{border:0}.asks span{display:inline-flex;gap:2.4mm;align-items:center;font-size:12.6pt}.asks .box{width:8mm;height:8mm;border-width:.6mm}
.how{margin-top:1mm}table{width:100%;border-collapse:collapse;margin-top:1.4mm}th{font-weight:650;padding:0 0 1mm;text-align:center;font-size:11pt}th:first-child{text-align:left;font-weight:400;color:var(--soft)}td{border-top:.3mm solid var(--line);height:${by(w, 8.4, 8.6, 8.8)}mm;vertical-align:middle;padding:0}td:not(:first-child){width:10.5mm;text-align:center}td:first-child{padding-right:5mm;line-height:1.24}td .box{display:block;margin:0 auto;width:5.6mm;height:5.6mm}td b{display:inline-block;width:6.6mm;font:800 1em Gabarito}td .t{display:grid;grid-template-columns:6.6mm 1fr}
.ends{display:flex;justify-content:flex-end;gap:4mm;color:var(--soft);font-size:10pt;margin-top:.8mm}.ends span:first-child:before{content:"1 = "}.ends span:last-child:before{content:"5 = "}
.own p{margin-top:1.2mm}.own i{display:block;height:7mm;border-bottom:.3mm solid #a898bb}.sum{margin-top:auto;font-size:8.8pt;color:var(--soft);line-height:1.34;padding-top:2mm}`,
    body: (
      <Page w={w} name="Last questions" own={w.names.last}>
        <h1>{l.title}</h1>
        <p className="under">{l.under}<span>{w.small.code} <Blank w="30mm" /></span></p>
        <section><h2>{l.first.h}</h2><ul className="asks">{l.first.asks.map((x) => <li key={x.q}><b>{x.q}</b>{x.a.map((a) => <span key={a}><Box />{a}</span>)}</li>)}</ul></section>
        <section>
          <h2>{l.then.h}</h2><p className="how"><Say t={l.then.how} /></p>
          <table className="sus">
            <thead><tr><th />{[1, 2, 3, 4, 5].map((n) => <th key={n}>{n}</th>)}</tr></thead>
            <tbody>{l.then.lines.map((t, i) => <tr key={t}><td><span className="t"><b>{i + 1}</b><span>{t}</span></span></td>{[1, 2, 3, 4, 5].map((n) => <td key={n}><Box /></td>)}</tr>)}</tbody>
          </table>
          <p className="ends">{l.then.ends.map((t) => <span key={t}>{t}</span>)}</p>
        </section>
        <section className="own notes"><h2>{l.more.h}</h2>{l.more.asks.map((t) => <Fragment key={t}><p>{t}</p><i /><i /></Fragment>)}</section>
        <p className="sum">{l.sum}</p>
      </Page>
    ),
  };
};

/** One sheet of paper for a healthy volunteer. On the front, what it is; on the back, who's behind it and the form. */
const front = 6;
export const volunteers = (w: Papers): Paper => {
  const v = w.volunteers;
  return {
    ...named(w, "pilot-volunteers", "paper for healthy volunteers"),
    css: `${FORM}${ASK}
.page{padding-left:16mm;padding-right:16mm}body{font-size:${size(w, 12, 12, 12)};line-height:${w.lang === "en" ? 1.35 : 1.39}}
h1{font-size:30pt;letter-spacing:-.03em;margin-top:3mm}.under{font-weight:650;margin-top:.8mm}.open{margin-top:.4mm}
.page>.body>section{margin-top:3mm}.page>.body>section h2{font-size:15pt;margin-bottom:.4mm}section p+p{margin-top:.7mm}
section>svg{float:right;width:46mm;height:auto;margin:1.5mm 0 1mm 6mm}.nt-bowl{fill:#a8674a}.nt-open{fill:#38180f;opacity:.7}.nt-glow,.nt-flame{display:none}
.ask>div{grid-template-columns:82mm 1fr 1fr;margin-top:4.8mm}.ask .where{grid-template-columns:82mm 1fr}
.form{flex:1;display:flex;flex-direction:column;margin-top:5mm;border-top:1.1mm solid var(--marigold);padding-top:3.2mm}.form h1{font-size:25pt;margin-top:0}.form .under{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;margin-top:1.2mm}.form .under span{font-weight:400;white-space:nowrap}
.form .how{margin-top:1.2mm}.form .lines{margin-top:1.6mm}.form .lines li{padding:1.2mm 0}.form .lines .yes{padding:2.2mm 0}.form .signs{padding-top:1.6mm}.form .sign{padding:1.8mm 0 2.2mm}.form .fields{margin-top:7.4mm}.form .thumb{height:21mm}`,
    body: <>
      <Page w={w} name="Healthy volunteers" own={w.names.volunteers} at={1} of={2}>
        <h1>{v.title}</h1><p className="under">{v.under}</p><p className="open">{v.open}</p>
        {v.parts.slice(0, front).map((s) => <Words key={s.h} s={s} w={w} />)}
      </Page>
      <Page w={w} name="Healthy volunteers" own={w.names.volunteers} at={2} of={2}>
        {v.parts.slice(front).map((s) => <Words key={s.h} s={s} w={w} />)}
        <div className="form">
          <h1>{v.form.title}</h1>
          <p className="under">{v.form.under}<span>{w.small.code} <Blank w="30mm" /></span></p>
          <p className="how">{v.form.how}</p>
          <Ticks of={v.form} />
          <div className="signs"><Signs of={v.form.signs} w={w} /><p className="copies">{v.form.copies}</p></div>
        </div>
      </Page>
    </>,
  };
};
