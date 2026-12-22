// How a round felt: one question with three big answers, before any result. Dizzy says what to do first.
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { PlayText } from "@/lib/play-text";
import type { Comfort } from "../../../../../../Assets/Scripts/Core/PurnaTypes";
import { Face } from "./face";
import { Over } from "./over";

export function Feel({ t, comfort, onFelt, onSee }: { t: PlayText; comfort: Comfort | null; onFelt: (c: Comfort) => void; onSee: () => void }) {
  if (comfort === "dizzy") {
    return (
      <Over>
        <Alert id="dizzy-advice" variant="danger" className="max-w-[40rem] p-6 text-left text-[19px]">{t.dizzyB}</Alert>
        <Button id="play-see" size="lg" variant="night" onClick={onSee}>{t.see}</Button>
      </Over>
    );
  }
  return (
    <Over id="comfort-card">
      <h2 id="feel-h" tabIndex={-1} className="display m-0 text-[clamp(32px,4.6vw,50px)] leading-tight text-balance outline-none">{t.feelH}</h2>
      <div role="group" aria-labelledby="feel-h" className="mt-3 flex w-full max-w-[44rem] flex-col gap-3 sm:flex-row">
        {(["fine", "tired", "dizzy"] as Comfort[]).map((c) => (
          <Button key={c} id={`comfort-${c}`} variant="night" className="h-auto min-h-[84px] flex-1 gap-4 rounded-2xl bg-black/45 px-5 text-[22px] whitespace-normal sm:min-h-[150px] sm:flex-col sm:gap-3 [&_svg]:size-11 sm:[&_svg]:size-14" onClick={() => onFelt(c)}>
            <Face feel={c} />{t[c]}
          </Button>
        ))}
      </div>
    </Over>
  );
}
