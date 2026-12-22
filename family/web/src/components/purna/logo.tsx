import { cn } from "@/lib/utils";

/** The mark: one round clay lamp, lit. The same shape as public/favicon.svg, and the same left and right. */
export function DiyaMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-8", className)}>
      <path d="M32 6c5 9 9 14 9 20a9 9 0 0 1-18 0c0-6 4-11 9-20z" fill="#F2A33A" />
      <path d="M6 38h52c-3 11-13 18-26 18S9 49 6 38z" fill="#C8651B" />
    </svg>
  );
}

export function Logo({ className, tone = "default", size = "md" }: { className?: string; tone?: "default" | "light"; size?: "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <DiyaMark className={size === "lg" ? "size-10" : undefined} />
      <span className={cn("display", size === "lg" ? "text-[30px]" : "text-[25px]", tone === "light" ? "text-night-foreground" : "text-foreground")}>Purna</span>
    </span>
  );
}
