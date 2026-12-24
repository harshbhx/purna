// Plain drawings of a phone, a tablet and a laptop around real pictures of Purna, so it's clear what runs where. No maker's
// shape is copied.
import { cn } from "@/lib/utils";

const SHAPE = {
  phone: { outer: "rounded-[2.6rem] p-[7px]", inner: "rounded-[2.2rem]", w: 780, h: 1600 },
  tablet: { outer: "rounded-[1.9rem] p-[10px]", inner: "rounded-[1.3rem]", w: 1600, h: 1160 },
  laptop: { outer: "rounded-t-[1.3rem] rounded-b-md p-[9px] pb-[11px]", inner: "rounded-t-[0.8rem] rounded-b-sm", w: 1920, h: 1200 },
} as const;

export function Device({ kind, src, alt, className, eager = false }: { kind: keyof typeof SHAPE; src: string; alt: string; className?: string; eager?: boolean }) {
  const s = SHAPE[kind];
  return (
    <div className={cn("relative max-w-full", className)}>
      <div className={cn("bg-[#170a26] shadow-[0_30px_70px_-28px_rgb(23_10_38/0.6)] ring-1 ring-white/12", s.outer)}>
        <picture>
          <source type="image/avif" srcSet={`/media/shots/${src}.avif`} />
          <img src={`/media/shots/${src}.webp`} alt={alt} width={s.w} height={s.h} loading={eager ? "eager" : "lazy"} decoding="async" className={cn("block h-auto w-full", s.inner)} />
        </picture>
      </div>
      {/* Its foot is wider than its screen. On a narrow page it stays inside the page's own margin of 20 px. */}
      {kind === "laptop" && <div aria-hidden="true" className="mx-[max(-5.5%,-18px)] h-[13px] rounded-b-2xl bg-[linear-gradient(#cdbfe0,#a898bd)] md:mx-[-5.5%] dark:bg-[linear-gradient(#5b4675,#3b2a52)]"><div className="mx-auto h-[5px] w-[15%] rounded-b-lg bg-[#8b7aa3] dark:bg-[#2a1c3d]" /></div>}
    </div>
  );
}
