// Switching the warm-up on (lib/follow), in Settings. In English, like everything there. There's no switch that could be on without a
// side: saying which side is missed is what switches it on. And what has to be known before that stands above it, not behind it.
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { FOLLOW_S, type Follow } from "@/lib/follow";
import type { PlaySettings } from "@/lib/play-settings";

const WORDS: [Follow, string][] = [["off", "Off"], ["L", "They miss the left"], ["R", "They miss the right"]];

export function FollowSwitch({ value, onChange }: { value: PlaySettings; onChange: (patch: Partial<PlaySettings>) => void }) {
  const calm = useReducedMotion(), on: Follow = value.follow === value.side ? value.follow : "off", minutes = Math.round(FOLLOW_S / 30) / 2;
  return (
    <fieldset id="opt-follow" className="m-0 flex flex-col gap-2 border-0 p-0">
      <legend className="mb-1.5 text-[16px] font-semibold">Start with a warm-up: something to follow</legend>
      <p className="m-0 text-[16px] leading-normal text-muted-foreground">Things float slowly across the table toward the side that gets missed. Now and then one glows, and they follow it and touch it. It comes once, before the first round of a sitting, and takes about {minutes === 2.5 ? "two and a half" : minutes} minutes. Nobody knows yet whether it helps. <a href="/docs/evidence">What studies found</a></p>
      {calm ? (
        <p id="follow-calm" className="m-0 rounded-2xl bg-muted px-4 py-3 text-[16px] leading-normal">This device asks for less motion, and here things have to move. So it isn’t offered on this device.</p>
      ) : (
        <>
          <p id="follow-ask" className="m-0 mb-0.5 text-[16px] leading-normal"><b className="font-semibold">Ask the therapist first, and ask which side.</b> Following things the wrong way may make neglect worse.</p>
          <div className="seg seg-big" role="group" aria-describedby="follow-ask">
            {WORDS.map(([v, word]) => <label key={v}><input type="radio" name="play-follow" value={v} checked={on === v} onChange={() => onChange(v === "off" ? { follow: v } : { follow: v, side: v })} /><span>{word}</span></label>)}
          </div>
          {on !== "off" && <p id="follow-on-note" role="status" className="m-0 text-[16px] leading-normal text-muted-foreground">Everything floats to the {on === "R" ? "right" : "left"}. A laptop or a tablet is better than a phone, because the studies used wide screens. Turn a phone sideways. If it makes them dizzy, it switches itself off.</p>}
        </>
      )}
    </fieldset>
  );
}
