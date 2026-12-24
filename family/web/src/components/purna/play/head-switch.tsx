// On /play: a switch that lets the head turn the view, through the camera, one line saying what's going on, and a drawn face that
// turns when theirs does. The camera's picture is never shown, so the face is how somebody sees that it follows them, also where
// the table itself has no room on the screen.
import type { PlayText } from "@/lib/play-text";
import type { HeadState } from "@/lib/use-head";
import { cn } from "@/lib/utils";

/** `turn`: from -1, all the way to their left, to 1. Drawn as a mirror would show it. */
function DrawnFace({ turn, state }: { turn: number; state: HeadState }) {
  const on = state === "on", rad = Math.PI / 180, yaw = (on ? turn : 0) * 38 * rad, x = (deg: number, r = 17.5) => 24 + r * Math.sin(yaw + deg * rad), wide = (deg: number) => Math.max(0.25, Math.cos(yaw + deg * rad));
  return (
    <svg id="head-face" viewBox="0 0 48 48" aria-hidden="true" data-turn={on ? turn.toFixed(1) : undefined} className={cn("size-12 shrink-0 transition-colors", on ? "text-marigold" : state === "off" ? "text-night-muted" : "text-foreground", (state === "starting" || state === "finding") && "motion-safe:animate-pulse")}>
      <g fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {[-92, 92].map((e) => Math.cos(yaw + e * rad) > -0.75 && <ellipse key={e} cx={x(e, 18)} cy="25" rx="2.6" ry="4" fill="currentColor" stroke="none" opacity={0.75} />)}
        <ellipse cx="24" cy="24" rx="16.5" ry="20" className={on ? "fill-[rgb(255_177_26/0.16)]" : undefined} />
        <path d={`M${x(0, 15)} 21 L${x(0, 21.5)} 28.5 L${x(0, 15)} 29.5`} />
        <path d={`M${x(-22, 14)} 35.5 Q${x(0, 17)} ${on ? 39 : 37} ${x(22, 14)} 35.5`} />
      </g>
      {[-25, 25].map((e) => <ellipse key={e} cx={x(e, 16)} cy="20" rx={2.4 * wide(e)} ry="2.6" fill="currentColor" />)}
    </svg>
  );
}

export function HeadSwitch({ t, state, on, onSet, turn, className }: { t: PlayText["head"]; state: HeadState; on: boolean; onSet: (on: boolean) => void; turn: number; className?: string }) {
  return (
    <div id="play-head" data-state={state} className={cn("flex max-w-[29rem] gap-3.5", className)}>
      <DrawnFace turn={turn} state={state} />
      <div className="min-w-0">
        <label className="flex min-h-12 w-fit cursor-pointer items-center gap-3 text-[18px] leading-tight font-semibold">
          {t.turn}
          <input id="head-on" type="checkbox" role="switch" className="switch ml-1" checked={on} aria-describedby="head-says" onChange={(e) => onSet(e.target.checked)} />
        </label>
        {/* As much room as the first line takes, whatever it says: the switch mustn't move away from the finger that has just pressed it. */}
        <div className="grid text-left text-[16px] leading-normal text-night-muted *:m-0 *:[grid-area:1/1]">
          <p aria-hidden="true" className="invisible">{t.about}</p>
          <p id="head-says" aria-live="polite">{state === "off" ? t.about : t[state]}</p>
        </div>
      </div>
    </div>
  );
}
