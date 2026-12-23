import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    data-slot="input"
    className={cn(
      "flex h-[54px] w-full min-w-0 rounded-2xl border-2 border-input/60 bg-card px-4.5 text-[18px] text-foreground transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/75 hover:border-input focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20 aria-invalid:border-danger aria-invalid:ring-danger/20 disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
