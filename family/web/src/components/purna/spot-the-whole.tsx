// A ten-second practice before the task: one whole item and one flawed one, side by side. Picking the whole one
// teaches the single rule of the task; picking the flawed one explains the gap. A clinician asked for the
// difference to be taught plainly before a session starts.
import { useState } from "react";
import { TableItem } from "@/components/purna/night-table";
import { OBJECTS } from "@/lib/objects";
import type { Side, Theme } from "../../../../../Assets/Scripts/Core/PurnaTypes";

export function SpotTheWhole({ theme, gap = "L" }: { theme: Theme; gap?: Side }) {
  const ob = OBJECTS[theme];
  const [picked, setPicked] = useState<"whole" | "flawed" | null>(null);
  const [round, setRound] = useState(0);
  // The whole one swaps sides each round, so the answer is never "the one on the right".
  const wholeFirst = round % 2 === 1;
  const flawedSide: Side = round % 4 < 2 ? gap : gap === "L" ? "R" : "L";
  const whole = (
    <button key="w" type="button" className="spot-btn" aria-label={`Whole ${ob.one}`} aria-pressed={picked === "whole"} onClick={() => setPicked("whole")}>
      <svg viewBox="-6 -7 12 11" width="84" height="77" aria-hidden="true" className="diya-btn"><TableItem it={{ id: 1, x: 0, u: 0, kind: "whole", chip: null }} lit={picked === "whole"} theme={theme} /></svg>
    </button>
  );
  const flawed = (
    <button key="f" type="button" className="spot-btn" aria-label={ob.flawedLabel(flawedSide)} onClick={() => setPicked("flawed")}>
      <svg viewBox="-6 -7 12 11" width="84" height="77" aria-hidden="true" className="diya-btn"><TableItem it={{ id: 2, x: 0, u: 0, kind: "chipped", chip: flawedSide }} lit={false} theme={theme} /></svg>
    </button>
  );
  return (
    <div id="spot" className="flex flex-col gap-2 rounded-xl border border-border p-3">
      <p className="m-0 text-[14px] font-medium">Try it first: which {ob.one} is whole?</p>
      <div className="flex items-center gap-4 rounded-lg bg-[oklch(0.25_0.04_300)] px-4 py-2">{wholeFirst ? [whole, flawed] : [flawed, whole]}</div>
      <p id="spot-result" role="status" className="m-0 min-h-[2.6em] text-[13.5px] text-muted-foreground">
        {picked === "whole" && <>Yes. {ob.verb.charAt(0).toUpperCase() + ob.verb.slice(1)} every whole {ob.one}, and leave the {ob.flawed}. </>}
        {picked === "flawed" && <>Not that one: a piece is missing on its {flawedSide === "L" ? "left" : "right"}. Leave the {ob.flawed}, and {ob.verb} only the whole {ob.many}. </>}
        {picked && <button type="button" className="underline underline-offset-2" onClick={() => { setPicked(null); setRound((r) => r + 1); }}>Try another</button>}
      </p>
    </div>
  );
}
