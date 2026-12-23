import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    data-slot="textarea"
    className={cn(
      "flex min-h-28 w-full rounded-2xl border-2 border-input/60 bg-card px-4.5 py-3.5 text-[17px] leading-normal text-foreground transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/75 hover:border-input focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
