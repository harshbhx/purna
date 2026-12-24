// The quickest way to understand neglect: a test doctors use. Mark the middle of a line; then see where someone who
// misses the left side often marks it. The second mark is an example, and it varies from person to person
// (reliability of bisection tasks: https://pmc.ncbi.nlm.nih.gov/articles/PMC7718110).
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "@/components/ui/button";

const n = {
  ask: "Tap the middle of the line.", hint: "On a keyboard: the arrow keys move, Enter marks.", lineLabel: "A line. Mark its middle.",
  exact: "That’s the middle.", off: (p: number, side: "left" | "right") => `You’re ${p}% ${side} of the middle.`,
  them: "Someone who misses the left side often marks it here, and feels sure it’s the middle.", again: "Try again",
};

/** Where the example mark sits, as a share of the line from its left end. */
export const EXAMPLE_AT = 0.64;
/** How far a mark is from the true middle, as a whole percentage of half the line, and to which side. */
export function offBy(at: number): { pct: number; side: "left" | "right" } {
  const d = (at - 0.5) * 2;
  return { pct: Math.round(Math.abs(d) * 100), side: d < 0 ? "left" : "right" };
}

export function LineTest() {
  const [at, setAt] = useState<number | null>(null);
  const [ghost, setGhost] = useState(0.2);
  const [focus, setFocus] = useState(false);
  const place = (ev: PointerEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
  };
  const onKey = (ev: KeyboardEvent<HTMLDivElement>) => {
    if (at !== null) return;
    const step = ev.shiftKey ? 0.005 : 0.02;
    if (ev.key === "ArrowLeft") setGhost((g) => Math.max(0, g - step));
    else if (ev.key === "ArrowRight") setGhost((g) => Math.min(1, g + step));
    else if (ev.key === "Enter" || ev.key === " ") setAt(ghost);
    else return;
    ev.preventDefault();
  };
  const off = at === null ? null : offBy(at);
  return (
    <div id="line-test" className="flex h-full flex-col">
      <p className="display m-0 text-[clamp(28px,3vw,40px)]">{n.ask}</p>
      <div
        role="slider" tabIndex={0} aria-label={n.lineLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((at ?? ghost) * 100)} aria-describedby="line-hint" aria-disabled={at !== null || undefined}
        className="relative mt-4 min-h-28 flex-1 cursor-crosshair touch-manipulation rounded-lg select-none"
        onPointerDown={(ev) => { if (at === null) setAt(place(ev)); }}
        onKeyDown={onKey} onFocus={(ev) => setFocus(ev.currentTarget.matches(":focus-visible"))} onBlur={() => setFocus(false)}
      >
        <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 rounded-full bg-foreground" />
        {at === null && focus && <span aria-hidden="true" className="absolute top-1/2 h-9 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground" style={{ left: `${ghost * 100}%` }} />}
        {at !== null && (
          <>
            <span aria-hidden="true" className="absolute top-1/2 h-11 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground" style={{ left: `${at * 100}%` }} />
            <span aria-hidden="true" className="line-them absolute top-1/2 h-20 w-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-marigold" style={{ left: `${EXAMPLE_AT * 100}%` }} />
          </>
        )}
      </div>
      <div aria-live="polite" className="min-h-[8.5rem] sm:min-h-[6.75rem]">
        {off === null ? <p id="line-hint" className="m-0 text-[17px] text-muted-foreground">{n.hint}</p> : (
          <>
            <p className="m-0 text-[19px]">{off.pct <= 1 ? n.exact : n.off(off.pct, off.side)}</p>
            <p className="m-0 mt-1.5 text-[19px]"><span aria-hidden="true" className="mr-2 inline-block h-5 w-[7px] translate-y-0.5 rounded-full bg-marigold" /><b className="font-semibold">{n.them}</b></p>
            <Button type="button" variant="link" className="mt-2 !h-10 text-[18px]" onClick={() => { setAt(null); setGhost(0.2); }}>{n.again}</Button>
          </>
        )}
      </div>
    </div>
  );
}
