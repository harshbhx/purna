// Hearing a round instead of reading it: a button that reads the first screen out, and the switch for the words of a round.
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PlayText } from "@/lib/play-text";
import { cn } from "@/lib/utils";

export function HearIt({ t, talking, onHear, className = "mt-5" }: { t: PlayText; talking: boolean; onHear: () => void; className?: string }) {
  return (
    <Button id="play-hear" variant="night" className={cn("bg-[rgb(23_10_38/0.55)]", className)} onClick={onHear}>
      {talking ? <span className="talking" aria-hidden="true"><i /><i /><i /></span> : <Volume2 />}
      {talking ? t.hush : t.hear}
    </Button>
  );
}

export function AloudSwitch({ t, on, onSet }: { t: PlayText; on: boolean; onSet: (on: boolean) => void }) {
  return (
    <label className="mt-5 flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[18px] font-semibold">
      <Volume2 className="size-6 shrink-0" aria-hidden="true" />
      {t.aloud}
      <input id="aloud-on" type="checkbox" role="switch" className="switch ml-1" checked={on} onChange={(e) => onSet(e.target.checked)} />
    </label>
  );
}
