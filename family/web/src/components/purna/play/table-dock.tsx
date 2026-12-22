// What stands on the table, a tap away: five pictures along the foot of the first screen. The table behind them changes at
// once, so you see what you're choosing. Clay lamps come first.
import { useSite } from "@/components/site/site";
import { cn } from "@/lib/utils";
import { THEMES, type Theme } from "../../../../../../Assets/Scripts/Core/PurnaTypes";

export function TableDock({ title, value, onChange, className }: { title: string; value: Theme; onChange: (t: Theme) => void; className?: string }) {
  const { t } = useSite(), { names } = t.table;
  return (
    <fieldset id="play-things" className={cn("m-0 flex w-fit max-w-full flex-col items-center rounded-[34px] border-0 bg-[rgb(23_10_38/0.82)] px-4 pt-3 pb-4 text-white shadow-[0_18px_50px_-18px_rgb(0_0_0/0.6)]", className)}>
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="m-0 mb-2.5 text-[17px] leading-none"><span className="text-night-muted">{title}:</span> <b className="font-semibold">{names[value]}</b></p>
      <div className="flex gap-2 sm:gap-2.5">
        {THEMES.map((x) => (
          <label key={x} className="group relative block cursor-pointer" title={names[x]}>
            <input type="radio" name="on-the-table" value={x} checked={x === value} onChange={() => onChange(x)} className="peer absolute inset-0 m-0 size-full cursor-pointer opacity-0" aria-label={names[x]} />
            <picture>
              <source type="image/avif" srcSet={`/media/table/pick-${x}.avif`} />
              <img src={`/media/table/pick-${x}.webp`} alt="" width={96} height={96} draggable={false}
                className={cn("block size-[56px] rounded-full border-[3px] object-cover transition-[border-color,transform] duration-200 ease-out-soft group-hover:scale-105 sm:size-[68px]", x === value ? "border-marigold" : "border-transparent opacity-85 group-hover:opacity-100")} />
            </picture>
            <span aria-hidden="true" className="pointer-events-none absolute -inset-1 rounded-full peer-focus-visible:outline-3 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-marigold" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
