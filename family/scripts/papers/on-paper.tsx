// Ten sheets of daisies, easy to hard, with their key: the PDF for anyone who can only press "download" (web/public/print/
// purna-on-paper.pdf). It's the page's own sheets (components/paper) as one document; on-paper.print.ts turns it into the PDF.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { CSSProperties } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SheetId, Step } from "@/components/paper/deal";
import { LastPage } from "@/components/paper/last-page";
import { Ink, PAPERS, Sheet } from "@/components/paper/sheet";

export const TEN: SheetId[] = ([1, 1, 1, 2, 2, 2, 2, 3, 3, 3] as Step[]).map((step, i) => ({ thing: "flowers", step, number: 2001 + i }));
export const TITLE = "Visual scanning worksheets for spatial neglect: ten sheets, easy to hard, with the key";

const font = (family: string, pkg: string, file: string, weight: string, more = "") => `@font-face{font-family:"${family}";font-weight:${weight};${more}src:url("node_modules/${pkg}/files/${file}") format("woff2")}`;
const CSS = `
${font("Gabarito", "@fontsource-variable/gabarito", "gabarito-latin-wght-normal.woff2", "400 900")}
${font("Atkinson", "@fontsource-variable/atkinson-hyperlegible-next", "atkinson-hyperlegible-next-latin-wght-normal.woff2", "200 800")}
${font("Digits", "@fontsource-variable/gabarito", "gabarito-latin-wght-normal.woff2", "400 900", "size-adjust:98%;unicode-range:U+0030-0039;")}
@page{size:A4 landscape;margin:0}
:root{--font-display:Gabarito;--font-sans:Digits,Atkinson}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}
`;
/** `base`: where node_modules is, for the fonts. Leave it out for the fingerprint. */
export const onPaper = (base = "") => {
  const size = { "--w": PAPERS.a4.w, "--h": PAPERS.a4.h } as CSSProperties;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">${base && `<base href="${base}">`}<title>${TITLE}</title><style>${CSS}${readFileSync(resolve(process.cwd(), "web/src/components/paper/paper.css"), "utf8")}</style></head><body>${renderToStaticMarkup(
    <><Ink only={["flowers"]} /><div className="paper-job">{TEN.map((s) => <div key={s.number} style={size}><Sheet s={s} paper="a4" side="L" line /></div>)}<LastPage sheets={TEN} paper="a4" /></div></>,
  )}</body></html>`;
};
