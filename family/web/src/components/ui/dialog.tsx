import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

const nowhere = () => !document.activeElement || document.activeElement === document.body;
/** Closing gives the focus back. Radix gives it to the button the dialog belongs to (DialogTrigger). One that's opened from anywhere else has
 *  no such button, and left nothing with the focus: the next Tab began at the top of the page, and a screen reader too. So whatever had it
 *  when the dialog came gets it back, or, when that has gone meanwhile, the page itself. */
function useGiveBack() {
  const had = React.useRef<Element | null>(null);
  return {
    remember: () => { had.current = document.activeElement; },
    giveBack: (e: Event) => {
      if (e.defaultPrevented) return;
      for (const to of nowhere() && had.current !== document.body ? [had.current, document.getElementById("main")] : []) { (to as HTMLElement | null)?.focus({ preventScroll: true }); if (!nowhere()) break; }
      if (!nowhere()) e.preventDefault();                          // it's there, or somewhere new that the page chose
    },
  };
}

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { wide?: boolean }
>(({ className, children, wide, onOpenAutoFocus, onCloseAutoFocus, ...props }, ref) => {
  const { remember, giveBack } = useGiveBack();
  return (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[rgb(23_10_38/0.62)] backdrop-blur-[4px] data-[state=open]:animate-[fade-in_160ms_ease-out]" />
    <DialogPrimitive.Content
      ref={ref}
      onOpenAutoFocus={(e) => { remember(); onOpenAutoFocus?.(e); }}
      onCloseAutoFocus={(e) => { onCloseAutoFocus?.(e); giveBack(e); }}
      className={cn(
        "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto rounded-3xl bg-card p-6 text-foreground shadow-[0_40px_90px_-30px_rgb(23_10_38/0.55)] outline-none sm:p-8 data-[state=open]:animate-[pop-in_180ms_cubic-bezier(.2,.9,.3,1.2)]",
        wide ? "max-w-[720px]" : "max-w-[520px]",
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute top-3.5 right-3.5 inline-flex size-12 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Close">
        <X className="size-6" />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
  );
});
DialogContent.displayName = "DialogContent";

export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 pr-10", className)} {...props} />;
}
export const DialogTitle = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Title>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>(
  ({ className, ...props }, ref) => <DialogPrimitive.Title ref={ref} className={cn("display text-[26px] leading-[1.12] font-bold", className)} {...props} />,
);
DialogTitle.displayName = "DialogTitle";
export const DialogDescription = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Description>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>>(
  ({ className, ...props }, ref) => <DialogPrimitive.Description ref={ref} className={cn("text-[17px] leading-normal text-muted-foreground", className)} {...props} />,
);
DialogDescription.displayName = "DialogDescription";
export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />;
}
