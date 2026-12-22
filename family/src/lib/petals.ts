// A round's flower in a few letters, kept with the round's counts: which of the whole ones were found, the left side then the
// right, each from the far edge of the table to the near one. "110111/111111": five of six on the left, all six on the right.
// A list of rounds can then draw the real flowers without reading every search.
interface Near { items: { id: number; x: number; u: number; kind: string }[]; events: { id: number; r: string }[] }

export function petalsOf(near: Near): string {
  const found = new Set(near.events.filter((e) => e.r === "lit").map((e) => e.id));
  // In the direction each one stood from the middle of the table, as web/src/lib/flower.ts draws them.
  const side = (left: boolean) => near.items.filter((i) => i.kind === "whole" && i.x < 0 === left)
    .map((i) => ({ lit: found.has(i.id), a: Math.atan2(Math.abs(i.x), -i.u) })).sort((p, q) => p.a - q.a).map((p) => (p.lit ? "1" : "0")).join("");
  return `${side(true)}/${side(false)}`;
}
