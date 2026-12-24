// A block of the family's page: one of the site's big soft panels, at the size of an app.
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Ground = "night" | "marigold" | "dusk" | "petal" | "plain";
const GROUNDS: Record<Ground, string> = { night: "on-night", marigold: "on-marigold", dusk: "on-dusk", petal: "on-petal", plain: "bg-card shadow-[inset_0_0_0_2px_var(--border)]" };

/** `id` names it, and `id`-h is its heading. */
export function Block({ on = "dusk", id, className, children, ...rest }: { on?: Ground; id: string; className?: string; children: ReactNode } & Omit<HTMLAttributes<HTMLElement>, "id">) {
  return <section id={id} aria-labelledby={`${id}-h`} className={cn("panel flex min-w-0 flex-col p-6 sm:p-8 lg:p-10", GROUNDS[on], className)} {...rest}>{children}</section>;
}
export function BlockH({ id, children, className, focus }: { id: string; children: ReactNode; className?: string; /** It can be given the focus. */ focus?: boolean }) {
  return <h2 id={`${id}-h`} tabIndex={focus ? -1 : undefined} className={cn("display m-0 text-[clamp(28px,3vw,38px)] leading-[1.06] text-balance", className)}>{children}</h2>;
}
export function Small({ children, className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("m-0 text-[17px] leading-normal text-muted-foreground", className)} {...rest}>{children}</p>;
}
