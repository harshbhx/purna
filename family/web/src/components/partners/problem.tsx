// How many people this is about: ten plates, four of them left half full, and three more numbers with their sources beside them.
import { H2, Lede } from "@/components/site/parts";
import { COMMON, NUMBERS, SOURCES, type Source } from "./numbers";

/** A source, beside what it says: its name to open, and what kind of source it is. */
export function From({ s, className }: { s: Source; className?: string }) {
  return <p className={className ?? "m-0 text-[17px] leading-snug text-pretty text-muted-foreground"}><a href={s.href}>{s.name}</a><span className="mt-1 block">{s.kind}</span></p>;
}

/** The plate fills 58.5% of its picture, which has room round it for the shadow. */
const PLATE = 100 / 0.585;
function Plate({ eaten }: { eaten: boolean }) {
  const src = `/media/story/${eaten ? "clean" : "rest"}-s`;
  return (
    <div className="relative aspect-square">
      <picture>
        <source type="image/avif" srcSet={`${src}.avif`} />
        <img src={`${src}.webp`} alt="" width={900} height={900} loading="lazy" decoding="async" draggable={false} className="absolute top-1/2 left-1/2 h-auto max-w-none -translate-1/2 select-none" style={{ width: `${PLATE}%` }} />
      </picture>
    </div>
  );
}

export function Problem() {
  return (
    <>
      <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.25fr_1fr]">
        <H2 id="problem-h">It’s common, and fewer of them go home</H2>
        <Lede>Doctors call it spatial neglect. The eyes work, but attention stops reaching one side: of the room, of the page, of the plate.</Lede>
      </div>
      <figure className="m-0 mt-12 md:mt-16">
        <div role="img" aria-label={`${COMMON.of} dinner plates seen from above. On ${COMMON.right} of them the food on the left half hasn’t been touched. The others are finished.`} className="grid grid-cols-5 gap-x-3 gap-y-4 md:grid-cols-10 md:gap-x-4">
          {Array.from({ length: COMMON.of }, (_, i) => <Plate key={i} eaten={i >= COMMON.right} />)}
        </div>
        <figcaption className="mt-9 grid gap-x-14 gap-y-3 md:mt-11 lg:grid-cols-[1.9fr_1fr]">
          <p className="display m-0 max-w-[30ch] text-[clamp(26px,3vw,40px)] leading-[1.12] text-pretty">About {COMMON.right}&nbsp;in&nbsp;{COMMON.of} people whose stroke was on the right side of the brain stop noticing their left. After a stroke on the other side, it’s about {COMMON.left}&nbsp;in&nbsp;{COMMON.of}.</p>
          <From s={SOURCES.common} />
        </figcaption>
      </figure>
      <dl className="m-0 mt-12 md:mt-16">
        {NUMBERS.map((x) => (
          <div key={x.n} className="grid gap-x-14 gap-y-2 border-t-2 border-border py-7 lg:grid-cols-[0.62fr_1.28fr_1fr]">
            <dt className="display text-[clamp(34px,3.6vw,48px)] leading-none">{x.n}</dt>
            <dd className="m-0 max-w-[46ch] text-[20px]">{x.what}</dd>
            <dd className="m-0"><From s={x.source} /></dd>
          </div>
        ))}
      </dl>
    </>
  );
}
