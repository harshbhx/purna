// Purna on one page: the A4 sheet to forward or to print (web/public/print/purna-one-page.pdf). This file is the sheet itself,
// as a page of HTML made of the site's own drawings, and one-page.print.ts turns it into the PDF. The numbers come from
// lib/facts.ts and components/partners/numbers.ts, so the paper says what the site says. It has to work printed in grey:
// nothing on it depends on a colour.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Flower, Logo } from "@/components/brand/flower";
import { qrPath } from "@/components/family/qr";
import { COMMON, NUMBERS, SOURCES, type Source } from "@/components/partners/numbers";
import { SmallTable } from "@/components/partners/table";
import theirs from "@/components/partners/their-search.json";
import { TableItem } from "@/components/purna/table-items";
import { CONTACT, FACTS, mailto, NAMED, SITE } from "@/lib/facts";
import { flowerOf } from "@/lib/flower";
import type { SessionJson } from "@/lib/types";

const S = theirs as unknown as SessionJson, ADDRESS = SITE.replace("https://", "");
/** The part of the table where the bell rings. */
const SIDE = { x: -36, y: -10.4, w: 55, h: 25.4 };
const lamp = (id: number, x: number, chip: "L" | "R" | null) => ({ id, x, u: 0, kind: chip ? "chipped" as const : "whole" as const, chip, scale: 1.7 });

const Figure = ({ n, children, s }: { n: string; children: ReactNode; s: Source }) => (
  <div><p className="d n">{n}</p><p>{children}</p><p className="s"><a href={s.href}>{s.name}</a>. {s.short}.</p></div>
);
const Step = ({ h, b, children }: { h: string; b: string; children: ReactNode }) => <div><div className="pic">{children}</div><h3 className="d">{h}</h3><p>{b}</p></div>;
const thanks = NAMED.map((x) => x.name.replace("Dr. ", "Dr.\u00a0")), names = `${thanks.slice(0, -1).join(", ")} and ${thanks[thanks.length - 1]}`;

function Sheet() {
  const qr = qrPath(SITE);
  return (
    <main>
      <header>
        <Logo tone="marigold" className="logo" />
        <h1 className="d">Purna is built.<br />Help us find out if it helps.</h1>
        <p className="lede">Free home practice for people who stop noticing one side of the world after a stroke. It works today, on any phone, tablet or laptop.</p>
        <p className="top">Top 10 of 212 entries in Learn AR with SPECS, Round 2, a contest by Devpost and Snap.</p>
        <img src="web/public/media/kit/plate-half.webp" alt="A dinner plate seen from above. The food on its right half has been eaten. The left half hasn’t been touched." />
      </header>

      <section>
        <h2 className="d">It’s common, and fewer of them go home</h2>
        <div className="three">
          <Figure n={`${COMMON.right} in ${COMMON.of}`} s={SOURCES.common}>people stop noticing their left after a stroke on the right side of the brain. It’s called spatial neglect.</Figure>
          <Figure n={NUMBERS[0].n} s={NUMBERS[0].source}>people with neglect went home from one rehabilitation hospital. Without neglect, 94 in 100 did.</Figure>
          <Figure n={NUMBERS[1].n} s={NUMBERS[1].source}>people got occupational therapy after a stroke, in 62 centres across India: the therapy for everyday things.</Figure>
        </div>
      </section>

      <section>
        <div className="row"><h2 className="d">How a round goes</h2><p className="q">The pictures show a simulated player.</p></div>
        <div className="three">
          <Step h="Find the whole ones" b="Some have a piece missing, on the left or on the right.">
            <svg viewBox="-24 -10.4 48 20" role="img" aria-label="Three clay lamps: a whole one, lit, between one broken on its left and one broken on its right.">{[lamp(1, -14.5, "L"), lamp(2, 0, null), lamp(3, 14.5, "R")].map((it) => <TableItem key={it.id} it={it} lit={!it.chip} />)}</svg>
          </Step>
          <Step h="Stuck? A bell" b="It rings from the side they miss. It never says which lamp.">
            <SmallTable items={S.near.items} found={[]} given={3} view={SIDE} hint="bell" still label="The left side of the table, from above. A bell rings there and light comes in, over lamps that haven’t been found yet." />
          </Step>
          <Step h="Then a flower opens" b="A petal for each one they found, on the side where it stood.">
            <Flower petals={flowerOf(S)} label="A flower with eight petals. All four on the right are filled. On the left one is filled, and three are only outlines." />
          </Step>
        </div>
        <p className="after">The family gets the flower and one plain sentence. The therapist gets the whole search, and sets the next round.</p>
      </section>

      <section className="three facts">
        <div>
          <h2 className="d">Real today</h2>
          <ul>
            <li>A round, with no account</li>
            <li>Pages for family and therapist</li>
            <li>Five languages, read aloud</li>
            <li>Rounds without the internet</li>
            <li>Open code, and its tests</li>
            <li>For headsets and glasses: built, in simulators so far</li>
          </ul>
        </div>
        <div>
          <h2 className="d">Where it stands</h2>
          <ol>
            <li className="done"><b>Built,</b> and tested so far with simulated players</li>
            <li className="here"><b>First pilot in preparation</b></li>
            <li><b>The first pilot:</b> is it safe and comfortable at home?</li>
            <li><b>A bigger study,</b> if the pilot says so: does it help in daily life? Nobody knows yet</li>
          </ol>
        </div>
        <div>
          <h2 className="d">Who shaped it</h2>
          <p>We asked <b>{FACTS.emails}</b> researchers and clinicians what was wrong with it. <b>{FACTS.repliers}</b> wrote back, and it changed <b>{FACTS.feedbackPrs}</b> times.</p>
          <p className="thanks">With thanks to {names}. Feedback on a design, not an endorsement.</p>
        </div>
      </section>

      <section className="ask">
        <div>
          <h2 className="d">What we’re looking for</h2>
          <ul>
            <li><b>A clinic</b> to lead the first pilot</li><li><b>Headsets and glasses</b> to test on</li>
            <li><b>A clinical lead</b> or adviser</li><li><b>Speakers</b> of other languages</li>
            <li><b>A small grant</b> for the pilot</li><li><b>Research groups</b> with a question</li>
          </ul>
          <p className="write">Write to Harsh Bhanushali, who makes it: <a href={mailto("Purna, from the one page")}><b>{CONTACT}</b></a><br />Every file behind this page: <a href={`${SITE}/partners`}><b>{ADDRESS}/partners</b></a></p>
        </div>
        <div className="code">
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={`A square code that opens ${ADDRESS}`} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${qr.size}v${qr.size}h-${qr.size}z`} /><path fill="#2a1140" d={qr.d} /></svg>
          <p><b>Try a round</b><br /><a href={SITE}>{ADDRESS}</a></p>
        </div>
      </section>

      <footer><b>A practice tool, not a medical device. First pilot in preparation.</b><span>December 2026</span></footer>
    </main>
  );
}

const font = (family: string, pkg: string, file: string, weight: string, more = "") => `@font-face{font-family:"${family}";font-weight:${weight};${more}src:url("node_modules/${pkg}/files/${file}") format("woff2")}`;
const CSS = `
${font("Gabarito", "@fontsource-variable/gabarito", "gabarito-latin-wght-normal.woff2", "400 900")}
${font("Atkinson", "@fontsource-variable/atkinson-hyperlegible-next", "atkinson-hyperlegible-next-latin-wght-normal.woff2", "200 800")}
${font("Digits", "@fontsource-variable/gabarito", "gabarito-latin-wght-normal.woff2", "400 900", "size-adjust:98%;unicode-range:U+0030-0039;")}
@page{size:A4;margin:0}
:root{--marigold:#ffb11a;--night:#2a1140;--foreground:#2a1140}
*,*:before{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{width:210mm;height:297mm;font:400 9.6pt/1.36 Digits,Atkinson,sans-serif;color:var(--night);background:#fff}
main{height:297mm;padding:0 13mm 8.5mm;display:flex;flex-direction:column;justify-content:space-between}
.d{font-family:Gabarito;font-weight:800;letter-spacing:-.024em;line-height:1.02;text-wrap:balance}
b{font-weight:650}a{color:inherit;text-decoration-thickness:.6pt;text-underline-offset:1.6pt}ul,ol{list-style:none}p{text-wrap:pretty}
header{position:relative;margin:0 -13mm;padding:8.5mm 76mm 6.6mm 13mm;background:var(--marigold);border-radius:0 0 9mm 9mm}
.logo{display:block;width:32mm;height:auto}h1{font-size:27.5pt;margin-top:5.4mm}.lede{margin-top:3mm;font-size:11pt;line-height:1.38}.top{margin-top:2.4mm;font-size:8.8pt;white-space:nowrap}
header img{position:absolute;right:3mm;top:10.6mm;width:71mm;display:block}
h2{font-size:14.5pt;margin-bottom:2.4mm}
.three{display:grid;grid-template-columns:repeat(3,1fr);gap:7.5mm}
.n{font-size:26pt;line-height:1;margin-bottom:1.2mm}.s{margin-top:1.1mm;font-size:8.1pt;line-height:1.3;color:#4a3560}
.row{display:flex;justify-content:space-between;align-items:baseline}.row .q{font-size:8.4pt}
.pic{overflow:hidden;border-radius:3.6mm;height:26mm;background:var(--night);display:grid;place-items:center}.pic svg{display:block;width:100%;height:100%}.pic .pt{border-radius:0}.pic svg:not(.pt):not([viewBox^="-24"]){height:23mm;width:23mm}
h3{font-size:12pt;margin:2.4mm 0 .7mm}.after{margin-top:2.2mm}.q{color:#4a3560}p.q{margin-top:1.4mm}
.facts{border-top:.5mm solid var(--night);padding-top:3.6mm;grid-template-columns:.92fr 1fr 1.24fr}
.facts li{position:relative;padding-left:4.8mm;line-height:1.3}.facts li+li{margin-top:1mm}
.facts ul li:before{content:"";position:absolute;left:0;top:1.3mm;width:2mm;height:2mm;border-radius:50%;background:var(--night)}
.facts ol li:before{content:"";position:absolute;left:0;top:.7mm;width:3mm;height:3mm;border-radius:50%;border:.42mm dashed var(--night)}
.facts ol .done:before{border-style:solid;background:var(--night)}.facts ol .here:before{border:1mm solid var(--night);background:#fff}
.thanks{margin-top:1.6mm;font-size:8.8pt;line-height:1.34;color:#4a3560}
.ask{display:grid;grid-template-columns:1fr auto;gap:8mm;background:#fff3da;border-radius:6mm;padding:4.6mm 5mm 4.6mm 6.5mm;align-items:center}
.ask ul{display:grid;grid-template-columns:auto auto;justify-content:start;gap:.9mm 9mm;font-size:10.2pt}.write{margin-top:2.4mm;font-size:9.6pt;line-height:1.45}
.code{width:29mm;text-align:center;font-size:8.8pt;line-height:1.3}.code svg{width:29mm;height:29mm;border-radius:2.4mm;display:block;margin-bottom:1.6mm}
footer{display:flex;justify-content:space-between;font-size:9.2pt}
.pt-top,.pt-bell{fill:#2a1140}.pt-beam,.pt-bell{opacity:0}.pt-hint,.pt-rings{opacity:1}.pt-under{stroke:#170a26;stroke-opacity:.55;stroke-width:1.2;stroke-linecap:round}.pt-line{stroke:#ffe3b3;stroke-width:.5;stroke-linecap:round}
.pt-badge circle,.pt-badge path{fill:#fff;stroke:#170a26;stroke-width:.34}.pt-badge text{fill:#2a1140;font:750 2.65px Gabarito}
.nt-bowl{fill:#a8674a}.nt-open{fill:#38180f;opacity:.7}.nt-flame,.nt-glow{opacity:0}.nt-glow{fill:url(#nt-glow)}
.lit .nt-glow{opacity:.85}.lit .nt-bowl{fill:#e8742f}.lit .nt-open{fill:#ffc45c;opacity:1}.lit .nt-flame{opacity:1;fill:#ffb11a}`;

/** The whole sheet as HTML. `base`: where family/ is, as an address, so the letters and the plate are found. */
export const onePage = (base = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Purna on one page</title>${base ? `<base href="${base}">` : ""}<style>${CSS}</style></head><body>${renderToStaticMarkup(<Sheet />)}</body></html>`;
