import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[16px] font-semibold transition-[background,color,transform,filter] duration-150 outline-none select-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:brightness-[1.08]",
        outline: "border border-input bg-card text-foreground hover:bg-muted",
        ghost: "text-foreground hover:bg-muted",
        flame: "bg-flame text-[oklch(0.2_0.03_50)] hover:brightness-[1.07]",
        night: "border border-white/40 bg-black/20 text-night-foreground hover:bg-white/10",
        destructive: "bg-danger text-white hover:bg-danger/90 dark:text-[#2a1212]",
        "destructive-outline": "border border-danger/40 bg-card text-danger hover:bg-danger-bg",
        link: "h-auto px-0 text-link underline underline-offset-4 hover:opacity-80",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 px-3.5 text-sm",
        // The two big ones wrap rather than spill: the same label can be twice as long in French.
        lg: "min-h-12 max-w-full shrink px-6 py-2 text-center text-[17px] leading-tight whitespace-normal",
        xl: "min-h-[60px] max-w-full shrink rounded-2xl px-8 py-2.5 text-center text-[19px] leading-tight whitespace-normal",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
});
Button.displayName = "Button";
export { buttonVariants };
