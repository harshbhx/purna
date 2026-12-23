// The risks on /trust. A closed row says what's left when Purna has done its part, because that's what a reader has to know;
// it opens to how it could happen and what Purna does. Anyone can ask for only the ones they have to watch for themselves.
import { Check } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ALL, numberOf, RISKS, type Who } from "./risks";
import { Say } from "./say";

const WHO: Record<Who, string> = { family: "The family", therapist: "The therapist", harsh: "Harsh" };
const words = (w: Who[]) => w.map((x, i) => (i ? WHO[x].replace("The", "the") : WHO[x])).join(" and ");

export function Register() {
  const [who, setWho] = useState<Who | "all">("all"), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  const mine = RISKS.map((g) => ({ ...g, list: g.list.filter((r) => who === "all" || r.who.includes(who)) })).filter((g) => g.list.length), n = mine.reduce((a, g) => a + g.list.length, 0);
  const all = (on: boolean) => box.current?.querySelectorAll("details").forEach((d) => { d.open = on; });
  return (
    <div>
      <div className="no-print mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="m-0 mb-3 p-0 text-[19px] font-semibold">Who has to watch for it?</legend>
          <div className="seg seg-big max-sm:grid! max-sm:grid-cols-2">
            {(["all", "family", "therapist", "harsh"] as const).map((w) => (
              <label key={w}><input type="radio" name="who-watches" value={w} checked={who === w} onChange={() => setWho(w)} /><span className="min-h-12! max-sm:justify-center">{w === "all" ? `All ${ALL.length}` : WHO[w]}</span></label>
            ))}
          </div>
        </fieldset>
        <Button variant="outline" size="lg" onClick={() => { all(!open); setOpen(!open); }}>{open ? "Close them all" : "Open them all"}</Button>
      </div>
      <p role="status" className="sr-only">{n} of {ALL.length} risks shown</p>
      <div ref={box} id="register" className="mt-14 flex flex-col gap-16">
        {mine.map((g) => (
          <div key={g.h} className="grid gap-x-14 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)]">
            <h3 className="display m-0 max-w-[12ch] text-[clamp(28px,2.6vw,36px)] leading-[1.08] text-balance lg:sticky lg:top-28 lg:self-start">{g.h}</h3>
            <ol className="m-0 list-none border-b-2 border-border p-0">
              {g.list.map((r) => (
                <li key={r.title} className="border-t-2 border-border">
                  <details className="group">
                    <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-start gap-x-6 py-6 outline-none focus-visible:outline-3 focus-visible:outline-ring md:grid-cols-[2.4rem_minmax(0,1fr)_10.5rem_auto] [&::-webkit-details-marker]:hidden">
                      <span aria-hidden="true" className="display pt-[3px] text-[21px] text-muted-foreground max-md:hidden">{numberOf(r)}</span>
                      <div>
                        <h4 className="display m-0 text-[24px] leading-[1.14] text-pretty md:text-[27px]">{r.title}</h4>
                        <p className="m-0 mt-2 max-w-[58ch] text-[18px] leading-[1.48] text-muted-foreground">{r.left}</p>
                        <p className="m-0 mt-2.5 text-[17px] md:hidden"><span className="text-muted-foreground">Who watches: </span><b className="font-semibold">{words(r.who).replace("The", "the")}</b></p>
                      </div>
                      <p className="m-0 pt-1 text-[17px] leading-[1.35] font-semibold max-md:hidden"><span className="sr-only">Who has to watch for it: </span>{words(r.who)}</p>
                      <span aria-hidden="true" className="relative mt-0.5 size-9 shrink-0 rounded-full bg-petal text-[#2a1140] dark:text-white">
                        <span className="absolute top-1/2 left-1/2 h-[2.5px] w-4 -translate-1/2 rounded-full bg-current" /><span className="absolute top-1/2 left-1/2 h-4 w-[2.5px] -translate-1/2 rounded-full bg-current transition-transform duration-200 group-open:scale-y-0" />
                      </span>
                    </summary>
                    <dl className="m-0 grid gap-x-10 gap-y-6 pb-9 text-[18px] leading-[1.5] md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:pl-[calc(2.4rem+1.5rem)]">
                      <div>
                        <dt className="font-semibold">How it could happen</dt><dd className="m-0 mt-1 text-muted-foreground"><Say>{r.how}</Say></dd>
                        <dt className="mt-5 font-semibold">At worst</dt><dd className="m-0 mt-1 text-muted-foreground">{r.worst}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold">What Purna does about it</dt>
                        <dd className="m-0 mt-2.5">
                          <ul className="m-0 flex list-none flex-col gap-3 p-0">
                            {r.does.map((d) => <li key={d} className="flex items-start gap-3 text-muted-foreground"><span className="mt-[2px] grid size-6 shrink-0 place-items-center rounded-full bg-marigold text-[#2a1140]"><Check aria-hidden="true" strokeWidth={3} className="size-3.5" /></span><span><Say>{d}</Say></span></li>)}
                          </ul>
                        </dd>
                      </div>
                    </dl>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </div>
  );
}
