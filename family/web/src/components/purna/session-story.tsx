// "A session at the table": five steps on the left; on the right a frame that stays in view and shows the real
// Lens (Lens Studio Preview recordings) for the step being read. On phones each step carries its own picture.
// The pictures are the Lens itself, labelled as the Preview, never mock-ups.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface StoryStep {
  title: string;
  icon: ReactNode;
  content: string;
  img: string;
  alt: string;
}

export function SessionStory({ steps }: { steps: StoryStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(Number((seen[0].target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16 [&>*]:min-w-0">
      <ol className="steps relative m-0 list-none p-0">
        <span aria-hidden="true" className="absolute top-3 bottom-3 left-[21px] w-px bg-gradient-to-b from-flame/70 via-border to-transparent" />
        {steps.map((s, i) => (
          <li key={s.title} ref={(el) => { refs.current[i] = el; }} data-i={i} className="relative grid grid-cols-[44px_1fr] gap-x-5 pb-14 last:pb-0 lg:min-h-[34vh] lg:pb-0">
            <span aria-hidden="true" className={cn(
              "relative z-[1] mt-1 flex size-11 items-center justify-center rounded-full border transition-[background,border-color,box-shadow,color] duration-500 [&_svg]:size-5",
              i === active ? "border-flame/70 bg-[color-mix(in_oklch,var(--flame)_22%,var(--card))] text-foreground shadow-[0_0_24px_-4px_var(--glow)]" : "border-border bg-card text-muted-foreground",
            )}>{s.icon}</span>
            <div>
              <p className={cn("m-0 text-[14px] font-semibold transition-colors", i === active ? "text-link" : "text-muted-foreground")}>Step {i + 1}</p>
              <h3 className="display m-0 mt-1 text-[24px] leading-tight font-semibold md:text-[28px]">{s.title}</h3>
              <p className="mt-3 mb-0 max-w-[46ch] text-[17px] leading-relaxed text-foreground/80">{s.content}</p>
              <figure className="m-0 mt-5 lg:hidden">
                <img src={s.img} alt={s.alt} width={1200} height={800} loading="lazy" decoding="async" className="block h-auto w-full rounded-2xl border border-[var(--edge)] shadow-[var(--raise)]" />
              </figure>
            </div>
          </li>
        ))}
      </ol>
      <figure className="m-0 hidden self-start lg:sticky lg:top-28 lg:block">
        <div className="glow-under">
          <div className="lamp-edge rounded-[28px] p-2 shadow-[var(--raise)]">
            <div className="relative aspect-[3/2] overflow-hidden rounded-[21px] bg-night">
              {steps.map((s, i) => (
                <img key={s.img} src={s.img} alt={i === active ? s.alt : ""} aria-hidden={i === active ? undefined : true} width={1200} height={800} loading="lazy" decoding="async"
                  className={cn("absolute inset-0 block size-full object-cover transition-[opacity,transform] duration-700 ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none", i === active ? "scale-100 opacity-100" : "scale-[1.03] opacity-0")} />
              ))}
            </div>
          </div>
        </div>
        <figcaption className="mt-4 flex items-center justify-between gap-4 text-[14px] text-muted-foreground">
          <span>The real Lens, recorded in Lens Studio Preview. Not yet run on the glasses.</span>
          <span className="shrink-0 tabular-nums" aria-hidden="true">{active + 1} / {steps.length}</span>
        </figcaption>
      </figure>
    </div>
  );
}
