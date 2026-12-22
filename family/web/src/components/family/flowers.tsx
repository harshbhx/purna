// The flowers of rounds, at the sizes this page needs them.
import { FlowerTile } from "@/components/brand/flower";
import { flowerOf, flowerOfCard } from "@/lib/flower";
import type { SessionCard } from "@/lib/types";
import { useApp } from "./app";

/** For a round flower (components/brand/round-flower.tsx) with this many petals or fewer, the counts sit in the corners at
 *  its foot. With more, it's round at the foot too, and they go under it: `petals.length > 14 && MANY`. */
export const MANY = "[&>div:last-child]:mt-3";

/** One round in the garden: its own flower, on its own piece of night. */
export function SmallFlower({ c, className }: { c: SessionCard; className?: string }) {
  const { full } = useApp(), s = full.get(c.id);
  return <FlowerTile petals={s ? flowerOf(s) : flowerOfCard(c)} className={className} />;
}
