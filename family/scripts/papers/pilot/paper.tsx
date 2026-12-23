// The frame the pilot's papers share: A4, the brand's own letters, the words that say it's a draft, and the foot of the page.
// They're drawn to HTML by the components the site uses, and printed by print.ts.
import { Fragment, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Logo } from "@/components/brand/flower";
import { DRAFT, UNCHECKED } from "@/components/pilot/plan";
import { EN, type Lang, type Papers } from "@/components/pilot/words";
import { SITE } from "@/lib/facts";

/** The letters print.ts puts next to the page: fixed weights cut from the site's own variable fonts, so that a PDF carries
 *  real outlines instead of drawings of them. */
export const FONTS = { gabarito: [400, 650, 800], atkinson: [400, 650], mukta: [400, 650, 800], vaani: [400, 650, 800] } as const;
const face = (name: string, file: string, w: number, more = "") => `@font-face{font-family:"${name}";font-weight:${w};${more}src:url("fonts/${file}-${w}.ttf")}`;
/** Hindi and Gujarati letters join the two families every paper is set in, so no rule below has to know about them. */
const SCRIPT = { hi: ["mukta", "U+0900-097F,U+200C-200D,U+20B9,U+25CC"], gu: ["vaani", "U+0A80-0AFF,U+200C-200D,U+25CC"] } as const;
const letters = (lang: Lang) => {
  if (lang === "en") return "";
  const [file, range] = SCRIPT[lang], at = (name: string, w: number) => face(name, file, w, `unicode-range:${range};`);
  // Letters that hang from a line, or carry signs above and below, can't be pushed together, and need more room between lines.
  return `${[400, 650, 800].map((w) => at("Gabarito", w)).join("")}${[400, 650].map((w) => at("Atkinson", w)).join("")}*{letter-spacing:0!important}h1,h2,h3,.d{line-height:1.22}`;
};
const CSS = `
${FONTS.gabarito.map((w) => face("Gabarito", "gabarito", w)).join("")}${FONTS.atkinson.map((w) => face("Atkinson", "atkinson", w)).join("")}
${[400, 650].map((w) => face("Digits", "gabarito", w, "size-adjust:98%;unicode-range:U+0030-0039;")).join("")}
@page{size:A4;margin:0}
:root{--night:#2a1140;--marigold:#ffb11a;--violet:#5b2f8f;--petal:#fff3da;--dusk:#f4effa;--line:#cfc3de;--soft:#4a3560;--foreground:#2a1140;--background:#fff;--right:#5b2f8f;--muted-foreground:#5f4c72;--thing-edge:#2a1140;--thing-visit:#2a1140}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 10pt/1.42 Digits,Atkinson,sans-serif;color:var(--night);background:#fff}
b,strong{font-weight:650}ul,ol{list-style:none}a{color:inherit;text-decoration:none}svg{display:block;overflow:visible}
h1,h2,h3,.d{font-family:Gabarito;font-weight:800;letter-spacing:-.022em;line-height:1.05}
.page{position:relative;display:flex;flex-direction:column;width:210mm;height:297mm;padding:10mm 15mm 8mm;overflow:hidden;break-after:page}
.page:last-child{break-after:auto}
.top{display:flex;align-items:center;justify-content:space-between;height:9mm;flex:none}
.top .draft{display:inline-flex;align-items:center;gap:2.4mm;height:7.4mm;padding:0 4mm;border-radius:4mm;background:var(--marigold);font-weight:650;font-size:9.6pt;white-space:nowrap}
.top .draft [lang=en]{font-weight:400;font-size:8.6pt}
.top svg{height:7.6mm;width:auto}
.body{flex:1;min-height:0;display:flex;flex-direction:column}
.foot{flex:none;display:flex;align-items:flex-end;justify-content:space-between;gap:6mm;margin-top:3.5mm;padding-top:2.4mm;border-top:.35mm solid var(--line);font-size:8.2pt;line-height:1.3;color:var(--soft)}
.foot .fill{white-space:nowrap}
.blank{display:inline-block;height:1em;border-bottom:.35mm solid var(--night);vertical-align:baseline}
.box{display:inline-block;flex:none;width:5.6mm;height:5.6mm;border:.5mm solid var(--night);border-radius:1.3mm;background:#fff}
`;

/** Where the clinic writes something in. */
export const Blank = ({ w = "38mm" }: { w?: string }) => <span className="blank" style={{ width: w }} aria-label="to fill in" />;
export const Box = () => <span className="box" aria-hidden="true" />;
/** Words with **bold** in them, ___ for a place to fill in, and __ for a number to fill in. */
export const Say = ({ t, blank }: { t: string; blank?: string }) => <>{t.split(/(\*\*[^*]+\*\*|_{2,3})/).map((x, i) => <Fragment key={i}>{x === "___" ? <Blank w={blank} /> : x === "__" ? <Blank w="13mm" /> : x.startsWith("**") ? <b>{x.slice(2, -2)}</b> : x}</Fragment>)}</>;

/** Which draft of ours this is. ICMR's form asks for a version and a date on each paper, so there's room for the clinic's own. */
export const VERSION = "Purna’s draft 1, December 2026";

/** What a clinic calls the language, for its own file. */
export const IN: Record<Lang, string> = { en: "", hi: " in Hindi", gu: " in Gujarati" };
/** One page. `name` is what the paper is called in English: a translation says that too, so whoever files it knows what it is. */
export function Page({ w = EN, name, own = name, at, of, className = "", children }: { /** The language it's in. */ w?: Papers; name: string; /** Its name in that language. */ own?: string; at?: number; of?: number; className?: string; children: ReactNode }) {
  const page = of ? `, ${w.small.page.replace("{n}", String(at)).replace("{of}", String(of))}` : "";
  return (
    <section className={`page ${className}`}>
      <header className="top">{w.lang === "en" ? <span className="draft">{DRAFT}</span> : <span className="draft">{w.unchecked}<span lang="en">{UNCHECKED}</span></span>}<Logo /></header>
      <div className="body">{children}</div>
      <footer className="foot"><span>{own}{page}{w.lang === "hi" ? "।" : "."} {w.lang === "en" ? `${VERSION}. ${SITE.replace("https://", "")}/pilot` : <span lang="en">{name}{IN[w.lang]}. {VERSION}</span>}</span><span className="fill">{w.small.version} <Blank w="12mm" /> {w.small.date} <Blank w="20mm" /></span></footer>
    </section>
  );
}

export interface Paper { file: string; title: string; css: string; body: ReactNode; lang?: Lang }
/** A whole paper as one HTML file. */
export const html = ({ lang = "en", ...p }: Paper) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${p.title}</title><style>${CSS}${p.css}${letters(lang)}</style></head><body>${renderToStaticMarkup(<>{p.body}</>)}</body></html>`;
