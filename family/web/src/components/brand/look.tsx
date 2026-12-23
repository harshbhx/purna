// Two small things the brand page is full of: a preview of a finished piece, and a button that copies words.
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

/** A small copy of a finished piece, from public/logos: AVIF, with WebP for older browsers. `w`, `h`: its shape. `now`: it has to be there
 *  before it's seen, like the back of a card that's about to turn. */
export function Look({ src, alt, w, h, now = false, className }: { src: string; alt: string; w: number; h: number; now?: boolean; className?: string }) {
  return (
    <picture>
      <source type="image/avif" srcSet={`/logos/${src}.avif`} />
      <img src={`/logos/${src}.webp`} alt={alt} width={w} height={h} loading={now ? "eager" : "lazy"} decoding={now ? "sync" : "async"} className={cn("block h-auto w-full", className)} />
    </picture>
  );
}

/** Where a browser won't let a page copy, the words come up in a box to copy by hand. */
export function CopyText({ text, label, children = "Copy", className }: { text: string; label?: string; children?: string; className?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); } catch { window.prompt("Copy this:", text); return; }
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }
  return (
    <button type="button" aria-label={done ? "Copied" : label} onClick={() => void copy()}
      className={cn("inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-full border-2 border-current/30 px-5 text-[17px] font-semibold text-inherit hover:border-current", className)}>
      {done ? <Check className="size-[18px]" aria-hidden="true" /> : <Copy className="size-[18px]" aria-hidden="true" />}<span aria-live="polite">{done ? "Copied" : children}</span>
    </button>
  );
}
