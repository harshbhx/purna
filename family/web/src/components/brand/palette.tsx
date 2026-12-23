// The six colours as one band, each as wide as its share of a page. Press one to copy it.
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const COLOURS = [
  { name: "Marigold", hex: "#ffb11a", use: "The lit petal, big shapes, buttons at night. Never words on white.", ink: "#2a1140", wide: "lg:grow-[2.1]" },
  { name: "Night", hex: "#2a1140", use: "Words, dark panels, the main button.", ink: "#ffffff", wide: "lg:grow-[2.1]" },
  { name: "Violet", hex: "#5b2f8f", use: "Links, and the right side in every chart.", ink: "#ffffff", wide: "lg:grow" },
  { name: "Dusk", hex: "#f4effa", use: "The quiet ground, cool.", ink: "#2a1140", wide: "lg:grow" },
  { name: "Petal", hex: "#fff3da", use: "The quiet ground, warm.", ink: "#2a1140", wide: "lg:grow" },
  { name: "White", hex: "#ffffff", use: "The page.", ink: "#2a1140", wide: "lg:grow" },
];

export function Palette() {
  const [copied, setCopied] = useState("");
  async function copy(hex: string) {
    try { await navigator.clipboard.writeText(hex); } catch { window.prompt("Copy this:", hex); return; }
    setCopied(hex);
    setTimeout(() => setCopied((c) => (c === hex ? "" : c)), 1800);
  }
  return (
    <ul className="m-0 flex list-none flex-col overflow-clip rounded-3xl p-0 ring-1 ring-border md:rounded-[40px] lg:h-[400px] lg:flex-row">
      {COLOURS.map((c) => (
        <li key={c.hex} className={cn("flex lg:w-0 lg:basis-0", c.wide)}>
          <button type="button" onClick={() => void copy(c.hex)} style={{ background: c.hex, color: c.ink }}
            className="flex min-h-[104px] w-full cursor-pointer flex-col items-start justify-between gap-3 px-6 py-5 text-left focus-visible:-outline-offset-8 focus-visible:outline-current lg:px-7 lg:py-8">
            <span><span className="display block text-[27px]">{c.name}</span><span className="mt-1.5 block max-w-[24ch] text-[17px] leading-snug">{c.use}</span></span>
            <span aria-live="polite" className="flex items-center gap-2.5 text-[18px] font-semibold"><span>{copied === c.hex ? "Copied" : c.hex}<span className="sr-only">{copied === c.hex ? "" : ". Copy it"}</span></span>{copied === c.hex ? <Check className="size-[18px]" aria-hidden="true" /> : <Copy className="size-[18px] opacity-70" aria-hidden="true" />}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
