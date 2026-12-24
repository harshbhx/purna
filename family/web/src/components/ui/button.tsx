import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full text-[17px] font-semibold no-underline transition-[background-color,color,border-color,transform,box-shadow] duration-200 ease-out-soft outline-none select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 active:scale-[0.975] tiny:h-auto tiny:min-h-12 tiny:shrink tiny:py-2 tiny:whitespace-normal [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        /** Ink on light grounds, marigold on night: the one thing to do. */
        default: "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklch,var(--primary)_86%,var(--marigold))]",
        flame: "bg-marigold text-[#2a1140] hover:bg-marigold-hot",
        outline: "border-2 border-input/55 bg-transparent text-foreground hover:border-foreground hover:bg-foreground/5",
        soft: "bg-muted text-foreground hover:bg-dusk-deep dark:hover:bg-night-raised",
        ghost: "text-foreground hover:bg-foreground/8",
        night: "border-2 border-white/38 bg-white/5 text-white hover:border-white hover:bg-white/12",
        destructive: "bg-danger text-white hover:brightness-95 dark:text-[#2a1212]",
        "destructive-outline": "border-2 border-danger/45 bg-transparent text-danger hover:border-danger hover:bg-danger-bg",
        link: "h-auto px-0 text-link underline underline-offset-4 hover:no-underline",
      },
      size: {
        // 48 px is what a thumb needs (WCAG asks for 24, the phone makers for 44 to 48).
        default: "h-12 px-5.5",
        sm: "h-11 px-4.5 text-[16px]",
        // The two big ones wrap rather than spill: the same label can be twice as long in French.
        lg: "min-h-[52px] max-w-full shrink px-7 py-2 text-center text-[18px] leading-tight whitespace-normal",
        xl: "min-h-[62px] max-w-full shrink px-9 py-2.5 text-center text-[20px] leading-tight whitespace-normal",
        icon: "size-12",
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
