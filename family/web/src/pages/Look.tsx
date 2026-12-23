// /look: what Purna looks like through sixteen headsets and pairs of glasses, for anybody who hasn't got one. It isn't a video:
// the page runs the sitting a headset runs, on one that's only pretended, and people play it with a mouse, a finger or keys.
import { useEffect, useState } from "react";
import { Stage, toStage } from "@/components/look/stage";
import { KINDS, Views } from "@/components/look/views";
import { H2, Panel, Section } from "@/components/site/parts";
import { SiteFrame } from "@/components/site/site";
import { Button } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { LOOK_DEVICES, lookDevice, seenOf } from "@/lib/look-devices";

const KEY = "on";
const HOW = {
  hands: "Your hand. Point, then bring thumb and finger together. A click does that here.",
  controllers: "A controller. Point, then pull the trigger. A click does that here.",
  eyes: "Your eyes and a pinch. Look at it, then bring thumb and finger together. A click does that here.",
};
const MARKS = "Meta Quest and Meta VR Glasses are products of Meta. Spectacles and SPECS are made by Snap, Galaxy XR by Samsung, Vision Pro by Apple, PICO by ByteDance, VIVE by HTC, Steam Frame by Valve, HoloLens by Microsoft, Aura by XREAL and Magic Leap by Magic Leap. Purna isn’t affiliated with or endorsed by any of them.";
const round = (n: number) => Math.round(n);

export function Look() {
  const [id, setId] = useState(LOOK_DEVICES[0].id), d = lookDevice(id), v = seenOf(d), calm = useReducedMotion();
  // The page is drawn ahead of time, before anybody knows which one its address asks for.
  useEffect(() => { setId(lookDevice(new URLSearchParams(location.search).get(KEY)).id); }, []);
  function pick(next: string) {
    setId(next);
    history.replaceState(history.state, "", next === LOOK_DEVICES[0].id ? location.pathname : `?${KEY}=${next}`);
    toStage(calm, 0.6);                                                      // on a phone the list is a screen further down
  }
  return (
    <SiteFrame at="devices" english plain>
      <section aria-labelledby="page-h" className="look-page on-night">
        <div className="look-head">
          <h1 id="page-h" className="display m-0 text-[clamp(34px,4.6vw,66px)] leading-[1.02] text-balance">Look through any headset</h1>
          <p className="m-0 max-w-[46ch] text-[18px] leading-snug text-pretty text-muted-foreground md:text-[20px]">Purna as it runs in {LOOK_DEVICES.length} headsets and pairs of glasses. The sitting is real, and the headset is simulated.</p>
        </div>
        <Stage device={d} />
        <Views value={id} onChange={pick} />
      </section>

      <Section labelledBy="this-h" className="py-16 md:py-24">
        <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[1fr_1.35fr]">
          <div>
            <H2 id="this-h" className="text-[clamp(34px,4.2vw,56px)]">{d.name}</H2>
            <p className="m-0 mt-5 max-w-[40ch] text-[20px] leading-[1.5] text-muted-foreground">{KINDS.find((k) => k.room === d.room)!.b}{d.grey ? " Its cameras see the room in grey." : ""}</p>
          </div>
          <dl id="look-facts" className="m-0 grid gap-y-8 text-[19px] leading-[1.45] [&_dd]:m-0 [&_dd]:mt-1.5 [&_dt]:font-semibold">
            <div><dt>How much you see at once</dt><dd>{round(v.left + v.right)} degrees across, {round(v.up + v.down)} up and down. {v.left + v.right > 70 ? "The whole table is in view at once." : "It’s a window in the middle of what you see: the ends of the table come into it when you turn your head."}</dd></div>
            <div><dt>What you press with</dt><dd>{HOW[d.input]}{d.also === "hands" ? " Hands work too." : d.also ? " A controller works too." : ""}</dd></div>
            <div><dt>Where it opens</dt><dd>{d.browser}, at purna.byharsh.cv/xr. There’s nothing to install.</dd></div>
            <div><dt>What only a real one can tell</dt><dd><ul className="m-0 flex list-disc flex-col gap-2 pl-5">{d.notes.map((n) => <li key={n}>{n}</li>)}</ul></dd></div>
          </dl>
        </div>
      </Section>

      <Panel on="petal" labelledBy="how-h">
        <H2 id="how-h">How much of this is real</H2>
        <div className="mt-10 grid gap-x-12 gap-y-9 text-[19px] leading-[1.5] md:mt-12 md:grid-cols-3">
          <div><h3 className="display m-0 text-[26px]">The sitting is</h3><p className="m-0 mt-3">The table, the hints, the words and the flower are the ones a headset gets, line for line. Nothing here is a film.</p></div>
          <div><h3 className="display m-0 text-[26px]">The view is worked out</h3><p className="m-0 mt-3">Each one is as wide as its maker says, or as somebody has measured. The outlines are all to one scale. The room is a photo.</p></div>
          <div><h3 className="display m-0 text-[26px]">The feel isn’t there</h3><p className="m-0 mt-3">We haven’t held any of these yet. Weight, light and a real hand are for a real headset to tell. If you have one, two minutes with it would help us a lot.</p></div>
        </div>
        <div className="mt-11 flex flex-wrap items-center gap-x-7 gap-y-4"><Button asChild size="xl"><a href="/xr?test">Try yours</a></Button><a href="/devices" className="text-[18px]">Everything Purna runs on</a></div>
      </Panel>
      <p className="wrap m-0 max-w-none py-14 text-[16px] text-muted-foreground"><span className="block max-w-[100ch]">{MARKS}</span></p>
    </SiteFrame>
  );
}
