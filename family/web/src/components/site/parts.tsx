// Small parts the public pages share.
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { cn } from "@/lib/utils";

export function Section({ id, labelledBy, tint, className, children }: { id?: string; labelledBy?: string; tint?: boolean; className?: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={labelledBy} className={cn(tint && "bg-surface")}><div className={cn("wrap py-16 md:py-28", className)}>{children}</div></section>;
}

/** A big soft-cornered area of colour that runs nearly to the edges of the screen. */
export function Panel({ id, labelledBy, on = "dusk", className, inner, children }: { id?: string; labelledBy?: string; on?: "night" | "marigold" | "dusk" | "petal"; className?: string; inner?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className="scroll-mt-24 px-3 py-1.5 md:px-4 md:py-2">
      <div className={cn("panel", { night: "on-night", marigold: "on-marigold", dusk: "on-dusk", petal: "on-petal" }[on], className)}><div className={cn("wrap py-14 md:py-24", inner)}>{children}</div></div>
    </section>
  );
}

export function H2({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return <h2 id={id} tabIndex={-1} className={cn("display m-0 max-w-[17ch] text-[clamp(38px,5.2vw,68px)] text-balance outline-none", className)}>{children}</h2>;
}

/** What stands under an H2, in two sizes and no others: `big` opens a part of a section, the other names one thing of several. */
export function H3({ id, big = false, children, className }: { id?: string; big?: boolean; children: ReactNode; className?: string }) {
  return <h3 id={id} className={cn("display m-0 text-balance", big ? "max-w-[24ch] text-[clamp(30px,3.4vw,44px)] leading-[1.06]" : "text-[clamp(24px,2vw,27px)] leading-[1.12]", className)}>{children}</h3>;
}

export function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("m-0 max-w-[52ch] text-[20px] leading-[1.5] text-pretty text-muted-foreground md:text-[22px]", className)}>{children}</p>;
}

/** The first block of every page but the home page. `bare`: no margins of its own, for use beside a picture. On a wide screen that isn't
 *  tall, as in most clinics (1366 by 768, and the browser takes a hundred of that), the heading and the space over it give way, so that
 *  what can be pressed is in view without scrolling. */
export function PageHead({ h, lede, bare = false, className, picture, children }: { h: string; lede: string; bare?: boolean; className?: string; picture?: ReactNode; children?: ReactNode }) {
  const words = (
    <>
      <h1 id="page-h" className={cn("display m-0 max-w-[13ch] text-balance", picture ? "text-[clamp(46px,min(6.2vw,11vh),88px)]" : "text-[clamp(46px,min(7.2vw,11.5vh),96px)]", className)}>{h}</h1>
      <Lede className="mt-7 md:mt-[clamp(16px,3.4vh,28px)]">{lede}</Lede>
      {children && <div className="mt-9 flex md:mt-[clamp(20px,4vh,36px)] flex-wrap items-center gap-3">{children}</div>}
    </>
  );
  if (picture) return <section aria-labelledby="page-h" className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-x-14 gap-y-12 pt-12 pb-16 md:pt-[clamp(20px,6vh,64px)] md:pb-24 lg:grid-cols-[1.1fr_1fr]"><div>{words}</div>{picture}</section>;
  return <section aria-labelledby="page-h" className={cn(!bare && "wrap pt-12 pb-16 md:pt-[clamp(24px,7vh,80px)] md:pb-24")}>{words}</section>;
}

/** A short list where every line is something you get. */
export function Ticks({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("m-0 flex list-none flex-col gap-3.5 p-0 text-[19px]", className)}>
      {items.map((x) => <li key={x} className="flex items-start gap-3"><span className="mt-[3px] grid size-6 shrink-0 place-items-center rounded-full bg-marigold text-[#2a1140]"><Check aria-hidden="true" strokeWidth={3} className="size-3.5" /></span><span>{x}</span></li>)}
    </ul>
  );
}

/** The plus on whatever folds: it turns into a minus when its <details class="group"> opens. */
export const Plus = ({ className }: { className?: string }) => (
  <span aria-hidden="true" className={cn("relative size-9 shrink-0 rounded-full bg-petal text-[#2a1140] dark:text-white", className)}>
    <span className="absolute top-1/2 left-1/2 h-[2.5px] w-4 -translate-1/2 rounded-full bg-current" /><span className="absolute top-1/2 left-1/2 h-4 w-[2.5px] -translate-1/2 rounded-full bg-current transition-transform duration-200 group-open:scale-y-0" />
  </span>
);

/** Questions that open one at a time, in plain HTML: they work with no script, and find-in-page reaches the answers. */
export function Questions({ list, className }: { list: { q: string; a: ReactNode }[]; className?: string }) {
  return (
    <div className={cn("flex flex-col", className)}>
      {list.map((f) => (
        <details key={f.q} name="questions" className="group border-b-2 border-border first:border-t-2">
          <summary className="flex min-h-[72px] cursor-pointer list-none items-center justify-between gap-6 py-4 text-[20px] leading-snug font-semibold outline-none focus-visible:outline-3 focus-visible:outline-ring md:text-[23px] [&::-webkit-details-marker]:hidden">
            {f.q}
            <Plus />
          </summary>
          <div className="max-w-[62ch] pr-12 pb-7 text-[19px] text-muted-foreground">{f.a}</div>
        </details>
      ))}
    </div>
  );
}

/** A finished still from public/media: AVIF, with WebP for older browsers. */
export function Still({ src, alt, width, height, className, eager = false }: { src: string; alt: string; width: number; height: number; className?: string; eager?: boolean }) {
  return (
    <picture>
      <source type="image/avif" srcSet={`/media/${src}.avif`} />
      <img src={`/media/${src}.webp`} alt={alt} width={width} height={height} loading={eager ? "eager" : "lazy"} {...(eager ? { fetchpriority: "high" } : {})} decoding="async" className={cn("block h-auto w-full", className)} />
    </picture>
  );
}

/** True once something has come into view, and from then on. */
export function useSeen<T extends HTMLElement>(margin = "-18% 0px"): [RefObject<T>, boolean] {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [seen, margin]);
  return [ref, seen];
}
