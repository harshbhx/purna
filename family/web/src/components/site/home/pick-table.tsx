// "Pick what feels like home": the real table with each of the five things on it, one tap apart.
import { useState } from "react";
import { H2, Lede, Still } from "@/components/site/parts";
import { useSite } from "@/components/site/site";
import { cn } from "@/lib/utils";
import { THEMES, type Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export function PickTable() {
  const { t } = useSite(), p = t.table;
  const [on, setOn] = useState<Theme>("lamps"), [seen, setSeen] = useState<Theme[]>(["lamps"]);
  const pick = (x: Theme) => { setOn(x); setSeen((s) => (s.includes(x) ? s : [...s, x])); };
  return (
    <div className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-[1fr_1.45fr]">
      <div>
        <H2 id="table-h">{p.h}</H2>
        <Lede className="mt-6">{p.b}</Lede>
        <div role="radiogroup" aria-labelledby="table-h" className="mt-9 grid max-w-[460px] grid-cols-5 gap-x-2">
          {THEMES.map((x) => (
            <label key={x} className="flex cursor-pointer flex-col items-center gap-2 text-center text-[16px] leading-tight">
              <input type="radio" name="home-table" value={x} checked={on === x} onChange={() => pick(x)} className="peer sr-only" />
              <picture className={cn("rounded-full ring-offset-4 ring-offset-background transition-shadow peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring", on === x ? "ring-4 ring-marigold" : "ring-0")}>
                <source type="image/avif" srcSet={`/media/table/pick-${x}.avif`} />
                <img src={`/media/table/pick-${x}.webp`} alt="" width={96} height={96} loading="lazy" className="block size-[58px] rounded-full object-cover sm:size-[70px]" />
              </picture>
              <span className={cn("mt-1", on === x && "font-semibold")}>{p.names[x]}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="relative aspect-[8/5] overflow-clip rounded-3xl bg-night md:rounded-[40px]">
        {seen.map((x) => <div key={x} aria-hidden={x !== on} className={cn("absolute inset-0 transition-opacity duration-500", x === on ? "opacity-100" : "opacity-0")}><Still src={`table/${x}`} alt={p.alt(p.names[x])} width={1440} height={900} className="size-full object-cover" /></div>)}
      </div>
    </div>
  );
}
