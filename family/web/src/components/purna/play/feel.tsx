// How a round felt: one question with three big answers, before any result. Dizzy says what to do first. It stands right under
// Tired, so a slip of the finger can be taken back.
import { useEffect, useRef } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { PlayText } from "@/lib/play-text";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { Face } from "./face";
import { Over } from "./over";

export function Feel({ t, comfort, onFelt, onSee, onSlip }: { t: PlayText; comfort: Comfort | null; onFelt: (c: Comfort) => void; onSee: () => void; /** That wasn't the answer they meant. */ onSlip: () => void }) {
  const was = useRef(comfort);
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
    <Over id="comfort-card">
      <h2 id="feel-h" tabIndex={-1} className="display m-0 text-[clamp(36px,5vw,60px)] leading-tight text-balance outline-none">{t.feelH}</h2>
      <div role="group" aria-labelledby="feel-h" className="mt-3 flex w-full max-w-[44rem] flex-col gap-3 sm:flex-row">
        {(["fine", "tired", "dizzy"] as Comfort[]).map((c) => (
          <Button key={c} id={`comfort-${c}`} variant="night" className="h-auto min-h-[88px] flex-1 gap-4 rounded-3xl bg-[rgb(59_31_88/0.75)] px-5 text-[24px] whitespace-normal hover:border-marigold hover:bg-marigold hover:text-[#2a1140] sm:min-h-[190px] sm:flex-col sm:gap-4 [&_svg]:size-12 sm:[&_svg]:size-[72px]" onClick={() => onFelt(c)}>
            <Face feel={c} />{t[c]}
          </Button>
        ))}
      </div>
    </Over>
  );
}
