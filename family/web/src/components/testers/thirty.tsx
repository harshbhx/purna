// How long is thirty seconds? Press, wait, and press again when you think they're over. Most of the method is in here: whoever
// sits beside someone has to wait that long before they help, and it's longer than it feels. No clock runs on the screen
// while you wait; afterwards the dots round the cup fill to where you really were.
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { WAIT } from "./kit";
import { cupPlace } from "./cup";
import { Ring } from "./ring";
import "./testers.css";

/** After a minute it stops by itself: whoever waits that long has no more to learn here. */
const LONGEST = 2 * WAIT;
/** What to say to somebody who waited `s` seconds. */
export function waited(s: number): string {
  if (s >= LONGEST) return "That’s a whole minute. You’re made for this.";
  if (s > WAIT + 4) return `That was ${s} seconds. Even better: waiting longer does no harm.`;
  if (s >= WAIT - 4) return `That was ${s} seconds. Wait like that, and they’ll show you what’s wrong.`;
  return `That was ${s === 1 ? "one second" : `${s} seconds`}. They’d have had ${WAIT - s} more to find it by themselves.`;
}

export function Thirty() {
  const [began, setBegan] = useState<number | null>(null), [s, setS] = useState<number | null>(null), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const stop = (n: number) => { window.clearTimeout(timer.current); setBegan(null); setS(n); };
  function press() {
    if (began !== null) { stop(Math.min(LONGEST, Math.round((performance.now() - began) / 1000))); return; }
    setS(null);
    setBegan(performance.now());
    timer.current = window.setTimeout(() => stop(LONGEST), LONGEST * 1000);
  }
  const counting = began !== null;
  return (
    <div role="group" aria-labelledby="thirty-h" className="mx-auto w-full max-w-[520px]">
      <div className="tr-cloth relative aspect-square overflow-hidden rounded-full bg-marigold text-[#2a1140]" role="img" aria-label={`A cup of tea from above, with ${WAIT} dots round it.${s === null ? "" : ` ${Math.min(s, WAIT)} of them are filled.`}`}>
        <picture>
          <source type="image/avif" srcSet="/media/kit/mug.avif" />
          <img src="/media/kit/mug.webp" alt="" width={1092} height={784} {...{ fetchpriority: "high" }} decoding="async" draggable={false} className="absolute block h-auto max-w-none select-none" style={cupPlace} />
        </picture>
        <Ring lit={s ?? 0} className="absolute inset-0 size-full" />
      </div>
      <h2 id="thirty-h" className="display m-0 mt-7 text-[clamp(27px,2.7vw,36px)] leading-[1.1]">How long is thirty seconds?</h2>
      <p aria-live="polite" className="m-0 mt-2 min-h-[3.1em] max-w-[44ch] text-[18.5px] leading-[1.5] text-muted-foreground">
        {counting ? "Close your eyes, if you like. Press again when you think they’re over." : s !== null ? waited(s) : "That’s how long you wait before you help. It’s longer than it feels, so try it: press, and press again when you think they’re over."}
      </p>
      <Button size="lg" variant={counting ? "default" : "outline"} className="mt-4 min-w-44" onClick={press}>{counting ? "That’s thirty" : s !== null ? "Try again" : "Start counting"}</Button>
    </div>
  );
}
