// A sheet of paper, drawn in millimetres: one line that says what to do, the things, and at the foot a little room for whoever
// sits beside them to write. The same drawing is on the screen and in the printer. Black ink on white, and the bright line
// down the side they miss has a dark edge, so it's still a line when a printer has only grey.
import { memo } from "react";
import { qrPath } from "@/components/family/qr";
import { SITE } from "@/lib/facts";
import type { Lang } from "@/lib/lang";
import { THEMES, type Item, type Side, type Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import { count, deal, FIELD, nameOf, STEPS, type SheetId } from "./deal";
import { LINE, pathOf, THINGS, type Drawn } from "./things";

export type Paper = "a4" | "letter";
export const PAPERS: Record<Paper, { name: string; w: number; h: number; css: string }> = { a4: { name: "A4", w: 297, h: 210, css: "A4 landscape" }, letter: { name: "Letter", w: 279.4, h: 215.9, css: "letter landscape" } };

/** What each thing is called. */
export const WORDS: Record<Theme, { many: string; whole: string; broken: string }> = {
  flowers: { many: "Daisies", whole: "whole daisies", broken: "daisies with petals missing" }, cups: { many: "Cups", whole: "whole cups", broken: "broken cups" }, apples: { many: "Apples", whole: "whole apples", broken: "bitten apples" },
  biscuits: { many: "Biscuits", whole: "whole biscuits", broken: "bitten biscuits" }, lamps: { many: "Clay lamps", whole: "whole clay lamps", broken: "broken clay lamps" },
};
/** The line at the top, for the person with the pencil: in the language this device reads Purna in. */
export const TOP: Record<Lang, Record<Theme, [find: string, leave: string]>> = {
  en: { flowers: ["Circle every whole flower.", "Leave the broken ones."], cups: ["Circle every whole cup.", "Leave the broken ones."], apples: ["Circle every whole apple.", "Leave the bitten ones."], biscuits: ["Circle every whole biscuit.", "Leave the bitten ones."], lamps: ["Circle every whole lamp.", "Leave the broken ones."] },
  es: { flowers: ["Rodea todas las margaritas enteras.", "Deja las rotas."], cups: ["Rodea todas las tazas enteras.", "Deja las rotas."], apples: ["Rodea todas las manzanas enteras.", "Deja las mordidas."], biscuits: ["Rodea todas las galletas enteras.", "Deja las mordidas."], lamps: ["Rodea todas las lámparas enteras.", "Deja las rotas."] },
  fr: { flowers: ["Entourez toutes les fleurs entières.", "Laissez les abîmées."], cups: ["Entourez toutes les tasses entières.", "Laissez les cassées."], apples: ["Entourez toutes les pommes entières.", "Laissez les croquées."], biscuits: ["Entourez toutes les galettes entières.", "Laissez les croquées."], lamps: ["Entourez toutes les lampes entières.", "Laissez les cassées."] },
  pt: { flowers: ["Circule todas as margaridas inteiras.", "Deixe as quebradas."], cups: ["Circule todas as xícaras inteiras.", "Deixe as quebradas."], apples: ["Circule todas as maçãs inteiras.", "Deixe as mordidas."], biscuits: ["Circule todas as bolachas inteiras.", "Deixe as mordidas."], lamps: ["Circule todas as lamparinas inteiras.", "Deixe as quebradas."] },
  hi: { flowers: ["हर साबुत फूल पर गोला बनाइए।", "टूटे हुए छोड़ दीजिए।"], cups: ["हर साबुत कप पर गोला बनाइए।", "टूटे हुए छोड़ दीजिए।"], apples: ["हर साबुत सेब पर गोला बनाइए।", "खाए हुए छोड़ दीजिए।"], biscuits: ["हर साबुत बिस्कुट पर गोला बनाइए।", "खाए हुए छोड़ दीजिए।"], lamps: ["हर साबुत दीये पर गोला बनाइए।", "टूटे हुए छोड़ दीजिए।"] },
  gu: { flowers: ["દરેક આખા ફૂલ ફરતે ગોળ કરો.", "તૂટેલાં રહેવા દો."], cups: ["દરેક આખા કપ ફરતે ગોળ કરો.", "તૂટેલા રહેવા દો."], apples: ["દરેક આખા સફરજન ફરતે ગોળ કરો.", "ખાધેલાં રહેવા દો."], biscuits: ["દરેક આખા બિસ્કિટ ફરતે ગોળ કરો.", "ખાધેલાં રહેવા દો."], lamps: ["દરેક આખા દીવા ફરતે ગોળ કરો.", "તૂટેલા રહેવા દો."] },
};
export const ORDER: Theme[] = ["flowers", "cups", "apples", "biscuits", "lamps"];

const Shape = ({ d }: { d: Drawn }) => <><path d={pathOf([...d.lines, ...d.marks])} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--line, #000)", strokeWidth: `var(--ink, ${LINE})` }} />{d.dots.map((o, i) => <circle key={i} cx={Math.round(o.at[0] * 10) / 10} cy={Math.round(o.at[1] * 10) / 10} r={o.r} style={{ fill: "var(--line, #000)" }} />)}</>;
/** Every drawing, once, for everything on the page to use. It has to stand in the page before anything that uses it. */
export const Ink = memo(({ only = THEMES }: { only?: Theme[] }) => (
  <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
    <defs>{only.flatMap((t) => (["whole", "broken"] as const).map((k) => <g key={t + k} id={`ink-${t}-${k}`}><Shape d={THINGS[t][k]} /></g>))}</defs>
  </svg>
));
Ink.displayName = "Ink";
export function Thing({ thing, chip = null, size }: { thing: Theme; chip?: Side | null; size: number }) {
  const k = size / 100;
  return <use href={`#ink-${thing}-${chip ? "broken" : "whole"}`} transform={`scale(${chip === "R" ? -k : k} ${k})`} />;
}

/** From the middle outwards, one on the left, one on the right: the order they're dealt in. */
export function inTurn(items: Item[]): Item[] {
  const side = (s: Side) => items.filter((i) => i.side === s).sort((a, b) => Math.hypot(a.x, a.u) - Math.hypot(b.x, b.u));
  const L = side("L"), R = side("R");
  return L.flatMap((l, i) => [l, R[i]]);
}

const PLAY = `${SITE}/play`, HERE = `${SITE.replace("https://", "")}/paper`, code = qrPath(PLAY);
/** The line of the drawings, in hundredths of a thing: about 0.6 mm on every sheet, whatever the size. */
const THIN = [2.4, 2.7, 3.2];
const WIDE = FIELD.width * 10, DEEP = FIELD.depth * 10, DISPLAY = { fontFamily: "var(--font-display)" }, PLAIN = { fontFamily: "var(--font-sans)" };
/** A place to write on, `w` wide, with words before and after it. Drawn from its left end. */
const Blank = ({ x, y, w }: { x: number; y: number; w: number }) => <path d={`M${x} ${y + 1}h${w}`} stroke="#000" strokeWidth=".3" />;

export interface SheetProps { s: SheetId; paper: Paper; side: Side; line: boolean; lang?: Lang; dealt?: boolean; className?: string }
export const sheetLabel = ({ s, side, line, lang = "en" }: Pick<SheetProps, "s" | "side" | "line" | "lang">) => {
  const items = deal(s.step, s.number), w = WORDS[s.thing];
  return `Sheet ${nameOf(s)}. At the top it says: ${TOP[lang][s.thing].join(" ")} ${count(items, "L", "whole")} ${w.whole} and ${count(items, "L", "chipped")} ${w.broken} stand on the left half, and as many on the right.${line ? ` A bright line runs down the ${side === "L" ? "left" : "right"} edge.` : ""}`;
};

/** One sheet. `dealt`: the things come one by one, from the middle of the foot to their places. */
export const Sheet = memo(({ s, paper, side, line, lang = "en", dealt = false, className }: SheetProps) => {
  const { w, h } = PAPERS[paper], cx = w / 2, cy = h / 2 - 4, foot = h - 29, [find, leave] = TOP[lang][s.thing], size = STEPS[s.step - 1].size * 10, items = deal(s.step, s.number), each = count(items, "L", "whole"), L = cx - WIDE / 2, R = cx + WIDE / 2, of = each > 9 ? 10.8 : 8.8;
  const edge = cx + (side === "L" ? -1 : 1) * (WIDE / 2 + 7.75);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={sheetLabel({ s, side, line, lang })} className={className} style={{ display: "block", width: "100%", height: "auto", background: "#fff", color: "#000", fontVariantNumeric: "lining-nums" }}>
      <text x={cx} y={cy - DEEP / 2 - 6.6} textAnchor="middle" fontSize="8.8" letterSpacing={lang === "hi" || lang === "gu" ? undefined : "-.12"} lang={lang} style={DISPLAY}><tspan fontWeight="800">{find}</tspan><tspan fontWeight="500" dx="2.6">{leave}</tspan></text>
      {line && <rect x={edge - 2.25} y={cy - DEEP / 2} width="4.5" height={DEEP} rx="2.25" fill="#ffb11a" stroke="#000" strokeWidth=".35" />}
      <g transform={`translate(${cx} ${cy})`} data-things style={{ "--ink": THIN[s.step - 1] } as React.CSSProperties}>
        {(dealt ? inTurn(items) : items).map((it, i) => <g key={it.id} data-item={it.kind} data-chip={it.chip ?? undefined} transform={`translate(${+(it.x * 10).toFixed(2)} ${+(it.u * 10).toFixed(2)})`}><g className={dealt ? "dealt" : undefined} style={dealt ? ({ "--i": i, "--from-x": `${-it.x * 10}px`, "--from-y": `${DEEP / 2 + 26 - it.u * 10}px` } as React.CSSProperties) : undefined}><Thing thing={s.thing} chip={it.chip} size={size} /></g></g>)}
      </g>
      <g fontSize="4.1" style={PLAIN}>
        <text x={L} y={foot + 8.6}>Found on the left</text><Blank x={L + 32.5} y={foot + 8.6} w={12} /><text x={L + 46.5} y={foot + 8.6}>of {each}</text>
        <text x={cx - 42} y={foot + 8.6} textAnchor="end">Date</text><Blank x={cx - 40} y={foot + 8.6} w={29} />
        <text x={cx + 11} y={foot + 8.6}>Minutes</text><Blank x={cx + 28} y={foot + 8.6} w={22} />
        <text x={R - of - 16} y={foot + 8.6} textAnchor="end">Found on the right</text><Blank x={R - of - 14} y={foot + 8.6} w={12} /><text x={R} y={foot + 8.6} textAnchor="end">of {each}</text>
      </g>
      <g transform={`translate(${cx - 7} ${foot}) scale(${14 / code.size})`}><path d={code.d} shapeRendering="crispEdges" /></g>
      <text x={cx} y={h - 9.5} textAnchor="middle" fontSize="2.75" style={PLAIN}>Sheet {nameOf(s)}. This one again, or a new one: {HERE}. The square opens a round on a phone. Purna is a practice tool, not a medical device.</text>
    </svg>
  );
});
Sheet.displayName = "Sheet";

/** The key to a sheet: where the whole ones stand, each in a ring. `across`: how wide it's printed, in millimetres, so its lines
 *  are never too thin to print nor so thick that they cost ink. */
export function Key({ s, across }: { s: SheetId; across: number }) {
  const size = STEPS[s.step - 1].size * 10, items = deal(s.step, s.number), scale = across / (WIDE + 8), ring = size / 2 + 1.9, bold = 0.38 / scale, thin = 0.22 / scale;
  return (
    <svg viewBox={`${-WIDE / 2 - 4} ${-DEEP / 2 - 4} ${WIDE + 8} ${DEEP + 8}`} role="img" aria-label={`The key to sheet ${nameOf(s)}: ${count(items, "L", "whole")} whole ones ringed on the left, ${count(items, "R", "whole")} on the right.`} style={{ display: "block", width: "100%", height: "auto" }}>
      <rect x={-WIDE / 2 - 3.4} y={-DEEP / 2 - 3.4} width={WIDE + 6.8} height={DEEP + 6.8} rx="5" fill="none" stroke="#000" strokeWidth={thin} /><path d={`M0 ${-DEEP / 2 - 3.4}V${DEEP / 2 + 3.4}`} stroke="#000" strokeWidth={thin} strokeDasharray="4 4" />
      <g style={{ "--ink": scale > 0.4 ? LINE : 3.5 } as React.CSSProperties}>{items.map((it) => <g key={it.id} transform={`translate(${+(it.x * 10).toFixed(2)} ${+(it.u * 10).toFixed(2)})`}>{it.kind === "whole" && <circle r={ring} fill="none" stroke="#000" strokeWidth={bold} />}<Thing thing={s.thing} chip={it.chip} size={size} /></g>)}</g>
    </svg>
  );
}
