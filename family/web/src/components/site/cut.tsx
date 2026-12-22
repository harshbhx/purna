// A picture from the kit (lib/kit.ts): cut out, with its own soft shadow, so it sits on any ground.
import type { CSSProperties } from "react";
import { KIT, type KitName } from "@/lib/kit";
import { cn } from "@/lib/utils";

export function Cut({ name, alt = "", eager = false, className, style }: { name: KitName; alt?: string; eager?: boolean; className?: string; style?: CSSProperties }) {
  const [width, height] = KIT[name];
  return (
    <picture>
      <source type="image/avif" srcSet={`/media/kit/${name}.avif`} />
      <img src={`/media/kit/${name}.webp`} alt={alt} width={width} height={height} draggable={false} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" className={cn("block h-auto select-none", className)} style={style} />
    </picture>
  );
}
