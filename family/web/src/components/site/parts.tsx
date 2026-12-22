// Small parts the public pages share.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({ id, labelledBy, tint, className, children }: { id?: string; labelledBy?: string; tint?: boolean; className?: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={labelledBy} className={cn(tint && "bg-surface")}><div className={cn("wrap py-20 md:py-28", className)}>{children}</div></section>;
}

export function H2({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return <h2 id={id} tabIndex={-1} className={cn("display m-0 max-w-[20ch] text-[clamp(32px,4.4vw,52px)] leading-[1.06] text-balance outline-none", className)}>{children}</h2>;
}

export function Lede({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("m-0 max-w-[58ch] text-[19px] leading-[1.55] text-muted-foreground md:text-[21px]", className)}>{children}</p>;
}

/** The first block of every page but the home page. `bare`: no margins of its own, for use beside a picture. */
export function PageHead({ h, lede, bare = false, children }: { h: string; lede: string; bare?: boolean; children?: ReactNode }) {
  return (
    <section aria-labelledby="page-h" className={cn(!bare && "wrap pt-14 pb-16 md:pt-20 md:pb-24")}>
      <h1 id="page-h" className="display m-0 max-w-[17ch] text-[clamp(40px,5.6vw,72px)] leading-[1.02] text-balance">{h}</h1>
      <Lede className="mt-6">{lede}</Lede>
      {children && <div className="mt-9 flex flex-wrap items-center gap-3">{children}</div>}
    </section>
  );
}

/** A line with a mark on it, between sections. It's the line test: ask someone with left neglect for the middle and the
 *  mark lands to the right. It starts there and comes a little nearer the true middle each time down the page. */
export function Midline({ at }: { at: number }) {
  return (
    <div aria-hidden="true" className="wrap"><div className="relative h-5">
      <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
      <span className="absolute top-0 h-5 w-[3px] -translate-x-1/2 rounded-full bg-primary" style={{ left: `${at}%` }} />
    </div></div>
  );
}

/** A finished still from public/media: AVIF, with WebP for older browsers. */
export function Still({ src, alt, width, height, className, eager = false }: { src: string; alt: string; width: number; height: number; className?: string; eager?: boolean }) {
  return (
    <picture>
      <source type="image/avif" srcSet={`/media/${src}.avif`} />
      <img src={`/media/${src}.webp`} alt={alt} width={width} height={height} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("block h-auto w-full bg-night object-cover", className)} />
    </picture>
  );
}
