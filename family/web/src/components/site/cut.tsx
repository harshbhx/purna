// A picture from the kit (lib/kit.ts): cut out, with its own soft shadow, so it sits on any ground. The width you give it is
// the thing's own width; its shadow falls outside, as shadows do.
import type { CSSProperties } from "react";
import { KIT, type KitName } from "@/lib/kit";
import { cn } from "@/lib/utils";

export function Cut({ name, alt = "", eager = false, sizes = "(min-width: 1024px) 40vw, 90vw", className, style }: { name: KitName; alt?: string; eager?: boolean; sizes?: string; className?: string; style?: CSSProperties }) {
  const { size: [w, h], box: [l, t, r, b] } = KIT[name], bw = r - l, bh = b - t;
  const set = (type: string) => `/media/kit/${name}-half.${type} ${Math.round(w / 2)}w, /media/kit/${name}.${type} ${w}w`;
  return (
    <div className={cn("relative", className)} style={{ aspectRatio: `${bw} / ${bh}`, ...style }}>
      <picture>
        <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
        <img
          src={`/media/kit/${name}.webp`} srcSet={set("webp")} sizes={sizes} alt={alt} width={w} height={h} draggable={false} loading={eager ? "eager" : "lazy"} {...(eager ? { fetchpriority: "high" } : {})} decoding="async"
          className="pointer-events-none absolute block h-auto max-w-none select-none" style={{ left: `${(-l / bw) * 100}%`, top: `${(-t / bh) * 100}%`, width: `${(w / bw) * 100}%` }}
        />
      </picture>
    </div>
  );
}
