// The table the sheets are dealt on: the sheet as it will print, the two buttons, and the few choices there are.
import { useId, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/lang";
import { cn } from "@/lib/utils";
import type { Side } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import type { Desk } from "./choice";
import { nameOf, STEPS, type Step } from "./deal";
import { ORDER, PAPERS, Sheet, Thing, WORDS, type Paper } from "./sheet";

/** Paper lies in light that comes from the left, like everything on Purna's table. */
const LIES = "shadow-[12px_20px_40px_-14px_rgb(23_10_38/0.5)]";
/** Ten sheets of daisies, easy to hard, with their key: made by scripts/papers/on-paper.print.ts. */
export const READY = "/print/purna-on-paper.pdf";
const COUNT: Record<number, string> = { 1: "One sheet", 5: "Five sheets, all different", 10: "Ten sheets, all different" };

export function Pile({ d, lang }: { d: Desk; lang: Lang }) {
  const { c, sheets, at, leaving, turn, live } = d, { w, h } = PAPERS[c.paper], under = Math.min(sheets.length - 1, 4);
  return (
    <div className={cn("relative [--off:3px] md:[--off:5px]", !live && "waits")}>
      <div className="relative" style={{ aspectRatio: `${w} / ${h}`, "--wait": leaving ? "240ms" : "0ms", "--each": sheets[at].step === 3 ? "14ms" : "21ms" } as CSSProperties}>
        {Array.from({ length: under }, (_, i) => under - i).map((k) => <span key={k} aria-hidden="true" className={cn("absolute inset-0 rounded-[3px] bg-white ring-1 ring-[#2a1140]/12", k === under && LIES)} style={{ translate: `calc(${k} * var(--off)) calc(${k} * var(--off))` }} />)}
        <div key={turn} className={cn("absolute inset-0 overflow-hidden rounded-[3px]", LIES)}><Sheet s={sheets[at]} paper={c.paper} side={c.side} line={c.line} lang={lang} dealt={live} /></div>
        {leaving && <div key={`gone ${turn}`} aria-hidden="true" onAnimationEnd={d.left} className={cn("leaves pointer-events-none absolute inset-0 overflow-hidden rounded-[3px]", LIES)}><Sheet s={leaving.s} paper={leaving.c.paper} side={leaving.c.side} line={leaving.c.line} lang={lang} /></div>}
      </div>
      {sheets.length > 1 && <p className="m-0 mt-8 flex flex-wrap items-center justify-end gap-x-5 text-[18px]"><span>Sheet {at + 1} of {sheets.length}</span><button type="button" onClick={d.next} className="inline-flex min-h-12 cursor-pointer items-center font-semibold underline decoration-2 underline-offset-4 hover:no-underline">See the next one</button></p>}
    </div>
  );
}

/** A question with a few answers, one of them chosen: native radio buttons underneath. */
function Ask<T extends string | number>({ ask, value, options, onPick, className, children }: { ask: string; value: T; options: readonly T[]; onPick: (v: T) => void; className?: string; children: (v: T, on: boolean) => ReactNode }) {
  const name = useId();
  return (
    <fieldset className={cn("m-0 min-w-0 border-0 p-0", className)}>
      <legend className="mb-3 p-0 text-[18px] font-semibold">{ask}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((v) => (
          <label key={v} className="relative cursor-pointer">
            <input type="radio" name={name} value={v} checked={v === value} onChange={() => onPick(v)} className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0" />
            <span className="block rounded-2xl peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-ring">{children(v, v === value)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
const pill = (on: boolean) => cn("flex min-h-[52px] flex-col justify-center rounded-2xl px-5 py-2 text-[18px] leading-tight transition-colors", on ? "bg-[#2a1140] font-semibold text-white" : "bg-white/55 text-[#2a1140] hover:bg-white/85");

export function Choices({ d }: { d: Desk }) {
  const { c, change } = d, away = c.side === "L" ? "left" : "right";
  return (
    <div className="grid gap-x-14 gap-y-9 md:grid-cols-2 lg:grid-cols-[1.32fr_1fr]">
      <Ask ask="What’s on it" value={c.s.thing} options={ORDER} onPick={(thing) => change({ thing })}>
        {(t, on) => <span className={cn("flex w-[98px] flex-col items-center gap-1.5 rounded-2xl px-1 pt-2.5 pb-2 text-[17px] leading-tight transition-colors", on ? "bg-white font-semibold ring-[3px] ring-[#2a1140]" : "bg-white/55 hover:bg-white/85")}><svg viewBox="-54 -54 108 108" aria-hidden="true" className="size-[58px]"><Thing thing={t} size={100} /></svg>{WORDS[t].many}</span>}
      </Ask>
      <Ask ask="The side they miss" value={c.side} options={["L", "R"] as Side[]} onPick={(side) => change({ side })}>{(s, on) => <span className={pill(on)}>{s === "L" ? "Left" : "Right"}</span>}</Ask>
      <Ask ask="How many, and how big" value={c.s.step} options={[1, 2, 3] as Step[]} onPick={(step) => change({ step })}>{(k, on) => <span className={pill(on)}>{STEPS[k - 1].name}<span className="sr-only">: </span><small className="text-[17px] font-normal">{STEPS[k - 1].each} to find</small></span>}</Ask>
      <div className="flex flex-wrap gap-x-12 gap-y-9">
        <Ask ask="Different sheets" value={c.many} options={[1, 5, 10] as const} onPick={(many) => change({ many })}>{(k, on) => <span className={pill(on)}>{k}</span>}</Ask>
        <Ask ask="Paper" value={c.paper} options={["a4", "letter"] as Paper[]} onPick={(paper) => change({ paper })}>{(p, on) => <span className={pill(on)}>{PAPERS[p].name}</span>}</Ask>
      </div>
      <label className="flex min-h-12 w-fit cursor-pointer items-center gap-4 text-[18px] md:col-span-2"><input type="checkbox" role="switch" checked={c.line} onChange={(e) => change({ line: e.target.checked })} className="switch [--flame:#2a1140] checked:before:!bg-white" /><span><b className="font-semibold">A bright line down the {away},</b> to show {away === "left" ? "where the page starts" : "how far the page goes"}</span></label>
    </div>
  );
}

export function Buttons({ d }: { d: Desk }) {
  const { c, sheets, at } = d;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="xl" onClick={d.print} className="sm:min-w-[168px]">Print</Button>
        <Button size="xl" variant="outline" onClick={d.deal} className="max-sm:px-7">{c.many > 1 ? `Another ${c.many === 5 ? "five" : "ten"}` : "Another one"}</Button>
      </div>
      <p className="m-0 mt-5 max-w-[40ch] text-[18px] text-pretty">{COUNT[c.many]}, and a page for you with the key. If your printer asks, choose landscape.</p>
      <p className="m-0 mt-2.5 max-w-[40ch] text-[18px] text-pretty">No printer? Take <a href={READY} download>ten ready sheets</a> (PDF) to a print shop.</p>
      <p role="status" className="sr-only">{d.live ? `Sheet ${nameOf(sheets[at])}, ${at + 1} of ${sheets.length}. ${STEPS[c.s.step - 1].each} ${WORDS[c.s.thing].whole} to find.` : ""}</p>
    </div>
  );
}
