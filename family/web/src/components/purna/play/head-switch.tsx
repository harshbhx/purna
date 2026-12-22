// Under Start on /play: a switch that lets the head turn the view, through the camera, and one line saying what's going on.
import { ScanFace } from "lucide-react";
import type { PlayText } from "@/lib/play-text";
import type { HeadState } from "@/lib/use-head";

export function HeadSwitch({ t, state, on, onSet }: { t: PlayText["head"]; state: HeadState; on: boolean; onSet: (on: boolean) => void }) {
  return (
    <div id="play-head" data-state={state} className="mt-6 max-w-[27rem]">
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[18px] font-semibold">
        <ScanFace className="size-6 shrink-0" aria-hidden="true" />
        {t.turn}
        <input id="head-on" type="checkbox" role="switch" className="switch ml-1" checked={on} aria-describedby="head-says" onChange={(e) => onSet(e.target.checked)} />
      </label>
      <p id="head-says" aria-live="polite" className="m-0 mt-1 min-h-[3em] text-[16px] leading-normal text-night-muted">{state === "off" ? t.about : t[state]}</p>
    </div>
  );
}
