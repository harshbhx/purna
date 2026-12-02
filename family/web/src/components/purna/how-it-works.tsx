// What a round is, before any setting: a short clip of what the glasses really show, then three plain steps.
// A stroke-rehabilitation professor who tried the browser version said it was hard to picture without the
// glasses, and that the setup asked too much of a family. So a family sees this and one Start button; the
// settings wait in their own section for the therapist.
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import type { CueMode, Side } from "../../../../../Assets/Scripts/Core/PurnaTypes";
import type { ObjectWords } from "@/lib/objects";

type Props = { ob: ObjectWords; side: Side; cueMode: CueMode; view: "glasses" | "top" };

export function HowItWorks({ ob, side, cueMode, view }: Props) {
  const reduce = useReducedMotion();
  const sw = side === "R" ? "right" : "left";
  const verb = ob.verb[0].toUpperCase() + ob.verb.slice(1);
  const help =
    cueMode === "light" ? `a beam of light shows the way from the ${sw}`
    : cueMode === "sound" ? `a soft bell rings from the ${sw}`
    : `a soft bell rings from the ${sw}, and a beam of light shows the way`;
  const steps: [string, string][] = [
    ["Look around the whole table", view === "glasses"
      ? "On the glasses you turn your head, and your body if you like, to see more of the table. Here, drag the table left and right, or use the arrow keys."
      : "On the glasses you turn your head, and your body if you like, to see more of the table. Here, the whole table is shown from above."],
    [`${verb} every whole ${ob.one}`, `Tap it to ${ob.verb} it. Leave the ${ob.flawed} as they are.`],
    ["Stuck? Wait for the bell", `If whole ${ob.many} are still waiting on the ${sw}, ${help}. Turn towards it.`],
  ];
  return (
    <section id="how-it-works" aria-labelledby="how-h" className="grid gap-5 md:grid-cols-[minmax(0,300px)_1fr] md:items-start">
      <figure className="m-0 flex max-w-[280px] flex-col gap-2 md:max-w-none">
        <video
          id="glasses-clip"
          className="aspect-square w-full rounded-2xl bg-[oklch(0.25_0.04_300)] object-cover"
          src="/media/glasses-view.mp4"
          poster="/media/glasses-view.jpg"
          muted
          loop
          playsInline
          autoPlay={!reduce}
          controls={reduce}
          preload={reduce ? "none" : "metadata"}
          aria-describedby="glasses-clip-note"
        />
        <figcaption id="glasses-clip-note" className="text-[12.5px] leading-snug text-muted-foreground">
          What the glasses show: lamps on the table in front of you, a hand pinching them, the beam from the {sw}, then the search replayed. Recorded in Lens Studio Preview, in its simulated room, not on the glasses; no sound.
        </figcaption>
      </figure>
      <div className="flex flex-col gap-3">
        <h2 id="how-h" className="display m-0 text-[24px] font-semibold">How a round works</h2>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {steps.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-full bg-[var(--flame)] text-[15px] font-semibold text-[oklch(0.17_0.045_280)]">{i + 1}</span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[16px] font-medium">{title}</span>
                <span className="max-w-[56ch] text-[14.5px] leading-relaxed text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
