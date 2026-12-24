// How a round felt: one question with three big answers. Dizzy says what to do first. It stands right under Tired, so a slip of the
// finger can be taken back.
//
// After the first round it's asked before any result. From then on (lib/in-a-row) this is all there is between two tables: the round's
// flower and its sentence, the question, and "Fine" goes on to the next one. The three answers look alike, so that none of them is the one
// to press, not even the one a mouse happens to rest on: whether somebody is tired or dizzy is what decides if there's a next round at all.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { PlayText } from "@/lib/play-text";
import { TWICE_MS } from "@/lib/twice";
import { cn } from "@/lib/utils";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { Face } from "./face";
import { Over } from "./over";

export function Feel({ t, comfort, onFelt, onSee, onSlip, over, next, onEnough }: {
  t: PlayText; comfort: Comfort | null; onFelt: (c: Comfort) => void; onSee: () => void; /** That wasn't the answer they meant. */ onSlip: () => void;
  /** What the round came to, over the question. */
  over?: ReactNode;
  /** What "Fine" leads to, when that's another round, and the way to stop instead, which needs no reason. */
  next?: string; onEnough?: () => void;
}) {
  const was = useRef(comfort), [steady, setSteady] = useState(false);
  useEffect(() => { const id = window.setTimeout(() => setSteady(true), TWICE_MS); return () => clearTimeout(id); }, []);
  useEffect(() => { if (was.current && !comfort) document.getElementById("feel-h")?.focus({ preventScroll: true }); was.current = comfort; }, [comfort]);
  if (comfort === "dizzy") {
    return (
      <Over>
        <Alert id="dizzy-advice" variant="danger" className="max-w-[40rem] p-6 text-left text-[19px]">{t.dizzyB}</Alert>
        <Button id="play-see" size="lg" variant="night" onClick={onSee}>{t.see}</Button>
        <Button id="feel-slip" size="lg" variant="ghost" className="mt-2 text-night-muted" onClick={onSlip}>{t.slip}</Button>
      </Over>
    );
  }
  return (
    <Over id="comfort-card" tight={!!over}>
      {/* On a phone held sideways what they found stands beside the question, not over it, so that nothing has to be looked for further down. */}
      <div className={cn("flex w-full flex-col items-center gap-4", !steady && "pointer-events-none", over && "gap-3.5 sideways:flex-row sideways:justify-center sideways:gap-9")}>
        {over && <div className="flex flex-col items-center gap-3 sideways:max-w-[17rem]">{over}</div>}
        <div className={cn("flex w-full max-w-[44rem] flex-col items-center gap-4", over && "gap-3 sideways:max-w-[30rem]")}>
          <h2 id="feel-h" tabIndex={-1} className={cn("display m-0 leading-tight text-balance outline-none", over ? "text-[clamp(26px,3vw,38px)]" : "text-[clamp(36px,5vw,60px)]")}>{t.feelH}</h2>
          <div role="group" aria-labelledby="feel-h" className={cn("flex w-full flex-col sm:flex-row", over ? "gap-2.5" : "mt-3 gap-3")}>
            {(["fine", "tired", "dizzy"] as Comfort[]).map((c) => (
              <Button key={c} id={`comfort-${c}`} variant="night" className={cn("h-auto flex-1 gap-4 rounded-3xl bg-[rgb(59_31_88/0.75)] px-5 text-[24px] whitespace-normal hover:border-marigold hover:bg-[rgb(59_31_88/0.95)] sm:flex-col",
                over ? "min-h-[66px] sm:min-h-[132px] sm:gap-2 [&_svg]:size-10 sm:[&_svg]:size-12 sideways:min-h-[112px] sideways:px-3 sideways:text-[20px]" : "min-h-[88px] sm:min-h-[190px] sm:gap-4 [&_svg]:size-12 sm:[&_svg]:size-[72px]")} onClick={() => onFelt(c)}>
                <Face feel={c} />
                {next && c === "fine" ? <span className="flex flex-col leading-tight max-sm:items-start">{t[c]}<span id="fine-next" className="text-[17px] font-normal">{next}</span></span> : t[c]}
              </Button>
            ))}
          </div>
          {onEnough && <Button id="feel-enough" size="lg" variant="ghost" className="text-night-muted" onClick={onEnough}>{t.enough}</Button>}
        </div>
      </div>
    </Over>
  );
}
