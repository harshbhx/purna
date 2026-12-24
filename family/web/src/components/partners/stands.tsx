// Where Purna stands and what comes next, as a line with four stops. The second one is now.
import type { ReactNode } from "react";
import { H2 } from "@/components/site/parts";
import { cn } from "@/lib/utils";

const STOPS: { t: string; b: ReactNode; at: "done" | "here" | "ahead" }[] = [
  { at: "done", t: "Built", b: <>The round and both pages work today. <a href="/results">Tested so far</a> with simulated players.</> },
  { at: "here", t: "In preparation", b: <><b className="font-semibold text-foreground">We’re here.</b> <a href="/pilot">The plan for a first pilot</a> is a draft, and the doctor who leads it has the last word. Next it needs a clinic, and a yes from its ethics committee.</> },
  { at: "ahead", t: "The first pilot", b: "It asks one thing: can people with neglect use Purna at home, safely and comfortably, with their family beside them?" },
  { at: "ahead", t: "A bigger study", b: "Only if the pilot says so. That one could show whether it helps in daily life. If the pilot says no, we change Purna or stop, and publish that too." },
];

export function Stands() {
  return (
    <>
      <H2 id="stands-h">Where it stands, and what comes next</H2>
      <ol className="pt-stops m-0 mt-12 grid list-none p-0 md:mt-16 lg:grid-cols-4">
        {STOPS.map((s) => (
          <li key={s.t} aria-current={s.at === "here" ? "step" : undefined} className={cn("pt-stop", `pt-${s.at}`)}>
            <h3 className="display m-0 text-[27px] leading-[1.12] text-balance">{s.t}</h3>
            <p className="m-0 mt-2.5 max-w-[34ch] text-[18px] text-muted-foreground">{s.b}</p>
          </li>
        ))}
      </ol>
      <div className="mt-14 grid items-end gap-x-16 gap-y-4 border-t-2 border-border pt-10 md:mt-16 md:pt-12 lg:grid-cols-[1.25fr_1fr]">
        <p className="m-0 max-w-[26ch] font-display text-[clamp(25px,2.9vw,40px)] leading-[1.25] font-medium tracking-[-0.012em] text-pretty">Purna is free for families, and we mean to keep it free.</p>
        <p className="m-0 max-w-[46ch] text-[20px] text-pretty text-muted-foreground">Families never pay. The plan is that clinics pay by the month, after the pilot. It isn’t settled yet.</p>
      </div>
    </>
  );
}
