// What stands on the table, a tap away: five pictures along the foot of the first screen. The table behind them changes at
// once, so you see what you're choosing. Clay lamps come first.
import { useSite } from "@/components/site/site";
import { cn } from "@/lib/utils";
import { THEMES, type Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

/** The five pictures themselves, as one choice. `named`: with the name under each, for the settings. */
export function Things({ name, value, onChange, named = false }: { name: string; value: Theme; onChange: (t: Theme) => void; named?: boolean }) {
  const { t } = useSite(), { names } = t.table;
  return (
    <div className={cn("flex", named ? "flex-wrap gap-x-4 gap-y-4" : "gap-2 sm:gap-2.5")}>
      {THEMES.map((x) => (
        <label key={x} className={cn("group relative block min-w-0 cursor-pointer", named && "w-[84px] text-center")} title={named ? undefined : names[x]}>
          <input type="radio" name={name} value={x} checked={x === value} onChange={() => onChange(x)} className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0" aria-label={names[x]} />
          <picture>
            <source type="image/avif" srcSet={`/media/table/pick-${x}.avif`} />
            <img src={`/media/table/pick-${x}.webp`} alt="" width={96} height={96} draggable={false}
              className={cn("mx-auto block aspect-square h-auto max-w-full rounded-full border-[3px] object-cover transition-[border-color,transform] duration-200 ease-out-soft group-hover:scale-105", named ? "w-[76px]" : "w-[56px] sm:w-[68px]", x === value ? "border-marigold" : named ? "border-transparent" : "border-transparent opacity-85 group-hover:opacity-100")} />
          </picture>
          {named && <span aria-hidden="true" className={cn("mt-2 block text-[16px] leading-tight", x === value ? "font-semibold" : "text-muted-foreground")}>{names[x]}</span>}
          <span aria-hidden="true" className={cn("pointer-events-none absolute -inset-1 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-ring", named ? "rounded-2xl" : "rounded-full peer-focus-visible:outline-marigold")} />
        </label>
      ))}
    </div>
  );
}

export function TableDock({ title, value, onChange, className }: { title: string; value: Theme; onChange: (t: Theme) => void; className?: string }) {
  const { t } = useSite(), { names } = t.table;
  return (
    <fieldset id="play-things" className={cn("m-0 flex w-fit max-w-full flex-col items-center rounded-[34px] border-0 bg-[rgb(23_10_38/0.82)] px-4 pt-3 pb-4 text-white shadow-[0_18px_50px_-18px_rgb(0_0_0/0.6)]", className)}>
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="m-0 mb-2.5 text-[17px] leading-none"><span className="text-night-muted">{title}:</span> <b className="font-semibold">{names[value]}</b></p>
      <Things name="on-the-table" value={value} onChange={onChange} />
    </fieldset>
  );
}
