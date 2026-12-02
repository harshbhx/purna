import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[15px] font-semibold transition-[background,color,box-shadow,transform,filter] duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:translate-y-px [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/.28),0_1px_2px_var(--shade),0_12px_30px_-12px_var(--glow)] hover:brightness-[1.07] hover:shadow-[inset_0_1px_0_rgb(255_255_255/.3),0_1px_2px_var(--shade),0_16px_36px_-12px_var(--glow)]",
        outline: "border border-[var(--edge)] bg-[color-mix(in_oklch,var(--card)_72%,transparent)] text-foreground shadow-[0_1px_2px_var(--shade)] backdrop-blur-md hover:bg-card",
        ghost: "text-foreground hover:bg-muted",
        flame: "bg-flame text-[oklch(0.17_0.045_280)] shadow-[inset_0_1px_0_rgb(255_255_255/.35),0_12px_32px_-10px_var(--glow)] hover:brightness-105",
        night: "border border-white/15 bg-white/5 text-night-foreground hover:bg-white/10",
        destructive: "bg-danger text-white hover:bg-danger/90 dark:text-[#2a1212]",
        "destructive-outline": "border border-danger/40 bg-card text-danger hover:bg-danger-bg",
        link: "h-auto px-0 text-link underline underline-offset-4 hover:opacity-80",
      },
      size: {
        default: "h-11 px-4",
        sm: "h-9 px-3.5 text-sm",
        lg: "h-12 px-6 text-base",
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
