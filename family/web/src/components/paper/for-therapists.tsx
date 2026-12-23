// What a therapist will want to know about a sheet: the rules it's dealt by, drawn on the sheet that's lying on the page above,
// what's on each step, what it can't tell, and how to get the same sheet again.
import { useState } from "react";
import { H2 } from "@/components/site/parts";
import { Button } from "@/components/ui/button";
import { REPO, SITE } from "@/lib/facts";
import type { Desk } from "./choice";
import { CLEAR, count, deal, FIELD, nameOf, readName, STEPS, type SheetId } from "./deal";
import { Thing } from "./sheet";

const mm = (cm: number) => `${Math.round(cm * 10)}\u00a0mm`;
const LEFT = "#ffb11a", RIGHT = "#5b2f8f";

/** The sheet above, with its rules showing: whole ones on a disc in the colour of the side they stand on, broken ones with a dot
 *  where the piece is missing, in the colour of that side. */
function Rules({ s }: { s: SheetId }) {
  const items = deal(s.step, s.number), size = STEPS[s.step - 1].size, r = size / 2, W = FIELD.width, D = FIELD.depth, n = STEPS[s.step - 1].each / 2;
  return (
    <figure className="m-0">
      <svg viewBox={`${-W / 2 - 0.5} ${-D / 2 - 0.5} ${W + 1} ${D + 1}`} role="img" className="block h-auto w-full rounded-2xl bg-white md:rounded-3xl"
        aria-label={`Sheet ${nameOf(s)} with its rules showing. On each side: ${n} whole ones, and ${n} broken ones, ${count(items, "L", "chipped", "L")} with the piece missing on the left and ${count(items, "L", "chipped", "R")} on the right.`}>
        <path d={`M0 ${-D / 2}V${D / 2}`} stroke="#2a1140" strokeWidth=".06" strokeDasharray=".3 .3" />
        {items.map((it) => (
          <g key={it.id} transform={`translate(${it.x.toFixed(3)} ${it.u.toFixed(3)})`}>
            {it.kind === "whole" && <circle r={r + 0.14} fill={it.side === "L" ? LEFT : RIGHT} />}
            <g style={{ "--line": it.kind === "whole" && it.side === "R" ? "#fff" : "#2a1140" } as React.CSSProperties}><Thing thing={s.thing} chip={it.chip} size={size} /></g>
            {it.chip && <circle cx={(it.chip === "L" ? -1 : 1) * r * 0.66} r={r * 0.2} fill={it.chip === "L" ? LEFT : RIGHT} stroke="#2a1140" strokeWidth=".05" />}
          </g>
        ))}
      </svg>
      <figcaption className="mt-4 max-w-[60ch] text-[18px] text-muted-foreground">Sheet {nameOf(s)}, the one above, with its rules showing. A disc is a whole one, a dot is a missing piece. Marigold means left and violet means right.</figcaption>
    </figure>
  );
}

const ROWS: [what: string, say: (step: (typeof STEPS)[number]) => string][] = [
  ["Whole ones on each side", (s) => String(s.each / 2)], ["Broken ones on each side", (s) => String(s.each / 2)], ["Of those, gap on the left", (s) => String(s.each / 4)], ["Of those, gap on the right", (s) => String(s.each / 4)],
  ["Size of each one", (s) => mm(s.size)], ["From middle to middle, at least", (s) => mm(s.apart)],
];

const ROW = "grid grid-cols-3 gap-x-4 gap-y-1 py-3.5 sm:grid-cols-[1.9fr_1fr_1fr_1.15fr]";

/** The number at the foot of a sheet opens it again. */
function Again({ d }: { d: Desk }) {
  const [text, setText] = useState(""), [wrong, setWrong] = useState(false);
  return (
    <form className="mt-5" noValidate onSubmit={(e) => {
      e.preventDefault();
      const s = readName(text);
      setWrong(!s);
      if (s) { d.open(s); document.getElementById("page-h")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); }
    }}>
      <label htmlFor="sheet-number" className="block text-[18px] font-semibold">The number at its foot</label>
      <div className="mt-2 flex flex-wrap gap-3">
        <input id="sheet-number" value={text} onChange={(e) => { setText(e.target.value); setWrong(false); }} placeholder={nameOf(d.sheets[0])} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={wrong || undefined} aria-describedby={wrong ? "sheet-wrong" : undefined} className="h-[52px] w-[172px] rounded-full border-2 border-input bg-card px-5 text-[19px] text-foreground placeholder:text-muted-foreground" />
        <Button size="lg" variant="outline">Open that sheet</Button>
      </div>
      {wrong && <p id="sheet-wrong" role="alert" className="m-0 mt-3 text-[17px] font-semibold text-danger">That isn’t a sheet’s number. It looks like D2-4827.</p>}
    </form>
  );
}

export function ForTherapists({ d }: { d: Desk }) {
  return (
    <>
      <H2 id="therapists-h">For therapists: what’s on a sheet</H2>
      <div className="mt-10 grid items-start gap-x-16 gap-y-12 lg:grid-cols-[1.35fr_1fr]">
        <Rules s={d.sheets[d.at]} />
        <div className="flex max-w-[52ch] flex-col gap-5 text-[19px]">
          <p className="m-0"><b className="font-semibold">Fair to both sides.</b> As many whole ones on the left as on the right, and as many gaps. They’re spread as evenly as chance allows, none closer than {mm(CLEAR)} to the middle line, so each one plainly belongs to a side. A round on the screen is dealt by <a href={`${REPO}/blob/main/Assets/Scripts/Core/Layout.ts`}>the same code</a>.</p>
          <p className="m-0"><b className="font-semibold">Two ways of missing a side.</b> Whole ones left unringed on one half of the page are one. Broken ones ringed as whole, always with the piece missing on the same side, are another: missing one side of each thing. The <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3358702">Ota test</a> and the <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3486857">Apples Test</a> tell them apart the same way.</p>
          <p className="m-0"><b className="font-semibold">No norms.</b> Nobody has measured what people without neglect score on these, or how much a score moves from one day to the next. Don’t read a cut-off into them, and don’t set them beside the Bells or the Apples Test. If you test with a sheet of this kind, keep it apart from the practice: people learn what they repeat.</p>
        </div>
      </div>
      <div className="mt-16 grid gap-x-16 gap-y-14 lg:grid-cols-[1.35fr_1fr]">
        <div>
          {/* On a phone each row's name stands over its three numbers. The roles are written out, because a table that's laid out as something else stops being one for a screen reader. */}
          <div role="table" aria-label="What’s on a sheet, at each of the three steps" className="text-[18px]">
            <div role="row" className={ROW}><span role="columnheader" className="max-sm:sr-only"><span className="sr-only">What</span></span>{STEPS.map((s) => <span key={s.name} role="columnheader" className="display self-end text-[19px] leading-[1.1] md:text-[20px]">{s.name}</span>)}</div>
            {ROWS.map(([what, say]) => <div key={what} role="row" className={`${ROW} border-t-2 border-border last:border-b-2`}><span role="rowheader" className="leading-snug max-sm:col-span-3 max-sm:text-muted-foreground">{what}</span>{STEPS.map((s) => <span key={s.name} role="cell" className="font-semibold">{say(s)}</span>)}</div>)}
          </div>
        </div>
        <div>
          <h3 className="display m-0 text-[27px]">The same sheet again</h3>
          <p className="m-0 mt-3 max-w-[44ch] text-[19px] text-muted-foreground">For a second copy, or to show a colleague. It opens from the address too: {SITE.replace("https://", "")}/paper<wbr /><span className="whitespace-nowrap">#{nameOf(d.sheets[0])}</span></p>
          <Again d={d} />
        </div>
      </div>
    </>
  );
}
