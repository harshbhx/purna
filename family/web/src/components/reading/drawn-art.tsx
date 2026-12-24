// A flat picture for a guide's panel, from lib/guide-art.ts. It takes the colours of the panel it stands on.
import { DRAWN, type Shape } from "@/lib/guide-art";
import { cn } from "@/lib/utils";

const INK = "var(--foreground)";
function Piece({ s: { d, paint, line, move } }: { s: Shape }) {
  const lit = paint === "lit";
  if (line) return <path d={d} transform={move} fill="none" stroke={lit ? undefined : INK} strokeWidth={line} strokeLinecap="round" strokeLinejoin="round" className={lit ? "art-lit-line" : undefined} />;
  return <path d={d} transform={move} fill={lit ? undefined : INK} opacity={paint === "soft" ? 0.2 : undefined} className={lit ? "art-lit" : undefined} />;
}
export function DrawnArt({ name, className }: { name: string; className?: string }) {
  const { box, shapes } = DRAWN[name];
  return <svg viewBox={box.join(" ")} aria-hidden="true" className={cn("block", className)}>{shapes.map((s, i) => <Piece key={i} s={s} />)}</svg>;
}
