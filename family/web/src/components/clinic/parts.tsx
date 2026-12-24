// Small parts the therapist's page shares.
import { Check, Copy } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** One part of the page, with its name in the row at the top (`clinic-nav`). */
export function Part({ id, title, lede, aside, className, children }: { id: string; title: string; lede?: ReactNode; aside?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={cn("scroll-mt-32", className)}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="min-w-0">
          <h2 id={`${id}-h`} tabIndex={-1} className="display m-0 text-[clamp(25px,2.3vw,31px)] leading-[1.1] outline-none">{title}</h2>
          {lede && <p className="m-0 mt-1.5 max-w-[68ch] text-[16.5px] leading-normal text-muted-foreground">{lede}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** A choice of a few, from real radio buttons, so the arrow keys work. */
export function Choice<T extends string | number>({ name, legend, quiet = false, value, options, onChange, off, className }: {
  name: string; legend: string; /** The legend is for screen readers only. */ quiet?: boolean; value: T; options: [T, string][]; onChange: (v: T) => void; off?: (v: T) => boolean; className?: string;
}) {
  return (
    <fieldset className={cn("m-0 min-w-0 border-0 p-0", className)}>
      <legend className={quiet ? "sr-only" : "mb-2 p-0 text-[16px] font-semibold"}>{legend}</legend>
      <div className="seg">
        {options.map(([v, label]) => <label key={v}><input type="radio" name={name} value={v} checked={value === v} disabled={off?.(v)} onChange={() => onChange(v)} /><span>{label}</span></label>)}
      </div>
    </fieldset>
  );
}

/** Copies, and says so on itself for a moment. */
export function CopyButton({ text, label, id, ...props }: { text: string | (() => string); label: string; id?: string } & Pick<ButtonProps, "variant" | "size" | "className">) {
  const [done, setDone] = useState(false), t = useRef<number>();
  useEffect(() => () => window.clearTimeout(t.current), []);
  const copy = async () => {
    const words = typeof text === "function" ? text() : text;
    try { await navigator.clipboard.writeText(words); } catch { window.prompt("Copy this:", words); return; }
    setDone(true);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setDone(false), 2200);
  };
  return <Button id={id} type="button" {...props} onClick={() => void copy()}>{done ? <Check /> : <Copy />}<span aria-live="polite">{done ? "Copied" : label}</span></Button>;
}

/** The colour of a side, beside its name: filled for the left, a ring for the right, so it never rests on colour alone. */
export function SideDot({ side, className }: { side: "L" | "R"; className?: string }) {
  return <span aria-hidden="true" className={cn("inline-block size-3 shrink-0 rounded-full", side === "L" ? "bg-side-l" : "border-[3px] border-side-r", className)} />;
}

/** The last `n` days as small marks, oldest first: one with a round is lit. The words beside it always say the same. */
export function Days({ played, n, className }: { played: Set<number>; n: number; className?: string }) {
  return <span aria-hidden="true" className={cn("cp-days", className)}>{Array.from({ length: n }, (_, i) => n - 1 - i).map((d) => <i key={d} className={played.has(d) ? "ch-round" : "ch-none"} />)}</span>;
}

/** How wide something is, kept up to date. */
export function useWidth<T extends HTMLElement>(first = 640): [RefObject<T>, number] {
  const ref = useRef<T>(null), [w, setW] = useState(first);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(el.clientWidth || first);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [first]);
  return [ref, w];
}
