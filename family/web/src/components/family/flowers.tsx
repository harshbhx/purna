// A round's flower at the size of a tile.
import { FlowerTile } from "@/components/brand/flower";
import { flowerOf, flowerOfCard } from "@/lib/flower";
import type { SessionCard } from "@/lib/types";
import { useApp } from "./app";

/** One round in the garden: its own flower, on its own piece of night. */
export function SmallFlower({ c, className }: { c: SessionCard; className?: string }) {
  const { full } = useApp(), s = full.get(c.id);
  return <FlowerTile petals={s ? flowerOf(s) : flowerOfCard(c)} className={className} />;
}
