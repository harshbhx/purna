// What would make a bigger study worth doing: four things, agreed before anyone joins, each drawn as the line it has to cross.
import { H2, Lede, Panel } from "@/components/site/parts";
import { PAPER } from "./on-paper";
import { People, Src } from "./parts";
import { BIGGER, couldStillBe, N } from "./plan";

/** The scale families score ease of use on, with the mark it has to reach. */
const Ease = () => (
  <svg viewBox="0 0 330 80" role="img" aria-label={`A line from 0 to 100, with a mark at ${N.ease}`} className="block h-auto w-full overflow-visible">
    <path d="M6 58H324" stroke="var(--muted-foreground)" strokeWidth="6" strokeLinecap="round" /><path d={`M${6 + 3.18 * N.ease} 58H324`} stroke="var(--marigold)" strokeWidth="12" strokeLinecap="round" />
    <circle cx={6 + 3.18 * N.ease} cy="58" r="13" fill="var(--marigold)" />
    <text x={6 + 3.18 * N.ease} y="32" textAnchor="middle" fill="var(--foreground)" style={{ font: "800 34px var(--font-display)" }}>{N.ease}</text>
  </svg>
);
const DRAWN = {
  finish: <People each={8} kind={Array.from({ length: N.start }, (_, i) => (i < N.finish ? "full" : "line"))} label={`${N.finish} of ${N.start} people`} />,
  harm: <People each={8} kind={Array.from({ length: N.start }, (_, i) => (i < N.unwell - 1 ? "right" : "line"))} label={`At most ${N.unwell - 1} of ${N.start} people`} />,
  ease: <Ease />,
  again: <p aria-hidden="true" className="display m-0 text-[76px] leading-[.9] text-marigold print:text-[#5b2f8f]">Yes</p>,
};

export function Bigger() {
  const chance = Math.round(couldStillBe(N.start) * 100);
  return (
    <Panel on="night" id="bigger" labelledBy="bigger-h" className={PAPER}>
      <H2 id="bigger-h">What would make a bigger study worth it</H2>
      <Lede className="mt-6">Four things, agreed before anyone joins. The lead doctor sets the numbers. If one of them is missing, we change Purna or stop, and publish that too.</Lede>
      <ol className="m-0 mt-14 grid list-none gap-x-14 gap-y-14 p-0 md:grid-cols-2">
        {BIGGER.map((b) => (
          <li key={b.id} className="grid content-start gap-y-5 border-t-2 border-border pt-8">
            <div className="flex min-h-[92px] max-w-[330px] items-end [&>*]:w-full">{DRAWN[b.id]}</div>
            <div><h3 className="display m-0 text-[clamp(28px,2.9vw,38px)] leading-[1.06] text-balance">{b.t}</h3><p className="m-0 mt-2.5 max-w-[44ch] text-[19px] text-night-muted">{b.b}{b.id === "ease" && <> <Src id="sus" /></>}</p></div>
          </li>
        ))}
      </ol>
      <div className="mt-16 grid gap-x-14 gap-y-8 border-t-2 border-border pt-10 md:grid-cols-2">
        <p className="m-0 max-w-[52ch] text-[19px]"><b className="font-semibold">Better test scores wouldn’t count.</b> <span className="text-night-muted">With {N.start} people and nobody to compare them with, they could be chance, or healing that happens anyway.</span></p>
        <p className="m-0 max-w-[52ch] text-[19px]"><b className="font-semibold">And {N.start} people without harm wouldn’t prove it’s safe.</b> <span className="text-night-muted">If nothing serious happens to any of them, the true chance of it could still be as high as {chance} in 100. That’s the upper 95% limit, and the idea behind it is explained by <Src id="zero" />.</span></p>
      </div>
    </Panel>
  );
}
